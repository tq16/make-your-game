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

  // Create three container layers that fill the game area.
  // Separating tiles / objects / entities into layers makes it easy to
  // control z-order, pointer-events, and perform efficient updates
  // (e.g. moving entities without re-rendering tile grid).
  const tilesLayer = document.createElement("div");
  tilesLayer.classList.add("layer", "tiles-layer");
  tilesLayer.classList.add("absolute-fill");
  // The tiles layer is implemented as a CSS grid. We set the grid
  // template here because the tile count depends on the map dimensions.
  tilesLayer.style.display = "grid";
  tilesLayer.style.gridTemplateColumns = `repeat(${cols}, ${tileSize}px)`;
  tilesLayer.style.gridTemplateRows = `repeat(${rows}, ${tileSize}px)`;

  const objectsLayer = document.createElement("div");
  // Objects layer holds non-moving world objects such as boxes,
  // targets and the exit portal. We set pointer-events:none because
  // game input comes from keyboard; clicking objects should not
  // intercept pointer events in the gameplay area.
  objectsLayer.classList.add("layer", "objects-layer");
  objectsLayer.classList.add("absolute-fill");
  objectsLayer.style.zIndex = "1";
  objectsLayer.style.pointerEvents = "none";

  const entitiesLayer = document.createElement("div");
  // Entities layer holds moving characters: the player and enemies.
  // Entities are absolutely positioned and moved with CSS transforms
  // (translate3d) which is GPU-accelerated in most browsers.
  entitiesLayer.classList.add("layer", "entities-layer");
  entitiesLayer.classList.add("absolute-fill");
  entitiesLayer.style.zIndex = "2";
  entitiesLayer.style.pointerEvents = "none";

  // Ensure gameElement is positioned so absolute layers align
  if (!gameElement.classList.contains("relative-parent")) {
    gameElement.classList.add("relative-parent");
  }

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

  // Targets (portal receivers) are placed on the objects layer. They are
  // visual-only markers that the HUD / gameController checks against
  // the boxes map to determine when a level is completed.
  const targetElements = new Map();
  parsedMap.targets.forEach(({ row, col }) => {
    const key = posKey(row, col);
    const portal = document.createElement("div");
    portal.classList.add("portal-target");
    portal.classList.add("target-size");
    positionElement(portal, row, col, targetSize);
    targetElements.set(key, portal);
    objectsLayer.appendChild(portal);
  });

  // Player portal element (exit). If a map doesn't define a portal 'X',
  // the player's start location is used instead. The portal element is
  // purely visual and is toggled active when all boxes are placed.
  let playerPortalElement = null;
  let playerPortal = parsedMap.playerPortal;
  if (!playerPortal) playerPortal = parsedMap.playerStart;
  if (playerPortal) {
    playerPortalElement = document.createElement("div");
    playerPortalElement.classList.add("player-portal");
    playerPortalElement.classList.add("exit-portal-size");
    positionElement(
      playerPortalElement,
      playerPortal.row,
      playerPortal.col,
      exitPortalSize
    );
    objectsLayer.appendChild(playerPortalElement);
  }

  // Boxes are DOM nodes inserted into the objectsLayer. Their logical
  // positions are tracked in the `boxes` Map keyed by `posKey(row,col)`.
  const boxes = new Map();
  parsedMap.boxes.forEach(({ row, col }) => {
    const box = document.createElement("img");
    box.src = "./assets/images/portal1.png";
    box.classList.add("box");
    box.classList.add("box-size");
    box.draggable = false;
    positionElement(box, row, col, boxSize);
    boxes.set(posKey(row, col), box);
    objectsLayer.appendChild(box);
  });

  // Enemy element (if present). The renderer only creates the DOM node
  // and positions it; the enemy controller moves it over time.
  let enemy = null;
  if (parsedMap.enemyStart?.row != null && parsedMap.enemyStart?.col != null) {
    enemy = document.createElement("img");
    enemy.src = "./assets/images/enemy.png";
    enemy.id = "enemy";
    enemy.classList.add("enemy");
    enemy.classList.add("absolute-entity");
    entitiesLayer.appendChild(enemy);
    positionElement(enemy, parsedMap.enemyStart.row, parsedMap.enemyStart.col);
  }

  // Player DOM element. The game controller updates the player's
  // logical row/col and calls `positionElement` to update the visual
  // position with a CSS transform.
  const player = document.createElement("img");
  player.src = "./assets/images/player.png";
  player.id = "player";
  player.classList.add("absolute-entity");
  player.draggable = false;
  entitiesLayer.appendChild(player);
  positionElement(player, parsedMap.playerStart.row, parsedMap.playerStart.col);

  // Convert a grid coordinate (row, col) into a 2D translate transform.
  // `size` is the visual size of the element in pixels (defaults to tile
  // size). We compute an offset so smaller elements (like boxes) are
  // centered inside the tile cell.
  function positionElement(element, row, col, size = tileSize) {
    const offset = (tileSize - size) / 2;
    const x = col * tileSize + offset;
    const y = row * tileSize + offset;
    // translate3d is used because it's well-optimized by browsers and
    // provides smooth movement when updated frequently.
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
      box.classList.add("box-size");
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
