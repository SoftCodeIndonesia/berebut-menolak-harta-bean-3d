import * as THREE from 'three';
import { BeanCharacter } from './BeanCharacter';
import { addEdgeLines, addInkOutline } from './outline';
import {
  createSandstoneBrickTexture,
  createSoftParticleTexture,
  createWoodPlankTexture,
  mulberry32,
} from './textures';
import { createLatticeWindowTexture, createSpeechBubbleSprite } from './extraTextures';
import {
  animateSpeechBubbles,
  applyFastBeatCamera,
  CameraBeat,
  createBookshelf,
  createOilLamp,
  createOpenBookMesh,
  createQuillPenMesh,
  createRoundedTree,
  createScrollMesh,
  createTableWithLegs,
  SceneController,
  SpeechBubbleCue,
  springOut,
} from './sharedHelpers';
import { CampfireSystem } from './vfx';

// ============================================================================
// CUSTOM PROCEDURAL TEXTURES MATCHING THE REFERENCE ATMOSPHERE
// ============================================================================

let cachedTwilightSkyTex: THREE.CanvasTexture | null = null;
function createTwilightCloudSkyTexture(): THREE.CanvasTexture {
  if (cachedTwilightSkyTex) return cachedTwilightSkyTex;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Deep atmospheric dusk/twilight gradient (Ref 1 & 2)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#131b2e');
  grad.addColorStop(0.32, '#22314f');
  grad.addColorStop(0.54, '#3d5170');
  grad.addColorStop(0.68, '#586982');
  grad.addColorStop(0.82, '#3a4659');
  grad.addColorStop(1.0, '#232a36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle twilight stars in upper sky
  const rng = mulberry32(4201);
  for (let i = 0; i < 90; i++) {
    const x = rng() * 1024;
    const y = rng() * 190;
    const r = 0.6 + rng() * 1.4;
    ctx.fillStyle = `rgba(226, 238, 255, ${0.25 + rng() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted horizontal dusk cloud streaks (Ref 1 & 2)
  for (let i = 0; i < 24; i++) {
    const cx = rng() * 1024;
    const cy = 115 + rng() * 165;
    const rx = 70 + rng() * 150;
    const ry = 10 + rng() * 22;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    g.addColorStop(0, 'rgba(182, 198, 222, 0.24)');
    g.addColorStop(0.55, 'rgba(130, 148, 178, 0.12)');
    g.addColorStop(1, 'rgba(130, 148, 178, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTwilightSkyTex = tex;
  return tex;
}

let cachedDirtTex: THREE.CanvasTexture | null = null;
function createEarthyDirtTexture(): THREE.CanvasTexture {
  if (cachedDirtTex) return cachedDirtTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#5a4332';
  ctx.fillRect(0, 0, 512, 512);

  const rng = mulberry32(8831);
  // Soft earthy variation patches
  for (let i = 0; i < 90; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 18 + rng() * 55;
    const tone = rng() > 0.5 ? 'rgba(110, 82, 58, 0.22)' : 'rgba(42, 30, 22, 0.22)';
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine pebbles & wheel-track streaks
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(148, 118, 86, 0.28)' : 'rgba(32, 22, 16, 0.30)';
    ctx.beginPath();
    ctx.ellipse(rng() * 512, rng() * 512, 2 + rng() * 5, 1.5 + rng() * 3, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  cachedDirtTex = tex;
  return tex;
}

let cachedOrnateCarpetTex: THREE.CanvasTexture | null = null;
function createOrnateMedallionCarpetTexture(): THREE.CanvasTexture {
  if (cachedOrnateCarpetTex) return cachedOrnateCarpetTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Deep crimson base (Ref 3)
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, 512, 512);

  // Outer navy + gold ornamental border
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 44;
  ctx.strokeRect(22, 22, 468, 468);

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 492);
  ctx.strokeRect(46, 46, 420, 420);
  ctx.strokeRect(62, 62, 388, 388);

  // Decorative gold dots along border
  ctx.fillStyle = '#facc15';
  for (let i = 34; i <= 478; i += 28) {
    ctx.beginPath();
    ctx.arc(i, 28, 4.5, 0, Math.PI * 2);
    ctx.arc(i, 484, 4.5, 0, Math.PI * 2);
    ctx.arc(28, i, 4.5, 0, Math.PI * 2);
    ctx.arc(484, i, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central dark-slate & gold floral medallion (Ref 3)
  ctx.save();
  ctx.translate(256, 256);
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 116 : 92;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedOrnateCarpetTex = tex;
  return tex;
}

// ============================================================================
// REUSABLE 3D PROPS & ENVIRONMENT BUILDERS
// ============================================================================

/**
 * Instanced 3D Tall Grass Field (Ref 1 & 2 aesthetic, fast WebGL rendering!)
 */
function createTallGrassCluster(
  centers: Array<{ x: number; z: number; radiusX: number; radiusZ: number; count: number }>,
  seed = 707
): THREE.InstancedMesh {
  const totalBlades = centers.reduce((acc, c) => acc + c.count, 0);
  const bladeGeo = new THREE.ConeGeometry(0.042, 0.78, 4);
  bladeGeo.translate(0, 0.39, 0);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x5d7244,
    roughness: 0.86,
    metalness: 0.02,
  });

  const mesh = new THREE.InstancedMesh(bladeGeo, bladeMat, totalBlades);
  mesh.receiveShadow = true;
  const rng = mulberry32(seed);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  let idx = 0;
  for (const area of centers) {
    for (let i = 0; i < area.count; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng());
      const gx = area.x + Math.cos(a) * r * area.radiusX;
      const gz = area.z + Math.sin(a) * r * area.radiusZ;
      const hScale = 0.65 + rng() * 0.85;
      dummy.position.set(gx, 0, gz);
      dummy.rotation.set((rng() - 0.5) * 0.42, rng() * Math.PI * 2, (rng() - 0.5) * 0.42);
      dummy.scale.set(0.8 + rng() * 0.5, hScale, 0.8 + rng() * 0.5);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      // Subtle dry-straw to olive-green color variation (Ref 1 & 2)
      color.setHSL(0.21 + (rng() - 0.5) * 0.06, 0.28 + rng() * 0.14, 0.28 + rng() * 0.14);
      mesh.setColorAt(idx, color);
      idx++;
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

/**
 * Smooth lathe-turned Terracotta Jar brimming with 3D Gold Coins + warm golden light!
 */
function createGoldJarProp(scale = 1.0, withLight = false): {
  group: THREE.Group;
  coinsGroup: THREE.Group;
  light?: THREE.PointLight;
} {
  const group = new THREE.Group();

  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.29, 0.30),
    new THREE.Vector2(0.26, 0.45),
    new THREE.Vector2(0.16, 0.56),
    new THREE.Vector2(0.15, 0.63),
    new THREE.Vector2(0.19, 0.68),
    new THREE.Vector2(0.16, 0.69),
    new THREE.Vector2(0.13, 0.60),
  ];
  const jarGeo = new THREE.LatheGeometry(pts, 28);
  const jarMat = new THREE.MeshStandardMaterial({
    color: 0xb85a32,
    roughness: 0.65,
    metalness: 0.08,
  });
  const jarMesh = new THREE.Mesh(jarGeo, jarMat);
  jarMesh.castShadow = true;
  jarMesh.receiveShadow = true;
  addInkOutline(jarMesh, 1.045);
  group.add(jarMesh);

  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.78,
    emissive: 0x92400e,
    emissiveIntensity: 0.3,
  });
  const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.278, 0.016, 12, 28), bandMat);
  band1.rotation.x = Math.PI / 2;
  band1.position.y = 0.34;
  group.add(band1);

  const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.014, 12, 24), bandMat);
  band2.rotation.x = Math.PI / 2;
  band2.position.y = 0.66;
  group.add(band2);

  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.022, 10, 18, Math.PI * 1.1),
      jarMat
    );
    handle.position.set(side * 0.22, 0.47, 0);
    handle.rotation.z = side * -0.45;
    if (side === -1) handle.rotation.y = Math.PI;
    addInkOutline(handle, 1.08);
    group.add(handle);
  }

  const coinsGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.2,
    metalness: 0.88,
    emissive: 0xea580c,
    emissiveIntensity: 0.42,
  });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 12), goldMat);
  mound.scale.set(1.0, 0.64, 1.0);
  mound.position.y = 0.65;
  coinsGroup.add(mound);

  const rng = mulberry32(3472);
  const coinGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.012, 14);
  for (let i = 0; i < 18; i++) {
    const coin = new THREE.Mesh(coinGeo, goldMat);
    const angle = (i / 18) * Math.PI * 2 + rng() * 0.4;
    const rad = 0.02 + rng() * 0.115;
    coin.position.set(
      Math.cos(angle) * rad,
      0.66 + (1 - rad / 0.14) * 0.075 + rng() * 0.02,
      Math.sin(angle) * rad
    );
    coin.rotation.set((rng() - 0.5) * 0.7, rng() * Math.PI, (rng() - 0.5) * 0.7);
    coinsGroup.add(coin);
  }
  group.add(coinsGroup);

  let light: THREE.PointLight | undefined;
  if (withLight) {
    light = new THREE.PointLight(0xfbbf24, 2.8, 7.5, 1.7);
    light.position.set(0, 0.95, 0);
    group.add(light);
  }

  group.scale.setScalar(scale);
  return { group, coinsGroup, light };
}

/**
 * Glowing Charcoal Brazier (Ref 3 left corner prop!)
 */
function createGlowingBrazier(): { group: THREE.Group; light: THREE.PointLight } {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.65 });

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.22, 0.24, 18), metalMat);
  bowl.position.y = 0.36;
  addInkOutline(bowl, 1.05);
  group.add(bowl);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.26, 14), metalMat);
  base.position.y = 0.13;
  addInkOutline(base, 1.05);
  group.add(base);

  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6b00,
    emissive: 0xff4500,
    emissiveIntensity: 1.4,
    roughness: 0.7,
  });
  const embers = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 10), emberMat);
  embers.scale.set(1, 0.28, 1);
  embers.position.y = 0.46;
  group.add(embers);

  const light = new THREE.PointLight(0xff8c2b, 3.2, 8.5, 1.6);
  light.position.set(0, 0.85, 0);
  group.add(light);

  return { group, light };
}

/**
 * Wooden Treasure Chest overflowing with gold (for Hook Tug-of-War)
 */
function createGreedyGoldChest(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#6b3e1e', '#45240e'),
    roughness: 0.75,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.48), woodMat);
  base.position.y = 0.21;
  base.castShadow = true;
  addInkOutline(base, 1.045);
  addEdgeLines(base, 0x1e130c, 0.5);
  g.add(base);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.85,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
  });
  const heap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12), goldMat);
  heap.scale.set(1.05, 0.55, 0.7);
  heap.position.y = 0.44;
  g.add(heap);

  const glow = new THREE.PointLight(0xfbbf24, 2.6, 6.5, 1.7);
  glow.position.set(0, 0.75, 0);
  g.add(glow);

  return g;
}

function createSandstoneHouse(w: number, h: number, d: number, tint = 0xd6bc96): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(Math.max(2, Math.round(w / 1.5)), Math.max(2, Math.round(h / 1.5))),
    color: tint,
    roughness: 0.86,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  addEdgeLines(body, 0x261a10, 0.38);
  g.add(body);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, 0.22, d + 0.16),
    new THREE.MeshStandardMaterial({ color: 0xb89b72, roughness: 0.84 })
  );
  trim.position.y = h + 0.11;
  addEdgeLines(trim, 0x261a10, 0.4);
  g.add(trim);

  const doorMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#6e4323', '#4b2b14'),
    roughness: 0.8,
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.85, 0.12), doorMat);
  door.position.set(0, 0.925, d / 2 + 0.02);
  addEdgeLines(door, 0x1e130c, 0.55);
  g.add(door);

  // Warm glowing lattice windows at dusk!
  const winMat = new THREE.MeshStandardMaterial({
    map: createLatticeWindowTexture(),
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.6,
  });
  for (const sx of [-w * 0.3, w * 0.3]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), winMat);
    win.position.set(sx, h * 0.62, d / 2 + 0.04);
    g.add(win);
  }
  return g;
}

function createShovelProp(): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 1.08, 10),
    new THREE.MeshStandardMaterial({ color: 0x7a4c25, roughness: 0.8 })
  );
  handle.position.y = 0.25;
  addInkOutline(handle, 1.08);
  g.add(handle);

  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.28, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.68 })
  );
  blade.position.y = -0.34;
  addInkOutline(blade, 1.06);
  g.add(blade);
  return g;
}

function createCharityPouch(): THREE.Group {
  const g = new THREE.Group();
  const sack = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 })
  );
  sack.scale.set(1, 1.15, 0.9);
  addInkOutline(sack, 1.06);
  g.add(sack);

  const tie = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.018, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.75 })
  );
  tie.rotation.x = Math.PI / 2;
  tie.position.y = 0.11;
  g.add(tie);
  return g;
}

function addModestHeadscarf(char: BeanCharacter, color = 0xf2b5a7): void {
  const hijabMat = new THREE.MeshStandardMaterial({ color, roughness: 0.74 });
  const wrap = new THREE.Mesh(
    new THREE.SphereGeometry(0.325, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.72),
    hijabMat
  );
  wrap.position.set(0, 0.03, -0.045);
  wrap.rotation.x = -0.22;
  addInkOutline(wrap, 1.04);
  char.headGroup.add(wrap);

  const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.26, 20), hijabMat);
  drape.position.set(0, 1.18, -0.02);
  addInkOutline(drape, 1.04);
  char.bodyGroup.add(drape);
}

function addWiseElderDetails(char: BeanCharacter): void {
  const beard = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 })
  );
  beard.scale.set(1.05, 1.15, 0.75);
  beard.position.set(0, -0.17, 0.22);
  addInkOutline(beard, 1.05);
  char.headGroup.add(beard);

  const sash = new THREE.Mesh(
    new THREE.TorusGeometry(0.265, 0.042, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.6 })
  );
  sash.position.set(0, 0.92, 0);
  sash.rotation.set(0.45, 0.1, 0.55);
  char.bodyGroup.add(sash);
}

// ============================================================================
// UNIFIED CINEMATIC TWILIGHT / DUSK 3D WORLD (MATCHING ALL 3 REFERENCES!)
// ============================================================================

export function buildGoldJarWorld(camera: THREE.PerspectiveCamera): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x28354d);
  scene.fog = new THREE.FogExp2(0x2f3e57, 0.0155);

  // 1. Twilight Cloud Sky Dome + Glowing Full Moon + Distant Mountain Silhouettes (Ref 1 & 2)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(210, 36, 24),
    new THREE.MeshBasicMaterial({
      map: createTwilightCloudSkyTexture(),
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  scene.add(skyDome);

  // Luminous Full Moon visible behind outdoor & pavilion doorway scenes
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false })
  );
  moonMesh.position.set(-22, 18, -68);
  scene.add(moonMesh);

  // Distant Mountain Ridge Ring (Ref 1 & 2 horizon depth)
  const hillMat = new THREE.MeshBasicMaterial({ color: 0x26344d });
  const hillRng = mulberry32(5512);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dist = 78 + hillRng() * 14;
    const h = 9 + hillRng() * 14;
    const w = 16 + hillRng() * 14;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(w, h, 7), hillMat);
    hill.position.set(Math.cos(a) * dist, h * 0.42, Math.sin(a) * dist);
    hill.scale.set(1.3, 1, 0.7);
    scene.add(hill);
  }

  // 2. Warm-vs-Cool Atmospheric Lighting (Cool Moonlight + Warm Practical Fires/Lamps)
  const hemi = new THREE.HemisphereLight(0x7490ba, 0x3b2a1e, 0.75);
  scene.add(hemi);

  const moonDir = new THREE.DirectionalLight(0xa3c4f3, 0.95);
  moonDir.position.set(-18, 28, -24);
  moonDir.castShadow = true;
  moonDir.shadow.mapSize.set(2048, 2048);
  moonDir.shadow.camera.near = 2;
  moonDir.shadow.camera.far = 90;
  moonDir.shadow.camera.left = -28;
  moonDir.shadow.camera.right = 28;
  moonDir.shadow.camera.top = 28;
  moonDir.shadow.camera.bottom = -28;
  moonDir.shadow.bias = -0.0005;
  scene.add(moonDir);

  // 3. Dark Earthy Dirt Ground (Ref 1 & 2 — catches warm orange light pools!)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: createEarthyDirtTexture(), roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 4. Instanced 3D Tall Grass Tufts lining all outdoor paths & farmland (Ref 1 & 2!)
  const grassField = createTallGrassCluster([
    { x: -15.5, z: -1.8, radiusX: 2.8, radiusZ: 3.4, count: 140 },
    { x: -8.5, z: -2.0, radiusX: 2.5, radiusZ: 3.2, count: 120 },
    { x: -3.8, z: -2.2, radiusX: 2.2, radiusZ: 3.0, count: 110 },
    { x: 3.8, z: -2.2, radiusX: 2.2, radiusZ: 3.0, count: 110 },
    { x: 9.2, z: -1.8, radiusX: 2.6, radiusZ: 3.6, count: 150 },
    { x: 16.8, z: -1.8, radiusX: 2.6, radiusZ: 3.6, count: 150 },
    { x: 13.0, z: -5.4, radiusX: 4.5, radiusZ: 1.8, count: 130 },
    { x: -3.6, z: 11.2, radiusX: 2.2, radiusZ: 3.2, count: 110 },
    { x: 3.6, z: 11.2, radiusX: 2.2, radiusZ: 3.2, count: 110 },
    { x: -4.2, z: 22.8, radiusX: 2.4, radiusZ: 3.2, count: 120 },
    { x: 4.2, z: 22.8, radiusX: 2.4, radiusZ: 3.2, count: 120 },
  ]);
  scene.add(grassField);

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#7c4a24', '#563216'),
    roughness: 0.78,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(3, 2),
    color: 0xd9be96,
    roughness: 0.85,
  });

  // =========================================================================
  // ZONE A1 (x = -12, z = 0): HOOK — Tug-of-War Over Gold Chest (Active!)
  // =========================================================================
  const zoneGreedy = new THREE.Group();
  zoneGreedy.position.set(-12, 0, 0);
  scene.add(zoneGreedy);

  const greedyFire = new CampfireSystem(11);
  greedyFire.root.position.set(1.65, 0, 1.25);
  zoneGreedy.add(greedyFire.root);

  const greedyChest = createGreedyGoldChest();
  greedyChest.position.set(0, 0, 0.15);
  zoneGreedy.add(greedyChest);

  const greedyA = new BeanCharacter({ armor: 'enemyBrown', headgear: 'hairCap', expression: 'angryGreedy' });
  greedyA.root.position.set(-0.78, 0, 0.15);
  greedyA.root.rotation.y = Math.PI * 0.28;
  zoneGreedy.add(greedyA.root);

  const greedyB = new BeanCharacter({ armor: 'peasantBrown', headgear: 'hairCap', expression: 'sweatPanic' });
  greedyB.root.position.set(0.78, 0, 0.15);
  greedyB.root.rotation.y = -Math.PI * 0.28;
  zoneGreedy.add(greedyB.root);

  const greedyHouse = createSandstoneHouse(5.2, 4.2, 3.6, 0xc9ab82);
  greedyHouse.position.set(0, 0, -4.8);
  zoneGreedy.add(greedyHouse);

  // =========================================================================
  // ZONE A2 (x = 0, z = 0): HOOK TWIST — Alternating Push-Away & Sweat-Panic!
  // =========================================================================
  const zoneTwist = new THREE.Group();
  zoneTwist.position.set(0, 0, 0);
  scene.add(zoneTwist);

  const twistFire = new CampfireSystem(22);
  twistFire.root.position.set(-1.95, 0, 1.35);
  zoneTwist.add(twistFire.root);

  const twistTable = createTableWithLegs(1.25, 0.56, 0.85, woodMat);
  twistTable.position.set(0, 0, 0.1);
  zoneTwist.add(twistTable);

  const twistJar = createGoldJarProp(1.05, true);
  twistJar.group.position.set(0, 0.56, 0.1);
  zoneTwist.add(twistJar.group);

  const twistBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'smugCalm' });
  twistBuyer.root.position.set(-1.12, 0, 0.15);
  twistBuyer.root.rotation.y = Math.PI * 0.26;
  zoneTwist.add(twistBuyer.root);

  const twistSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'sweatPanic' });
  twistSeller.root.position.set(1.12, 0, 0.15);
  twistSeller.root.rotation.y = -Math.PI * 0.26;
  zoneTwist.add(twistSeller.root);

  const twistHouse = createSandstoneHouse(5.8, 4.5, 3.8, 0xd4b68c);
  twistHouse.position.set(0, 0, -5.4);
  zoneTwist.add(twistHouse);

  // =========================================================================
  // ZONE B (x = 13, z = -2): LAND PURCHASE → LITERAL DIGGING → SHOCK DISCOVERY!
  // =========================================================================
  const zoneLand = new THREE.Group();
  zoneLand.position.set(13, 0, -2);
  scene.add(zoneLand);

  // Tilled earth plot
  const soilPlot = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.14, 5.4),
    new THREE.MeshStandardMaterial({ color: 0x4a311e, roughness: 0.96 })
  );
  soilPlot.position.y = 0.07;
  soilPlot.receiveShadow = true;
  zoneLand.add(soilPlot);

  // Wooden fence posts & back rail
  for (let x = -3.3; x <= 3.31; x += 1.65) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.78, 8), woodMat);
    post.position.set(x, 0.39, -2.65);
    zoneLand.add(post);
  }
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 0.08), woodMat);
  backRail.position.set(0, 0.58, -2.65);
  zoneLand.add(backRail);

  // Warm lantern on wooden post lighting up the farmland at twilight!
  const landLamp = createOilLamp(73);
  landLamp.group.position.set(-2.35, 0.14, -1.65);
  zoneLand.add(landLamp.group);
  const landWarmLight = new THREE.PointLight(0xff9b38, 3.0, 9.5, 1.6);
  landWarmLight.position.set(-2.1, 1.4, -1.2);
  zoneLand.add(landWarmLight);

  const landTree = createRoundedTree(3.6, 0x3b5930);
  landTree.position.set(3.8, 0, -3.1);
  zoneLand.add(landTree);

  // Excavation dirt rim + buried glowing Gold Jar
  const dirtRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.18, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x382213, roughness: 0.96 })
  );
  dirtRim.rotation.x = Math.PI / 2;
  dirtRim.position.set(0.15, 0.14, 0.25);
  zoneLand.add(dirtRim);

  // Deterministic flying dirt clods during digging strikes!
  const dirtClods: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number }> = [];
  const clodMat = new THREE.MeshStandardMaterial({ color: 0x4f331d, roughness: 0.95 });
  const clodRng = mulberry32(616);
  for (let i = 0; i < 8; i++) {
    const clod = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), clodMat);
    clod.visible = false;
    zoneLand.add(clod);
    dirtClods.push({
      mesh: clod,
      vx: (clodRng() - 0.5) * 1.4,
      vy: 1.2 + clodRng() * 1.1,
      vz: (clodRng() - 0.5) * 1.2,
    });
  }

  const dugJar = createGoldJarProp(1.06, true);
  dugJar.group.position.set(0.15, -0.45, 0.25);
  zoneLand.add(dugJar.group);

  // Buyer & Seller in Zone B
  const landBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'happySmile' });
  landBuyer.root.position.set(-0.92, 0.14, 0.35);
  landBuyer.root.rotation.y = Math.PI / 2 - 0.12;
  zoneLand.add(landBuyer.root);

  // Shovel ATTACHED DIRECTLY to landBuyer.rightHandGroup!
  const handShovel = createShovelProp();
  handShovel.position.set(0, -0.05, 0.12);
  handShovel.rotation.set(0.45, 0, 0);
  handShovel.visible = false;
  landBuyer.rightHandGroup.add(handShovel);

  // Dropped shovel on ground when buyer recoils in shock!
  const droppedShovel = createShovelProp();
  droppedShovel.position.set(-0.55, 0.22, 0.72);
  droppedShovel.rotation.set(Math.PI / 2, 0.35, 0.8);
  droppedShovel.visible = false;
  zoneLand.add(droppedShovel);

  const landSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'smugCalm' });
  landSeller.root.position.set(0.95, 0.14, 0.35);
  landSeller.root.rotation.y = -Math.PI / 2 + 0.12;
  zoneLand.add(landSeller.root);

  // Land deed scroll ATTACHED DIRECTLY to landSeller.rightHandGroup!
  const deedScroll = createScrollMesh();
  deedScroll.scale.setScalar(1.15);
  deedScroll.position.set(0, 0, 0.1);
  landSeller.rightHandGroup.add(deedScroll);

  // =========================================================================
  // ZONE C (x = 0, z = 11): CARRYING JAR ATTACHED TO ARMS → HONEST DISPUTE!
  // =========================================================================
  const zoneCourtyard = new THREE.Group();
  zoneCourtyard.position.set(0, 0, 11);
  scene.add(zoneCourtyard);

  const sellerHouse = createSandstoneHouse(6.6, 4.8, 3.6, 0xd4b68c);
  sellerHouse.position.set(0, 0, -4.6);
  zoneCourtyard.add(sellerHouse);

  const courtFire = new CampfireSystem(33);
  courtFire.root.position.set(2.15, 0, 1.35);
  zoneCourtyard.add(courtFire.root);

  const courtTable = createTableWithLegs(1.15, 0.56, 0.85, woodMat);
  courtTable.position.set(0, 0, 0.2);
  zoneCourtyard.add(courtTable);

  // Table jar (shown once Buyer sets it down at t >= 20.3s)
  const courtTableJar = createGoldJarProp(0.95, true);
  courtTableJar.group.position.set(0, 0.56, 0.2);
  courtTableJar.group.visible = false;
  zoneCourtyard.add(courtTableJar.group);

  const courtBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'smugCalm' });
  courtBuyer.root.position.set(-2.5, 0, 0.25);
  courtBuyer.root.rotation.y = Math.PI / 2 - 0.1;
  zoneCourtyard.add(courtBuyer.root);

  // Carry jar ATTACHED DIRECTLY to courtBuyer.chestPropGroup (hugs his arms as he walks!)
  const carryJar = createGoldJarProp(0.86, true);
  carryJar.group.position.set(0, -0.34, 0.08);
  courtBuyer.chestPropGroup.add(carryJar.group);

  const courtSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'neutral' });
  courtSeller.root.position.set(1.15, 0, 0.25);
  courtSeller.root.rotation.y = -Math.PI * 0.26;
  zoneCourtyard.add(courtSeller.root);

  // =========================================================================
  // ZONE D (x = -22, z = 12): REALISTIC SCHOLAR/ELDER MAJELIS HALL & GARDEN!
  // =========================================================================
  const zoneArbiter = new THREE.Group();
  zoneArbiter.position.set(-22, 0, 12);
  scene.add(zoneArbiter);

  // Wooden floor planks + Stone Entrance Threshold + Ornate Medallion Carpet
  const pavFloor = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 7.6), woodMat);
  pavFloor.position.y = 0.07;
  pavFloor.receiveShadow = true;
  zoneArbiter.add(pavFloor);

  // Outdoor stone stepping path leading into the Majelis entrance (z = 4.0 to 7.2) & out the back garden (z = -4.2 to -11)
  const flagstoneMat = new THREE.MeshStandardMaterial({ color: 0x7c7265, roughness: 0.9 });
  for (let pz = 4.2; pz <= 6.8; pz += 0.85) {
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 8), flagstoneMat);
    stone.position.set((Math.round(pz) % 2 === 0 ? -0.18 : 0.18), 0.04, pz);
    stone.receiveShadow = true;
    zoneArbiter.add(stone);
  }
  for (let pz = -4.4; pz >= -10.5; pz -= 1.05) {
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.08, 8), flagstoneMat);
    stone.position.set((Math.round(pz) % 2 === 0 ? 0.16 : -0.16), 0.04, pz);
    stone.receiveShadow = true;
    zoneArbiter.add(stone);
  }

  const pavCarpet = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 4.4),
    new THREE.MeshStandardMaterial({ map: createOrnateMedallionCarpetTexture(), roughness: 0.85 })
  );
  pavCarpet.rotation.x = -Math.PI / 2;
  pavCarpet.position.set(0, 0.155, 0.45);
  pavCarpet.receiveShadow = true;
  zoneArbiter.add(pavCarpet);

  // Realistic Sandstone Brick Side & Rear Walls + Timber Pillars + Pitched Rafter Ceiling
  const hallWallMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(4, 2),
    color: 0xc9b08e,
    roughness: 0.86,
  });
  const ceilingCanvasMat = new THREE.MeshStandardMaterial({
    color: 0xd4c7b4,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const rafterMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.78 });
  const glowingWinMat = new THREE.MeshStandardMaterial({
    map: createLatticeWindowTexture(),
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.6,
  });

  for (const side of [-1, 1]) {
    // Solid sandstone brick side walls
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.85, 7.6), hallWallMat);
    sideWall.position.set(side * 4.35, 1.5, 0);
    sideWall.receiveShadow = true;
    zoneArbiter.add(sideWall);

    // Warm glowing lattice window on each side wall
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.25), glowingWinMat);
    sideWin.position.set(side * 4.21, 1.85, 0.4);
    sideWin.rotation.y = side * -Math.PI / 2;
    zoneArbiter.add(sideWin);

    // Timber structural columns along walls
    for (const cz of [-3.4, 0.0, 3.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.95, 0.24), rafterMat);
      col.position.set(side * 4.15, 1.55, cz);
      addEdgeLines(col, 0x1e130c, 0.4);
      zoneArbiter.add(col);
    }

    // Pitched ceiling + visible wooden roof rafters
    const roofSlope = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.7), ceilingCanvasMat);
    roofSlope.position.set(side * 2.18, 3.72, 0);
    roofSlope.rotation.y = side * -Math.PI / 2;
    roofSlope.rotation.x = side * 0.44;
    zoneArbiter.add(roofSlope);

    for (let rz = -3.0; rz <= 3.01; rz += 1.5) {
      const rafter = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.75, 8), rafterMat);
      rafter.position.set(side * 2.15, 3.65, rz);
      rafter.rotation.z = side * 1.13;
      zoneArbiter.add(rafter);
    }
  }
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 7.8), rafterMat);
  ridgeBeam.position.set(0, 4.62, 0);
  zoneArbiter.add(ridgeBeam);

  // Rear sandstone wall with WIDE ARCHED DOORWAY framing the moonlit garden!
  const backLeftWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.6, 0.26), hallWallMat);
  backLeftWall.position.set(-2.95, 1.85, -3.65);
  zoneArbiter.add(backLeftWall);
  const backRightWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.6, 0.26), hallWallMat);
  backRightWall.position.set(2.95, 1.85, -3.65);
  zoneArbiter.add(backRightWall);
  const backHeader = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.45, 0.26), hallWallMat);
  backHeader.position.set(0, 3.75, -3.65);
  zoneArbiter.add(backHeader);

  // Timber doorway arch frame & carved lintel beam
  const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 0.34), rafterMat);
  doorLintel.position.set(0, 3.08, -3.62);
  addEdgeLines(doorLintel, 0x1e130c, 0.45);
  zoneArbiter.add(doorLintel);
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.1, 0.34), rafterMat);
    jamb.position.set(side * 1.56, 1.55, -3.62);
    zoneArbiter.add(jamb);
  }

  // Real Lived-In Furnishings: Bookshelves, Cushions, Writing Desk, Brazier, Hanging Lantern, Tea Set!
  const leftShelf = createBookshelf(1.6, woodMat, 31, false).group;
  leftShelf.position.set(-3.15, 0.14, -3.15);
  zoneArbiter.add(leftShelf);

  const rightShelf = createBookshelf(1.6, woodMat, 47, false).group;
  rightShelf.position.set(3.15, 0.14, -3.15);
  zoneArbiter.add(rightShelf);

  // Floor Majelis Cushions (bantal duduk) behind Arbiter & along sides
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 });
  const cushionTrimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
  for (const [cx, cz, ry] of [
    [0, -1.55, 0],
    [-2.15, -0.45, 0.45],
    [2.15, -0.45, -0.45],
  ] as Array<[number, number, number]>) {
    const cGrp = new THREE.Group();
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.52), cushionMat);
    pillow.position.y = 0.11;
    addInkOutline(pillow, 1.04);
    cGrp.add(pillow);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.54), cushionTrimMat);
    band.position.y = 0.11;
    cGrp.add(band);
    cGrp.position.set(cx, 0.14, cz);
    cGrp.rotation.y = ry;
    zoneArbiter.add(cGrp);
  }

  // Scholar's side writing table with open book & quill on right
  const sideDesk = createTableWithLegs(1.15, 0.62, 0.65, woodMat);
  sideDesk.position.set(3.15, 0.14, -1.25);
  sideDesk.rotation.y = -Math.PI / 2;
  zoneArbiter.add(sideDesk);
  const deskBook = createOpenBookMesh(0x7c2d12);
  deskBook.position.set(3.15, 0.77, -1.25);
  deskBook.rotation.y = -Math.PI / 2;
  zoneArbiter.add(deskBook);
  const deskQuill = createQuillPenMesh();
  deskQuill.position.set(3.1, 0.82, -1.0);
  zoneArbiter.add(deskQuill);

  // Glowing Charcoal Brazier on left + Warm Overhead Hanging Brass Lantern
  const brazier = createGlowingBrazier();
  brazier.group.position.set(-2.65, 0.14, 0.95);
  zoneArbiter.add(brazier.group);

  const hangChain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 1.15, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 })
  );
  hangChain.position.set(0, 3.98, 0.15);
  zoneArbiter.add(hangChain);
  const hangLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.34, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.3,
    })
  );
  hangLantern.position.set(0, 3.28, 0.15);
  addInkOutline(hangLantern, 1.06);
  zoneArbiter.add(hangLantern);

  const pavFillLight = new THREE.PointLight(0xffcf87, 3.0, 14.0, 1.35);
  pavFillLight.position.set(0, 3.1, 0.5);
  zoneArbiter.add(pavFillLight);

  // Real Moonlit Garden & Village Depth Visible Through Rear Archway!
  const gardenLampL = createOilLamp(81);
  gardenLampL.group.position.set(-1.35, 0.0, -5.8);
  zoneArbiter.add(gardenLampL.group);
  const gardenLampR = createOilLamp(82);
  gardenLampR.group.position.set(1.35, 0.0, -5.8);
  zoneArbiter.add(gardenLampR.group);
  const gardenTreeL = createRoundedTree(3.5, 0x36522b);
  gardenTreeL.position.set(-3.4, 0, -7.8);
  zoneArbiter.add(gardenTreeL);
  const gardenTreeR = createRoundedTree(3.8, 0x36522b);
  gardenTreeR.position.set(3.2, 0, -8.4);
  zoneArbiter.add(gardenTreeR);
  const gardenFence = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.1, 0.1), woodMat);
  gardenFence.position.set(0, 0.65, -9.8);
  zoneArbiter.add(gardenFence);
  const distantHouse = createSandstoneHouse(4.6, 3.4, 3.2, 0x7e6d5a);
  distantHouse.position.set(-3.8, 0, -18.5);
  zoneArbiter.add(distantHouse);

  // Center low Majelis table + Brass Tea Set + Gold Jar
  const pavTable = createTableWithLegs(1.35, 0.52, 0.88, woodMat);
  pavTable.position.set(0, 0.14, 0.35);
  zoneArbiter.add(pavTable);

  // Brass teapot & 2 small tea cups on the table corner for lived-in hospitality!
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.78 });
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), brassMat);
  teapot.scale.set(1, 1.15, 1);
  teapot.position.set(-0.46, 0.76, 0.15);
  addInkOutline(teapot, 1.06);
  zoneArbiter.add(teapot);
  for (const [tx, tz] of [[-0.42, 0.42], [0.46, 0.42]]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.075, 12), brassMat);
    cup.position.set(tx, 0.70, tz);
    zoneArbiter.add(cup);
  }

  const pavJar = createGoldJarProp(0.95, true);
  pavJar.group.position.set(0, 0.66, 0.35);
  zoneArbiter.add(pavJar.group);

  // Arbiter, Buyer, Seller, Son, Daughter, Villager
  const arbiter = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'smugCalm' });
  addWiseElderDetails(arbiter);
  arbiter.root.position.set(0, 0.14, -0.95);
  zoneArbiter.add(arbiter.root);

  const pavBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'worried' });
  pavBuyer.root.position.set(-1.32, 0.14, 0.45);
  pavBuyer.root.rotation.y = Math.PI * 0.38;
  zoneArbiter.add(pavBuyer.root);

  // Carry jar ATTACHED DIRECTLY to pavBuyer.chestPropGroup while hurrying to Arbiter (30.4-32.8s)!
  const pavCarryJar = createGoldJarProp(0.84, true);
  pavCarryJar.group.position.set(0, -0.34, 0.08);
  pavCarryJar.group.visible = false;
  pavBuyer.chestPropGroup.add(pavCarryJar.group);

  const pavSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'worried' });
  pavSeller.root.position.set(1.32, 0.14, 0.45);
  pavSeller.root.rotation.y = -Math.PI * 0.38;
  zoneArbiter.add(pavSeller.root);

  // Charity pouch ATTACHED DIRECTLY to pavSeller.rightHandGroup (shown in Step 3!)
  const handCharityPouch = createCharityPouch();
  handCharityPouch.position.set(0, -0.04, 0.12);
  handCharityPouch.visible = false;
  pavSeller.rightHandGroup.add(handCharityPouch);

  const son = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'hairCap', expression: 'happySmile' });
  son.root.scale.setScalar(0.82);
  son.root.position.set(-2.05, 0.14, 0.95);
  son.root.rotation.y = 0.25;
  zoneArbiter.add(son.root);

  const daughter = new BeanCharacter({ armor: 'enemyGreen', headgear: 'none', expression: 'happySmile' });
  addModestHeadscarf(daughter, 0xf2b5a7);
  daughter.root.scale.setScalar(0.8);
  daughter.root.position.set(2.05, 0.14, 0.95);
  daughter.root.rotation.y = -0.25;
  zoneArbiter.add(daughter.root);

  // Golden Wedding Arch (Step 1)
  const weddingArch = new THREE.Group();
  const archMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.08, 12, 32, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.3,
      metalness: 0.72,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
    })
  );
  archMesh.position.set(0, 1.25, 1.35);
  weddingArch.add(archMesh);
  weddingArch.scale.setScalar(0.001);
  zoneArbiter.add(weddingArch);

  // Villager in need (Step 3)
  const villager = new BeanCharacter({ armor: 'peasantBrown', headgear: 'hairCap', expression: 'happySmile' });
  villager.root.position.set(2.42, 0.14, 1.55);
  villager.root.rotation.y = -Math.PI * 0.62;
  zoneArbiter.add(villager.root);

  // =========================================================================
  // ZONE E (x = 0, z = 23): MOONLIT CAMPFIRE PLAZA OUTRO
  // =========================================================================
  const zoneOutro = new THREE.Group();
  zoneOutro.position.set(0, 0, 23);
  scene.add(zoneOutro);

  const outroFire = new CampfireSystem(44);
  outroFire.root.position.set(-2.05, 0, 1.65);
  zoneOutro.add(outroFire.root);

  const heroPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.66, 0.72, 24), sandstoneMat);
  heroPlinth.position.set(0, 0.36, 0);
  heroPlinth.castShadow = true;
  heroPlinth.receiveShadow = true;
  addInkOutline(heroPlinth, 1.035);
  zoneOutro.add(heroPlinth);

  const heroJar = createGoldJarProp(1.22, true);
  heroJar.group.position.set(0, 0.72, 0);
  zoneOutro.add(heroJar.group);

  const outroBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'happySmile' });
  outroBuyer.root.position.set(-1.15, 0, 0.25);
  outroBuyer.root.rotation.y = 0.28;
  zoneOutro.add(outroBuyer.root);

  const outroSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'happySmile' });
  outroSeller.root.position.set(1.15, 0, 0.25);
  outroSeller.root.rotation.y = -0.28;
  zoneOutro.add(outroSeller.root);

  const outroArbiter = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'happySmile' });
  addWiseElderDetails(outroArbiter);
  outroArbiter.root.position.set(0, 0, -1.45);
  zoneOutro.add(outroArbiter.root);

  const outroSon = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'hairCap', expression: 'happySmile' });
  outroSon.root.scale.setScalar(0.8);
  outroSon.root.position.set(-1.95, 0, -0.55);
  outroSon.root.rotation.y = 0.45;
  zoneOutro.add(outroSon.root);

  const outroDaughter = new BeanCharacter({ armor: 'enemyGreen', headgear: 'none', expression: 'happySmile' });
  addModestHeadscarf(outroDaughter, 0xf2b5a7);
  outroDaughter.root.scale.setScalar(0.78);
  outroDaughter.root.position.set(1.95, 0, -0.55);
  outroDaughter.root.rotation.y = -0.45;
  zoneOutro.add(outroDaughter.root);

  // Floating golden sparkle motes around all Gold Jars
  const particleTex = createSoftParticleTexture();
  const sparkles: Array<{ sp: THREE.Sprite; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  const sparkleRng = mulberry32(7711);
  const sparkleCenters: Array<[number, number, number]> = [
    [0, 1.15, 0.1],
    [13.15, 0.65, -1.75],
    [0, 1.25, 11.2],
    [-22, 1.25, 12.35],
    [0, 1.45, 23],
  ];
  for (const [cx, cy, cz] of sparkleCenters) {
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: particleTex,
          color: 0xfde047,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const a = sparkleRng() * Math.PI * 2;
      const r = 0.22 + sparkleRng() * 0.52;
      sp.position.set(cx + Math.cos(a) * r, cy + sparkleRng() * 0.8, cz + Math.sin(a) * r);
      scene.add(sp);
      sparkles.push({
        sp,
        baseX: sp.position.x,
        baseY: cy,
        baseZ: sp.position.z,
        phase: sparkleRng() * Math.PI * 2,
      });
    }
  }

  // =========================================================================
  // COMIC SPEECH BUBBLES (Staggered for 9:16 — ZERO edge clipping, ZERO HUD overlap!)
  // =========================================================================
  const bTwistLeft = createSpeechBubbleSprite('AMBIL SAJA', 'EMAS INI!', '#1D4ED8', 'left');
  bTwistLeft.position.set(-0.38, 2.52, 0.15);
  scene.add(bTwistLeft);

  const bTwistRight = createSpeechBubbleSprite('TIDAK! INI', 'BUKAN HAKKU!', '#B91C1C', 'right');
  bTwistRight.position.set(0.38, 1.98, 0.15);
  scene.add(bTwistRight);

  const bBuyerRefuse = createSpeechBubbleSprite('AKU HANYA BELI', 'TANAH, BUKAN EMAS!', '#1D4ED8', 'left');
  bBuyerRefuse.position.set(-0.45, 2.16, 11.25);
  scene.add(bBuyerRefuse);

  const bSellerRefuse = createSpeechBubbleSprite('TANAH & ISINYA', 'SUDAH MILIKMU!', '#15803D', 'right');
  bSellerRefuse.position.set(0.45, 2.16, 11.25);
  scene.add(bSellerRefuse);

  const bArbiterAsk = createSpeechBubbleSprite('APAKAH KALIAN', 'MEMILIKI ANAK?', '#B45309', 'center');
  bArbiterAsk.position.set(-22.0, 2.22, 11.15);
  scene.add(bArbiterAsk);

  const bHasSon = createSpeechBubbleSprite('AKU PUNYA', 'ANAK LAKI-LAKI!', '#1D4ED8', 'left');
  bHasSon.position.set(-23.1, 2.22, 12.45);
  scene.add(bHasSon);

  const bHasDaughter = createSpeechBubbleSprite('AKU PUNYA', 'ANAK PEREMPUAN!', '#15803D', 'right');
  bHasDaughter.position.set(-20.9, 2.22, 12.45);
  scene.add(bHasDaughter);

  const bSol1 = createSpeechBubbleSprite('1. NIKAHKAN', 'ANAK KALIAN!', '#B45309', 'center');
  bSol1.position.set(-22.0, 2.22, 12.95);
  scene.add(bSol1);

  const bSol2 = createSpeechBubbleSprite('2. GUNAKAN EMAS', 'UNTUK MEREKA', '#15803D', 'center');
  bSol2.position.set(-22.0, 2.22, 12.45);
  scene.add(bSol2);

  const bSol3 = createSpeechBubbleSprite('3. SEDEKAHKAN', 'SEBAGIANNYA!', '#B91C1C', 'right');
  bSol3.position.set(-20.2, 2.15, 13.55);
  scene.add(bSol3);

  const speechCues: SpeechBubbleCue[] = [
    { sp: bTwistLeft, start: 5.3, end: 8.6, width: 1.44 },
    { sp: bTwistRight, start: 6.1, end: 8.6, width: 1.44 },
    { sp: bBuyerRefuse, start: 20.6, end: 24.1, width: 1.56 },
    { sp: bSellerRefuse, start: 24.5, end: 30.2, width: 1.56 },
    { sp: bArbiterAsk, start: 34.9, end: 38.5, width: 1.62 },
    { sp: bHasSon, start: 38.9, end: 41.3, width: 1.46 },
    { sp: bHasDaughter, start: 41.1, end: 43.3, width: 1.46 },
    { sp: bSol1, start: 43.7, end: 46.5, width: 1.64 },
    { sp: bSol2, start: 46.7, end: 49.0, width: 1.64 },
    { sp: bSol3, start: 49.2, end: 51.3, width: 1.58 },
  ];

  // =========================================================================
  // FAST-BEAT CAMERA CHOREOGRAPHY (Refined 9:16 portrait margins!)
  // =========================================================================
  const cameraBeats: CameraBeat[] = [
    // Beat 1 (0.0-3.3s): Hook — Greedy Tug-of-War over chest beside campfire
    {
      start: 0.0,
      end: 3.3,
      transDur: 0.5,
      posStart: [-12.0, 2.15, 6.2],
      posEnd: [-11.8, 2.05, 5.85],
      lookStart: [-12.0, 1.05, 0.15],
      lookEnd: [-12.0, 1.05, 0.15],
    },
    // Beat 2 (3.3-8.8s): Twist — Honest men pushing Gold Jar away with sweat-panic!
    {
      start: 3.3,
      end: 8.8,
      transDur: 0.72,
      arcLiftY: 0.9,
      posStart: [0.0, 2.35, 6.95],
      posEnd: [0.0, 2.25, 6.65],
      lookStart: [0.0, 1.25, 0.1],
      lookEnd: [0.0, 1.28, 0.1],
    },
    // Beat 3 (8.8-12.4s): Farmland purchase — Seller handing deed scroll to Buyer
    {
      start: 8.8,
      end: 12.4,
      transDur: 0.82,
      arcLiftY: 2.1,
      posStart: [13.0, 2.45, 4.1],
      posEnd: [13.0, 2.32, 3.8],
      lookStart: [13.0, 1.08, -1.65],
      lookEnd: [13.0, 1.05, -1.65],
    },
    // Beat 4 (12.4-16.4s): Digging action → Shock discovery of the Gold Jar!
    {
      start: 12.4,
      end: 16.4,
      transDur: 0.62,
      posStart: [12.55, 2.05, 3.35],
      posEnd: [12.7, 1.95, 3.15],
      lookStart: [12.75, 0.92, -1.75],
      lookEnd: [12.75, 0.92, -1.75],
    },
    // Beat 5 (16.4-20.5s): Tracking Buyer striding along dusk grass path hugging the Gold Jar!
    {
      start: 16.4,
      end: 20.5,
      transDur: 0.78,
      arcLiftY: 1.8,
      posStart: [-1.4, 2.05, 16.6],
      posEnd: [0.0, 2.15, 16.8],
      lookStart: [-1.2, 1.08, 11.2],
      lookEnd: [0.0, 1.12, 11.2],
    },
    // Beat 6 (20.5-24.3s): Buyer arguing "Aku hanya beli tanah, bukan emasnya!"
    {
      start: 20.5,
      end: 24.3,
      transDur: 0.58,
      posStart: [-0.65, 1.98, 16.2],
      posEnd: [-0.55, 1.96, 16.0],
      lookStart: [-0.45, 1.2, 11.25],
      lookEnd: [-0.45, 1.2, 11.25],
    },
    // Beat 7 (24.3-30.4s): Seller recoiling with sweat-panic "Tanah & isinya sudah milikmu!"
    {
      start: 24.3,
      end: 30.4,
      transDur: 0.58,
      posStart: [0.65, 1.98, 16.2],
      posEnd: [0.35, 1.98, 16.4],
      lookStart: [0.45, 1.2, 11.25],
      lookEnd: [0.25, 1.2, 11.25],
    },
    // Beat 8a (30.4-32.8s): Both hurrying fast together along stone path into the Majelis Hall!
    {
      start: 30.4,
      end: 32.8,
      transDur: 0.72,
      arcLiftY: 1.3,
      posStart: [-22.0, 2.15, 20.6],
      posEnd: [-22.0, 2.05, 18.0],
      lookStart: [-22.0, 1.15, 15.2],
      lookEnd: [-22.0, 1.2, 12.2],
    },
    // Beat 8b (32.8-34.7s): Arrived inside realistic Majelis Hall — animated conversation!
    {
      start: 32.8,
      end: 34.7,
      transDur: 0.55,
      posStart: [-22.0, 2.02, 17.6],
      posEnd: [-22.0, 1.98, 17.2],
      lookStart: [-22.0, 1.24, 11.7],
      lookEnd: [-22.0, 1.24, 11.7],
    },
    // Beat 9 (34.7-38.7s): Arbiter leans forward asking "Apakah kalian memiliki anak?"
    {
      start: 34.7,
      end: 38.7,
      transDur: 0.58,
      posStart: [-22.0, 1.94, 16.5],
      posEnd: [-22.0, 1.9, 16.2],
      lookStart: [-22.0, 1.26, 11.2],
      lookEnd: [-22.0, 1.26, 11.2],
    },
    // Beat 10a (38.7-41.0s): Pan left to Buyer proudly answering "Aku punya anak laki-laki!"
    {
      start: 38.7,
      end: 41.0,
      transDur: 0.52,
      posStart: [-22.8, 2.05, 17.6],
      posEnd: [-22.9, 2.02, 17.4],
      lookStart: [-23.1, 1.2, 12.4],
      lookEnd: [-23.1, 1.2, 12.4],
    },
    // Beat 10b (41.0-43.4s): Pan right to Seller proudly answering "Aku punya anak perempuan!"
    {
      start: 41.0,
      end: 43.4,
      transDur: 0.52,
      posStart: [-21.2, 2.05, 17.6],
      posEnd: [-21.1, 2.02, 17.4],
      lookStart: [-20.9, 1.2, 12.4],
      lookEnd: [-20.9, 1.2, 12.4],
    },
    // Beat 11 (43.4-46.6s): Solution Step 1 — Nikahkan anak mereka
    {
      start: 43.4,
      end: 46.6,
      transDur: 0.58,
      posStart: [-22.0, 1.95, 17.5],
      posEnd: [-22.0, 1.92, 17.3],
      lookStart: [-22.0, 1.2, 13.1],
      lookEnd: [-22.0, 1.2, 13.1],
    },
    // Beat 12 (46.6-49.1s): Solution Step 2 — Gunakan emas untuk kebutuhan mereka
    {
      start: 46.6,
      end: 49.1,
      transDur: 0.56,
      posStart: [-22.0, 1.9, 16.8],
      posEnd: [-22.0, 1.86, 16.5],
      lookStart: [-22.0, 1.15, 12.35],
      lookEnd: [-22.0, 1.15, 12.35],
    },
    // Beat 13 (49.1-51.4s): Solution Step 3 — Sedekahkan sebagiannya (pouch attached to hand!)
    {
      start: 49.1,
      end: 51.4,
      transDur: 0.56,
      posStart: [-20.0, 1.95, 17.4],
      posEnd: [-19.9, 1.92, 17.2],
      lookStart: [-20.15, 1.15, 13.45],
      lookEnd: [-20.15, 1.15, 13.45],
    },
    // Beat 14 (51.4-58.0s): Moonlit Campfire Plaza — Two honest men & glowing jar
    {
      start: 51.4,
      end: 58.0,
      transDur: 0.85,
      arcLiftY: 2.0,
      posStart: [0.0, 2.25, 29.0],
      posEnd: [0.0, 2.1, 28.5],
      lookStart: [0.0, 1.15, 23.0],
      lookEnd: [0.0, 1.15, 23.0],
    },
    // Beat 15 (58.0-62.3s): Hero close-up on the glowing Gold Jar
    {
      start: 58.0,
      end: 62.3,
      transDur: 0.65,
      posStart: [0.0, 1.82, 26.2],
      posEnd: [0.0, 1.76, 25.9],
      lookStart: [0.0, 1.18, 23.0],
      lookEnd: [0.0, 1.18, 23.0],
    },
    // Beat 16 (62.3-65.5s): Warm pull-back showing reunited family & wise arbiter
    {
      start: 62.3,
      end: 66.0,
      transDur: 0.72,
      posStart: [0.0, 2.55, 29.6],
      posEnd: [0.0, 2.75, 30.2],
      lookStart: [0.0, 1.15, 22.8],
      lookEnd: [0.0, 1.15, 22.8],
    },
  ];

  // =========================================================================
  // DETERMINISTIC PER-FRAME ACTING & NARRATIVE CHOREOGRAPHY
  // =========================================================================
  const update = (t: number) => {
    applyFastBeatCamera(camera, t, cameraBeats);
    animateSpeechBubbles(speechCues, t);

    // Campfires & lamps
    greedyFire.update(t, 0);
    twistFire.update(t, 0);
    courtFire.update(t, 0);
    outroFire.update(t, 0);
    landLamp.update(t);
    brazier.light.intensity = 3.0 + Math.sin(t * 7.5) * 0.45;

    // -----------------------------------------------------------------------
    // 1. ZONE A1 (0.0-3.3s): Dynamic Tug-of-War over Gold Chest!
    // -----------------------------------------------------------------------
    const tugShift = Math.sin(t * 9.5) * 0.14;
    greedyA.setTugOfWar(t, 0.0);
    greedyB.setTugOfWar(t, Math.PI);
    greedyA.root.position.x = -0.82 + tugShift;
    greedyB.root.position.x = 0.82 + tugShift;
    greedyChest.position.x = tugShift * 1.15;
    greedyChest.rotation.z = tugShift * 0.55;

    // -----------------------------------------------------------------------
    // 2. ZONE A2 (3.3-8.8s): Alternating Push-Away & Sweat-Panic!
    // -----------------------------------------------------------------------
    if (t < 6.0) {
      // Buyer pushes jar toward Seller -> Seller recoils in sweatPanic!
      twistBuyer.setExpression('talking');
      twistBuyer.setHandOver(t, 0.0);
      twistBuyer.root.position.x = -0.96;

      twistSeller.setExpression('sweatPanic');
      twistSeller.setShockRecoil(t, 0.4);
      twistSeller.root.position.x = 1.24;
      twistJar.group.position.x = 0.24;
    } else {
      // Seller actively refuses & pushes jar back -> Buyer recoils in sweatPanic!
      twistSeller.setExpression('sweatPanic');
      twistSeller.setRefusePush(t, 0.2);
      twistSeller.root.position.x = 1.05;

      twistBuyer.setExpression('sweatPanic');
      twistBuyer.setRefusePush(t, 1.8);
      twistBuyer.root.position.x = -1.2;
      twistJar.group.position.x = -0.22;
    }
    twistJar.coinsGroup.rotation.y = t * 0.6;

    // -----------------------------------------------------------------------
    // 3. ZONE B (8.8-16.4s): Deed Handover → Literal Digging → Shock Discovery!
    // -----------------------------------------------------------------------
    if (t < 12.4) {
      // Handing over the land deed scroll (attached to Seller's right hand!)
      landSeller.root.visible = true;
      deedScroll.visible = true;
      handShovel.visible = false;
      droppedShovel.visible = false;
      dugJar.group.position.y = -0.55; // buried underground

      landBuyer.root.position.set(-0.92, 0.14, 0.35);
      landBuyer.setExpression('happySmile');
      landBuyer.setHandOver(t, 0.0);

      landSeller.setExpression('smugCalm');
      landSeller.setHandOver(t, 0.9);
      for (const c of dirtClods) c.mesh.visible = false;
    } else if (t < 14.5) {
      // LITERAL DIGGING ACTION! Shovel attached to Buyer's right hand!
      landSeller.root.visible = false;
      deedScroll.visible = false;
      handShovel.visible = true;
      droppedShovel.visible = false;

      landBuyer.root.position.set(-0.68, 0.14, 0.28);
      landBuyer.setExpression('focused');
      landBuyer.setDigAction(t - 12.4, 0.0);

      // Soil pit deepens slightly & jar rim starts peeking out!
      const digProgress = THREE.MathUtils.clamp((t - 12.4) / 2.1, 0, 1);
      dugJar.group.position.y = THREE.MathUtils.lerp(-0.55, -0.18, digProgress);

      // Flying dirt clods burst on each shovel strike!
      const strikeCycle = (((t - 12.4) * 1.45) % 1 + 1) % 1;
      const burstU = THREE.MathUtils.clamp((strikeCycle - 0.62) / 0.36, 0, 1);
      for (const c of dirtClods) {
        c.mesh.visible = strikeCycle > 0.62;
        c.mesh.position.set(
          0.12 + c.vx * burstU,
          0.22 + c.vy * burstU - 2.4 * burstU * burstU,
          0.25 + c.vz * burstU
        );
      }
    } else {
      // SHOCK DISCOVERY! Jar bursts upward with golden light, Buyer recoils with O O eyes!
      landSeller.root.visible = false;
      handShovel.visible = false;
      droppedShovel.visible = true;
      for (const c of dirtClods) c.mesh.visible = false;

      const popU = springOut(t, 14.5, 0.6);
      dugJar.group.position.y = -0.18 + popU * 0.36;
      dugJar.coinsGroup.rotation.y = t * 1.2;

      const recoilU = THREE.MathUtils.clamp((t - 14.5) / 0.35, 0, 1);
      landBuyer.root.position.set(THREE.MathUtils.lerp(-0.68, -0.82, recoilU), 0.14, 0.38);
      landBuyer.root.rotation.y = THREE.MathUtils.lerp(Math.PI / 2 - 0.12, Math.PI * 0.24, recoilU);
      landBuyer.setExpression('shocked');
      landBuyer.setShockRecoil(t, 0.0);
    }

    // -----------------------------------------------------------------------
    // 4. ZONE C (16.4-30.4s): Carrying Jar Attached to Hands → Refusal Debate!
    // -----------------------------------------------------------------------
    if (t < 20.3) {
      // Buyer strides purposefully holding Gold Jar ATTACHED to chestPropGroup (Ref 1!)
      const walkU = THREE.MathUtils.clamp((t - 16.5) / 3.4, 0, 1);
      courtBuyer.root.position.x = THREE.MathUtils.lerp(-2.85, -1.05, walkU);
      carryJar.group.visible = true;
      courtTableJar.group.visible = false;

      courtBuyer.setExpression('smugCalm');
      if (walkU < 0.96) {
        courtBuyer.setCarryStride(t, 0.0, 7.2);
      } else {
        courtBuyer.setHandOver(t, 0.0);
      }
      courtSeller.setExpression('neutral');
      courtSeller.setIdle(t, 0.6);
    } else if (t < 24.3) {
      // Buyer places jar on table and explains earnestly
      carryJar.group.visible = false;
      courtTableJar.group.visible = true;
      courtBuyer.root.position.x = -1.08;
      courtBuyer.root.rotation.y = Math.PI * 0.28;
      courtBuyer.setExpression('talking');
      courtBuyer.setExplain(t, 0.0);

      courtSeller.root.position.x = 1.15;
      courtSeller.setExpression('shocked');
      courtSeller.setInspectLean(t, 0.2);
      courtTableJar.group.position.set(0.22, 0.56, 0.2);
    } else {
      // Seller recoils with sweatPanic & shakes head pushing jar back! (Ref 3!)
      carryJar.group.visible = false;
      courtTableJar.group.visible = true;
      courtBuyer.root.position.x = -1.15;
      courtBuyer.setExpression('worried');
      courtBuyer.setShrug(t, 0.2);

      courtSeller.root.position.x = 1.24;
      courtSeller.setExpression('sweatPanic');
      courtSeller.setRefusePush(t, 0.4);
      courtTableJar.group.position.set(-0.2 + Math.sin(t * 3.8) * 0.08, 0.56, 0.2);
    }

    // -----------------------------------------------------------------------
    // 5. ZONE D (30.4-51.4s): Fast Arrival Together → Conversation → Q&A → 3 Steps
    // -----------------------------------------------------------------------
    gardenLampL.update(t);
    gardenLampR.update(t);
    const showSon = t >= 38.7;
    const showDaughter = t >= 41.0;
    son.root.visible = showSon;
    daughter.root.visible = showDaughter;
    handCharityPouch.visible = false;
    pavCarryJar.group.visible = false;
    pavJar.group.visible = true;

    if (t < 32.8) {
      // FAST WALKING ARRIVAL TOGETHER into the Majelis Hall!
      const walkU = THREE.MathUtils.clamp((t - 30.4) / 2.35, 0, 1);
      pavCarryJar.group.visible = true;
      pavJar.group.visible = false;

      // Both hurry side-by-side from stone path (z = 4.5) into hall (z = 0.45)
      pavBuyer.root.position.set(
        THREE.MathUtils.lerp(-0.78, -1.25, walkU),
        0.14,
        THREE.MathUtils.lerp(4.55, 0.48, walkU)
      );
      pavSeller.root.position.set(
        THREE.MathUtils.lerp(0.78, 1.25, walkU),
        0.14,
        THREE.MathUtils.lerp(4.55, 0.48, walkU)
      );
      pavBuyer.root.rotation.y = Math.PI - 0.15;
      pavSeller.root.rotation.y = Math.PI + 0.15;

      pavBuyer.setExpression('focused');
      pavBuyer.setCarryStride(t, 0.0, 9.4);
      pavSeller.setExpression('worried');
      pavSeller.setWalk(t, 9.8);
      pavSeller.bodyGroup.rotation.x = 0.18;

      // Arbiter welcomes them warmly
      arbiter.root.rotation.y = 0;
      arbiter.setExpression('smugCalm');
      arbiter.setIdle(t, 0.2);
    } else if (t < 34.8) {
      // ARRIVED! Active back-and-forth conversation gesturing around the Gold Jar!
      pavBuyer.root.position.set(-1.25, 0.14, 0.48);
      pavSeller.root.position.set(1.25, 0.14, 0.48);
      pavBuyer.root.rotation.y = Math.PI * 0.56;
      pavSeller.root.rotation.y = -Math.PI * 0.56;

      arbiter.root.rotation.y = 0;
      arbiter.setExpression('focused');
      arbiter.setListenNod(t, 0.0);

      pavBuyer.setExpression('talking');
      pavBuyer.setTalk(t, 0.0);
      pavSeller.setExpression('worried');
      pavSeller.setExplain(t, 1.2);
    } else if (t < 38.7) {
      // Arbiter leans forward asking "Apakah kalian memiliki anak?"
      // Both Buyer & Seller look at each other in puzzlement with palms-up shrug!
      pavBuyer.root.position.set(-1.25, 0.14, 0.48);
      pavSeller.root.position.set(1.25, 0.14, 0.48);
      pavBuyer.root.rotation.y = Math.PI * 0.34;
      pavSeller.root.rotation.y = -Math.PI * 0.34;

      arbiter.root.rotation.y = 0;
      arbiter.setExpression('talking');
      arbiter.setAskQuestion(t, 0.0);

      pavBuyer.setExpression('confused');
      pavBuyer.setConfusedReact(t, 1, 0.0);
      pavSeller.setExpression('confused');
      pavSeller.setConfusedReact(t, -1, 0.8);
    } else if (t < 41.0) {
      // Answer 1: Buyer proudly answers "Aku punya anak laki-laki!" (hand on chest + presenting son!)
      pavBuyer.root.position.set(-1.25, 0.14, 0.48);
      pavSeller.root.position.set(1.25, 0.14, 0.48);
      pavBuyer.root.rotation.y = Math.PI * 0.22;
      pavSeller.root.rotation.y = -Math.PI * 0.35;

      arbiter.root.rotation.y = -0.35;
      arbiter.setExpression('happySmile');
      arbiter.setListenNod(t, 0.2);

      pavBuyer.setExpression('happySmile');
      pavBuyer.setProudAnswer(t, -1, 0.0);
      pavSeller.setExpression('neutral');
      pavSeller.setIdle(t, 0.5);

      const sonPop = springOut(t, 38.75, 0.45);
      son.root.scale.setScalar(0.82 * Math.max(0.01, sonPop));
      son.root.position.set(-2.08, 0.14, 0.95);
      son.root.rotation.y = 0.22;
      son.setCheerfulWave(t, 0.0);
    } else if (t < 43.4) {
      // Answer 2: Seller proudly answers "Aku punya anak perempuan!" (hand on chest + presenting daughter!)
      pavBuyer.root.position.set(-1.25, 0.14, 0.48);
      pavSeller.root.position.set(1.25, 0.14, 0.48);
      pavBuyer.root.rotation.y = Math.PI * 0.35;
      pavSeller.root.rotation.y = -Math.PI * 0.22;

      arbiter.root.rotation.y = 0.35;
      arbiter.setExpression('happySmile');
      arbiter.setListenNod(t, 0.8);

      pavBuyer.setExpression('happySmile');
      pavBuyer.setIdle(t, 0.2);
      pavSeller.setExpression('happySmile');
      pavSeller.setProudAnswer(t, 1, 0.0);

      son.root.scale.setScalar(0.82);
      son.root.position.set(-2.08, 0.14, 0.95);
      son.setIdle(t, 0.4);

      const daughterPop = springOut(t, 41.05, 0.45);
      daughter.root.scale.setScalar(0.8 * Math.max(0.01, daughterPop));
      daughter.root.position.set(2.08, 0.14, 0.95);
      daughter.root.rotation.y = -0.22;
      daughter.setCheerfulWave(t, 0.5);
    } else if (t < 46.6) {
      // Step 1: Nikahkan anak mereka!
      arbiter.root.rotation.y = 0;
      arbiter.setExpression('happySmile');
      arbiter.setExplain(t, 0.4);
      const marryU = THREE.MathUtils.clamp((t - 43.5) / 1.4, 0, 1);
      const archPop = springOut(t, 43.8, 0.5);
      weddingArch.scale.setScalar(Math.max(0.001, archPop));
      son.root.scale.setScalar(0.82);
      daughter.root.scale.setScalar(0.8);
      son.root.position.set(THREE.MathUtils.lerp(-2.08, -0.5, marryU), 0.14, THREE.MathUtils.lerp(0.95, 1.35, marryU));
      daughter.root.position.set(THREE.MathUtils.lerp(2.08, 0.5, marryU), 0.14, THREE.MathUtils.lerp(0.95, 1.35, marryU));
      son.root.rotation.y = 0.5;
      daughter.root.rotation.y = -0.5;
      son.setHandOver(t, 0.2);
      daughter.setHandOver(t, 1.0);
      pavBuyer.root.position.set(-1.32, 0.14, 0.45);
      pavSeller.root.position.set(1.32, 0.14, 0.45);
      pavBuyer.setIdle(t, 0.2);
      pavSeller.setIdle(t, 1.1);
    } else if (t < 49.1) {
      // Step 2: Gunakan emas untuk kebutuhan mereka
      weddingArch.scale.setScalar(1.0);
      son.root.position.set(-0.52, 0.14, 1.35);
      daughter.root.position.set(0.52, 0.14, 1.35);
      son.setIdle(t, 0.3);
      daughter.setIdle(t, 1.2);
      arbiter.setPoint(t, 1, 0.0);
      pavJar.group.position.set(0, 0.72 + Math.sin(t * 4.5) * 0.05, 0.65);
    } else {
      // Step 3: Sedekahkan sebagiannya! Pouch ATTACHED to pavSeller.rightHandGroup!
      weddingArch.scale.setScalar(1.0);
      pavJar.group.position.set(0, 0.66, 0.35);
      handCharityPouch.visible = true;
      pavSeller.root.position.set(1.58, 0.14, 1.38);
      pavSeller.root.rotation.y = 1.18;
      pavSeller.setExpression('happySmile');
      pavSeller.setHandOver(t, 0.0);
      villager.setHandOver(t, 1.2);
      arbiter.setExplain(t, 0.6);
    }

    // -----------------------------------------------------------------------
    // 6. ZONE E (51.4-65.5s): Moonlit Campfire Plaza Outro
    // -----------------------------------------------------------------------
    outroBuyer.setIdle(t, 0.0);
    outroSeller.setIdle(t, 1.2);
    outroArbiter.setIdle(t, 2.1);
    outroSon.setIdle(t, 0.8);
    outroDaughter.setIdle(t, 1.9);
    heroJar.coinsGroup.rotation.y = t * 0.7;
    if (heroJar.light) {
      heroJar.light.intensity = 2.8 + Math.sin(t * 4.5) * 0.45;
    }

    // Rising golden sparkle motes
    for (const s of sparkles) {
      const cycle = ((t * 0.45 + s.phase) % 1 + 1) % 1;
      s.sp.position.set(
        s.baseX + Math.sin(t * 1.8 + s.phase) * 0.12,
        s.baseY + cycle * 1.35,
        s.baseZ + Math.cos(t * 1.6 + s.phase) * 0.12
      );
      const fade = Math.sin(cycle * Math.PI);
      const sz = (0.14 + 0.12 * fade) * (0.85 + 0.15 * Math.sin(t * 5 + s.phase));
      s.sp.scale.set(sz, sz, 1);
      (s.sp.material as THREE.SpriteMaterial).opacity = 0.85 * fade;
    }
  };

  return { scene, camera, update };
}
