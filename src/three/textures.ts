import * as THREE from 'three';

export type ArmorStyle =
  | 'peasantBrown'
  | 'byzantineBlue'
  | 'enemyGreen'
  | 'enemyBrown';

export type FaceExpression =
  | 'neutral'
  | 'focused'
  | 'worried'
  | 'panicked'
  | 'confused'
  | 'talking'
  | 'smugCalm'
  | 'shocked'
  | 'sweatPanic'
  | 'angryGreedy'
  | 'happySmile';

export type SkyMood = 'twilight' | 'sunset';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

const torsoTexCache = new Map<ArmorStyle, THREE.CanvasTexture>();
const faceTexCache = new Map<FaceExpression, THREE.CanvasTexture>();
const shieldTexCache = new Map<string, THREE.CanvasTexture>();
let cachedParticleTex: THREE.CanvasTexture | null = null;
let cachedWaterNormalTex: THREE.CanvasTexture | null = null;

/**
 * Full torso-only texture (now that head is its own smooth sphere, torso armor
 * covers 100% of the oval body cleanly from collar to hem!).
 */
export function createTorsoTexture(style: ArmorStyle): THREE.CanvasTexture {
  const existing = torsoTexCache.get(style);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);

  if (style === 'peasantBrown') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#8A522B');
    grad.addColorStop(0.65, '#71401F');
    grad.addColorStop(1, '#542D14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Soft cloth fold highlights
    ctx.fillStyle = 'rgba(255,235,210,0.06)';
    for (let x = 32; x < 512; x += 64) {
      ctx.fillRect(x, 0, 18, 512);
    }

    // Leather belt + subtle metallic buckle
    ctx.fillStyle = '#2B180D';
    ctx.fillRect(0, 310, 512, 34);
    ctx.fillStyle = '#D9A94E';
    ctx.fillRect(236, 314, 40, 26);
    ctx.fillStyle = '#2B180D';
    ctx.fillRect(246, 320, 20, 14);
  } else if (style === 'byzantineBlue') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#2C4285');
    grad.addColorStop(1, '#1B2B5C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Smooth fine Byzantine scale armor
    ctx.strokeStyle = 'rgba(12, 20, 48, 0.72)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 18; row++) {
      const y = 14 + row * 28;
      const offset = (row % 2) * 16;
      for (let x = -16; x < 528; x += 32) {
        ctx.fillStyle = row % 2 === 0 ? '#324B96' : '#283E7D';
        ctx.beginPath();
        ctx.arc(x + offset, y, 14, 0, Math.PI, false);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Red-gold imperial waist belt
    ctx.fillStyle = '#6E2419';
    ctx.fillRect(0, 312, 512, 36);
    ctx.fillStyle = '#E6B84C';
    ctx.fillRect(0, 312, 512, 5);
    ctx.fillRect(0, 343, 512, 5);
    for (let x = 22; x < 512; x += 48) {
      ctx.fillRect(x, 323, 12, 12);
    }
  } else if (style === 'enemyGreen') {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#365C38');
    grad.addColorStop(1, '#233D24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(18, 34, 19, 0.75)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 18; row++) {
      const y = 14 + row * 28;
      const offset = (row % 2) * 14;
      for (let x = -14; x < 528; x += 28) {
        ctx.fillStyle = row % 2 === 0 ? '#3E6B40' : '#315433';
        ctx.beginPath();
        ctx.arc(x + offset, y, 12, 0, Math.PI, false);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#4A2B18';
    ctx.fillRect(0, 312, 512, 32);
    ctx.fillStyle = '#D4A84F';
    ctx.fillRect(236, 316, 40, 24);
  } else {
    // enemyBrown (turbaned rowers quilted tunic)
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#6B4326');
    grad.addColorStop(1, '#472B17');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(35, 20, 10, 0.55)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 26) {
      for (let x = 0; x < 512; x += 26) {
        ctx.strokeRect(x, y, 26, 26);
      }
    }
    ctx.fillStyle = '#2B180D';
    ctx.fillRect(0, 314, 512, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  torsoTexCache.set(style, tex);
  return tex;
}

/**
 * Clean, crisp 2D cartoon face decal mapped to the front of the smooth spherical head.
 */
export function createFaceTexture(expression: FaceExpression): THREE.CanvasTexture {
  const existing = faceTexCache.get(expression);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = '#141210';
  ctx.fillStyle = '#141210';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (expression === 'neutral') {
    // Subtle cute dot eyes (slightly wider apart like reference)
    ctx.beginPath();
    ctx.arc(88, 120, 7.5, 0, Math.PI * 2);
    ctx.arc(168, 120, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Soft calm mouth line
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(116, 154);
    ctx.quadraticCurveTo(128, 158, 140, 154);
    ctx.stroke();
  } else if (expression === 'focused') {
    ctx.beginPath();
    ctx.arc(88, 122, 7.5, 0, Math.PI * 2);
    ctx.arc(168, 122, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(72, 102);
    ctx.lineTo(104, 108);
    ctx.moveTo(184, 102);
    ctx.lineTo(152, 108);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(112, 158);
    ctx.quadraticCurveTo(128, 152, 144, 158);
    ctx.stroke();
  } else if (expression === 'worried') {
    ctx.beginPath();
    ctx.arc(88, 124, 8, 0, Math.PI * 2);
    ctx.arc(168, 124, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(72, 108);
    ctx.lineTo(102, 98);
    ctx.moveTo(184, 108);
    ctx.lineTo(154, 98);
    ctx.stroke();

    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(128, 160, 11, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expression === 'confused') {
    // One raised curious eyebrow, one flat/lowered eyebrow, questioning mouth
    ctx.beginPath();
    ctx.arc(88, 124, 8.5, 0, Math.PI * 2);
    ctx.arc(168, 120, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 5.5;
    // Left eyebrow arched high, right eyebrow lowered & flat
    ctx.beginPath();
    ctx.moveTo(70, 96);
    ctx.quadraticCurveTo(88, 82, 106, 98);
    ctx.moveTo(150, 104);
    ctx.lineTo(186, 98);
    ctx.stroke();

    // Slightly crooked questioning mouth
    ctx.beginPath();
    ctx.moveTo(112, 158);
    ctx.quadraticCurveTo(126, 150, 144, 158);
    ctx.stroke();
  } else if (expression === 'talking') {
    // Expressive slanted eyebrows + wide open speaking mouth (Ref Image 2 leader)
    ctx.beginPath();
    ctx.arc(88, 120, 8, 0, Math.PI * 2);
    ctx.arc(168, 120, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(70, 98);
    ctx.lineTo(104, 108);
    ctx.moveTo(186, 98);
    ctx.lineTo(152, 108);
    ctx.stroke();

    ctx.fillStyle = '#3B1111';
    ctx.beginPath();
    ctx.ellipse(128, 160, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'smugCalm') {
    // Reference 1 & 3 left character: half-lidded cool eyes + soft rosy cheek blush + smirk
    ctx.fillStyle = 'rgba(244, 114, 100, 0.34)';
    ctx.beginPath();
    ctx.ellipse(66, 146, 20, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(190, 146, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Slanted half-lidded eyes
    ctx.fillStyle = '#141210';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(88, 122, 10, 0, Math.PI, false);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(168, 122, 10, 0, Math.PI, false);
    ctx.fill();

    // Heavy flat eyelids + determined brows
    ctx.beginPath();
    ctx.moveTo(68, 118);
    ctx.lineTo(108, 122);
    ctx.moveTo(148, 122);
    ctx.lineTo(188, 118);
    ctx.stroke();

    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(70, 96);
    ctx.lineTo(106, 104);
    ctx.moveTo(186, 96);
    ctx.lineTo(150, 104);
    ctx.stroke();

    // Small confident mouth
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(116, 156);
    ctx.quadraticCurveTo(130, 165, 142, 154);
    ctx.stroke();
  } else if (expression === 'shocked') {
    // Reference 2 campfire shock: huge white eyes O O + tiny pupils + open O mouth + blush
    ctx.fillStyle = 'rgba(244, 114, 100, 0.28)';
    ctx.beginPath();
    ctx.ellipse(62, 150, 18, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(194, 150, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 5.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(92, 118, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(164, 118, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny shock pupils
    ctx.fillStyle = '#141210';
    ctx.beginPath();
    ctx.arc(92, 118, 4.8, 0, Math.PI * 2);
    ctx.arc(164, 118, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // High surprised brows
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(72, 86);
    ctx.quadraticCurveTo(92, 74, 110, 86);
    ctx.moveTo(146, 86);
    ctx.quadraticCurveTo(164, 74, 184, 86);
    ctx.stroke();

    // Open crimson-pink O mouth
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.ellipse(128, 164, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'sweatPanic') {
    // Reference 3 right character: big white eyes + cyan sweatdrop + shock lines + clenched teeth!
    ctx.lineWidth = 5.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(96, 118, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(160, 118, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#141210';
    ctx.beginPath();
    ctx.arc(96, 118, 4.8, 0, Math.PI * 2);
    ctx.arc(160, 118, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Worried angled brows
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(76, 94);
    ctx.lineTo(108, 84);
    ctx.moveTo(180, 94);
    ctx.lineTo(148, 84);
    ctx.stroke();

    // Clenched teeth grimace
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(128, 162, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(105, 162);
    ctx.lineTo(151, 162);
    for (const tx of [114, 123, 133, 142]) {
      ctx.moveTo(tx, 151);
      ctx.lineTo(tx, 173);
    }
    ctx.stroke();

    // Large outlined cyan sweatdrop on left temple
    ctx.fillStyle = '#7DD3FC';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(46, 94);
    ctx.quadraticCurveTo(62, 126, 46, 136);
    ctx.quadraticCurveTo(30, 126, 46, 94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Comic shock lines on right edge
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(206, 102);
    ctx.lineTo(234, 92);
    ctx.moveTo(208, 122);
    ctx.lineTo(238, 122);
    ctx.moveTo(206, 142);
    ctx.lineTo(234, 152);
    ctx.stroke();
  } else if (expression === 'angryGreedy') {
    // Fierce V-brows + intense eyes + shouting mouth
    ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
    ctx.beginPath();
    ctx.ellipse(66, 144, 18, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(190, 144, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#141210';
    ctx.beginPath();
    ctx.arc(90, 122, 9.5, 0, Math.PI * 2);
    ctx.arc(166, 122, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Sharp V angry brows
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(64, 92);
    ctx.lineTo(112, 114);
    ctx.moveTo(192, 92);
    ctx.lineTo(144, 114);
    ctx.stroke();

    // Wide shouting mouth with teeth
    ctx.lineWidth = 5.5;
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(128, 162, 24, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(110, 148, 36, 7);
  } else if (expression === 'happySmile') {
    // Warm joyful eyes + coral blush + big friendly smile
    ctx.fillStyle = 'rgba(244, 114, 100, 0.36)';
    ctx.beginPath();
    ctx.ellipse(66, 142, 20, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(190, 142, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(88, 122, 14, Math.PI * 1.12, Math.PI * 1.88, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(168, 122, 14, Math.PI * 1.12, Math.PI * 1.88, false);
    ctx.stroke();

    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(106, 150);
    ctx.quadraticCurveTo(128, 174, 150, 150);
    ctx.stroke();
  } else {
    // panicked
    ctx.lineWidth = 5.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(88, 120, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(168, 120, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#141210';
    ctx.beginPath();
    ctx.arc(88, 120, 5, 0, Math.PI * 2);
    ctx.arc(168, 120, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3B1111';
    ctx.beginPath();
    ctx.ellipse(128, 164, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#60A5FA';
    ctx.beginPath();
    ctx.moveTo(204, 76);
    ctx.quadraticCurveTo(216, 98, 204, 106);
    ctx.quadraticCurveTo(192, 98, 204, 76);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  faceTexCache.set(expression, tex);
  return tex;
}

/**
 * Soft, clean architectural sandstone blocks (subtle warm mortar, no noisy black grid!).
 */
export function createSandstoneBrickTexture(repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(42);

  // Warm cream-sandstone base
  ctx.fillStyle = '#E5BE8A';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 6;
  const cols = 3;
  const rowH = 512 / rows;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const shade = Math.floor((rand() - 0.5) * 14);
      const R = 230 + shade;
      const G = 189 + shade;
      const B = 136 + shade;

      // Subtle vertical bevel gradient inside each stone block
      const bGrad = ctx.createLinearGradient(x, y, x, y + rowH);
      bGrad.addColorStop(0, `rgb(${Math.min(255, R + 8)}, ${Math.min(255, G + 6)}, ${Math.min(255, B + 4)})`);
      bGrad.addColorStop(1, `rgb(${R - 10}, ${G - 10}, ${B - 8})`);
      ctx.fillStyle = bGrad;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Thin, low-contrast warm mortar line (like reference!)
      ctx.strokeStyle = 'rgba(130, 92, 56, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 1.5, y + 1.5, colW - 3, rowH - 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smooth sandy beach texture with gentle micro-grain & warm organic tonal gradient.
 */
export function createSandTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(55);

  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 260);
  grad.addColorStop(0, '#DFD2BF');
  grad.addColorStop(0.75, '#D2C2AC');
  grad.addColorStop(1, '#B8A896');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const alpha = 0.03 + rand() * 0.05;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,250,240,${alpha})` : `rgba(110,95,78,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Smooth weathered wood deck planks with soft subtle seams & grain.
 */
export function createWoodPlankTexture(
  baseColor = '#A88257',
  seamColor = 'rgba(65, 44, 24, 0.55)',
  repeatX = 3,
  repeatY = 8
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(101);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    const delta = (rand() - 0.5) * 14;
    ctx.fillStyle =
      delta > 0
        ? `rgba(255,240,215,${delta / 255})`
        : `rgba(30,18,8,${Math.abs(delta) / 255})`;
    ctx.fillRect(x, 0, pw, 512);

    // Soft longitudinal wood grain streaks
    for (let g = 0; g < 6; g++) {
      ctx.fillStyle = 'rgba(60, 38, 18, 0.05)';
      ctx.fillRect(x + rand() * pw, 0, 2 + rand() * 3, 512);
    }

    ctx.strokeStyle = seamColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();

    const jy = Math.floor(rand() * 440) + 36;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, jy);
    ctx.lineTo(x + pw, jy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shield emblems: Byzantine (blue + yellow cross) or Enemy (dark green + white ring).
 */
export function createShieldTexture(type: 'byzantine' | 'enemy'): THREE.CanvasTexture {
  const existing = shieldTexCache.get(type);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  if (type === 'byzantine') {
    ctx.fillStyle = '#1E4094';
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 18;
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.fillRect(114, 42, 28, 172);
    ctx.fillRect(48, 102, 160, 28);
  } else {
    ctx.fillStyle = '#1F5138';
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 16;
    ctx.stroke();

    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(128, 128, 66, 0.35, Math.PI * 1.85);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  shieldTexCache.set(type, tex);
  return tex;
}

/**
 * Smooth atmospheric sky dome matching the reference's soft lavender twilight & peach sunset.
 */
export function createSkyTexture(mood: SkyMood): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 512);
  const rand = mulberry32(mood === 'twilight' ? 77 : 99);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (mood === 'twilight') {
    grad.addColorStop(0.0, '#3C4473');
    grad.addColorStop(0.32, '#626899');
    grad.addColorStop(0.48, '#9E9EC2');
    grad.addColorStop(0.55, '#BEBBD6');
    grad.addColorStop(0.65, '#68719C');
    grad.addColorStop(1.0, '#3B4D7A');
  } else {
    grad.addColorStop(0.0, '#CE7D58');
    grad.addColorStop(0.28, '#F2A369');
    grad.addColorStop(0.47, '#FFD59E');
    grad.addColorStop(0.54, '#FFEAD0');
    grad.addColorStop(0.68, '#DDA486');
    grad.addColorStop(1.0, '#8C6B63');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft feathery atmospheric cloud wisps
  for (let i = 0; i < 65; i++) {
    const cx = rand() * 1024;
    const cy = 75 + rand() * 195;
    const rx = 65 + rand() * 170;
    const ry = 8 + rand() * 22;
    const cGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    const col = mood === 'twilight' ? '220, 222, 245' : '255, 245, 228';
    const a = mood === 'twilight' ? 0.08 + rand() * 0.1 : 0.1 + rand() * 0.15;
    cGrad.addColorStop(0, `rgba(${col}, ${a})`);
    cGrad.addColorStop(1, `rgba(${col}, 0)`);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Silky 256x256 Gaussian radial glow sprite for smooth non-blocky fire, steam, and smoke.
 */
export function createSoftParticleTexture(): THREE.CanvasTexture {
  if (cachedParticleTex) return cachedParticleTex;
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 126);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.78)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.36)');
  grad.addColorStop(0.82, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedParticleTex = tex;
  return tex;
}

/**
 * True tangent-space procedural NormalMap for silky shimmering ocean wave ripples.
 */
export function createWaterNormalTexture(): THREE.CanvasTexture {
  if (cachedWaterNormalTex) return cachedWaterNormalTex;
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const h = new Float32Array(size * size);

  // Seamless periodic multi-octave ocean waves
  for (let y = 0; y < size; y++) {
    const v = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const wave =
        Math.sin(u * 2 + v * 5) * 0.35 +
        Math.cos(u * 4 - v * 9) * 0.25 +
        Math.sin(u * 7 + v * 13) * 0.16 +
        Math.cos(u * 11 + v * 19) * 0.09 +
        Math.sin(v * 23 - u * 3) * 0.08;
      h[y * size + x] = wave;
    }
  }

  const strength = 2.6;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (h[y * size + xp] - h[y * size + xm]) * strength;
      const dy = (h[yp * size + x] - h[ym * size + x]) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.needsUpdate = true;
  cachedWaterNormalTex = tex;
  return tex;
}
