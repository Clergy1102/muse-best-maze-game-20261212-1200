// Maze generation and solving: seeded RNG, recursive-backtracker carving,
// a few braided loops per level, BFS for the solution path and dew placement.
import { COLS, ROWS, DIRS } from "./config.js";

export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function cellKey(x, y) {
  return x + "," + y;
}

function blankGrid() {
  const cells = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) {
      row.push({ x, y, top: true, right: true, bottom: true, left: true, carved: false });
    }
    cells.push(row);
  }
  return cells;
}

function uncarvedNeighbours(cells, cell) {
  const found = [];
  for (const dir of Object.values(DIRS)) {
    const nx = cell.x + dir.dx;
    const ny = cell.y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
    if (!cells[ny][nx].carved) found.push({ cell: cells[ny][nx], dir });
  }
  return found;
}

function knockDownWall(a, b, dir) {
  // Both sides must agree, or movement and drawing will disagree.
  a[dir.wall] = false;
  b[dir.opposite] = false;
}

export function generateMaze(seed, loops) {
  const random = seededRandom(seed);
  const cells = blankGrid();
  const start = cells[0][0];
  start.carved = true;
  const stack = [start];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = uncarvedNeighbours(cells, current);
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(random() * options.length)];
    knockDownWall(current, pick.cell, pick.dir);
    pick.cell.carved = true;
    stack.push(pick.cell);
  }
  braidLoops(cells, random, loops);
  return cells;
}

function braidLoops(cells, random, loops) {
  // Knock out a few extra walls so the forest has shortcuts, not one answer.
  let opened = 0;
  let guard = 0;
  while (opened < loops && guard++ < loops * 60) {
    const x = Math.floor(random() * COLS);
    const y = Math.floor(random() * ROWS);
    const dirs = Object.values(DIRS);
    const dir = dirs[Math.floor(random() * dirs.length)];
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
    if (!cells[y][x][dir.wall]) continue;
    knockDownWall(cells[y][x], cells[ny][nx], dir);
    opened++;
  }
}

export function openNeighbours(cells, x, y) {
  const cell = cells[y][x];
  const found = [];
  for (const dir of Object.values(DIRS)) {
    if (cell[dir.wall]) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS) found.push({ x: nx, y: ny });
  }
  return found;
}

export function solveMaze(cells, from, to) {
  const queue = [from];
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.x === to.x && current.y === to.y) break;
    for (const next of openNeighbours(cells, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (!cameFrom.has(key)) {
        cameFrom.set(key, current);
        queue.push(next);
      }
    }
  }
  const path = [];
  let node = to;
  while (node) {
    path.push(node);
    node = cameFrom.get(cellKey(node.x, node.y));
  }
  return path.reverse();
}

export function distanceField(cells, from) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [from];
  while (queue.length > 0) {
    const current = queue.shift();
    const d = dist.get(cellKey(current.x, current.y));
    for (const next of openNeighbours(cells, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (!dist.has(key)) {
        dist.set(key, d + 1);
        queue.push(next);
      }
    }
  }
  return dist;
}

export function placeMoonDew(cells, start, exit, seed) {
  // Three dew drops in far corners of the forest, off the direct route.
  const random = seededRandom(seed * 7 + 13);
  const dist = distanceField(cells, start);
  const candidates = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = dist.get(cellKey(x, y)) ?? 0;
      if (d > 26 && !(x === exit.x && y === exit.y)) candidates.push({ x, y, d });
    }
  }
  candidates.sort((a, b) => b.d - a.d);
  const dew = [];
  for (const cand of candidates) {
    if (dew.length >= 3) break;
    const farFromOthers = dew.every(
      (d) => Math.abs(d.x - cand.x) + Math.abs(d.y - cand.y) >= 9,
    );
    if (farFromOthers && random() > 0.25) dew.push({ x: cand.x, y: cand.y, taken: false });
  }
  while (dew.length < 3 && candidates.length > dew.length) {
    const cand = candidates[dew.length * 5];
    dew.push({ x: cand.x, y: cand.y, taken: false });
  }
  return dew;
}
