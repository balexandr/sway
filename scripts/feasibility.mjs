import fs from 'node:fs';
const DICT = new Set(fs.readFileSync('/usr/share/dict/words','utf8').split('\n').filter((w) => /^[a-z]{4,6}$/.test(w)).map((w) => w.toUpperCase()));
import { hooksInOrder, allBars, torque, value, isHook } from '../src/utils/engine.js';

let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];

function shape(len, depth) {
  // returns tree with hook placeholders in order; split leaves across levels
  if (depth === 1 || len <= 2) return { a: Array.from({ length: len }, () => [0, 'h']) };
  const sub = Math.max(2, Math.min(len - 1, 2 + Math.floor(rnd() * (len - 2))));
  const here = len - sub;
  const items = [...Array(here).fill('h'), 'S'];
  items.sort(() => rnd() - 0.5);
  return { a: items.map((x) => [0, x === 'S' ? shape(sub, depth - 1) : 'h']) };
}
function number(node, c = { i: 0 }) {
  if (node === 'h') return c.i++;
  return { a: node.a.map(([d, ch]) => [d, number(ch, c)]) };
}
function combos(n) {
  const R = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5], out = [];
  const rec = (start, cur) => {
    if (cur.length === n) { if (cur[0] < 0 && cur[n - 1] > 0) out.push([...cur]); return; }
    for (let i = start; i < R.length; i++) { cur.push(R[i]); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
}
function wsum(node, letters) { return isHook(node) ? value(letters[node]) : node.a.reduce((s, [, c]) => s + wsum(c, letters), 0); }
// assign distances bottom-up so each bar balances
function balance(node, letters) {
  if (isHook(node)) return node;
  const kids = node.a.map(([, c]) => balance(c, letters));
  if (kids.some((k) => k === null)) return null;
  const ws = kids.map((k) => wsum(k, letters));
  const ok = combos(kids.length).filter((ds) => ds.reduce((s, d, i) => s + d * ws[i], 0) === 0);
  if (!ok.length) return null;
  const ds = pick(ok);
  return { a: kids.map((k, i) => [ds[i], k]) };
}
function countSolutions(root, tray, L, limit = 2) {
  const bars = allBars(root);
  const letters = Array(L).fill('');
  const used = Array(tray.length).fill(false);
  const found = new Set();
  const rec = (i) => {
    if (found.size >= limit) return;
    if (i === L) {
      const w = letters.join('');
      if (DICT.has(w) && bars.every((b) => torque(b, letters) === 0)) found.add(w);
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
const words = { 4: ['MOON', 'BAKE', 'FROG', 'KITE', 'LAMP', 'SOUP', 'WOLF', 'DUCK'], 5: ['APPLE', 'CANDY', 'TIGER', 'OCEAN', 'PIANO', 'RIVER'], 6: ['GARDEN', 'ROCKET', 'BUTTER', 'CASTLE', 'PLANET', 'WINTER'] };
const cfgs = [['Mon', 4, 1, 1], ['Tue', 4, 2, 2], ['Wed', 5, 2, 2], ['Thu', 5, 3, 2], ['Fri', 5, 3, 3], ['Sat', 6, 3, 3], ['Sun', 6, 4, 3]];
for (const [day, L, decoys, depth] of cfgs) {
  let ok = 0, tries = 0; const t0 = Date.now();
  for (const word of words[L]) {
    for (let t = 0; t < 300; t++) {
      tries++;
      const root = balance(number(shape(L, depth)), [...word]);
      if (!root) continue;
      // hooks numbered in tree order == left-to-right order
      const ord = hooksInOrder(root);
      if (ord.some((h, i) => h !== i)) continue;
      const tray = [...word];
      const pool = 'ABCDEFGHIJKLMNOPRSTUVWY'.split('').filter((c) => !word.includes(c));
      for (let k = 0; k < decoys; k++) tray.push(pick(pool));
      if (countSolutions(root, tray, L) === 1) { ok++; break; }
    }
  }
  console.log(day, `unique boards for ${ok}/${words[L].length} words`, `${tries} tries`, `${Date.now() - t0}ms`);
}
