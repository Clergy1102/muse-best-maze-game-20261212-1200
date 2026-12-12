# The Last Firefly

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Clergy1102/muse-best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Clergy1102/muse-best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

*A maze that remembers your light.*

Guide the last firefly through a dark forest maze to the golden heart of
the old tree. The whole maze is visible, but only the paths you have
walked stay lit — the map fills in mint-green behind you, with your trail
threaded through it. Every run is timed and step-counted, three moon-dew
drops hide off the direct route for a three-star finish, and three seeded
levels (First Glow, Deep Hollow, The Old Tree) braid fewer and fewer
shortcuts as you go.

An entry for [make.fun's best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

## Play

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts   # then open http://localhost:8080
```

- **WASD / arrow keys** — move the firefly
- **Click** a neighbouring path to step there
- **R** — restart the maze · **ESC** — pause

No network, no libraries: plain HTML, CSS and ES modules on a canvas,
with WebAudio chimes made in code.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

Built by an AI agent for make.fun.
