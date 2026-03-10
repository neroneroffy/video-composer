import React, { useRef, useMemo } from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

export function AutoScrollContainer({
  children,
  wordTimings,
  viewportHeight,
  totalDuration
}) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const containerRef = useRef(null);

  // Calculate scroll position based on current frame and word timings
  const scrollY = useMemo(() => {
    if (!wordTimings || wordTimings.length === 0) {
      return 0;
    }

    const currentTime = frame / fps;

    // Find current character being typed
    let currentCharIndex = 0;
    for (let i = 0; i < wordTimings.length; i++) {
      if (wordTimings[i].startTime <= currentTime) {
        currentCharIndex = i;
      }
    }

    // Estimate content height (rough calculation)
    const estimatedContentHeight = Math.max(
      viewportHeight,
      wordTimings.length * 2 // Rough estimate: 2px per character
    );

    // Calculate scroll to keep current typing position visible
    const progress = currentCharIndex / wordTimings.length;
    const maxScroll = Math.max(0, estimatedContentHeight - viewportHeight * 0.5);
    const targetScroll = progress * maxScroll;

    // Use total frames for interpolation (ensure at least 1 frame to avoid [0,0] error)
    const totalFrames = Math.max(1, durationInFrames || (totalDuration ? totalDuration * fps : 1));

    // Smooth interpolation over the entire video duration
    return interpolate(
      frame,
      [0, totalFrames],
      [0, targetScroll],
      { extrapolateRight: 'clamp' }
    );
  }, [frame, fps, wordTimings, viewportHeight, durationInFrames, totalDuration]);

  const containerStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: '60px 40px',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-start'
  };

  const contentStyle = {
    transform: `translateY(-${scrollY}px)`,
    transition: 'transform 0.1s linear'
  };

  return (
    <div style={containerStyle}>
      <div style={contentStyle} ref={containerRef}>
        {children}
      </div>
    </div>
  );
}

export default AutoScrollContainer;
