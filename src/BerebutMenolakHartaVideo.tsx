import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { BeanGoldJarPlayer } from './BeanGoldJarPlayer';
import { HudOverlay9x16 } from './HudOverlay9x16';
import { CaptionOverlay } from './CaptionOverlay';

export interface BerebutMenolakHartaProps {
  showCaptions?: boolean;
}

export const BerebutMenolakHartaVideo: React.FC<BerebutMenolakHartaProps> = ({
  showCaptions = true,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#120C07' }}>
      <BeanGoldJarPlayer />
      <HudOverlay9x16 logoFile="daily-iman-logo.jpg" />
      {showCaptions && <CaptionOverlay />}
      <Audio src={staticFile('voiceover.mp3')} />
    </AbsoluteFill>
  );
};
