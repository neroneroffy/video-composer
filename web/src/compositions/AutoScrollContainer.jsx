import React, { useRef, useMemo, useEffect, useState } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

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
  totalDuration,
  content
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const contentRef = useRef(null);
  const [contentHeight, setContentHeight] = useState(2000);

  // 滚动参数配置
  const LINE_HEIGHT = 72;           // 行高 72px (36px 字号 × 2.0)
  const TRIGGER_LINE = 13;          // 第 13 行开始滚动
  const TOP_PADDING = 60;           // 顶部 padding
  const BOTTOM_PADDING = 100;       // 底部留白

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
      const totalChars = 100;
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

  // 计算当前字符所在的 block 索引（用于估算行号）
  const currentBlockIndex = useMemo(() => {
    if (!content || !Array.isArray(content) || charTimings.length === 0) {
      return 0;
    }

    // 计算每个 block 的字符数（排除标点）
    let charCount = 0;
    for (let i = 0; i < content.length; i++) {
      const block = content[i];
      let blockChars = 0;
      if (block.type === 'ul' || block.type === 'ol') {
        blockChars = block.items?.reduce((sum, item) => {
          const text = item.text?.replace(/[\n\s，。！？、；：""''（）【】《》,.!?;:'"()\[\]<>]/g, '') || '';
          return sum + text.length;
        }, 0) || 0;
      } else {
        blockChars = block.text?.replace(/[\n\s，。！？、；：""''（）【】《》,.!?;:'"()\[\]<>]/g, '').length || 0;
      }

      if (charCount + blockChars > currentCharIndex) {
        return i;
      }
      charCount += blockChars;
    }

    return content.length - 1;
  }, [content, currentCharIndex, charTimings]);

  // 计算滚动位置（基于内容比例的滚动）
  const scrollY = useMemo(() => {
    if (!wordTimings || wordTimings.length === 0 || !content || content.length === 0) {
      return 0;
    }

    // 总 block 数量
    const totalBlocks = content.length;

    // 使用 block 索引作为行号
    const currentLine = currentBlockIndex;

    // 只有当前行超过触发行时，才开始滚动
    if (currentLine < TRIGGER_LINE) {
      return 0;
    }

    // 触发行对应的 Y 位置
    const triggerY = TOP_PADDING + TRIGGER_LINE * LINE_HEIGHT;

    // 基于比例计算滚动距离
    // 当打到最后一个 block 时，滚动距离 = contentHeight - triggerY
    const progress = (currentLine - TRIGGER_LINE) / Math.max(1, totalBlocks - TRIGGER_LINE);
    const maxPossibleScroll = Math.max(0, contentHeight - triggerY);
    const proportionalScroll = progress * maxPossibleScroll;

    // 阶梯式滚动：对齐到行高
    const steppedScroll = Math.round(proportionalScroll / LINE_HEIGHT) * LINE_HEIGHT;

    // 计算最大滚动距离
    const maxScroll = Math.max(0, contentHeight - viewportHeight + BOTTOM_PADDING);

    // 限制滚动距离不超过最大值
    return Math.min(steppedScroll, maxScroll);
  }, [currentBlockIndex, content, contentHeight, viewportHeight, wordTimings]);

  const containerStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: `${TOP_PADDING}px 40px`,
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
