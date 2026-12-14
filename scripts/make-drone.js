// Synthesises the episode's sound bed from the SOUND block in src/episode.js.
// No samples and no downloads: tones, filtered noise and envelopes.
//
//   npm run sound   ->   media/audio/drone.wav
//
// The bed is written already ducked under the narration windows, so dropping
// voice files in later needs no mixing pass.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOUND, VOICE_WINDOWS, DURATION_SECONDS } from '../src/episode.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const RATE = 44100;
const N = Math.round(RATE * DURATION_SECONDS);

// value of a [second, level] envelope at time t, straight lines between points
function envelope(points, t) {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [t0, v0] = points[i - 1];
    const [t1, v1] = points[i];
    if (t <= t1) {
      const k = t1 === t0 ? 1 : (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * k;
    }
  }
  return points[points.length - 1][1];
}

// how far the bed is pulled down at time t, with a short ramp either side
function duck(t) {
  let level = 1;
  for (const [a, b] of VOICE_WINDOWS) {
    if (t < a - SOUND.duckRamp || t > b + SOUND.duckRamp) continue;
    let k;
    if (t < a) k = (t - (a - SOUND.duckRamp)) / SOUND.duckRamp;
    else if (t > b) k = ((b + SOUND.duckRamp) - t) / SOUND.duckRamp;
    else k = 1;
    level = Math.min(level, 1 - (1 - SOUND.duckTo) * k);
  }
  return level;
}

const data = new Int16Array(N);
const phases = SOUND.harmonics.map(() => 0);
let windLP = 0, tickLP = 0, leafHP = 0, prevNoise = 0;

for (let i = 0; i < N; i++) {
  const t = i / RATE;
  let x = 0;

  // carrier and harmonics, with a very slow swell for unease
  const droneLevel = envelope(SOUND.drone, t);
  if (droneLevel > 0.0001) {
    const swell = 1 + 0.18 * Math.sin(2 * Math.PI * 0.17 * t);
    let sum = 0;
    for (let h = 0; h < SOUND.harmonics.length; h++) {
      phases[h] += (2 * Math.PI * SOUND.carrierHz * (h + 1)) / RATE;
      sum += Math.sin(phases[h]) * SOUND.harmonics[h];
    }
    x += sum * 0.17 * droneLevel * swell;
  }

  // ambience: a low-passed band for wind, a high-passed one for leaves
  const ambLevel = envelope(SOUND.ambience, t);
  if (ambLevel > 0.0001) {
    const n = Math.random() * 2 - 1;
    windLP = windLP + 0.016 * (n - windLP);
    leafHP = 0.86 * (leafHP + n - prevNoise);
    prevNoise = n;
    x += (windLP * 2.6 + leafHP * 0.055) * ambLevel;
  }

  // metallic hits
  for (const at of SOUND.hits) {
    const dt = t - at;
    if (dt >= 0 && dt < 0.5) {
      const decay = Math.exp(-dt * 11);
      x += Math.sin(2 * Math.PI * 2180 * dt) * 0.055 * decay;
      x += Math.sin(2 * Math.PI * 3310 * dt) * 0.030 * decay;
      x += Math.sin(2 * Math.PI * 128 * dt) * 0.090 * decay;
    }
  }

  // one watch tick per second inside the given ranges
  for (const [from, to] of SOUND.tickRanges) {
    if (t >= from && t < to) {
      const dt = t - Math.floor(t);
      if (dt < 0.04) {
        const decay = Math.exp(-dt * 160);
        const n = Math.random() * 2 - 1;
        tickLP = tickLP + 0.45 * (n - tickLP);
        x += tickLP * 0.22 * decay;
        x += Math.sin(2 * Math.PI * 1750 * dt) * 0.05 * decay;
      }
    }
  }

  // closing thud
  const dtv = t - SOUND.closingThud;
  if (dtv >= 0 && dtv < 1.6) {
    const decay = Math.exp(-dtv * 3.4);
    x += Math.sin(2 * Math.PI * 41 * dtv) * 0.34 * decay;
    x += Math.sin(2 * Math.PI * 27 * dtv) * 0.26 * decay;
  }

  x *= duck(t);
  x = Math.tanh(x * 1.15) * 0.82;
  if (t < 0.25) x *= t / 0.25;
  if (t > DURATION_SECONDS - 0.4) x *= Math.max(0, (DURATION_SECONDS - t) / 0.4);

  data[i] = Math.max(-32768, Math.min(32767, Math.round(x * 32767)));
}

// --- write a 16-bit mono wav ----------------------------------------------
const pcm = Buffer.from(data.buffer);
const head = Buffer.alloc(44);
head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVE', 8);
head.write('fmt ', 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20);
head.writeUInt16LE(1, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28);
head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
head.write('data', 36); head.writeUInt32LE(pcm.length, 40);

const target = path.join(here, '..', 'media', 'audio', 'drone.wav');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, Buffer.concat([head, pcm]));

console.log(`drone.wav  ${DURATION_SECONDS}s  ${(pcm.length / 1048576).toFixed(1)} MB`);
console.log('ducked under:', VOICE_WINDOWS.map(([a, b]) => `${a.toFixed(2)}-${b.toFixed(2)}`).join(', ') || '(no voice captions)');
