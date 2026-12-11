import { beforeEach, describe, expect, it } from 'vitest'
import { DemoCampusFindApi } from '../api/demoApi'

describe('Phase 3 Differentiators (Smart Match, Security Desk, Stats)', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('auto-computes matches on createItem, notifies other poster, and lists matches', async () => {
    const api = new DemoCampusFindApi()

    await api.signInDemo('meera')
    const lost = await api.createItem({
      type: 'lost',
      title: 'Kindle Paperwhite E-Reader',
      category: 'Electronics',
      description: 'Lost my Kindle Paperwhite with fabric cover in Library.',
      location: 'Library',
      occurred_at: new Date().toISOString(),
      photos: [],
      private_details: 'Dark green fabric case',
      verification_question: 'What color is the fabric cover?',
      expected_answer: 'Dark green',
      handover_method: 'security_desk',
      contact_method: 'security_desk',
      contact_value: '',
    })

    await api.signInDemo('aarav')
    const found = await api.createItem({
      type: 'found',
      title: 'Found Kindle Paperwhite',
      category: 'Electronics',
      description: 'Found a Kindle Paperwhite near the Library study area.',
      location: 'Library',
      occurred_at: new Date().toISOString(),
      photos: [],
      private_details: 'Dark green cover',
      verification_question: 'What color is the protective case?',
      expected_answer: 'Dark green',
      handover_method: 'security_desk',
      contact_method: 'security_desk',
      contact_value: '',
    })

    const matches = await api.listMatchesForItem(found.id)
    expect(matches.length).toBeGreaterThanOrEqual(1)
    expect(matches[0].otherItem.id).toBe(lost.id)
    expect(matches[0].match.reasons).toEqual(
      expect.arrayContaining(['Same category', 'Same location']),
    )

    await api.signInDemo('meera')
    const notifs = await api.listNotifications()
    expect(
      notifs.some(
        (n) => n.type === 'possible_match' && n.item_id === found.id,
      ),
    ).toBe(true)
  })

  it('gates Security Desk actions to security role and updates stats on return', async () => {
    const api = new DemoCampusFindApi()
    const beforeStats = await api.getStats()

    // Student cannot call security desk actions
    await api.signInDemo('aarav')
    await expect(api.listDeskItems()).rejects.toThrow()
    await expect(api.markReceivedAtDesk('item-10')).rejects.toThrow()

    // Security marks item-10 received, Meera claims, Aarav approves, Security enters code -> Returned
    await api.signInDemo('security')
    const received = await api.markReceivedAtDesk('item-10')
    expect(received.held_at_desk).toBe(true)

    await api.signInDemo('meera')
    const claim = await api.submitClaim({
      item_id: 'item-10',
      answer: 'Receipt for coffee inside right pocket.',
      contact_method: 'security_desk',
      contact_value: '',
    })

    await api.signInDemo('aarav')
    await api.decideClaim(claim.id, 'approved')

    await api.signInDemo('meera')
    const meeraClaims = await api.listClaimsForItem('item-10')
    const code = meeraClaims[0].handover_code!

    await api.signInDemo('security')
    const returned = await api.confirmHandover('item-10', code)
    expect(returned.status).toBe('returned')

    const afterStats = await api.getStats()
    expect(afterStats.itemsReunited).toBe(beforeStats.itemsReunited + 1)
    expect(afterStats.activeReports).toBe(beforeStats.activeReports - 1)
  })
})
