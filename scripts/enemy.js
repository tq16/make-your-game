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

    const queue = [{ row: startRow, col: startCol }];
    const visited = new Set([startKey]);
    const parents = new Map();
    let foundKey = null;

    outerLoop: while (queue.length > 0) {
      const current = queue.shift();
      for (const dir of movementVectors) {
        const nextRow = current.row + dir.row;
        const nextCol = current.col + dir.col;
        const key = `${nextRow},${nextCol}`;
        if (visited.has(key)) continue;
        if (isEnemyDestinationBlocked(nextRow, nextCol)) continue;
        visited.add(key);
        parents.set(key, `${current.row},${current.col}`);
        if (key === targetKey) {
          foundKey = key;
          break outerLoop;
        }
        queue.push({ row: nextRow, col: nextCol });
      }
    }

    if (!foundKey) return null;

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
