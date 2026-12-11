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
        contact_value: 'meera@college.edu.in',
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
})
