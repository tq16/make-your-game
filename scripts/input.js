// input.js
// Centralizes keyboard handling and exposes a small API to attach move/restart/pause callbacks.
// Purpose: Keep all keyboard mappings in one place (including Arabic layout
// equivalents). Callers provide `onMove`, `onRestart`, and `onTogglePause`
// callbacks so input logic remains decoupled from game logic.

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
    // Arabic layout mappings for the same physical WASD keys
    ش: { row: 0, col: -1 }, // A physical key
    س: { row: 1, col: 0 }, // S
    ي: { row: 0, col: 1 }, // D
    ص: { row: -1, col: 0 }, // W
  };

  function keydownHandler(event) {
    // DEBUG: log key events to help diagnose input issues during
    // development. Browsers may report different `event.key` values
    // depending on the user's keyboard layout and OS — logging helps
    // verify the mappings (especially for Arabic layouts).
    // Remove or conditionally enable this in production if it is noisy.
    const direction = directions[event.key];
    if (direction && typeof onMove === "function") {
      onMove(direction);
      return;
    }

    // Restart key: accept Latin 'r'/'R' and Arabic 'ق' (same physical key on Arabic layout)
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

  // Return an unsubscribe helper in case the caller wants to detach
  return () => document.removeEventListener("keydown", keydownHandler);
}
