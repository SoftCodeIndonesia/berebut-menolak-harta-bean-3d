import * as THREE from 'three';
import { mulberry32 } from './textures';

const extraTexCache = new Map<string, THREE.CanvasTexture>();
let externalSatelliteTex: THREE.Texture | null = null;

export function setSatelliteMapTexture(tex: THREE.Texture | null) {
  externalSatelliteTex = tex;
}

export function getSatelliteMapTexture(): THREE.Texture {
  return externalSatelliteTex ?? createSatelliteMiddleEastTexture();
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  key: string,
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  extraTexCache.set(key, tex);
  return tex;
}

/**
 * Shared terrain-height function for the 3D Middle East topographic map
 * (used by both the satellite texture, bump map, and 3D mesh displacement).
 */
export function sampleMiddleEastElevation(u: number, v: number): number {
  // u in [0..1] West -> East, v in [0..1] North -> South
  // Anatolia / Taurus mountain ridge (north-west)
  const anatolia = Math.exp(-((u - 0.34) ** 2 / 0.035 + (v - 0.16) ** 2 / 0.012)) * 0.9;
  // Zagros mountain ridge (north-east to south-east)
  const zagros = Math.exp(-(((u - 0.72) - (v - 0.32) * 0.65) ** 2 / 0.014 + (v - 0.42) ** 2 / 0.09)) * 1.05;
  // Levant coastal hills
  const levant = Math.exp(-((u - 0.41) ** 2 / 0.004 + (v - 0.50) ** 2 / 0.025)) * 0.55;
  // Western Arabian shield mountains
  const hijaz = Math.exp(-((u - 0.43) ** 2 / 0.006 + (v - 0.78) ** 2 / 0.04)) * 0.72;
  // Gentle ripples
  const ripple = Math.sin(u * 26) * Math.cos(v * 20) * 0.05 + Math.sin(u * 53 + v * 41) * 0.03;
  return anatolia + zagros + levant + hijaz + ripple;
}

function seaSignedDistance(u: number, v: number): number {
  // Smooth continuous coastal distance (> 0 means sea, < 0 means land) with organic shoreline ripples
  const coastWiggle =
    Math.sin(u * 42 + v * 33) * 0.006 +
    Math.cos(u * 85 - v * 64) * 0.003 +
    Math.sin(u * 140 + v * 110) * 0.0015;

  // 1. Mediterranean Sea (West of Levant & North of Egypt)
  const levantCoastU = 0.375 - Math.sin((v - 0.25) * 4.5) * 0.016 + (v - 0.45) * 0.03 + coastWiggle;
  const egyptCoastV = 0.615 + (u - 0.18) * 0.08 + coastWiggle;
  const medDist = Math.min(levantCoastU - u, egyptCoastV - v, v - 0.23);
  // Cyprus island punch-out
  const cyprusDist = 1.0 - ((u - 0.305) ** 2 / 0.0011 + (v - 0.34) ** 2 / 0.00032);
  const medFinal = Math.min(medDist, -cyprusDist * 0.015);

  // 2. Black Sea
  const blackDist = Math.min(0.085 - Math.cos(u * 9) * 0.015 + coastWiggle - v, u - 0.14, 0.56 - u);

  // 3. Caspian Sea
  const caspianDist = Math.min(u - (0.84 + Math.sin(v * 14) * 0.02 + coastWiggle), 0.28 - v);

  // 4. Red Sea (smooth diagonal rift)
  const redSeaCenterU = 0.365 + (v - 0.65) * 0.34 + coastWiggle;
  const redHalfW = 0.030 + (v - 0.65) * 0.028;
  const redDist = Math.min(redHalfW - Math.abs(u - redSeaCenterU), v - 0.642);

  // 5. Persian Gulf
  const gulfCenterV = 0.72 + (u - 0.72) * 0.42 + coastWiggle;
  const gulfHalfH = 0.045 + (u - 0.70) * 0.075;
  const gulfDist = Math.min(gulfHalfH - Math.abs(v - gulfCenterV), u - 0.695, 0.94 - u);

  return Math.max(medFinal, blackDist, caspianDist, redDist, gulfDist);
}

function isSeaPixel(u: number, v: number): boolean {
  return seaSignedDistance(u, v) > 0;
}

/**
 * Reference Image 4 style: Realistic 1536x960 Satellite/Topographic World Map
 * of the Eastern Mediterranean, Nile, Levant, Mesopotamia & Arabia with smooth coastlines.
 */
export function createSatelliteMiddleEastTexture(): THREE.CanvasTexture {
  const key = 'satelliteMiddleEast';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const w = 1536;
  const h = 960;
  const [canvas, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const rand = mulberry32(414);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const idx = (y * w + x) * 4;
      const noise = (rand() - 0.5) * 8;

      const sd = seaSignedDistance(u, v);
      // Smooth anti-aliased shoreline blend across [-0.004, +0.004]
      const seaFactor = Math.max(0, Math.min(1, (sd + 0.004) / 0.008));

      // Sea color
      const depth = Math.sin(u * 18 + v * 12) * 0.5 + 0.5;
      const shallowBoost = Math.max(0, 1 - sd * 45) * 24;
      const sr = 16 + depth * 12 + shallowBoost * 0.5 + noise * 0.4;
      const sg = 76 + depth * 28 + shallowBoost * 1.1 + noise * 0.4;
      const sb = 128 + depth * 28 + shallowBoost * 0.9 + noise * 0.5;

      // Land color
      const elev = sampleMiddleEastElevation(u, v);
      const desertVar = Math.sin(u * 15 - v * 11) * 0.5 + 0.5;
      let lr = 202 - elev * 52 + desertVar * 16 + noise;
      let lg = 166 - elev * 56 + desertVar * 10 + noise * 0.8;
      let lb = 114 - elev * 42 + desertVar * 6 + noise * 0.6;

      const mesopotamia =
        Math.exp(-((u - 0.62 - (v - 0.45) * 0.45) ** 2 / 0.0025 + (v - 0.46) ** 2 / 0.045));
      const nileDelta = Math.exp(-((u - 0.27) ** 2 / 0.0018 + (v - 0.67) ** 2 / 0.003));
      const greenMix = Math.min(0.65, mesopotamia * 0.45 + nileDelta * 0.65);

      lr = lr * (1 - greenMix) + 86 * greenMix;
      lg = lg * (1 - greenMix) + 124 * greenMix;
      lb = lb * (1 - greenMix) + 64 * greenMix;

      const eRight = sampleMiddleEastElevation(u + 0.005, v);
      const eDown = sampleMiddleEastElevation(u, v + 0.005);
      const shade = (elev - eRight) * 18 + (elev - eDown) * 14;
      lr += shade * 24;
      lg += shade * 22;
      lb += shade * 18;

      const r = lr * (1 - seaFactor) + sr * seaFactor;
      const g = lg * (1 - seaFactor) + sg * seaFactor;
      const b = lb * (1 - seaFactor) + sb * seaFactor;

      img.data[idx] = Math.max(0, Math.min(255, r));
      img.data[idx + 1] = Math.max(0, Math.min(255, g));
      img.data[idx + 2] = Math.max(0, Math.min(255, b));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Crisp glowing rivers (Nile, Euphrates, Tigris)
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3B82A8';
  // Nile + Delta fan
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(w * 0.255, h * 0.98);
  ctx.quadraticCurveTo(w * 0.265, h * 0.80, w * 0.272, h * 0.68);
  ctx.lineTo(w * 0.262, h * 0.62);
  ctx.moveTo(w * 0.272, h * 0.68);
  ctx.lineTo(w * 0.285, h * 0.625);
  ctx.stroke();

  // Tigris & Euphrates
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.50, h * 0.20);
  ctx.quadraticCurveTo(w * 0.57, h * 0.38, w * 0.655, h * 0.51);
  ctx.quadraticCurveTo(w * 0.685, h * 0.60, w * 0.708, h * 0.675);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(w * 0.56, h * 0.22);
  ctx.quadraticCurveTo(w * 0.64, h * 0.37, w * 0.672, h * 0.50);
  ctx.lineTo(w * 0.708, h * 0.675);
  ctx.stroke();

  // Thin crisp white geographic border lines (Reference Image 4 aesthetic)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2.2;
  const borders: [number, number][][] = [
    [[0.36, 0.27], [0.49, 0.27], [0.60, 0.26], [0.66, 0.30]],
    [[0.40, 0.28], [0.39, 0.42], [0.43, 0.52], [0.55, 0.48], [0.60, 0.26]],
    [[0.43, 0.52], [0.41, 0.64], [0.47, 0.60], [0.54, 0.57], [0.64, 0.63]],
    [[0.60, 0.26], [0.67, 0.33], [0.73, 0.52], [0.71, 0.67], [0.64, 0.63], [0.55, 0.48]],
    [[0.36, 0.63], [0.38, 0.65], [0.34, 0.70], [0.16, 0.70]],
  ];
  for (const poly of borders) {
    ctx.beginPath();
    poly.forEach(([pu, pv], i) => {
      if (i === 0) ctx.moveTo(pu * w, pv * h);
      else ctx.lineTo(pu * w, pv * h);
    });
    ctx.stroke();
  }

  return finalizeTexture(key, canvas);
}

/**
 * Matching grayscale bump map for subtle 3D terrain relief on the Middle East map.
 */
export function createWorldMapBumpTexture(): THREE.CanvasTexture {
  const key = 'worldMapBump';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const w = 512;
  const h = 320;
  const [canvas, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const val = isSeaPixel(u, v) ? 20 : Math.min(255, Math.round(70 + sampleMiddleEastElevation(u, v) * 155));
      const idx = (y * w + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(key, canvas, 1, 1, false);
}

/**
 * Reference Images 1 & 2 style: Lush rolling meadow-green & warm sunlit earth terrain texture.
 */
export function createTerrainGrassDesertTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const key = `terrainGrass_${repeatX}_${repeatY}`;
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 1024);
  const rand = mulberry32(515);

  ctx.fillStyle = '#6FA32D';
  ctx.fillRect(0, 0, 1024, 1024);

  // Soft sunlit organic meadow patches (warm yellow-green & rich olive-green)
  for (let i = 0; i < 160; i++) {
    const cx = rand() * 1024;
    const cy = rand() * 1024;
    const r = 45 + rand() * 130;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const col = rand() > 0.45 ? '138, 184, 52' : rand() > 0.25 ? '84, 136, 34' : '168, 152, 72';
    g.addColorStop(0, `rgba(${col}, ${0.14 + rand() * 0.16})`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

/**
 * Reference Images 1 & 2 style: Warm organic cobblestone path leading to the city gate.
 */
export function createCobblestoneRoadTexture(repeatX = 1, repeatY = 8): THREE.CanvasTexture {
  const key = `cobble_${repeatX}_${repeatY}`;
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(618);

  ctx.fillStyle = '#9C7E58';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const cx = rand() * 512;
    const cy = rand() * 512;
    const rx = 14 + rand() * 18;
    const ry = 10 + rand() * 14;
    const tone = Math.floor(150 + rand() * 65);
    ctx.fillStyle = `rgb(${tone}, ${Math.round(tone * 0.84)}, ${Math.round(tone * 0.62)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 50, 28, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

/**
 * Glowing mobile search UI screen for Scene 2 ("HARI INI · HITUNGAN DETIK").
 */
export function createPhoneScreenTexture(): THREE.CanvasTexture {
  const key = 'phoneScreen';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 920);

  const bg = ctx.createLinearGradient(0, 0, 0, 920);
  bg.addColorStop(0, '#0F172A');
  bg.addColorStop(1, '#1E293B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 920);

  // Status bar
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 22px "Arial", sans-serif';
  ctx.fillText('09:41', 36, 48);
  ctx.fillText('5G', 432, 48);

  // Search bar
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(28, 86, 456, 74, 37);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 26px "Arial", sans-serif';
  ctx.fillText('Buku Kedokteran Galen', 52, 132);

  // Speed pill
  ctx.fillStyle = '#22C55E';
  ctx.font = '900 24px "Arial", sans-serif';
  ctx.fillText('✓  Ditemukan: 0.02 detik!', 36, 206);

  // Mobile result cards
  const cards = [
    { tag: 'PDF LENGKAP · YUNANI', title: 'De Methodo Medendi', author: 'Galen · Arsip Digital' },
    { tag: 'TERVERIFIKASI', title: 'Risalah Hunain', author: 'Baghdad · Abad ke-9' },
    { tag: 'TERSEDIA INSTAN', title: 'Kitab Al-Ayn & Medis', author: '124.000 Manuskrip' },
  ];
  cards.forEach((c, idx) => {
    const y = 240 + idx * 204;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.96)';
    ctx.strokeStyle = idx === 0 ? '#38BDF8' : 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = idx === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(28, y, 456, 178, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.font = '800 20px "Arial", sans-serif';
    ctx.fillText(c.tag, 54, y + 46);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 32px "Arial", sans-serif';
    ctx.fillText(c.title, 54, y + 98);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px "Arial", sans-serif';
    ctx.fillText(c.author, 54, y + 144);
  });

  return finalizeTexture(key, canvas);
}

/**
 * Reference Image 3 inspired: Warm crimson & gold woven Persian/Abbasid library carpet.
 */
export function createCarpetTexture(): THREE.CanvasTexture {
  const key = 'abbasidCarpet';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#8F1D1D';
  ctx.fillRect(0, 0, 512, 512);

  // Outer gold & navy borders
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = 18;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, 428, 428);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.strokeRect(58, 58, 396, 396);

  // Central geometric medallion
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.moveTo(256, 110);
  ctx.lineTo(380, 256);
  ctx.lineTo(256, 402);
  ctx.lineTo(132, 256);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#1E3A5F';
  ctx.beginPath();
  ctx.arc(256, 256, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  return finalizeTexture(key, canvas);
}

/**
 * Handwritten parchment scroll with optional jagged missing center section ("APAKAH LENGKAP?").
 */
export function createScrollTextTexture(torn: boolean): THREE.CanvasTexture {
  const key = torn ? 'scrollTorn' : 'scrollIntact';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 768);
  const rand = mulberry32(torn ? 808 : 707);

  const grad = ctx.createLinearGradient(0, 0, 512, 768);
  grad.addColorStop(0, '#F5E7C8');
  grad.addColorStop(1, '#E5CE9E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 768);

  ctx.strokeStyle = '#8C5E32';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 472, 728);

  ctx.fillStyle = '#9E1B1B';
  ctx.fillRect(116, 48, 280, 28);
  ctx.fillStyle = '#F5E7C8';
  ctx.font = '900 18px "Arial", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GALENUS · CODEX MEDICUS', 256, 68);

  ctx.strokeStyle = '#382414';
  ctx.lineCap = 'round';
  for (let row = 0; row < 20; row++) {
    const y = 112 + row * 30;
    if (torn && row >= 7 && row <= 12) continue;

    ctx.lineWidth = 3.2;
    let x = 56;
    const endX = 452;
    while (x < endX - 24) {
      const segW = 18 + rand() * 38;
      ctx.beginPath();
      ctx.moveTo(x, y + (rand() - 0.5) * 3);
      ctx.quadraticCurveTo(
        x + segW * 0.5,
        y + (rand() - 0.5) * 9,
        Math.min(endX, x + segW),
        y + (rand() - 0.5) * 3
      );
      ctx.stroke();
      x += segW + 9 + rand() * 8;
    }
  }

  if (torn) {
    ctx.fillStyle = '#4A3623';
    ctx.beginPath();
    ctx.moveTo(32, 318);
    for (let px = 48; px <= 480; px += 28) {
      ctx.lineTo(px, 314 + (rand() - 0.5) * 26);
    }
    ctx.lineTo(480, 488);
    for (let px = 460; px >= 32; px -= 28) {
      ctx.lineTo(px, 486 + (rand() - 0.5) * 26);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#38BDF8';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 336, 420, 134);
    ctx.setLineDash([]);

    ctx.fillStyle = '#FACC15';
    ctx.font = '900 58px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?  HILANG  ?', 256, 422);
  }

  return finalizeTexture(key, canvas);
}

/**
 * Standing gold-framed 3D tabletop roadmap card face texture.
 */
export function createRoadmapCardTexture(
  num: string,
  title: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const key = `card_${num}_${title}`;
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 680);

  const grad = ctx.createLinearGradient(0, 0, 0, 680);
  grad.addColorStop(0, '#FFFDF7');
  grad.addColorStop(1, '#F2E5CA');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 680);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 135);
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 132, 512, 8);

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(256, 135, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 54px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(num, 256, 154);

  ctx.save();
  ctx.translate(256, 315);
  ctx.strokeStyle = '#1E293B';
  ctx.fillStyle = accentHex;
  ctx.lineWidth = 7;
  if (num === '01') {
    ctx.beginPath();
    ctx.roundRect(-70, -48, 140, 104, 14);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-36, -14);
    ctx.lineTo(36, -14);
    ctx.moveTo(-36, 14);
    ctx.lineTo(24, 14);
    ctx.stroke();
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(20, 36);
    ctx.lineTo(86, -68);
    ctx.lineTo(66, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (num === '02') {
    ctx.beginPath();
    ctx.arc(-22, 10, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(26, -12, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE047';
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.roundRect(-62, -62, 124, 124, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 72px "Arial Black", sans-serif';
    ctx.fillText('?', 0, 26);
  }
  ctx.restore();

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 44px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 488);

  ctx.fillStyle = '#475569';
  ctx.font = '700 28px "Arial", sans-serif';
  ctx.fillText(subtitle, 256, 548);

  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 660);

  return finalizeTexture(key, canvas);
}

/**
 * Warm geometric sandstone/terracotta courtyard floor tiles with subtle grout lines.
 */
export function createCourtyardTileTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const key = `courtyard_${repeatX}_${repeatY}`;
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(909);

  ctx.fillStyle = '#DEC098';
  ctx.fillRect(0, 0, 512, 512);

  const cells = 4;
  const step = 512 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const px = x * step;
      const py = y * step;
      const shift = Math.floor((rand() - 0.5) * 14);
      const isAccent = (x + y) % 2 === 0;
      const r = (isAccent ? 226 : 212) + shift;
      const g = (isAccent ? 192 : 174) + shift;
      const b = (isAccent ? 148 : 132) + shift;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(px + 3, py + 3, step - 6, step - 6);

      ctx.strokeStyle = 'rgba(138, 95, 56, 0.30)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + step * 0.5, py + 14);
      ctx.lineTo(px + step - 14, py + step * 0.5);
      ctx.lineTo(px + step * 0.5, py + step - 14);
      ctx.lineTo(px + 14, py + step * 0.5);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(122, 84, 48, 0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 1.5, py + 1.5, step - 3, step - 3);
    }
  }

  return finalizeTexture(key, canvas, repeatX, repeatY);
}

/**
 * Reference Image 2 aesthetic: Crimson vertical hanging wall banner with gold trim & Abbasid geometric crest.
 */
export function createWallBannerTexture(motif: 'script' | 'crest' = 'crest'): THREE.CanvasTexture {
  const key = `wallBanner_${motif}`;
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(0, 0, 256, 512);

  // Crisp double white/gold borders
  ctx.strokeStyle = '#FEF3C7';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 484);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, 204, 460);

  ctx.strokeStyle = '#FEF3C7';
  ctx.fillStyle = '#FEF3C7';
  if (motif === 'crest') {
    // Geometric 8-pointed Abbasid star + calligraphic strokes
    ctx.save();
    ctx.translate(128, 175);
    ctx.lineWidth = 6;
    ctx.strokeRect(-46, -46, 92, 92);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-46, -46, 92, 92);
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.restore();

    for (let i = 0; i < 4; i++) {
      const y = 305 + i * 36;
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.roundRect(70 + (i % 2) * 14, y, 116 - (i % 2) * 28, 12, 6);
      ctx.fill();
    }
  } else {
    // Vertical stylized calligraphic ribbon strokes
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const y = 90 + i * 74;
      ctx.beginPath();
      ctx.moveTo(68, y);
      ctx.quadraticCurveTo(128, y - 16, 188, y + 8);
      ctx.stroke();
    }
  }

  return finalizeTexture(key, canvas);
}

/**
 * Reference Images 2 & 4 aesthetic: Warm glowing golden sunlit mashrabiya / lattice window grid.
 */
export function createLatticeWindowTexture(): THREE.CanvasTexture {
  const key = 'latticeWindow';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createRadialGradient(256, 220, 40, 256, 256, 360);
  grad.addColorStop(0, '#FFFDF0');
  grad.addColorStop(0.55, '#FDE68A');
  grad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle wooden lattice mullions
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 10;
  for (let i = 1; i < 4; i++) {
    const p = (i * 512) / 4;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, 496, 496);

  return finalizeTexture(key, canvas);
}

/**
 * Reference Image 3 (Mahar Dhika) style dark rounded pill with gold border for map cities & distance.
 */
export function createMaharDistancePillSprite(
  text: string,
  icon: 'city' | 'km' = 'city'
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(17, 24, 39, 0.90)';
  ctx.strokeStyle = icon === 'km' ? '#FACC15' : '#F8FAFC';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 18, 452, 82, 41);
  ctx.fill();
  ctx.stroke();

  if (icon === 'km') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(64, 59, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 36px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 266, 72);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 38px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 240, 72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(3.8, 0.95, 1);
  return sp;
}

/**
 * Sunlit Mesopotamian desert sky dome so the Round City's blue moat/Tigris,
 * golden gate domes, lush date palms, and turquoise central dome pop vividly.
 */
export function createDesertDaySkyTexture(): THREE.CanvasTexture {
  const key = 'desertDaySky';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 512);
  const rand = mulberry32(101);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#8AB8DC');
  grad.addColorStop(0.28, '#C9DEEC');
  grad.addColorStop(0.45, '#F2E9D5');
  grad.addColorStop(0.54, '#E6D2B0');
  grad.addColorStop(0.75, '#D4BA92');
  grad.addColorStop(1.0, '#CCB38A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle wispy cream cloud streaks in upper sky
  for (let i = 0; i < 55; i++) {
    const cx = rand() * 1024;
    const cy = 65 + rand() * 155;
    const rx = 70 + rand() * 180;
    const ry = 6 + rand() * 16;
    const cGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    const a = 0.08 + rand() * 0.14;
    cGrad.addColorStop(0, `rgba(255, 250, 240, ${a})`);
    cGrad.addColorStop(1, 'rgba(255, 250, 240, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return finalizeTexture(key, canvas);
}

/**
 * Warm sandy-ochre Mesopotamian alluvial plain with irrigated field patches.
 */
export function createMesopotamiaGroundTexture(): THREE.CanvasTexture {
  const key = 'mesopotamiaGround';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 1024);
  const rand = mulberry32(202);

  ctx.fillStyle = '#D7BF96';
  ctx.fillRect(0, 0, 1024, 1024);

  // Organic wind-swept dust gradients
  for (let i = 0; i < 120; i++) {
    const cx = rand() * 1024;
    const cy = rand() * 1024;
    const r = 60 + rand() * 170;
    const g = ctx.createRadialGradient(cx, cy, 5, cx, cy, r);
    const tone = rand() > 0.5 ? '230, 209, 170' : '188, 160, 118';
    g.addColorStop(0, `rgba(${tone}, ${0.14 + rand() * 0.14})`);
    g.addColorStop(1, `rgba(${tone}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Muted dark-olive & umber rectangular cultivated/irrigated field patches
  const patchColors = ['#8E7853', '#7E6E4C', '#A58D64'];
  for (let i = 0; i < 110; i++) {
    const px = rand() * 980;
    const py = rand() * 980;
    const pw = 28 + rand() * 78;
    const ph = 18 + rand() * 48;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((rand() - 0.5) * 0.32);
    ctx.globalAlpha = 0.25 + rand() * 0.35;
    ctx.fillStyle = patchColors[i % patchColors.length];
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  return finalizeTexture(key, canvas, 3, 3);
}

/**
 * Circular lush oasis garden with central cream-stone plaza circle (r = 0.38)
 * and 4 radial diagonal sandstone walkways at 45, 135, 225, 315 degrees.
 */
export function createOasisGardenTexture(): THREE.CanvasTexture {
  const key = 'oasisGarden';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 1024);
  const rand = mulberry32(303);

  ctx.fillStyle = '#5C773F';
  ctx.fillRect(0, 0, 1024, 1024);

  // Dappled olive & palm-grove grass organic patches
  const foliageCols = ['73, 97, 49', '117, 137, 80', '84, 110, 54', '142, 134, 88'];
  for (let i = 0; i < 240; i++) {
    const cx = rand() * 1024;
    const cy = rand() * 1024;
    const r = 24 + rand() * 75;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    const col = foliageCols[i % foliageCols.length];
    g.addColorStop(0, `rgba(${col}, ${0.22 + rand() * 0.28})`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4 pale sandstone diagonal radial garden walkways (45, 135, 225, 315 deg)
  ctx.save();
  ctx.translate(512, 512);
  ctx.strokeStyle = '#DECAA4';
  ctx.lineWidth = 42;
  for (const deg of [45, 135, 225, 315]) {
    const a = (deg * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 620, Math.sin(a) * 620);
    ctx.stroke();
  }
  ctx.strokeStyle = '#B89B6C';
  ctx.lineWidth = 4;
  for (const deg of [45, 135, 225, 315]) {
    const a = (deg * Math.PI) / 180;
    const nx = -Math.sin(a) * 21;
    const ny = Math.cos(a) * 21;
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.lineTo(Math.cos(a) * 620 + nx, Math.sin(a) * 620 + ny);
    ctx.moveTo(-nx, -ny);
    ctx.lineTo(Math.cos(a) * 620 - nx, Math.sin(a) * 620 - ny);
    ctx.stroke();
  }
  ctx.restore();

  // Central cream-stone plaza circle (r = 0.48 of texture radius)
  const plazaR = 512 * 0.48;
  ctx.save();
  ctx.beginPath();
  ctx.arc(512, 512, plazaR, 0, Math.PI * 2);
  ctx.fillStyle = '#E2D2B2';
  ctx.fill();
  ctx.clip();

  // Subtle limestone tile grid inside central circle
  ctx.strokeStyle = 'rgba(148, 120, 82, 0.25)';
  ctx.lineWidth = 2;
  for (let p = 512 - plazaR; p <= 512 + plazaR; p += 26) {
    ctx.beginPath();
    ctx.moveTo(p, 512 - plazaR);
    ctx.lineTo(p, 512 + plazaR);
    ctx.moveTo(512 - plazaR, p);
    ctx.lineTo(512 + plazaR, p);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = '#B69A6E';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(512, 512, plazaR, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeTexture(key, canvas);
}

/**
 * Calibrated world-meter sandstone ashlar masonry for ExtrudeGeometry curved walls.
 */
export function createExtrudeSandstoneTexture(): THREE.CanvasTexture {
  const key = 'extrudeSandstone';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(404);

  ctx.fillStyle = '#D6B784';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * cw + offset;
      const by = r * rh;
      const shift = Math.round((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${214 + shift}, ${183 + Math.round(shift * 0.85)}, ${132 + Math.round(shift * 0.65)})`;
      ctx.fillRect(bx + 2, by + 2, cw - 4, rh - 4);
    }
  }

  ctx.strokeStyle = 'rgba(155, 126, 84, 0.55)';
  ctx.lineWidth = 3;
  for (let r = 0; r <= rows; r++) {
    const y = r * rh;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    if (r < rows) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = 0; c <= cols; c++) {
        const x = (c * cw + offset) % 512;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rh);
        ctx.stroke();
      }
    }
  }

  return finalizeTexture(key, canvas, 0.16, 0.22);
}

/**
 * Standing status/decision board texture for forensic checklists & chapter beats.
 */
export function createStatusBoardTexture(
  num: string,
  title: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const key = `statusBoard_${num}_${title}_${accentHex}`;
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 640);
  const grad = ctx.createLinearGradient(0, 0, 0, 640);
  grad.addColorStop(0, '#FFFDF7');
  grad.addColorStop(1, '#EFE3CA');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 124, 512, 8);

  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(256, 128, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(num, 256, 144);

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 42px "Arial Black", sans-serif';
  ctx.fillText(title, 256, 320);

  ctx.fillStyle = '#475569';
  ctx.font = '700 26px "Arial", sans-serif';
  ctx.fillText(subtitle, 256, 392);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 592);

  return finalizeTexture(key, canvas);
}

/**
 * Medical treatment sequence flowchart board (ordered green-cyan vs warning misordered red).
 */
export function createTreatmentStepsTexture(misordered: boolean): THREE.CanvasTexture {
  const key = misordered ? 'treatmentSteps_bad' : 'treatmentSteps_good';
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(768, 512);
  ctx.fillStyle = misordered ? '#2A0E12' : '#0B2230';
  ctx.fillRect(0, 0, 768, 512);

  ctx.strokeStyle = misordered ? '#EF4444' : '#22D3EE';
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, 740, 484);

  ctx.fillStyle = misordered ? '#FCA5A5' : '#A5F3FC';
  ctx.font = '900 32px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    misordered ? 'URUTAN KELIRU · BERBAHAYA!' : 'URUTAN PERAWATAN GALENUS · TEPAT',
    384,
    68
  );

  const steps = misordered
    ? [
        { num: '1', label: 'DIAGNOSIS', bg: '#1E293B', stroke: '#94A3B8' },
        { num: '3!', label: 'PERAWATAN?', bg: '#991B1B', stroke: '#F87171' },
        { num: '2?', label: 'DOSIS?', bg: '#991B1B', stroke: '#F87171' },
      ]
    : [
        { num: '1', label: 'DIAGNOSIS', bg: '#0E7490', stroke: '#22D3EE' },
        { num: '2', label: 'DOSIS OBAT', bg: '#0E7490', stroke: '#22D3EE' },
        { num: '3', label: 'PERAWATAN', bg: '#15803D', stroke: '#4ADE80' },
      ];

  steps.forEach((st, idx) => {
    const bx = 46 + idx * 244;
    const by = 140;
    ctx.fillStyle = st.bg;
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(bx, by, 188, 230, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 58px "Arial Black", sans-serif';
    ctx.fillText(st.num, bx + 94, by + 95);

    ctx.font = '900 24px "Arial Black", sans-serif';
    ctx.fillText(st.label, bx + 94, by + 178);

    if (idx < 2) {
      ctx.fillStyle = misordered ? '#F87171' : '#FACC15';
      ctx.font = '900 48px "Arial Black", sans-serif';
      ctx.fillText('→', bx + 216, by + 132);
    }
  });

  ctx.fillStyle = misordered ? '#FECACA' : '#BBF7D0';
  ctx.font = '800 24px "Arial", sans-serif';
  ctx.fillText(
    misordered
      ? 'Hubungan langkah berubah -> pembaca salah memahami teks'
      : 'Terjemahan akurat -> urutan tindakan medis utuh',
    384,
    442
  );

  return finalizeTexture(key, canvas);
}

/**
 * Glowing language plaque texture for YUNANI, SURYANI, ARAB, PERSIA, INDIA.
 */
export function createLanguageEmblemTexture(
  title: string,
  scriptSample: string,
  accentHex: string
): THREE.CanvasTexture {
  const key = `lang_${title}_${accentHex}`;
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 320);
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(1, '#1E293B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 292, 24);
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.font = '900 56px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 128);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 40px "Georgia", serif';
  ctx.fillText(scriptSample, 256, 224);

  return finalizeTexture(key, canvas);
}

/**
 * Crisp white cartoon dialogue speech bubble with bottom comic tail pointing at speaker.
 */
export function createSpeechBubbleTexture(
  line1: string,
  line2: string,
  accentLine2 = '#B91C1C',
  tailSide: 'left' | 'center' | 'right' = 'left'
): THREE.CanvasTexture {
  const key = `speech_${line1}_${line2}_${accentLine2}_${tailSide}`;
  const existing = extraTexCache.get(key);
  if (existing) return existing;

  const w = 768;
  const h = 320;
  const [canvas, ctx] = makeCanvas(w, h);

  const bx = 26;
  const by = 18;
  const bw = 716;
  const bh = 224;
  const r = 42;

  const tailCoords =
    tailSide === 'right'
      ? { rBase: 580, tipX: 636, lBase: 516 }
      : tailSide === 'center'
        ? { rBase: 420, tipX: 384, lBase: 348 }
        : { rBase: 252, tipX: 132, lBase: 188 };

  const drawBubblePath = (dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(bx + r + dx, by + dy);
    ctx.lineTo(bx + bw - r + dx, by + dy);
    ctx.quadraticCurveTo(bx + bw + dx, by + dy, bx + bw + dx, by + r + dy);
    ctx.lineTo(bx + bw + dx, by + bh - r + dy);
    ctx.quadraticCurveTo(bx + bw + dx, by + bh + dy, bx + bw - r + dx, by + bh + dy);
    ctx.lineTo(tailCoords.rBase + dx, by + bh + dy);
    ctx.lineTo(tailCoords.tipX + dx, 304 + dy);
    ctx.lineTo(tailCoords.lBase + dx, by + bh + dy);
    ctx.lineTo(bx + r + dx, by + bh + dy);
    ctx.quadraticCurveTo(bx + dx, by + bh + dy, bx + dx, by + bh - r + dy);
    ctx.lineTo(bx + dx, by + r + dy);
    ctx.quadraticCurveTo(bx + dx, by + dy, bx + r + dx, by + dy);
    ctx.closePath();
  };

  // Soft drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  drawBubblePath(8, 10);
  ctx.fill();

  // Crisp white comic bubble body + dark ink outline
  ctx.fillStyle = '#FFFFFF';
  drawBubblePath(0, 0);
  ctx.fill();
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111827';
  ctx.font = '900 48px "Montserrat", "Poppins", "Arial Black", sans-serif';
  ctx.fillText(line1, w / 2, 92);

  ctx.fillStyle = accentLine2;
  ctx.font = '900 54px "Montserrat", "Poppins", "Arial Black", sans-serif';
  ctx.fillText(line2, w / 2, 168);

  return finalizeTexture(key, canvas);
}

/**
 * Reusable billboarded speech bubble sprite with depthTest disabled.
 */
export function createSpeechBubbleSprite(
  line1: string,
  line2: string,
  accentLine2 = '#B91C1C',
  tailSide: 'left' | 'center' | 'right' = 'left'
): THREE.Sprite {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createSpeechBubbleTexture(line1, line2, accentLine2, tailSide),
      transparent: true,
      depthTest: false,
    })
  );
  sp.visible = false;
  return sp;
}
