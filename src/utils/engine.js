// Sway rules, shared by the game, generator and validator.
//
// Mobile JSON:
//   hook = a number: the word index it belongs to (0..L-1)
//   bar  = { a: [[d, child], ...] } with d = signed integer distance from
//          the pivot (negative = left), sorted ascending, no zeros.
// Bars weigh nothing; a hook weighs its letter (A=1 ... Z=26, empty = 0).

export const value = (ch) => (ch ? ch.charCodeAt(0) - 64 : 0);

export const isHook = (n) => typeof n === 'number';

// Hooks in left-to-right order (= word order when solved).
export function hooksInOrder(node, out = []) {
  if (isHook(node)) out.push(node);
  else for (const [, child] of node.a) hooksInOrder(child, out);
  return out;
}

export function weight(node, letters) {
  if (isHook(node)) return value(letters[node]);
  let w = 0;
  for (const [, child] of node.a) w += weight(child, letters);
  return w;
}

// Net torque: positive = right side heavier.
export function torque(bar, letters) {
  let t = 0;
  for (const [d, child] of bar.a) t += d * weight(child, letters);
  return t;
}

export function allBars(node, out = []) {
  if (!isHook(node)) {
    out.push(node);
    for (const [, child] of node.a) allBars(child, out);
  }
  return out;
}

// letters: array indexed by hook id (word index), '' for empty.
export function isSolved(root, letters, wordLength) {
  for (let i = 0; i < wordLength; i++) if (!letters[i]) return false;
  return allBars(root).every((b) => torque(b, letters) === 0);
}
