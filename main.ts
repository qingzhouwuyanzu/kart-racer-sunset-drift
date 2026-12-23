// Sunset Drift GP — hands the game in to make.fun.
// Copies game/ and screenshots/ from beside this file to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json
// with buildDossier from the vendored make.fun library, unchanged.
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text cap, at most 4 screenshots of 256 KiB,
// and the game tree limits that share /output's entry and byte caps.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  // Fail loudly on a missing game tree: without it the dossier would be
  // refused downstream with a less obvious message, and there is nothing
  // playable to hand in anyway.
  if (!existsSync(join(here, 'game', 'index.html'))) {
    throw new Error(`main.ts: game/index.html not found beside main.ts (${here})`);
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  } else {
    // Screenshots are optional for the copy step but expected by the
    // dossier caps above; warn so an empty screenshots/ in the output
    // is not mistaken for a successful hand-in.
    console.warn('main.ts: no screenshots/ beside main.ts; dossier will have none.');
  }
}

copyEntry();
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Sunset Drift GP: wrote dossier.json (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; locally this is where you
  // read why (too many screenshots, one over the size cap, and so on)
  // before submitting, since the grader keeps a run's output from you.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error('Check game/ and screenshots/ against the kit RULES caps and re-run.');
  process.exitCode = 1;
}
