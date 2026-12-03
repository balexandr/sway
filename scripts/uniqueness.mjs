// Counts arrangements of tray letters on the hooks that balance every bar
// AND spell a dictionary word. Shared by generator and validator.
import fs from 'node:fs';
import { allBars, torque } from '../src/utils/engine.js';

export function loadDictionary(extra = []) {
  const words = fs.readFileSync('/usr/share/dict/words', 'utf8').split('\n')
    .filter((w) => /^[a-z]{3,7}$/.test(w)).map((w) => w.toUpperCase());
  return new Set([...words, ...extra]);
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
