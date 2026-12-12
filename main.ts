// THE LAST FIREFLY — make.fun best-maze-game-20261212-1200 entry program.
// Node 22, standard library only. Hands the game in: copies the static
// game/ and screenshots/ beside this file into the output directory and
// writes dossier.json with the vendored make.fun library. Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it twice; both runs must write identical bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(root, 'game');
const shotsDir = join(root, 'screenshots');

if (!existsSync(join(gameDir, 'index.html'))) {
  console.error('missing game/index.html: nothing to hand in');
  process.exitCode = 1;
} else {
  mkdirSync(outDir, { recursive: true });
  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });
  }

  // The caps the scorer enforces; only text_max_bytes shapes the bytes.
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
    console.log('dossier.json written to ' + outDir);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    for (const line of dossierRefusals(outDir)) console.error(line);
    process.exitCode = 1;
  }
}

// ---- dossier refusals: report every cap a file breaks, not just the first ----
function dossierRefusals(dir: string): string[] {
  const found: string[] = [];
  const walk = (path: string, shown: string): { count: number; bytes: number } => {
    let count = 0;
    let bytes = 0;
    let entries;
    try {
      entries = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return { count, bytes };
    }
    for (const entry of entries) {
      const at = join(path, entry.name);
      const label = `${shown}/${entry.name}`;
      if (entry.isDirectory()) {
        const sub = walk(at, label);
        count += sub.count;
        bytes += sub.bytes;
        continue;
      }
      count += 1;
      let size = 0;
      try {
        size = lstatSync(at).size;
      } catch {
        found.push(`dossier: ${label} cannot be read`);
        continue;
      }
      bytes += size;
      if (Buffer.byteLength(label, 'utf8') > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: ${label} path is over ${GAME_PATH_MAX_BYTES} bytes`);
      }
    }
    return { count, bytes };
  };
  const game = walk(join(dir, 'game'), 'game');
  if (game.count > 993) found.push(`dossier cap: game/ holds ${game.count} files (max 993)`);
  if (game.bytes > 50331648) {
    found.push(`dossier cap: game/ is ${game.bytes} bytes (max 50331648)`);
  }
  const shots = readdirSync(join(dir, 'screenshots')).filter((n) => !n.startsWith('.'));
  if (shots.length < 3 || shots.length > Math.min(4, DOSSIER_MAX_IMAGES)) {
    found.push(`dossier: screenshots/ holds ${shots.length} images (want 3 or 4)`);
  }
  for (const name of shots) {
    const size = lstatSync(join(dir, 'screenshots', name)).size;
    if (size > Math.min(262144, DOSSIER_MAX_BYTES)) {
      found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
    }
  }
  return found.length > 0 ? found : ['dossier: buildDossier refused this entry'];
}
