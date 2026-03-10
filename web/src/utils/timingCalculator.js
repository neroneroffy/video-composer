/**
 * Calculate frame for a given time
 * @param {number} time - Time in seconds
 * @param {number} fps - Frames per second
 * @returns {number} Frame number
 */
export function timeToFrame(time, fps = 30) {
  return Math.round(time * fps);
}

/**
 * Calculate time for a given frame
 * @param {number} frame - Frame number
 * @param {number} fps - Frames per second
 * @returns {number} Time in seconds
 */
export function frameToTime(frame, fps = 30) {
  return frame / fps;
}

/**
 * Calculate total frames for a duration
 * @param {number} duration - Duration in seconds
 * @param {number} fps - Frames per second
 * @returns {number} Total frames
 */
export function durationToFrames(duration, fps = 30) {
  return Math.ceil(duration * fps);
}

/**
 * Calculate character display timing
 * @param {string} text - Text to display
 * @param {number} duration - Total duration in seconds
 * @returns {Array} Array of character timing objects
 */
export function calculateCharacterTimings(text, duration) {
  const chars = text.replace(/\s/g, '');
  const charCount = chars.length;

  if (charCount === 0 || duration === 0) {
    return [];
  }

  const charDuration = duration / charCount;
  const timings = [];
  let currentTime = 0;
  let charIndex = 0;

  for (let i = 0; i < text.length; i++) {
    if (text[i].match(/\s/)) {
      continue;
    }

    timings.push({
      char: text[i],
      charIndex,
      startTime: currentTime,
      endTime: currentTime + charDuration,
      startFrame: Math.round(currentTime * 30),
      endFrame: Math.round((currentTime + charDuration) * 30)
    });

    currentTime += charDuration;
    charIndex++;
  }

  return timings;
}

/**
 * Get visible character count at a given time
 * @param {Array} timings - Character timings array
 * @param {number} currentTime - Current time in seconds
 * @returns {number} Number of visible characters
 */
export function getVisibleCharCount(timings, currentTime) {
  if (!timings || timings.length === 0) {
    return 0;
  }

  return timings.filter(t => t.startTime <= currentTime).length;
}

/**
 * Format time as MM:SS
 * @param {number} seconds - Time in seconds
 * @returns {string} Formatted time string
 */
export function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default {
  timeToFrame,
  frameToTime,
  durationToFrames,
  calculateCharacterTimings,
  getVisibleCharCount,
  formatTime
};
