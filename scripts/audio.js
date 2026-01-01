const gameAudio = {
  background: new Audio("./assets/sounds/bgSound.wav"),
  clickSrc: "./assets/sounds/choose.wav",
  clickVolume: 0.9,
};
gameAudio.background.loop = true;
gameAudio.background.volume = 0.6;

const uiClickAudio = new Audio(gameAudio.clickSrc);
uiClickAudio.preload = "auto";
uiClickAudio.volume = gameAudio.clickVolume;

export function playClickSound() {
  const click = uiClickAudio.cloneNode();
  click.volume = gameAudio.clickVolume;
  click.play().catch(() => {});
}

export function ensureBackgroundAudio() {
  if (gameAudio.background.paused) {
    gameAudio.background.currentTime = 0;
    gameAudio.background.play().catch(() => {});
  }
}

export function primeAudio() {
  ensureBackgroundAudio();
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
