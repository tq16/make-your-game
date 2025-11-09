const difficultyButtons = document.querySelectorAll("[data-difficulty]");
const backgroundAudio = new Audio("./assets/sounds/bgSound.wav");
backgroundAudio.loop = true;
backgroundAudio.volume = 0.6;

const uiClickSrc = "./assets/sounds/choose.wav";
const uiClickVolume = 0.9;
const uiClickAudio = new Audio(uiClickSrc);
uiClickAudio.preload = "auto";
uiClickAudio.volume = uiClickVolume;

let audioUnlocked = false;

function ensureBackgroundAudio() {
  if (backgroundAudio.paused) {
    backgroundAudio.currentTime = 0;
    backgroundAudio.play().then(() => {
      audioUnlocked = true;
    }).catch(() => {
      audioUnlocked = false;
    });
  }
}

function unlockBackgroundAudio() {
  if (audioUnlocked) return;
  ensureBackgroundAudio();
}

function primeUIAudio() {
  uiClickAudio.muted = true;
  uiClickAudio.play().then(() => {
    uiClickAudio.pause();
    uiClickAudio.currentTime = 0;
    uiClickAudio.muted = false;
  }).catch(() => {
    uiClickAudio.muted = false;
  });
}

function primeAudio() {
  unlockBackgroundAudio();
  primeUIAudio();
}

function playClickSound() {
  const click = uiClickAudio.cloneNode();
  click.volume = uiClickVolume;
  click.play().catch(() => {});
}

function scheduleAutoPlayAttempts() {
  ensureBackgroundAudio();
  if (!audioUnlocked) {
    setTimeout(ensureBackgroundAudio, 250);
    setTimeout(ensureBackgroundAudio, 750);
  }
}

window.addEventListener("load", scheduleAutoPlayAttempts);
window.addEventListener("pageshow", scheduleAutoPlayAttempts);

document.addEventListener("pointerdown", primeAudio, { once: true });
document.addEventListener("keydown", primeAudio, { once: true });
document.addEventListener("touchstart", primeAudio, { once: true });
document.addEventListener("click", primeAudio, { once: true });

difficultyButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    const { difficulty } = button.dataset;
    if (!difficulty) return;
    playClickSound();
    unlockBackgroundAudio();
    setTimeout(() => {
      window.location.href = `game.html?difficulty=${difficulty}`;
    }, 120);
  });
});
