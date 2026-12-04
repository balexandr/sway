# Sway: Design Doc

**Status**: concept locked and built 2026-12-03, not shipped yet. Replaces Dial (Dial
stays live on the hub until Sway ships).

## Why this game

User asked for a game unlike anything that already exists. Research
(2026-12-03): hanging-mobile balance puzzles exist as a classic genre
(Wikipedia "Balance (puzzle)", apps Heft and SolveMe Mobiles), none daily.
Letter-weighted mobiles that spell a word: nothing found. That combination
is Sway's identity.

Follows the suite's lesson from Pathways vs Odd One Out/Weave: one
unique answer, deduction not trivia, no "what did the author mean".

## Core mechanic

- A hanging mobile: bars hang from strings, each bar has hooks and/or
  smaller bars hanging at integer distances left/right of its pivot.
- Every hook is empty. A tray holds letter tiles. Each letter weighs its
  alphabet position (A=1 ... Z=26), shown on the tile.
- Hang tray letters on hooks (tap letter then hook, or drag). Tap a filled
  hook to send the letter back.
- A bar balances when sum(weight x distance) left == right. A hanging bar
  weighs the total of everything below it (bars themselves weigh nothing).
- Solved when every hook is filled and every bar balances. The generator
  guarantees exactly one such arrangement, and the hooks read left to right
  spell the day's (hidden) word.
- The tray also has decoy letters that belong nowhere, so pure anagram
  solving doesn't skip the math, and the math alone is aided by the word.

## Feedback (keeps it from being homework)

- Live physics-ish sway: each bar tilts toward its heavier side, angle
  proportional to the imbalance, animated with a spring so it swings and
  settles. Empty hooks weigh 0, so you see the effect of every placement.
- Each unbalanced bar shows the difference on its heavy side ("+4").
- Balanced bars glow and sit level.

## Scoring

- Solve time (timer starts on first placement), like Realm. No fail state,
  no guess counting: feedback is live, so time is the honest skill signal.
- Daily leaderboard: 'sway', seconds asc.

## Difficulty by weekday (tune after playtest)

| Day | Word | Decoys | Mobile |
|---|---|---|---|
| Mon | 4 | 1 | single bar |
| Tue | 4 | 2 | bar + one hanging bar |
| Wed | 5 | 2 | two levels |
| Thu | 5 | 3 | two levels |
| Fri | 5 | 3 | three levels |
| Sat | 6 | 3 | three levels |
| Sun | 6 | 4 | three levels |

## Generation

- Pick word (common, hand-read bank). Build a random tree with one leaf per
  letter, letters assigned to leaves in left-to-right order.
- Bottom-up, choose distinct non-zero integer arm distances for each bar
  so it balances with those weights.
- Add decoys. Brute-force every assignment of tray letters to hooks
  (at most 10P6 = 151,200) and require exactly one fully balanced one.
  Retry shape/distances/decoys until unique.
- Layout: each bar gets its own unit spacing so neighbouring subtrees never
  overlap; leaf order on screen = tree order = word order.
- Append-only generation; validator re-checks uniqueness independently.

## Suite conventions

React 19 + Vite, CSS Modules, America/New_York day key, EPOCH numbering,
how-to-play on first visit, stats + streak, shared footer, shareAll roster,
text-message share, saved-initials leaderboard, unique hub icon.
Accent: verdigris patina #4fae8f with aged brass #d4b26e (antique balance scale). Indigo was tried first; user rejected purple outright.

## Open questions

- Name: built as "Poise", renamed to Sway the same day (user found Poise
  odd). Search found no daily game called Sway (closest: SwayBods, an
  unrelated pendulum puzzle). Heft and Fulcrum avoided: existing balance apps.
- Repo: GitHub repo renamed dial -> poise -> sway on 2026-12-03, Dial's git
  history kept. sway.noodlegames.co.

## As built (2026-12-03)

- Uniqueness needed the dictionary: one balance equation per bar leaves many
  letter arrangements that balance, so the rule is "exactly one balanced
  arrangement is a word", checked against /usr/share/dict/words (web2,
  ~235k words, 3-7 letters) plus the answer bank, so obscure words can't be
  a second answer. Balanced non-words show "Balanced! But that doesn't
  spell a word".
- Deep mobiles often can't balance a word (a single letter vs a whole
  sub-mobile rarely divides evenly), so after 1000 tries a day falls back
  one level and adds a decoy. Actual mix (2026-12-03 to 2028-03-31):
  Mon 1 bar/1 decoy; Tue-Thu mostly 2 bars; Fri-Sun 2-3 bars, 3-5 decoys.
  Distances up to 6. Generation takes ~5s; validator brute-forces every
  arrangement (~12s) and found 0 problems.
- Layout: crowded neighbouring hooks hang staggered; a hanging bar drops
  below every letter on its parent bar (+30 swing clearance) so bars stay
  narrow and tiles stay big on phones. Notches mark every distance unit,
  with the distance number above each hook point.
- Feel: spring-simulated tilt (max 10 deg, tanh of torque), heavy-side tag
  "+N", level bars glow patina green; tiles drop in with a small bounce; solved
  tiles light up left to right, word revealed below, card after ~1.7s.
- Input: drag a tray tile onto a hook, or tap tile then tap hook; tap a
  hung tile to return it; drag a hung tile to another hook to move it.
- Stats/leaderboard: solve time (Realm-style). Leaderboard id 'sway'.
- EPOCH 2026-12-03, puzzles through 2028-03-31.

## Simplified (2026-12-04)

Players found it too hard: decoys plus mental weight x distance math, and
several arrangements could balance (balance alone didn't confirm progress).

- No decoys, any day. The tray is exactly the word's letters (shuffled,
  never in answer order). Shuffle button reorders the tray.
- Only one way to balance: generator requires exactly one distinct letter
  string that balances every bar, no dictionary involved. Validator
  brute-forces every arrangement to confirm.
- Each bar end shows its side total (sum of weight x distance): dim, warm on
  the heavy side, green when level. Replaces the "+N" heavy tag.
- 2026-12-03 and 2026-12-04 were already live, so they keep their decoys
  (validator applies the old dictionary rule before 2026-12-05).
