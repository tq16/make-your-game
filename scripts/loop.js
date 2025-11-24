// loop.js
// Provides a simple game loop runner that calls a provided tick function with timestamp and delta.
export function createGameLoop({ onTick }) {
  let animationFrameId = null;
  let lastFrameTime = 0;

  function loop(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const delta = timestamp - lastFrameTime;
    lastFrameTime = timestamp;
    if (typeof onTick === "function") onTick(timestamp, delta);
    animationFrameId = requestAnimationFrame(loop);
  }

  function start() {
    // Start the RAF loop. We guard so multiple calls to start() don't
    // create multiple raf chains. The initial requestAnimationFrame sets
    // `lastFrameTime` to the first timestamp so the first `delta` is sane.
    if (animationFrameId) return;
    animationFrameId = requestAnimationFrame((t) => {
      lastFrameTime = t;
      loop(t);
    });
  }

  function stop() {
    if (!animationFrameId) return;
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    lastFrameTime = 0;
  }

  return { start, stop };
}
