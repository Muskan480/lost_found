import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DemoCampusFindApi } from '../api/demoApi'

describe('Definition of Done End-to-End Flow', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('completes the full Aarav -> Security -> Meera -> Aarav -> Security Returned journey and updates impact stats', async () => {
    const api = new DemoCampusFindApi()
    const initialStats = await api.getStats()

    // 1. Aarav reports a Found item with photo, verification question & Security Desk handover
    await api.signInDemo('aarav')
    const created = await api.createItem({
      type: 'found',
      title: 'Garmin Instinct Smartwatch',
      category: 'Electronics',
      description: 'Found near running track pavilion.',
      location: 'Sports Ground',
      occurred_at: new Date().toISOString(),
      photos: ['data:image/png;base64,iVBORw0KGgo='],
      private_details: 'Orange keeper loop on black strap',
      verification_question: 'What color is the strap keeper loop?',
      expected_answer: 'Orange',
      handover_method: 'security_desk',
      contact_method: 'security_desk',
      contact_value: '',
    })
    expect(created.held_at_desk).toBe(false)
    expect(created.status).toBe('found')

    // 2. Security marks it received at desk
    await api.signInDemo('security')
    const received = await api.markReceivedAtDesk(created.id)
    expect(received.held_at_desk).toBe(true)

    // 3. Meera finds it via search and submits a claim
    await api.signInDemo('meera')
    const searchResults = await api.listItems({ q: 'Garmin Instinct' })
    expect(searchResults.some((i) => i.id === created.id)).toBe(true)

    const submitted = await api.submitClaim({
      item_id: created.id,
      answer: 'It has an orange keeper loop on the black strap.',
      contact_method: 'security_desk',
      contact_value: '',
    })
    expect(submitted.status).toBe('pending')

    // 4. Aarav gets notification and approves
    await api.signInDemo('aarav')
    const aaravNotifs = await api.listNotifications()
    expect(
      aaravNotifs.some(
        (n) => n.type === 'new_claim' && n.item_id === created.id,
      ),
    ).toBe(true)

    const approved = await api.decideClaim(submitted.id, 'approved')
    expect(approved.status).toBe('approved')

    // 5. Meera sees the 6-digit handover code
    await api.signInDemo('meera')
    const meeraClaims = await api.listClaimsForItem(created.id)
    const handoverCode = meeraClaims[0].handover_code
    expect(handoverCode).toMatch(/^\d{6}$/)

    // 6. Security enters the code -> status Returned & impact stats update
    await api.signInDemo('security')
    const returned = await api.confirmHandover(created.id, handoverCode!)
    expect(returned.status).toBe('returned')

    const updatedStats = await api.getStats()
    expect(updatedStats.itemsReunited).toBe(initialStats.itemsReunited + 1)
    expect(updatedStats.activeReports).toBe(initialStats.activeReports)

    // 7. After auto-cleanup timer runs, item is removed while reunited stats stay incremented
    await vi.advanceTimersByTimeAsync(9000)
    expect(await api.getItem(created.id)).toBeNull()

    const statsAfterCleanup = await api.getStats()
    expect(statsAfterCleanup.itemsReunited).toBe(
      initialStats.itemsReunited + 1,
    )
    expect(statsAfterCleanup.activeReports).toBe(initialStats.activeReports)
  })
})
