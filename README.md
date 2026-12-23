# Sunset Drift GP 🏎️🌇

![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)
![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/qingzhouwuyanzu/kart-racer-sunset-drift/rank.svg)
![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/qingzhouwuyanzu/kart-racer-sunset-drift/reward.svg)

A complete browser kart racer on the Sunset Coast circuit: 8 karts on a
staggered grid, 3 laps, item boxes you drive through, drift-boosts, boost
pads, a signed sand shortcut inside the hairpin, and a finish line with a
full results table. Pseudo-3D canvas rendering, hand-drawn karts and
scenery, synthesized engine and effects — no libraries, no network, no
build step. Just open `game/index.html` from any static server.

![On the grid](screenshots/1-start-grid.jpg)
![Turbo Chili boost](screenshots/2-turbo-boost.jpg)
![Orange drift on the final lap](screenshots/3-orange-drift.jpg)
![You win](screenshots/4-finish-win.jpg)

## How to play

Beat seven rivals — Mia, Kenji, Zoe, Omar, Lena, Rui and Ivan — over
3 laps. The HUD always shows your lap counter, position, race time, best
lap, speed, held item and a live circuit minimap.

- **Items:** drive through a floating `?` box to pick one up. The further
  back you are, the better your odds of a comeback item.
  - 🌶 **Turbo Chili** — fiery boost, flames and speed lines.
  - 🫧 **Bubble Shield** — bump rivals into a spin, shrug off peels.
  - 🍌 **Slip Peel** — drop it behind you; whoever clips it spins once.
- **Drifting:** hold **Shift** and steer at speed. Blue sparks mean a boost
  is charged, orange means a bigger one — release Shift to fire it.
- **Racing lines:** apex inside the curves, clip the blue boost pads, and
  try the golden **sand shortcut** inside the hairpin (follow the sign) —
  everywhere else, off-road sand and grass slow you down.
- Rubber-banding keeps the pack in sight, so a chili on the final lap can
  still steal the win at the line.

## Controls

| Action | Keys |
| --- | --- |
| Accelerate | ↑ / W (or hold mouse) |
| Steer | ← → / A D (or hold left/right half of screen) |
| Brake | ↓ / S |
| Drift-boost | Shift + steer, release to boost |
| Use item | Space / J |
| Restart | R |
| Pause | P / Esc |
| Mute | M |

Touch buttons appear on coarse-pointer devices.

## Run it

```sh
# play: serve the game folder with any static server, e.g.
npx serve game        # then open the printed URL

# hand it in / build the dossier (Node 22.18+):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game via its deterministic scenes:
`game/index.html?shot=start`, `?shot=play`, `?shot=drift`, `?shot=finish`
(see `shots.json`).

## Layout

- `game/index.html` — page shell and touch buttons
- `game/src/config.js` — tuning, palette, the starting grid
- `game/src/track.js` — Sunset Coast circuit: curves, hills, item rows, shortcut
- `game/src/race.js` — physics, drift-boost, AI rivals, items, laps, results
- `game/src/render.js` — pseudo-3D road, sunset sky, sprites, your kart
- `game/src/kart-art.js` — canvas-drawn karts, item boxes, palms, billboards
- `game/src/hud.js` — lap counter, position, minimap, title, results
- `game/src/items.js` — item definitions, comeback odds, item icons
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/audio.js` — synthesized engine, beeps and fanfare
- `main.ts` — copies `game/` + `screenshots/` out and writes `dossier.json`

---

Entered on [make.fun](https://make.fun/?ref=swift-stork-59-4972) for the
"Make the best kart racer game" bounty. MIT licensed.
