/*
 * game.bundle.js
 * Purpose: Re-export a curated surface of the game's modules so the
 * `main.js` entry can import everything from one place. This file does
 * not contain logic; it simply forwards exports from module files.
 */

// Single-bundle surface that re-exports the game's public modules
// so `main.js` can import from a single layer.
// This file keeps module import paths centralized and avoids long
// import lists inside `main.js`. Treat it as a stable surface so
// refactors to module files only require updates here.

export {
  tileSize,
  boxSize,
  targetSize,
  exitPortalSize,
  defaultDifficulty,
  difficultyTimeLimits,
  initialLives,
  damageCooldownMs,
  enemyMoveIntervalMs,
  movementVectors,
} from "./constants.js";

export { mapSets, parseMapLayout } from "./maps.js";
export { posKey, pickRandom } from "./utils.js";

export { playClickSound, ensureBackgroundAudio, primeAudio } from "./audio.js";

export { setupInput } from "./input.js";
export { initRenderer } from "./renderer.js";
export { setupHud } from "./hud.js";

export { createEnemyController } from "./enemy.js";
export { createGameLoop } from "./loop.js";
export { createTimer } from "./timer.js";
export { createGameController } from "./gameController.js";
