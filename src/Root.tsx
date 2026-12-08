import React from 'react';
import { Composition } from 'remotion';
import { BerebutMenolakHartaVideo } from './BerebutMenolakHartaVideo';
import { FPS, TOTAL } from './story';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BerebutMenolakHartaWithCaptions"
        component={BerebutMenolakHartaVideo}
        durationInFrames={TOTAL}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={{ showCaptions: true }}
      />
      <Composition
        id="BerebutMenolakHartaShort"
        component={BerebutMenolakHartaVideo}
        durationInFrames={TOTAL}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={{ showCaptions: false }}
      />
    </>
  );
};
