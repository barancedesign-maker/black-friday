// Black Friday Deal Finder — hand-in program (Node 22, standard library only).
//
// The finder itself is a plain static site in app/ (no build step, nothing it
// shows loads over the network). This program hands it in: it copies app/ and
// screenshots/ from beside this file into the output directory and writes
// dossier.json there with the vendored make.fun library, so the judge reads
// exactly the bytes this entry ships.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// The caps mirror the scorer's own gate, so an entry the scorer would refuse
// is refused here first instead of at judging time.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly before copying anything if the entry is incomplete: a site
// without its index page, or a hand-in without screenshots, would only be
// refused later by the scorer.
function preflight(): number {
  if (!existsSync(join(here, 'app', 'index.html'))) {
    throw new Error('app/index.html is missing — the site must sit beside main.ts');
  }
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((f) => /\.(png|jpe?g)$/i.test(f))
    : [];
  if (shots.length === 0) {
    throw new Error('screenshots/ holds no PNG or JPEG — take the shots listed in shots.json first');
  }
  return shots.length;
}

const shotCount = preflight();

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

writeFileSync(join(out, 'dossier.json'), buildDossier(out, DOSSIER_CAPS));
console.log(`handed in: app/ + ${shotCount} screenshot(s) + dossier.json -> ${out}`);
