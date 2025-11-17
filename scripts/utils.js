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
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0",
  )}`;
}
