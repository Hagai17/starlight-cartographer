# Starlight Cartographer — Chart the Veyl Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Hagai17/starlight-cartographer/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Hagai17/starlight-cartographer/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An original space exploration game for the [make.fun bounty "Make the best space exploration game"](https://make.fun/bounty/best-space-exploration-game-20261204-1200). It runs offline in a desktop browser from static files — no network requests, no libraries, all art and sound drawn and synthesized by its own code.

## The game

You are the pilot of the survey cutter **SS Wayfarer**, charting the **Veyl Reach** — ten worlds, one derelict generation ship, and anomalies that sing. Fly to every world, slow down, and survey it; each survey writes a discovery into your log and pays out data and ore.

- **Fuel is the real enemy.** Thrust burns it; skim the gas giant **Emberdeep** or dock at **Waystation Kestrel** to refill. Run dry between worlds and you drift.
- **Asteroid belts** guard the shortcuts. A strike costs 9 hull.
- **A bonus discovery** — the Void Whale — drifts between the stars for extra data.
- **Win** by charting all ten required worlds. Your mission score is data × 10 + ore × 5 + a time bonus.

## How to play

Serve `game/` with any static server (for example `node serve.ts`, then open http://localhost:8080) and play in desktop Chrome.

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| A D / ← → | Steer |
| S / ↓ | Brake |
| E | Survey (hold near a site, slow) |
| T | Autopilot to target |
| Click | Set target site |
| P | Pause |
| M | Sound on/off |
| R | Restart |

## Files

- `game/index.html` — the page; `game/src/` holds the game, one file per job: `config.js` (fiction, tuning, the map), `random.js` (seeded RNG), `world.js` (physics, survey, fuel, log, score), `render.js` (all drawing: planets, ship, HUD, minimap), `input.js` (keyboard + mouse), `audio.js` (WebAudio synth sounds), `shots.js` (screenshot scenes), `main.js` (loop and screens).
- `screenshots/` — four real renders of the game's own code: title, mid-flight survey, late exploration, and the charted Reach.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Screenshots

The game answers `?shot=start|play|end&seed=N` with a staged frame played forward from a fresh world by its own autopilot, so every screenshot is a real render of the game's code: `?shot=start` (title), `?shot=play&secs=45` (mid-flight survey), `?shot=play&secs=70` (late exploration), `?shot=end` (the Reach fully charted).

## License

MIT — see `LICENSE`.
