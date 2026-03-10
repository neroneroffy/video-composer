import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { TypewriterText } from './TypewriterText';

// Remove newlines and punctuation (since wordTimings don't have them)
function normalizeTextForTiming(text) {
  if (!text) return '';
  // 排除换行符和标点符号（中英文标点）
  return text.replace(/[\n\s，。！？、；：""''（）【】《》,.!?;:'"()\[\]<>]/g, '');
}

// Calculate character count for a block (excluding newlines and punctuation)
function getBlockCharCount(block) {
  if (block.type === 'ul' || block.type === 'ol') {
    return block.items?.reduce((sum, item) => {
      return sum + normalizeTextForTiming(item.text).length;
    }, 0) || 0;
  }
  return normalizeTextForTiming(block.text).length;
}

// Calculate character count for segments (excluding newlines and punctuation)
function getSegmentsCharCount(segments) {
  if (!segments) return 0;
  return segments.reduce((sum, seg) => {
    return sum + normalizeTextForTiming(seg.text).length;
  }, 0);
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

export function MarkdownRenderer({
  content,
  wordTimings,
  config
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;

  const baseStyle = {
    color: config?.textColor || '#ffffff',
    fontFamily: config?.fontFamily || 'Noto Sans SC, sans-serif',
    lineHeight: 1.8
  };

  // 在顶层展开 wordTimings 为 charTimings（每个字符一个时间）
  const charTimings = useMemo(() => {
    return expandWordTimingsToCharTimings(wordTimings);
  }, [wordTimings]);

  // Calculate character offset for each block
  const blockCharOffsets = useMemo(() => {
    const offsets = [];
    let charIndex = 0;

    content?.forEach((block) => {
      offsets.push(charIndex);
      charIndex += getBlockCharCount(block);
    });

    return offsets;
  }, [content]);

  // Calculate fallback time offsets (when no wordTimings)
  const blockTimeOffsets = useMemo(() => {
    if (charTimings.length > 0) {
      return []; // Not needed when we have timings
    }

    const offsets = [];
    let currentTime = 0;
    const charDelay = 0.08;

    content?.forEach((block) => {
      offsets.push(currentTime);
      const charCount = getBlockCharCount(block);
      currentTime += charCount * charDelay + 0.3;
    });

    return offsets;
  }, [content, charTimings]);

  const renderBlock = (block, index) => {
    const startCharIndex = blockCharOffsets[index] || 0;
    const charCount = getBlockCharCount(block);

    // 从全局 charTimings 中切片出这个 block 的时间
    const blockTimings = charTimings.slice(startCharIndex, startCharIndex + charCount);

    // Fallback start time
    const fallbackStartOffset = blockTimeOffsets[index] || 0;

    switch (block.type) {
      case 'h1':
        return (
          <h1
            key={index}
            style={{
              ...baseStyle,
              fontSize: 72,
              fontWeight: 'bold',
              textAlign: 'center',
              marginBottom: 40,
              marginTop: 20
            }}
          >
            <TypewriterText
              text={block.text}
              segments={block.segments}
              charTimings={blockTimings}
              startOffset={fallbackStartOffset}
            />
          </h1>
        );

      case 'h2':
        return (
          <h2
            key={index}
            style={{
              ...baseStyle,
              fontSize: 56,
              fontWeight: 'bold',
              marginBottom: 30,
              marginTop: 20
            }}
          >
            <TypewriterText
              text={block.text}
              segments={block.segments}
              charTimings={blockTimings}
              startOffset={fallbackStartOffset}
            />
          </h2>
        );

      case 'h3':
        return (
          <h3
            key={index}
            style={{
              ...baseStyle,
              fontSize: 44,
              fontWeight: 'bold',
              marginBottom: 24,
              marginTop: 16
            }}
          >
            <TypewriterText
              text={block.text}
              segments={block.segments}
              charTimings={blockTimings}
              startOffset={fallbackStartOffset}
            />
          </h3>
        );

      case 'p':
        return (
          <p
            key={index}
            style={{
              ...baseStyle,
              fontSize: 36,
              marginBottom: 24,
              textAlign: 'left'
            }}
          >
            <TypewriterText
              text={block.text}
              segments={block.segments}
              charTimings={blockTimings}
              startOffset={fallbackStartOffset}
            />
          </p>
        );

      case 'ul':
        return (
          <ul
            key={index}
            style={{
              ...baseStyle,
              fontSize: 36,
              marginBottom: 24,
              paddingLeft: 40,
              listStyleType: 'disc'
            }}
          >
            {block.items?.map((item, i) => {
              // 计算这个 item 在 block 内的字符偏移（排除标点）
              let itemCharOffset = 0;
              for (let j = 0; j < i; j++) {
                itemCharOffset += normalizeTextForTiming(block.items[j].text).length;
              }
              const itemTextLength = normalizeTextForTiming(item.text).length;

              // 从 blockTimings 中切片出这个 item 的时间
              const itemTimings = blockTimings.slice(
                itemCharOffset,
                itemCharOffset + itemTextLength
              );

              // 获取第一个字符的显示时间，用于控制 li（包括圆点）的显示
              const firstCharTiming = itemTimings[0];
              const firstCharStartTime = firstCharTiming
                ? firstCharTiming.startTime
                : (fallbackStartOffset + itemCharOffset * 0.08);
              const isItemVisible = currentTime >= firstCharStartTime;

              return (
                <li
                  key={i}
                  style={{
                    marginBottom: 12,
                    opacity: isItemVisible ? 1 : 0,
                    transition: 'opacity 0.05s'
                  }}
                >
                  <TypewriterText
                    text={item.text}
                    segments={item.segments}
                    charTimings={itemTimings}
                    startOffset={fallbackStartOffset + itemCharOffset * 0.08}
                  />
                </li>
              );
            })}
          </ul>
        );

      case 'ol':
        return (
          <ol
            key={index}
            style={{
              ...baseStyle,
              fontSize: 36,
              marginBottom: 24,
              paddingLeft: 40,
              listStyleType: 'decimal'
            }}
          >
            {block.items?.map((item, i) => {
              // 计算这个 item 在 block 内的字符偏移（排除标点）
              let itemCharOffset = 0;
              for (let j = 0; j < i; j++) {
                itemCharOffset += normalizeTextForTiming(block.items[j].text).length;
              }
              const itemTextLength = normalizeTextForTiming(item.text).length;

              // 从 blockTimings 中切片出这个 item 的时间
              const itemTimings = blockTimings.slice(
                itemCharOffset,
                itemCharOffset + itemTextLength
              );

              // 获取第一个字符的显示时间，用于控制 li（包括序号）的显示
              const firstCharTiming = itemTimings[0];
              const firstCharStartTime = firstCharTiming
                ? firstCharTiming.startTime
                : (fallbackStartOffset + itemCharOffset * 0.08);
              const isItemVisible = currentTime >= firstCharStartTime;

              return (
                <li
                  key={i}
                  style={{
                    marginBottom: 12,
                    opacity: isItemVisible ? 1 : 0,
                    transition: 'opacity 0.05s'
                  }}
                >
                  <TypewriterText
                    text={item.text}
                    segments={item.segments}
                    charTimings={itemTimings}
                    startOffset={fallbackStartOffset + itemCharOffset * 0.08}
                  />
                </li>
              );
            })}
          </ol>
        );

      case 'code':
        return (
          <pre
            key={index}
            style={{
              ...baseStyle,
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 28,
              backgroundColor: 'rgba(0,0,0,0.3)',
              padding: 20,
              borderRadius: 8,
              marginBottom: 24,
              overflow: 'hidden'
            }}
          >
            <TypewriterText
              text={block.text}
              charTimings={blockTimings}
              startOffset={fallbackStartOffset}
            />
          </pre>
        );

      default:
        if (block.text) {
          return (
            <p
              key={index}
              style={{
                ...baseStyle,
                fontSize: 36,
                marginBottom: 24
              }}
            >
              <TypewriterText
                text={block.text}
                charTimings={blockTimings}
                startOffset={fallbackStartOffset}
              />
            </p>
          );
        }
        return null;
    }
  };

  if (!content || !Array.isArray(content)) {
    return null;
  }

  return (
    <div style={{ width: '100%' }}>
      {content.map((block, index) => renderBlock(block, index))}
    </div>
  );
}

export default MarkdownRenderer;
