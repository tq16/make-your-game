import { tileSize, boxSize, targetSize, exitPortalSize } from "./constants.js";

export function initRenderer(gameElement, parsedMap) {
  const mapLayout = parsedMap.baseLayout;

  gameElement.innerHTML = "";

  const tilesLayer = document.createElement("div");
  tilesLayer.classList.add("layer", "tiles-layer", "absolute-fill");

  const gameplayLayer = document.createElement("div");
  gameplayLayer.classList.add("layer", "gameplay-layer", "absolute-fill");

  // Ensure gameElement is positioned for absolute children
  if (!gameElement.classList.contains("relative-parent")) {
    gameElement.classList.add("relative-parent");
  }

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

  let enemy = null;
  if (parsedMap.enemyStart?.row != null && parsedMap.enemyStart?.col != null) {
    enemy = document.createElement("img");
    enemy.src = "./assets/images/enemy.png";
    enemy.id = "enemy";
    enemy.classList.add("enemy", "absolute-entity");
    gameplayLayer.appendChild(enemy);
    positionElement(enemy, parsedMap.enemyStart.row, parsedMap.enemyStart.col);
  }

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
