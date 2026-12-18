# Lantern Duel — Ember & Tide

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Rhcuan69/lantern-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Rhcuan69/lantern-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card-duel game for the make.fun bounty
[best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000)
("Make the best card game"). You are the Lantern Bearer, duelling the Keeper
of the Ninth Lantern across a table of ember, tide, thorn and star cards.
Everything is drawn and sounded in code — no image, audio or font files, no
libraries, no network requests. It runs offline in a desktop browser from
static files under `game/`.

## How to play

- You and the Keeper start at **30 life** with a hand of 5 cards. Each round
  you get **3 light** to spend on card costs.
- **Click a card** or press **1–7** to play it; **Enter** ends your turn and
  the Keeper answers; **R** restarts.
- Cards show their **cost, power and suit** (Ember ♨, Tide ≋, Thorn ❦,
  Star ✦). Playing a strike or surge in the **same suit as the last card**
  chains a combo for **+2 damage** — gold-outlined cards are combo-ready.
- Guard cards raise a **shield** (halved each round), mend cards heal, surge
  cards draw. First duellist to 0 life loses; the end screen shows your
  score, rounds and best combo.
- The Keeper plays to win: it takes lethal when it can, heals when low, and
  wards against your combos. From round 6 its light rises, so finish early.

## Run it

```sh
node serve.ts            # play at http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts   # hand in: copies game/ + screenshots/, writes dossier.json
```

Node 22+, standard library only. The duel engine (`game/src/engine.js`) is
pure and DOM-free, so the rules unit-test in Node; `game/src/main.js` is the
table UI with WebAudio lantern chimes and keyboard + mouse play.
