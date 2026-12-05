import { describe, it, expect } from 'vitest';
import { toLeaderboardScore } from '../utils/leaderboardScore';
import { sortRows, wouldQualify, LEADERBOARD_SIZE } from '../utils/leaderboard';

const asc = { sort_direction: 'asc', tiebreak_direction: null };

describe('leaderboard', () => {
  it('scores by solve seconds with an mm:ss display', () => {
    expect(toLeaderboardScore(125)).toEqual({ score: 125, tiebreak: null, scoreDisplay: '02:05' });
  });

  it('sorts fastest first', () => {
    const rows = [{ score: 90 }, { score: 30 }, { score: 60 }];
    expect(sortRows(rows, asc).map((r) => r.score)).toEqual([30, 60, 90]);
  });

  it('qualifies only when faster than the current top board', () => {
    const full = Array.from({ length: LEADERBOARD_SIZE }, (_, i) => ({ score: 30 * (i + 1) }));
    expect(wouldQualify(999, full.slice(0, -1), asc)).toBe(true); // room left
    expect(wouldQualify(10, full, asc)).toBe(true);
    expect(wouldQualify(999, full, asc)).toBe(false);
  });
});
