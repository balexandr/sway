# Sway

**[sway.noodlegames.co](https://sway.noodlegames.co)** · part of [NoodleGames](https://noodlegames.co)

A daily balance-and-word puzzle. Letters weigh their alphabet position
(A=1 ... Z=26). Hang tray letters on a mobile so every bar balances; the one
arrangement that does, spells the day's hidden word. The tray includes decoys.

## Dev

```
npm install
npm run dev
```

## Puzzles

```
node scripts/generate-puzzles.mjs --to=2028-06-30   # append new dates only
node scripts/validate.mjs                           # exhaustive uniqueness check
```

Design notes: [GAME_DESIGN.md](GAME_DESIGN.md).
