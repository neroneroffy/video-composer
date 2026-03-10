import { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { calculateScrollPosition } from '../utils/scrollCalculator';

/**
 * Custom hook for calculating scroll position
 * @param {Array} wordTimings - Array of word timing objects
 * @param {number} contentHeight - Total content height in pixels
 * @param {number} viewportHeight - Viewport height in pixels
 * @returns {number} Current scroll position
 */
export function useScrollCalculator(wordTimings, contentHeight, viewportHeight) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scrollPosition = useMemo(() => {
    return calculateScrollPosition(
      frame,
      fps,
      contentHeight,
      viewportHeight,
      wordTimings
    );
  }, [frame, fps, contentHeight, viewportHeight, wordTimings]);

  return scrollPosition;
}

export default useScrollCalculator;
