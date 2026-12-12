-- CampusFind Supabase Schema, RLS Policies, SECURITY DEFINER RPCs, Auth Hook & Storage
-- Run in Supabase SQL Editor on a fresh project.

create extension if not exists pgcrypto;

-- 1. Enums
do $$ begin
  create type public.user_role as enum ('student', 'security');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.item_type as enum ('lost', 'found');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.item_status as enum ('lost', 'found', 'claimed', 'returned');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.item_category as enum ('Electronics', 'ID Cards', 'Books', 'Clothing', 'Others');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.handover_method as enum ('direct', 'security_desk');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.contact_method as enum ('security_desk', 'email', 'phone');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.claim_status as enum ('pending', 'approved', 'rejected', 'withdrawn');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_type as enum (
    'new_claim',
    'claim_approved',
    'claim_rejected',
    'item_returned',
    'possible_match'
  );
exception when duplicate_object then null; end $$;

-- 2. Allowed Email Domain Configuration Table (single DB source matching src/config.ts)
create table if not exists public.allowed_email_domains (
  domain text primary key
);

insert into public.allowed_email_domains (domain)
values ('poornima.edu.in')
on conflict (domain) do nothing;

create or replace function public.is_allowed_college_email(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.allowed_email_domains d
    where lower(split_part(coalesce(p_email, ''), '@', 2)) = lower(d.domain)
  );
$$;

-- 3. Profiles & Public View
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  avatar_url text,
  role public.user_role not null default 'student',
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_security_user(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user_id and role = 'security'
  );
$$;

-- Prevent non-service users from elevating or mutating their own role
create or replace function public.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' then
    raise exception 'Users cannot change their own role.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_role on public.profiles;
create trigger trg_guard_profile_role
  before update on public.profiles
  for each row
  execute function public.guard_profile_role_change();

drop policy if exists "profiles_select_self_or_security" on public.profiles;
create policy "profiles_select_self_or_security"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_security_user(auth.uid()));

drop policy if exists "profiles_update_own_name_avatar" on public.profiles;
create policy "profiles_update_own_name_avatar"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid() and role = 'student');

-- Public view exposing ONLY id, full_name, avatar_url (never email or role)
create or replace view public.public_profiles as
  select id, full_name, avatar_url
  from public.profiles;

grant select on public.public_profiles to anon, authenticated;

-- Sync new auth.users rows into public.profiles
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_allowed_college_email(new.email) then
    raise exception 'Registration restricted to verified college email domains.';
  end if;

  insert into public.profiles (id, full_name, avatar_url, role, email)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    'student',
    lower(new.email)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Supabase Before User Created Auth Hook
create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  v_email := lower(coalesce(event -> 'user' ->> 'email', ''));
  if not public.is_allowed_college_email(v_email) then
    return jsonb_build_object(
      'error',
      jsonb_build_object(
        'http_code', 403,
        'message', 'Signup is restricted to verified college email addresses (@poornima.edu.in).'
      )
    );
  end if;
  return '{}'::jsonb;
end;
$$;

grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_before_user_created(jsonb) from authenticated, anon, public;

-- 4. Items & Owner-only Item Secrets
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  type public.item_type not null,
  status public.item_status not null,
  title text not null check (char_length(trim(title)) >= 3),
  description text not null check (char_length(trim(description)) >= 10),
  category public.item_category not null,
  location text not null,
  location_detail text,
  occurred_at timestamptz not null check (occurred_at <= now() + interval '5 minutes'),
  photos text[] not null default '{}'::text[],
  verification_question text not null check (char_length(trim(verification_question)) >= 5),
  handover_method public.handover_method not null default 'security_desk',
  held_at_desk boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.items enable row level security;

-- Prevent direct status or held_at_desk edits outside SECURITY DEFINER RPCs
create or replace function public.guard_item_status_mutation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('campusfind.rpc_bypass', true) is distinct from 'true'
     and coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' then
    if new.status is distinct from old.status then
      raise exception 'Item status transitions must go through verification RPCs.';
    end if;
    if new.held_at_desk is distinct from old.held_at_desk then
      raise exception 'Only Security Desk RPCs may mark items held at desk.';
    end if;
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Cannot transfer item ownership.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_item_status on public.items;
create trigger trg_guard_item_status
  before update on public.items
  for each row
  execute function public.guard_item_status_mutation();

drop policy if exists "items_select_public" on public.items;
create policy "items_select_public"
  on public.items for select
  to anon, authenticated
  using (true);

drop policy if exists "items_insert_own" on public.items;
create policy "items_insert_own"
  on public.items for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and held_at_desk = false
    and status = (case when type = 'lost' then 'lost'::public.item_status else 'found'::public.item_status end)
  );

drop policy if exists "items_update_own_details" on public.items;
create policy "items_update_own_details"
  on public.items for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "items_delete_own" on public.items;
create policy "items_delete_own"
  on public.items for delete
  to authenticated
  using (owner_id = auth.uid());

-- Persistent aggregate metrics so reunited count persists after returned items are cleaned up
create table if not exists public.campus_metrics (
  id integer primary key default 1 check (id = 1),
  reunited_count integer not null default 0,
  total_return_hours bigint not null default 0,
  return_samples integer not null default 0
);

insert into public.campus_metrics (id, reunited_count, total_return_hours, return_samples)
values (1, 0, 0, 0)
on conflict (id) do nothing;

alter table public.campus_metrics enable row level security;

drop policy if exists "campus_metrics_select_public" on public.campus_metrics;
create policy "campus_metrics_select_public"
  on public.campus_metrics for select
  to anon, authenticated
  using (true);

create table if not exists public.item_secrets (
  item_id uuid primary key references public.items(id) on delete cascade,
  private_details text not null,
  expected_answer text not null,
  contact_method public.contact_method not null default 'security_desk',
  contact_value text not null default ''
);

alter table public.item_secrets enable row level security;

drop policy if exists "item_secrets_owner_only" on public.item_secrets;
create policy "item_secrets_owner_only"
  on public.item_secrets for all
  to authenticated
  using (
    exists (
      select 1 from public.items i
      where i.id = item_id and i.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.items i
      where i.id = item_id and i.owner_id = auth.uid()
    )
  );

-- 5. Claims, Handover Codes & Contacts
create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  claimant_id uuid not null references public.profiles(id) on delete cascade,
  answer text not null check (char_length(trim(answer)) >= 2),
  proof_photo text,
  status public.claim_status not null default 'pending',
  reject_reason text,
  contact_method public.contact_method not null default 'security_desk',
  contact_value text not null default '',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

alter table public.claims enable row level security;

-- Only claimant, item owner, or security can view claim rows; NO direct insert/update by clients
drop policy if exists "claims_select_involved" on public.claims;
create policy "claims_select_involved"
  on public.claims for select
  to authenticated
  using (
    claimant_id = auth.uid()
    or public.is_security_user(auth.uid())
    or exists (
      select 1 from public.items i
      where i.id = item_id and i.owner_id = auth.uid()
    )
  );

-- Separate table for 6-digit handover codes so holders cannot peek at the owner's code
create table if not exists public.claim_codes (
  claim_id uuid primary key references public.claims(id) on delete cascade,
  handover_code text not null
);

alter table public.claim_codes enable row level security;
-- No direct select/write policy for clients; only accessed via SECURITY DEFINER RPCs

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  method public.contact_method not null,
  value text not null
);

alter table public.contacts enable row level security;

-- Contacts readable ONLY after claim approval by the involved parties or security
drop policy if exists "contacts_select_after_approval" on public.contacts;
create policy "contacts_select_after_approval"
  on public.contacts for select
  to authenticated
  using (
    exists (
      select 1
      from public.claims c
      join public.items i on i.id = c.item_id
      where c.id = claim_id
        and c.status = 'approved'
        and (
          c.claimant_id = auth.uid()
          or i.owner_id = auth.uid()
          or public.is_security_user(auth.uid())
        )
    )
  );

-- 6. Notifications & Matches
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  body text not null,
  item_id uuid not null references public.items(id) on delete cascade,
  claim_id uuid references public.claims(id) on delete set null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  lost_id uuid not null references public.items(id) on delete cascade,
  found_id uuid not null references public.items(id) on delete cascade,
  score integer not null check (score >= 0 and score <= 100),
  reasons text[] not null default '{}'::text[],
  created_at timestamptz not null default now(),
  unique (lost_id, found_id)
);

alter table public.matches enable row level security;

drop policy if exists "matches_select_public" on public.matches;
create policy "matches_select_public"
  on public.matches for select
  to anon, authenticated
  using (true);

drop policy if exists "matches_insert_by_involved_owner" on public.matches;
create policy "matches_insert_by_involved_owner"
  on public.matches for insert
  to authenticated
  with check (
    exists (
      select 1 from public.items i
      where (i.id = lost_id or i.id = found_id) and i.owner_id = auth.uid()
    )
  );

-- 7. SECURITY DEFINER RPCs
create or replace function public.submit_claim(
  p_item_id uuid,
  p_answer text,
  p_proof_photo text default null,
  p_contact_method public.contact_method default 'security_desk',
  p_contact_value text default ''
)
returns public.claims
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
  v_claimant public.profiles%rowtype;
  v_attempt_count integer;
  v_claim public.claims%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_item from public.items where id = p_item_id;
  if not found then
    raise exception 'Item not found.';
  end if;

  if v_item.owner_id = v_uid then
    raise exception 'You cannot submit a claim on your own post.';
  end if;

  if v_item.status in ('returned', 'claimed') or exists (
    select 1 from public.claims c where c.item_id = p_item_id and c.status = 'approved'
  ) then
    raise exception 'This item is no longer accepting new claims.';
  end if;

  if exists (
    select 1 from public.claims c
    where c.item_id = p_item_id and c.claimant_id = v_uid and c.status = 'pending'
  ) then
    raise exception 'You already have a pending claim on this item.';
  end if;

  select count(*) into v_attempt_count
  from public.claims c
  where c.item_id = p_item_id and c.claimant_id = v_uid;

  if v_attempt_count >= 3 then
    raise exception 'Maximum 3 verification attempts reached for this item.';
  end if;

  select * into v_claimant from public.profiles where id = v_uid;

  insert into public.claims (
    item_id, claimant_id, answer, proof_photo, status, contact_method, contact_value
  ) values (
    p_item_id,
    v_uid,
    trim(p_answer),
    p_proof_photo,
    'pending',
    p_contact_method,
    case
      when p_contact_method = 'security_desk' then 'Security Desk, Main Gate, 9am-6pm'
      else trim(coalesce(p_contact_value, ''))
    end
  )
  returning * into v_claim;

  insert into public.notifications (user_id, type, title, body, item_id, claim_id)
  values (
    v_item.owner_id,
    'new_claim',
    'New verification claim to review',
    coalesce(v_claimant.full_name, 'A student') || ' responded to your post "' || v_item.title || '".',
    v_item.id,
    v_claim.id
  );

  return v_claim;
end;
$$;

create or replace function public.decide_claim(
  p_claim_id uuid,
  p_decision public.claim_status,
  p_reject_reason text default null
)
returns public.claims
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_claim public.claims%rowtype;
  v_item public.items%rowtype;
  v_secret public.item_secrets%rowtype;
  v_code text;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid decision.';
  end if;

  select * into v_claim from public.claims where id = p_claim_id for update;
  if not found then
    raise exception 'Claim not found.';
  end if;

  select * into v_item from public.items where id = v_claim.item_id for update;
  if v_item.owner_id <> v_uid then
    raise exception 'Only the item poster can approve or reject claims.';
  end if;

  if v_claim.status <> 'pending' then
    raise exception 'This claim has already been decided.';
  end if;

  perform set_config('campusfind.rpc_bypass', 'true', true);

  if p_decision = 'approved' then
    update public.claims
    set status = 'approved', decided_at = now()
    where id = v_claim.id
    returning * into v_claim;

    update public.items
    set status = (case when v_item.type = 'found' then 'claimed'::public.item_status else 'found'::public.item_status end)
    where id = v_item.id;

    -- Reject other pending claims
    update public.claims
    set status = 'rejected',
        reject_reason = 'Another claim was verified and approved.',
        decided_at = now()
    where item_id = v_item.id and id <> v_claim.id and status = 'pending';

    v_code := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
    insert into public.claim_codes (claim_id, handover_code)
    values (v_claim.id, v_code)
    on conflict (claim_id) do update set handover_code = excluded.handover_code;

    select * into v_secret from public.item_secrets where item_id = v_item.id;

    insert into public.contacts (claim_id, user_id, method, value)
    values
      (
        v_claim.id,
        v_item.owner_id,
        coalesce(v_secret.contact_method, 'security_desk'),
        coalesce(nullif(v_secret.contact_value, ''), 'Security Desk, Main Gate, 9am-6pm')
      ),
      (
        v_claim.id,
        v_claim.claimant_id,
        v_claim.contact_method,
        coalesce(nullif(v_claim.contact_value, ''), 'Security Desk, Main Gate, 9am-6pm')
      );

    insert into public.notifications (user_id, type, title, body, item_id, claim_id)
    values (
      v_claim.claimant_id,
      'claim_approved',
      'Claim approved! Ready for handover',
      'Your response for "' || v_item.title || '" was approved. Check handover instructions.',
      v_item.id,
      v_claim.id
    );
  else
    update public.claims
    set status = 'rejected',
        reject_reason = nullif(trim(coalesce(p_reject_reason, '')), ''),
        decided_at = now()
    where id = v_claim.id
    returning * into v_claim;

    insert into public.notifications (user_id, type, title, body, item_id, claim_id)
    values (
      v_claim.claimant_id,
      'claim_rejected',
      'Verification needs another look',
      'Your claim on "' || v_item.title || '" was not approved.',
      v_item.id,
      v_claim.id
    );
  end if;

  return v_claim;
end;
$$;

create or replace function public.withdraw_claim(p_claim_id uuid)
returns public.claims
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_claim public.claims%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_claim from public.claims where id = p_claim_id for update;
  if not found then
    raise exception 'Claim not found.';
  end if;

  if v_claim.claimant_id <> v_uid then
    raise exception 'You can only withdraw your own claim.';
  end if;

  if v_claim.status <> 'pending' then
    raise exception 'Only pending claims can be withdrawn.';
  end if;

  update public.claims
  set status = 'withdrawn', decided_at = now()
  where id = p_claim_id
  returning * into v_claim;

  return v_claim;
end;
$$;

create or replace function public.get_my_handover_code(p_item_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
  v_claim public.claims%rowtype;
  v_code text;
begin
  if v_uid is null then
    return null;
  end if;

  select * into v_item from public.items where id = p_item_id;
  if not found then
    return null;
  end if;

  select * into v_claim
  from public.claims
  where item_id = p_item_id and status = 'approved'
  limit 1;
  if not found then
    return null;
  end if;

  -- Only the physical item owner may view the 6-digit handover code:
  -- Found post => claimant is owner; Lost post => poster is owner.
  if (v_item.type = 'found' and v_claim.claimant_id = v_uid)
     or (v_item.type = 'lost' and v_item.owner_id = v_uid) then
    select handover_code into v_code from public.claim_codes where claim_id = v_claim.id;
    return v_code;
  end if;

  return null;
end;
$$;

create or replace function public.confirm_handover(
  p_item_id uuid,
  p_handover_code text
)
returns public.items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
  v_claim public.claims%rowtype;
  v_expected_code text;
  v_can_confirm boolean;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_item from public.items where id = p_item_id for update;
  if not found then
    raise exception 'Item not found.';
  end if;

  select * into v_claim
  from public.claims
  where item_id = p_item_id and status = 'approved'
  limit 1;
  if not found then
    raise exception 'No approved claim found for this item.';
  end if;

  v_can_confirm := public.is_security_user(v_uid)
    or (v_item.type = 'found' and v_item.owner_id = v_uid)
    or (v_item.type = 'lost' and v_claim.claimant_id = v_uid);

  if not v_can_confirm then
    raise exception 'Only the item holder or Security Desk can confirm return.';
  end if;

  select handover_code into v_expected_code
  from public.claim_codes
  where claim_id = v_claim.id;

  if v_expected_code is null or v_expected_code <> trim(coalesce(p_handover_code, '')) then
    raise exception 'Invalid 6-digit handover code.';
  end if;

  -- First increment persistent reunited counter before setting status or cleanup
  insert into public.campus_metrics (id, reunited_count, total_return_hours, return_samples)
  values (
    1,
    1,
    case
      when v_claim.decided_at is not null
        then greatest(1, floor(extract(epoch from (v_claim.decided_at - v_item.created_at)) / 3600)::bigint)
      else 0
    end,
    case when v_claim.decided_at is not null then 1 else 0 end
  )
  on conflict (id) do update
  set reunited_count = public.campus_metrics.reunited_count + 1,
      total_return_hours = public.campus_metrics.total_return_hours + excluded.total_return_hours,
      return_samples = public.campus_metrics.return_samples + excluded.return_samples;

  perform set_config('campusfind.rpc_bypass', 'true', true);

  update public.items
  set status = 'returned'
  where id = p_item_id
  returning * into v_item;

  insert into public.notifications (user_id, type, title, body, item_id, claim_id)
  select distinct uid, 'item_returned'::public.notification_type, 'Handover complete! Item safely returned',
         '"' || v_item.title || '" has been verified and marked Returned.',
         v_item.id, v_claim.id
  from unnest(array[v_item.owner_id, v_claim.claimant_id]) as uid;

  return v_item;
end;
$$;

create or replace function public.mark_received_at_desk(p_item_id uuid)
returns public.items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
begin
  if v_uid is null or not public.is_security_user(v_uid) then
    raise exception 'Only Security Desk staff can mark items received.';
  end if;

  perform set_config('campusfind.rpc_bypass', 'true', true);

  update public.items
  set held_at_desk = true
  where id = p_item_id
  returning * into v_item;

  if not found then
    raise exception 'Item not found.';
  end if;

  return v_item;
end;
$$;

create or replace function public.reopen_item(p_item_id uuid)
returns public.items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_item from public.items where id = p_item_id for update;
  if not found or v_item.owner_id <> v_uid then
    raise exception 'Only the poster can reopen this item.';
  end if;

  perform set_config('campusfind.rpc_bypass', 'true', true);

  update public.items
  set status = (case when v_item.type = 'lost' then 'lost'::public.item_status else 'found'::public.item_status end)
  where id = p_item_id
  returning * into v_item;

  update public.claims
  set status = 'withdrawn', decided_at = now()
  where item_id = p_item_id and status = 'approved';

  return v_item;
end;
$$;

create or replace function public.close_item(p_item_id uuid)
returns public.items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_item from public.items where id = p_item_id for update;
  if not found or v_item.owner_id <> v_uid then
    raise exception 'Only the poster can close this item.';
  end if;

  perform set_config('campusfind.rpc_bypass', 'true', true);

  if v_item.status <> 'returned' then
    insert into public.campus_metrics (id, reunited_count, total_return_hours, return_samples)
    values (1, 1, 0, 0)
    on conflict (id) do update
    set reunited_count = public.campus_metrics.reunited_count + 1;
  end if;

  update public.items
  set status = 'returned'
  where id = p_item_id
  returning * into v_item;

  return v_item;
end;
$$;

create or replace function public.cleanup_returned_item(p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
  v_claim public.claims%rowtype;
  v_reunited integer;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_item from public.items where id = p_item_id for update;
  if not found then
    return;
  end if;

  if v_item.status <> 'returned' then
    raise exception 'Only returned items may be auto-cleaned.';
  end if;

  select * into v_claim
  from public.claims
  where item_id = p_item_id and status = 'approved'
  limit 1;

  if not (
    public.is_security_user(v_uid)
    or v_item.owner_id = v_uid
    or (found and v_claim.claimant_id = v_uid)
  ) then
    raise exception 'Not authorized to clean up this returned item.';
  end if;

  -- Never delete unless the persistent reunited counter exists and is >= 1
  select reunited_count into v_reunited
  from public.campus_metrics
  where id = 1;

  if not found or coalesce(v_reunited, 0) < 1 then
    raise exception 'Persistent reunited counter not updated; aborting cleanup.';
  end if;

  delete from public.items where id = p_item_id;
end;
$$;

create or replace function public.notify_possible_match(
  p_target_user_id uuid,
  p_new_item_id uuid,
  p_title text,
  p_body text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;
  insert into public.notifications (user_id, type, title, body, item_id)
  values (p_target_user_id, 'possible_match', p_title, p_body, p_new_item_id);
end;
$$;

-- 8. Storage Buckets & Policies
insert into storage.buckets (id, name, public)
values ('item-photos', 'item-photos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('private-proofs', 'private-proofs', false)
on conflict (id) do nothing;

drop policy if exists "item_photos_public_read" on storage.objects;
create policy "item_photos_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'item-photos');

drop policy if exists "item_photos_auth_upload" on storage.objects;
create policy "item_photos_auth_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "item_photos_auth_delete" on storage.objects;
create policy "item_photos_auth_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_security_user(auth.uid())
    )
  );

drop policy if exists "private_proofs_auth_upload" on storage.objects;
create policy "private_proofs_auth_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'private-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "private_proofs_auth_delete" on storage.objects;
create policy "private_proofs_auth_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'private-proofs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_security_user(auth.uid())
    )
  );

-- Private bucket read: owner of folder, security user, or approved claimant of an item referencing this path
drop policy if exists "private_proofs_authorized_read" on storage.objects;
create policy "private_proofs_authorized_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'private-proofs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_security_user(auth.uid())
      or exists (
        select 1
        from public.items i
        join public.claims c on c.item_id = i.id
        where name = any(i.photos)
          and c.claimant_id = auth.uid()
          and c.status = 'approved'
      )
      or exists (
        select 1
        from public.claims c
        join public.items i on i.id = c.item_id
        where c.proof_photo = name
          and i.owner_id = auth.uid()
      )
    )
  );

-- 9. Realtime publication
do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.items;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.claims;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.campus_metrics;
exception when duplicate_object then null; end $$;
