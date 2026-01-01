# 🎮 PARABOX ESCAPE

A fast-paced puzzle game where you must push glowing crates (boxes) through portals while dodging enemies and racing against the clock.

## 📖 Overview

**PARABOX ESCAPE** is a browser-based puzzle game built with vanilla JavaScript. Navigate grid-based levels, push boxes to their designated portals, avoid enemies, and escape through the exit portal to win. The game features three difficulty levels with progressively tighter time limits and more aggressive enemy AI.

### Game Objective

- Push all **glowing boxes** to their matching **portal targets** (marked locations)
- Reach the **exit portal** once all boxes are delivered
- Avoid the **enemy** (loses 1 life per collision)
- Beat the **timer** before time runs out
- Survive with at least **1 life** remaining

---

## 🎮 How to Play

### Controls

- **Arrow Keys** or **WASD** — Move the player (up, down, left, right)
- **R** — Restart the current level
- **Escape** — Pause/Resume the game

### Game Mechanics

1. **Pushing Boxes**: Walk into a box to push it in your direction
2. **Portal Delivery**: Push boxes onto portal targets (glowing circles)
3. **Win Condition**: All boxes must be on targets AND you must reach the exit portal
4. **Enemy AI**: The enemy uses pathfinding to hunt the player; avoid contact!
5. **Scoring**:
   - +100 points per box delivered
   - +500 bonus for completing the level
   - +5 points per second remaining on the timer
   - -50 points for each hit taken

### Difficulty Levels

| Difficulty | Time Limit | Features                               |
| ---------- | ---------- | -------------------------------------- |
| **Easy**   | 90 seconds | Slower enemy, forgiving time limit     |
| **Normal** | 75 seconds | Medium enemy speed, moderate challenge |
| **Hard**   | 45 seconds | Fast enemy, aggressive, high pressure  |

---

## 🏗️ Project Structure

```
make-your-game/
├── index.html              # Home page & difficulty selection
├── game.html               # Game screen & HUD containers
├── style.css               # All styling & CSS variables
├── scripts/
│   ├── main.js             # Entry point; wires all modules
│   ├── game.bundle.js      # Re-export surface for main.js
│   ├── constants.js        # Game tuning values (sizes, timings, limits)
│   ├── maps.js             # Level definitions & layout parser
│   ├── utils.js            # Shared utilities (random, time formatting)
│   ├── audio.js            # Sound effects & background music
│   ├── input.js            # Keyboard handling & shortcuts
│   ├── hud.js              # Lives, timer, score rendering
│   ├── renderer.js         # DOM construction & sprite positioning
│   ├── enemy.js            # Enemy AI & pathfinding
│   ├── timer.js            # Countdown timer state & lifecycle
│   ├── loop.js             # RequestAnimationFrame wrapper
│   ├── gameController.js   # Game state orchestration
│   ├── overlay.js          # Pause/win/lose UI overlay
│   └── home.js             # Home page event handlers
└── assets/
    ├── images/
    │   ├── player.png
    │   ├── enemy.png
    │   ├── box.png
    │   ├── heart.png
    │   ├── portal1.png
    │   └── ...
    └── sounds/
        ├── bgSound.wav     # Background music
        ├── choose.wav      # Button click
        ├── win.wav
        ├── lose.wav
        └── ...
```

---

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- Python 3 (for local development server) _optional_
- A text editor (VS Code recommended)

### Installation

1. **Clone or download the project**

   ```bash
   git clone <repository-url>
   cd make-your-game
   ```

2. **Start a local server** (required for sound and module loading)

   ```bash
   # Using Python 3
   python3 -m http.server 8000

   # Or using Node.js (if installed)
   npx http-server -p 8000
   ```

3. **Open in browser**
   - Navigate to `http://localhost:8000`
   - Select a difficulty level and play!

---

## 🔧 Technical Details

### Architecture

The project follows a **modular architecture** with clear separation of concerns:

- **Renderer** — Handles all DOM manipulation and sprite positioning
- **Game Loop** — Drives the game at ~60 FPS using `requestAnimationFrame`
- **Input** — Centralizes keyboard handling with cross-platform support
- **Game Controller** — Manages game state (lives, scoring, win/lose)
- **Enemy Controller** — Implements AI pathfinding (BFS-based)
- **Timer** — Manages countdown and expiration
- **HUD** — Renders lives, timer, and score displays
- **Audio** — Manages background music and sound effects

### CSS Variables

All colors are now defined as CSS variables in `:root` for easy theme customization:

```css
:root {
  --bg-dark-1: #0a0a0a;
  --text-primary: #f5f5f5;
  --accent-blue: #60a5fa;
  --btn-easy-1: #10b981;
  /* ... many more */
}
```

Modify these variables to change the entire color scheme instantly!

### Game Loop Flow

1. **Input** → Player movement via keyboard
2. **Update** → Enemy AI, collision checks, timer countdown
3. **Render** → DOM updates (positions, visuals, HUD)
4. **Check Win** → Did player reach exit with all boxes delivered?

---

## 🎨 Customization

### Adjust Game Tuning

Edit `scripts/constants.js`:

```javascript
export const tileSize = 80; // Pixel size of grid cells
export const initialLives = 3; // Starting lives
export const enemyMoveIntervalMs = 600; // Enemy speed (lower = faster)
export const difficultyTimeLimits = {
  easy: 90, // seconds
  normal: 75,
  hard: 45,
};
```

### Add New Levels

Edit `scripts/maps.js` and add entries to the `mapSets` object:

```javascript
easy: [
  [
    "#########",
    "#P..T..X#", // P = player start, T = target, X = exit, B = box, E = enemy
    "#...##..#",
    "#.B..E..#",
    // ... more rows
  ],
];
```

### Change Colors

Modify the CSS variables in `style.css` `:root` block:

```css
--accent-blue: #60a5fa; /* Change to your color */
--btn-easy-1: #10b981; /* Easy button gradient start */
--bg-dark-1: #0a0a0a; /* Background color */
```

### Adjust Sounds

Replace audio files in `assets/sounds/`:

- `bgSound.wav` — Background music
- `choose.wav` — Button click sound
- `win.wav` — Victory sound
- `lose.wav` — Game over sound

---

## 📚 Code Study Order

For those learning from or maintaining this codebase:

1. `index.html` — Entry point & difficulty selection
2. `game.html` — Game screen HTML structure
3. `style.css` — Complete styling & layout
4. `scripts/constants.js` — Configuration values
5. `scripts/maps.js` — Level definitions
6. `scripts/utils.js` — Helper functions
7. `scripts/audio.js` — Sound management
8. `scripts/input.js` — Keyboard input handling
9. `scripts/hud.js` — Display rendering
10. `scripts/renderer.js` — DOM & sprite management
11. `scripts/enemy.js` — Enemy AI & movement
12. `scripts/timer.js` — Timer state machine
13. `scripts/loop.js` — Game loop abstraction
14. `scripts/gameController.js` — Game state orchestration
15. `scripts/overlay.js` — UI overlays (pause/end)
16. `scripts/home.js` — Home page logic
17. `scripts/game.bundle.js` — Module re-exports
18. `scripts/main.js` — Main entry point (wiring)

---

## 🐛 Troubleshooting

### Game won't load

- Ensure you're running a local server (file:// protocol blocks modules)
- Check browser console for errors (F12 → Console tab)
- Verify all assets are in the correct folders

### No sound

- Check browser autoplay policies (may require user interaction first)
- Ensure `assets/sounds/` files exist and are accessible
- Verify audio format is supported (.wav works universally)

### Enemy is stuck

- This is normal on small maps; the BFS pathfinding finds valid routes
- Try a different difficulty level for more space

### Box won't move

- Ensure the target tile is empty (no walls, enemies, or other boxes)
- Check that you're walking directly into the box

---

## 📝 License

This project is open source. Feel free to modify and distribute as needed.

---

## 🎓 Credits & Notes

Developed as a learning project in modular JavaScript architecture. The codebase prioritizes clarity and maintainability over performance, making it ideal for educational purposes.

**Latest Updates:**

- Moved all colors to CSS variables for easy theming
- Fixed HUD rendering bugs
- Implemented score system
- Enemy AI uses BFS pathfinding
- Support for Arabic keyboard layouts

---

## 📞 Support & Contributions

Found a bug? Have a feature idea? Feel free to:

- Check existing issues
- Report new issues with details
- Submit pull requests with improvements

Happy gaming! 🎮
