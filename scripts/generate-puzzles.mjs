// Generates src/data/puzzles.json. Append-only: existing dates are never
// touched (someone may have played them).
//
//   node scripts/generate-puzzles.mjs --from=2026-12-04 --to=2028-03-31
//
// A puzzle is accepted only if exactly ONE arrangement of tray letters on
// the hooks both balances every bar and spells a dictionary word (checked
// against the full system dictionary, so obscure words can't sneak in as a
// second answer). That one arrangement is the day's word.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hooksInOrder, isHook, value } from '../src/utils/engine.js';
import { countAnswers, loadDictionary } from './uniqueness.mjs';
import { WORDS_4, WORDS_5, WORDS_6 } from './words.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '../src/data/puzzles.json');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v = '1'] = a.replace(/^--/, '').split('='); return [k, v]; }));
const FROM = args.from || '2026-12-04';
const TO = args.to || '2028-03-31';

// 0 = Sunday. depth = bar levels.
const WEEKLY = {
  1: { len: 4, decoys: 1, depth: 1 },
  2: { len: 4, decoys: 2, depth: 2 },
  3: { len: 5, decoys: 2, depth: 2 },
  4: { len: 5, decoys: 3, depth: 2 },
  5: { len: 5, decoys: 3, depth: 3 },
  6: { len: 6, decoys: 3, depth: 3 },
  0: { len: 6, decoys: 4, depth: 3 },
};
const BANK = { 4: WORDS_4, 5: WORDS_5, 6: WORDS_6 };
const COOLDOWN_DAYS = 120;
const DECOY_POOL = 'ABCDEFGHIKLMNOPRSTUVWY';
const DISTANCES = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

const DICT = loadDictionary([...WORDS_4, ...WORDS_5, ...WORDS_6]);

function rngFor(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dayMs = 86400000;
const toDate = (k) => new Date(`${k}T12:00:00Z`);
const fmt = (d) => d.toISOString().slice(0, 10);

// Random tree with `len` hooks over `depth` levels; every bar has 2+ items.
// Exactly one sub-bar per non-bottom level keeps it readable on a phone.
function shape(rng, len, depth) {
  if (depth === 1 || len <= 3) return { a: Array.from({ length: len }, () => [0, 'h']) };
  const minHere = 1, maxHere = len - 2 * (depth - 1);
  const here = Math.max(minHere, Math.min(maxHere, 1 + Math.floor(rng() * maxHere)));
  const items = [...Array(here).fill('h'), 'S'];
  for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  return { a: items.map((x) => [0, x === 'S' ? shape(rng, len - here, depth - 1) : 'h']) };
}

function numberHooks(node, c = { i: 0 }) {
  if (node === 'h') return c.i++;
  return { a: node.a.map(([d, ch]) => [d, numberHooks(ch, c)]) };
}

function distanceSets(n) {
  const out = [];
  const rec = (start, cur) => {
    if (cur.length === n) { if (cur[0] < 0 && cur[n - 1] > 0) out.push([...cur]); return; }
    for (let i = start; i < DISTANCES.length; i++) { cur.push(DISTANCES[i]); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
}
const SETS = Object.fromEntries([2, 3, 4, 5, 6].map((n) => [n, distanceSets(n)]));

const weightOf = (node, word) => (isHook(node) ? value(word[node]) : node.a.reduce((s, [, c]) => s + weightOf(c, word), 0));

// Bottom-up: pick distances so each bar balances with the answer letters.
function balance(rng, node, word) {
  if (isHook(node)) return node;
  const kids = node.a.map(([, c]) => balance(rng, c, word));
  if (kids.some((k) => k === null)) return null;
  const ws = kids.map((k) => weightOf(k, word));
  const ok = SETS[kids.length].filter((ds) => ds.reduce((s, d, i) => s + d * ws[i], 0) === 0);
  if (!ok.length) return null;
  const ds = ok[Math.floor(rng() * ok.length)];
  return { a: kids.map((k, i) => [ds[i], k]) };
}

function pickWord(rng, len, dateKey, lastUsed, tried) {
  const now = toDate(dateKey).getTime();
  const bank = BANK[len].filter((w) => !tried.has(w));
  const fresh = bank.filter((w) => !lastUsed[w] || now - toDate(lastUsed[w]).getTime() > COOLDOWN_DAYS * dayMs);
  const pool = fresh.length ? fresh : bank;
  return pool[Math.floor(rng() * pool.length)];
}

function generateDay(dateKey, lastUsed) {
  const cfg = WEEKLY[toDate(dateKey).getUTCDay()];
  const rng = rngFor(`sway:${dateKey}`);
  const tried = new Set();
  for (let w = 0; w < 60; w++) {
    const word = pickWord(rng, cfg.len, dateKey, lastUsed, tried);
    tried.add(word);
    for (let t = 0; t < 1500; t++) {
      // Deep mobiles often can't balance a given word; after 1000 tries
      // drop one level and add a decoy to keep the difficulty similar.
      const fallback = t >= 1000 && cfg.depth > 1;
      const depth = fallback ? cfg.depth - 1 : cfg.depth;
      const nDecoys = fallback ? cfg.decoys + 1 : cfg.decoys;
      const root = balance(rng, numberHooks(shape(rng, cfg.len, depth)), word);
      if (!root) continue;
      if (hooksInOrder(root).some((h, i) => h !== i)) continue;
      const pool = [...DECOY_POOL].filter((c) => !word.includes(c));
      const decoys = [];
      while (decoys.length < nDecoys) {
        const c = pool[Math.floor(rng() * pool.length)];
        if (!decoys.includes(c)) decoys.push(c);
      }
      const tray = [...word, ...decoys];
      for (let i = tray.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [tray[i], tray[j]] = [tray[j], tray[i]]; }
      if (tray.join('').startsWith(word)) continue; // never hand the answer over in order
      if (countAnswers(root, tray, cfg.len, DICT, 2) !== 1) continue;
      return { word, tray: tray.join(''), mobile: root };
    }
  }
  throw new Error(`no unique board for ${dateKey} (tried ${[...tried].join(' ')})`);
}

if (args.diag) {
  const stats = { shapeFail: 0, orderFail: 0, notUnique: 0, ok: 0 };
  const rng = rngFor('diag');
  const cfg = WEEKLY[Number(args.diag)];
  for (const word of BANK[cfg.len].slice(0, 40)) {
    for (let t = 0; t < 200; t++) {
      const root = balance(rng, numberHooks(shape(rng, cfg.len, cfg.depth)), word);
      if (!root) { stats.shapeFail++; continue; }
      if (hooksInOrder(root).some((h, i) => h !== i)) { stats.orderFail++; continue; }
      const tray = [...word, ...'XQZJ'.slice(0, 0)];
      const pool = [...DECOY_POOL].filter((c) => !word.includes(c));
      while (tray.length < cfg.len + cfg.decoys) { const c = pool[Math.floor(rng() * pool.length)]; if (!tray.includes(c)) tray.push(c); }
      if (countAnswers(root, tray, cfg.len, DICT, 2) !== 1) stats.notUnique++; else stats.ok++;
    }
  }
  console.log(stats);
  process.exit(0);
}

const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const lastUsed = {};
for (const [k, p] of Object.entries(existing).sort()) lastUsed[p.word] = k;

let added = 0;
const t0 = Date.now();
for (let d = toDate(FROM); fmt(d) <= TO; d = new Date(d.getTime() + dayMs)) {
  const k = fmt(d);
  if (existing[k]) continue;
  const p = generateDay(k, lastUsed);
  existing[k] = p;
  lastUsed[p.word] = k;
  added++;
  if (args.progress) console.log(k, p.word, p.tray, JSON.stringify(p.mobile));
}
const sorted = Object.fromEntries(Object.entries(existing).sort(([a], [b]) => a.localeCompare(b)));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(sorted) + '\n');
console.log(`added ${added} puzzles in ${((Date.now() - t0) / 1000).toFixed(1)}s, total ${Object.keys(sorted).length}`);
