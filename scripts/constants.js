/*
 * constants.js
 * Purpose: Single source of truth for numbers and small constants used
 * throughout the game (tile sizes, difficulty labels, timings, etc.).
 * Import these values where layout or game rules depend on them to keep
 * behavior consistent and configurable.
 */

// Tile size in pixels (used both by CSS variables and renderer positioning)
export const tileSize = 80;
export const boxSize = 72;
export const targetSize = 56;
export const exitPortalSize = 68;

export const difficultyTimeLimits = {
  easy: 90,
  normal: 75,
  hard: 45,
};

export const defaultDifficulty = "easy";
export const initialLives = 3;
export const damageCooldownMs = 3000;
export const enemyMoveIntervalMs = 600;

export const movementVectors = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

// Notes:
// - tileSize is used both by the renderer's transform math and by CSS
//   (via variables) so keep it in sync with the stylesheet.
// - enemyMoveIntervalMs controls how frequently the enemy attempts a
//   step; lower values make the enemy more aggressive.
