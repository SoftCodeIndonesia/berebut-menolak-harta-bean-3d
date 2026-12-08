import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import captionChunks from './caption_chunks.json';

export interface CaptionChunk {
  text: string;
  start: number;
  end: number;
}

const HIGHLIGHT_WORDS = new Set([
  'HARTA',
  'HARTA.',
  'EMAS',
  'EMAS!',
  'EMAS.',
  'EMASNYA.',
  'SEGUCI',
  'GUCI',
  'TANAH',
  'TANAH.',
  'TANAH,',
  'MENOLAK!',
  'ANAK',
  'ANAK.',
  'LAKI-LAKI',
  'PEREMPUAN.',
  'MENIKAHKAN',
  'MENYEDEKAHKAN',
  'KEJUJURAN.',
  'PANTAS',
  'BAGIKAN',
  'HAKNYA,',
]);

export const CaptionOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const time = f / 30;

  const activeChunk = (captionChunks as CaptionChunk[]).find(
    (c) => time >= c.start && time < c.end + 0.04
  );

  if (!activeChunk) return null;

  const elapsed = Math.max(0, time - activeChunk.start);
  const popProgress = Math.min(1, elapsed / 0.08);
  const popScale = 1 + 0.12 * Math.pow(1 - popProgress, 2);
  const words = activeChunk.text.split(' ');

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 260,
        pointerEvents: 'none',
        zIndex: 999,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0 14px',
          maxWidth: '88%',
          transform: `scale(${popScale.toFixed(3)})`,
          textAlign: 'center',
        }}
      >
        {words.map((word, idx) => {
          const isHighlight = HIGHLIGHT_WORDS.has(word);
          return (
            <span
              key={`${activeChunk.start}-${idx}`}
              style={{
                fontFamily:
                  "'Poppins', 'Montserrat', 'Helvetica Neue', 'Arial Black', 'DejaVu Sans', sans-serif",
                fontWeight: 900,
                fontSize: 62,
                lineHeight: 1.15,
                color: isHighlight ? '#FACC15' : '#FFFFFF',
                WebkitTextStroke: '7px #000000',
                paintOrder: 'stroke fill',
                textShadow: '0 6px 16px rgba(0,0,0,0.72)',
                letterSpacing: '0.5px',
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
