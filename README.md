# Sway

**[sway.noodlegames.co](https://sway.noodlegames.co)** · part of [NoodleGames](https://noodlegames.co)

A daily balance-and-word puzzle. Letters weigh their alphabet position
(A=1 ... Z=26). Hang every tray letter on the mobile so each bar balances;
exactly one arrangement does, and the hooks then spell the day's hidden word.

## How to play

- Drag a tray tile onto a hook, or tap the tile then tap the hook. Tap a hung
  tile to send it back; drag it to another hook to move it.
- A bar balances when weight x distance matches on both sides. A hanging bar
  weighs everything below it. Each bar end shows its side total.
- Score is solve time (timer starts on the first placement). New puzzle at
  midnight New York time.

## Commands

```
npm install
npm run dev       # local dev server
npm test          # vitest: game logic, stats, share text, puzzle data integrity
npm run build     # production build to dist/
npm run deploy    # build + publish dist/ to gh-pages (sway.noodlegames.co)
```

Leaderboard and profile history need `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` in `.env` (see `.env.example`); without them the
game still runs, just with no leaderboard.

## Puzzles

`src/data/puzzles.json` maps `YYYY-MM-DD` to `{ word, tray, mobile }`. Puzzle
#1 is 2026-12-03. Generation is append-only and deterministic per date;
existing dates are never rewritten.

```
node scripts/generate-puzzles.mjs --to=2028-06-30   # append new dates
node scripts/validate.mjs                           # brute-force uniqueness check
```

Word length by weekday: Mon/Tue 4, Wed-Fri 5, Sat/Sun 6. 2026-12-03 and
2026-12-04 predate the no-decoy rule and keep their decoy letters.

## Structure

```
src/
  App.jsx                 game screen, drag/tap input, header, footer
  components/Mobile.jsx   SVG mobile: layout, spring tilt, side totals
  hooks/useGameState.js   daily puzzle, placement, save/restore, share text
  hooks/useStats.js       streak, best/avg time
  utils/engine.js         balance rules shared with the scripts
  utils/daily.js          New York date key, puzzle number, next-puzzle countdown
  utils/shareAll.js       suite "Share all completed" (shared cookie)
  utils/leaderboard.js    suite leaderboard client (Supabase)
  __tests__/              vitest suites
scripts/
  generate-puzzles.mjs    puzzle generator (--diag=<weekday 0-6> for tuning stats)
  validate.mjs            independent checker for puzzles.json
  uniqueness.mjs          "only one way to balance" counter
  words.mjs               hand-read word bank
```

Design notes: [GAME_DESIGN.md](GAME_DESIGN.md).
