// Data integrity for src/data/puzzles.json, independent of the generator.
// scripts/validate.mjs is the exhaustive CLI version of the same rules.
import fs from 'node:fs';
import { describe, it, expect } from 'vitest';
import puzzles from '../data/puzzles.json';
import { allBars, torque, hooksInOrder, isHook } from '../utils/engine';
import { WORDS_4, WORDS_5, WORDS_6 } from '../../scripts/words.mjs';

const EPOCH = '2026-12-03';
const NO_DECOYS_FROM = '2026-12-05'; // earlier days keep their decoys
const LEN_BY_WEEKDAY = [6, 4, 4, 5, 5, 5, 6]; // Sun..Sat
const MAX_DISTANCE = 6;
const dates = Object.keys(puzzles).sort();
const sorted = (s) => [...s].sort().join('');
const balances = (p, letters) => allBars(p.mobile).every((b) => torque(b, letters) === 0);

// Every distinct string from k of the pool's letters (brute force, no pruning).
function arrangements(pool, k, prefix = '', out = new Set()) {
  if (prefix.length === k) return out.add(prefix);
  pool.forEach((ch, i) => arrangements([...pool.slice(0, i), ...pool.slice(i + 1)], k, prefix + ch, out));
  return out;
}

function checkBars(node) {
  if (isHook(node)) return;
  const ds = node.a.map(([d]) => d);
  expect(node.a.length).toBeGreaterThanOrEqual(2);
  expect(ds.every((d) => Number.isInteger(d) && d !== 0 && Math.abs(d) <= MAX_DISTANCE)).toBe(true);
  expect(ds).toEqual([...ds].sort((a, b) => a - b));
  expect(ds[0] < 0 && ds[ds.length - 1] > 0).toBe(true);
  node.a.forEach(([, child]) => checkBars(child));
}

describe('puzzles.json', () => {
  it('covers every day from the epoch with no gaps', () => {
    expect(dates[0]).toBe(EPOCH);
    const span = (new Date(dates.at(-1)) - new Date(EPOCH)) / 86400000 + 1;
    expect(dates.length).toBe(span);
  });

  it.each(dates)('%s is well formed and balances only on its word', (date) => {
    const p = puzzles[date];
    expect(p.word).toMatch(/^[A-Z]+$/);
    expect(p.word.length).toBe(LEN_BY_WEEKDAY[new Date(`${date}T12:00:00Z`).getUTCDay()]);
    expect(hooksInOrder(p.mobile)).toEqual([...p.word].map((_, i) => i));
    checkBars(p.mobile);
    expect(balances(p, [...p.word])).toBe(true);

    if (date < NO_DECOYS_FROM) {
      const left = [...p.tray];
      for (const ch of p.word) left.splice(left.indexOf(ch), 1);
      expect(left.length + p.word.length).toBe(p.tray.length); // tray holds the word
      return; // legacy dictionary rule: covered by scripts/validate.mjs
    }
    expect(sorted(p.tray)).toBe(sorted(p.word));
    expect(p.tray).not.toBe(p.word);
    const balanced = [...arrangements([...p.tray], p.word.length)].filter((w) => balances(p, [...w]));
    expect(balanced).toEqual([p.word]);
  });

  it('uses only bank words from the no-decoy era on', () => {
    const bank = new Set([...WORDS_4, ...WORDS_5, ...WORDS_6]);
    const off = dates.filter((d) => d >= NO_DECOYS_FROM && !bank.has(puzzles[d].word));
    expect(off).toEqual([]);
  });

  it.skipIf(!fs.existsSync('/usr/share/dict/words'))('legacy decoy days have exactly one balanced dictionary word', () => {
    const dict = new Set(fs.readFileSync('/usr/share/dict/words', 'utf8').split('\n').map((w) => w.toUpperCase()));
    for (const date of dates.filter((d) => d < NO_DECOYS_FROM)) {
      const p = puzzles[date];
      dict.add(p.word);
      const words = [...arrangements([...p.tray], p.word.length)].filter((w) => dict.has(w) && balances(p, [...w]));
      expect(words, date).toEqual([p.word]);
    }
  });
});
