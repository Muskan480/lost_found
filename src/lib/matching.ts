import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { Item } from '../types'

export const MATCH_THRESHOLD = 45

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'near',
  'from',
  'into',
  'onto',
  'that',
  'this',
  'your',
  'lost',
  'found',
  'item',
  'left',
  'outside',
  'inside',
  'around',
  'after',
  'before',
  'block',
  'campus',
])

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
  return new Set(words)
}

export interface MatchScoreResult {
  score: number
  reasons: string[]
}

export function scoreMatch(a: Item, b: Item): MatchScoreResult {
  if (a.id === b.id || a.type === b.type) {
    return { score: 0, reasons: [] }
  }

  let score = 0
  const reasons: string[] = []

  if (a.category === b.category) {
    score += 35
    reasons.push('Same category')
  }

  if (a.location === b.location) {
    score += 25
    reasons.push('Same location')
  }

  const daysDiff = Math.abs(
    differenceInCalendarDays(parseISO(a.occurred_at), parseISO(b.occurred_at)),
  )
  if (daysDiff === 0) {
    score += 20
    reasons.push('Same day')
  } else if (daysDiff === 1) {
    score += 16
    reasons.push('1 day apart')
  } else if (daysDiff <= 3) {
    score += 10
    reasons.push(`${daysDiff} days apart`)
  }

  const tokensA = tokenize(`${a.title} ${a.description}`)
  const tokensB = tokenize(`${b.title} ${b.description}`)
  const overlap: string[] = []
  tokensA.forEach((word) => {
    if (tokensB.has(word)) overlap.push(word)
  })

  if (overlap.length > 0) {
    score += Math.min(20, overlap.length * 8)
    reasons.push(
      `${overlap.length} matching keyword${overlap.length === 1 ? '' : 's'}`,
    )
  }

  return {
    score: Math.min(100, score),
    reasons,
  }
}

export function findMatchesForItem(
  target: Item,
  candidates: Item[],
  threshold = MATCH_THRESHOLD,
): Array<{ candidate: Item; score: number; reasons: string[] }> {
  const isOpen = (item: Item) =>
    item.status === 'lost' || item.status === 'found'

  if (!isOpen(target)) return []

  return candidates
    .filter(
      (candidate) =>
        candidate.id !== target.id &&
        candidate.type !== target.type &&
        candidate.owner_id !== target.owner_id &&
        isOpen(candidate),
    )
    .map((candidate) => {
      const result = scoreMatch(target, candidate)
      return { candidate, ...result }
    })
    .filter((entry) => entry.score >= threshold)
    .sort((x, y) => y.score - x.score)
}
