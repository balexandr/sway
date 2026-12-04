// Independent check of src/data/puzzles.json:
//   - the word balances every bar and reads left to right on the hooks
//   - from NO_DECOYS_FROM on: the tray is exactly the word's letters and
//     brute force over EVERY arrangement (own loop, not the generator's
//     pruned search) finds exactly one distinct string that balances
//   - before that (legacy, decoys): exactly one balanced dictionary word
import fs from 'node:fs';
import { allBars, torque, hooksInOrder } from '../src/utils/engine.js';
import { WORDS_4, WORDS_5, WORDS_6 } from './words.mjs';

const puzzles = JSON.parse(fs.readFileSync(new URL('../src/data/puzzles.json', import.meta.url)));
const dict = new Set([
  ...fs.readFileSync('/usr/share/dict/words', 'utf8').split('\n').filter((w) => /^[a-z]{3,7}$/.test(w)).map((w) => w.toUpperCase()),
  ...WORDS_4, ...WORDS_5, ...WORDS_6,
]);

function* arrangements(pool, k) {
  if (k === 0) { yield []; return; }
  for (let i = 0; i < pool.length; i++) {
    const rest = [...pool.slice(0, i), ...pool.slice(i + 1)];
    for (const tail of arrangements(rest, k - 1)) yield [pool[i], ...tail];
  }
}

const NO_DECOYS_FROM = '2026-12-05';
let bad = 0;
for (const [date, p] of Object.entries(puzzles)) {
  const fail = (m) => { bad++; console.log(date, p.word, m); };
  const L = p.word.length;
  const order = hooksInOrder(p.mobile);
  if (order.length !== L || order.some((h, i) => h !== i)) fail('hooks not in word order');
  const bars = allBars(p.mobile);
  if (!bars.every((b) => torque(b, [...p.word]) === 0)) fail('answer does not balance');
  const left = [...p.tray];
  for (const ch of p.word) { const i = left.indexOf(ch); if (i < 0) fail(`tray missing ${ch}`); else left.splice(i, 1); }
  const strict = date >= NO_DECOYS_FROM;
  if (strict && left.length) fail(`decoys in tray: ${left.join('')}`);
  if (strict && p.tray === p.word) fail('tray hands over the answer in order');
  const answers = new Set();
  for (const arr of arrangements([...p.tray], L)) {
    const w = arr.join('');
    if (answers.has(w) || (!strict && !dict.has(w))) continue;
    if (bars.every((b) => torque(b, arr) === 0)) answers.add(w);
  }
  if (answers.size !== 1 || !answers.has(p.word)) fail(`answers: ${[...answers].join(',')}`);
}
console.log(`${Object.keys(puzzles).length} puzzles checked, ${bad} problems`);
process.exit(bad ? 1 : 0);
