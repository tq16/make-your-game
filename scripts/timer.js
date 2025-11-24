// timer.js - manages level countdown timer and rendering via HUD
export function createTimer(levelTimeLimitSeconds, hud) {
  let remainingTimeMs = levelTimeLimitSeconds * 1000;
  let expired = false;
  let onExpire = null;

  function tick(deltaMs) {
    // Called from the main loop with the time delta (ms) since last frame.
    // Decrement the remaining time and fire the onExpire callback once
    // when the timer reaches zero.
    if (expired) return;
    remainingTimeMs = Math.max(0, remainingTimeMs - deltaMs);
    if (remainingTimeMs <= 0) {
      remainingTimeMs = 0;
      expired = true;
      // Force a render so the HUD shows 00:00 immediately.
      render(true);
      if (typeof onExpire === "function") onExpire();
      return;
    }
    render();
  }

  function render(force = false) {
    if (hud && typeof hud.renderTimer === "function") {
      hud.renderTimer(remainingTimeMs, force);
    }
  }

  function reset() {
    // Reset to the configured level limit and clear expired state. The
    // caller should typically also reset HUD and any loop state.
    expired = false;
    remainingTimeMs = levelTimeLimitSeconds * 1000;
    render(true);
  }

  function isExpired() {
    return expired;
  }

  function getRemaining() {
    return remainingTimeMs;
  }

  function setOnExpire(cb) {
    onExpire = cb;
  }

  return {
    tick,
    reset,
    isExpired,
    getRemaining,
    setOnExpire,
    render,
  };
}
