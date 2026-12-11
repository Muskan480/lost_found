import { describe, expect, it } from 'vitest'
import schemaSql from '../../../supabase/schema.sql?raw'

describe('Supabase RLS & Security Schema Assertions', () => {
  it('enables RLS on every core table and restricts item_secrets & contacts', () => {
    const requiredTables = [
      'profiles',
      'items',
      'item_secrets',
      'claims',
      'claim_codes',
      'contacts',
      'notifications',
      'matches',
    ]

    for (const table of requiredTables) {
      expect(schemaSql).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security`, 'i'),
      )
    }

    // item_secrets owner-only policy
    expect(schemaSql).toMatch(/create policy "item_secrets_owner_only"/i)
    expect(schemaSql).toMatch(/create policy "items_delete_own"/i)
    // contacts readable only when claim is approved
    expect(schemaSql).toMatch(/create policy "contacts_select_after_approval"/i)
    expect(schemaSql).toMatch(/c\.status = 'approved'/i)
  })

  it('guards status, role, and handover codes via triggers and SECURITY DEFINER RPCs', () => {
    expect(schemaSql).toMatch(/create or replace function public\.guard_profile_role_change/i)
    expect(schemaSql).toMatch(/create or replace function public\.guard_item_status_mutation/i)
    expect(schemaSql).toMatch(/create or replace function public\.submit_claim/i)
    expect(schemaSql).toMatch(/create or replace function public\.decide_claim/i)
    expect(schemaSql).toMatch(/create or replace function public\.confirm_handover/i)
    expect(schemaSql).toMatch(/create or replace function public\.cleanup_returned_item/i)
    expect(schemaSql).toMatch(/create or replace function public\.mark_received_at_desk/i)
    expect(schemaSql).toMatch(/create or replace function public\.hook_before_user_created/i)
  })
})
