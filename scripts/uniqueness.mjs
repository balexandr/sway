// Counts DISTINCT letter strings (identical letters swapped count once) that
// balance every bar when the tray letters fill the hooks. The generator
// accepts a board only when this is exactly 1 ("only one way to balance").
import { allBars, torque } from '../src/utils/engine.js';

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
