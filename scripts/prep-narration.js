// Trims and levels narration recordings.
//
// Put your voice clips in media/audio as voice-1.wav, voice-2.wav, ... in the
// order the 'voice' captions appear in src/episode.js, then run:
//
//   npm run narration
//
// It trims the silence at both ends, brings every clip to the same peak and
// fades the edges so cuts do not click. Originals move to media/audio/raw/.
//
// Why this exists: the ffmpeg that ships inside Remotion is built without
// filters, so silenceremove and loudnorm are unavailable. Rather than ask you
// to install a second ffmpeg, the processing is done here by hand. Only
// uncompressed 16-bit wav is handled - export wav from your voice tool.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const audioDir = path.join(here, '..', 'media', 'audio');
const rawDir = path.join(audioDir, 'raw');

const THRESHOLD = 0.012; // below this counts as silence
const KEEP = 0.05;       // seconds of room tone kept at each end
const TARGET_PEAK = 0.52;
const FADE = 0.008;

function readWav(file) {
  const buf = fs.readFileSync(file);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('not a RIFF/WAVE file');
  }
  let pos = 12, fmt = null, data = null;
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);
    const body = pos + 8;
    if (id === 'fmt ') {
      fmt = {
        format: buf.readUInt16LE(body),
        channels: buf.readUInt16LE(body + 2),
        rate: buf.readUInt32LE(body + 4),
        bits: buf.readUInt16LE(body + 14),
      };
    } else if (id === 'data') {
      data = buf.subarray(body, body + size);
    }
    pos = body + size + (size % 2);
  }
  if (!fmt || !data) throw new Error('missing fmt or data chunk');
  if (fmt.format !== 1 || fmt.bits !== 16) throw new Error(`need uncompressed 16-bit wav (got format ${fmt.format}, ${fmt.bits}-bit)`);

  // mix down to mono
  const frames = Math.floor(data.length / 2 / fmt.channels);
  const mono = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (let c = 0; c < fmt.channels; c++) sum += data.readInt16LE((i * fmt.channels + c) * 2);
    mono[i] = sum / fmt.channels / 32768;
  }
  return { rate: fmt.rate, samples: mono };
}

function writeWav(file, rate, samples) {
  const pcm = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), i * 2);
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVE', 8);
  head.write('fmt ', 12); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22); head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 2, 28);
  head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(file, Buffer.concat([head, pcm]));
}

const files = fs.existsSync(audioDir)
  ? fs.readdirSync(audioDir).filter((f) => /^voice-\d+\.wav$/i.test(f)).sort()
  : [];

if (!files.length) {
  console.log('no voice-N.wav files in media/audio/');
  console.log('export your narration as wav and name the clips voice-1.wav, voice-2.wav, ...');
  process.exit(0);
}

fs.mkdirSync(rawDir, { recursive: true });
const lengths = [];

for (const name of files) {
  const src = path.join(audioDir, name);
  let audio;
  try {
    audio = readWav(src);
  } catch (err) {
    console.log(`${name}: skipped (${err.message})`);
    continue;
  }
  const { rate, samples } = audio;

  let first = 0, last = samples.length - 1;
  while (first < samples.length && Math.abs(samples[first]) < THRESHOLD) first++;
  while (last > first && Math.abs(samples[last]) < THRESHOLD) last--;
  if (first >= last) { console.log(`${name}: skipped (silent)`); continue; }

  const pad = Math.round(KEEP * rate);
  first = Math.max(0, first - pad);
  last = Math.min(samples.length - 1, last + pad);
  const cut = samples.slice(first, last + 1);

  let peak = 0;
  for (const v of cut) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? TARGET_PEAK / peak : 1;

  const fade = Math.round(FADE * rate);
  for (let i = 0; i < cut.length; i++) {
    let v = cut[i] * gain;
    if (i < fade) v *= i / fade;
    if (i > cut.length - fade) v *= (cut.length - i) / fade;
    cut[i] = v;
  }

  fs.renameSync(src, path.join(rawDir, name));
  writeWav(path.join(audioDir, name), rate, cut);

  const seconds = cut.length / rate;
  lengths.push({ name, seconds });
  console.log(`${name.padEnd(14)} ${seconds.toFixed(2)}s   gain x${gain.toFixed(2)}`);
}

if (lengths.length) {
  console.log('\nCheck these against your caption windows in src/episode.js.');
  console.log('A clip longer than its window keeps playing while the caption is gone,');
  console.log('which is the single easiest way to make an episode feel broken.');
}
