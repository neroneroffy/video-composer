import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

// Remove newlines and punctuation (since wordTimings don't have them)
function normalizeTextForTiming(text) {
  if (!text) return '';
  // 排除换行符和标点符号（中英文标点和空格）
  return text.replace(/[\n\s，。！？、；：""''（）【】《》,.!?;:'"()\[\]<>]/g, '');
}

/**
 * Convert word-level timings to character-level timings
 * Each word's time is distributed evenly among its characters
 */
function expandWordTimingsToCharTimings(wordTimings) {
  if (!wordTimings || wordTimings.length === 0) {
    return [];
  }

  const charTimings = [];

  for (const wordTiming of wordTimings) {
    const wordText = wordTiming.char || '';
    const chars = wordText.split('');

    if (chars.length === 0) continue;

    const wordDuration = wordTiming.endTime - wordTiming.startTime;
    const charDuration = chars.length > 0 ? wordDuration / chars.length : 0;

    for (let i = 0; i < chars.length; i++) {
      charTimings.push({
        char: chars[i],
        startTime: wordTiming.startTime + i * charDuration,
        endTime: wordTiming.startTime + (i + 1) * charDuration
      });
    }
  }

  return charTimings;
}

export function TypewriterText({
  text,
  segments,
  wordTimings = [],
  charTimings: externalCharTimings, // 外部传入的已展开的字符时间
  startOffset = 0,
  style = {},
  charDelay = 0.05
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;

  // 如果传入了 charTimings，直接使用
  // 否则从 wordTimings 展开
  const charTimings = useMemo(() => {
    if (externalCharTimings && externalCharTimings.length > 0) {
      return externalCharTimings;
    }
    return expandWordTimingsToCharTimings(wordTimings);
  }, [externalCharTimings, wordTimings]);

  // 如果有字符时间数据，使用精确时间控制
  if (charTimings.length > 0) {
    // 预计算每个 segment 的有效字符数（排除换行符和标点，用于索引计算）
    const segmentCharCounts = segments?.map(seg => {
      return normalizeTextForTiming(seg.text).length;
    }) || [];

    // 检查字符是否应该跳过（换行符或标点）
    const shouldSkip = (char) => /[\s，。！？、；：""''（）【】《》,.!?;:'"()\[\]<>]/.test(char);
    // 检查是否是换行符（换行符始终显示，不参与 timing）
    const isNewline = (char) => char === '\n';

    return (
      <span style={style}>
        {segments ? (
          segments.map((segment, segIndex) => {
            // 在 segment 内维护最后一个有效字符的索引
            let lastValidGlobalIndex = 0;

            return (
              <span key={segIndex} style={segment.style}>
                {segment.text.split('').map((char, charIndex) => {
                  // 换行符始终显示
                  if (isNewline(char)) {
                    return <span key={charIndex}>{char}</span>;
                  }

                  // 计算全局字符索引（排除换行符和标点）
                  let globalIndex = 0;
                  for (let i = 0; i < segIndex; i++) {
                    globalIndex += segmentCharCounts[i];
                  }
                  const currentSegText = segment.text.substring(0, charIndex);
                  const validCharsBefore = normalizeTextForTiming(currentSegText).length;
                  globalIndex += validCharsBefore;

                  // 标点符号：使用前一个有效字符的显示时间
                  if (shouldSkip(char)) {
                    const timing = charTimings[lastValidGlobalIndex];
                    const charStartTime = timing ? timing.startTime : (startOffset + lastValidGlobalIndex * charDelay);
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
                  }

                  // 有效字符：更新 lastValidGlobalIndex
                  lastValidGlobalIndex = globalIndex;

                  // 从 charTimings 获取时间
                  const timing = charTimings[globalIndex];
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
            );
          })
        ) : (
          text?.split('').map((char, index) => {
            // 换行符始终显示
            if (isNewline(char)) {
              return <span key={index}>{char}</span>;
            }

            // 计算有效字符索引
            const normalizedIndex = normalizeTextForTiming(text.substring(0, index)).length;

            // 标点符号：使用前一个有效字符的显示时间
            if (shouldSkip(char)) {
              const prevNormalizedIndex = Math.max(0, normalizedIndex - 1);
              const timing = charTimings[prevNormalizedIndex];
              const charStartTime = timing ? timing.startTime : (startOffset + prevNormalizedIndex * charDelay);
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
            }

            // 有效字符：正常计算
            const timing = charTimings[normalizedIndex];
            const charStartTime = timing ? timing.startTime : (startOffset + normalizedIndex * charDelay);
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

  // Fallback: 使用基于帧的计时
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
