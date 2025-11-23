import { tileSize, boxSize, targetSize, exitPortalSize } from "./constants.js";
import { posKey } from "./utils.js";

// Responsible for DOM creation: tiles, targets, boxes, player and enemy elements.
export function initRenderer(gameElement, parsedMap) {
  const mapLayout = parsedMap.baseLayout;
  const rows = mapLayout.length;
  const cols = mapLayout[0].length;

  // Create tiles
  mapLayout.forEach((row, rowIndex) => {
    [...row].forEach((cell, colIndex) => {
      const tile = document.createElement("div");
      tile.classList.add("tile");
      tile.dataset.row = rowIndex;
      tile.dataset.col = colIndex;
      const isWall = cell === "#";
      tile.classList.add(isWall ? "wall" : "floor");
      gameElement.appendChild(tile);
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
    gameElement.appendChild(portal);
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
    gameElement.appendChild(playerPortalElement);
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
    gameElement.appendChild(box);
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
    enemy.style.zIndex = "1";
    gameElement.appendChild(enemy);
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
  player.style.zIndex = "2";
  player.draggable = false;
  gameElement.appendChild(player);
  positionElement(player, parsedMap.playerStart.row, parsedMap.playerStart.col);

  function positionElement(element, row, col, size = tileSize) {
    const offset = (tileSize - size) / 2;
    const x = col * tileSize + offset;
    const y = row * tileSize + offset;
    element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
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
      gameElement.appendChild(box);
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
