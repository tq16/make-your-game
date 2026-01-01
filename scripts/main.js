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
  mapSets,
  parseMapLayout,
  pickRandom,
  playClickSound,
  ensureBackgroundAudio,
  primeAudio,
  setupInput,
  initRenderer,
  setupHud,
  createEnemyController,
  createGameLoop,
  createTimer,
  createGameController,
} from "./game.bundle.js";
import { createOverlay } from "./overlay.js";

const game = document.getElementById("game");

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
console.log(activeDifficulty);

const difficultyLabel =
  activeDifficulty.charAt(0).toUpperCase() + activeDifficulty.slice(1);
console.log(difficultyLabel);

const levelTimeLimitSeconds =
  difficultyTimeLimits[activeDifficulty] ?? difficultyTimeLimits.easy;

function applySizingCssVars() {
  const root = document.documentElement;  
  root.style.setProperty("--tile-size", `${tileSize}px`);
  root.style.setProperty("--box-size", `${boxSize}px`);
  root.style.setProperty("--target-size", `${targetSize}px`);
  root.style.setProperty("--exit-portal-size", `${exitPortalSize}px`);
  root.style.setProperty("--game-cols", cols);
  root.style.setProperty("--game-rows", rows);
}
applySizingCssVars();

game.classList.add(`difficulty-${activeDifficulty}`);

const hud = setupHud(initialLives);
hud.renderScore(0);
let boxes = new Map();
let targetElements = new Map();
let targetKeys = new Set();

let enemy = null;
let enemyController = null;
let gameLoopActive = false;
let playerPortalElement = null;

const renderer = initRenderer(game, parsedMap);
boxes = renderer.boxes;
targetElements = renderer.targetElements;
targetKeys = renderer.targetKeys;
const player = renderer.player;
enemy = renderer.enemy;
playerPortalElement = renderer.playerPortalElement;
const positionElement = renderer.positionElement;

let playerRow = parsedMap.playerStart.row;
let playerCol = parsedMap.playerStart.col;

const overlay = createOverlay();

const timer = createTimer(levelTimeLimitSeconds, hud);
const loop = createGameLoop({
  onTick: (timestamp, delta) => {
    if (
      overlay &&
      typeof overlay.isVisible === "function" &&
      overlay.isVisible()
    )
      return;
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
  loop,
  timer,
  initialLives,
  damageCooldownMs,
  activeDifficulty,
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
    overlay.show({
      t: "You Win!",
      m: `You cleared the ${difficultyLabel} portal run!`,
      mMode: "end",
    });
  },
  onLose: () => {
    gameLoopActive = false;
    overlay.show({
      t: "You Lost",
      m: "You lost all your lives.",
      mMode: "end",
    });
  },
});

// Now that gameController and loop exist, wire overlay button handlers to real actions.
overlay.setHandlers({
  onRestart: () => {
    playClickSound();
    overlay.hide();
    setTimeout(() => {
      gameController.restartGameSameMap();
      gameLoopActive = true;
    }, 120);
  },
  onHome: () => {
    playClickSound();
    overlay.hide();
    loop.stop();
    gameLoopActive = false;
    setTimeout(() => (window.location.href = "index.html"), 120);
  },
  onResume: () => {
    playClickSound();
    overlay.hide();
    loop.start();
    gameLoopActive = true;
  },
});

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

function updatePlayerPosition() {
  positionElement(player, playerRow, playerCol);
}

updatePlayerPosition();
gameController.renderLives();
updateTargetVisuals();
updatePlayerPortalState();
timer.render(true);

function startAudioOnce() {
  primeAudio();
  ensureBackgroundAudio();
}

document.addEventListener("keydown", startAudioOnce, { once: true });
document.addEventListener("pointerdown", startAudioOnce, { once: true });

// Player hit, respawn and lives are handled by gameController

// Movement handler used by the centralized input module.
function handleMove(direction) {
  // Movement is gated by `gameLoopActive` so we can disable input when
  // the game is paused or an overlay is visible. This avoids race
  // conditions where movement would happen during restart transitions.
  if (!gameLoopActive) return;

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
    const enemyPos = enemyController?.getPosition?.() ?? {
      row: null,
      col: null,
    };
    if (enemyPos.row === boxTargetRow && enemyPos.col === boxTargetCol) return;

    const targetKey = `${boxTargetRow},${boxTargetCol}`;
    if (boxes.has(targetKey)) return;
    if (enemyPos.row === nextRow && enemyPos.col === nextCol) return;

    boxes.delete(boxKey);
    boxes.set(targetKey, box);
    positionElement(box, boxTargetRow, boxTargetCol, boxSize);
  }

  playerRow = nextRow;
  playerCol = nextCol;
  updatePlayerPosition();
  try {
    const enemyPosNow = enemyController?.getPosition?.() ?? {
      row: null,
      col: null,
    };
    if (enemyPosNow.row === playerRow && enemyPosNow.col === playerCol) {
      // delegate to gameController handler (will decrement lives, respawn or end)
      if (
        gameController &&
        typeof gameController.handlePlayerHit === "function"
      ) {
        gameController.handlePlayerHit();
      }
    }
  } catch (e) {
    console.warn("collision check failed:", e);
  }
  updateTargetVisuals();
  updatePlayerPortalState();
  gameController.checkWinCondition();
  gameController.handleBoxDelivery();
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
  playerPortalElement.classList.toggle(
    "active",
    gameController.areBoxesDelivered()
  );
}

timer.setOnExpire(() => {
  loop.stop();
  gameLoopActive = false;
  setTimeout(() => {
    overlay.show({
      t: "Time's up!",
      m: "The portals sealed shut.",
      mMode: "end",
    });
  }, 150);
});

loop.start();
gameLoopActive = true;

// Restart the game when the player presses 'R' or 'r'.
// Attach centralized input handlers (movement + restart)
setupInput({
  onMove: handleMove,
  onRestart: () => {
    // Ignore restart keys while overlay is visible
    if (overlay && overlay.isVisible && overlay.isVisible()) return;
    playClickSound();
    setTimeout(() => {
      gameController.restartGameSameMap();
    }, 120);
  },
  onTogglePause: () => {
    if (overlay.isVisible()) {
      if (overlay.getMode() === "pause") {
        overlay.hide();
        loop.start();
        gameLoopActive = true;
      }
      // if overlay is 'end' mode, do nothing on Escape
    } else {
      // only allow pausing while the loop is active
      if (!gameLoopActive) return;
      loop.stop();
      gameLoopActive = false;
      overlay.show({ t: "Paused", m: "Game paused.", mMode: "pause" });
    }
  },
});
