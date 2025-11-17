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
export const damageCooldownMs = 1000;
export const enemyMoveIntervalMs = 600;

export const movementVectors = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];
