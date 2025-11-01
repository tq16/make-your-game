// === Select the game container ===
const game = document.getElementById("game");

// === Grid Setup ===
const tileSize = 80;
const boxSize = 96;
const mapLayout = [
  "##########",
  "#......E.#",
  "#.B##....#",
  "#...B....#",
  "#....##..#",
  "#........#",
  "##########",
];

const rows = mapLayout.length;
const cols = mapLayout[0].length;

const initialLives = 3;
let lives = initialLives;
let canTakeDamage = true;
const damageCooldownMs = 1000;
const enemyMoveIntervalMs = 600;

const movementVectors = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

const gameScreen = document.getElementById("gameScreen");
const backButton = document.getElementById("backButton");
const backgroundAudio = new Audio("./assets/sounds/bgSound.wav");
backgroundAudio.loop = true;
backgroundAudio.volume = 0.6;
const uiClickSrc = "./assets/sounds/choose.wav";
const uiClickVolume = 0.9;
const uiClickAudio = new Audio(uiClickSrc);
uiClickAudio.preload = "auto";
uiClickAudio.volume = uiClickVolume;

let enemyRow = null;
let enemyCol = null;
let enemy = null;
let enemyMoveTimer = null;

function playClickSound() {
  const click = uiClickAudio.cloneNode();
  click.volume = uiClickVolume;
  click.play().catch(() => {});
}

function ensureBackgroundAudio() {
  if (backgroundAudio.paused) {
    backgroundAudio.currentTime = 0;
    backgroundAudio.play().catch(() => {
      // Ignore autoplay rejections; user can retry via interaction
    });
  }
}

function primeAudio() {
  ensureBackgroundAudio();
  uiClickAudio.muted = true;
  uiClickAudio.play().then(() => {
    uiClickAudio.pause();
    uiClickAudio.currentTime = 0;
    uiClickAudio.muted = false;
  }).catch(() => {
    uiClickAudio.muted = false;
  });
}

document.addEventListener("click", primeAudio, { once: true });
document.addEventListener("keydown", primeAudio, { once: true });

game.style.width = `${cols * tileSize}px`;
game.style.height = `${rows * tileSize}px`;
game.style.gridTemplateColumns = `repeat(${cols}, ${tileSize}px)`;
game.style.gridTemplateRows = `repeat(${rows}, ${tileSize}px)`;

if (gameScreen) {
  gameScreen.style.width = `${cols * tileSize}px`;
  gameScreen.style.height = `${rows * tileSize}px`;
}

const livesHud =
  document.getElementById("livesHud") ??
  (() => {
    const fallbackHud = document.createElement("div");
    fallbackHud.id = "livesHud";
    document.body.appendChild(fallbackHud);
    return fallbackHud;
  })();

const boxes = new Map();

mapLayout.forEach((row, rowIndex) => {
  [...row].forEach((cell, colIndex) => {
    const tile = document.createElement("div");
    tile.classList.add("tile");
    tile.dataset.row = rowIndex;
    tile.dataset.col = colIndex;

    const isWall = cell === "#";
    tile.classList.add(isWall ? "wall" : "floor");

    game.appendChild(tile);

    if (cell === "B") {
      const box = document.createElement("img");
      box.src = "./assets/images/box.png";
      box.classList.add("box");
      box.style.width = `${boxSize}px`;
      box.style.height = `${boxSize}px`;
      positionElement(box, rowIndex, colIndex, boxSize);
      boxes.set(`${rowIndex},${colIndex}`, box);
      game.appendChild(box);
    } else if (cell === "E") {
      enemyRow = rowIndex;
      enemyCol = colIndex;
    }
  });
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

// === Player Setup ===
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

function positionElement(element, row, col, size = tileSize) {
  const offset = (tileSize - size) / 2;
  element.style.left = `${col * tileSize + offset}px`;
  element.style.top = `${row * tileSize + offset}px`;
}

let playerRow = 1;
let playerCol = 1;

function updatePlayerPosition() {
  positionElement(player, playerRow, playerCol);
}

updatePlayerPosition();

function renderLives() {
  livesHud.innerHTML = "";
  for (let i = 0; i < initialLives; i += 1) {
    const heart = document.createElement("img");
    heart.src = "./assets/images/heart.png";
    heart.alt = "Heart";
    heart.classList.add("heart");
    if (i >= lives) {
      heart.classList.add("lost");
    }
    livesHud.appendChild(heart);
  }
}

function isBlocked(row, col) {
  const outOfBounds =
    row < 0 || row >= rows || col < 0 || col >= cols;
  if (outOfBounds) return true;
  if (mapLayout[row][col] === "#") return true;
  if (boxes.has(`${row},${col}`)) return true;
  if (enemyRow === row && enemyCol === col) return true;
  return false;
}

function findRespawnLocation() {
  const start = { row: 1, col: 1 };
  if (!isBlocked(start.row, start.col)) {
    return start;
  }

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
    stopEnemyMovement();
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

function moveEnemy() {
  if (!enemy) return;
  const shuffled = movementVectors.slice().sort(() => Math.random() - 0.5);

  for (const dir of shuffled) {
    const nextRow = enemyRow + dir.row;
    const nextCol = enemyCol + dir.col;
    const outOfBounds =
      nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols;
    if (outOfBounds) continue;
    if (mapLayout[nextRow][nextCol] === "#") continue;
    if (boxes.has(`${nextRow},${nextCol}`)) continue;

    enemyRow = nextRow;
    enemyCol = nextCol;
    positionElement(enemy, enemyRow, enemyCol);
    break;
  }

  checkPlayerEnemyCollision();
}

function startEnemyMovement() {
  if (!enemy || enemyMoveTimer) return;
  enemyMoveTimer = setInterval(moveEnemy, enemyMoveIntervalMs);
}

function stopEnemyMovement() {
  if (!enemyMoveTimer) return;
  clearInterval(enemyMoveTimer);
  enemyMoveTimer = null;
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
  const direction = directions[event.key];
  if (!direction) return;

  const nextRow = playerRow + direction.row;
  const nextCol = playerCol + direction.col;

  const isOutOfBounds =
    nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols;
  if (isOutOfBounds) return;

  if (mapLayout[nextRow][nextCol] === "#") return;

  const boxKey = `${nextRow},${nextCol}`;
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

    const targetKey = `${boxTargetRow},${boxTargetCol}`;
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
});

renderLives();
startEnemyMovement();
checkPlayerEnemyCollision();
ensureBackgroundAudio();

backButton?.addEventListener("click", (event) => {
  event.preventDefault();
  playClickSound();
  stopEnemyMovement();
  setTimeout(() => {
    window.location.href = "index.html";
  }, 120);
});
