import type {
  AppNotification,
  AuthCredentials,
  CampusStats,
  Claim,
  CreateItemInput,
  Item,
  ItemFilters,
  ItemSecret,
  ItemWithViewerContext,
  MatchRecord,
  Profile,
  SubmitClaimInput,
  UpdateItemInput,
} from '../../types'

export type DemoAccountKey = 'aarav' | 'meera' | 'security'

export class EmailConfirmationRequiredError extends Error {
  constructor(
    message = 'Account created! Check your Poornima University email inbox to confirm your account before signing in.',
  ) {
    super(message)
    this.name = 'EmailConfirmationRequiredError'
  }
}

export interface CampusFindApi {
  readonly mode: 'demo' | 'supabase'

  // Auth
  getCurrentUser(): Promise<Profile | null>
  signIn(email: string, password: string): Promise<Profile>
  signUp(credentials: AuthCredentials): Promise<Profile>
  signInDemo(accountKey: DemoAccountKey): Promise<Profile>
  signOut(): Promise<void>
  onAuthStateChange(callback: (user: Profile | null) => void): () => void

  // Items
  listItems(filters?: ItemFilters): Promise<Item[]>
  getItem(id: string): Promise<ItemWithViewerContext | null>
  createItem(input: CreateItemInput): Promise<Item>
  updateItem(id: string, input: UpdateItemInput): Promise<Item>
  deleteItem(id: string): Promise<void>
  cleanupReturnedItem(id: string): Promise<void>
  reopenItem(id: string): Promise<Item>
  closeItem(id: string): Promise<Item>

  // Claims & Handover
  listClaimsForItem(itemId: string): Promise<Claim[]>
  listMyClaims(): Promise<Array<{ claim: Claim; item: Item }>>
  listClaimsToReview(): Promise<
    Array<{ claim: Claim; item: Item; secret: ItemSecret }>
  >
  submitClaim(input: SubmitClaimInput): Promise<Claim>
  decideClaim(
    claimId: string,
    decision: 'approved' | 'rejected',
    rejectReason?: string,
  ): Promise<Claim>
  withdrawClaim(claimId: string): Promise<Claim>
  confirmHandover(itemId: string, handoverCode: string): Promise<Item>

  // Notifications
  listNotifications(): Promise<AppNotification[]>
  markNotificationRead(id: string): Promise<void>
  markAllNotificationsRead(): Promise<void>
  subscribeNotifications(callback: () => void): () => void

  // Matches, Security Desk & Impact Stats
  listMatchesForItem(
    itemId: string,
  ): Promise<Array<{ match: MatchRecord; otherItem: Item }>>
  listDeskItems(): Promise<Item[]>
  markReceivedAtDesk(itemId: string): Promise<Item>
  getStats(): Promise<CampusStats>
  resetDemoData?(): Promise<void>
}
