// Turbo Turf Soccer — the program that hands the game in to make.fun.
//
// The game itself is the static site under game/ (open game/index.html in a
// browser and play; no build step, no network). This program copies game/
// and screenshots/ into the output directory and writes dossier.json there
// with the vendored buildDossier, exactly as the scorer will recompute it.
//
//   node main.ts                       # writes to /output
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Exits non-zero, with the refusal on stderr, when the entry breaks one of
// the scorer's caps, so a bad hand-in is caught locally rather than graded.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer grades with: the byte cap shapes dossier.json, the
// rest only refuse entries the scorer itself would refuse, so mirroring
// them here fails loudly at hand-in time instead of at grading time.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outDir, 'game'), { recursive: true });
  if (existsSync(join(repoDir, 'screenshots'))) {
    cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`handed in: game/ + screenshots/ copied, dossier.json written to ${outDir}`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the dossier was refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
