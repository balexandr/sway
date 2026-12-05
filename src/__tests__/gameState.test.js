// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { fingerprintOf, isPermutation, loadState, buildShareText } from '../hooks/useGameState';

describe('share text', () => {
  it('matches the suite format', () => {
    expect(buildShareText(7, 83, 2)).toBe('Sway #7 ⚖️ 01:23\n▬▬ 2 bars balanced');
    expect(buildShareText(1, 5, 1)).toBe('Sway #1 ⚖️ 00:05\n▬ 1 bar balanced');
  });
});

describe('isPermutation', () => {
  it('accepts only a permutation of 0..n-1', () => {
    expect(isPermutation([2, 0, 1], 3)).toBe(true);
    expect(isPermutation([0, 1], 3)).toBe(false);
    expect(isPermutation([0, 0, 1], 3)).toBe(false);
    expect(isPermutation(null, 0)).toBe(false);
  });
});

describe('loadState', () => {
  const puzzle = { word: 'SOFA', tray: 'SFAO', mobile: { a: [[-2, 0], [1, 1], [3, 2], [5, 3]] } };
  const dateKey = '2026-12-07';
  const save = (over) => localStorage.setItem('sway-game-state', JSON.stringify({
    dateKey, fingerprint: fingerprintOf(puzzle), placed: [0, null, 2, null], order: [0, 1, 2, 3],
    gameStatus: 'playing', elapsedSeconds: 12, ...over,
  }));

  beforeEach(() => localStorage.clear());

  it('restores a matching save', () => {
    save();
    expect(loadState(puzzle, dateKey)).toMatchObject({ placed: [0, null, 2, null], elapsedSeconds: 12 });
  });

  it('returns null with no save or unparseable JSON', () => {
    expect(loadState(puzzle, dateKey)).toBeNull();
    localStorage.setItem('sway-game-state', '{oops');
    expect(loadState(puzzle, dateKey)).toBeNull();
  });

  it('ignores a save from another day or for different puzzle content', () => {
    save({ dateKey: '2026-12-06' });
    expect(loadState(puzzle, dateKey)).toBeNull();
    save({ fingerprint: 'stale' });
    expect(loadState(puzzle, dateKey)).toBeNull();
  });

  it('normalizes the restored fields', () => {
    save({ order: 'junk', elapsedSeconds: -3, winHandled: 'yes' });
    expect(loadState(puzzle, dateKey)).toEqual({
      placed: [0, null, 2, null], order: null, gameStatus: 'playing', elapsedSeconds: 0, winHandled: false,
    });
  });

  it('keeps a real win and its handled flag', () => {
    save({ placed: [0, 3, 1, 2], gameStatus: 'won', winHandled: true }); // S O F A
    expect(loadState(puzzle, dateKey)).toMatchObject({ gameStatus: 'won', winHandled: true });
  });

  it('rejects an unknown status or a "won" board that does not spell the word', () => {
    save({ gameStatus: 'lost' });
    expect(loadState(puzzle, dateKey)).toBeNull();
    save({ placed: [0, 1, 2, 3], gameStatus: 'won' }); // S F A O
    expect(loadState(puzzle, dateKey)).toBeNull();
    localStorage.setItem('sway-game-state', '42');
    expect(loadState(puzzle, dateKey)).toBeNull();
  });

  it('ignores a malformed placement', () => {
    for (const placed of [null, [0, 1], [0, 0, null, null], [9, null, null, null], ['0', null, null, null]]) {
      save({ placed });
      expect(loadState(puzzle, dateKey)).toBeNull();
    }
  });
});
