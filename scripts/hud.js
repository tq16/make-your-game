import { formatTime } from "./utils.js";

export function setupHud(initialLives) {
  const livesHud = document.getElementById("livesHud");
  const timerHud = document.getElementById("timerHud");
  const scoreHud = document.getElementById("scoreHud");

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

  let currentScore = 0;
  function renderScore(score, force = false) {
    const gameScore = document.createElement("img");
    gameScore.src = "./assets/images/IDK.png";
    gameScore.alt = "Score";
    currentScore = score;    
    scoreHud.innerHTML = `
      <span class="score-label">Score</span>
      <span class="score-value">${score}</span>
    `;
    // scoreHud.appendChild(gameScore);
  }

  return {
    livesHud,
    timerHud,
    scoreHud,
    renderLives,
    renderTimer,
    renderScore,
  };
}
