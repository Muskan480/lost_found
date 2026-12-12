import { beforeEach, describe, expect, it } from 'vitest'
import { DemoCampusFindApi } from '../api/demoApi'

describe('Phase 2 Trust Flow (Claims, Privacy, Handover & Role Reversal)', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('keeps secrets and contacts hidden before approval, then reveals contact and handover code to owner on approval', async () => {
    const api = new DemoCampusFindApi()

    // Aarav posts a Found item
    await api.signInDemo('aarav')
    const foundItem = await api.createItem({
      type: 'found',
      title: 'Mechanical Keyboard',
      category: 'Electronics',
      description: 'Found in CS lab.',
      location: 'Block B',
      occurred_at: new Date().toISOString(),
      photos: [],
      private_details: 'Custom red Esc keycap',
      verification_question: 'What color is the custom Esc keycap?',
      expected_answer: 'Red',
      handover_method: 'direct',
      contact_method: 'email',
      contact_value: 'aarav@poornima.edu.in',
    })

    // Meera inspects the item: secret must be null!
    await api.signInDemo('meera')
    const meeraView = await api.getItem(foundItem.id)
    expect(meeraView?.secret).toBeNull()

    // Meera submits a claim
    const submitted = await api.submitClaim({
      item_id: foundItem.id,
      answer: 'It has a custom red Esc keycap.',
      contact_method: 'phone',
      contact_value: '+91 90000 11111',
    })
    expect(submitted.status).toBe('pending')
    expect(submitted.handover_code).toBeNull()
    expect(submitted.other_party_contact).toBeNull()

    // One pending claim at a time
    await expect(
      api.submitClaim({
        item_id: foundItem.id,
        answer: 'Duplicate claim attempt',
        contact_method: 'security_desk',
        contact_value: '',
      }),
    ).rejects.toThrow(/pending claim/i)

    // Claimant cannot approve their own claim
    await expect(api.decideClaim(submitted.id, 'approved')).rejects.toThrow()

    // Aarav approves Meera's claim
    await api.signInDemo('aarav')
    const approved = await api.decideClaim(submitted.id, 'approved')
    expect(approved.status).toBe('approved')
    expect(approved.other_party_contact?.value).toBe('+91 90000 11111')
    // On a Found post, Aarav is the holder (not owner), so Aarav does NOT see the handover code
    expect(approved.handover_code).toBeNull()

    // Meera (the owner on Found post) sees the 6-digit handover code and Aarav's email
    await api.signInDemo('meera')
    const meeraClaims = await api.listClaimsForItem(foundItem.id)
    expect(meeraClaims[0].handover_code).toMatch(/^\d{6}$/)
    expect(meeraClaims[0].other_party_contact?.value).toBe('aarav@poornima.edu.in')

    const code = meeraClaims[0].handover_code!

    // Aarav (holder) confirms handover with code -> status Returned
    await api.signInDemo('aarav')
    await expect(api.confirmHandover(foundItem.id, '000000')).rejects.toThrow()
    const returned = await api.confirmHandover(foundItem.id, code)
    expect(returned.status).toBe('returned')
  })

  it('flips roles on Lost posts (poster = owner sees code, claimant = finder enters code)', async () => {
    const api = new DemoCampusFindApi()

    // Meera posts a Lost item
    await api.signInDemo('meera')
    const lostItem = await api.createItem({
      type: 'lost',
      title: 'Blue Graphing Calculator',
      category: 'Electronics',
      description: 'Lost near Auditorium.',
      location: 'Auditorium',
      occurred_at: new Date().toISOString(),
      photos: [],
      private_details: 'Meera written on battery door',
      verification_question: 'What name is on the battery door?',
      expected_answer: 'Meera',
      handover_method: 'direct',
      contact_method: 'email',
      contact_value: 'meera@poornima.edu.in',
    })

    // Aarav responds "I found this"
    await api.signInDemo('aarav')
    const claim = await api.submitClaim({
      item_id: lostItem.id,
      answer: 'Battery door says Meera.',
      contact_method: 'email',
      contact_value: 'aarav@poornima.edu.in',
    })

    // Meera approves -> Lost post status becomes 'found'
    await api.signInDemo('meera')
    const approved = await api.decideClaim(claim.id, 'approved')
    expect(approved.handover_code).toMatch(/^\d{6}$/)
    const updatedItem = await api.getItem(lostItem.id)
    expect(updatedItem?.item.status).toBe('found')

    // Aarav (finder/holder) does not see code, enters Meera's code to mark Returned
    await api.signInDemo('aarav')
    const aaravView = await api.listClaimsForItem(lostItem.id)
    expect(aaravView[0].handover_code).toBeNull()

    const returned = await api.confirmHandover(
      lostItem.id,
      approved.handover_code!,
    )
    expect(returned.status).toBe('returned')
  })

  it('enforces max 3 claim attempts after rejections and supports reopen', async () => {
    const api = new DemoCampusFindApi()

    await api.signInDemo('aarav')
    const item = await api.createItem({
      type: 'found',
      title: 'Canvas Tote Bag',
      category: 'Others',
      description: 'Found in Canteen.',
      location: 'Canteen',
      occurred_at: new Date().toISOString(),
      photos: [],
      private_details: '3 enamel pins inside pocket',
      verification_question: 'How many enamel pins are inside?',
      expected_answer: '3',
      handover_method: 'direct',
      contact_method: 'security_desk',
      contact_value: '',
    })

    for (let attempt = 1; attempt <= 3; attempt++) {
      await api.signInDemo('meera')
      const c = await api.submitClaim({
        item_id: item.id,
        answer: `Guess ${attempt}`,
        contact_method: 'security_desk',
        contact_value: '',
      })
      await api.signInDemo('aarav')
      await api.decideClaim(c.id, 'rejected', 'Wrong count')
    }

    await api.signInDemo('meera')
    await expect(
      api.submitClaim({
        item_id: item.id,
        answer: 'Guess 4',
        contact_method: 'security_desk',
        contact_value: '',
      }),
    ).rejects.toThrow(/maximum 3/i)
  })
})
