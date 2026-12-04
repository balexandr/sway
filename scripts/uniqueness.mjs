// Counts arrangements of tray letters on the hooks that balance every bar
// AND spell a dictionary word. Shared by generator and validator.
import fs from 'node:fs';
import { allBars, torque } from '../src/utils/engine.js';

export function loadDictionary(extra = []) {
  const words = fs.readFileSync('/usr/share/dict/words', 'utf8').split('\n')
    .filter((w) => /^[a-z]{3,7}$/.test(w)).map((w) => w.toUpperCase());
  return new Set([...words, ...extra]);
}

// Counts DISTINCT letter strings (identical letters swapped count once)
// that balance every bar. No dictionary: since 2026-12-05 the tray holds
// exactly the word's letters and the rule is "only one way to balance".
export function countBalanced(root, tray, limit = Infinity) {
  const bars = allBars(root);
  const L = tray.length;
  const letters = Array(L).fill('');
  const used = Array(L).fill(false);
  let found = 0;
  const rec = (i) => {
    if (found >= limit) return;
    if (i === L) {
      if (bars.every((b) => torque(b, letters) === 0)) found++;
      return;
    }
    const seen = new Set();
    for (let k = 0; k < L; k++) {
      if (used[k] || seen.has(tray[k])) continue;
      seen.add(tray[k]); used[k] = true; letters[i] = tray[k];
      rec(i + 1);
      used[k] = false; letters[i] = '';
    }
  };
  rec(0);
  return found;
}

export function countAnswers(root, tray, L, dict, limit = Infinity) {
  const bars = allBars(root);
  const letters = Array(L).fill('');
  const used = Array(tray.length).fill(false);
  const found = new Set();
  const rec = (i) => {
    if (found.size >= limit) return;
    if (i === L) {
      const w = letters.join('');
      if (dict.has(w) && bars.every((b) => torque(b, letters) === 0)) found.add(w);
      return;
    }
    const seen = new Set();
    for (let k = 0; k < tray.length; k++) {
      if (used[k] || seen.has(tray[k])) continue;
      seen.add(tray[k]); used[k] = true; letters[i] = tray[k];
      rec(i + 1);
      used[k] = false; letters[i] = '';
    }
  };
  rec(0);
  return found.size;
}
