import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { VideoComposer } from './VideoComposer';

// Video configuration
export const VIDEO_CONFIG = {
  width: 1080,
  height: 1920,
  fps: 30,
  durationInFrames: 30 * 60 // 60 seconds max, will be adjusted dynamically
};

// Root component for Remotion
export function Root() {
  return (
    <>
      <Composition
        id="VideoComposer"
        component={VideoComposer}
        durationInFrames={VIDEO_CONFIG.durationInFrames}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
        defaultProps={{
          renderMode: 'single',
          scenes: [],
          config: {
            backgroundColor: '#1a1a2e',
            textColor: '#ffffff',
            fontFamily: 'Noto Sans SC',
            background: {
              type: 'color',
              color: '#1a1a2e'
            }
          }
        }}
      />
    </>
  );
}

// Register root for Remotion CLI and renderer
registerRoot(Root);
