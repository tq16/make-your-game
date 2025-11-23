// timer.js - manages level countdown timer and rendering via HUD
export function createTimer(levelTimeLimitSeconds, hud) {
  let remainingTimeMs = levelTimeLimitSeconds * 1000;
  let expired = false;
  let onExpire = null;

  function tick(deltaMs) {
    if (expired) return;
    remainingTimeMs = Math.max(0, remainingTimeMs - deltaMs);
    if (remainingTimeMs <= 0) {
      remainingTimeMs = 0;
      expired = true;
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
