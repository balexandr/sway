// Daily-puzzle calendar. Puzzles roll over at midnight America/New_York,
// suite-wide, wherever the player is.
const TZ = 'America/New_York';
const EPOCH = '2026-12-03';
const DAY_MS = 86400000;
const HOUR_MS = 3600000;

export function getTodayKey(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now);
}

// YYYY-MM-DD keys parse as UTC midnight, so day arithmetic is exact.
export const addDays = (dateKey, n) => new Date(new Date(dateKey).getTime() + n * DAY_MS).toISOString().slice(0, 10);

// #1 on EPOCH.
export const puzzleNumberFor = (dateKey) => Math.floor((new Date(dateKey) - new Date(EPOCH)) / DAY_MS) + 1;

// Milliseconds until the next puzzle (next midnight in New York). New York
// is UTC-5 or UTC-4 and DST switches at 2am, so midnight is always one of
// those two offsets.
export function msUntilNextEtMidnight(now = new Date()) {
  const next = addDays(getTodayKey(now), 1);
  for (const offset of [4, 5]) {
    const t = new Date(next).getTime() + offset * HOUR_MS;
    if (getTodayKey(new Date(t)) === next && getTodayKey(new Date(t - 1)) !== next) return t - now.getTime();
  }
  throw new Error(`no New York midnight found for ${next}`);
}
