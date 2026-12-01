// ORE STORM — main.ts (the entrypoint, Node 22, standard library only).
// What it does: copy this repo's game/ and screenshots/ into /output and
// write /output/dossier.json with the vendored make.fun dossier builder.
// Run it exactly as the grader does — no arguments, twice — and both runs
// must write identical bytes. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The page the browser opens must be there, or nothing downstream makes sense.
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  console.error('ORE STORM: game/index.html is missing — nothing to hand in');
  process.exitCode = 1;
  process.exit(1);
}

// Fresh output directory, then the two trees the dossier is built from.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The dossier caps mirror the gate: text budget, at most 4 screenshots of
// at most 256 KiB, game/ at most 993 entries / 48 MiB, paths at most 1,000
// bytes. Anything over a cap refuses here, before the entry is ever sent.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`ORE STORM: dossier written (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`ORE STORM: dossier refused — ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
