export const FPS = 30;
export const TOTAL = 1956; // 65.2s @ 30fps (covers 64.99s voiceover.mp3)

export const ARABIC_RANGE: [number, number] = [266, 385]; // 8.87s - 12.83s

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export interface HudCue {
  id: string;
  startFrame: number;
  endFrame: number;
  topText?: string;
  redBanner?: string;
  goldBanner?: string;
  topPx?: number;
}

/**
 * Shot-synced 9:16 headlines & punchline banners.
 * Carefully timed so every top HUD banner clears BEFORE any comic speech bubble appears.
 */
export const HUD_CUES: HudCue[] = [
  {
    id: 'hook-greedy',
    startFrame: 5,
    endFrame: 92,
    topText: 'BIASA BERTENGKAR',
    redBanner: 'BEREBUT HARTA',
    topPx: 145,
  },
  {
    id: 'hook-twist',
    startFrame: 98,
    endFrame: 156,
    topText: 'TAPI DUA PRIA INI',
    goldBanner: 'MENOLAK EMAS!',
    topPx: 145,
  },
  {
    id: 'found-gold',
    startFrame: 390,
    endFrame: 486,
    topText: 'DI DALAM TANAH',
    goldBanner: 'SEGUCI EMAS!',
    topPx: 145,
  },
  {
    id: 'visit-seller',
    startFrame: 498,
    endFrame: 604,
    topText: 'BUKANNYA DIAMBIL',
    redBanner: 'KEMBALIKAN KE PENJUAL',
    topPx: 145,
  },
  {
    id: 'seek-arbiter',
    startFrame: 918,
    endFrame: 1032,
    topText: 'MENCARI PENENGAH',
    goldBanner: 'SIAPA YANG BERHAK?',
    topPx: 145,
  },
  {
    id: 'climax-honesty',
    startFrame: 1548,
    endFrame: 1734,
    topText: 'BERLOMBA MENJAGA',
    goldBanner: 'KEJUJURAN',
    topPx: 145,
  },
  {
    id: 'moral-punchline',
    startFrame: 1743,
    endFrame: 1866,
    topText: 'TIDAK SEMUA HARTA',
    redBanner: 'PANTAS DIMILIKI',
    topPx: 145,
  },
  {
    id: 'cta-share',
    startFrame: 1872,
    endFrame: 1953,
    topText: 'BAGIKAN KISAH INI',
    goldBanner: 'PENGINGAT BERSAMA',
    topPx: 145,
  },
];
