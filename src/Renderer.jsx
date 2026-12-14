import React from 'react';
import {
  AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile,
  useCurrentFrame, useVideoConfig,
} from 'remotion';
import { SHOTS, CAPTIONS, TITLE, WIDTH, HEIGHT } from './episode';
import { IMAGES, IMAGE_NAMES, AUDIO_NAMES } from './available-media';
import { handheld, Fog, Grain, super8, LightLeak, CompassNeedle, wobble } from './effects';

const COLOR = {
  black: '#000000',
  line: '#243134',
  text: '#E6EDEC',
  dim: '#8C9FA1',
  accent: '#E8A33D',
};

const BODY = '"Segoe UI", -apple-system, Roboto, Helvetica, Arial, sans-serif';
const DISPLAY = '"Arial Black", "Segoe UI", Impact, sans-serif';

// --- camera moves ----------------------------------------------------------
function camera(kind, progress, zoom = 1.12) {
  const to = (a, b) => a + (b - a) * progress;
  switch (kind) {
    case 'push':     return { scale: to(1.02, zoom), x: 0, y: to(0, -1.2) };
    case 'slowPush': return { scale: to(1.0, zoom), x: 0, y: 0 };
    case 'pull':     return { scale: to(zoom + 0.06, 1.02), x: 0, y: 0 };
    case 'left':     return { scale: 1.14, x: to(3.5, -3.5), y: 0 };
    case 'right':    return { scale: 1.14, x: to(-3.5, 3.5), y: 0 };
    case 'dive':     return { scale: to(1.0, 1.22), x: 0, y: to(1.5, -1.5) };
    default:         return { scale: 1.0, x: 0, y: 0 };
  }
}

// --- image box -------------------------------------------------------------
// Sizes the image to cover the frame and gives overlays a coordinate space
// that belongs to the IMAGE. That is why the compass pivot stays put when you
// swap in a picture with different dimensions.
function Plate({ image, children }) {
  const info = IMAGES[image];
  if (!info) return null;
  const scale = Math.max(WIDTH / info.w, HEIGHT / info.h);
  const w = info.w * scale;
  const h = info.h * scale;
  return (
    <div style={{ position: 'absolute', left: (WIDTH - w) / 2, top: (HEIGHT - h) / 2, width: w, height: h }}>
      <Img src={staticFile('episode01/' + image)} style={{ width: '100%', height: '100%' }} />
      {children ? children({ w, h }) : null}
    </div>
  );
}

// --- placeholder -----------------------------------------------------------
// Shown until a matching image exists. Keeps the camera move and the timing,
// so an episode can be cut and judged before any art is made.
function Placeholder({ shot }) {
  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(170deg, #162124 0%, #0B1012 55%, #080C0E 100%)',
        alignItems: 'center', justifyContent: 'center', padding: 110,
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: 820 }}>
        <div style={{ fontFamily: DISPLAY, fontSize: 210, lineHeight: 1, color: COLOR.line, letterSpacing: '-0.04em' }}>
          {shot.id}
        </div>
        <div style={{ fontFamily: BODY, fontSize: 25, letterSpacing: '0.34em', textTransform: 'uppercase', color: COLOR.accent, marginTop: 34 }}>
          No image yet
        </div>
        <div style={{ width: 150, height: 1, background: COLOR.line, margin: '42px auto' }} />
        <div style={{ fontFamily: BODY, fontSize: 36, lineHeight: 1.5, color: COLOR.dim }}>{shot.note}</div>
      </div>
    </AbsoluteFill>
  );
}

// --- one shot --------------------------------------------------------------
function Shot({ shot, grain }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fx = shot.effect || {};

  const progress = interpolate(frame, [0, shot.length], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const { scale, x, y } = camera(shot.move, progress, shot.zoom);

  const fadeFrames = shot.hardCut ? 1 : 8;
  const fadeIn = interpolate(frame, [0, fadeFrames], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  const hasImage = shot.image && IMAGE_NAMES.includes(shot.image);
  const hasSplit = shot.split && IMAGE_NAMES.includes(shot.split);

  const shake = handheld(fx.handheld, frame);

  // three half-second flashes
  let flashOpacity = 1;
  if (shot.flashes) {
    const t = frame / fps;
    flashOpacity = (t < 0.5 || (t >= 1.0 && t < 1.5) || (t >= 2.0 && t < 2.5)) ? 1 : 0;
  }

  const film = fx.super8 ? super8(frame) : { jitter: { x: 0, y: 0, tilt: 0 }, exposure: 1 };
  const glow = fx.screenGlow ? 0.5 + wobble(frame, 0.9, 1.4) * 0.5 : 0;

  const toBlack = shot.titleCard
    ? interpolate(frame, [shot.length - 36, shot.length - 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 0;

  let content;
  if (shot.black) {
    content = <AbsoluteFill style={{ background: COLOR.black }} />;
  } else if (shot.split) {
    content = (
      <AbsoluteFill style={{ background: COLOR.black, display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          {hasImage
            ? <Img src={staticFile('episode01/' + shot.image)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <Placeholder shot={{ id: shot.id + 'a', note: 'Top half of the split.' }} />}
        </div>
        <div style={{ height: 3, background: COLOR.accent, opacity: 0.55 }} />
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          {hasSplit
            ? <Img src={staticFile('episode01/' + shot.split)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <Placeholder shot={{ id: shot.id + 'b', note: 'Bottom half of the split.' }} />}
        </div>
      </AbsoluteFill>
    );
  } else if (hasImage) {
    content = (
      <AbsoluteFill
        style={{
          transform:
            `scale(${scale * (fx.super8 ? 1.04 : 1)}) ` +
            `translate(${x + shake.x + film.jitter.x}%, ${y + shake.y + film.jitter.y}%) ` +
            `rotate(${shake.tilt + film.jitter.tilt}deg)`,
          opacity: flashOpacity,
          filter: fx.super8 ? `brightness(${film.exposure}) saturate(1.25)` : undefined,
        }}
      >
        <Plate image={shot.image}>
          {({ w }) =>
            fx.compass ? (
              <div style={{ position: 'absolute', left: `${fx.compass.x * 100}%`, top: `${fx.compass.y * 100}%`, width: 0, height: 0 }}>
                <CompassNeedle f={frame} length={fx.compass.length * w} tilt={fx.compass.tilt} />
              </div>
            ) : null
          }
        </Plate>
        {fx.fog ? <Fog f={frame} strength={fx.fog} /> : null}
      </AbsoluteFill>
    );
  } else {
    content = (
      <AbsoluteFill style={{ transform: `scale(${scale}) translate(${x + shake.x}%, ${y + shake.y}%)` }}>
        <Placeholder shot={shot} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: COLOR.black, opacity: fadeIn }}>
      {content}

      {fx.super8 ? <LightLeak f={frame} /> : null}

      {fx.screenGlow ? (
        <AbsoluteFill
          style={{
            pointerEvents: 'none', mixBlendMode: 'screen', opacity: 0.1 + glow * 0.08,
            background: 'radial-gradient(42% 24% at 62% 62%, rgba(96,164,228,0.9) 0%, rgba(96,164,228,0) 70%)',
          }}
        />
      ) : null}

      {/* vignette and a cold wash: what keeps every shot in one world */}
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.62) 100%)',
          pointerEvents: 'none',
        }}
      />
      <AbsoluteFill style={{ background: 'rgba(24,52,56,0.13)', mixBlendMode: 'multiply', pointerEvents: 'none' }} />

      {shot.titleCard && (
        <AbsoluteFill style={{ background: COLOR.black, opacity: toBlack, alignItems: 'center', justifyContent: 'center' }}>
          <div
            style={{
              fontFamily: DISPLAY, fontSize: 126, color: COLOR.text,
              letterSpacing: '0.04em', lineHeight: 0.92, textAlign: 'center',
              opacity: interpolate(frame, [shot.length - 26, shot.length - 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
            }}
          >
            {TITLE.line1}<br /><span style={{ color: COLOR.accent }}>{TITLE.line2}</span>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}

// --- captions --------------------------------------------------------------
const CAPTION_STYLE = {
  voice: { fontFamily: BODY, fontWeight: 600, fontSize: 52, lineHeight: 1.34, color: '#FFFFFF' },
  // a sound the muted viewer cannot hear, so it has to look different from speech
  sound: { fontFamily: BODY, fontWeight: 600, fontSize: 44, lineHeight: 1.3, color: COLOR.accent, fontStyle: 'italic', letterSpacing: '0.02em' },
  close: { fontFamily: BODY, fontWeight: 600, fontSize: 56, lineHeight: 1.3, color: '#FFFFFF', letterSpacing: '0.01em' },
};

function Captions() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {CAPTIONS.map((c, i) => {
        if (frame < c.start - 8 || frame > c.end + 8) return null;
        const opacity = interpolate(
          frame,
          [c.start - 6, c.start + 4, c.end - 5, c.end + 5],
          [0, 1, 1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        const closing = c.kind === 'close';
        return (
          <AbsoluteFill
            key={i}
            style={{
              justifyContent: closing ? 'center' : 'flex-end',
              alignItems: 'center',
              padding: closing ? '0 96px' : '0 86px 230px',
              opacity,
            }}
          >
            <div
              style={{
                ...CAPTION_STYLE[c.kind],
                textAlign: 'center',
                textShadow: '0 3px 28px rgba(0,0,0,0.96), 0 1px 4px rgba(0,0,0,0.92)',
                transform: closing ? 'translateY(340px)' : undefined,
              }}
            >
              {c.text}
            </div>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
}

// --- episode ---------------------------------------------------------------
// `grain` comes in as a prop so drafts can skip the most expensive effect:
//     npm run draft
export function Episode({ grain = true }) {
  const frame = useCurrentFrame();
  const voiceCaptions = CAPTIONS.filter((c) => c.kind === 'voice');

  return (
    <AbsoluteFill style={{ background: COLOR.black }}>
      {AUDIO_NAMES.includes('drone.wav') ? <Audio src={staticFile('audio/drone.wav')} /> : null}

      {/* Each voice line starts on its own caption frame. Drop a file in and
          it joins the mix; no timing to re-enter. */}
      {voiceCaptions.map((c, i) => {
        const file = AUDIO_NAMES.find((n) => n.startsWith(`voice-${i + 1}.`));
        if (!file) return null;
        return (
          <Sequence key={file} from={c.start} name={`Voice ${i + 1}`}>
            <Audio src={staticFile('audio/' + file)} />
          </Sequence>
        );
      })}

      {SHOTS.map((shot) => (
        <Sequence key={shot.id} from={shot.start} durationInFrames={shot.length} name={'Shot ' + shot.id}>
          <Shot shot={shot} />
        </Sequence>
      ))}

      <Captions />
      {grain ? <Grain f={frame} strength={0.075} /> : null}
    </AbsoluteFill>
  );
}
