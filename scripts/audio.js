/*
 * audio.js
 * Purpose: Centralize audio assets and small helpers for UI/game sounds.
 * Exports: playClickSound, ensureBackgroundAudio, primeAudio
 * Notes: keep audio loading/playback here so other modules can call
 * these small helpers without duplicating audio element setup.
 */

// Collection of pre-created Audio objects used across the game
// (background music and short UI sounds). Adjust volumes here.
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
  // Play a short UI click. We clone the audio node so multiple clicks
  // played in quick succession do not interrupt each other.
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
  // Attempt to prime audio playback so the first user interaction can
  // produce audio without further restrictions. Browsers require a user
  // gesture to start audio; this helper can be called on the first
  // pointerdown/keydown to warm-up the audio elements.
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
      // If playback failed (autoplay blocked), just unmute so the next
      // user-triggered play will run normally.
      uiClickAudio.muted = false;
    });
}
