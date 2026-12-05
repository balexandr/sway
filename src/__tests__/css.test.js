// CSS Modules rename keyframes per file, so every animation a module uses
// must be defined in that same module (global ones never match).
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const src = path.resolve(__dirname, '..');
const modules = fs.readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.module.css'));

describe('CSS module animations', () => {
  it.each(modules)('%s defines every keyframe it uses', (file) => {
    const css = fs.readFileSync(path.join(src, file), 'utf8');
    const used = [...css.matchAll(/animation(?:-name)?\s*:\s*([A-Za-z_][\w-]*)/g)].map((m) => m[1]).filter((n) => n !== 'none');
    const defined = new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));
    expect(used.filter((n) => !defined.has(n))).toEqual([]);
  });
});
