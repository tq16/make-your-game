/*
 * enemy.js
 * Purpose: Encapsulate enemy state and movement strategies. This module
 * exposes a factory `createEnemyController` that the main loop calls every
 * tick (via handleEnemyStep) to advance the enemy. The controller provides
 * methods to reset position and expose the current location.
 */

// Note: the project previously used a posKey utility to encode
// coordinates as strings. We now inline `${row},${col}` where needed.

// Enemy controller encapsulates enemy position and movement strategy.
// It hides pathfinding and movement policy details and only exposes a
// small public API used by the game loop and controller.
export function createEnemyController({
  enemyElement,
  enemyStart,
  mapLayout,
  movementVectors,
  positionElement,
  boxesHasKey,
  getPlayerPos,
  onPlayerHit,
  enemyMoveIntervalMs,
  getActiveDifficulty,
}) {
  let enemyRow = enemyStart?.row ?? null;
  let enemyCol = enemyStart?.col ?? null;
  let lastEnemyMoveTime = 0;

  function isEnemyDestinationBlocked(row, col) {
    const outOfBounds =
      row < 0 ||
      row >= mapLayout.length ||
      col < 0 ||
      col >= mapLayout[0].length;
    if (outOfBounds) return true;
    if (mapLayout[row][col] === "#") return true;
    // A tile is considered blocked for the enemy if it contains a wall
    // or a box (boxes are obstacles). `boxesHasKey` is provided by main
    // to allow the enemy to query the current dynamic box positions.
    if (boxesHasKey(`${row},${col}`)) return true;
    return false;
  }

  function getValidEnemyMoves() {
    const moves = [];
    for (const dir of movementVectors) {
      const nextRow = enemyRow + dir.row;
      const nextCol = enemyCol + dir.col;
      if (isEnemyDestinationBlocked(nextRow, nextCol)) continue;
      moves.push({ row: nextRow, col: nextCol });
    }
    return moves;
  }

  function moveEnemyTo(row, col) {
    enemyRow = row;
    enemyCol = col;
    if (enemyElement) positionElement(enemyElement, enemyRow, enemyCol);
  }

  function manhattanDistance(rowA, colA, rowB, colB) {
    return Math.abs(rowA - rowB) + Math.abs(colA - colB);
  }

  function findNextStepTowardPlayer(startRow, startCol) {
    const startKey = `${startRow},${startCol}`;
    const playerPos = getPlayerPos();
    const targetRow = playerPos.row;
    const targetCol = playerPos.col;
    const targetKey = `${targetRow},${targetCol}`;
    if (startKey === targetKey) return null;

    // Breadth-first search from the enemy's position to the player's
    // position. We record parent pointers so that when we reach the
    // player we can walk the parent chain back to find the first step.
    const queue = [{ row: startRow, col: startCol }];
    const visited = new Set([startKey]);
    const parents = new Map();
    let foundKey = null;

    // Standard BFS with early exit when we encounter the target cell.
    outerLoop: while (queue.length > 0) {
      const current = queue.shift();
      for (const dir of movementVectors) {
        const nextRow = current.row + dir.row;
        const nextCol = current.col + dir.col;
        const key = `${nextRow},${nextCol}`;
        if (visited.has(key)) continue;
        if (isEnemyDestinationBlocked(nextRow, nextCol)) continue;
        visited.add(key);
        // Parent pointer stored as "r,c" string; we inline the same
        // encoding here instead of calling an extra helper.
        parents.set(key, `${current.row},${current.col}`);
        if (key === targetKey) {
          foundKey = key;
          break outerLoop;
        }
        queue.push({ row: nextRow, col: nextCol });
      }
    }

    // If BFS failed to reach the player, return null so callers can fall
    // back to simpler movement heuristics.
    if (!foundKey) return null;

    // Walk parent pointers from the player's cell back to the start so
    // we can determine which adjacent cell is the first step toward the
    // player.
    let stepKey = foundKey;
    let parentKey = parents.get(stepKey);
    while (parentKey && parentKey !== startKey) {
      stepKey = parentKey;
      parentKey = parents.get(stepKey);
    }

    const [row, col] = stepKey.split(",").map(Number);
    return { row, col };
  }

  function moveEnemyRandom() {
    const moves = getValidEnemyMoves();
    if (moves.length === 0) return false;
    const choice = moves[Math.floor(Math.random() * moves.length)];
    moveEnemyTo(choice.row, choice.col);
    return true;
  }

  function moveEnemyChasing() {
    const moves = getValidEnemyMoves();
    if (moves.length === 0) return false;
    moves.sort(
      (a, b) =>
        manhattanDistance(
          a.row,
          a.col,
          getPlayerPos().row,
          getPlayerPos().col
        ) -
        manhattanDistance(b.row, b.col, getPlayerPos().row, getPlayerPos().col)
    );
    const bestDistance = manhattanDistance(
      moves[0].row,
      moves[0].col,
      getPlayerPos().row,
      getPlayerPos().col
    );
    const bestMoves = moves.filter(
      (move) =>
        manhattanDistance(
          move.row,
          move.col,
          getPlayerPos().row,
          getPlayerPos().col
        ) === bestDistance
    );
    const choice = bestMoves[Math.floor(Math.random() * bestMoves.length)];
    moveEnemyTo(choice.row, choice.col);
    return true;
  }

  function moveEnemyPathfinding() {
    const nextStep = findNextStepTowardPlayer(enemyRow, enemyCol);
    if (nextStep) {
      moveEnemyTo(nextStep.row, nextStep.col);
      return true;
    }
    return moveEnemyChasing() || moveEnemyRandom();
  }

  const strategies = {
    easy: moveEnemyRandom,
    normal: moveEnemyChasing,
    hard: moveEnemyPathfinding,
  };

  function moveEnemy() {
    if (enemyRow === null || enemyCol === null) return;
    const strategy = strategies[getActiveDifficulty()] ?? moveEnemyRandom;
    strategy();
    const playerPos = getPlayerPos();
    if (playerPos.row === enemyRow && playerPos.col === enemyCol) {
      // If after moving we share the same tile as the player, invoke the
      // onPlayerHit callback provided by the main gameController so it can
      // decrement lives and handle respawn logic.
      if (typeof onPlayerHit === "function") onPlayerHit();
    }
  }

  function handleEnemyStep(timestamp) {
    if (enemyRow === null || enemyCol === null) return;
    if (!lastEnemyMoveTime) lastEnemyMoveTime = timestamp;
    if (timestamp - lastEnemyMoveTime >= enemyMoveIntervalMs) {
      moveEnemy();
      lastEnemyMoveTime = timestamp;
    }
  }

  function resetPosition() {
    enemyRow = enemyStart?.row ?? null;
    enemyCol = enemyStart?.col ?? null;
    lastEnemyMoveTime = 0;
    if (enemyElement && enemyRow !== null && enemyCol !== null) {
      positionElement(enemyElement, enemyRow, enemyCol);
      enemyElement.style.display = "";
    } else if (enemyElement) {
      enemyElement.style.display = "none";
    }
  }

  function getPosition() {
    return { row: enemyRow, col: enemyCol };
  }

  // expose methods
  return {
    handleEnemyStep,
    moveEnemy,
    resetPosition,
    getPosition,
  };
}
