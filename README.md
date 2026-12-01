# sprout-hollow-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/chipgaodn/sprout-hollow-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/chipgaodn/sprout-hollow-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sprout Hollow is a gardening game: tend 24 beds through Spring, Summer and Autumn (21 days), plant five original crops that pay off on different schedules, keep the soil wet so they grow overnight, and sell the harvest — in-season crops earn +50%. Entry for the [make.fun bounty best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200): build the best gardening game.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080

- Click a bed to plant or water · click a ripe crop to harvest it
- 1-5 — pick a seed · W — watering can · B — buy the picked seed
- E or Space — end the day · M — mute · P — pause · R — plant again

## How it plays

Five crops — Pea Shoot, Lettuce, Tomato, Sunflower and Pumpkin — each with its own look at four growth stages, grow time (2-6 days), seed price and sell price. Spring favours peas and lettuce, Summer tomatoes and sunflowers, Autumn pumpkins; a crop in its season sells for half as much again. Soil moisture carries between days: a watered bed grows overnight, a dry one stalls and shows its thirst, and rain sometimes waters every bed for free. Seeds are bought with coins at the shop, harvests fill the basket and pay coins. The objective is to harvest 15 crops before Autumn ends; finishing it pays a bonus.

## Layout

`game/index.html` is the page; `game/src/` is the game, one job per file (config.js tuning and crops, random.js seeded RNG, audio.js synthesised sounds, input.js keyboard + mouse, world.js beds, seasons and rules, render.js all drawing, the HUD, the calendar and the shop, shots.js screenshot presets, main.js the loop). `main.ts` hands the game in (copies `game/` and `screenshots/`, writes `dossier.json` with the vendored make.fun library). `vendor/makefun-game.ts` is the kit's library, unchanged.
