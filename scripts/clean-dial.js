// Blurs out whatever is already drawn in the middle of a dial.
//
//   node scripts/clean-dial.js media/episode01/04.png
//
// The problem it solves: you want to animate a compass needle, but the photo
// already has one, frozen. Drawing on top leaves the original showing through
// as a ghost. This softens the middle of the dial so only your needle reads,
// while the rim, the markings and the lighting stay sharp.
//
// It writes <name>-clean.png and leaves the original alone. Point your shot at
// the cleaned file once you are happy with it.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// The dial's position in the image, as fractions. Measure yours with:
//   node scripts/find-grid.js <image> --ruler
// The dial is usually an ellipse, not a circle, because the face is tilted.
const CENTER_X = 0.515;
const CENTER_Y = 0.437;
const RADIUS_X = 0.165;
const RADIUS_Y = 0.098;
const FEATHER = 0.35;  // 0 = hard edge, 1 = very soft
const STRENGTH = 0.32; // blur radius as a fraction of the dial's width

const source = process.argv[2];
if (!source) {
  console.error('usage: node scripts/clean-dial.js <image>');
  process.exit(1);
}

const img = sharp(source);
const meta = await img.metadata();
const W = meta.width, H = meta.height;

const cx = CENTER_X * W, cy = CENTER_Y * H;
const rx = RADIUS_X * W, ry = RADIUS_Y * H;

const sharpPixels = await img.clone().removeAlpha().raw().toBuffer();
const blurPixels = await img.clone().removeAlpha().blur(Math.max(1, rx * STRENGTH)).raw().toBuffer();

// Blend the two using an elliptical, feathered mask.
const out = Buffer.from(sharpPixels);
for (let y = 0; y < H; y++) {
  const dy = (y - cy) / ry;
  if (Math.abs(dy) > 1 + FEATHER) continue;
  for (let x = 0; x < W; x++) {
    const dx = (x - cx) / rx;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > 1 + FEATHER) continue;
    // 1 in the middle, easing to 0 at the feathered edge
    let k = d <= 1 - FEATHER ? 1 : 1 - (d - (1 - FEATHER)) / (2 * FEATHER);
    k = Math.max(0, Math.min(1, k));
    k = k * k * (3 - 2 * k);
    const i = (y * W + x) * 3;
    for (let c = 0; c < 3; c++) {
      out[i + c] = Math.round(sharpPixels[i + c] * (1 - k) + blurPixels[i + c] * k);
    }
  }
}

const target = source.replace(/\.(png|jpe?g|webp)$/i, '') + '-clean.png';
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toFile(target);

console.log(`wrote ${path.basename(target)}  (${W}x${H})`);
console.log(`dial at ${(CENTER_X * 100).toFixed(1)}% , ${(CENTER_Y * 100).toFixed(1)}%`);
console.log('If the old needle still shows, raise STRENGTH at the top of this file.');
