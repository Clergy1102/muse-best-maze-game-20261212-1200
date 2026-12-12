// THE LAST FIREFLY — game state, input and the run clock.
// One firefly, three seeded forest mazes, a map that fills as you walk,
// moon dew to gather, and the golden heart of the old tree to reach.
import { COLS, ROWS, CELL, LEVELS, DIRS } from "./config.js";
import {
  generateMaze,
  solveMaze,
  openNeighbours,
  placeMoonDew,
  seededRandom,
  cellKey,
} from "./maze.js";
import { drawBoard, exploredPercent } from "./render.js";
import { playStep, playBump, playDew, playWin, setSoundEnabled, isSoundEnabled } from "./audio.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const els = {
  timer: document.getElementById("timer"),
  steps: document.getElementById("steps"),
  exploration: document.getElementById("exploration"),
  mapFill: document.getElementById("mapFill"),
  dew: document.getElementById("dew"),
  levelNow: document.getElementById("levelNow"),
  levelName: document.getElementById("levelName"),
  overlay: document.getElementById("overlay"),
  overlayTitle: document.getElementById("overlayTitle"),
  overlayStats: document.getElementById("overlayStats"),
  overlayButton: document.getElementById("overlayButton"),
  stars: document.getElementById("stars"),
  pausedTag: document.getElementById("pausedTag"),
  restartButton: document.getElementById("restartButton"),
  soundButton: document.getElementById("soundButton"),
};

const state = {
  mode: "ready", // ready | playing | paused | won
  levelIndex: 0,
  cells: [],
  start: { x: 0, y: 0 },
  exit: { x: COLS - 1, y: ROWS - 1 },
  player: { x: 0, y: 0 },
  explored: new Set(),
  trail: [],
  dew: [],
  steps: 0,
  startedAt: 0,
  frozenMs: 0,
  sparkles: [],
};

function loadLevel(index) {
  const level = LEVELS[index];
  state.levelIndex = index;
  state.cells = generateMaze(level.seed, level.loops);
  state.start = { x: 0, y: 0 };
  state.exit = { x: COLS - 1, y: ROWS - 1 };
  state.player = { ...state.start };
  state.explored = new Set([cellKey(0, 0)]);
  revealAround(state.start.x, state.start.y);
  state.trail = [{ ...state.start }];
  state.dew = placeMoonDew(state.cells, state.start, state.exit, level.seed);
  state.steps = 0;
  state.mode = "ready";
  state.startedAt = 0;
  state.frozenMs = 0;
  state.sparkles = [];
  els.levelNow.textContent = String(index + 1);
  els.levelName.textContent = level.name;
  els.overlay.hidden = true;
  els.pausedTag.hidden = true;
  updateStats(0);
}

function elapsedMs(now) {
  if (state.mode === "playing") return state.frozenMs + (now - state.startedAt);
  return state.frozenMs;
}

function formatTime(ms) {
  const totalSeconds = ms / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds - minutes * 60;
  return minutes + ":" + seconds.toFixed(1).padStart(4, "0");
}

function updateStats(now) {
  els.timer.textContent = formatTime(elapsedMs(now));
  els.steps.textContent = String(state.steps);
  const pct = exploredPercent(state);
  els.exploration.textContent = pct + "%";
  els.mapFill.style.width = pct + "%";
  const got = state.dew.filter((d) => d.taken).length;
  els.dew.textContent = state.dew.map((d) => (d.taken ? "●" : "○")).join(" ") + "  " + got + "/3";
}

function burstSparkles(x, y, count) {
  const now = performance.now();
  for (let i = 0; i < count; i++) {
    state.sparkles.push({ x, y, born: now + i * 60, drift: (i % 5 - 2) * 9 });
  }
  state.sparkles = state.sparkles.slice(-36);
}

function movePlayer(dirName) {
  if (state.mode === "paused" || state.mode === "won") return;
  const dir = DIRS[dirName];
  const cell = state.cells[state.player.y][state.player.x];
  if (cell[dir.wall]) {
    playBump();
    return;
  }
  const now = performance.now();
  if (state.mode === "ready") {
    state.mode = "playing";
    state.startedAt = now;
  }
  state.player = { x: state.player.x + dir.dx, y: state.player.y + dir.dy };
  state.steps++;
  revealAround(state.player.x, state.player.y);
  state.trail.push({ ...state.player });
  playStep();
  collectDew();
  if (state.player.x === state.exit.x && state.player.y === state.exit.y) {
    winRun(now);
  }
  updateStats(now);
}

function revealAround(x, y) {
  // The firefly's glow lights its own cell and every open path beside it,
  // so the map fills a little faster than the trail alone.
  state.explored.add(cellKey(x, y));
  for (const next of openNeighbours(state.cells, x, y)) {
    state.explored.add(cellKey(next.x, next.y));
  }
}

function collectDew() {
  for (const dew of state.dew) {
    if (!dew.taken && dew.x === state.player.x && dew.y === state.player.y) {
      dew.taken = true;
      playDew();
      burstSparkles(dew.x, dew.y, 10);
    }
  }
}

function starRating() {
  const dewGot = state.dew.filter((d) => d.taken).length;
  const pct = exploredPercent(state);
  if (dewGot === 3 || (dewGot >= 2 && pct >= 55)) return 3;
  if (dewGot >= 1 || pct >= 40) return 2;
  return 1;
}

function winRun(now) {
  state.frozenMs = elapsedMs(now);
  state.mode = "won";
  playWin();
  burstSparkles(state.exit.x, state.exit.y, 18);
  const stars = starRating();
  els.stars.textContent = "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars);
  els.overlayTitle.textContent =
    state.levelIndex === LEVELS.length - 1 ? "THE FOREST GLOWS AGAIN!" : "FOREST RESTORED!";
  els.overlayStats.innerHTML =
    "Time <b>" + formatTime(state.frozenMs) + "</b> · Steps <b>" + state.steps + "</b><br>" +
    "Map filled <b>" + exploredPercent(state) + "%</b> · Moon dew <b>" +
    state.dew.filter((d) => d.taken).length + "/3</b>";
  els.overlayButton.textContent =
    state.levelIndex === LEVELS.length - 1 ? "↻ PLAY AGAIN" : "NEXT MAZE →";
  els.overlay.hidden = false;
  updateStats(now);
}

function togglePause() {
  const now = performance.now();
  if (state.mode === "playing") {
    state.frozenMs = elapsedMs(now);
    state.mode = "paused";
    els.pausedTag.hidden = false;
  } else if (state.mode === "paused") {
    state.startedAt = now;
    state.mode = "playing";
    els.pausedTag.hidden = true;
  }
  updateStats(now);
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  const moves = {
    arrowup: "up", w: "up",
    arrowdown: "down", s: "down",
    arrowleft: "left", a: "left",
    arrowright: "right", d: "right",
  };
  if (moves[key]) {
    event.preventDefault();
    movePlayer(moves[key]);
  } else if (key === "r") {
    loadLevel(state.levelIndex);
  } else if (key === "escape") {
    togglePause();
  } else if ((key === "enter" || key === " ") && state.mode === "won") {
    advanceLevel();
  }
}

function handleMouseClick(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  const tx = Math.floor(px / CELL);
  const ty = Math.floor(py / CELL);
  const dx = tx - state.player.x;
  const dy = ty - state.player.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return;
  if (dx === 1) movePlayer("right");
  else if (dx === -1) movePlayer("left");
  else if (dy === 1) movePlayer("down");
  else movePlayer("up");
}

function advanceLevel() {
  const next = state.levelIndex + 1;
  loadLevel(next >= LEVELS.length ? 0 : next);
}

function gameLoop(now) {
  drawBoard(ctx, state, now);
  if (state.mode === "playing") updateStats(now);
  requestAnimationFrame(gameLoop);
}

// Screenshot staging (?shot=1..4): the same real game, walked partway
// along its own solution so each frame shows a genuine run in progress.
function wanderTrail(target, walkSteps, seed) {
  // A plausible run: explore side paths preferring unvisited cells,
  // then follow the true route to the target cell.
  const random = seededRandom(seed);
  const trail = [{ ...state.start }];
  const seen = new Set([cellKey(state.start.x, state.start.y)]);
  let here = { ...state.start };
  for (let i = 0; i < walkSteps; i++) {
    const options = openNeighbours(state.cells, here.x, here.y);
    const fresh = options.filter((o) => !seen.has(cellKey(o.x, o.y)));
    const pool = fresh.length > 0 && random() > 0.18 ? fresh : options;
    here = pool[Math.floor(random() * pool.length)];
    trail.push({ ...here });
    seen.add(cellKey(here.x, here.y));
  }
  const route = solveMaze(state.cells, here, target);
  for (const step of route.slice(1)) {
    trail.push({ ...step });
    seen.add(cellKey(step.x, step.y));
  }
  return { trail, explored: seen };
}

function stageShot(which) {
  const plans = {
    1: { level: 1, reach: 0.62, walk: 560, ms: 148400, dewTaken: 2 },
    2: { level: 0, reach: 0.14, walk: 70, ms: 18400, dewTaken: 0 },
    3: { level: 2, reach: 0.86, walk: 760, ms: 214600, dewTaken: 2 },
    4: { level: 1, reach: 1, walk: 820, ms: 186400, dewTaken: 3 },
  };
  const plan = plans[which];
  if (!plan) return;
  loadLevel(plan.level);
  const solution = solveMaze(state.cells, state.start, state.exit);
  const upto = Math.max(1, Math.floor(solution.length * plan.reach));
  const target = solution[upto - 1];
  const run = wanderTrail(target, plan.walk, LEVELS[plan.level].seed + which * 31);
  state.trail = run.trail;
  state.explored = new Set();
  for (const step of state.trail) revealAround(step.x, step.y);
  state.player = { ...target };
  state.steps = state.trail.length - 1;
  state.dew.forEach((dew, i) => { dew.taken = i < plan.dewTaken; });
  state.frozenMs = plan.ms;
  state.mode = "playing";
  state.startedAt = performance.now();
  if (which === 4) {
    state.player = { ...state.exit };
    winRun(performance.now());
    state.frozenMs = plan.ms;
    updateStats(performance.now());
  } else {
    updateStats(performance.now());
  }
}

function initGame() {
  loadLevel(0);
  document.addEventListener("keydown", handleKeyDown);
  canvas.addEventListener("click", handleMouseClick);
  els.restartButton.addEventListener("click", () => loadLevel(state.levelIndex));
  els.overlayButton.addEventListener("click", advanceLevel);
  els.soundButton.addEventListener("click", () => {
    setSoundEnabled(!isSoundEnabled());
    els.soundButton.textContent = isSoundEnabled() ? "SOUND: ON" : "SOUND: OFF";
  });
  const shot = new URLSearchParams(location.search).get("shot");
  if (shot) stageShot(Number(shot));
  requestAnimationFrame(gameLoop);
}

initGame();
