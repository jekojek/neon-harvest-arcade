// NEON HARVEST — entrypoint (Node 22, standard library only).
// The program hands the game in: it copies this directory's game/ and
// screenshots/ to /output and writes /output/dossier.json with the vendored
// make.fun library, exactly as the kit asks. Run it outside the grader with
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It runs twice in the grader and both runs must write the same bytes:
// copying files and building the dossier are both deterministic, so they do.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// The game: plain static files, and the screenshots that show it.
if (!existsSync(join(here, 'game', 'index.html'))) fail('game/index.html is missing');
if (!existsSync(join(here, 'screenshots'))) fail('screenshots/ is missing');
const shots = readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.'));
if (shots.length < 3 || shots.length > 4) fail(`screenshots/ holds ${shots.length} images, need 3 or 4`);
for (const name of shots) {
  if (statSync(join(here, 'screenshots', name)).size > 262144) {
    fail(`screenshots/${name} is over 256 KiB`);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    }),
  );
} catch (err) {
  if (err instanceof DossierError) fail(`no dossier.json written: ${err.message}`);
  throw err;
}

console.log(`NEON HARVEST handed in: ${shots.length} screenshots, dossier written to ${out}/dossier.json`);
