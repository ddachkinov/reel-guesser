// Pure game rules: feed order, scoring, and the round reducer.

export const ROUNDS_PER_RECAP = 5
export const CLUE_COST = 150
export const TOP_STAKE = 1000
const ZERO_AT_KM = 5000
export const STREAK_KM = 1000
const MILESTONES = [3, 5, 10, 15, 20, 30, 50]

export const stakeFor = (cluesSeen) => TOP_STAKE - (cluesSeen - 1) * CLUE_COST

// km is measured to the nearest border, so anywhere inside the country is 0.
export const pointsFor = (km, cluesSeen) =>
  Math.round(stakeFor(cluesSeen) * Math.max(0, 1 - km / ZERO_AT_KM))

export const isMilestone = (streak) => MILESTONES.includes(streak)

// The feed: a cover, then clues + globe for each round, and a recap after
// every fifth round. Page n is computed, never stored, so the feed is endless.
const BLOCK = ROUNDS_PER_RECAP * 2 + 1
export function pageAt(n) {
  if (n <= 0) return { type: 'cover' }
  const block = Math.floor((n - 1) / BLOCK)
  const offset = (n - 1) % BLOCK
  if (offset === BLOCK - 1) return { type: 'recap', block }
  return {
    type: offset % 2 ? 'globe' : 'clues',
    round: block * ROUNDS_PER_RECAP + Math.floor(offset / 2),
  }
}

export function nextGlobePage(n) {
  while (pageAt(n).type !== 'globe') n++
  return n
}

function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffled(size, seed) {
  const next = random(seed)
  const deck = Array.from({ length: size }, (_, i) => i)
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

// Every country comes up once before any repeats, and never twice in a row.
export function countryIndex(round, size, seed) {
  const cycle = Math.floor(round / size)
  const deck = shuffled(size, seed + cycle)
  if (cycle > 0 && deck[0] === shuffled(size, seed + cycle - 1).at(-1)) {
    // Move the clash to the middle, so the end of this cycle stays predictable.
    const mid = Math.floor(size / 2)
    ;[deck[0], deck[mid]] = [deck[mid], deck[0]]
  }
  return deck[round % size]
}

export const freshRound = { clue: 0, seen: 1, result: null }

export function reducer(state, action) {
  const round = state.rounds[action.round] ?? freshRound
  const put = (patch, rest) => ({
    ...state,
    ...rest,
    rounds: { ...state.rounds, [action.round]: { ...round, ...patch } },
  })
  switch (action.type) {
    case 'clue':
      if (round.result) return state
      return put({ clue: action.clue, seen: Math.max(round.seen, action.clue + 1) })
    case 'answer': {
      if (round.result) return state // the first tap is final
      const skipped = !action.guess
      const points = skipped ? 0 : pointsFor(action.km, round.seen)
      const streak = !skipped && action.km <= STREAK_KM ? state.streak + 1 : 0
      return put(
        { result: { points, skipped, km: action.km, guess: action.guess, streak } },
        {
          total: state.total + points,
          games: state.games + 1,
          streak,
          best: Math.max(state.best, streak),
        },
      )
    }
    case 'auto':
      return { ...state, auto: !state.auto }
    default:
      return state
  }
}

const KEYS = { total: 'rg_total', games: 'rg_games', streak: 'rg_streak', best: 'rg_best', auto: 'rg_auto' }

export function loadState() {
  const read = (key, fallback) => {
    try {
      const value = parseInt(localStorage.getItem(key), 10)
      return Number.isFinite(value) ? value : fallback
    } catch {
      return fallback
    }
  }
  const streak = read(KEYS.streak, 0)
  return {
    rounds: {},
    total: read(KEYS.total, 0),
    games: read(KEYS.games, 0),
    streak,
    best: Math.max(streak, read(KEYS.best, 0)),
    auto: read(KEYS.auto, 1) === 1,
  }
}

export function saveState(state) {
  try {
    for (const [name, key] of Object.entries(KEYS)) localStorage.setItem(key, String(Number(state[name])))
  } catch {
    // Private windows can refuse storage; the game still plays.
  }
}
