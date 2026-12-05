// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { recordTodayShare, getCompletedTodayCount, buildShareAllText, TOTAL_GAMES } from '../utils/shareAll';

const clearCookies = () => {
  for (const c of document.cookie.split('; ').filter(Boolean)) {
    document.cookie = `${c.split('=')[0]}=; max-age=0; path=/`;
  }
};

describe('share all completed', () => {
  beforeEach(clearCookies);

  it('stitches today\'s recorded results under a suite header', () => {
    const day = '2026-12-05';
    recordTodayShare('sway', day, 'Sway #3 ⚖️ 01:00\n▬ 1 bar balanced');
    recordTodayShare('knot', day, 'Knot result');
    expect(getCompletedTodayCount(day)).toBe(2);
    expect(buildShareAllText(day)).toBe(
      `Noodle Games: 2/${TOTAL_GAMES} solved today 🍜\n\nKnot result\n\nSway #3 ⚖️ 01:00\n▬ 1 bar balanced`,
    );
  });

  it('ignores results from another day', () => {
    recordTodayShare('sway', '2026-12-04', 'old');
    expect(getCompletedTodayCount('2026-12-05')).toBe(0);
    expect(buildShareAllText('2026-12-05')).toBe('');
  });
});
