import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

/**
 * Convert word-level timings to character-level timings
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

export function AutoScrollContainer({
  children,
  wordTimings,
  viewportHeight,
  totalDuration
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const contentRef = useRef(null);
  const [contentHeight, setContentHeight] = useState(2000);

  // 展开 wordTimings 为 charTimings
  const charTimings = useMemo(() => {
    return expandWordTimingsToCharTimings(wordTimings);
  }, [wordTimings]);

  // 测量内容高度
  useEffect(() => {
    if (contentRef.current) {
      setContentHeight(contentRef.current.scrollHeight);
    }
  }, [children]);

  // 计算当前应该显示的字符索引
  const currentCharIndex = useMemo(() => {
    if (charTimings.length === 0) {
      // 没有 wordTimings 时，使用均匀速度
      const currentTime = frame / fps;
      const totalChars = 100; // 假设大约 100 个字符
      const charDuration = (totalDuration || 60) / totalChars;
      return Math.floor(currentTime / charDuration);
    }

    const currentTime = frame / fps;

    // 找到第一个还没开始显示的字符
    for (let i = 0; i < charTimings.length; i++) {
      if (currentTime < charTimings[i].startTime) {
        return Math.max(0, i - 1);
      }
    }

    // 所有字符都显示了
    return charTimings.length - 1;
  }, [frame, fps, charTimings, totalDuration]);

  // 计算滚动位置
  const scrollY = useMemo(() => {
    if (!wordTimings || wordTimings.length === 0) {
      return 0;
    }

    // 计算打字进度 (0 到 1)
    const totalChars = charTimings.length || 1;
    const progress = currentCharIndex / totalChars;

    // 计算最大滚动距离（留一些边距）
    const maxScroll = Math.max(0, contentHeight - viewportHeight * 0.6);

    // 滚动位置跟随打字进度
    const targetScroll = progress * maxScroll;

    // 使用 spring 动画平滑滚动
    const smoothScroll = spring({
      frame,
      fps,
      config: {
        damping: 100,
        stiffness: 200,
        mass: 0.5,
      },
      from: 0,
      to: targetScroll,
    });

    return Math.min(smoothScroll, maxScroll);
  }, [frame, fps, currentCharIndex, charTimings, contentHeight, viewportHeight, wordTimings]);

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
    willChange: 'transform'
  };

  return (
    <div style={containerStyle}>
      <div style={contentStyle} ref={contentRef}>
        {children}
      </div>
    </div>
  );
}

export default AutoScrollContainer;
