import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

export function BackgroundLayer({
  type = 'color',
  color = '#1a1a2e',
  imageUrl,
  imageFit = 'cover',
  imageOpacity = 1,
  imageBlur = 0,
  overlayColor,
  overlayOpacity = 0
}) {
  const frame = useCurrentFrame();

  // Fade in effect
  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: 'clamp'
  });

  const getFitStyle = () => {
    switch (imageFit) {
      case 'contain':
        return { objectFit: 'contain' };
      case 'fill':
        return { objectFit: 'fill' };
      case 'cover':
      default:
        return { objectFit: 'cover' };
    }
  };

  return (
    <AbsoluteFill style={{ opacity }}>
      {/* Base color background */}
      {type === 'color' && (
        <AbsoluteFill style={{ backgroundColor: color }} />
      )}

      {/* Gradient background */}
      {type === 'gradient' && (
        <AbsoluteFill
          style={{
            background: color
          }}
        />
      )}

      {/* Image background */}
      {type === 'image' && imageUrl && (
        <>
          <AbsoluteFill>
            <img
              src={imageUrl}
              alt="Background"
              style={{
                width: '100%',
                height: '100%',
                ...getFitStyle(),
                opacity: imageOpacity,
                filter: imageBlur > 0 ? `blur(${imageBlur}px)` : 'none'
              }}
            />
          </AbsoluteFill>

          {/* Optional overlay */}
          {overlayColor && overlayOpacity > 0 && (
            <AbsoluteFill
              style={{
                backgroundColor: overlayColor,
                opacity: overlayOpacity
              }}
            />
          )}
        </>
      )}
    </AbsoluteFill>
  );
}

export default BackgroundLayer;
