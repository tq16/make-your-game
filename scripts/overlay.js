export function createOverlay() {
  const backdrop = document.createElement("div");
  backdrop.id = "gameOverlay";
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

  // Append to hud-layer to keep all UI in single compositing layer
  const hudLayer = document.getElementById("hud-layer");
  if (hudLayer) {
    hudLayer.appendChild(backdrop);
  } else {
    document.body.appendChild(backdrop);
  }

  let visible = false;
  let mode = "pause";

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
    resumeBtn.classList.toggle("hidden", mode !== "pause");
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
