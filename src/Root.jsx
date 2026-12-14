import React from 'react';
import { Composition } from 'remotion';
import { Episode } from './Renderer';
import { FPS, TOTAL_FRAMES, WIDTH, HEIGHT } from './episode';

export function Root() {
  return (
    <Composition
      id="Episode"
      component={Episode}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ grain: true }}
    />
  );
}
