import React, { useMemo } from 'react';
import { TypewriterText } from './TypewriterText';

// Calculate character count for a block
function getBlockCharCount(block) {
  if (block.type === 'ul' || block.type === 'ol') {
    return block.items?.reduce((sum, item) => sum + (item.text?.length || 0), 0) || 0;
  }
  return block.text?.length || 0;
}

// Extract word timings for a specific character range
function extractTimingsForRange(wordTimings, startIndex, length) {
  if (!wordTimings || wordTimings.length === 0) return [];
  return wordTimings.slice(startIndex, startIndex + length);
}

export function MarkdownRenderer({
  content,
  wordTimings,
  config
}) {
  const baseStyle = {
    color: config?.textColor || '#ffffff',
    fontFamily: config?.fontFamily || 'Noto Sans SC, sans-serif',
    lineHeight: 1.8
  };

  // Calculate start offset for each block
  const blockOffsets = useMemo(() => {
    if (!wordTimings || wordTimings.length === 0) {
      // Fallback: calculate based on character count
      const offsets = [];
      let currentOffset = 0;
      const charDelay = 0.08; // seconds per character

      content?.forEach((block) => {
        offsets.push(currentOffset);
        const charCount = getBlockCharCount(block);
        currentOffset += charCount * charDelay + 0.5; // Add 0.5s pause between blocks
      });

      return offsets;
    }

    // Use word timings to calculate offsets
    const offsets = [];
    let charIndex = 0;

    content?.forEach((block) => {
      offsets.push(charIndex);
      charIndex += getBlockCharCount(block);
    });

    return offsets;
  }, [content, wordTimings]);

  const renderBlock = (block, index) => {
    const startCharIndex = blockOffsets[index] || 0;
    const charCount = getBlockCharCount(block);
    const blockTimings = extractTimingsForRange(wordTimings, startCharIndex, charCount);

    // Calculate start offset for fallback mode
    const startOffset = typeof blockOffsets[index] === 'number' && !wordTimings?.length
      ? blockOffsets[index]
      : 0;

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
              wordTimings={blockTimings}
              startOffset={startOffset}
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
              wordTimings={blockTimings}
              startOffset={startOffset}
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
              wordTimings={blockTimings}
              startOffset={startOffset}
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
              wordTimings={blockTimings}
              startOffset={startOffset}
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
              const itemOffset = block.items.slice(0, i).reduce((sum, it) => sum + (it.text?.length || 0), 0);
              const itemTimings = extractTimingsForRange(blockTimings, itemOffset, item.text?.length || 0);

              return (
                <li key={i} style={{ marginBottom: 12 }}>
                  <TypewriterText
                    text={item.text}
                    segments={item.segments}
                    wordTimings={itemTimings}
                    startOffset={startOffset + itemOffset * 0.08}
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
              const itemOffset = block.items.slice(0, i).reduce((sum, it) => sum + (it.text?.length || 0), 0);
              const itemTimings = extractTimingsForRange(blockTimings, itemOffset, item.text?.length || 0);

              return (
                <li key={i} style={{ marginBottom: 12 }}>
                  <TypewriterText
                    text={item.text}
                    segments={item.segments}
                    wordTimings={itemTimings}
                    startOffset={startOffset + itemOffset * 0.08}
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
              wordTimings={blockTimings}
              startOffset={startOffset}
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
                wordTimings={blockTimings}
                startOffset={startOffset}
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
