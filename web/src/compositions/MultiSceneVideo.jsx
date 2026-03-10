import React from 'react';
import { AbsoluteFill, Sequence, useVideoConfig } from 'remotion';
import { BackgroundLayer } from './BackgroundLayer';
import { Scene } from './Scene';

export function MultiSceneVideo({
  scenes,
  transition = { type: 'fade', duration: 0.5 },
  backgroundConfig,
  config
}) {
  const { fps } = useVideoConfig();

  let currentFrame = 0;

  return (
    <AbsoluteFill>
      {scenes.map((scene, index) => {
        const sceneStartFrame = currentFrame;
        const sceneDurationFrames = Math.ceil((scene.audioDuration || scene.duration || 5) * fps);

        currentFrame += sceneDurationFrames;

        return (
          <Sequence
            key={scene.id || index}
            from={sceneStartFrame}
            durationInFrames={sceneDurationFrames}
          >
            <Scene
              content={scene.content}
              wordTimings={scene.wordTimings || []}
              audioPath={scene.audioPath}
              transition={transition}
              backgroundConfig={backgroundConfig}
              config={config}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}

export default MultiSceneVideo;
