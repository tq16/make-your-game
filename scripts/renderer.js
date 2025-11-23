import { tileSize, boxSize, targetSize, exitPortalSize } from "./constants.js";
import { posKey } from "./utils.js";

// Responsible for DOM creation: tiles, targets, boxes, player and enemy elements.
// This renderer groups DOM into three top-level layers inside `#game`:
// - tilesLayer (background grid)
// - objectsLayer (targets, boxes, portals)
// - entitiesLayer (player, enemies)
export function initRenderer(gameElement, parsedMap) {
  const mapLayout = parsedMap.baseLayout;
  const rows = mapLayout.length;
  const cols = mapLayout[0].length;

  // Create three container layers that fill the game area
  const tilesLayer = document.createElement("div");
  tilesLayer.classList.add("layer", "tiles-layer");
  tilesLayer.style.position = "absolute";
  tilesLayer.style.left = "0";
  tilesLayer.style.top = "0";
  tilesLayer.style.width = "100%";
  tilesLayer.style.height = "100%";
  tilesLayer.style.display = "grid";
  tilesLayer.style.gridTemplateColumns = `repeat(${cols}, ${tileSize}px)`;
  tilesLayer.style.gridTemplateRows = `repeat(${rows}, ${tileSize}px)`;
  tilesLayer.style.zIndex = "0";

  const objectsLayer = document.createElement("div");
  objectsLayer.classList.add("layer", "objects-layer");
  objectsLayer.style.position = "absolute";
  objectsLayer.style.left = "0";
  objectsLayer.style.top = "0";
  objectsLayer.style.width = "100%";
  objectsLayer.style.height = "100%";
  objectsLayer.style.zIndex = "1";
  objectsLayer.style.pointerEvents = "none";

  const entitiesLayer = document.createElement("div");
  entitiesLayer.classList.add("layer", "entities-layer");
  entitiesLayer.style.position = "absolute";
  entitiesLayer.style.left = "0";
  entitiesLayer.style.top = "0";
  entitiesLayer.style.width = "100%";
  entitiesLayer.style.height = "100%";
  entitiesLayer.style.zIndex = "2";
  entitiesLayer.style.pointerEvents = "none";

  // Ensure gameElement is positioned so absolute layers align
  gameElement.style.position = gameElement.style.position || "relative";

  // Append layers in order (tiles below objects below entities)
  gameElement.appendChild(tilesLayer);
  gameElement.appendChild(objectsLayer);
  gameElement.appendChild(entitiesLayer);

  // Create tiles inside tilesLayer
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

  // Targets
  const targetElements = new Map();
  parsedMap.targets.forEach(({ row, col }) => {
    const key = posKey(row, col);
    const portal = document.createElement("div");
    portal.classList.add("portal-target");
    portal.style.width = `${targetSize}px`;
    portal.style.height = `${targetSize}px`;
    positionElement(portal, row, col, targetSize);
    targetElements.set(key, portal);
    objectsLayer.appendChild(portal);
  });

  // Player portal element (exit)
  let playerPortalElement = null;
  let playerPortal = parsedMap.playerPortal;
  if (!playerPortal) playerPortal = parsedMap.playerStart;
  if (playerPortal) {
    playerPortalElement = document.createElement("div");
    playerPortalElement.classList.add("player-portal");
    playerPortalElement.style.width = `${exitPortalSize}px`;
    playerPortalElement.style.height = `${exitPortalSize}px`;
    positionElement(
      playerPortalElement,
      playerPortal.row,
      playerPortal.col,
      exitPortalSize
    );
    objectsLayer.appendChild(playerPortalElement);
  }

  // Boxes
  const boxes = new Map();
  parsedMap.boxes.forEach(({ row, col }) => {
    const box = document.createElement("img");
    box.src = "./assets/images/portal1.png";
    box.classList.add("box");
    box.style.width = `${boxSize}px`;
    box.style.height = `${boxSize}px`;
    box.draggable = false;
    positionElement(box, row, col, boxSize);
    boxes.set(posKey(row, col), box);
    objectsLayer.appendChild(box);
  });

  // Enemy element (if present)
  let enemy = null;
  if (parsedMap.enemyStart?.row != null && parsedMap.enemyStart?.col != null) {
    enemy = document.createElement("img");
    enemy.src = "./assets/images/enemy.png";
    enemy.id = "enemy";
    enemy.classList.add("enemy");
    enemy.style.position = "absolute";
    enemy.style.width = `${tileSize}px`;
    enemy.style.height = `${tileSize}px`;
    enemy.style.pointerEvents = "none";
    entitiesLayer.appendChild(enemy);
    positionElement(enemy, parsedMap.enemyStart.row, parsedMap.enemyStart.col);
  }

  // Player element
  const player = document.createElement("img");
  player.src = "./assets/images/player.png";
  player.id = "player";
  player.style.position = "absolute";
  player.style.width = `${tileSize}px`;
  player.style.height = `${tileSize}px`;
  player.style.pointerEvents = "none";
  player.draggable = false;
  entitiesLayer.appendChild(player);
  positionElement(player, parsedMap.playerStart.row, parsedMap.playerStart.col);

  function positionElement(element, row, col, size = tileSize) {
    const offset = (tileSize - size) / 2;
    const x = col * tileSize + offset;
    const y = row * tileSize + offset;
    element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    // Ensure absolute-positioned elements are positioned relative to gameElement
    element.style.position = element.style.position || "absolute";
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
      box.classList.add("box");
      box.style.width = `${boxSize}px`;
      box.style.height = `${boxSize}px`;
      box.draggable = false;
      positionElement(box, row, col, boxSize);
      boxes.set(posKey(row, col), box);
      objectsLayer.appendChild(box);
    });
  }

  return {
    boxes,
    targetElements,
    targetKeys: new Set(
      parsedMap.targets.map(({ row, col }) => posKey(row, col))
    ),
    player,
    enemy,
    playerPortalElement,
    positionElement,
    removeAllBoxes,
    recreateBoxesFromParsed,
  };
}
