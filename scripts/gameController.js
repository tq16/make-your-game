/*
 * gameController.js
 * Purpose: Coordinate high-level game state: lives, respawning, win/lose
 * detection and level restart. The controller receives references to the
 * renderer, loop, timer and other helpers so it can reset them when needed.
 * Exports: createGameController({ ... }) -> { handlePlayerHit, checkWinCondition, restartGameSameMap, ... }
 */

// Positional keys are encoded inline as `${row},${col}` strings now.

export function createGameController({
  parsedMap,
  mapLayout,
  movementVectors,
  boxes,
  targetKeys,
  renderer,
  hud,
  loop,
  timer,
  initialLives,
  damageCooldownMs,
  getPlayerPos,
  setPlayerPos,
  updateTargetVisuals,
  updatePlayerPortalState,
  onWin,
  onLose,
}) {
  let lives = initialLives;
  let canTakeDamage = true;

  function renderLives() {
    // Delegate to HUD to render the current number of lives. HUD is
    // responsible for DOM details (heart icons); the controller only
    // updates the numeric state.
    if (hud && typeof hud.renderLives === "function") hud.renderLives(lives);
  }

  function isBlocked(row, col) {
    const outOfBounds =
      row < 0 ||
      row >= mapLayout.length ||
      col < 0 ||
      col >= mapLayout[0].length;
    if (outOfBounds) return true;
    if (mapLayout[row][col] === "#") return true;
    if (boxes.has(`${row},${col}`)) return true;
    const enemyPos = enemyController?.getPosition?.() ?? {
      row: null,
      col: null,
    };
    if (enemyPos.row === row && enemyPos.col === col) return true;
    return false;
  }

  function findRespawnLocation() {
    const start = {
      row: parsedMap.playerStart.row,
      col: parsedMap.playerStart.col,
    };
    // If the canonical player start is not blocked (no wall/box/enemy),
    // return it. Otherwise do a BFS outward to find the nearest walkable
    // tile that can serve as a respawn point.
    if (!isBlocked(start.row, start.col)) return start;
    const queue = [start];
    const visited = new Set([`${start.row},${start.col}`]);
    while (queue.length > 0) {
      const current = queue.shift();
      for (const dir of movementVectors) {
        const nextRow = current.row + dir.row;
        const nextCol = current.col + dir.col;
        const key = `${nextRow},${nextCol}`;
        if (visited.has(key)) continue;
        visited.add(key);
        // If this neighbouring tile is free, use it as respawn.
        if (!isBlocked(nextRow, nextCol)) return { row: nextRow, col: nextCol };
        const outOfBounds =
          nextRow < 0 ||
          nextRow >= mapLayout.length ||
          nextCol < 0 ||
          nextCol >= mapLayout[0].length;
        if (outOfBounds) continue;
        if (mapLayout[nextRow][nextCol] === "#") continue;
        queue.push({ row: nextRow, col: nextCol });
      }
    }
    return start;
  }

  function resetPlayerPosition() {
    const respawn = findRespawnLocation();
    setPlayerPos(respawn.row, respawn.col);
  }

  function handlePlayerHit() {
    if (!canTakeDamage) return;
    canTakeDamage = false;
    lives = Math.max(0, lives - 1);
    renderLives();

    if (lives <= 0) {
      // On zero lives: stop the loop and notify the host (usually main)
      // to present a game-over UI. The controller does not navigate away
      // itself to keep control of UI presentation in the hosting code.
      loop.stop();
      if (typeof onLose === "function") onLose();
      return;
    }

    resetPlayerPosition();

    setTimeout(() => {
      canTakeDamage = true;
    }, damageCooldownMs);
  }

  function areBoxesDelivered() {
    if (targetKeys.size === 0) return boxes.size === 0;
    for (const key of targetKeys) if (!boxes.has(key)) return false;
    return true;
  }

  function checkWinCondition() {
    // Win requires: a defined portal, all boxes delivered to targets, and
    // the player physically standing on the exit portal tile. When all
    // conditions are satisfied we stop the loop and notify the host so it
    // can show the victory UI.
    if (!parsedMap.playerPortal) return;
    if (!areBoxesDelivered()) return;
    const playerPos = getPlayerPos();
    const onPortal =
      playerPos.row === parsedMap.playerPortal.row &&
      playerPos.col === parsedMap.playerPortal.col;
    if (!onPortal) return;
    loop.stop();
    if (typeof onWin === "function") onWin();
  }

  let enemyController = null;
  function setEnemyController(ec) {
    enemyController = ec;
  }

  function restartGameSameMap() {
    loop.stop();
    // Reset basic state
    lives = initialLives;
    canTakeDamage = true;
    renderLives();

    // Reset timer
    if (timer && typeof timer.reset === "function") timer.reset();

    // Reset boxes
    renderer.removeAllBoxes();
    renderer.recreateBoxesFromParsed();
    // allow caller access to updated boxes
    if (renderer.boxes) {
      // caller (main) will re-read renderer.boxes if needed
    }

    // Reset player position
    setPlayerPos(parsedMap.playerStart.row, parsedMap.playerStart.col);

    // Reset enemy
    if (
      enemyController &&
      typeof enemyController.resetPosition === "function"
    ) {
      enemyController.resetPosition();
    }

    // Update visuals
    if (typeof updateTargetVisuals === "function") updateTargetVisuals();
    if (typeof updatePlayerPortalState === "function")
      updatePlayerPortalState();

    // Start loop again
    loop.start();
  }

  return {
    handlePlayerHit,
    areBoxesDelivered,
    checkWinCondition,
    restartGameSameMap,
    setEnemyController,
    renderLives,
  };
}
