import { type SupabaseClient } from '@supabase/supabase-js'
import { endOfDay, parseISO, startOfDay } from 'date-fns'
import {
  APP_CONFIG,
  DEMO_ACCOUNTS,
  isAllowedCollegeEmail,
  type CampusLocation,
  type ItemCategory,
} from '../../config'
import type {
  AppNotification,
  AuthCredentials,
  CampusStats,
  Claim,
  ClaimStatus,
  ContactInfo,
  ContactMethod,
  CreateItemInput,
  HandoverMethod,
  Item,
  ItemFilters,
  ItemSecret,
  ItemStatus,
  ItemType,
  ItemWithViewerContext,
  MatchRecord,
  NotificationType,
  Profile,
  PublicProfile,
  SubmitClaimInput,
  UpdateItemInput,
  UserRole,
} from '../../types'
import { findMatchesForItem } from '../matching'
import { EmailConfirmationRequiredError, type CampusFindApi, type DemoAccountKey } from './types'

export const DEMO_ACCOUNT_PASSWORD =
  (import.meta.env.VITE_DEMO_PASSWORD as string | undefined) ||
  'CampusFind#Demo2026'

interface DbProfileRow {
  id: string
  full_name: string
  avatar_url: string | null
  role: UserRole
  email: string
}

interface DbPublicProfileRow {
  id: string
  full_name: string
  avatar_url: string | null
}

interface DbItemRow {
  id: string
  owner_id: string
  type: ItemType
  status: ItemStatus
  title: string
  description: string
  category: ItemCategory
  location: CampusLocation
  location_detail: string | null
  occurred_at: string
  photos: string[]
  verification_question: string
  handover_method: HandoverMethod
  held_at_desk: boolean
  created_at: string
}

interface DbItemSecretRow {
  item_id: string
  private_details: string
  expected_answer: string
  contact_method: ContactMethod
  contact_value: string
}

interface DbClaimRow {
  id: string
  item_id: string
  claimant_id: string
  answer: string
  proof_photo: string | null
  status: ClaimStatus
  reject_reason: string | null
  contact_method: ContactMethod
  contact_value: string
  created_at: string
  decided_at: string | null
}

interface DbContactRow {
  id: string
  claim_id: string
  user_id: string
  method: ContactMethod
  value: string
}

interface DbNotificationRow {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string
  item_id: string
  claim_id: string | null
  read: boolean
  created_at: string
}

interface DbMatchRow {
  id: string
  lost_id: string
  found_id: string
  score: number
  reasons: string[]
  created_at: string
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, body] = dataUrl.split(',')
  const mimeMatch = header?.match(/data:(.*?);/)
  const mime = mimeMatch?.[1] || 'image/jpeg'
  if (header?.includes(';base64')) {
    const bytes = atob(body ?? '')
    const arr = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) {
      arr[i] = bytes.charCodeAt(i)
    }
    return new Blob([arr], { type: mime })
  }
  return new Blob([decodeURIComponent(body ?? '')], { type: mime })
}

export class SupabaseCampusFindApi implements CampusFindApi {
  readonly mode = 'supabase' as const
  private client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  private async getProfileById(userId: string): Promise<Profile | null> {
    const { data, error } = await this.client
      .from('profiles')
      .select('id, full_name, avatar_url, role, email')
      .eq('id', userId)
      .maybeSingle<DbProfileRow>()
    if (!error && data) return { ...data }

    const { data: authData } = await this.client.auth.getUser()
    const authUser = authData.user
    if (authUser?.id === userId && authUser.email && isAllowedCollegeEmail(authUser.email)) {
      const fallbackName =
        (typeof authUser.user_metadata?.full_name === 'string' &&
          authUser.user_metadata.full_name.trim()) ||
        authUser.email.split('@')[0]
      const { data: created } = await this.client
        .from('profiles')
        .upsert(
          {
            id: userId,
            full_name: fallbackName,
            role: 'student',
            email: authUser.email.toLowerCase(),
          },
          { onConflict: 'id' },
        )
        .select('id, full_name, avatar_url, role, email')
        .maybeSingle<DbProfileRow>()
      if (created) return { ...created }
    }
    return null
  }

  private async fetchPublicProfiles(
    ids: string[],
  ): Promise<Map<string, PublicProfile>> {
    const unique = Array.from(new Set(ids.filter(Boolean)))
    const map = new Map<string, PublicProfile>()
    if (unique.length === 0) return map

    const { data } = await this.client
      .from('public_profiles')
      .select('id, full_name, avatar_url')
      .in('id', unique)
      .returns<DbPublicProfileRow[]>()

    data?.forEach((row) => {
      map.set(row.id, {
        id: row.id,
        full_name: row.full_name,
        avatar_url: row.avatar_url,
      })
    })
    return map
  }

  private async resolveItemPhotos(
    row: DbItemRow,
    viewer: Profile | null,
  ): Promise<{ photos: string[]; is_photo_redacted: boolean }> {
    if (row.photos.length === 0) {
      return {
        photos: [],
        is_photo_redacted: row.category === 'ID Cards',
      }
    }

    if (row.category !== 'ID Cards') {
      const resolved = row.photos.map((p) => {
        if (p.startsWith('http') || p.startsWith('data:')) return p
        const { data } = this.client.storage.from('item-photos').getPublicUrl(p)
        return data.publicUrl
      })
      return { photos: resolved, is_photo_redacted: false }
    }

    if (!viewer) {
      return { photos: [], is_photo_redacted: true }
    }

    const signedUrls: string[] = []
    for (const path of row.photos) {
      if (path.startsWith('data:')) {
        if (viewer.id === row.owner_id || viewer.role === 'security') {
          signedUrls.push(path)
        }
        continue
      }
      const { data } = await this.client.storage
        .from('private-proofs')
        .createSignedUrl(path, 3600)
      if (data?.signedUrl) {
        signedUrls.push(data.signedUrl)
      }
    }

    return {
      photos: signedUrls,
      is_photo_redacted: signedUrls.length === 0,
    }
  }

  private async mapItemRow(
    row: DbItemRow,
    viewer: Profile | null,
    ownersMap: Map<string, PublicProfile>,
  ): Promise<Item> {
    const { photos, is_photo_redacted } = await this.resolveItemPhotos(
      row,
      viewer,
    )
    return {
      ...row,
      photos,
      is_photo_redacted,
      owner: ownersMap.get(row.owner_id),
    }
  }

  private async uploadPhoto(
    bucket: 'item-photos' | 'private-proofs',
    userId: string,
    photoDataUrl: string,
    index: number,
  ): Promise<string> {
    if (!photoDataUrl.startsWith('data:')) return photoDataUrl
    const blob = dataUrlToBlob(photoDataUrl)
    const ext = blob.type.includes('svg')
      ? 'svg'
      : blob.type.includes('png')
        ? 'png'
        : 'jpg'
    const path = `${userId}/${Date.now()}-${index}.${ext}`
    const { error } = await this.client.storage
      .from(bucket)
      .upload(path, blob, { contentType: blob.type, upsert: false })
    if (error) throw new Error(error.message)
    return path
  }

  async getCurrentUser(): Promise<Profile | null> {
    const { data } = await this.client.auth.getUser()
    if (!data.user) return null
    return this.getProfileById(data.user.id)
  }

  async signIn(email: string, password: string): Promise<Profile> {
    const cleanEmail = email.trim().toLowerCase()
    if (!isAllowedCollegeEmail(cleanEmail)) {
      throw new Error(
        `Please use your official @${APP_CONFIG.allowedEmailDomains.join(' or @')} email.`,
      )
    }
    const { data, error } = await this.client.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })
    if (error || !data.user) {
      throw new Error(error?.message ?? 'Invalid email or password.')
    }
    const profile = await this.getProfileById(data.user.id)
    if (!profile) {
      throw new Error('Profile record missing for this account.')
    }
    return profile
  }

  async signUp(credentials: AuthCredentials): Promise<Profile> {
    const cleanEmail = credentials.email.trim().toLowerCase()
    if (!isAllowedCollegeEmail(cleanEmail)) {
      throw new Error(
        `Signup is restricted to @${APP_CONFIG.allowedEmailDomains.join(', @')} emails.`,
      )
    }
    const { data, error } = await this.client.auth.signUp({
      email: cleanEmail,
      password: credentials.password,
      options: {
        data: {
          full_name: credentials.full_name?.trim() || cleanEmail.split('@')[0],
        },
      },
    })
    if (error || !data.user) {
      throw new Error(error?.message ?? 'Signup failed.')
    }
    if (!data.session) {
      throw new EmailConfirmationRequiredError()
    }
    const profile = await this.getProfileById(data.user.id)
    if (!profile) {
      throw new EmailConfirmationRequiredError()
    }
    return profile
  }

  async signInDemo(accountKey: DemoAccountKey): Promise<Profile> {
    const target = DEMO_ACCOUNTS.find((a) => a.key === accountKey)
    if (!target) throw new Error('Unknown demo account.')
    try {
      return await this.signIn(target.email, DEMO_ACCOUNT_PASSWORD)
    } catch (err) {
      if (target.role === 'student') {
        try {
          return await this.signUp({
            email: target.email,
            password: DEMO_ACCOUNT_PASSWORD,
            full_name: target.fullName,
          })
        } catch {
          // Fall through to throw contextual seed instructions
        }
      }
      const base = err instanceof Error ? err.message : 'Demo sign-in failed.'
      throw new Error(
        `${base} If demo accounts are not yet seeded in Supabase, run "npm run seed" on the server.`,
      )
    }
  }

  async signOut(): Promise<void> {
    await this.client.auth.signOut()
  }

  onAuthStateChange(callback: (user: Profile | null) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        callback(null)
        return
      }
      void this.getProfileById(session.user.id).then(callback)
    })
    return () => {
      data.subscription.unsubscribe()
    }
  }

  async listItems(filters?: ItemFilters): Promise<Item[]> {
    const viewer = await this.getCurrentUser()
    let query = this.client
      .from('items')
      .select('*')
      .order('created_at', { ascending: false })

    if (filters?.type && filters.type !== 'all') {
      query = query.eq('type', filters.type)
    }
    if (filters?.category && filters.category !== 'all') {
      query = query.eq('category', filters.category)
    }
    if (filters?.location && filters.location !== 'all') {
      query = query.eq('location', filters.location)
    }
    if (filters?.status && filters.status !== 'all') {
      query = query.eq('status', filters.status)
    }
    if (filters?.dateFrom) {
      query = query.gte(
        'occurred_at',
        startOfDay(parseISO(filters.dateFrom)).toISOString(),
      )
    }
    if (filters?.dateTo) {
      query = query.lte(
        'occurred_at',
        endOfDay(parseISO(filters.dateTo)).toISOString(),
      )
    }

    const { data, error } = await query.returns<DbItemRow[]>()
    if (error) throw new Error(error.message)

    let rows = data ?? []
    if (filters?.q?.trim()) {
      const q = filters.q.trim().toLowerCase()
      rows = rows.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          (r.location_detail?.toLowerCase().includes(q) ?? false),
      )
    }

    const ownersMap = await this.fetchPublicProfiles(rows.map((r) => r.owner_id))
    return Promise.all(
      rows.map((row) => this.mapItemRow(row, viewer, ownersMap)),
    )
  }

  async getItem(id: string): Promise<ItemWithViewerContext | null> {
    const { data: row, error } = await this.client
      .from('items')
      .select('*')
      .eq('id', id)
      .maybeSingle<DbItemRow>()
    if (error || !row) return null

    const viewer = await this.getCurrentUser()
    const ownersMap = await this.fetchPublicProfiles([row.owner_id])
    const item = await this.mapItemRow(row, viewer, ownersMap)

    let secret: ItemSecret | null = null
    if (viewer?.id === row.owner_id) {
      const { data: secRow } = await this.client
        .from('item_secrets')
        .select('*')
        .eq('item_id', row.id)
        .maybeSingle<DbItemSecretRow>()
      if (secRow) secret = { ...secRow }
    }

    return { item, secret }
  }

  async createItem(input: CreateItemInput): Promise<Item> {
    const viewer = await this.getCurrentUser()
    if (!viewer) throw new Error('Please sign in first.')

    const bucket = input.category === 'ID Cards' ? 'private-proofs' : 'item-photos'
    const uploadedPhotos = await Promise.all(
      input.photos
        .slice(0, APP_CONFIG.maxPhotosPerItem)
        .map((p, idx) => this.uploadPhoto(bucket, viewer.id, p, idx)),
    )

    const status: ItemStatus = input.type === 'lost' ? 'lost' : 'found'
    const { data: inserted, error } = await this.client
      .from('items')
      .insert({
        owner_id: viewer.id,
        type: input.type,
        status,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        location: input.location,
        location_detail: input.location_detail?.trim() || null,
        occurred_at: input.occurred_at,
        photos: uploadedPhotos,
        verification_question: input.verification_question.trim(),
        handover_method: input.handover_method,
        held_at_desk: false,
      })
      .select('*')
      .single<DbItemRow>()

    if (error || !inserted) {
      throw new Error(error?.message ?? 'Failed to publish item.')
    }

    const { error: secError } = await this.client.from('item_secrets').insert({
      item_id: inserted.id,
      private_details: input.private_details.trim(),
      expected_answer: input.expected_answer.trim(),
      contact_method: input.contact_method,
      contact_value:
        input.contact_method === 'security_desk'
          ? APP_CONFIG.securityPickupPoint.label
          : input.contact_value.trim(),
    })

    if (secError) {
      throw new Error(secError.message)
    }

    // Compute and save Smart Matches (non-fatal if match notification fails)
    try {
      const oppositeType = input.type === 'lost' ? 'found' : 'lost'
      const candidates = await this.listItems({
        type: oppositeType,
        status: oppositeType,
      })
      const createdMapped: Item = { ...inserted, owner: undefined }
      const matches = findMatchesForItem(createdMapped, candidates)

      for (const { candidate, score, reasons } of matches) {
        const lostId = inserted.type === 'lost' ? inserted.id : candidate.id
        const foundId = inserted.type === 'found' ? inserted.id : candidate.id
        await this.client.from('matches').upsert(
          { lost_id: lostId, found_id: foundId, score, reasons },
          { onConflict: 'lost_id,found_id' },
        )
        await this.client.rpc('notify_possible_match', {
          p_target_user_id: candidate.owner_id,
          p_new_item_id: inserted.id,
          p_title: 'Possible match found',
          p_body: `"${inserted.title}" at ${inserted.location} matches your ${candidate.type} report (${reasons.join(', ')}).`,
        })
      }
    } catch {
      // Non-fatal: item and secret are already persisted
    }

    const ownersMap = await this.fetchPublicProfiles([inserted.owner_id])
    return this.mapItemRow(inserted, viewer, ownersMap)
  }

  async updateItem(id: string, input: UpdateItemInput): Promise<Item> {
    const viewer = await this.getCurrentUser()
    if (!viewer) throw new Error('Authentication required.')

    const { data, error } = await this.client
      .from('items')
      .update({
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description.trim() }
          : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.location_detail !== undefined
          ? { location_detail: input.location_detail.trim() || null }
          : {}),
        ...(input.verification_question !== undefined
          ? { verification_question: input.verification_question.trim() }
          : {}),
        ...(input.handover_method !== undefined
          ? { handover_method: input.handover_method }
          : {}),
      })
      .eq('id', id)
      .select('*')
      .single<DbItemRow>()

    if (error || !data) throw new Error(error?.message ?? 'Update failed.')
    const ownersMap = await this.fetchPublicProfiles([data.owner_id])
    return this.mapItemRow(data, viewer, ownersMap)
  }

  private async removeItemStorageFiles(
    itemId: string,
    strict: boolean,
  ): Promise<void> {
    const { data: row } = await this.client
      .from('items')
      .select('category, photos')
      .eq('id', itemId)
      .maybeSingle<{ category: ItemCategory; photos: string[] }>()

    if (row?.photos?.length) {
      const storagePaths = row.photos.filter(
        (p) => !p.startsWith('http') && !p.startsWith('data:'),
      )
      if (storagePaths.length > 0) {
        const bucket =
          row.category === 'ID Cards' ? 'private-proofs' : 'item-photos'
        const { error } = await this.client.storage.from(bucket).remove(storagePaths)
        if (error && strict) throw new Error(error.message)
      }
    }

    const { data: claimRows } = await this.client
      .from('claims')
      .select('proof_photo')
      .eq('item_id', itemId)
      .returns<Array<{ proof_photo: string | null }>>()

    const proofPaths = (claimRows ?? [])
      .map((c) => c.proof_photo)
      .filter(
        (p): p is string =>
          Boolean(p) && !p!.startsWith('http') && !p!.startsWith('data:'),
      )
    if (proofPaths.length > 0) {
      const { error } = await this.client.storage
        .from('private-proofs')
        .remove(proofPaths)
      if (error && strict) throw new Error(error.message)
    }
  }

  async deleteItem(id: string): Promise<void> {
    const viewer = await this.getCurrentUser()
    if (!viewer) throw new Error('Authentication required.')

    await this.removeItemStorageFiles(id, true)

    const { error } = await this.client
      .from('items')
      .delete()
      .eq('id', id)
      .eq('owner_id', viewer.id)

    if (error) throw new Error(error.message)
  }

  async cleanupReturnedItem(id: string): Promise<void> {
    try {
      await this.removeItemStorageFiles(id, false)
    } catch {
      // Storage removal may be skipped when invoked by non-owner holder; DB row still cleans up safely.
    }
    const { error } = await this.client.rpc('cleanup_returned_item', {
      p_item_id: id,
    })
    if (error) throw new Error(error.message)
  }

  async reopenItem(id: string): Promise<Item> {
    const viewer = await this.getCurrentUser()
    const { data, error } = await this.client.rpc('reopen_item', {
      p_item_id: id,
    })
    if (error || !data) throw new Error(error?.message ?? 'Reopen failed.')
    const row = data as DbItemRow
    const ownersMap = await this.fetchPublicProfiles([row.owner_id])
    return this.mapItemRow(row, viewer, ownersMap)
  }

  async closeItem(id: string): Promise<Item> {
    const viewer = await this.getCurrentUser()
    const { data, error } = await this.client.rpc('close_item', {
      p_item_id: id,
    })
    if (error || !data) throw new Error(error?.message ?? 'Close failed.')
    const row = data as DbItemRow
    const ownersMap = await this.fetchPublicProfiles([row.owner_id])
    return this.mapItemRow(row, viewer, ownersMap)
  }

  private async enrichClaimRow(
    row: DbClaimRow,
    profilesMap: Map<string, PublicProfile>,
    itemOwnerId: string,
    viewerId: string,
  ): Promise<Claim> {
    let proofPhoto = row.proof_photo
    if (proofPhoto && !proofPhoto.startsWith('http') && !proofPhoto.startsWith('data:')) {
      const { data } = await this.client.storage
        .from('private-proofs')
        .createSignedUrl(proofPhoto, 3600)
      proofPhoto = data?.signedUrl ?? null
    }

    let handoverCode: string | null = null
    let otherPartyContact: ContactInfo | null = null

    if (row.status === 'approved') {
      const { data: codeData } = await this.client.rpc('get_my_handover_code', {
        p_item_id: row.item_id,
      })
      handoverCode = (codeData as string | null) ?? null

      const targetUserId =
        viewerId === itemOwnerId ? row.claimant_id : itemOwnerId
      const { data: contactRow } = await this.client
        .from('contacts')
        .select('*')
        .eq('claim_id', row.id)
        .eq('user_id', targetUserId)
        .maybeSingle<DbContactRow>()
      if (contactRow) otherPartyContact = { ...contactRow }
    }

    return {
      ...row,
      proof_photo: proofPhoto,
      handover_code: handoverCode,
      claimant: profilesMap.get(row.claimant_id),
      other_party_contact: otherPartyContact,
    }
  }

  async listClaimsForItem(itemId: string): Promise<Claim[]> {
    const viewer = await this.getCurrentUser()
    if (!viewer) return []

    const { data: itemRow } = await this.client
      .from('items')
      .select('owner_id')
      .eq('id', itemId)
      .maybeSingle<{ owner_id: string }>()
    if (!itemRow) return []

    const { data: claimRows } = await this.client
      .from('claims')
      .select('*')
      .eq('item_id', itemId)
      .order('created_at', { ascending: false })
      .returns<DbClaimRow[]>()

    const rows = claimRows ?? []
    const profilesMap = await this.fetchPublicProfiles(
      rows.map((r) => r.claimant_id),
    )

    return Promise.all(
      rows.map((r) =>
        this.enrichClaimRow(r, profilesMap, itemRow.owner_id, viewer.id),
      ),
    )
  }

  async listMyClaims(): Promise<Array<{ claim: Claim; item: Item }>> {
    const viewer = await this.getCurrentUser()
    if (!viewer) return []

    const { data: claimRows } = await this.client
      .from('claims')
      .select('*')
      .eq('claimant_id', viewer.id)
      .order('created_at', { ascending: false })
      .returns<DbClaimRow[]>()

    const rows = claimRows ?? []
    if (rows.length === 0) return []

    const itemIds = Array.from(new Set(rows.map((r) => r.item_id)))
    const { data: itemRows } = await this.client
      .from('items')
      .select('*')
      .in('id', itemIds)
      .returns<DbItemRow[]>()

    const itemsById = new Map((itemRows ?? []).map((i) => [i.id, i]))
    const ownerIds = (itemRows ?? []).map((i) => i.owner_id)
    const profilesMap = await this.fetchPublicProfiles([
      ...ownerIds,
      viewer.id,
    ])

    const results: Array<{ claim: Claim; item: Item }> = []
    for (const c of rows) {
      const iRow = itemsById.get(c.item_id)
      if (!iRow) continue
      const [claim, item] = await Promise.all([
        this.enrichClaimRow(c, profilesMap, iRow.owner_id, viewer.id),
        this.mapItemRow(iRow, viewer, profilesMap),
      ])
      results.push({ claim, item })
    }
    return results
  }

  async listClaimsToReview(): Promise<
    Array<{ claim: Claim; item: Item; secret: ItemSecret }>
  > {
    const viewer = await this.getCurrentUser()
    if (!viewer) return []

    const { data: myItems } = await this.client
      .from('items')
      .select('*')
      .eq('owner_id', viewer.id)
      .returns<DbItemRow[]>()

    const itemsList = myItems ?? []
    if (itemsList.length === 0) return []
    const itemIds = itemsList.map((i) => i.id)

    const [{ data: pendingClaims }, { data: secrets }] = await Promise.all([
      this.client
        .from('claims')
        .select('*')
        .in('item_id', itemIds)
        .eq('status', 'pending')
        .returns<DbClaimRow[]>(),
      this.client
        .from('item_secrets')
        .select('*')
        .in('item_id', itemIds)
        .returns<DbItemSecretRow[]>(),
    ])

    const itemsMap = new Map(itemsList.map((i) => [i.id, i]))
    const secretsMap = new Map((secrets ?? []).map((s) => [s.item_id, s]))
    const claimsList = pendingClaims ?? []
    const profilesMap = await this.fetchPublicProfiles([
      viewer.id,
      ...claimsList.map((c) => c.claimant_id),
    ])

    const results: Array<{ claim: Claim; item: Item; secret: ItemSecret }> = []
    for (const c of claimsList) {
      const iRow = itemsMap.get(c.item_id)
      const sRow = secretsMap.get(c.item_id)
      if (!iRow || !sRow) continue
      const [claim, item] = await Promise.all([
        this.enrichClaimRow(c, profilesMap, iRow.owner_id, viewer.id),
        this.mapItemRow(iRow, viewer, profilesMap),
      ])
      results.push({ claim, item, secret: { ...sRow } })
    }
    return results
  }

  async submitClaim(input: SubmitClaimInput): Promise<Claim> {
    const viewer = await this.getCurrentUser()
    if (!viewer) throw new Error('Please sign in to submit a claim.')

    const proofPath = input.proof_photo
      ? await this.uploadPhoto('private-proofs', viewer.id, input.proof_photo, 0)
      : null

    const { data, error } = await this.client.rpc('submit_claim', {
      p_item_id: input.item_id,
      p_answer: input.answer,
      p_proof_photo: proofPath,
      p_contact_method: input.contact_method,
      p_contact_value: input.contact_value,
    })

    if (error || !data) {
      throw new Error(error?.message ?? 'Could not submit claim.')
    }
    const row = data as DbClaimRow
    const profilesMap = await this.fetchPublicProfiles([viewer.id])
    return this.enrichClaimRow(row, profilesMap, '', viewer.id)
  }

  async decideClaim(
    claimId: string,
    decision: 'approved' | 'rejected',
    rejectReason?: string,
  ): Promise<Claim> {
    const viewer = await this.getCurrentUser()
    if (!viewer) throw new Error('Authentication required.')

    const { data, error } = await this.client.rpc('decide_claim', {
      p_claim_id: claimId,
      p_decision: decision,
      p_reject_reason: rejectReason ?? null,
    })
    if (error || !data) {
      throw new Error(error?.message ?? 'Decision failed.')
    }
    const row = data as DbClaimRow
    const profilesMap = await this.fetchPublicProfiles([row.claimant_id])
    return this.enrichClaimRow(row, profilesMap, viewer.id, viewer.id)
  }

  async withdrawClaim(claimId: string): Promise<Claim> {
    const viewer = await this.getCurrentUser()
    if (!viewer) throw new Error('Authentication required.')

    const { data, error } = await this.client.rpc('withdraw_claim', {
      p_claim_id: claimId,
    })
    if (error || !data) {
      throw new Error(error?.message ?? 'Withdraw failed.')
    }
    const row = data as DbClaimRow
    const profilesMap = await this.fetchPublicProfiles([viewer.id])
    return this.enrichClaimRow(row, profilesMap, '', viewer.id)
  }

  async confirmHandover(itemId: string, handoverCode: string): Promise<Item> {
    const viewer = await this.getCurrentUser()
    const { data, error } = await this.client.rpc('confirm_handover', {
      p_item_id: itemId,
      p_handover_code: handoverCode,
    })
    if (error || !data) {
      throw new Error(error?.message ?? 'Handover verification failed.')
    }
    const row = data as DbItemRow
    const ownersMap = await this.fetchPublicProfiles([row.owner_id])

    // Auto-cleanup returned item, claims & storage photos shortly after both parties see Handover complete.
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        void this.cleanupReturnedItem(itemId).catch(() => {
          // Handle cleanup errors gracefully without failing handover confirmation
        })
      }, APP_CONFIG.handoverCleanupDelayMs)
    }

    return this.mapItemRow(row, viewer, ownersMap)
  }

  async listNotifications(): Promise<AppNotification[]> {
    const viewer = await this.getCurrentUser()
    if (!viewer) return []

    const { data } = await this.client
      .from('notifications')
      .select('*')
      .eq('user_id', viewer.id)
      .order('created_at', { ascending: false })
      .returns<DbNotificationRow[]>()

    return (data ?? []).map((n) => ({ ...n }))
  }

  async markNotificationRead(id: string): Promise<void> {
    await this.client.from('notifications').update({ read: true }).eq('id', id)
  }

  async markAllNotificationsRead(): Promise<void> {
    const viewer = await this.getCurrentUser()
    if (!viewer) return
    await this.client
      .from('notifications')
      .update({ read: true })
      .eq('user_id', viewer.id)
      .eq('read', false)
  }

  subscribeNotifications(callback: () => void): () => void {
    const channel = this.client
      .channel('campusfind-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => callback(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items' },
        () => callback(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'claims' },
        () => callback(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campus_metrics' },
        () => callback(),
      )
      .subscribe()

    return () => {
      void this.client.removeChannel(channel)
    }
  }

  async listMatchesForItem(
    itemId: string,
  ): Promise<Array<{ match: MatchRecord; otherItem: Item }>> {
    const viewer = await this.getCurrentUser()
    const { data: matchRows } = await this.client
      .from('matches')
      .select('*')
      .or(`lost_id.eq.${itemId},found_id.eq.${itemId}`)
      .order('score', { ascending: false })
      .returns<DbMatchRow[]>()

    const matches = matchRows ?? []
    if (matches.length === 0) return []

    const otherIds = matches.map((m) =>
      m.lost_id === itemId ? m.found_id : m.lost_id,
    )
    const { data: itemRows } = await this.client
      .from('items')
      .select('*')
      .in('id', otherIds)
      .returns<DbItemRow[]>()

    const itemsMap = new Map((itemRows ?? []).map((i) => [i.id, i]))
    const ownersMap = await this.fetchPublicProfiles(
      (itemRows ?? []).map((i) => i.owner_id),
    )

    const out: Array<{ match: MatchRecord; otherItem: Item }> = []
    for (const m of matches) {
      const otherId = m.lost_id === itemId ? m.found_id : m.lost_id
      const otherRow = itemsMap.get(otherId)
      if (!otherRow) continue
      const mapped = await this.mapItemRow(otherRow, viewer, ownersMap)
      out.push({ match: { ...m }, otherItem: mapped })
    }
    return out
  }

  async listDeskItems(): Promise<Item[]> {
    const viewer = await this.getCurrentUser()
    if (!viewer || viewer.role !== 'security') {
      throw new Error('Security Desk access required.')
    }
    const { data: rows } = await this.client
      .from('items')
      .select('*')
      .order('created_at', { ascending: false })
      .returns<DbItemRow[]>()

    const list = rows ?? []
    const ownersMap = await this.fetchPublicProfiles(list.map((i) => i.owner_id))
    return Promise.all(list.map((r) => this.mapItemRow(r, viewer, ownersMap)))
  }

  async markReceivedAtDesk(itemId: string): Promise<Item> {
    const viewer = await this.getCurrentUser()
    const { data, error } = await this.client.rpc('mark_received_at_desk', {
      p_item_id: itemId,
    })
    if (error || !data) {
      throw new Error(error?.message ?? 'Could not mark item received.')
    }
    const row = data as DbItemRow
    const ownersMap = await this.fetchPublicProfiles([row.owner_id])
    return this.mapItemRow(row, viewer, ownersMap)
  }

  async getStats(): Promise<CampusStats> {
    const [{ data: itemRows }, { data: metricsRow }] = await Promise.all([
      this.client
        .from('items')
        .select('id, type, status, location')
        .returns<
          Array<{
            id: string
            type: ItemType
            status: ItemStatus
            location: CampusLocation
          }>
        >(),
      this.client
        .from('campus_metrics')
        .select('reunited_count, total_return_hours, return_samples')
        .eq('id', 1)
        .maybeSingle<{
          reunited_count: number
          total_return_hours: number
          return_samples: number
        }>(),
    ])

    const items = itemRows ?? []
    const active = items.filter((i) => i.status !== 'returned')

    const locationCounts = new Map<CampusLocation, number>()
    items
      .filter((i) => i.type === 'lost')
      .forEach((i) => {
        locationCounts.set(i.location, (locationCounts.get(i.location) ?? 0) + 1)
      })

    const topHotspots = Array.from(locationCounts.entries())
      .map(([location, c]) => ({ location, count: c }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)

    const reunitedCount = metricsRow?.reunited_count ?? 0
    const totalHours = metricsRow?.total_return_hours ?? 0
    const samples = metricsRow?.return_samples ?? 0

    return {
      itemsReunited: reunitedCount,
      activeReports: active.length,
      avgReturnHours: samples > 0 ? Math.round(totalHours / samples) : 14,
      topHotspots,
    }
  }
}
