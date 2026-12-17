# Traffic Dash (G0074)

A 2D HTML5 Canvas, JavaScript, and CSS traffic-crossing and dodging game featuring 5 progressive levels, dynamic hazards, power-ups, and persistent progression.

## Controls
- **Move**: Arrow keys (`↑` `↓` `←` `→`) or `W` `A` `S` `D`
- **Touch (Mobile)**: Touch and drag left/right on the canvas to steer
- **Start / Next Level / Retry**: `Space`, `Enter`, or click the on-screen button
- **Level Select**: Click any unlocked level on the Start menu
- **Restart Level**: `R` or click the `↻` button in the HUD

## Levels
1. **Level 1 — Beginner Highway**: 4 lanes, low traffic density, slower vehicles, static cones/barriers, and a 40s timer.
2. **Level 2 — Advanced Rush Hour**: 4 lanes, heavier traffic, lane-shifting vehicles, moving barriers, and a 28s timer.
3. **Level 3 — Rainy Night**: Dark night theme with headlight cones, falling rain particles, slippery steering, and a 24s timer.
4. **Level 4 — Highway Rush**: Wider 5-lane road, very fast traffic with blinking turn indicators, moving barriers, speed-boost pickups (`⚡`), and a 26s timer.
5. **Level 5 — Final Gauntlet**: 5 lanes, heavy high-speed traffic, lane shifting, moving barriers, oil spills (brief steering loss), work zones, speed boosts, and a tight 22s timer.

## Features
- **HUD & Level Intro**: Displays score, `LEVEL X of 5`, countdown timer, and a fading level-intro banner.
- **Star Rating & Progression**: Earn 1–3 stars per level based on remaining time and clean driving; unlocked levels and per-level high scores are saved in `localStorage`.
- **Audio & Effects**: Web Audio API sound effects for coin/boost pickups, crashes, and level completion, plus screen shake and crash flash.

## Run Instructions
1. Open [index.html](index.html) directly in a modern web browser, or serve the project locally:
   ```bash
   python3 -m http.server 8000
   ```
2. Visit `http://localhost:8000` in your browser.

## Tech Stack
- HTML5 Canvas
- JavaScript (Vanilla)
- CSS
