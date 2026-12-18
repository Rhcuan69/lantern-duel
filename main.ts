// Lantern Duel — Ember & Tide: entry program for make.fun's best-card-game bounty.
// The game itself is plain static files under game/ (index.html + ES modules, no
// build step, no network). This program hands it in: it copies game/ and
// screenshots/ beside this file into the output directory (/output in the
// grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json there with the
// vendored make.fun library, refusing anything over the scorer's caps.
//
// Play locally:  node serve.ts        then open http://localhost:8080
// Hand in:       MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots of 256 KiB, game/ at most 993
// entries and 48 MiB with paths of at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(out, caps);
if (dossier.length > 1572864) {
  throw new Error(`dossier.json is ${dossier.length} bytes, over the 1.5 MiB gate cap`);
}
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`Lantern Duel handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${out}`);
