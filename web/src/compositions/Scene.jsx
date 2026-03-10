import React from 'react';
import { AbsoluteFill, Audio, useVideoConfig } from 'remotion';
import { BackgroundLayer } from './BackgroundLayer';
import { AutoScrollContainer } from './AutoScrollContainer';
import { MarkdownRenderer } from './MarkdownRenderer';

export function Scene({
  content,
  wordTimings,
  audioPath,
  transition,
  backgroundConfig,
  config
}) {
  const { height } = useVideoConfig();

  return (
    <AbsoluteFill>
      <BackgroundLayer
        type={backgroundConfig?.type || 'color'}
        color={backgroundConfig?.color || '#1a1a2e'}
        imageUrl={backgroundConfig?.imageUrl}
        imageFit={backgroundConfig?.imageFit || 'cover'}
        imageOpacity={backgroundConfig?.imageOpacity || 1}
        imageBlur={backgroundConfig?.imageBlur || 0}
      />

      {audioPath && <Audio src={audioPath} />}

      <AutoScrollContainer
        wordTimings={wordTimings}
        viewportHeight={height}
      >
        <MarkdownRenderer
          content={content}
          wordTimings={wordTimings}
          config={config}
        />
      </AutoScrollContainer>
    </AbsoluteFill>
  );
}

export default Scene;
