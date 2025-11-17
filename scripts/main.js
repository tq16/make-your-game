import {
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
import { mapSets, parseMapLayout } from "./maps.js";
import { posKey, pickRandom } from "./utils.js";
import {
  playClickSound,
  ensureBackgroundAudio,
  primeAudio,
} from "./audio.js";
import { setupHud } from "./hud.js";

const game = document.getElementById("game");
const gameScreen = document.getElementById("gameScreen");
const backButton = document.getElementById("backButton");
const urlParams = new URLSearchParams(window.location.search);
const requestedDifficulty =
  urlParams.get("difficulty")?.toLowerCase() ?? defaultDifficulty;
const activeDifficulty = mapSets[requestedDifficulty]
  ? requestedDifficulty
  : defaultDifficulty;
const activeMapLayout = pickRandom(mapSets[activeDifficulty]);
const parsedMap = parseMapLayout(activeMapLayout);
const mapLayout = parsedMap.baseLayout;
const rows = mapLayout.length;
const cols = mapLayout[0].length;
const difficultyLabel =
  activeDifficulty.charAt(0).toUpperCase() + activeDifficulty.slice(1);
const levelTimeLimitSeconds =
  difficultyTimeLimits[activeDifficulty] ?? difficultyTimeLimits.easy;
let remainingTimeMs = levelTimeLimitSeconds * 1000;
let timerExpired = false;

if (game) {
  game.style.width = `${cols * tileSize}px`;
  game.style.height = `${rows * tileSize}px`;
  game.style.gridTemplateColumns = `repeat(${cols}, ${tileSize}px)`;
  game.style.gridTemplateRows = `repeat(${rows}, ${tileSize}px)`;
}

if (gameScreen) {
  gameScreen.style.width = `${cols * tileSize}px`;
  gameScreen.style.height = `${rows * tileSize}px`;
}

let lives = initialLives;
let canTakeDamage = true;
const hud = setupHud(initialLives);

const boxes = new Map();
const targetElements = new Map();
const targetKeys = new Set(
  parsedMap.targets.map(({ row, col }) => posKey(row, col)),
);

let enemyRow = parsedMap.enemyStart?.row ?? null;
let enemyCol = parsedMap.enemyStart?.col ?? null;
let enemy = null;
let animationFrameId = null;
let lastEnemyMoveTime = 0;
let lastFrameTime = 0;
let gameLoopActive = false;
let playerPortalElement = null;
let playerPortal = parsedMap.playerPortal;

mapLayout.forEach((row, rowIndex) => {
  [...row].forEach((cell, colIndex) => {
    const tile = document.createElement("div");
    tile.classList.add("tile");
    tile.dataset.row = rowIndex;
    tile.dataset.col = colIndex;
    const isWall = cell === "#";
    tile.classList.add(isWall ? "wall" : "floor");
    game.appendChild(tile);
  });
});

parsedMap.targets.forEach(({ row, col }) => {
  const key = posKey(row, col);
  const portal = document.createElement("div");
  portal.classList.add("portal-target");
  portal.style.width = `${targetSize}px`;
  portal.style.height = `${targetSize}px`;
  positionElement(portal, row, col, targetSize);
  targetElements.set(key, portal);
  game.appendChild(portal);
});

if (!playerPortal) {
  playerPortal = parsedMap.playerStart;
}

if (playerPortal) {
  playerPortalElement = document.createElement("div");
  playerPortalElement.classList.add("player-portal");
  playerPortalElement.style.width = `${exitPortalSize}px`;
  playerPortalElement.style.height = `${exitPortalSize}px`;
  positionElement(
    playerPortalElement,
    playerPortal.row,
    playerPortal.col,
    exitPortalSize,
  );
  game.appendChild(playerPortalElement);
}

parsedMap.boxes.forEach(({ row, col }) => {
  const box = document.createElement("img");
  box.src = "./assets/images/portal1.png";
  box.classList.add("box");
  box.style.width = `${boxSize}px`;
  box.style.height = `${boxSize}px`;
  box.draggable = false;
  positionElement(box, row, col, boxSize);
  boxes.set(posKey(row, col), box);
  game.appendChild(box);
});

if (enemyRow !== null && enemyCol !== null) {
  enemy = document.createElement("img");
  enemy.src = "./assets/images/enemy.png";
  enemy.id = "enemy";
  enemy.classList.add("enemy");
  enemy.style.position = "absolute";
  enemy.style.width = `${tileSize}px`;
  enemy.style.height = `${tileSize}px`;
  enemy.style.pointerEvents = "none";
  enemy.style.zIndex = "1";
  game.appendChild(enemy);
  positionElement(enemy, enemyRow, enemyCol);
}

const player = document.createElement("img");
player.src = "./assets/images/player.png";
player.id = "player";
player.style.position = "absolute";
player.style.width = `${tileSize}px`;
player.style.height = `${tileSize}px`;
player.style.pointerEvents = "none";
player.style.zIndex = "2";
player.draggable = false;
game.appendChild(player);

let playerRow = parsedMap.playerStart.row;
let playerCol = parsedMap.playerStart.col;

function positionElement(element, row, col, size = tileSize) {
  const offset = (tileSize - size) / 2;
  const x = col * tileSize + offset;
  const y = row * tileSize + offset;
  element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
}

function updatePlayerPosition() {
  positionElement(player, playerRow, playerCol);
}

updatePlayerPosition();
renderLives();
updateTargetVisuals();
updatePlayerPortalState();
updateTimerDisplay(true);

document.addEventListener("click", primeAudio, { once: true });
document.addEventListener("keydown", primeAudio, { once: true });
document.addEventListener("pointerdown", primeAudio, { once: true });
document.addEventListener("touchstart", primeAudio, { once: true });

function renderLives() {
  hud.renderLives(lives);
}

function isBlocked(row, col) {
  const outOfBounds =
    row < 0 || row >= rows || col < 0 || col >= cols;
  if (outOfBounds) return true;
  if (mapLayout[row][col] === "#") return true;
  if (boxes.has(posKey(row, col))) return true;
  if (enemyRow === row && enemyCol === col) return true;
  return false;
}

function findRespawnLocation() {
  const start = { row: parsedMap.playerStart.row, col: parsedMap.playerStart.col };
  if (!isBlocked(start.row, start.col)) {
    return start;
  }

  const queue = [start];
  const visited = new Set([posKey(start.row, start.col)]);

  while (queue.length > 0) {
    const current = queue.shift();
    for (const dir of movementVectors) {
      const nextRow = current.row + dir.row;
      const nextCol = current.col + dir.col;
      const key = posKey(nextRow, nextCol);
      if (visited.has(key)) continue;
      visited.add(key);

      if (!isBlocked(nextRow, nextCol)) {
        return { row: nextRow, col: nextCol };
      }

      const outOfBounds =
        nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols;
      if (outOfBounds) continue;
      if (mapLayout[nextRow][nextCol] === "#") continue;

      queue.push({ row: nextRow, col: nextCol });
    }
  }

  return start;
}

function resetPlayerPosition() {
  const respawn = findRespawnLocation();
  playerRow = respawn.row;
  playerCol = respawn.col;
  updatePlayerPosition();
}

function handlePlayerHit() {
  if (!canTakeDamage) return;
  canTakeDamage = false;
  lives = Math.max(0, lives - 1);
  renderLives();

  if (lives <= 0) {
    stopGameLoop();
    setTimeout(() => {
      alert("You lost all your lives! Returning to the main menu.");
      window.location.href = "index.html";
    }, 150);
    return;
  }

  resetPlayerPosition();

  setTimeout(() => {
    canTakeDamage = true;
  }, damageCooldownMs);
}

function checkPlayerEnemyCollision() {
  if (!enemy) return;
  if (playerRow === enemyRow && playerCol === enemyCol) {
    handlePlayerHit();
  }
}

function isEnemyDestinationBlocked(row, col) {
  const outOfBounds =
    row < 0 || row >= rows || col < 0 || col >= cols;
  if (outOfBounds) return true;
  if (mapLayout[row][col] === "#") return true;
  if (boxes.has(posKey(row, col))) return true;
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
  positionElement(enemy, enemyRow, enemyCol);
}

function manhattanDistance(rowA, colA, rowB, colB) {
  return Math.abs(rowA - rowB) + Math.abs(colA - colB);
}

function findNextStepTowardPlayer(startRow, startCol) {
  const startKey = posKey(startRow, startCol);
  const targetRow = playerRow;
  const targetCol = playerCol;
  const targetKey = posKey(targetRow, targetCol);
  if (startKey === targetKey) {
    return null;
  }

  const queue = [{ row: startRow, col: startCol }];
  const visited = new Set([startKey]);
  const parents = new Map();
  let foundKey = null;

  outerLoop: while (queue.length > 0) {
    const current = queue.shift();
    for (const dir of movementVectors) {
      const nextRow = current.row + dir.row;
      const nextCol = current.col + dir.col;
      const key = posKey(nextRow, nextCol);
      if (visited.has(key)) continue;
      if (isEnemyDestinationBlocked(nextRow, nextCol)) continue;
      visited.add(key);
      parents.set(key, posKey(current.row, current.col));
      if (key === targetKey) {
        foundKey = key;
        break outerLoop;
      }
      queue.push({ row: nextRow, col: nextCol });
    }
  }

  if (!foundKey) {
    return null;
  }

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
      manhattanDistance(a.row, a.col, playerRow, playerCol) -
      manhattanDistance(b.row, b.col, playerRow, playerCol),
  );
  const bestDistance = manhattanDistance(
    moves[0].row,
    moves[0].col,
    playerRow,
    playerCol,
  );
  const bestMoves = moves.filter(
    (move) =>
      manhattanDistance(move.row, move.col, playerRow, playerCol) ===
      bestDistance,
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

const enemyStrategies = {
  easy: moveEnemyRandom,
  normal: moveEnemyChasing,
  hard: moveEnemyPathfinding,
};

function moveEnemy() {
  if (!enemy) return;
  const strategy = enemyStrategies[activeDifficulty] ?? moveEnemyRandom;
  strategy();
  checkPlayerEnemyCollision();
}

function handleEnemyStep(timestamp) {
  if (!enemy) return;
  if (!lastEnemyMoveTime) {
    lastEnemyMoveTime = timestamp;
  }
  if (timestamp - lastEnemyMoveTime >= enemyMoveIntervalMs) {
    moveEnemy();
    lastEnemyMoveTime = timestamp;
  }
}

function startGameLoop() {
  if (gameLoopActive) return;
  gameLoopActive = true;
  const loop = (timestamp) => {
    if (!gameLoopActive) return;

    if (!lastFrameTime) {
      lastFrameTime = timestamp;
    }

    handleEnemyStep(timestamp);

    const delta = timestamp - lastFrameTime;
    lastFrameTime = timestamp;
    tickTimer(delta);

    if (!gameLoopActive) return;
    animationFrameId = requestAnimationFrame(loop);
  };
  animationFrameId = requestAnimationFrame(loop);
}

function stopGameLoop() {
  if (!gameLoopActive) return;
  gameLoopActive = false;
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  lastEnemyMoveTime = 0;
  lastFrameTime = 0;
}

const directions = {
  ArrowUp: { row: -1, col: 0 },
  ArrowDown: { row: 1, col: 0 },
  ArrowLeft: { row: 0, col: -1 },
  ArrowRight: { row: 0, col: 1 },
  w: { row: -1, col: 0 },
  s: { row: 1, col: 0 },
  a: { row: 0, col: -1 },
  d: { row: 0, col: 1 },
  W: { row: -1, col: 0 },
  S: { row: 1, col: 0 },
  A: { row: 0, col: -1 },
  D: { row: 0, col: 1 },
};

document.addEventListener("keydown", (event) => {
  if (!gameLoopActive) return;
  const direction = directions[event.key];
  if (!direction) return;

  const nextRow = playerRow + direction.row;
  const nextCol = playerCol + direction.col;

  const isOutOfBounds =
    nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols;
  if (isOutOfBounds) return;
  if (mapLayout[nextRow][nextCol] === "#") return;

  const boxKey = posKey(nextRow, nextCol);
  const box = boxes.get(boxKey);

  if (box) {
    const boxTargetRow = nextRow + direction.row;
    const boxTargetCol = nextCol + direction.col;

    const boxOutOfBounds =
      boxTargetRow < 0 ||
      boxTargetRow >= rows ||
      boxTargetCol < 0 ||
      boxTargetCol >= cols;
    if (boxOutOfBounds) return;
    if (mapLayout[boxTargetRow][boxTargetCol] === "#") return;
    if (enemyRow === boxTargetRow && enemyCol === boxTargetCol) return;

    const targetKey = posKey(boxTargetRow, boxTargetCol);
    if (boxes.has(targetKey)) return;
    if (enemyRow === nextRow && enemyCol === nextCol) return;

    boxes.delete(boxKey);
    boxes.set(targetKey, box);
    positionElement(box, boxTargetRow, boxTargetCol, boxSize);
  }

  playerRow = nextRow;
  playerCol = nextCol;
  updatePlayerPosition();
  checkPlayerEnemyCollision();
  updateTargetVisuals();
  updatePlayerPortalState();
  checkWinCondition();
});

function areBoxesDelivered() {
  if (targetKeys.size === 0) {
    return boxes.size === 0;
  }
  for (const key of targetKeys) {
    if (!boxes.has(key)) return false;
  }
  return true;
}

function updateTargetVisuals() {
  targetElements.forEach((element, key) => {
    if (boxes.has(key)) {
      element.classList.add("filled");
    } else {
      element.classList.remove("filled");
    }
  });
}

function updatePlayerPortalState() {
  if (!playerPortalElement) return;
  playerPortalElement.classList.toggle("active", areBoxesDelivered());
}

function checkWinCondition() {
  if (!playerPortal) return;
  if (!areBoxesDelivered()) return;
  const onPortal =
    playerRow === playerPortal.row && playerCol === playerPortal.col;
  if (!onPortal) return;
  stopGameLoop();
  setTimeout(() => {
    alert(`You cleared the ${difficultyLabel} portal run!`);
    window.location.href = "index.html";
  }, 150);
}

function tickTimer(deltaMs) {
  if (timerExpired) return;
  remainingTimeMs = Math.max(0, remainingTimeMs - deltaMs);

  if (remainingTimeMs <= 0) {
    remainingTimeMs = 0;
    updateTimerDisplay(true);
    handleTimeExpired();
    return;
  }

  updateTimerDisplay();
}

function updateTimerDisplay(force = false) {
  hud.renderTimer(remainingTimeMs, force);
}

function handleTimeExpired() {
  if (timerExpired) return;
  timerExpired = true;
  stopGameLoop();
  setTimeout(() => {
    alert("Time's up! The portals sealed shut.");
    window.location.href = "index.html";
  }, 150);
}

startGameLoop();
checkPlayerEnemyCollision();
ensureBackgroundAudio();

backButton?.addEventListener("click", (event) => {
  event.preventDefault();
  playClickSound();
  stopGameLoop();
  setTimeout(() => {
    window.location.href = "index.html";
  }, 120);
});
