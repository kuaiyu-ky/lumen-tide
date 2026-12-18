// Lumen Tide hand-in program (Node 22, standard library only).
//
// The game is the static site under game/ beside this file: index.html plus
// ES modules and one stylesheet, no build step and no network requests.
// This program copies game/ and screenshots/ to /output (MAKEFUN_OUTPUT_DIR
// stands in for /output outside the grader) and writes /output/dossier.json
// with buildDossier from the vendored make.fun library, under the same caps
// the gate scorer applies. Both runs write identical bytes: copying is
// order-independent and the dossier is a pure function of the two folders.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps: dossier text budget, at most 4 screenshots of 256 KiB,
// and game/ held to 993 entries / 48 MiB / 1000-byte paths so the whole of
// /output stays inside the platform's own limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`lumen-tide: wrote ${join(out, 'dossier.json')} (${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`lumen-tide: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
