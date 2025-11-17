import { formatTime } from "./utils.js";

function ensureElement(id) {
  const existing = document.getElementById(id);
  if (existing) {
    return existing;
  }
  const fallback = document.createElement("div");
  fallback.id = id;
  document.body.appendChild(fallback);
  return fallback;
}

export function setupHud(initialLives) {
  const livesHud = ensureElement("livesHud");
  const timerHud = ensureElement("timerHud");
  let lastTimerSignature = "";

  function renderLives(livesRemaining) {
    livesHud.innerHTML = "";
    for (let i = 0; i < initialLives; i += 1) {
      const heart = document.createElement("img");
      heart.src = "./assets/images/heart.png";
      heart.alt = "Heart";
      heart.classList.add("heart");
      if (i >= livesRemaining) {
        heart.classList.add("lost");
      }
      livesHud.appendChild(heart);
    }
  }

  function renderTimer(remainingTimeMs, force = false) {
    const formatted = formatTime(remainingTimeMs);
    const msValue = Math.max(0, Math.floor(remainingTimeMs));
    const signature = `${formatted}-${msValue}`;
    if (!force && signature === lastTimerSignature) return;
    lastTimerSignature = signature;
    timerHud.innerHTML = `
      <span class="timer-label">Time</span>
      <span class="timer-primary">${formatted}</span>
    `;
  }

  return {
    livesHud,
    timerHud,
    renderLives,
    renderTimer,
  };
}
