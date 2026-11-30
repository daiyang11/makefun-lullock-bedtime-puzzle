# Lullock — a slow puzzle for switching off

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/daiyang11/makefun-lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/daiyang11/makefun-lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>

A complete, original, playable web app for desktop Chrome. One session is one slow
rotating puzzle: drag the ring gently to settle each of the seven stars into its home
on the rim. As the stars settle, the sky deepens, the hum fades, and the session closes
on a short breathing cue — breathe in, breathe out, three slow breaths, then sleep well.

There is no score, no timer, no fail state and no fast action. The whole point is a
calm wind down for an adult who plays to switch off.

## How to open it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

No install and no network: every file the app loads is under `game/`, and all sound is
synthesized in the browser with the Web Audio API (no audio files).

## How to play

- **Drag the ring** with the mouse (or touch) to turn it slowly. The dial never turns
  fast, however hard you drag.
- **Arrow keys** turn the ring too: Left turns one way, Right the other.
- When a star drifts into its home slot it settles with a soft chime and stays there.
- **M** or the "sound on/off" corner toggles the sound.
- When all seven stars are home, the dial fades and a breathing circle appears:
  four seconds in, six seconds out, three breaths. Then "sleep well".
- **Begin again** starts a fresh night.

## Files

- `game/index.html` — the page; `game/style.css` — the page frame.
- `game/src/main.js` — boot, input, the session state machine and the frame loop.
- `game/src/config.js` — every tuning number and colour in one place.
- `game/src/random.js` — the seeded random generator and colour helpers.
- `game/src/sky.js` — the night sky: gradient, moon, stars, drifting fireflies.
- `game/src/puzzle.js` — the dial, its pieces, rotation, settling and drawing.
- `game/src/sound.js` — the synthesized pad, the settling chimes, the breath swell.
- `game/src/breath.js` — the closing breathing cue.
- `game/src/shots.js` — the deterministic `?shot=start|play|end` screenshot scenes.
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` (run locally with `MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit.
- `screenshots/` — three real renders of the app in a browser: the bright opening,
  mid-session with four stars home, and the closing breathing cue.

## License

MIT — see `LICENSE`.
