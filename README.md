# Starfall Drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/wokeupry0/space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/wokeupry0/space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starfall Drift** is a small, complete, original space exploration game:
pilot a survey ship across the Kestrel sector, scan all six sites — five
planets and one derelict relay station — before your fuel runs out. A
browser game that runs offline from static files — no install, no network,
no build step.

## The twist

Exploration is a route, not a checklist. Fuel drains whenever you thrust
and ticks away even while you drift, so every detour costs something: do
you burn fuel to cross the sector for distant Vesper's rings, or sweep the
nearby planets first and risk the far ones with an empty tank? Star-crystals
top your fuel back up a little, fuel pods a lot, and the derelict Kestrel
Relay still holds a full tank — if you can reach it. Asteroids drift across
your path and cost hull on every hit, so the fastest line is rarely the
safest one.

## Rules

- Fly the survey ship with thrust and drift: it keeps its momentum, so
  plan your burns and let go early.
- Fly close to a planet or the relay station — inside its dashed scan ring —
  and press **E** (or **Space**) to scan it. A scan logs the discovery,
  awards 120 points and crystals, and marks the site SURVEYED.
- Collect floating star-crystals (◆): each is worth 50 points, 1 crystal
  and a little fuel.
- Collect blue fuel pods: each refills 25 fuel.
- Asteroids cost 34 hull per hit. Hull at 0, or fuel at 0, ends the mission.
- Scan all 6 sites and the mission is complete, with a time bonus for
  finishing fast.

## Controls

- **Keyboard:** **WASD** or **arrow keys** to thrust. **E** or **Space** to
  scan when a site is in range. **P** pauses. **Enter** or **Space** starts
  / restarts.
- **Mouse:** click open space and the ship flies there on its own. Click
  the title or end screen to start again.
- The game pauses itself if you switch away from the tab.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.
The game keeps no network connections: every script, star and pixel is a
file under `game/`.

## Files

- `game/index.html` — the page; `game/src/main.js` boots the loop.
- `game/src/world.js` — the rules: thrust and drift, scanning, fuel and
  hull, asteroids, crystals, pods, and the discovery log.
- `game/src/render.js` — the canvas painter: starfield, planets, ship,
  HUD and log panel, and the four screens.
- `game/src/input.js` — keyboard and mouse.
- `game/src/shots.js` — the autopilot that stages the screenshots.
- `game/src/config.js`, `game/src/random.js` — tuning, places and seeded
  randomness.
- `screenshots/` — the title screen, a survey in progress, and a mission
  lost to an empty tank.
- `main.ts` — the make.fun hand-in program; `vendor/makefun-game.ts` is
  the house dossier library, unchanged.

## License

MIT — see `LICENSE`.
