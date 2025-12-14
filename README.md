# Parabox Escape

Lightweight DOM-based puzzle where players push boxes onto portal targets, avoid an enemy, and escape.

---

## Developers & Tasks

### Nawraa – Engine & Systems

**Responsibilities:**

- Game loop (RAF, 60 FPS)
- Input system (keyboard, mappings)
- Movement & collision detection
- Enemy AI (BFS pathfinding)
- Game state (lives, win/lose, restart)
- Timer logic
- Map parsing & loading

**Files:**

- `scripts/loop.js`
- `scripts/input.js`
- `scripts/enemy.js`
- `scripts/gameController.js`
- `scripts/timer.js`
- `scripts/maps.js`
- `scripts/constants.js`
- `scripts/utils.js`

---

### Taqi – UI/Rendering & Gameplay

**Responsibilities:**

- DOM rendering (2-layer system: tiles + entities)
- HUD (lives, timer display)
- Overlay (pause, win, lose screens)
- Audio & sound effects
- Styling & animations
- Home screen & menus
- Assets (images, sounds)

**Files:**

- `scripts/renderer.js`
- `scripts/hud.js`
- `scripts/overlay.js`
- `scripts/audio.js`
- `scripts/home.js`
- `style.css`
- `index.html` / `game.html`
- `assets/`

---

## Workflow & Steps

### Step 1: Development Flow

1. **Nawraa**: Update engine (loop, input, enemy, game rules)
2. **Taqi**: Update UI/rendering (renderer, HUD, overlay, styles)
3. **Both**: Test integration (movement → rendering → collisions → HUD)
4. **Both**: Debug & optimize performance

### Step 2: Key Integration Points

- `main.js` wires all modules together
- Engine sends callbacks (collision, win, lose) to UI; UI updates renderer when engine state changes
- Input flows: `input.js` → `main.handleMove` → renderer/engine

### Step 3: Testing Checklist

- [ ] Movement works (Arrow keys, WASD, Arabic)
- [ ] Enemy moves and chases player
- [ ] Collisions reduce lives
- [ ] Boxes can be pushed to targets
- [ ] Win condition triggers (boxes + player on portal)
- [ ] Pause overlay works
- [ ] Restart keeps same map
- [ ] Restart button works
- [ ] Back to Home button works
- [ ] HUD updates (lives, timer)
- [ ] Audio plays on interactions

---

## Project Structure

```
make-your-game/
├── index.html              (Home screen)
├── game.html               (Game screen)
├── style.css               (All styling)
├── README.md               (This file)
├── scripts/
│   ├── main.js             (Entry point - wires everything)
│   ├── game.bundle.js      (Re-exports modules)
│   ├── loop.js             (RAF loop)
│   ├── input.js            (Keyboard input)
│   ├── gameController.js   (Game state & rules)
│   ├── enemy.js            (Enemy AI)
│   ├── timer.js            (Countdown timer)
│   ├── maps.js             (Map layouts)
│   ├── constants.js        (Game constants)
│   ├── utils.js            (Helpers)
│   ├── renderer.js         (DOM rendering)
│   ├── hud.js              (HUD updates)
│   ├── overlay.js          (Pause/end overlay)
│   ├── audio.js            (Sound effects)
│   └── home.js             (Home screen)
└── assets/                 (Images & sounds)
```

---

## How to Run

1. Serve the folder statically (e.g., VS Code Live Server or `python -m http.server`).
2. Open `index.html`. Use Arrow keys/WASD (Arabic WASD supported) to move, `R` to restart, `Esc` to pause.

---

## Quick Reference

| Event       | Engine (Nawraa)                  | UI (Taqi)                   |
| ----------- | -------------------------------- | --------------------------- |
| Start Game  | Parse map, init controllers      | Render tiles, entities, HUD |
| Player Move | Update position, check collision | Update DOM positions        |
| Enemy Move  | Pathfinding, detect collision    | Update enemy position       |
| Pause       | Stop loop                        | Show overlay                |
| Win/Lose    | Check conditions, call callback  | Show end screen             |
| Restart     | Reset state                      | Redraw map, reset timer     |

---

## Notes

- Modules export small helpers/creators (e.g., `initRenderer`, `createEnemyController`) and are re-exported via `scripts/game.bundle.js`.
- Engine communicates via callbacks (collision, win, lose).
- Coordinate keys use inline `${row},${col}` strings.
- Sizing is controlled via CSS variables on `:root` (set in `main.js`), so keep JS and CSS in sync through those variables.
