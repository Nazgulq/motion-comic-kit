// ---------------------------------------------------------------------------
// THE EPISODE FILE
//
// This is the only file you normally edit. It holds the whole episode: how
// long each shot runs, how the camera moves over it, which effects are on,
// and what the captions say.
//
// The frames below are a feature tour, not a story. Replace them with your
// own shots. Every shot renders a numbered placeholder card until you drop a
// matching image into media/episode01/, so you can time the whole episode
// before a single picture exists.
// ---------------------------------------------------------------------------

export const FPS = 30;
export const DURATION_SECONDS = 24;
export const TOTAL_FRAMES = DURATION_SECONDS * FPS;

// Vertical by default. 1080x1920 is what Reels, Shorts and TikTok want.
export const WIDTH = 1080;
export const HEIGHT = 1920;

const s = (seconds) => Math.round(seconds * FPS);

// --- shots -----------------------------------------------------------------
//
// move:   'push' | 'pull' | 'left' | 'right' | 'dive' | 'slowPush' | 'none'
// zoom:   how far 'push' / 'slowPush' / 'pull' travel (default 1.12)
// effect:
//   handheld: 'run' | 'breath'    camera shake
//   fog: 0..1                     drifting fog layers
//   super8: true                  gate weave, flicker, light leak
//   screenGlow: true              flickering cold light on the subject
//   compass: { x, y, length, tilt }
//        Draws a spinning needle over a photographed dial. x and y are the
//        pivot as a fraction of the IMAGE (not the frame), length is the
//        needle as a fraction of image width, tilt is how far the dial is
//        turned away from the camera in degrees. Measure yours with
//        `npm run find-grid` -- it prints a measuring grid over any image.
//   hardCut: true                 skip the 8-frame fade in
//   split: 'second-image.png'     stack two images, one above the other
//   black: true                   no image at all
//   titleCard: true               fade to black and show the series title

export const SHOTS = [
  {
    id: '01', start: s(0), length: s(2), black: true, move: 'none',
    note: 'Black screen. The drone rises out of silence.',
  },
  {
    id: '02', start: s(2), length: s(3), image: '02.png', move: 'dive',
    effect: { handheld: 'run' },
    note: 'Dive in with a running camera. Hardest shake preset.',
  },
  {
    id: '03', start: s(5), length: s(3), image: '03.png', move: 'left',
    effect: { handheld: 'run' },
    note: 'Pan left across the frame while the camera still shakes.',
  },
  {
    id: '04', start: s(8), length: s(3.5), image: '04.png', move: 'push',
    effect: {
      handheld: 'breath',
      compass: { x: 0.515, y: 0.437, length: 0.255, tilt: 34 },
    },
    note: 'A still photo of a dial, with a needle animated on top of it.',
  },
  {
    id: '05', start: s(11.5), length: s(3), image: '05.png', move: 'pull',
    effect: { fog: 1 },
    note: 'Pull back through two layers of drifting fog.',
  },
  {
    id: '06', start: s(14.5), length: s(3.5), image: '05.png', move: 'slowPush', zoom: 1.25,
    // No shake on purpose. When every shot moves, nothing reads as still.
    effect: { fog: 0.75 },
    note: 'Same image, held almost motionless. Stillness as an effect.',
  },
  {
    id: '07', start: s(18), length: s(2.5), image: '08.png', move: 'none', flashes: true,
    effect: { super8: true },
    note: 'Three half-second flashes with an 8 mm look. Memory, not present.',
  },
  {
    id: '08', start: s(20.5), length: s(1.5), image: '09.png', split: '09b.png', move: 'none',
    note: 'Two images stacked, for comparing one thing against another.',
  },
  {
    id: '09', start: s(22), length: s(2), image: '11.png', move: 'slowPush', zoom: 1.4,
    titleCard: true,
    effect: { handheld: 'breath', screenGlow: true },
    note: 'Slow push into the final frame, then the title card.',
  },
];

// --- captions --------------------------------------------------------------
//
// Captions run on their own timeline, not on shot boundaries, so one line can
// carry across a cut.
//
// kind 'voice'  Spoken narration. If media/audio/voice-N.wav exists, the Nth
//               'voice' caption plays it at exactly this frame.
// kind 'sound'  Something heard but not seen. Half of short-form video is
//               watched muted; if a beat lives in the audio, it needs a line.
// kind 'close'  The closing question, centred under the title card.
//
// One rule worth keeping: narration should never describe what is already on
// screen. It should say the thing the picture cannot.

export const CAPTIONS = [
  { start: s(0.35), end: s(3.20), kind: 'voice', text: 'Narration starts over black and carries across the cut.' },
  { start: s(5.40), end: s(7.40), kind: 'voice', text: 'A second line, on its own timing.' },
  { start: s(14.80), end: s(17.20), kind: 'sound', text: 'The forest went quiet.' },
  { start: s(20.60), end: s(21.90), kind: 'voice', text: 'One hour. Three hours gone.' },
  { start: s(22.60), end: s(24.0), kind: 'close', text: 'What if your past remembers you?' },
];

export const TITLE = { line1: 'MOTION COMIC', line2: 'KIT' };

// Windows where the sound bed ducks under the narration.
// scripts/make-drone.js reads this same list, so the bed is generated already
// quiet in these spots instead of being compressed afterwards.
export const VOICE_WINDOWS = CAPTIONS
  .filter((c) => c.kind === 'voice')
  .map((c) => [c.start / FPS, c.end / FPS]);

// --- sound bed -------------------------------------------------------------
//
// `npm run sound` synthesises media/audio/drone.wav from this. No samples, no
// downloads: just tones and filtered noise shaped by the envelopes below.
//
// Envelopes are [second, level] points with straight lines between them. Two
// points at almost the same second make a hard cut - that is how the ambience
// below drops out in a fifth of a second at 14.5s.

export const SOUND = {
  // The carrier. 18.7 Hz is below hearing; you feel it rather than hear it.
  // The harmonics are what actually reach a phone speaker.
  carrierHz: 18.7,
  harmonics: [1.0, 0.55, 0.30, 0.16, 0.09],

  // level of the drone over time
  drone: [
    [0, 0], [2, 0.30], [12, 0.30], [14.5, 0.34],
    [15.6, 0.85], [18, 1.0], [20.5, 1.0], [21.9, 0.90],
    [22.0, 0], [24, 0],
  ],

  // wind and distant birds, built from filtered noise
  ambience: [
    [0, 0], [2, 0.22], [14.5, 0.22], [14.7, 0],
    [21.9, 0], [22.1, 0.30], [23, 0.26], [24, 0],
  ],

  // metallic hits, one per memory flash in shot 07
  hits: [18.05, 19.05, 20.05],

  // seconds ranges where a mechanical watch ticks once a second
  tickRanges: [[20.5, 22.0]],

  // single low thud under the title card
  closingThud: 22.0,

  duckTo: 0.45,   // how far the bed drops under narration
  duckRamp: 0.18, // seconds
};
