import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ARABIC_RANGE, clamp01, HUD_CUES } from './story';

const TITLE_STYLE: React.CSSProperties = {
  fontFamily: '"Poppins", "Montserrat", "Arial Black", "DejaVu Sans", sans-serif',
  fontWeight: 900,
  textTransform: 'uppercase',
  letterSpacing: '-0.015em',
  color: '#FFFFFF',
  WebkitTextStroke: '5px #0E0E0E',
  paintOrder: 'stroke fill',
  textShadow: '0 8px 18px rgba(0,0,0,0.68)',
  lineHeight: 1.08,
  textAlign: 'center',
};

const RED_BANNER_STYLE: React.CSSProperties = {
  display: 'inline-block',
  background: 'linear-gradient(180deg, #DC2626 0%, #991B1B 100%)',
  border: '4px solid #121212',
  borderRadius: 16,
  padding: '10px 28px',
  boxShadow: '0 10px 24px rgba(0,0,0,0.58)',
  marginTop: 12,
};

const GOLD_BANNER_STYLE: React.CSSProperties = {
  display: 'inline-block',
  background: 'linear-gradient(180deg, #F59E0B 0%, #B45309 100%)',
  border: '4px solid #121212',
  borderRadius: 16,
  padding: '10px 28px',
  boxShadow: '0 10px 24px rgba(0,0,0,0.58)',
  marginTop: 12,
};

const OfficialLogoWatermark: React.FC<{ logoFile: string }> = ({ logoFile }) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [handle] = useState(() => delayRender('Processing official Daily Iman logo'));

  useEffect(() => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        continueRender(handle);
      }
    };
    const safetyTimer = window.setTimeout(finish, 3000);

    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const r = d[i];
            const g = d[i + 1];
            const b = d[i + 2];
            let a = 255;
            if (r > 246 && g > 246 && b > 246) {
              a = 0;
            } else if (r > 234 && g > 234 && b > 234 && Math.abs(r - b) < 8) {
              a = Math.max(0, Math.min(255, Math.round(((246 - Math.min(r, g, b)) / 12) * 255)));
            }
            d[i + 3] = a;
            if (a > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        ctx.putImageData(imageData, 0, 0);

        const pad = 8;
        const cx = Math.max(0, minX - pad);
        const cy = Math.max(0, minY - pad);
        const cw = Math.max(1, Math.min(w - cx, maxX - minX + pad * 2));
        const ch = Math.max(1, Math.min(h - cy, maxY - minY + pad * 2));

        const out = document.createElement('canvas');
        out.width = cw;
        out.height = ch;
        out.getContext('2d')!.drawImage(c, cx, cy, cw, ch, 0, 0, cw, ch);
        setDataUrl(out.toDataURL('image/png'));
      } catch {
        setDataUrl(null);
      } finally {
        window.clearTimeout(safetyTimer);
        finish();
      }
    };
    img.onerror = () => {
      window.clearTimeout(safetyTimer);
      finish();
    };
    img.src = staticFile(logoFile);

    return () => {
      window.clearTimeout(safetyTimer);
      finish();
    };
  }, [logoFile, handle]);

  if (!dataUrl) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 44,
        right: 34,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(15, 18, 28, 0.45)',
        padding: '8px 18px',
        borderRadius: 16,
        border: '1.5px solid rgba(255, 245, 230, 0.24)',
        boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
      }}
    >
      <img
        src={dataUrl}
        alt="Daily Iman"
        style={{
          height: 44,
          width: 'auto',
          display: 'block',
          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.7))',
        }}
      />
    </div>
  );
};

export const HudOverlay9x16: React.FC<{ logoFile?: string }> = ({
  logoFile = 'daily-iman-logo.jpg',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const [arA, arB] = ARABIC_RANGE;
  const showArabic = frame >= arA && frame <= arB;
  const arabicOpacity = showArabic
    ? Math.min(clamp01((frame - arA) / 14), clamp01((arB - frame) / 14))
    : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <OfficialLogoWatermark logoFile={logoFile} />

      {/* Golden Arabic Hadith Callout during Land Purchase */}
      {showArabic && (
        <div
          style={{
            position: 'absolute',
            top: 158,
            left: 0,
            right: 0,
            opacity: arabicOpacity,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            paddingLeft: 44,
            paddingRight: 44,
            textAlign: 'center',
          }}
        >
          <span
            dir="rtl"
            style={{
              fontFamily: "'Amiri', 'Noto Naskh Arabic', 'Geeza Pro', serif",
              fontWeight: 700,
              fontSize: 56,
              lineHeight: 1.32,
              color: '#FDE047',
              WebkitTextStroke: '3.5px #241307',
              paintOrder: 'stroke fill',
              textShadow: '0 0 24px rgba(245, 158, 11, 0.8), 0 6px 16px rgba(0,0,0,0.8)',
            }}
          >
            فَوَجَدَ فِيهَا جَرَّةً فِيهَا ذَهَبٌ
          </span>
          <span
            style={{
              fontFamily: "'Poppins', 'Montserrat', 'DejaVu Sans', sans-serif",
              fontWeight: 800,
              fontSize: 24,
              letterSpacing: '1.5px',
              color: '#FEF3C7',
              WebkitTextStroke: '3px #1F1209',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 12px rgba(0,0,0,0.8)',
            }}
          >
            HR. BUKHARI 3472 &amp; MUSLIM 1721
          </span>
        </div>
      )}

      {/* Shot-Synced Documentary Headlines & Crimson/Gold Punchline Banners */}
      {HUD_CUES.map((cue) => {
        if (frame < cue.startFrame || frame >= cue.endFrame) return null;
        const localFrame = frame - cue.startFrame;
        const pop = spring({
          frame: localFrame,
          fps,
          config: { damping: 14, stiffness: 240 },
        });
        const fadeOut = interpolate(
          frame,
          [cue.endFrame - 6, cue.endFrame],
          [1, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        );

        return (
          <div
            key={cue.id}
            style={{
              position: 'absolute',
              top: cue.topPx ?? 145,
              left: 36,
              right: 36,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              opacity: fadeOut,
              transform: `scale(${pop})`,
            }}
          >
            {cue.topText && (
              <span style={{ ...TITLE_STYLE, fontSize: 58 }}>{cue.topText}</span>
            )}
            {cue.redBanner && (
              <div style={{ ...RED_BANNER_STYLE, transform: 'rotate(-1.2deg)' }}>
                <span
                  style={{
                    ...TITLE_STYLE,
                    fontSize: 44,
                    WebkitTextStroke: '3.5px #0E0E0E',
                  }}
                >
                  {cue.redBanner}
                </span>
              </div>
            )}
            {cue.goldBanner && (
              <div style={{ ...GOLD_BANNER_STYLE, transform: 'rotate(-1.0deg)' }}>
                <span
                  style={{
                    ...TITLE_STYLE,
                    fontSize: 44,
                    WebkitTextStroke: '3.5px #0E0E0E',
                  }}
                >
                  {cue.goldBanner}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
