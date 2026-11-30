# Ember Clash — Dua Petarung Api

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Kegelapan-ai/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Kegelapan-ai/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash — Dua Petarung Api** is an original two-player fighting game:
KALA, the ember knight, faces BAYU, the storm monk, in a volcanic temple at
dusk. Best of 3 rounds, 60 seconds a round, health bars, super meters,
jabs, kicks and long-range specials — all art drawn in code, all sounds
synthesised, no library, no network request.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no
network request: the game is plain static files under `game/`.

## Controls

- **Player 1 (KALA)** — A/D move · W jump · S block · F jab (fast, short
  range, 6 dmg) · G kick (medium range, 10 dmg) · H fireball (long range,
  14 dmg, costs 50 meter)
- **Player 2 (BAYU)** — ←/→ move · ↑ jump · ↓ block · J jab · K kick ·
  L wind-blade (long range, 14 dmg, costs 50 meter)
- **Mouse** — click a mode button on the title screen, or the rematch button
  after a match ends
- **1** — two players · **2** — vs CPU · **Enter** — start · **P** — pause ·
  **M** — mute · **R** — rematch

Blocking cuts a hit to 1 damage and builds meter; landing hits builds
meter too. Two projectiles fired at each other cancel in a burst of sparks.
Win 2 rounds to take the match.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored make.fun
  library.
- `game/index.html` — the playable game, opened in a desktop browser.
- `game/src/config.js` — tunables: moves, ranges, damage, palette.
- `game/src/random.js` — seeded random generator (seed 7 for screenshots).
- `game/src/world.js` — the fight simulation: fighters, hitstun, knockback,
  projectiles, rounds, timer, CPU opponent, particles.
- `game/src/render.js` — arena, code-drawn fighters, HUD and screens.
- `game/src/input.js` — keyboard (two players) and mouse.
- `game/src/audio.js` — synthesised hits, blocks, fireballs and KO booms.
- `game/src/shots.js` — staged scenes for the entry screenshots.
- `game/src/main.js` — the game loop, screens and shot mode.
- `screenshots/` — real renders of the game's own code.

## Screenshots

1. `1-start.jpg` — title screen: both fighters facing off, full health.
2. `2-play.jpg` — mid-fight: KALA mid-kick, both fighters hurt.
3. `3-clash.jpg` — both specials fired at once, meeting mid-screen.
4. `4-result.jpg` — K.O.: BAYU down, KALA wins the match.

---

<sub>Entered on [make.fun](https://make.fun/?ref=okok&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
