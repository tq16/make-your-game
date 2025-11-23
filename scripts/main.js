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
import { playClickSound, ensureBackgroundAudio, primeAudio } from "./audio.js";
import { setupInput } from "./input.js";
import { initRenderer } from "./renderer.js";
import { setupHud } from "./hud.js";
import { createEnemyController } from "./enemy.js";
import { createGameLoop } from "./loop.js";
import { createTimer } from "./timer.js";
import { createGameController } from "./gameController.js";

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

// renderer will create and expose these collections/elements
let boxes = new Map();
let targetElements = new Map();
let targetKeys = new Set();

let enemy = null;
let enemyController = null;
let animationFrameId = null;
let gameLoopActive = false;
let playerPortalElement = null;
let playerPortal = parsedMap.playerPortal;

// Initialize rendering (tiles, boxes, targets, player, enemy)
const renderer = initRenderer(game, parsedMap);
boxes = renderer.boxes;
targetElements = renderer.targetElements;
targetKeys = renderer.targetKeys;
const player = renderer.player;
enemy = renderer.enemy;
playerPortalElement = renderer.playerPortalElement;

let playerRow = parsedMap.playerStart.row;
let playerCol = parsedMap.playerStart.col;

// Create timer and game controller (handles lives/win/restart)
const timer = createTimer(levelTimeLimitSeconds, hud);
// Create the main loop first so it can be passed into the game controller.
// The loop callback references `enemyController` which we declare above
// and will assign after we create the game controller (circular wiring).
const loop = createGameLoop({
  onTick: (timestamp, delta) => {
    if (enemyController) enemyController.handleEnemyStep(timestamp);
    timer.tick(delta);
  },
});

const gameController = createGameController({
  parsedMap,
  mapLayout,
  movementVectors,
  boxes,
  targetKeys,
  renderer,
  hud,
  loop, // pass the real loop instance so controller can stop/start it
  timer,
  initialLives,
  damageCooldownMs,
  getPlayerPos: () => ({ row: playerRow, col: playerCol }),
  setPlayerPos: (r, c) => {
    playerRow = r;
    playerCol = c;
    updatePlayerPosition();
  },
  updateTargetVisuals,
  updatePlayerPortalState,
  onWin: () => {
    gameLoopActive = false;
  },
});

// Create enemy controller (encapsulates enemy state & movement)
enemyController = createEnemyController({
  enemyElement: renderer.enemy,
  enemyStart: parsedMap.enemyStart,
  mapLayout,
  movementVectors,
  positionElement,
  boxesHasKey: (key) => boxes.has(key),
  getPlayerPos: () => ({ row: playerRow, col: playerCol }),
  onPlayerHit: gameController.handlePlayerHit,
  enemyMoveIntervalMs,
  getActiveDifficulty: () => activeDifficulty,
});
gameController.setEnemyController(enemyController);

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
timer.render(true);

document.addEventListener("click", primeAudio, { once: true });
document.addEventListener("keydown", primeAudio, { once: true });
document.addEventListener("pointerdown", primeAudio, { once: true });
document.addEventListener("touchstart", primeAudio, { once: true });

function renderLives() {
  hud.renderLives(lives);
}

function isBlocked(row, col) {
  const outOfBounds = row < 0 || row >= rows || col < 0 || col >= cols;
  if (outOfBounds) return true;
  if (mapLayout[row][col] === "#") return true;
  if (boxes.has(posKey(row, col))) return true;
  const enemyPos = enemyController?.getPosition?.() ?? { row: null, col: null };
  if (enemyPos.row === row && enemyPos.col === col) return true;
  return false;
}

// Player hit, respawn and lives are handled by gameController

// Movement handler used by the centralized input module.
function handleMove(direction) {
  if (!gameLoopActive) return;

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
    const enemyPos = enemyController?.getPosition?.() ?? {
      row: null,
      col: null,
    };
    if (enemyPos.row === boxTargetRow && enemyPos.col === boxTargetCol) return;

    const targetKey = posKey(boxTargetRow, boxTargetCol);
    if (boxes.has(targetKey)) return;
    const enemyPos2 = enemyController?.getPosition?.() ?? {
      row: null,
      col: null,
    };
    if (enemyPos2.row === nextRow && enemyPos2.col === nextCol) return;

    boxes.delete(boxKey);
    boxes.set(targetKey, box);
    positionElement(box, boxTargetRow, boxTargetCol, boxSize);
  }

  playerRow = nextRow;
  playerCol = nextCol;
  updatePlayerPosition();
  // player-enemy collisions are handled inside the enemy controller
  updateTargetVisuals();
  updatePlayerPortalState();
  gameController.checkWinCondition();
}

// Box delivery checks handled by gameController when needed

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
  playerPortalElement.classList.toggle(
    "active",
    gameController.areBoxesDelivered()
  );
}

// Win checking handled by gameController

// Timer is handled by timer.js

// Restart the current map in-place without selecting a new random map.
// Restart handled by gameController.restartGameSameMap

// wire timer expiry to stop loop and navigate back
timer.setOnExpire(() => {
  loop.stop();
  gameLoopActive = false;
  setTimeout(() => {
    alert("Time's up! The portals sealed shut.");
    window.location.href = "index.html";
  }, 150);
});

loop.start();
gameLoopActive = true;
ensureBackgroundAudio();

backButton?.addEventListener("click", (event) => {
  event.preventDefault();
  playClickSound();
  loop.stop();
  gameLoopActive = false;
  setTimeout(() => {
    window.location.href = "index.html";
  }, 120);
});

// Restart the game when the player presses 'R' or 'r'.
// Attach centralized input handlers (movement + restart)
setupInput({
  onMove: handleMove,
  onRestart: () => {
    playClickSound();
    setTimeout(() => {
      gameController.restartGameSameMap();
    }, 120);
  },
});
