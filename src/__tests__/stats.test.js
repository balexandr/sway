// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { applyWin, loadStats } from '../hooks/useStats';

const fresh = () => loadStats('2026-12-05');

describe('applyWin', () => {
  beforeEach(() => localStorage.clear());

  it('records a first win', () => {
    expect(applyWin(fresh(), '2026-12-05', 90)).toEqual({
      gamesPlayed: 1, gamesWon: 1, currentStreak: 1, maxStreak: 1,
      bestTime: 90, totalTime: 90, lastCompletedDate: '2026-12-05',
    });
  });

  it('extends the streak on consecutive days and keeps the best time', () => {
    let s = applyWin(fresh(), '2026-12-05', 90);
    s = applyWin(s, '2026-12-06', 120);
    s = applyWin(s, '2026-12-07', 45);
    expect(s).toMatchObject({ gamesPlayed: 3, currentStreak: 3, maxStreak: 3, bestTime: 45, totalTime: 255 });
  });

  it('resets the streak after a missed day but keeps the max', () => {
    let s = applyWin(fresh(), '2026-12-05', 10);
    s = applyWin(s, '2026-12-06', 10);
    s = applyWin(s, '2026-12-08', 10);
    expect(s).toMatchObject({ currentStreak: 1, maxStreak: 2, gamesPlayed: 3 });
  });

  it('counts a streak across the DST change', () => {
    const s = applyWin(applyWin(fresh(), '2027-03-13', 10), '2027-03-14', 10);
    expect(s.currentStreak).toBe(2);
  });

  it('is a no-op for a repeat win on the same day', () => {
    const s = applyWin(fresh(), '2026-12-05', 10);
    expect(applyWin(s, '2026-12-05', 5)).toBe(s);
  });
});

describe('loadStats', () => {
  beforeEach(() => localStorage.clear());
  const store = (o) => localStorage.setItem('sway-stats', JSON.stringify(o));
  const streak = { gamesPlayed: 9, gamesWon: 9, currentStreak: 4, maxStreak: 7, bestTime: 50, totalTime: 900 };

  it('fills missing fields with defaults and survives bad JSON', () => {
    store({ gamesPlayed: 4 });
    expect(loadStats('2026-12-05')).toMatchObject({ gamesPlayed: 4, bestTime: null, maxStreak: 0 });
    localStorage.setItem('sway-stats', 'nope');
    expect(loadStats('2026-12-05').gamesPlayed).toBe(0);
  });

  it('drops corrupt fields one by one', () => {
    store({ gamesPlayed: 'x', maxStreak: 3, bestTime: -1, totalTime: 1.5, lastCompletedDate: 'soon' });
    expect(loadStats('2026-12-05')).toMatchObject({ gamesPlayed: 0, maxStreak: 3, bestTime: null, totalTime: 0, lastCompletedDate: null });
    store(null);
    expect(loadStats('2026-12-05').gamesPlayed).toBe(0);
  });

  it('keeps the streak when the last win was today or yesterday', () => {
    store({ ...streak, lastCompletedDate: '2026-12-05' });
    expect(loadStats('2026-12-05').currentStreak).toBe(4);
    expect(loadStats('2026-12-06').currentStreak).toBe(4);
  });

  it('shows and saves a 0 streak once a day was missed, keeping maxStreak', () => {
    store({ ...streak, lastCompletedDate: '2026-12-05' });
    expect(loadStats('2026-12-07')).toMatchObject({ currentStreak: 0, maxStreak: 7, gamesPlayed: 9 });
    expect(JSON.parse(localStorage.getItem('sway-stats')).currentStreak).toBe(0);
  });

  it('crosses month and DST boundaries correctly', () => {
    store({ ...streak, lastCompletedDate: '2027-02-28' });
    expect(loadStats('2027-03-01').currentStreak).toBe(4);
    store({ ...streak, lastCompletedDate: '2027-03-13' });
    expect(loadStats('2027-03-14').currentStreak).toBe(4);
  });
});
