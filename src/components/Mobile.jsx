import { useEffect, useMemo, useRef, useState } from 'react';
import { isHook, value, weight } from '../utils/engine';
import styles from './Mobile.module.css';

// Geometry (SVG user units).
const TILE_W = 40;
const TILE_H = 44;
const HOOK_STRING = 26;
const BAR_STRING = 26;
const TOP_STRING = 22;
const GAP = 10;
const MIN_UNIT = 26;
const STAGGER = TILE_H + 10; // extra string for a hook crowded by its neighbour
const PAD = 26;
const MAX_TILT = (10 * Math.PI) / 180;
const SWING_CLEARANCE = 30; // room under a bar's letters for the bar below to swing

// Static layout: each bar gets its own spacing unit so neighbouring
// subtrees never overlap. Distances stay proportional within a bar, and
// notches show every unit so they can be counted.
function layout(node, drop = 0) {
  if (isHook(node)) return { hook: node, drop, l: TILE_W / 2, r: TILE_W / 2, h: HOOK_STRING + drop + TILE_H };
  const raw = node.a.map(([d, child]) => ({ d, child }));
  // Spacing only has to keep side-by-side hooks apart; a crowded hook
  // hangs lower (staggered), and a hanging bar drops below every letter on
  // its parent, so neither forces the bar to stretch wide.
  let unit = MIN_UNIT;
  const drops = raw.map(() => 0);
  for (let i = 1; i < raw.length; i++) {
    if (!isHook(raw[i - 1].child) || !isHook(raw[i].child)) continue;
    if ((raw[i].d - raw[i - 1].d) * unit < TILE_W + GAP) drops[i] = drops[i - 1] ? 0 : STAGGER;
  }
  for (let i = 2; i < raw.length; i++) {
    if (isHook(raw[i - 2].child) && isHook(raw[i].child) && drops[i] === drops[i - 2]) {
      unit = Math.max(unit, (TILE_W + GAP) / (raw[i].d - raw[i - 2].d));
    }
  }
  const hookBottom = Math.max(0, ...raw.map((k, i) => (isHook(k.child) ? HOOK_STRING + drops[i] + TILE_H : 0)));
  const kids = raw.map((k, i) => ({
    d: k.d,
    child: isHook(k.child) ? layout(k.child, drops[i]) : layout(k.child, hookBottom ? hookBottom - BAR_STRING + SWING_CLEARANCE : 0),
  }));
  let l = 0, r = 0, h = 0;
  for (const k of kids) {
    l = Math.max(l, -(k.d * unit) + k.child.l);
    r = Math.max(r, k.d * unit + k.child.r);
    h = Math.max(h, k.child.h);
  }
  return { bar: node, drop, kids, unit, l, r, h: BAR_STRING + drop + h };
}

// Positions for the current angles. Strings always hang straight down.
function place(lay, ax, ay, angle, out) {
  if (lay.hook !== undefined) {
    out.hooks.push({ id: lay.hook, ax, ay, x: ax, y: ay + HOOK_STRING + lay.drop });
    return;
  }
  const px = ax, py = ay + BAR_STRING + lay.drop;
  const th = angle.get(lay.bar) || 0;
  const cos = Math.cos(th), sin = Math.sin(th);
  const ds = lay.kids.map((k) => k.d);
  const lo = Math.min(...ds, 0), hi = Math.max(...ds, 0);
  out.bars.push({ bar: lay.bar, ax, ay, px, py, cos, sin, unit: lay.unit, lo, hi, ds });
  for (const k of lay.kids) {
    const x = k.d * lay.unit;
    place(k.child, px + x * cos, py + x * sin, angle, out);
  }
}

export default function Mobile({ mobile, bars, torques, letters, tray, placed, selected, solved, dragOver, lastPlaced, onHookDown }) {
  const lay = useMemo(() => layout(mobile), [mobile]);
  const barIndex = useMemo(() => new Map(bars.map((b, i) => [b, i])), [bars]);

  // Spring-animated angles, one per bar.
  const sim = useRef(new Map());
  const [, setFrame] = useState(0);
  const targets = useMemo(() => {
    const t = new Map();
    bars.forEach((b, i) => t.set(b, solved ? 0 : MAX_TILT * Math.tanh(torques[i] / 28)));
    return t;
  }, [bars, torques, solved]);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf, last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      let moving = false;
      for (const b of bars) {
        const s = sim.current.get(b) || { th: 0, w: 0 };
        const target = targets.get(b);
        if (reduce) { s.th = target; s.w = 0; }
        else {
          const acc = -38 * (s.th - target) - 5.5 * s.w;
          s.w += acc * dt;
          s.th += s.w * dt;
          if (Math.abs(s.th - target) > 0.0005 || Math.abs(s.w) > 0.0005) moving = true;
        }
        sim.current.set(b, s);
      }
      setFrame((f) => f + 1);
      if (moving) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [targets, bars]);

  const angle = new Map([...sim.current].map(([b, s]) => [b, s.th]));
  const geo = { bars: [], hooks: [] };
  const rootX = lay.l + PAD;
  place(lay, rootX, TOP_STRING, angle, geo);
  const width = lay.l + lay.r + PAD * 2;
  const height = TOP_STRING + lay.h + PAD;

  // A bar reads as "done" once it balances with every hook below it filled.
  const subtreeFilled = (bar) => {
    const walk = (n) => (isHook(n) ? !!letters[n] : n.a.every(([, c]) => walk(c)));
    return walk(bar);
  };

  return (
    <svg className={styles.svg} viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: Math.min(width * 1.25, 460) }}>
      <line x1={rootX - 30} y1={1} x2={rootX + 30} y2={1} className={styles.ceiling} />
      <line x1={rootX} y1={1} x2={rootX} y2={TOP_STRING} className={styles.string} />

      {geo.bars.map((g) => {
        const i = barIndex.get(g.bar);
        const t = torques[i];
        const done = t === 0 && subtreeFilled(g.bar);
        const pt = (u) => [g.px + u * g.unit * g.cos, g.py + u * g.unit * g.sin];
        const [x1, y1] = pt(g.lo), [x2, y2] = pt(g.hi);
        return (
          <g key={i}>
            <line x1={g.ax} y1={g.ay} x2={g.px} y2={g.py} className={styles.string} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} className={`${styles.bar} ${done ? styles.barDone : ''}`} />
            {Array.from({ length: g.hi - g.lo + 1 }, (_, k) => g.lo + k).filter((u) => u !== 0).map((u) => {
              const [nx, ny] = pt(u);
              const used = g.ds.includes(u);
              return <circle key={u} cx={nx} cy={ny} r={used ? 2.6 : 1.6} className={used ? styles.notchUsed : styles.notch} />;
            })}
            {g.ds.map((u) => {
              const [nx, ny] = pt(u);
              return <text key={`d${u}`} x={nx} y={ny - 7} className={styles.dist}>{Math.abs(u)}</text>;
            })}
            <circle cx={g.px} cy={g.py} r={4.5} className={`${styles.pivot} ${done ? styles.pivotDone : ''}`} />
          </g>
        );
      })}

      {geo.hooks.map((hk) => {
        const ch = letters[hk.id];
        const trayIdx = placed[hk.id];
        const winDelay = `${150 + hk.id * 110}ms`;
        const fresh = lastPlaced && lastPlaced.hook === hk.id;
        return (
          <g key={hk.id}>
            <line x1={hk.ax} y1={hk.ay} x2={hk.x} y2={hk.y} className={styles.string} />
            <g
              data-hook={hk.id}
              transform={`translate(${hk.x - TILE_W / 2}, ${hk.y})`}
              className={[
                styles.hook,
                ch ? styles.filled : styles.empty,
                !ch && (selected != null || dragOver != null) ? styles.wanting : '',
                dragOver === hk.id ? styles.over : '',
                solved ? styles.won : '',
              ].join(' ')}
              style={{ '--d': winDelay }}
              onPointerDown={(e) => onHookDown(e, hk.id, trayIdx)}
            >
              {ch ? (
                <g key={fresh ? `p${lastPlaced.n}` : 'p'} className={fresh ? styles.drop : ''}>
                  <rect className={styles.tileEdge} width={TILE_W} height={TILE_H} rx={9} y={3} />
                  <rect className={styles.tile} width={TILE_W} height={TILE_H} rx={9} />
                  <text x={TILE_W / 2} y={28} className={styles.letter}>{ch}</text>
                  <text x={TILE_W - 6} y={TILE_H - 6} className={styles.val}>{value(ch)}</text>
                </g>
              ) : (
                <>
                  <rect className={styles.slot} width={TILE_W} height={TILE_H} rx={9} />
                  <circle cx={TILE_W / 2} cy={-1} r={3} className={styles.hookRing} />
                </>
              )}
            </g>
          </g>
        );
      })}
      {/* Side totals (sum of weight x distance) at each end of every bar, so
          nobody has to do the multiplication in their head. Drawn last so
          tiles never hide them. */}
      {!solved && geo.bars.map((g) => {
        const i = barIndex.get(g.bar);
        let left = 0, right = 0;
        for (const [d, child] of g.bar.a) {
          const m = Math.abs(d) * weight(child, letters);
          if (d < 0) left += m; else right += m;
        }
        const level = left === right;
        const side = (sum, u, dir) => {
          const x = g.px + u * g.unit * g.cos + dir * 24;
          const y = g.py + u * g.unit * g.sin - 12;
          const cls = level ? (sum ? styles.sumLevel : '') : sum > (dir < 0 ? right : left) ? styles.sumHeavy : '';
          return (
            <g transform={`translate(${x}, ${y})`} className={`${styles.sumTag} ${cls}`}>
              <rect x={-17} y={-9} width={34} height={18} rx={9} />
              <text y={4}>{sum}</text>
            </g>
          );
        };
        return (
          <g key={`sum${i}`} aria-label={`Left side ${left}, right side ${right}`}>
            {side(left, g.lo, -1)}
            {side(right, g.hi, 1)}
          </g>
        );
      })}
    </svg>
  );
}
