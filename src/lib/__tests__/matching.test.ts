import { subDays } from 'date-fns'
import { describe, expect, it } from 'vitest'
import type { Item } from '../../types'
import { findMatchesForItem, MATCH_THRESHOLD, scoreMatch } from '../matching'

function makeItem(overrides: Partial<Item>): Item {
  return {
    id: 'item-a',
    owner_id: 'user-1',
    type: 'lost',
    status: 'lost',
    title: 'Black Sony Wireless Headphones',
    description: 'Lost near quiet reading desks on 2nd floor.',
    category: 'Electronics',
    location: 'Library',
    location_detail: null,
    occurred_at: new Date().toISOString(),
    photos: [],
    verification_question: 'What sticker is on the earcup?',
    handover_method: 'security_desk',
    held_at_desk: false,
    created_at: new Date().toISOString(),
    ...overrides,
  }
}

describe('Smart Match scoreMatch', () => {
  it('scores high with human-readable reasons for opposite-type matching items', () => {
    const lost = makeItem({ id: 'lost-1', type: 'lost', status: 'lost' })
    const found = makeItem({
      id: 'found-1',
      owner_id: 'user-2',
      type: 'found',
      status: 'found',
      title: 'Sony WH-CH520 Black Headphones',
      description: 'Found near quiet reading zone.',
      occurred_at: subDays(new Date(), 1).toISOString(),
    })

    const result = scoreMatch(lost, found)
    expect(result.score).toBeGreaterThanOrEqual(80)
    expect(result.reasons).toEqual(
      expect.arrayContaining(['Same category', 'Same location', '1 day apart']),
    )
  })

  it('returns 0 for same-type items', () => {
    const a = makeItem({ id: 'a', type: 'lost' })
    const b = makeItem({ id: 'b', type: 'lost', owner_id: 'user-2' })
    expect(scoreMatch(a, b)).toEqual({ score: 0, reasons: [] })
  })

  it('excludes dates > 3 days apart from date bonus and filters below threshold', () => {
    const lost = makeItem({
      id: 'lost-2',
      type: 'lost',
      status: 'lost',
      category: 'Clothing',
      location: 'Hostel',
      title: 'Grey Sweater',
      description: 'Left outside.',
    })
    const unrelated = makeItem({
      id: 'found-2',
      owner_id: 'user-2',
      type: 'found',
      status: 'found',
      category: 'Books',
      location: 'Parking',
      title: 'Calculus Textbook',
      description: 'Blue paperback.',
      occurred_at: subDays(new Date(), 6).toISOString(),
    })

    const result = scoreMatch(lost, unrelated)
    expect(result.score).toBeLessThan(MATCH_THRESHOLD)
    expect(findMatchesForItem(lost, [unrelated])).toHaveLength(0)
  })
})
