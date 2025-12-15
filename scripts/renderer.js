import { tileSize, boxSize, targetSize, exitPortalSize } from "./constants.js";

// STRICT 3-LAYER RENDERER
// Layer 1: Tiles (background) - z-index: 0
// Layer 2: All gameplay elements - z-index: 1 (order controlled by DOM insertion order)
// Layer 3: HUD - z-index: 10 (handled in HTML, not here)
export function initRenderer(gameElement, parsedMap) {
  const mapLayout = parsedMap.baseLayout;
  const rows = mapLayout.length;
  const cols = mapLayout[0].length;

  // Clear any existing content to prevent layer buildup
  gameElement.innerHTML = '';

  // === LAYER 1: TILES (Background Grid) ===
  const tilesLayer = document.createElement("div");
  tilesLayer.classList.add("layer", "tiles-layer", "absolute-fill");

  // === LAYER 2: GAMEPLAY (All Game Elements) ===
  const gameplayLayer = document.createElement("div");
  gameplayLayer.classList.add("layer", "gameplay-layer", "absolute-fill");

  // Ensure gameElement is positioned for absolute children
  if (!gameElement.classList.contains("relative-parent")) {
    gameElement.classList.add("relative-parent");
  }

  // Append only 2 layers (Layer 3 is HUD in HTML)
  gameElement.appendChild(tilesLayer);
  gameElement.appendChild(gameplayLayer);

  // === POPULATE LAYER 1: Tiles ===
  mapLayout.forEach((row, rowIndex) => {
    [...row].forEach((cell, colIndex) => {
      const tile = document.createElement("div");
      tile.classList.add("tile");
      tile.dataset.row = rowIndex;
      tile.dataset.col = colIndex;
      const isWall = cell === "#";
      tile.classList.add(isWall ? "wall" : "floor");
      tilesLayer.appendChild(tile);
    });
  });

  // === POPULATE LAYER 2: All gameplay elements in order ===
  
  // 1. Targets (Portal Receivers)
  const targetElements = new Map();
  parsedMap.targets.forEach(({ row, col }) => {
    const key = `${row},${col}`;
    const portal = document.createElement("div");
    portal.classList.add("portal-target", "target-size");
    positionElement(portal, row, col, targetSize);
    targetElements.set(key, portal);
    gameplayLayer.appendChild(portal);
  });

  // 2. Player Exit Portal
  let playerPortalElement = null;
  let playerPortal = parsedMap.playerPortal;
  if (!playerPortal) playerPortal = parsedMap.playerStart;
  if (playerPortal) {
    playerPortalElement = document.createElement("div");
    playerPortalElement.classList.add("player-portal", "exit-portal-size");
    positionElement(
      playerPortalElement,
      playerPortal.row,
      playerPortal.col,
      exitPortalSize
    );
    gameplayLayer.appendChild(playerPortalElement);
  }

  // 3. Boxes
  const boxes = new Map();
  parsedMap.boxes.forEach(({ row, col }) => {
    const box = document.createElement("img");
    box.src = "./assets/images/portal1.png";
    box.classList.add("box", "box-size");
    box.draggable = false;
    positionElement(box, row, col, boxSize);
    boxes.set(`${row},${col}`, box);
    gameplayLayer.appendChild(box);
  });

  // 4. Enemy
  let enemy = null;
  if (parsedMap.enemyStart?.row != null && parsedMap.enemyStart?.col != null) {
    enemy = document.createElement("img");
    enemy.src = "./assets/images/enemy.png";
    enemy.id = "enemy";
    enemy.classList.add("enemy", "absolute-entity");
    gameplayLayer.appendChild(enemy);
    positionElement(enemy, parsedMap.enemyStart.row, parsedMap.enemyStart.col);
  }

  // 5. Player
  const player = document.createElement("img");
  player.src = "./assets/images/player.png";
  player.id = "player";
  player.classList.add("absolute-entity");
  player.draggable = false;
  gameplayLayer.appendChild(player);
  positionElement(player, parsedMap.playerStart.row, parsedMap.playerStart.col);

  // Position elements using CSS transforms
  function positionElement(element, row, col, size = tileSize) {
    const offset = (tileSize - size) / 2;
    const x = col * tileSize + offset;
    const y = row * tileSize + offset;
    // Simple positioning - no fancy stuff
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
  }

  function removeAllBoxes() {
    boxes.forEach((b) => {
      if (b && b.parentElement) b.parentElement.removeChild(b);
    });
    boxes.clear();
  }

  function recreateBoxesFromParsed() {
    parsedMap.boxes.forEach(({ row, col }) => {
      const box = document.createElement("img");
      box.src = "./assets/images/portal1.png";
      box.classList.add("box", "box-size");
      box.draggable = false;
      positionElement(box, row, col, boxSize);
      boxes.set(`${row},${col}`, box);
      gameplayLayer.appendChild(box);
    });
  }

  return {
    boxes,
    targetElements,
    targetKeys: new Set(
      parsedMap.targets.map(({ row, col }) => `${row},${col}`)
    ),
    player,
    enemy,
    playerPortalElement,
    positionElement,
    removeAllBoxes,
    recreateBoxesFromParsed,
  };
}