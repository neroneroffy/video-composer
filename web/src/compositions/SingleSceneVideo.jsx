import React from 'react';
import { AbsoluteFill, Audio, useVideoConfig } from 'remotion';
import { BackgroundLayer } from './BackgroundLayer';
import { AutoScrollContainer } from './AutoScrollContainer';
import { MarkdownRenderer } from './MarkdownRenderer';

export function SingleSceneVideo({
  content,
  wordTimings,
  audioPath,
  totalDuration,
  backgroundColor = '#1a1a2e',
  backgroundConfig,
  config
}) {
  const { height, fps } = useVideoConfig();
  const durationInFrames = Math.ceil((totalDuration || 60) * fps);

  return (
    <AbsoluteFill>
      <BackgroundLayer
        type={backgroundConfig?.type || 'color'}
        color={backgroundConfig?.color || backgroundColor}
        imageUrl={backgroundConfig?.imageUrl}
        imageFit={backgroundConfig?.imageFit || 'cover'}
        imageOpacity={backgroundConfig?.imageOpacity || 1}
        imageBlur={backgroundConfig?.imageBlur || 0}
        overlayColor={backgroundConfig?.overlayColor}
        overlayOpacity={backgroundConfig?.overlayOpacity || 0}
      />

      {audioPath && <Audio src={audioPath} />}

      <AutoScrollContainer
        wordTimings={wordTimings}
        viewportHeight={height}
        totalDuration={totalDuration}
        content={content}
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

export default SingleSceneVideo;
