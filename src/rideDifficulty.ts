export type RideDifficulty = 'regular' | 'easy';

// Travel scales rolling speed. Physics and input always use real-time fixed steps.
export const RIDE_DIFFICULTY = {
  regular: { travelScale: 1, impactScale: 1, angleScale: 1, minLandingUpDot: 0.75, trickCatchTurns: 0.0785 },
  easy: { travelScale: 0.6, impactScale: 1.45, angleScale: 1.7, minLandingUpDot: 0.5, trickCatchTurns: 0.19 },
} as const;

const key = 'skate20XX.difficulty';
export function loadRideDifficulty(): RideDifficulty {
  try { return localStorage.getItem(key) === 'easy' ? 'easy' : 'regular'; }
  catch { return 'regular'; }
}
export function saveRideDifficulty(difficulty: RideDifficulty) {
  try { localStorage.setItem(key, difficulty); } catch { /* The current ride still uses the choice. */ }
}
