// overlay.js
// Creates a reusable pause / end overlay. Does not assume any external game state.
// Usage:
//   const overlay = createOverlay();
//   // later: overlay.setHandlers({ onRestart, onHome, onResume, onShow })
//   overlay.show({ t, m, mMode });

export function createOverlay() {
  const backdrop = document.createElement("div");
  backdrop.id = "gameOverlay";
  // CSS class applied; styles are located in style.css
  backdrop.classList.add("game-overlay");

  const panel = document.createElement("div");
  panel.className = "overlay-panel";

  const title = document.createElement("h2");
  title.id = "overlayTitle";

  const message = document.createElement("p");
  message.id = "overlayMessage";

  const buttons = document.createElement("div");
  buttons.className = "overlay-buttons";

  const restartBtn = document.createElement("button");
  restartBtn.textContent = "Restart Level";
  restartBtn.className = "primary";

  const homeBtn = document.createElement("button");
  homeBtn.textContent = "Back to Home";
  homeBtn.className = "secondary";

  const resumeBtn = document.createElement("button");
  resumeBtn.textContent = "Resume";
  resumeBtn.className = "secondary";

  buttons.appendChild(restartBtn);
  buttons.appendChild(homeBtn);
  buttons.appendChild(resumeBtn);

  panel.appendChild(title);
  panel.appendChild(message);
  panel.appendChild(buttons);
  backdrop.appendChild(panel);
  document.body.appendChild(backdrop);

  // Track visible state and current mode. `mode` controls which buttons
  // are shown; 'pause' includes Resume, while 'end' is a terminal state
  // (no Resume — player must Restart or go Home).
  let visible = false;
  let mode = "pause"; // 'pause' shows resume; 'end' hides resume

  // handlers are set by the caller; they're optional but will be called when buttons are pressed
  let handlers = {
    onRestart: null,
    onHome: null,
    onResume: null,
  };

  restartBtn.addEventListener("click", () => {
    if (typeof handlers.onRestart === "function") handlers.onRestart();
  });
  homeBtn.addEventListener("click", () => {
    if (typeof handlers.onHome === "function") handlers.onHome();
  });
  resumeBtn.addEventListener("click", () => {
    if (typeof handlers.onResume === "function") handlers.onResume();
  });

  function show(opts = {}) {
    const { t = "Paused", m = "Game paused.", mMode = "pause" } = opts;
    title.textContent = t;
    message.textContent = m;
    mode = mMode;
    resumeBtn.style.display = mode === "pause" ? "inline-block" : "none";
    backdrop.classList.add("visible");
    visible = true;
  }

  function hide() {
    backdrop.classList.remove("visible");
    visible = false;
  }

  function isVisible() {
    return visible;
  }

  function getMode() {
    return mode;
  }

  function setHandlers(h) {
    handlers = Object.assign(handlers, h || {});
  }

  return { show, hide, isVisible, getMode, setHandlers };
}
