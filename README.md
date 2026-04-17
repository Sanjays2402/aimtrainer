# 🎯 AimTrainer

Browser-based aim training with 3 modes: Flick, Track, and Grid. 30-second rounds, local high-score tracking, procedural sound.

## Run
Just open `index.html` — no dependencies, no build step.

Or serve it:
```bash
npx serve .
```

## Modes
- **Flick** — random-position targets spawn one at a time
- **Track** — single target moves continuously, hold click to rack up points
- **Grid** — 3×3 grid of fixed positions, targets light up randomly

## Stack
Vanilla JS, HTML, CSS. Web Audio API for sounds. LocalStorage for high scores.
