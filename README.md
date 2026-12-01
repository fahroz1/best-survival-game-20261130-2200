# Embervale — Survive the Long Night

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/fahroz1/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/fahroz1/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete 2D top-down survival game that plays offline in a desktop browser
from static files. Built for the make.fun "Make the best survival game"
bounty.

## The game

You are Ash, a lone wanderer in Embervale — a valley of pine woods, cold
streams and hungry wolves. Survive as many days as you can.

- **Day & night** — a full day-night cycle. Days are for gathering; at night
  wolves come out of the dark and hunt you.
- **Health & hunger** — hunger drains constantly; eat berries or cooked meat
  to stay fed. Starving drains health. Standing by a campfire slowly heals you.
- **Gathering** — chop pine trees for wood, mine grey rocks for stone, pick
  red berries for food. Wolves drop meat when driven off.
- **Building & crafting** — spend wood and stone on a campfire (light and
  warmth), a wooden spike wall (wolves hurt themselves on it), and a torch
  (carry light into the dark). Cooking meat at a campfire feeds you far more
  than raw berries.
- **Threat** — wolves stalk you at night, circle, and lunge. Your axe is your
  only defence; a campfire's light keeps the boldest ones at bay.

## Controls

- **WASD / arrow keys** — move
- **Mouse click / Space** — swing the axe (chop, mine, pick, attack)
- **E** — eat berries (restores hunger) · **Q** — cook meat at a campfire
- **1 / 2 / 3** — build campfire / spike wall / torch (costs shown on screen)
- **P** — pause · **R** — restart after game over · **M** — mute

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain canvas 2D and
WebAudio, all files under `game/`.

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored make.fun library.
