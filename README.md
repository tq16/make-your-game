# PARABOX ESCAPE — Notes

- Nawraa will implement the scoring system and refresh the design.

## Study Order (start to finish)
1. `index.html` — Landing page and difficulty selection wiring.
2. `game.html` — Play screen shell and script/style hooks.
3. `style.css` — Layout, panels, and game visuals.
4. `scripts/constants.js` — Core tuning values (sizes, timings, difficulty).
5. `scripts/maps.js` — Map definitions and parsing helpers.
6. `scripts/utils.js` — Shared helpers like random picking and time formatting.
7. `scripts/audio.js` — Background music and UI click sounds.
8. `scripts/input.js` — Keyboard mappings and restart shortcuts.
9. `scripts/hud.js` — Lives/timer display logic.
10. `scripts/renderer.js` — DOM construction and positioning for tiles, boxes, player, enemy.
11. `scripts/enemy.js` — Enemy AI movement and collision checks.
12. `scripts/timer.js` — Countdown timer lifecycle.
13. `scripts/loop.js` — Game loop timing abstraction.
14. `scripts/gameController.js` — Game state (lives, win/lose, restart) orchestration.
15. `scripts/overlay.js` — Pause/end overlay UI.
16. `scripts/home.js` — Home page audio priming and difficulty navigation.
17. `scripts/game.bundle.js` — Re-export surface for `main.js`.
18. `scripts/main.js` — Entry point wiring everything together.
