/*
 * hud.js
 * Purpose: Small HUD helper that ensures HUD DOM nodes exist and provides
 * rendering functions for lives and the level timer. The HUD is intentionally
 * light-weight and directly manipulates DOM for performance/clarity.
 * Exports: setupHud(initialLives) -> { livesHud, timerHud, renderLives, renderTimer }
 */

import { formatTime } from "./utils.js";

export function setupHud(initialLives) {
  const livesHud = document.getElementById("livesHud");
  const timerHud = document.getElementById("timerHud");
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
