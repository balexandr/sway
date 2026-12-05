// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import App from '../App';
import puzzles from '../data/puzzles.json';
import { fingerprintOf } from '../hooks/useGameState';

const KEY = 'sway-game-state';

// Saved, already-solved board for a date (placed[i] = tray index of word[i]).
function wonSave(dateKey, extra = {}) {
  const p = puzzles[dateKey];
  const free = [...p.tray].map((_, i) => i);
  const placed = [...p.word].map((ch) => free.splice(free.findIndex((i) => p.tray[i] === ch), 1)[0]);
  return {
    dateKey, fingerprint: fingerprintOf(p), placed, order: [...p.tray].map((_, i) => i),
    gameStatus: 'won', elapsedSeconds: 42, ...extra,
  };
}

const saved = () => JSON.parse(localStorage.getItem(KEY));
const shareCookie = () => document.cookie.split('; ').find((c) => c.startsWith('noodle-share-sway='));

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  localStorage.setItem('sway-how-to-play-seen', '1');
  document.cookie = 'noodle-share-sway=; max-age=0; path=/';
  window.matchMedia = () => ({ matches: true }); // reduced motion: no spring loop
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('App', () => {
  it('rolls over to a fresh puzzle at New York midnight with the tab open', () => {
    vi.setSystemTime(new Date('2026-12-08T04:59:00Z')); // 23:59 on 2026-12-07 in New York
    localStorage.setItem(KEY, JSON.stringify(wonSave('2026-12-07', { winHandled: true })));
    render(<App />);
    expect(screen.getByText('#5')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Letter tray' })).toBeNull(); // solved board

    act(() => { vi.advanceTimersByTime(90000); });
    expect(screen.getByText('#6')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Letter tray' })).toBeTruthy();
    expect(screen.getByText('00:00')).toBeTruthy();
    expect(saved()).toMatchObject({ dateKey: '2026-12-08', gameStatus: 'playing', elapsedSeconds: 0 });
    expect(saved().placed.every((x) => x === null)).toBe(true);
  });

  it('runs win side effects once, not again on reload', () => {
    vi.setSystemTime(new Date('2026-12-07T17:00:00Z'));
    localStorage.setItem(KEY, JSON.stringify(wonSave('2026-12-07')));
    const first = render(<App />);
    expect(saved().winHandled).toBe(true);
    expect(JSON.parse(localStorage.getItem('sway-stats')).gamesPlayed).toBe(1);
    expect(shareCookie()).toBeTruthy();
    first.unmount();

    document.cookie = 'noodle-share-sway=; max-age=0; path=/';
    render(<App />);
    expect(shareCookie()).toBeUndefined();
    expect(JSON.parse(localStorage.getItem('sway-stats')).gamesPlayed).toBe(1);
  });

  it('falls back to a fresh game on a corrupt save', () => {
    vi.setSystemTime(new Date('2026-12-07T17:00:00Z'));
    localStorage.setItem(KEY, JSON.stringify({ ...wonSave('2026-12-07'), placed: 'garbage' }));
    render(<App />);
    expect(screen.getByRole('group', { name: 'Letter tray' })).toBeTruthy();
    expect(saved().gameStatus).toBe('playing');
  });
});
