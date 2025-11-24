/*
 * hud.js
 * Purpose: Small HUD helper that ensures HUD DOM nodes exist and provides
 * rendering functions for lives and the level timer. The HUD is intentionally
 * light-weight and directly manipulates DOM for performance/clarity.
 * Exports: setupHud(initialLives) -> { livesHud, timerHud, renderLives, renderTimer }
 */

import { formatTime } from "./utils.js";

// Ensure an element with the given id exists in the document body. If not,
// create a lightweight placeholder so the HUD can render into it.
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
    // Rebuild the lives HUD each time. This is a small, fast DOM update
    // (max a few nodes). We render `initialLives` icons and mark the
    // ones beyond `livesRemaining` as lost.
    livesHud.innerHTML = "";
    for (let i = 0; i < initialLives; i += 1) {
      const heart = document.createElement("img");
      heart.src = "./assets/images/heart.png";
      heart.alt = "Heart";
      heart.classList.add("heart");
      // Add a visual class to indicate lost hearts; CSS controls the
      // faded look so the JS only toggles semantic state.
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
