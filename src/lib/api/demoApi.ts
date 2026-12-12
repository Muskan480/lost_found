import { differenceInHours, isAfter, isBefore, parseISO, startOfDay, endOfDay } from 'date-fns'
import {
  APP_CONFIG,
  DEMO_ACCOUNTS,
  isAllowedCollegeEmail,
  type CampusLocation,
} from '../../config'
import type {
  AppNotification,
  AuthCredentials,
  CampusStats,
  Claim,
  ContactInfo,
  CreateItemInput,
  Item,
  ItemFilters,
  ItemSecret,
  ItemWithViewerContext,
  MatchRecord,
  Profile,
  PublicProfile,
  SubmitClaimInput,
  UpdateItemInput,
} from '../../types'
import { createSeedState, type DemoStoreState } from './seedData'
import type { CampusFindApi, DemoAccountKey } from './types'
import { findMatchesForItem } from '../matching'

const STORAGE_KEY = 'campusfind_demo_state_v2'
const LEGACY_STORAGE_KEY = 'campusfind_demo_state_v1'

function ensureDemoProfiles(state: DemoStoreState): boolean {
  let changed = false
  for (const acct of DEMO_ACCOUNTS) {
    const existing = state.profiles.find(
      (p) =>
        p.email.toLowerCase() === acct.email.toLowerCase() ||
        p.id === `user-${acct.key}`,
    )
    if (!existing) {
      state.profiles.push({
        id: `user-${acct.key}`,
        full_name: acct.fullName,
        avatar_url: null,
        role: acct.role,
        email: acct.email,
      })
      changed = true
    } else if (
      existing.email.toLowerCase() !== acct.email.toLowerCase() ||
      existing.role !== acct.role
    ) {
      existing.email = acct.email
      existing.role = acct.role
      changed = true
    }
  }
  return changed
}

function cloneState(state: DemoStoreState): DemoStoreState {
  return JSON.parse(JSON.stringify(state)) as DemoStoreState
}

function loadState(): DemoStoreState {
  try {
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY)
    } catch {
      // Ignore storage removal errors
    }
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const seeded = createSeedState()
      ensureDemoProfiles(seeded)
      seeded.currentUserId = null
      saveState(seeded)
      return seeded
    }
    const parsed = JSON.parse(raw) as DemoStoreState
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.profiles)) {
      const seeded = createSeedState()
      ensureDemoProfiles(seeded)
      seeded.currentUserId = null
      saveState(seeded)
      return seeded
    }
    if (ensureDemoProfiles(parsed)) {
      saveState(parsed)
    }
    return parsed
  } catch {
    const seeded = createSeedState()
    ensureDemoProfiles(seeded)
    seeded.currentUserId = null
    return seeded
  }
}

function saveState(state: DemoStoreState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Fallback on storage quota errors: drop draft and trim data-URL photos on older items
    try {
      window.localStorage.removeItem('campusfind_report_draft_v1')
      const trimmed: DemoStoreState = {
        ...state,
        items: state.items.map((item, idx) =>
          idx < 5
            ? item
            : { ...item, photos: item.photos.filter((p) => !p.startsWith('data:image/jpeg') && !p.startsWith('data:image/png')) },
        ),
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
    } catch {
      // In-memory state remains intact even if storage is unavailable
    }
  }
}

function toPublicProfile(profile: Profile | undefined): PublicProfile | undefined {
  if (!profile) return undefined
  return {
    id: profile.id,
    full_name: profile.full_name,
    avatar_url: profile.avatar_url,
  }
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function generateHandoverCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export class DemoCampusFindApi implements CampusFindApi {
  readonly mode = 'demo' as const
  private state: DemoStoreState
  private authListeners = new Set<(user: Profile | null) => void>()
  private notifListeners = new Set<() => void>()

  constructor() {
    this.state = loadState()
  }

  private persist(): void {
    saveState(this.state)
  }

  private getViewer(): Profile | null {
    if (!this.state.currentUserId) return null
    return (
      this.state.profiles.find((p) => p.id === this.state.currentUserId) ?? null
    )
  }

  private notifyAuth(): void {
    const user = this.getViewer()
    this.authListeners.forEach((cb) => cb(user ? { ...user } : null))
  }

  private notifySubscribers(): void {
    this.notifListeners.forEach((cb) => cb())
  }

  private canViewIdCardPhotos(item: Item, viewer: Profile | null): boolean {
    if (item.category !== 'ID Cards') return true
    if (!viewer) return false
    if (viewer.id === item.owner_id || viewer.role === 'security') return true
    return this.state.claims.some(
      (c) =>
        c.item_id === item.id &&
        c.claimant_id === viewer.id &&
        c.status === 'approved',
    )
  }

  private formatItemForViewer(item: Item, viewer: Profile | null): Item {
    const ownerProfile = this.state.profiles.find((p) => p.id === item.owner_id)
    const canSeePhotos = this.canViewIdCardPhotos(item, viewer)
    return {
      ...item,
      photos: canSeePhotos ? [...item.photos] : [],
      is_photo_redacted: !canSeePhotos && item.photos.length > 0,
      owner: toPublicProfile(ownerProfile),
    }
  }

  private requireAuth(): Profile {
    const viewer = this.getViewer()
    if (!viewer) {
      throw new Error('Please sign in with your college email to continue.')
    }
    return viewer
  }

  async getCurrentUser(): Promise<Profile | null> {
    const viewer = this.getViewer()
    return viewer ? { ...viewer } : null
  }

  async signIn(email: string, password: string): Promise<Profile> {
    const cleanEmail = email.trim().toLowerCase()
    if (!isAllowedCollegeEmail(cleanEmail)) {
      throw new Error(
        `Please use your official @${APP_CONFIG.allowedEmailDomains.join(' or @')} college email.`,
      )
    }
    if (password.trim().length < 4) {
      throw new Error('Password must be at least 4 characters.')
    }
    if (ensureDemoProfiles(this.state)) {
      this.persist()
    }
    const existing = this.state.profiles.find(
      (p) => p.email.toLowerCase() === cleanEmail,
    )
    if (!existing) {
      throw new Error(
        'No account found for that email. Sign up first or use a demo login.',
      )
    }
    this.state.currentUserId = existing.id
    this.persist()
    this.notifyAuth()
    this.notifySubscribers()
    return { ...existing }
  }

  async signUp(credentials: AuthCredentials): Promise<Profile> {
    const cleanEmail = credentials.email.trim().toLowerCase()
    if (!isAllowedCollegeEmail(cleanEmail)) {
      throw new Error(
        `Registration is restricted to @${APP_CONFIG.allowedEmailDomains.join(', @')} email addresses.`,
      )
    }
    if (credentials.password.trim().length < 6) {
      throw new Error('Password must be at least 6 characters.')
    }
    const fullName = credentials.full_name?.trim()
    if (!fullName || fullName.length < 2) {
      throw new Error('Please enter your full name.')
    }
    const duplicate = this.state.profiles.find(
      (p) => p.email.toLowerCase() === cleanEmail,
    )
    if (duplicate) {
      throw new Error('An account with this college email already exists.')
    }

    const newProfile: Profile = {
      id: generateId('user'),
      full_name: fullName,
      avatar_url: null,
      role: 'student',
      email: cleanEmail,
    }
    this.state.profiles.push(newProfile)
    this.state.currentUserId = newProfile.id
    this.persist()
    this.notifyAuth()
    this.notifySubscribers()
    return { ...newProfile }
  }

  async signInDemo(accountKey: DemoAccountKey): Promise<Profile> {
    const target = DEMO_ACCOUNTS.find((a) => a.key === accountKey)
    if (!target) {
      throw new Error('Unknown demo account.')
    }
    if (ensureDemoProfiles(this.state)) {
      this.persist()
    }
    const profile =
      this.state.profiles.find(
        (p) => p.email.toLowerCase() === target.email.toLowerCase(),
      ) ??
      (() => {
        const created: Profile = {
          id: `user-${target.key}`,
          full_name: target.fullName,
          avatar_url: null,
          role: target.role,
          email: target.email,
        }
        this.state.profiles.push(created)
        return created
      })()
    this.state.currentUserId = profile.id
    this.persist()
    this.notifyAuth()
    this.notifySubscribers()
    return { ...profile }
  }

  async signOut(): Promise<void> {
    this.state.currentUserId = null
    this.persist()
    this.notifyAuth()
    this.notifySubscribers()
  }

  onAuthStateChange(callback: (user: Profile | null) => void): () => void {
    this.authListeners.add(callback)
    return () => {
      this.authListeners.delete(callback)
    }
  }

  async listItems(filters?: ItemFilters): Promise<Item[]> {
    const viewer = this.getViewer()
    let list = [...this.state.items]

    if (filters) {
      if (filters.type && filters.type !== 'all') {
        list = list.filter((i) => i.type === filters.type)
      }
      if (filters.category && filters.category !== 'all') {
        list = list.filter((i) => i.category === filters.category)
      }
      if (filters.location && filters.location !== 'all') {
        list = list.filter((i) => i.location === filters.location)
      }
      if (filters.status && filters.status !== 'all') {
        list = list.filter((i) => i.status === filters.status)
      }
      if (filters.q && filters.q.trim()) {
        const query = filters.q.trim().toLowerCase()
        list = list.filter(
          (i) =>
            i.title.toLowerCase().includes(query) ||
            i.description.toLowerCase().includes(query) ||
            i.location.toLowerCase().includes(query) ||
            (i.location_detail?.toLowerCase().includes(query) ?? false) ||
            i.category.toLowerCase().includes(query),
        )
      }
      if (filters.dateFrom) {
        const from = startOfDay(parseISO(filters.dateFrom))
        list = list.filter((i) => !isBefore(parseISO(i.occurred_at), from))
      }
      if (filters.dateTo) {
        const to = endOfDay(parseISO(filters.dateTo))
        list = list.filter((i) => !isAfter(parseISO(i.occurred_at), to))
      }
    }

    list.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )

    return list.map((item) => this.formatItemForViewer(item, viewer))
  }

  async getItem(id: string): Promise<ItemWithViewerContext | null> {
    const found = this.state.items.find((i) => i.id === id)
    if (!found) return null

    const viewer = this.getViewer()
    const formattedItem = this.formatItemForViewer(found, viewer)
    const isOwner = viewer?.id === found.owner_id
    const secret = isOwner
      ? this.state.secrets.find((s) => s.item_id === found.id) ?? null
      : null

    return {
      item: formattedItem,
      secret: secret ? { ...secret } : null,
    }
  }

  async createItem(input: CreateItemInput): Promise<Item> {
    const viewer = this.requireAuth()
    const now = new Date().toISOString()

    if (isAfter(startOfDay(parseISO(input.occurred_at)), endOfDay(new Date()))) {
      throw new Error('Date cannot be in the future.')
    }

    const newItem: Item = {
      id: generateId('item'),
      owner_id: viewer.id,
      type: input.type,
      status: input.type === 'lost' ? 'lost' : 'found',
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      location: input.location,
      location_detail: input.location_detail?.trim() || null,
      occurred_at: input.occurred_at,
      photos: input.photos.slice(0, APP_CONFIG.maxPhotosPerItem),
      verification_question: input.verification_question.trim(),
      handover_method: input.handover_method,
      held_at_desk: false,
      created_at: now,
    }

    const newSecret: ItemSecret = {
      item_id: newItem.id,
      private_details: input.private_details.trim(),
      expected_answer: input.expected_answer.trim(),
      contact_method: input.contact_method,
      contact_value:
        input.contact_method === 'security_desk'
          ? APP_CONFIG.securityPickupPoint.label
          : input.contact_value.trim(),
    }

    this.state.items.unshift(newItem)
    this.state.secrets.push(newSecret)

    const computedMatches = findMatchesForItem(
      newItem,
      this.state.items.filter((i) => i.id !== newItem.id),
    )

    computedMatches.forEach(({ candidate, score, reasons }) => {
      const lostId = newItem.type === 'lost' ? newItem.id : candidate.id
      const foundId = newItem.type === 'found' ? newItem.id : candidate.id
      const matchRecord: MatchRecord = {
        id: generateId('match'),
        lost_id: lostId,
        found_id: foundId,
        score,
        reasons,
        created_at: now,
      }
      this.state.matches.unshift(matchRecord)

      this.state.notifications.unshift({
        id: generateId('notif'),
        user_id: candidate.owner_id,
        type: 'possible_match',
        title: 'Possible match found',
        body: `"${newItem.title}" at ${newItem.location} matches your ${candidate.type} report (${reasons.join(', ')}).`,
        item_id: newItem.id,
        claim_id: null,
        read: false,
        created_at: now,
      })
    })

    this.persist()
    this.notifySubscribers()
    return this.formatItemForViewer(newItem, viewer)
  }

  async updateItem(id: string, input: UpdateItemInput): Promise<Item> {
    const viewer = this.requireAuth()
    const item = this.state.items.find((i) => i.id === id)
    if (!item) throw new Error('Item not found.')
    if (item.owner_id !== viewer.id) {
      throw new Error('Only the item poster can edit this listing.')
    }

    if (input.title !== undefined) item.title = input.title.trim()
    if (input.description !== undefined) item.description = input.description.trim()
    if (input.location !== undefined) item.location = input.location
    if (input.location_detail !== undefined) {
      item.location_detail = input.location_detail.trim() || null
    }
    if (input.verification_question !== undefined) {
      item.verification_question = input.verification_question.trim()
    }
    if (input.handover_method !== undefined) {
      item.handover_method = input.handover_method
    }

    this.persist()
    return this.formatItemForViewer(item, viewer)
  }

  private removeItemRecords(itemId: string): void {
    const claimIds = new Set(
      this.state.claims.filter((c) => c.item_id === itemId).map((c) => c.id),
    )
    this.state.items = this.state.items.filter((i) => i.id !== itemId)
    this.state.secrets = this.state.secrets.filter((s) => s.item_id !== itemId)
    this.state.claims = this.state.claims.filter((c) => c.item_id !== itemId)
    this.state.contacts = this.state.contacts.filter(
      (ct) => !claimIds.has(ct.claim_id),
    )
    this.state.matches = this.state.matches.filter(
      (m) => m.lost_id !== itemId && m.found_id !== itemId,
    )
    this.state.notifications = this.state.notifications.filter(
      (n) => n.item_id !== itemId,
    )
  }

  private archiveReturnedItemStats(item: Item): void {
    this.state.archivedReturnedCount =
      (this.state.archivedReturnedCount ?? 0) + 1
    const claim = this.state.claims.find(
      (c) => c.item_id === item.id && c.status === 'approved' && c.decided_at,
    )
    if (claim?.decided_at) {
      const hrs = Math.max(
        1,
        differenceInHours(parseISO(claim.decided_at), parseISO(item.created_at)),
      )
      this.state.archivedReturnHoursTotal =
        (this.state.archivedReturnHoursTotal ?? 0) + hrs
      this.state.archivedReturnSamples =
        (this.state.archivedReturnSamples ?? 0) + 1
    }
  }

  async deleteItem(id: string): Promise<void> {
    const viewer = this.requireAuth()
    const item = this.state.items.find((i) => i.id === id)
    if (!item) throw new Error('Item not found.')
    if (item.owner_id !== viewer.id) {
      throw new Error('Only the item poster can delete this report.')
    }
    if (item.status === 'returned') {
      this.archiveReturnedItemStats(item)
    }
    this.removeItemRecords(id)
    this.persist()
    this.notifySubscribers()
  }

  async cleanupReturnedItem(id: string): Promise<void> {
    const item = this.state.items.find((i) => i.id === id)
    if (!item || item.status !== 'returned') return
    this.archiveReturnedItemStats(item)
    this.removeItemRecords(id)
    this.persist()
    this.notifySubscribers()
  }

  async reopenItem(id: string): Promise<Item> {
    const viewer = this.requireAuth()
    const item = this.state.items.find((i) => i.id === id)
    if (!item) throw new Error('Item not found.')
    if (item.owner_id !== viewer.id) {
      throw new Error('Only the poster can reopen this item.')
    }
    item.status = item.type === 'lost' ? 'lost' : 'found'
    this.state.claims.forEach((c) => {
      if (c.item_id === item.id && c.status === 'approved') {
        c.status = 'withdrawn'
      }
    })
    this.persist()
    return this.formatItemForViewer(item, viewer)
  }

  async closeItem(id: string): Promise<Item> {
    const viewer = this.requireAuth()
    const item = this.state.items.find((i) => i.id === id)
    if (!item) throw new Error('Item not found.')
    if (item.owner_id !== viewer.id) {
      throw new Error('Only the poster can close this item.')
    }
    item.status = 'returned'
    this.persist()
    return this.formatItemForViewer(item, viewer)
  }

  private enrichClaim(claim: Claim, viewer: Profile): Claim {
    const item = this.state.items.find((i) => i.id === claim.item_id)
    const claimantProfile = this.state.profiles.find(
      (p) => p.id === claim.claimant_id,
    )
    const isPoster = item?.owner_id === viewer.id
    const isClaimant = claim.claimant_id === viewer.id
    const isSecurity = viewer.role === 'security'

    // Owner of item sees the handover code:
    // For Found posts, claimant is the owner. For Lost posts, poster is the owner.
    const isItemOwner =
      item?.type === 'found' ? isClaimant : isPoster

    const otherPartyId = isPoster ? claim.claimant_id : item?.owner_id
    const otherContact =
      claim.status === 'approved' && (isPoster || isClaimant || isSecurity)
        ? this.state.contacts.find(
            (ct) => ct.claim_id === claim.id && ct.user_id === otherPartyId,
          ) ?? null
        : null

    return {
      ...claim,
      handover_code:
        claim.status === 'approved' && isItemOwner ? claim.handover_code : null,
      claimant: toPublicProfile(claimantProfile),
      other_party_contact: otherContact ? { ...otherContact } : null,
    }
  }

  async listClaimsForItem(itemId: string): Promise<Claim[]> {
    const viewer = this.getViewer()
    if (!viewer) return []
    const item = this.state.items.find((i) => i.id === itemId)
    if (!item) return []

    const claims = this.state.claims.filter((c) => {
      if (c.item_id !== itemId) return false
      return (
        item.owner_id === viewer.id ||
        c.claimant_id === viewer.id ||
        viewer.role === 'security'
      )
    })

    return claims.map((c) => this.enrichClaim(c, viewer))
  }

  async listMyClaims(): Promise<Array<{ claim: Claim; item: Item }>> {
    const viewer = this.requireAuth()
    return this.state.claims
      .filter((c) => c.claimant_id === viewer.id)
      .map((claim) => {
        const item = this.state.items.find((i) => i.id === claim.item_id)!
        return {
          claim: this.enrichClaim(claim, viewer),
          item: this.formatItemForViewer(item, viewer),
        }
      })
      .sort(
        (a, b) =>
          new Date(b.claim.created_at).getTime() -
          new Date(a.claim.created_at).getTime(),
      )
  }

  async listClaimsToReview(): Promise<
    Array<{ claim: Claim; item: Item; secret: ItemSecret }>
  > {
    const viewer = this.requireAuth()
    const myItems = this.state.items.filter((i) => i.owner_id === viewer.id)
    const myItemIds = new Set(myItems.map((i) => i.id))

    return this.state.claims
      .filter((c) => myItemIds.has(c.item_id) && c.status === 'pending')
      .map((claim) => {
        const item = myItems.find((i) => i.id === claim.item_id)!
        const secret = this.state.secrets.find((s) => s.item_id === item.id)!
        return {
          claim: this.enrichClaim(claim, viewer),
          item: this.formatItemForViewer(item, viewer),
          secret: { ...secret },
        }
      })
  }

  async submitClaim(input: SubmitClaimInput): Promise<Claim> {
    const viewer = this.requireAuth()
    const item = this.state.items.find((i) => i.id === input.item_id)
    if (!item) throw new Error('Item not found.')
    if (item.owner_id === viewer.id) {
      throw new Error('You cannot submit a claim on your own post.')
    }
    if (
      item.status === 'returned' ||
      item.status === 'claimed' ||
      this.state.claims.some(
        (c) => c.item_id === item.id && c.status === 'approved',
      )
    ) {
      throw new Error('This item is no longer accepting new claims.')
    }

    const userClaimsForItem = this.state.claims.filter(
      (c) => c.item_id === item.id && c.claimant_id === viewer.id,
    )
    if (userClaimsForItem.some((c) => c.status === 'pending')) {
      throw new Error('You already have a pending claim on this item.')
    }
    if (userClaimsForItem.length >= APP_CONFIG.maxClaimAttempts) {
      throw new Error(
        `Maximum ${APP_CONFIG.maxClaimAttempts} verification attempts reached for this item.`,
      )
    }

    const now = new Date().toISOString()
    const newClaim: Claim = {
      id: generateId('claim'),
      item_id: item.id,
      claimant_id: viewer.id,
      answer: input.answer.trim(),
      proof_photo: input.proof_photo ?? null,
      status: 'pending',
      reject_reason: null,
      handover_code: null,
      created_at: now,
      decided_at: null,
      contact_method: input.contact_method,
      contact_value:
        input.contact_method === 'security_desk'
          ? APP_CONFIG.securityPickupPoint.label
          : input.contact_value.trim(),
    }
    this.state.claims.unshift(newClaim)

    this.state.notifications.unshift({
      id: generateId('notif'),
      user_id: item.owner_id,
      type: 'new_claim',
      title: 'New verification claim to review',
      body: `${viewer.full_name} responded to your post "${item.title}".`,
      item_id: item.id,
      claim_id: newClaim.id,
      read: false,
      created_at: now,
    })

    this.persist()
    this.notifySubscribers()
    return this.enrichClaim(newClaim, viewer)
  }

  async decideClaim(
    claimId: string,
    decision: 'approved' | 'rejected',
    rejectReason?: string,
  ): Promise<Claim> {
    const viewer = this.requireAuth()
    const claim = this.state.claims.find((c) => c.id === claimId)
    if (!claim) throw new Error('Claim not found.')
    const item = this.state.items.find((i) => i.id === claim.item_id)
    if (!item) throw new Error('Item not found.')
    if (item.owner_id !== viewer.id) {
      throw new Error('Only the item poster can approve or reject claims.')
    }
    if (claim.status !== 'pending') {
      throw new Error('This claim has already been decided.')
    }

    const now = new Date().toISOString()
    claim.status = decision
    claim.decided_at = now

    if (decision === 'approved') {
      claim.handover_code = generateHandoverCode()
      item.status = item.type === 'found' ? 'claimed' : 'found'

      // Close other pending claims on this item
      this.state.claims.forEach((other) => {
        if (
          other.item_id === item.id &&
          other.id !== claim.id &&
          other.status === 'pending'
        ) {
          other.status = 'rejected'
          other.reject_reason = 'Another claim was verified and approved.'
          other.decided_at = now
        }
      })

      // Reveal contacts for both parties
      const secret = this.state.secrets.find((s) => s.item_id === item.id)
      const posterContact: ContactInfo = {
        id: generateId('contact'),
        claim_id: claim.id,
        user_id: item.owner_id,
        method: secret?.contact_method ?? 'security_desk',
        value:
          secret?.contact_value ?? APP_CONFIG.securityPickupPoint.label,
      }
      const claimantContact: ContactInfo = {
        id: generateId('contact'),
        claim_id: claim.id,
        user_id: claim.claimant_id,
        method: claim.contact_method ?? 'security_desk',
        value:
          claim.contact_value ?? APP_CONFIG.securityPickupPoint.label,
      }
      this.state.contacts.push(posterContact, claimantContact)

      this.state.notifications.unshift({
        id: generateId('notif'),
        user_id: claim.claimant_id,
        type: 'claim_approved',
        title: 'Claim approved! Ready for handover',
        body: `Your response for "${item.title}" was approved. Check handover instructions.`,
        item_id: item.id,
        claim_id: claim.id,
        read: false,
        created_at: now,
      })
    } else {
      claim.reject_reason = rejectReason?.trim() || null
      this.state.notifications.unshift({
        id: generateId('notif'),
        user_id: claim.claimant_id,
        type: 'claim_rejected',
        title: 'Verification needs another look',
        body: `Your claim on "${item.title}" was not approved${claim.reject_reason ? `: ${claim.reject_reason}` : '.'}`,
        item_id: item.id,
        claim_id: claim.id,
        read: false,
        created_at: now,
      })
    }

    this.persist()
    this.notifySubscribers()
    return this.enrichClaim(claim, viewer)
  }

  async withdrawClaim(claimId: string): Promise<Claim> {
    const viewer = this.requireAuth()
    const claim = this.state.claims.find((c) => c.id === claimId)
    if (!claim) throw new Error('Claim not found.')
    if (claim.claimant_id !== viewer.id) {
      throw new Error('You can only withdraw your own claim.')
    }
    if (claim.status !== 'pending') {
      throw new Error('Only pending claims can be withdrawn.')
    }
    claim.status = 'withdrawn'
    claim.decided_at = new Date().toISOString()
    this.persist()
    return this.enrichClaim(claim, viewer)
  }

  async confirmHandover(itemId: string, handoverCode: string): Promise<Item> {
    const viewer = this.requireAuth()
    const item = this.state.items.find((i) => i.id === itemId)
    if (!item) throw new Error('Item not found.')

    const approvedClaim = this.state.claims.find(
      (c) => c.item_id === itemId && c.status === 'approved',
    )
    if (!approvedClaim) {
      throw new Error('No approved claim found for this item.')
    }

    const canConfirm =
      viewer.role === 'security' ||
      (item.type === 'found'
        ? viewer.id === item.owner_id
        : viewer.id === approvedClaim.claimant_id)

    if (!canConfirm) {
      throw new Error('Only the item holder or Security Desk can confirm return.')
    }

    if (approvedClaim.handover_code !== handoverCode.trim()) {
      throw new Error('Invalid 6-digit handover code. Please double-check.')
    }

    const now = new Date().toISOString()
    item.status = 'returned'

    const recipients = new Set([item.owner_id, approvedClaim.claimant_id])
    recipients.forEach((uid) => {
      this.state.notifications.unshift({
        id: generateId('notif'),
        user_id: uid,
        type: 'item_returned',
        title: 'Item safely returned!',
        body: `"${item.title}" has been verified and marked Returned.`,
        item_id: item.id,
        claim_id: approvedClaim.id,
        read: false,
        created_at: now,
      })
    })

    this.persist()
    this.notifySubscribers()

    // Automatically clean up returned item, claims & photos shortly after handover
    window.setTimeout(() => {
      void this.cleanupReturnedItem(item.id)
    }, 8000)

    return this.formatItemForViewer(item, viewer)
  }

  async listNotifications(): Promise<AppNotification[]> {
    const viewer = this.getViewer()
    if (!viewer) return []
    return this.state.notifications
      .filter((n) => n.user_id === viewer.id)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      .map((n) => ({ ...n }))
  }

  async markNotificationRead(id: string): Promise<void> {
    const viewer = this.requireAuth()
    const notif = this.state.notifications.find(
      (n) => n.id === id && n.user_id === viewer.id,
    )
    if (notif) {
      notif.read = true
      this.persist()
      this.notifySubscribers()
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    const viewer = this.requireAuth()
    this.state.notifications.forEach((n) => {
      if (n.user_id === viewer.id) {
        n.read = true
      }
    })
    this.persist()
    this.notifySubscribers()
  }

  subscribeNotifications(callback: () => void): () => void {
    this.notifListeners.add(callback)
    return () => {
      this.notifListeners.delete(callback)
    }
  }

  async listMatchesForItem(
    itemId: string,
  ): Promise<Array<{ match: MatchRecord; otherItem: Item }>> {
    const viewer = this.getViewer()
    return this.state.matches
      .filter((m) => m.lost_id === itemId || m.found_id === itemId)
      .map((match) => {
        const otherId = match.lost_id === itemId ? match.found_id : match.lost_id
        const other = this.state.items.find((i) => i.id === otherId)
        if (!other) return null
        return {
          match: { ...match },
          otherItem: this.formatItemForViewer(other, viewer),
        }
      })
      .filter((x): x is { match: MatchRecord; otherItem: Item } => x !== null)
      .sort((a, b) => b.match.score - a.match.score)
  }

  async listDeskItems(): Promise<Item[]> {
    const viewer = this.requireAuth()
    if (viewer.role !== 'security') {
      throw new Error('Security Desk access required.')
    }
    return this.state.items
      .map((i) => this.formatItemForViewer(i, viewer))
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
  }

  async markReceivedAtDesk(itemId: string): Promise<Item> {
    const viewer = this.requireAuth()
    if (viewer.role !== 'security') {
      throw new Error('Only Security Desk staff can mark items received.')
    }
    const item = this.state.items.find((i) => i.id === itemId)
    if (!item) throw new Error('Item not found.')
    item.held_at_desk = true
    this.persist()
    this.notifySubscribers()
    return this.formatItemForViewer(item, viewer)
  }

  async getStats(): Promise<CampusStats> {
    const returned = this.state.items.filter((i) => i.status === 'returned')
    const active = this.state.items.filter((i) => i.status !== 'returned')

    let totalHours = this.state.archivedReturnHoursTotal ?? 0
    let countWithTime = this.state.archivedReturnSamples ?? 0
    returned.forEach((item) => {
      const claim = this.state.claims.find(
        (c) => c.item_id === item.id && c.status === 'approved' && c.decided_at,
      )
      if (claim?.decided_at) {
        const hrs = Math.max(
          1,
          differenceInHours(parseISO(claim.decided_at), parseISO(item.created_at)),
        )
        totalHours += hrs
        countWithTime += 1
      }
    })

    const locationCounts = new Map<CampusLocation, number>()
    this.state.items
      .filter((i) => i.type === 'lost')
      .forEach((i) => {
        locationCounts.set(i.location, (locationCounts.get(i.location) ?? 0) + 1)
      })

    const topHotspots = Array.from(locationCounts.entries())
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)

    return {
      itemsReunited:
        returned.length + (this.state.archivedReturnedCount ?? 0),
      activeReports: active.length,
      avgReturnHours:
        countWithTime > 0 ? Math.round(totalHours / countWithTime) : 14,
      topHotspots,
    }
  }

  async resetDemoData(): Promise<void> {
    const existingViewer = this.getViewer()
    this.state = cloneState(createSeedState())
    ensureDemoProfiles(this.state)
    if (
      existingViewer &&
      !this.state.profiles.some((p) => p.id === existingViewer.id)
    ) {
      this.state.profiles.push({ ...existingViewer })
    }
    this.state.currentUserId = existingViewer?.id ?? null
    this.persist()
    this.notifyAuth()
    this.notifySubscribers()
  }
}
