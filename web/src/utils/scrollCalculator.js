/**
 * Calculate scroll position based on current frame
 * @param {number} currentFrame - Current frame number
 * @param {number} fps - Frames per second
 * @param {number} contentHeight - Total content height
 * @param {number} viewportHeight - Viewport height
 * @param {Array} wordTimings - Array of word timing objects
 * @returns {number} Scroll position in pixels
 */
export function calculateScrollPosition(
  currentFrame,
  fps,
  contentHeight,
  viewportHeight,
  wordTimings
) {
  if (!wordTimings || wordTimings.length === 0) {
    return 0;
  }

  const currentTime = currentFrame / fps;

  // Find the current word being typed
  let currentWordIndex = 0;
  for (let i = 0; i < wordTimings.length; i++) {
    if (wordTimings[i].startTime <= currentTime) {
      currentWordIndex = i;
    }
  }

  // Calculate the position of the current word
  const charCount = wordTimings.length;
  const currentChar = currentWordIndex + 1;

  // Estimate the Y position of the current character
  // Assuming uniform distribution for simplicity
  const scrollRatio = currentChar / charCount;
  const maxScroll = Math.max(0, contentHeight - viewportHeight);
  const scrollPosition = scrollRatio * maxScroll;

  // Keep the current typing position visible
  // Position it at 60% from the top of the viewport
  const targetPosition = scrollPosition - viewportHeight * 0.4;

  // Clamp to valid range
  return Math.max(0, Math.min(targetPosition, maxScroll));
}

/**
 * Calculate smooth scroll animation
 * @param {number} from - Start position
 * @param {number} to - End position
 * @param {number} progress - Progress (0-1)
 * @param {string} easing - Easing function name
 * @returns {number} Current scroll position
 */
export function smoothScroll(from, to, progress, easing = 'easeInOut') {
  const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  const easingFn = easing === 'easeOutCubic' ? easeOutCubic : easeInOutQuad;
  const easedProgress = easingFn(progress);

  return from + (to - from) * easedProgress;
}

export default {
  calculateScrollPosition,
  smoothScroll
};
