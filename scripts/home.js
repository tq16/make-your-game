// `home.js` handles the difficulty selection screen and includes simple
// audio priming to improve user experience when entering a level. The
// logic here mirrors helpers exposed to the game page but is kept local
// so the index/home page does not need to import the full game modules.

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
  // Try to start background audio. Browsers may block auto-play until a
  // user gesture occurs; we record whether playback succeeded so the
  // page can adaptively retry a few times.
  if (backgroundAudio.paused) {
    backgroundAudio.currentTime = 0;
    backgroundAudio
      .play()
      .then(() => {
        audioUnlocked = true;
      })
      .catch(() => {
        audioUnlocked = false;
      });
  }
}

function unlockBackgroundAudio() {
  if (audioUnlocked) return;
  ensureBackgroundAudio();
}

function primeUIAudio() {
  // Play and immediately pause a short UI sound to prime the audio
  // buffer; this reduces the delay on the first real click sound.
  uiClickAudio.muted = true;
  uiClickAudio
    .play()
    .then(() => {
      uiClickAudio.pause();
      uiClickAudio.currentTime = 0;
      uiClickAudio.muted = false;
    })
    .catch(() => {
      uiClickAudio.muted = false;
    });
}

function primeAudio() {
  unlockBackgroundAudio();
  primeUIAudio();
}

function playClickSound() {
  // Use cloneNode so overlapping clicks don't interrupt each other.
  const click = uiClickAudio.cloneNode();
  click.volume = uiClickVolume;
  click.play().catch(() => {});
}

function scheduleAutoPlayAttempts() {
  // Re-attempt background playback shortly after load/pageshow to
  // improve the chance the audio starts without user interaction.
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
