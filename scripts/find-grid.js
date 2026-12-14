// Two jobs, both about measuring an image.
//
//   node scripts/find-grid.js sheet.png
//       Finds the dark separator lines in a contact sheet and prints the
//       panel rectangles, ready to paste into split-sheet.js.
//
//   node scripts/find-grid.js photo.png --ruler
//       Writes photo.ruler.png with a percentage grid drawn over it. Use it
//       to read off a dial's centre for the compass overlay, or any other
//       position you need as a fraction of the image.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const source = process.argv[2];
const rulerMode = process.argv.includes('--ruler');

if (!source) {
  console.error('usage: node scripts/find-grid.js <image> [--ruler]');
  process.exit(1);
}

// --- ruler ----------------------------------------------------------------
async function drawRuler() {
  const WIDTH = 520;
  const meta = await sharp(source).metadata();
  const height = Math.round(WIDTH * meta.height / meta.width);
  const base = await sharp(source).resize(WIDTH, height).toBuffer();

  let svg = `<svg width="${WIDTH}" height="${height}">`;
  for (let p = 0; p <= 100; p += 5) {
    const x = Math.round(WIDTH * p / 100);
    const y = Math.round(height * p / 100);
    const weight = p % 25 === 0 ? 1.4 : 0.6;
    svg += `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="#00ff88" stroke-width="${weight}" opacity="0.8"/>`;
    svg += `<line x1="0" y1="${y}" x2="${WIDTH}" y2="${y}" stroke="#ff3366" stroke-width="${weight}" opacity="0.8"/>`;
    if (p % 10 === 0) {
      svg += `<text x="${x + 2}" y="12" fill="#00ff88" font-size="11" font-family="monospace">${p}</text>`;
      svg += `<text x="3" y="${y - 3}" fill="#ff3366" font-size="11" font-family="monospace">${p}</text>`;
    }
  }
  svg += '</svg>';

  const target = source.replace(/\.(png|jpe?g|webp)$/i, '') + '.ruler.png';
  await sharp(base).composite([{ input: Buffer.from(svg) }]).png().toFile(target);
  console.log('wrote', path.basename(target));
  console.log('green = x %, red = y %. Read the position you need as fractions.');
}

// --- separator detection --------------------------------------------------
async function findPanels() {
  const { data, info } = await sharp(source).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;

  const rowMean = new Float64Array(H);
  for (let y = 0; y < H; y++) {
    let sum = 0;
    for (let x = 0; x < W; x++) sum += data[y * W + x];
    rowMean[y] = sum / W;
  }

  // group runs of dark lines, ignoring anything thick enough to be content
  const runs = (series, limit, maxThickness = 30) => {
    const out = [];
    let start = -1;
    for (let i = 0; i < series.length; i++) {
      if (series[i] < limit) {
        if (start < 0) start = i;
      } else if (start >= 0) {
        out.push([start, i - 1]);
        start = -1;
      }
    }
    if (start >= 0) out.push([start, series.length - 1]);
    return out.filter(([a, b]) => b - a < maxThickness);
  };

  const darkest = Math.min(...rowMean);
  const hBars = runs(rowMean, darkest + 10);

  // turn the horizontal separators into bands of content
  const bands = [];
  let top = 0;
  for (const [a, b] of hBars) {
    if (a - top > H * 0.05) bands.push([top, a - 1]);
    top = b + 1;
  }
  if (H - top > H * 0.05) bands.push([top, H - 1]);

  console.log(`image ${W}x${H}`);
  console.log(`horizontal separators: ${JSON.stringify(hBars)}`);
  console.log('\npanels (paste into scripts/split-sheet.js):\n');
  console.log('const PANELS = [');

  let n = 1;
  for (const [y0, y1] of bands) {
    // look for vertical separators inside this band only - rows can differ
    const colMean = new Float64Array(W);
    for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let y = y0; y <= y1; y++) sum += data[y * W + x];
      colMean[x] = sum / (y1 - y0 + 1);
    }
    const vBars = runs(colMean, Math.min(...colMean) + 10);

    const cols = [];
    let left = 0;
    for (const [a, b] of vBars) {
      if (a - left > W * 0.05) cols.push([left, a - 1]);
      left = b + 1;
    }
    if (W - left > W * 0.05) cols.push([left, W - 1]);

    for (const [x0, x1] of cols) {
      const name = String(n).padStart(2, '0');
      console.log(`  { name: '${name}.png', x: ${x0 + 1}, y: ${y0 + 1}, w: ${x1 - x0 - 1}, h: ${y1 - y0 - 1} },`);
      n++;
    }
  }
  console.log('];');
  console.log(`\n${n - 1} panels found. Rename them to match your shot ids.`);
}

if (rulerMode) await drawRuler();
else await findPanels();
