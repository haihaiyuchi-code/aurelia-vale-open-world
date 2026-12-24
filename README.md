# Aurelia Vale — an open-world quest

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/haihaiyuchi-code/aurelia-vale-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/haihaiyuchi-code/aurelia-vale-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A complete open-world game in plain canvas JavaScript: one continuous vale
(3600×2400) with Ember Village, Crystal Grove, Windmill Hill, Stonebridge
over the river, the Sunken Chapel, the Sky Shrine, Lantern Harbor and the
Dawn Lighthouse, tied together by a golden route you can follow on foot or
by dawncart — or ignore, and go shard-hunting in the wilds.

## Play

Serve the `game/` folder with any static server and open `index.html`
(for example `node serve.ts`, then http://localhost:8080). No build step,
no network requests, no libraries, no image or audio files: terrain,
characters, landmarks and sound are all generated in code.

## The quest

The dawn beacon has gone dark. Gather sun shards at Windmill Hill, cross
Stonebridge, light the chapel braziers, ring the sky bell, and carry the
flame to the lighthouse. Along the way: 24 sun shards, 12 dawn herbs,
4 treasure chests, 5 villagers to talk to, slimes to bounce, a day/night
cycle, stamina sprinting, swimming, mountain climbing, a minimap, a full
parchment map (M), and a cart that is fastest on the road — so choosing
your route actually matters.

## Controls

- WASD / arrows — walk · Shift — sprint
- Mouse — aim · Click / Space — swing sword
- E — talk, light, ring, open · F — mount / leave the dawncart
- M or Tab — full map · Wheel — zoom · P — pause · H — help · N — mute

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/config.js` — landmarks, the golden route, quests, villagers
- `game/src/world.js` — seeded terrain, river, roads, props, ground rules
- `game/src/render.js` — terrain, landmarks, characters, HUD, minimap, map
- `game/src/quests.js` — quest stages and interactions
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, synthesized sound
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover` etc.)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (cover first)

Built for the make.fun "best open world game" bounty
(best-open-world-game-20261224-0000). MIT licensed.
