export function setupInput({ onMove, onRestart, onTogglePause }) {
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
    ش: { row: 0, col: -1 },
    س: { row: 1, col: 0 },
    ي: { row: 0, col: 1 },
    ص: { row: -1, col: 0 },
  };

  function keydownHandler(event) {
    const direction = directions[event.key];
    if (direction && typeof onMove === "function") {
      onMove(direction);
      return;
    }

    if (
      (event.key === "r" || event.key === "R" || event.key === "ق") &&
      typeof onRestart === "function"
    ) {
      onRestart();
      return;
    }

    if (
      (event.key === "Escape" || event.key === "Esc") &&
      typeof onTogglePause === "function"
    ) {
      onTogglePause();
    }
  }

  document.addEventListener("keydown", keydownHandler);

  return () => document.removeEventListener("keydown", keydownHandler);
}
