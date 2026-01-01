import { ensureBackgroundAudio, primeAudio, playClickSound } from "./audio.js";

const difficultyButtons = document.querySelectorAll("[data-difficulty]");
primeAudio();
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
