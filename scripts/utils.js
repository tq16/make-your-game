/*
 * utils.js
 * Purpose: Small utility helpers used across modules: formatting time,
 * creating position keys, and picking random entries. Keep pure helpers
 * here so other modules remain focused on behavior.
 */

export function posKey(row, col) {
  return `${row},${col}`;
}

export function pickRandom(list) {
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error("No maps available for the selected difficulty.");
  }
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}

export function formatTime(ms) {
  // Convert milliseconds to a MM:SS string. We ceil the seconds so that
  // partial seconds are shown as the next full second (user-friendly for
  // countdowns). This matches the HUD which displays whole seconds only.
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0"
  )}`;
}
