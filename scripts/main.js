const game = document.getElementById("game");
const gameScreen = document.getElementById("gameScreen");
const backButton = document.getElementById("backButton");

const tileSize = 80;
const boxSize = 72;
const targetSize = 56;
const exitPortalSize = 68;

const mapSets = {
  easy: [
    [
      "#########",
      "#..T..X.#",
      "#...##..#",
      "#.B..E..#",
      "#..B.#..#",
      "#..P...T#",
      "#.......#",
      "#########",
    ],
    [
      "#########",
      "#P..#..X#",
      "#..B#...#",
      "#..T..E.#",
      "#...#...#",
      "#T..#.B.#",
      "#.......#",
      "#########",
    ],
  ],
  normal: [
    [
      "###########",
      "#P..B...T.#",
      "#....#....#",
      "#..B...T..#",
      "#....#....#",
      "#..E...X..#",
      "#..B...T..#",
      "###########",
    ],
    [
      "###########",
      "#P..B..T..#",
      "#..#...#..#",
      "#..B..T...#",
      "#..#...#..#",
      "#..B..T.X.#",
      "#..E......#",
      "###########",
    ],
  ],
  hard: [
    [
      "#############",
      "#P......#..T#",
      "#..#.B.#.#..#",
      "#..B...T....#",
      "#..#.#.#.#..#",
      "#..T...B..X.#",
      "#..#...#.#..#",
      "#..E..T..B..#",
      "#############",
    ],
    [
      "#############",
      "#P..B#...T..#",
      "#..#.#.#.#..#",
      "#..B...T....#",
      "#..###.#.##.#",
      "#..T...B..X.#",
      "#..#.#.#.#..#",
      "#..E..T..B..#",
      "#############",
    ],
  ],
};

const difficultyTimeLimits = {
  easy: 90,
  normal: 75,
  hard: 45,
};

const defaultDifficulty = "easy";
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
  activeDifficulty.charAt(10).toUpperCase() + activeDifficulty.slice(1);
const levelTimeLimitSeconds =
  difficultyTimeLimits[activeDifficulty] ?? difficultyTimeLimits.easy;
let remainingTimeMs = levelTimeLimitSeconds * 1000;
let timerExpired = false;
let lastDisplayedTimer = "";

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

const gameAudio = {
  background: new Audio("./assets/sounds/bgSound.wav"),
  clickSrc: "./assets/sounds/choose.wav",
  clickVolume: 0.9,
};
gameAudio.background.loop = true;
gameAudio.background.volume = 0.6;
const uiClickAudio = new Audio(gameAudio.clickSrc);
uiClickAudio.preload = "auto";
uiClickAudio.volume = gameAudio.clickVolume;

const livesHud =
  document.getElementById("livesHud") ??
  (() => {
    const fallbackHud = document.createElement("div");
    fallbackHud.id = "livesHud";
    document.body.appendChild(fallbackHud);
    return fallbackHud;
  })();

const timerHud =
  document.getElementById("timerHud") ??
  (() => {
    const fallbackTimer = document.createElement("div");
    fallbackTimer.id = "timerHud";
    document.body.appendChild(fallbackTimer);
    return fallbackTimer;
  })();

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

function playClickSound() {
  const click = uiClickAudio.cloneNode();
  click.volume = gameAudio.clickVolume;
  click.play().catch(() => {});
}

function ensureBackgroundAudio() {
  if (gameAudio.background.paused) {
    gameAudio.background.currentTime = 0;
    gameAudio.background.play().catch(() => {});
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
document.addEventListener("pointerdown", primeAudio, { once: true });
document.addEventListener("touchstart", primeAudio, { once: true });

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
    if (boxes.has(posKey(nextRow, nextCol))) continue;

    enemyRow = nextRow;
    enemyCol = nextCol;
    positionElement(enemy, enemyRow, enemyCol);
    break;
  }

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
  if (!timerHud) return;
  const formatted = formatTime(remainingTimeMs);
  const msValue = Math.max(0, Math.floor(remainingTimeMs));
  const signature = `${formatted}-${msValue}`;
  if (!force && signature === lastDisplayedTimer) return;
  lastDisplayedTimer = signature;
  timerHud.innerHTML = `
    <span class="timer-label">Time</span>
    <span class="timer-primary">${formatted}</span>
  `;
}

function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0",
  )}`;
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

function posKey(row, col) {
  return `${row},${col}`;
}

function pickRandom(list) {
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error("No maps available for the selected difficulty.");
  }
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}

function parseMapLayout(layoutRows) {
  const data = {
    baseLayout: [],
    boxes: [],
    targets: [],
    playerStart: null,
    playerPortal: null,
    enemyStart: null,
  };

  layoutRows.forEach((row, rowIndex) => {
    const normalized = row
      .split("")
      .map((char, colIndex) => {
        switch (char) {
          case "#":
            return "#";
          case "B":
            data.boxes.push({ row: rowIndex, col: colIndex });
            return ".";
          case "T":
            data.targets.push({ row: rowIndex, col: colIndex });
            return ".";
          case "P":
            data.playerStart = { row: rowIndex, col: colIndex };
            return ".";
          case "X":
            data.playerPortal = { row: rowIndex, col: colIndex };
            return ".";
          case "E":
            if (!data.enemyStart) {
              data.enemyStart = { row: rowIndex, col: colIndex };
            }
            return ".";
          default:
            return ".";
        }
      })
      .join("");
    data.baseLayout.push(normalized);
  });

  if (!data.playerStart) {
    data.playerStart = data.playerPortal ?? findFirstWalkable(data.baseLayout);
  }
  if (!data.playerPortal) {
    data.playerPortal = data.playerStart;
  }

  return data;
}

function findFirstWalkable(layout) {
  for (let row = 0; row < layout.length; row += 1) {
    for (let col = 0; col < layout[row].length; col += 1) {
      if (layout[row][col] !== "#") {
        return { row, col };
      }
    }
  }
  return { row: 1, col: 1 };
}
