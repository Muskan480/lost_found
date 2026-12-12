export const APP_CONFIG = {
  appName: 'CampusFind',
  collegeName: 'Poornima University',
  allowedEmailDomains: ['poornima.edu.in'] as readonly string[],
  campusLocations: [
    'Main Gate',
    'Library',
    'Canteen',
    'Block A',
    'Block B',
    'Hostel',
    'Sports Ground',
    'Parking',
    'Auditorium',
    'Admin Block',
  ] as readonly string[],
  securityPickupPoint: {
    name: 'Security Desk',
    location: 'Main Gate',
    hours: '9am-6pm',
    label: 'Security Desk, Main Gate, 9am-6pm',
  },
  categories: [
    'Electronics',
    'ID Cards',
    'Books',
    'Clothing',
    'Others',
  ] as readonly string[],
  maxClaimAttempts: 3,
  maxPhotosPerItem: 5,
  handoverCleanupDelayMs: 8000,
} as const

export type CampusLocation = (typeof APP_CONFIG.campusLocations)[number]
export type ItemCategory = (typeof APP_CONFIG.categories)[number]

export const STATUS_META = {
  lost: {
    label: 'Lost',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  found: {
    label: 'Found',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    dotClass: 'bg-blue-500',
  },
  claimed: {
    label: 'Claimed',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    dotClass: 'bg-violet-500',
  },
  returned: {
    label: 'Returned',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
} as const

export const DEMO_ACCOUNTS = [
  {
    key: 'aarav',
    label: 'Aarav',
    fullName: 'Aarav Sharma',
    email: `aarav@${APP_CONFIG.allowedEmailDomains[0]}`,
    role: 'student' as const,
    hint: 'Student • 1 claim to review',
  },
  {
    key: 'meera',
    label: 'Meera',
    fullName: 'Meera Nair',
    email: `meera@${APP_CONFIG.allowedEmailDomains[0]}`,
    role: 'student' as const,
    hint: 'Student • Active seeker',
  },
  {
    key: 'security',
    label: 'Security Desk',
    fullName: 'Campus Security Desk',
    email: `security@${APP_CONFIG.allowedEmailDomains[0]}`,
    role: 'security' as const,
    hint: 'Security Staff • Full desk & stats',
  },
] as const

export function isAllowedCollegeEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase()
  const atIndex = normalized.lastIndexOf('@')
  if (atIndex <= 0) return false
  const domain = normalized.slice(atIndex + 1)
  return APP_CONFIG.allowedEmailDomains.some(
    (allowed) => allowed.toLowerCase() === domain,
  )
}
