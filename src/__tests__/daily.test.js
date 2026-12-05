import { describe, it, expect, afterEach } from 'vitest';
import { getTodayKey, puzzleNumberFor, addDays, msUntilNextEtMidnight } from '../utils/daily';

const H = 3600000;
const at = (iso) => new Date(iso);

describe('daily calendar', () => {
  it('rolls the key over at midnight New York time, DST included', () => {
    expect(getTodayKey(at('2026-12-05T04:59:59Z'))).toBe('2026-12-04'); // EST, UTC-5
    expect(getTodayKey(at('2026-12-05T05:00:00Z'))).toBe('2026-12-05');
    expect(getTodayKey(at('2027-07-01T03:59:59Z'))).toBe('2027-06-30'); // EDT, UTC-4
    expect(getTodayKey(at('2027-07-01T04:00:00Z'))).toBe('2027-07-01');
  });

  it('numbers puzzles from #1 on the epoch, one per day across DST', () => {
    expect(puzzleNumberFor('2026-12-03')).toBe(1);
    expect(puzzleNumberFor('2026-12-04')).toBe(2);
    expect(puzzleNumberFor('2027-03-15')).toBe(103);
    expect(puzzleNumberFor('2027-11-08')).toBe(341);
  });

  it('adds days across month, year and DST boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2027-03-14', 1)).toBe('2027-03-15');
  });
});

describe('msUntilNextEtMidnight', () => {
  const origTz = process.env.TZ;
  afterEach(() => { process.env.TZ = origTz; });

  it('counts to New York midnight in winter and summer', () => {
    expect(msUntilNextEtMidnight(at('2026-12-04T17:00:00Z'))).toBe(12 * H); // noon EST
    expect(msUntilNextEtMidnight(at('2027-07-01T16:00:00Z'))).toBe(12 * H); // noon EDT
    expect(msUntilNextEtMidnight(at('2026-12-05T04:59:59.999Z'))).toBe(1);
    expect(msUntilNextEtMidnight(at('2026-12-05T05:00:00Z'))).toBe(24 * H);
  });

  it('handles the 23 and 25 hour days around DST changes', () => {
    expect(msUntilNextEtMidnight(at('2027-03-14T05:00:00Z'))).toBe(23 * H); // spring forward day
    expect(msUntilNextEtMidnight(at('2027-03-13T17:00:00Z'))).toBe(12 * H); // day before, still EST
    expect(msUntilNextEtMidnight(at('2027-11-07T04:00:00Z'))).toBe(25 * H); // fall back day
    expect(msUntilNextEtMidnight(at('2027-11-07T17:00:00Z'))).toBe(12 * H); // noon EST after change
  });

  it('ignores the viewer\'s own time zone', () => {
    process.env.TZ = 'Asia/Tokyo';
    const now = at('2026-12-04T16:00:00Z'); // 01:00 Dec 5 in Tokyo, 11:00 Dec 4 in New York
    expect(now.getHours()).toBe(1); // local midnight would be 23h away
    expect(msUntilNextEtMidnight(now)).toBe(13 * H);
  });
});
