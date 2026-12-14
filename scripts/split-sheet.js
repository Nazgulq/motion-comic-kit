// Cuts a contact sheet into separate frames.
//
// Image tools hand back a grid of variations in one file. This cuts it apart
// and scales each panel to the episode's height.
//
//   node scripts/find-grid.js sheet.png     measure it
//   (paste the printed PANELS array below)
//   node scripts/split-sheet.js sheet.png   cut it
//
// A word of warning: a panel inside a 1024-wide sheet is only ~340px across.
// Upscaling to 1080 will not invent detail. Use a sheet to choose, then
// re-generate the ones you kept at full size.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { HEIGHT } from '../src/episode.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = process.argv[2];

if (!source) {
  console.error('usage: node scripts/split-sheet.js <contact-sheet.png>');
  console.error('run find-grid.js first and paste its output into PANELS');
  process.exit(1);
}

// Replace this with the output of find-grid.js, then rename each panel to the
// shot id you want it to fill.
const PANELS = [
  { name: '02.png', x: 1,   y: 1,   w: 336, h: 496 },
  { name: '03.png', x: 343, y: 1,   w: 336, h: 496 },
  { name: '04.png', x: 684, y: 1,   w: 339, h: 496 },
  { name: '05.png', x: 1,   y: 502, w: 336, h: 493 },
  { name: '07.png', x: 343, y: 502, w: 336, h: 493 },
  { name: '08.png', x: 684, y: 502, w: 339, h: 493 },
];

const outDir = path.join(here, '..', 'media', 'episode01');
fs.mkdirSync(outDir, { recursive: true });

const meta = await sharp(source).metadata();
console.log(`sheet ${meta.width}x${meta.height} -> ${PANELS.length} panels\n`);

for (const p of PANELS) {
  if (p.x + p.w > meta.width || p.y + p.h > meta.height) {
    console.log(`skip ${p.name}: rectangle falls outside the sheet`);
    continue;
  }
  const target = path.join(outDir, p.name);
  await sharp(source)
    .extract({ left: p.x, top: p.y, width: p.w, height: p.h })
    .resize({ height: HEIGHT, kernel: 'lanczos3' })
    .png()
    .toFile(target);
  const scale = (HEIGHT / p.h).toFixed(1);
  console.log(`${p.name.padEnd(10)} ${p.w}x${p.h}  upscaled ${scale}x`);
}

console.log('\nwrote to media/episode01/ -- run: npm run render');
