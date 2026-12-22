# BotArena — a replayable duel arena for autonomous bots

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/cocik17/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/cocik17/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

Entry for the make.fun bounty [Build BotArena: a replayable duel arena for autonomous bots](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b).
Referral: `ydyxtegc`.

## How to open the app

Serve the `game/` folder with any static HTTP server and open it in desktop Chrome, e.g.:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

No build step, no network requests: plain HTML + ES modules.

## The duel

30 delivery orders (size 1–5 units, ceiling 8–28 points). Each bot starts with 24 capacity.
Both bots submit one hidden integer bid or pass. A bid is valid only if it is above cost
(3 points per unit), not above the ceiling, and capacity suffices. Lowest valid bid wins
(ties go to seat 0, fixed and shown); the winner spends capacity and earns bid − cost.
The same order sequence is played twice with seats swapped; higher total wins.

Built-in deterministic bots: **Sprint** (volume), **Marge** (margin), **Taktik v1/v2**
(capacity-aware), **Zufall-fix** (seeded pseudo-random).

Screens: Arena (live duel, play/pause/step), Replay (step any duel from its seed, with
why each order was won/lost, seed + duel-log hash), Leaderboard (round-robin, 3/1/0
league points), Version comparison (v1 vs v2 on identical opponents/seeds, changed
orders listed), Developer page (bot interface + JSON export/import of a full duel log).

Same seed + same two bots always produce exactly the same duel log and hash.

## Bot interface

A bot is a JavaScript object in `game/bot-interface.js`:

```js
export const myBot = {
  name: 'MyBot',
  bid(visibleState) {
    // visibleState: { orderSize, priceCeiling, myCapacityLeft, ordersLeft, myScore, seed, orderIndex }
    return visibleState.priceCeiling - 2; // integer bid, or null to pass
  },
};
```

To add a bot: define it in `game/bot-interface.js` and add it to `builtInBots`.
Engine: `game/duel-engine.js`. Log export/import: `game/duel-log-export-import.js`.

MIT license — see LICENSE.
