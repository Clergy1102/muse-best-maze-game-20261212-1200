// THE LAST FIREFLY — shared constants: board geometry, levels and palette.
export const COLS = 27;
export const ROWS = 19;
export const CELL = 30; // 27*30 = 810 wide, 19*30 = 570 tall, matches the canvas

export const LEVELS = [
  { name: "First Glow", seed: 1207, loops: 26 },
  { name: "Deep Hollow", seed: 4815, loops: 14 },
  { name: "The Old Tree", seed: 9021, loops: 6 },
];

export const PALETTE = {
  boardBg: "#0c241d",
  wall: "#19352d",
  wallEdge: "#4d7d64",
  pathDark: "#38564a",
  pathLit: "#8acfa8",
  pathTrail: "#c9ecd4",
  player: "#ffe58a",
  playerCore: "#fffbe8",
  exit: "#ffc857",
  exitGlow: "#f6d98a",
  dew: "#9fe3ff",
  text: "#f4ebcb",
  muted: "#9bc7aa",
};

export const DIRS = {
  up: { dx: 0, dy: -1, wall: "top", opposite: "bottom" },
  down: { dx: 0, dy: 1, wall: "bottom", opposite: "top" },
  left: { dx: -1, dy: 0, wall: "left", opposite: "right" },
  right: { dx: 1, dy: 0, wall: "right", opposite: "left" },
};
