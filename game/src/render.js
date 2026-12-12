// Canvas rendering: the whole forest is always visible; explored paths
// stay lit in mint, unexplored paths wait in grey-green. Draw order is
// ground, exploration, walls, dew, exit heart, firefly, sparkles.
import { COLS, ROWS, CELL, PALETTE } from "./config.js";
import { cellKey } from "./maze.js";

function cellRect(x, y) {
  return { px: x * CELL, py: y * CELL };
}

export function drawBoard(ctx, state, now) {
  ctx.fillStyle = PALETTE.boardBg;
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
  drawGround(ctx, state);
  drawExploration(ctx, state);
  drawWalls(ctx, state);
  drawMoonDew(ctx, state, now);
  drawExitHeart(ctx, state, now);
  drawStartMarker(ctx, state);
  drawFirefly(ctx, state, now);
  drawSparkles(ctx, state, now);
}

function drawGround(ctx, state) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const { px, py } = cellRect(x, y);
      ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.pathDark : "#33503f";
      ctx.fillRect(px, py, CELL, CELL);
    }
  }
}

function drawExploration(ctx, state) {
  for (const key of state.explored) {
    const [x, y] = key.split(",").map(Number);
    const { px, py } = cellRect(x, y);
    ctx.fillStyle = PALETTE.pathLit;
    ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
  }
  // The walked trail itself, a pale thread through the lit map.
  ctx.strokeStyle = PALETTE.pathTrail;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  state.trail.forEach((step, i) => {
    const cx = step.x * CELL + CELL / 2;
    const cy = step.y * CELL + CELL / 2;
    if (i === 0) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  });
  ctx.stroke();
}

function drawWalls(ctx, state) {
  ctx.lineCap = "round";
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = state.cells[y][x];
      const { px, py } = cellRect(x, y);
      const segments = [];
      if (cell.top) segments.push([px, py, px + CELL, py]);
      if (cell.left) segments.push([px, py, px, py + CELL]);
      if (x === COLS - 1 && cell.right) segments.push([px + CELL, py, px + CELL, py + CELL]);
      if (y === ROWS - 1 && cell.bottom) segments.push([px, py + CELL, px + CELL, py + CELL]);
      for (const [x1, y1, x2, y2] of segments) {
        ctx.strokeStyle = PALETTE.wall;
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = PALETTE.wallEdge;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    }
  }
  // Hedge posts where walls meet, so the forest reads as one thicket.
  ctx.fillStyle = "#22473a";
  for (let y = 0; y <= ROWS; y++) {
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath();
      ctx.arc(x * CELL, y * CELL, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function glowCircle(ctx, cx, cy, radius, colour, alpha) {
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, "rgba(255, 213, 110, 0)");
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMoonDew(ctx, state, now) {
  for (const dew of state.dew) {
    if (dew.taken) continue;
    const cx = dew.x * CELL + CELL / 2;
    const cy = dew.y * CELL + CELL / 2 + Math.sin(now / 420 + dew.x) * 2;
    glowCircle(ctx, cx, cy, 17, "rgba(140, 220, 255, .8)", 0.55);
    ctx.fillStyle = PALETTE.dew;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.quadraticCurveTo(cx + 6, cy + 2, cx, cy + 7);
    ctx.quadraticCurveTo(cx - 6, cy + 2, cx, cy - 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - 2, cy + 1, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawExitHeart(ctx, state, now) {
  const cx = state.exit.x * CELL + CELL / 2;
  const cy = state.exit.y * CELL + CELL / 2;
  const pulse = 1 + Math.sin(now / 380) * 0.12;
  glowCircle(ctx, cx, cy, 44 * pulse, "rgba(255, 200, 87, .9)", 0.8);
  // A little old tree: trunk, canopy, and the golden heart inside it.
  ctx.strokeStyle = "#6b4a2b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 13);
  ctx.lineTo(cx, cy - 2);
  ctx.moveTo(cx, cy + 2);
  ctx.lineTo(cx - 8, cy - 7);
  ctx.moveTo(cx, cy + 2);
  ctx.lineTo(cx + 8, cy - 7);
  ctx.stroke();
  ctx.fillStyle = "#2e6b4f";
  for (const [ox, oy, r] of [[-8, -9, 8], [8, -9, 8], [0, -14, 10]]) {
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.exit;
  ctx.save();
  ctx.translate(cx, cy + 1);
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-11, -2, -6, -10, 0, -4);
  ctx.bezierCurveTo(6, -10, 11, -2, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 10px Trebuchet MS, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("EXIT", cx - 16, cy + 4);
}

function drawStartMarker(ctx, state) {
  const cx = state.start.x * CELL + CELL / 2;
  const cy = state.start.y * CELL + CELL / 2;
  ctx.strokeStyle = "rgba(20, 48, 36, .75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(20, 48, 36, .9)";
  ctx.font = "bold 9px Trebuchet MS, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("START", cx + 10, cy + 3);
}

function drawFirefly(ctx, state, now) {
  const cx = state.player.x * CELL + CELL / 2;
  const cy = state.player.y * CELL + CELL / 2 + Math.sin(now / 300) * 1.6;
  glowCircle(ctx, cx, cy, 42, "rgba(255, 229, 138, .95)", 0.95);
  // Wings, fluttering.
  const flap = Math.sin(now / 60) * 0.5;
  ctx.fillStyle = "rgba(230, 248, 255, .75)";
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(cx, cy - 3);
    ctx.rotate(side * (0.7 + flap * 0.35));
    ctx.beginPath();
    ctx.ellipse(side * 8, 0, 8, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#8a6d2f";
  ctx.beginPath();
  ctx.ellipse(cx, cy, 6.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4.5, 5, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(cx, cy + 5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2c10";
  ctx.beginPath();
  ctx.arc(cx - 2.4, cy - 5.5, 1.3, 0, Math.PI * 2);
  ctx.arc(cx + 2.4, cy - 5.5, 1.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawSparkles(ctx, state, now) {
  ctx.fillStyle = "rgba(255, 240, 180, .9)";
  state.sparkles.forEach((spark, i) => {
    const age = (now - spark.born) / 900;
    if (age < 0 || age > 1) return;
    const cx = spark.x * CELL + CELL / 2 + spark.drift * age;
    const cy = spark.y * CELL + CELL / 2 - age * 26;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.6 - age * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    void i;
  });
}

export function exploredPercent(state) {
  // Explored cells over every cell in the forest; the glow reveals
  // neighbouring open paths, so this runs ahead of the trail alone.
  return Math.round((state.explored.size / (COLS * ROWS)) * 100);
}

export { cellKey };
