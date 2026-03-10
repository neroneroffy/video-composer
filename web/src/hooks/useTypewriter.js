import { useState, useEffect, useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * Custom hook for typewriter effect
 * @param {string} text - Text to animate
 * @param {Array} wordTimings - Array of word timing objects
 * @returns {Object} Typewriter state
 */
export function useTypewriter(text, wordTimings = []) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const currentTime = frame / fps;

  // Calculate visible character count
  const visibleChars = useMemo(() => {
    if (!wordTimings || wordTimings.length === 0) {
      // Fallback: use frame-based timing
      const charCount = text?.length || 0;
      const charsPerFrame = 0.5; // Adjust speed
      return Math.min(Math.floor(frame * charsPerFrame), charCount);
    }

    // Use word timings
    return wordTimings.filter(t => t.startTime <= currentTime).length;
  }, [frame, currentTime, text, wordTimings]);

  // Get visible text
  const visibleText = useMemo(() => {
    if (!text) return '';
    const chars = text.replace(/\s/g, '');
    return chars.slice(0, visibleChars);
  }, [text, visibleChars]);

  // Check if complete
  const isComplete = useMemo(() => {
    if (!wordTimings || wordTimings.length === 0) {
      return visibleChars >= (text?.length || 0);
    }
    return visibleChars >= wordTimings.length;
  }, [visibleChars, text, wordTimings]);

  return {
    visibleChars,
    visibleText,
    isComplete,
    progress: text ? visibleChars / text.length : 0
  };
}

export default useTypewriter;
