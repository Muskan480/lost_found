import type { CampusLocation, ItemCategory } from '../config'

export type UserRole = 'student' | 'security'

export interface Profile {
  id: string
  full_name: string
  avatar_url: string | null
  role: UserRole
  email: string
}

export interface PublicProfile {
  id: string
  full_name: string
  avatar_url: string | null
}

export type ItemType = 'lost' | 'found'
export type ItemStatus = 'lost' | 'found' | 'claimed' | 'returned'
export type HandoverMethod = 'direct' | 'security_desk'
export type ContactMethod = 'security_desk' | 'email' | 'phone'

export interface Item {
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
  owner?: PublicProfile
  is_photo_redacted?: boolean
}

export interface ItemSecret {
  item_id: string
  private_details: string
  expected_answer: string
  contact_method: ContactMethod
  contact_value: string
}

export interface ItemWithViewerContext {
  item: Item
  secret: ItemSecret | null
}

export type ClaimStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn'

export interface ContactInfo {
  id: string
  claim_id: string
  user_id: string
  method: ContactMethod
  value: string
}

export interface Claim {
  id: string
  item_id: string
  claimant_id: string
  answer: string
  proof_photo: string | null
  status: ClaimStatus
  reject_reason: string | null
  handover_code: string | null
  created_at: string
  decided_at: string | null
  claimant?: PublicProfile
  contact_method?: ContactMethod
  contact_value?: string
  other_party_contact?: ContactInfo | null
}

export type NotificationType =
  | 'new_claim'
  | 'claim_approved'
  | 'claim_rejected'
  | 'item_returned'
  | 'possible_match'

export interface AppNotification {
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

export interface MatchRecord {
  id: string
  lost_id: string
  found_id: string
  score: number
  reasons: string[]
  created_at: string
}

export interface ItemFilters {
  q?: string
  type?: ItemType | 'all'
  category?: ItemCategory | 'all'
  location?: CampusLocation | 'all'
  status?: ItemStatus | 'all'
  dateFrom?: string
  dateTo?: string
}

export interface CreateItemInput {
  type: ItemType
  title: string
  category: ItemCategory
  description: string
  location: CampusLocation
  location_detail?: string
  occurred_at: string
  photos: string[]
  private_details: string
  verification_question: string
  expected_answer: string
  handover_method: HandoverMethod
  contact_method: ContactMethod
  contact_value: string
}

export interface UpdateItemInput {
  title?: string
  description?: string
  location?: CampusLocation
  location_detail?: string
  verification_question?: string
  handover_method?: HandoverMethod
}

export interface SubmitClaimInput {
  item_id: string
  answer: string
  proof_photo?: string | null
  contact_method: ContactMethod
  contact_value: string
}

export interface CampusStats {
  itemsReunited: number
  activeReports: number
  avgReturnHours: number
  topHotspots: Array<{ location: CampusLocation; count: number }>
}

export interface AuthCredentials {
  email: string
  password: string
  full_name?: string
}
