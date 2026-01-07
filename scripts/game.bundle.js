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
export { pickRandom } from "./utils.js";

export { playClickSound, ensureBackgroundAudio, primeAudio } from "./audio.js";

export { setupInput } from "./input.js";
export { initRenderer } from "./renderer.js";
export { setupHud } from "./hud.js";

export { createEnemyController } from "./enemy.js";
export { createGameLoop } from "./loop.js";
export { createTimer } from "./timer.js";
export { createGameController } from "./gameController.js";
export { createOverlay } from "./overlay.js";
