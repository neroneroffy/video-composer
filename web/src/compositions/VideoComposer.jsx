import React from 'react';
import { AbsoluteFill } from 'remotion';
import { SingleSceneVideo } from './SingleSceneVideo';
import { MultiSceneVideo } from './MultiSceneVideo';

export function VideoComposer({
  renderMode,
  scenes,
  audioPath,
  wordTimings,
  totalDuration,
  config
}) {
  const backgroundConfig = config?.background || { type: 'color', color: '#1a1a2e' };
  const backgroundColor = backgroundConfig.type === 'color'
    ? backgroundConfig.color
    : config?.backgroundColor || '#1a1a2e';

  if (renderMode === 'single') {
    return (
      <SingleSceneVideo
        content={scenes[0]?.content || []}
        wordTimings={wordTimings || []}
        audioPath={audioPath}
        totalDuration={totalDuration}
        backgroundColor={backgroundColor}
        backgroundConfig={backgroundConfig}
        config={config}
      />
    );
  }

  return (
    <MultiSceneVideo
      scenes={scenes}
      transition={config?.transition}
      backgroundConfig={backgroundConfig}
      config={config}
    />
  );
}

export default VideoComposer;
