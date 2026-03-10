import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

export function TypewriterText({
  text,
  segments,
  wordTimings = [],
  startOffset = 0, // Start time offset in seconds
  style = {},
  charDelay = 0.05
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;

  // If we have word timings, use them
  if (wordTimings && wordTimings.length > 0) {
    return (
      <span style={style}>
        {segments ? (
          segments.map((segment, segIndex) => (
            <span key={segIndex} style={segment.style}>
              {segment.text.split('').map((char, charIndex) => {
                // Find the global character index
                let globalIndex = 0;
                for (let i = 0; i < segIndex; i++) {
                  globalIndex += segments[i].text.length;
                }
                globalIndex += charIndex;

                const timing = wordTimings[globalIndex];
                // Apply start offset
                const charStartTime = timing ? timing.startTime : (startOffset + globalIndex * charDelay);
                const isVisible = currentTime >= charStartTime;

                return (
                  <span
                    key={charIndex}
                    style={{
                      opacity: isVisible ? 1 : 0,
                      transition: 'opacity 0.05s'
                    }}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          ))
        ) : (
          text?.split('').map((char, index) => {
            const timing = wordTimings[index];
            const charStartTime = timing ? timing.startTime : (startOffset + index * charDelay);
            const isVisible = currentTime >= charStartTime;

            return (
              <span
                key={index}
                style={{
                  opacity: isVisible ? 1 : 0
                }}
              >
                {char}
              </span>
            );
          })
        )}
      </span>
    );
  }

  // Fallback: use frame-based timing with start offset
  const chars = text || '';
  const totalChars = chars.length;
  const startFrame = startOffset * fps;
  const charsToShow = Math.floor(interpolate(
    frame,
    [startFrame, startFrame + totalChars * charDelay * fps],
    [0, totalChars],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  ));

  return (
    <span style={style}>
      {segments ? (
        segments.map((segment, segIndex) => {
          const segmentChars = segment.text.split('');
          return (
            <span key={segIndex} style={segment.style}>
              {segmentChars.map((char, charIndex) => {
                let globalIndex = 0;
                for (let i = 0; i < segIndex; i++) {
                  globalIndex += segments[i].text.length;
                }
                globalIndex += charIndex;

                return (
                  <span
                    key={charIndex}
                    style={{
                      opacity: globalIndex < charsToShow ? 1 : 0
                    }}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          );
        })
      ) : (
        chars.split('').map((char, index) => (
          <span
            key={index}
            style={{
              opacity: index < charsToShow ? 1 : 0
            }}
          >
            {char}
          </span>
        ))
      )}
    </span>
  );
}

export default TypewriterText;
