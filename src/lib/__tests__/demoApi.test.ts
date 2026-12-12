import { beforeEach, describe, expect, it } from 'vitest'
import { APP_CONFIG, isAllowedCollegeEmail } from '../../config'
import { DemoCampusFindApi } from '../api/demoApi'

describe('College email validation', () => {
  it('accepts emails on allowed domain and rejects others', () => {
    expect(isAllowedCollegeEmail(`student@${APP_CONFIG.allowedEmailDomains[0]}`)).toBe(true)
    expect(isAllowedCollegeEmail(`STUDENT@${APP_CONFIG.allowedEmailDomains[0].toUpperCase()}`)).toBe(true)
    expect(isAllowedCollegeEmail('outsider@gmail.com')).toBe(false)
    expect(isAllowedCollegeEmail('not-an-email')).toBe(false)
  })
})

describe('DemoCampusFindApi Phase 1', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('seeds ~25 items across categories and redacts ID Card photos publicly', async () => {
    const api = new DemoCampusFindApi()
    const items = await api.listItems()
    expect(items.length).toBeGreaterThanOrEqual(24)

    const idCards = items.filter((i) => i.category === 'ID Cards')
    expect(idCards.length).toBeGreaterThan(0)
    idCards.forEach((card) => {
      expect(card.photos).toEqual([])
      expect(card.is_photo_redacted).toBe(true)
    })
  })

  it('gives Aarav 1 claim to review, 1 approved claim awaiting handover, and 1 returned item', async () => {
    const api = new DemoCampusFindApi()
    const aarav = await api.signInDemo('aarav')

    const toReview = await api.listClaimsToReview()
    expect(toReview).toHaveLength(1)

    const myClaims = await api.listMyClaims()
    const approvedAwaiting = myClaims.filter(
      ({ claim, item }) => claim.status === 'approved' && item.status !== 'returned',
    )
    expect(approvedAwaiting).toHaveLength(1)
    expect(approvedAwaiting[0].claim.handover_code).toMatch(/^\d{6}$/)

    const allItems = await api.listItems()
    const aaravReturned = allItems.filter(
      (i) => i.owner_id === aarav.id && i.status === 'returned',
    )
    expect(aaravReturned).toHaveLength(1)
  })

  it('rejects non-college email signup and future occurred_at dates', async () => {
    const api = new DemoCampusFindApi()
    await expect(
      api.signUp({
        email: 'hacker@gmail.com',
        password: 'password123',
        full_name: 'Outsider',
      }),
    ).rejects.toThrow()

    await api.signInDemo('meera')
    const tomorrow = new Date(Date.now() + 86_400_000 * 2).toISOString()
    await expect(
      api.createItem({
        type: 'lost',
        title: 'Test Notebook',
        category: 'Books',
        description: 'Red notebook lost in the library.',
        location: 'Library',
        occurred_at: tomorrow,
        photos: [],
        private_details: 'Initials M.N. on page 1',
        verification_question: 'What initials are on page 1?',
        expected_answer: 'M.N.',
        handover_method: 'direct',
        contact_method: 'email',
        contact_value: 'meera@poornima.edu.in',
      }),
    ).rejects.toThrow(/future/i)
  })

  it('allows creating an item and filters by query/category/location', async () => {
    const api = new DemoCampusFindApi()
    await api.signInDemo('meera')

    const created = await api.createItem({
      type: 'found',
      title: 'Unique Titanium Pen',
      category: 'Others',
      description: 'Found on bench outside Admin Block.',
      location: 'Admin Block',
      occurred_at: new Date().toISOString(),
      photos: [],
      private_details: 'Engraved with 2026',
      verification_question: 'What year is engraved on the clip?',
      expected_answer: '2026',
      handover_method: 'security_desk',
      contact_method: 'security_desk',
      contact_value: '',
    })

    const filtered = await api.listItems({
      q: 'Titanium',
      category: 'Others',
      location: 'Admin Block',
    })
    expect(filtered.some((i) => i.id === created.id)).toBe(true)

    // Non-owner cannot delete; owner can delete
    await api.signInDemo('aarav')
    await expect(api.deleteItem(created.id)).rejects.toThrow()

    await api.signInDemo('meera')
    await api.deleteItem(created.id)
    expect(await api.getItem(created.id)).toBeNull()
  })

  it('allows newly signed-up Poornima users to publish items visible to everyone and Security Desk', async () => {
    const api = new DemoCampusFindApi()
    const student = await api.signUp({
      email: 'rohan@poornima.edu.in',
      password: 'password123',
      full_name: 'Rohan Sharma',
    })

    const created = await api.createItem({
      type: 'lost',
      title: 'Casio Scientific Calculator',
      category: 'Electronics',
      description: 'Lost near Block A lab after morning lecture.',
      location: 'Block A',
      occurred_at: new Date().toISOString(),
      photos: [],
      private_details: 'Initials R.S. scratched on back cover',
      verification_question: 'What initials are scratched on the back cover?',
      expected_answer: 'R.S.',
      handover_method: 'direct',
      contact_method: 'email',
      contact_value: student.email ?? 'rohan@poornima.edu.in',
    })

    expect(created.owner_id).toBe(student.id)

    // Another student sees it in listItems
    await api.signInDemo('aarav')
    const publicItems = await api.listItems({ q: 'Casio Scientific' })
    expect(publicItems.some((i) => i.id === created.id)).toBe(true)

    // Security Desk sees all campus items (including direct-handover items)
    await api.signInDemo('security')
    const deskItems = await api.listDeskItems()
    expect(deskItems.some((i) => i.id === created.id)).toBe(true)
  })

  it('auto-initializes all 3 demo accounts even if persisted profiles are missing', async () => {
    window.localStorage.setItem(
      'campusfind_demo_state_v2',
      JSON.stringify({
        currentUserId: null,
        profiles: [],
        items: [],
        secrets: [],
        claims: [],
        contacts: [],
        notifications: [],
        matches: [],
        archivedReturnedCount: 0,
        archivedReturnHoursTotal: 0,
        archivedReturnSamples: 0,
      }),
    )

    const api = new DemoCampusFindApi()
    const aarav = await api.signInDemo('aarav')
    expect(aarav.email).toBe('aarav@poornima.edu.in')

    const meera = await api.signInDemo('meera')
    expect(meera.email).toBe('meera@poornima.edu.in')

    const security = await api.signInDemo('security')
    expect(security.role).toBe('security')
    expect(security.email).toBe('security@poornima.edu.in')
  })
})
