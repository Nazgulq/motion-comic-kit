import React from 'react';
import { AbsoluteFill } from 'remotion';

// --- deterministic smooth noise ------------------------------------------
// Same frame always yields the same value, so renders are reproducible.
export function wobble(f, speed, phase) {
  return (
    Math.sin(f * speed + phase) * 0.6 +
    Math.sin(f * speed * 2.37 + phase * 1.7) * 0.28 +
    Math.sin(f * speed * 4.11 + phase * 2.9) * 0.12
  );
}

// --- handheld camera -----------------------------------------------------
// 'run'     rhythmic and hard, locked to a footfall cycle
// 'breath'  slow sway for a character who is standing still
export function handheld(kind, f) {
  if (kind === 'run') {
    const step = Math.sin(f * 0.62) * Math.sin(f * 0.31);
    return {
      x: wobble(f, 0.33, 0) * 0.85 + step * 0.4,
      y: wobble(f, 0.41, 1.9) * 0.75 + Math.abs(Math.sin(f * 0.62)) * 0.5,
      tilt: wobble(f, 0.27, 4.2) * 0.45,
    };
  }
  if (kind === 'breath') {
    return {
      x: wobble(f, 0.055, 0.5) * 0.28,
      y: wobble(f, 0.047, 2.2) * 0.34,
      tilt: wobble(f, 0.038, 1.1) * 0.12,
    };
  }
  return { x: 0, y: 0, tilt: 0 };
}

// --- drifting fog --------------------------------------------------------
// Two layers moving at different speeds. This is what turns one flat still
// into something with depth: the near layer slides faster than the far one.
export function Fog({ f, strength = 1 }) {
  const layer = (speed, scale, opacity, phase) => {
    const slide = ((f * speed) % 160) - 80;
    const rise = wobble(f, 0.012, phase) * 2.5;
    return {
      position: 'absolute',
      inset: '-25%',
      transform: `translate(${slide}px, ${rise}%) scale(${scale})`,
      background:
        'radial-gradient(60% 34% at 22% 58%, rgba(196,214,216,0.30) 0%, rgba(196,214,216,0) 62%),' +
        'radial-gradient(52% 28% at 68% 44%, rgba(176,198,202,0.26) 0%, rgba(176,198,202,0) 60%),' +
        'radial-gradient(74% 30% at 46% 76%, rgba(208,222,224,0.22) 0%, rgba(208,222,224,0) 64%)',
      opacity: opacity * strength,
      filter: 'blur(26px)',
      pointerEvents: 'none',
    };
  };
  return (
    <>
      <div style={layer(0.42, 1.18, 0.75, 0)} />
      <div style={layer(-0.21, 1.42, 0.52, 3.3)} />
    </>
  );
}

// --- film grain ----------------------------------------------------------
// Generated at half size and stretched: same texture, half the filter work.
// Still the most expensive effect here - turn it off for drafts.
export function Grain({ f, strength = 0.085 }) {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: strength }}>
      <svg width="540" height="960" style={{ width: '100%', height: '100%' }} preserveAspectRatio="none">
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 12} />
        </filter>
        <rect width="540" height="960" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
}

// --- 8 mm memory look ----------------------------------------------------
// Gate weave, exposure flicker and a warm leak sweeping across the frame.
// Held for two frames at a time so it reads as a slower camera.
export function super8(f) {
  const gate = Math.floor(f / 2);
  return {
    jitter: {
      x: wobble(gate, 1.7, 0.4) * 0.9,
      y: wobble(gate, 2.1, 2.8) * 1.4,
      tilt: wobble(gate, 1.3, 5.1) * 0.35,
    },
    exposure: 1 + wobble(gate, 1.9, 1.2) * 0.13,
  };
}

export function LightLeak({ f }) {
  const pass = ((f * 2.6) % 150) / 150;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        mixBlendMode: 'screen',
        opacity: 0.4 + wobble(f, 0.3, 2) * 0.22,
        background:
          `linear-gradient(${96 + wobble(f, 0.08, 0) * 14}deg,` +
          `rgba(255,172,74,0) ${Math.max(0, pass * 100 - 26)}%,` +
          `rgba(255,186,96,0.55) ${pass * 100}%,` +
          `rgba(255,120,40,0) ${Math.min(100, pass * 100 + 26)}%)`,
      }}
    />
  );
}

// --- compass needle ------------------------------------------------------
// Drawn on top of a photographed dial. The dial in a photo is almost never
// seen face-on, so the needle spins inside a plane tilted by `tilt` degrees -
// otherwise it traces a circle where the dial shows an ellipse.
//
// Default motion: tremble, several wild turns, an abrupt stop that overshoots,
// then a slow drift backwards. Override by passing your own `angleAt`.
export function compassAngle(f) {
  if (f < 18) return Math.sin(f * 0.95) * 7;
  if (f < 76) {
    const t = (f - 18) / 58;
    const eased = t * t * (3 - 2 * t);
    return 7 + eased * 1190;
  }
  if (f < 94) {
    const t = (f - 76) / 18;
    return 1197 + Math.sin(t * Math.PI * 3.2) * 11 * (1 - t);
  }
  return 1197 - (f - 94) * 3.4;
}

export function CompassNeedle({ f, length, tilt = 34, angleAt = compassAngle }) {
  const angle = angleAt(f);
  // Motion blur from angular speed. This is what sells the spin; without it
  // a fast needle looks like it is teleporting between frames.
  const speed = Math.abs(angle - angleAt(Math.max(0, f - 1)));
  const blur = Math.min(26, speed * 0.42);
  const u = length;
  const w = Math.max(3, u * 0.062); // half width

  return (
    <div
      style={{
        position: 'absolute', left: 0, top: 0, width: 0, height: 0,
        transformStyle: 'preserve-3d',
        transform: `perspective(2400px) rotateX(${tilt}deg) rotateZ(${angle}deg)`,
        filter: blur > 0.4 ? `blur(${blur}px)` : undefined,
      }}
    >
      <svg style={{ position: 'absolute', left: -u, top: -u, overflow: 'visible' }} width={u * 2} height={u * 2}>
        <g transform={`translate(${u},${u})`}>
          {/* drop shadow: makes the needle sit under the glass */}
          <polygon points={`0,${-u} ${w * 1.25},6 ${-w * 1.25},6`} fill="rgba(0,0,0,0.42)" transform="translate(5,9)" />
          {/* north */}
          <polygon points={`0,${-u} ${w},0 ${-w},0`} fill="#C8463A" />
          <polygon points={`0,${-u} ${w * 0.35},0 ${-w * 0.35},0`} fill="#E4675A" opacity="0.75" />
          {/* south */}
          <polygon points={`0,${u * 0.88} ${w * 0.92},0 ${-w * 0.92},0`} fill="#B9C3C2" />
          <polygon points={`0,${u * 0.88} ${w * 0.3},0 ${-w * 0.3},0`} fill="#E8EFEE" opacity="0.6" />
          {/* pivot cap */}
          <circle r={w * 1.5} fill="#1A2124" />
          <circle r={w * 0.85} fill="#8D9A9A" />
          <circle r={w * 0.3} cx={-w * 0.25} cy={-w * 0.25} fill="#E8EFEE" opacity="0.8" />
        </g>
      </svg>
    </div>
  );
}
