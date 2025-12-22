import {
  ensureBackgroundAudio,
  primeAudio,
  playClickSound,
} from "./audio.js";

// `home.js` handles the difficulty selection screen and relies on shared
// audio helpers from audio.js so sound behavior matches the game screen.

const difficultyButtons = document.querySelectorAll("[data-difficulty]");

document.addEventListener("pointerdown", primeAudio, { once: true });
document.addEventListener("keydown", primeAudio, { once: true });

difficultyButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    const { difficulty } = button.dataset;
    if (!difficulty) return;
    primeAudio();
    playClickSound();
    ensureBackgroundAudio();
    setTimeout(() => {
      window.location.href = `game.html?difficulty=${difficulty}`;
    }, 120);
  });
});
