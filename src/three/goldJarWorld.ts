import * as THREE from 'three';
import { BeanCharacter } from './BeanCharacter';
import { addEdgeLines, addInkOutline } from './outline';
import {
  createSandTexture,
  createSandstoneBrickTexture,
  createSoftParticleTexture,
  createWoodPlankTexture,
  mulberry32,
} from './textures';
import {
  createCarpetTexture,
  createCourtyardTileTexture,
  createDesertDaySkyTexture,
  createLatticeWindowTexture,
  createSpeechBubbleSprite,
} from './extraTextures';
import {
  animateSpeechBubbles,
  applyFastBeatCamera,
  CameraBeat,
  createOilLamp,
  createRoundedTree,
  createScrollMesh,
  createTableWithLegs,
  SceneController,
  SpeechBubbleCue,
  springOut,
} from './sharedHelpers';

/**
 * Helper: Smooth lathe-turned Terracotta Jar brimming with 3D Gold Coins + warm golden glow!
 */
function createGoldJarProp(scale = 1.0, withLight = false): {
  group: THREE.Group;
  coinsGroup: THREE.Group;
  light?: THREE.PointLight;
} {
  const group = new THREE.Group();

  // Smooth terracotta amphora profile (LatheGeometry)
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
    roughness: 0.68,
    metalness: 0.06,
  });
  const jarMesh = new THREE.Mesh(jarGeo, jarMat);
  jarMesh.castShadow = true;
  jarMesh.receiveShadow = true;
  addInkOutline(jarMesh, 1.045);
  group.add(jarMesh);

  // Decorative gold bands around the jar belly
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.32,
    metalness: 0.72,
    emissive: 0x78350f,
    emissiveIntensity: 0.25,
  });
  const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.278, 0.016, 12, 28), bandMat);
  band1.rotation.x = Math.PI / 2;
  band1.position.y = 0.34;
  group.add(band1);

  const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.014, 12, 24), bandMat);
  band2.rotation.x = Math.PI / 2;
  band2.position.y = 0.66;
  group.add(band2);

  // Twin curved terracotta handles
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

  // Overflowing mound of shimmering 3D gold coins
  const coinsGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.85,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
  });

  // Inner gold mound core
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 12), goldMat);
  mound.scale.set(1.0, 0.62, 1.0);
  mound.position.y = 0.65;
  coinsGroup.add(mound);

  // Individual stacked & tilted coins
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
    coin.castShadow = true;
    coinsGroup.add(coin);
  }
  group.add(coinsGroup);

  let light: THREE.PointLight | undefined;
  if (withLight) {
    light = new THREE.PointLight(0xfde047, 2.2, 6.5, 1.8);
    light.position.set(0, 0.95, 0);
    group.add(light);
  }

  group.scale.setScalar(scale);
  return { group, coinsGroup, light };
}

/**
 * Helper: Wooden treasure chest overflowing with gold coins (for greedy hook contrast)
 */
function createGreedyGoldPile(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#6b3e1e', '#45240e'),
    roughness: 0.75,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.48), woodMat);
  base.position.y = 0.21;
  base.castShadow = true;
  base.receiveShadow = true;
  addInkOutline(base, 1.04);
  addEdgeLines(base, 0x1e130c, 0.45);
  g.add(base);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.25,
    metalness: 0.82,
    emissive: 0xb45309,
    emissiveIntensity: 0.25,
  });
  const heap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12), goldMat);
  heap.scale.set(1.05, 0.55, 0.7);
  heap.position.y = 0.44;
  g.add(heap);

  // Scattered coins on ground around chest
  const rng = mulberry32(991);
  const coinGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.014, 14);
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(coinGeo, goldMat);
    const a = rng() * Math.PI * 2;
    const r = 0.45 + rng() * 0.55;
    c.position.set(Math.cos(a) * r, 0.015, Math.sin(a) * r);
    g.add(c);
  }
  return g;
}

/**
 * Helper: Sandstone village house facade with arched doorway & lattice windows
 */
function createSandstoneHouse(w: number, h: number, d: number, tint = 0xe8cfa8): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(Math.max(2, Math.round(w / 1.5)), Math.max(2, Math.round(h / 1.5))),
    color: tint,
    roughness: 0.85,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  addEdgeLines(body, 0x3b2a1a, 0.32);
  g.add(body);

  // Roof parapet trim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, 0.22, d + 0.16),
    new THREE.MeshStandardMaterial({ color: 0xd4b483, roughness: 0.82 })
  );
  trim.position.y = h + 0.11;
  addEdgeLines(trim, 0x3b2a1a, 0.35);
  g.add(trim);

  // Small sandstone dome on top
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(Math.min(w, d) * 0.34, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf0dbb7, roughness: 0.78 })
  );
  dome.position.y = h + 0.2;
  addInkOutline(dome, 1.03);
  g.add(dome);

  // Wooden arched door
  const doorMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#6e4323', '#4b2b14'),
    roughness: 0.8,
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.85, 0.12), doorMat);
  door.position.set(0, 0.925, d / 2 + 0.02);
  addEdgeLines(door, 0x1e130c, 0.5);
  g.add(door);

  // Lattice windows
  const winMat = new THREE.MeshStandardMaterial({
    map: createLatticeWindowTexture(),
    roughness: 0.7,
  });
  for (const sx of [-w * 0.3, w * 0.3]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.95), winMat);
    win.position.set(sx, h * 0.62, d / 2 + 0.04);
    g.add(win);
  }
  return g;
}

/**
 * Helper: Smooth date palm tree (curved trunk + layered frond clusters)
 */
function createDatePalm(height = 4.6, seed = 11): THREE.Group {
  const g = new THREE.Group();
  const rng = mulberry32(seed);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5533, roughness: 0.88 });
  const segs = 7;
  let curY = 0;
  let curX = 0;
  for (let i = 0; i < segs; i++) {
    const h = height / segs;
    const rBot = 0.2 - i * 0.015;
    const rTop = 0.18 - i * 0.014;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h + 0.05, 10), trunkMat);
    curX += (i / segs) * 0.08;
    seg.position.set(curX, curY + h / 2, 0);
    seg.rotation.z = -0.05 * i;
    seg.castShadow = true;
    g.add(seg);
    curY += h;
  }

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3f7d2b,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rng() * 0.2;
    const frond = new THREE.Group();
    frond.position.set(curX, curY - 0.1, 0);
    frond.rotation.y = a;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.9, 6), leafMat);
    blade.scale.set(1.0, 1.0, 0.2);
    blade.rotation.z = -Math.PI * 0.36;
    blade.position.set(0.85, 0.12, 0);
    frond.add(blade);
    g.add(frond);
  }
  return g;
}

/**
 * Helper: Wooden farming shovel / hoe for excavation scene
 */
function createShovelProp(): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: 0x7a4c25, roughness: 0.8 })
  );
  handle.position.y = 0.58;
  addInkOutline(handle, 1.08);
  g.add(handle);

  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.28, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.65 })
  );
  blade.position.y = 0.08;
  addInkOutline(blade, 1.06);
  g.add(blade);
  return g;
}

/**
 * Helper: Charity coin pouch (for Step 3 of Arbiter's solution)
 */
function createCharityPouch(): THREE.Group {
  const g = new THREE.Group();
  const pouchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), pouchMat);
  sack.scale.set(1, 1.15, 0.9);
  sack.position.y = 0.14;
  addInkOutline(sack, 1.06);
  g.add(sack);

  const tie = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.018, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.7 })
  );
  tie.rotation.x = Math.PI / 2;
  tie.position.y = 0.24;
  g.add(tie);
  return g;
}

/**
 * Helper: Modest pastel headscarf/hijab accessory for the daughter BeanCharacter
 */
function addModestHeadscarf(char: BeanCharacter, color = 0xe0a899): void {
  const hijabMat = new THREE.MeshStandardMaterial({ color, roughness: 0.74 });
  // Smooth dome wrap around back/top of spherical head
  const wrap = new THREE.Mesh(
    new THREE.SphereGeometry(0.325, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.72),
    hijabMat
  );
  wrap.position.set(0, 0.03, -0.045);
  wrap.rotation.x = -0.22;
  addInkOutline(wrap, 1.04);
  char.headGroup.add(wrap);

  // Soft shoulder drape
  const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.26, 20), hijabMat);
  drape.position.set(0, 1.18, -0.02);
  addInkOutline(drape, 1.04);
  char.bodyGroup.add(drape);
}

/**
 * Helper: Wise elder beard & noble gold sash for the Arbiter
 */
function addWiseElderDetails(char: BeanCharacter): void {
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), beardMat);
  beard.scale.set(1.05, 1.15, 0.75);
  beard.position.set(0, -0.17, 0.22);
  addInkOutline(beard, 1.05);
  char.headGroup.add(beard);

  const sash = new THREE.Mesh(
    new THREE.TorusGeometry(0.265, 0.042, 10, 24),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.55,
    })
  );
  sash.position.set(0, 0.92, 0);
  sash.rotation.set(0.45, 0.1, 0.55);
  char.bodyGroup.add(sash);
}

/**
 * Unified Continuous 3D Desert-Oasis Village World for:
 * "Berebut Menolak Harta — Kisah Seguci Emas" (9:16 Daily Iman Bean 3D Short)
 */
export function buildGoldJarWorld(camera: THREE.PerspectiveCamera): SceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe6b882);
  scene.fog = new THREE.FogExp2(0xe6b882, 0.0115);

  // Warm sunlit oasis sky dome
  const skyGeo = new THREE.SphereGeometry(220, 36, 24);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createDesertDaySkyTexture(),
    side: THREE.BackSide,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Warm Golden-Hour Lighting
  const hemi = new THREE.HemisphereLight(0xfff4d6, 0xb88454, 0.92);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe6b3, 1.65);
  sun.position.set(18, 28, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -28;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x93c5fd, 0.42);
  fill.position.set(-16, 12, -14);
  scene.add(fill);

  // Continuous sandy ground plane
  const sandTex = createSandTexture();
  sandTex.repeat.set(28, 28);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Shared materials
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: createSandstoneBrickTexture(3, 2),
    color: 0xe6caa0,
    roughness: 0.84,
  });
  const courtyardMat = new THREE.MeshStandardMaterial({
    map: createCourtyardTileTexture(4, 4),
    roughness: 0.8,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#7c4a24', '#563216'),
    roughness: 0.78,
  });

  // =========================================================================
  // ZONE A1 (x = -12, z = 0): HOOK — Two Greedy Men Fighting Over Gold Chest
  // =========================================================================
  const zoneGreedy = new THREE.Group();
  zoneGreedy.position.set(-12, 0, 0);
  scene.add(zoneGreedy);

  const greedyPad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.08, 28), courtyardMat);
  greedyPad.position.y = 0.04;
  greedyPad.receiveShadow = true;
  zoneGreedy.add(greedyPad);

  const greedyChest = createGreedyGoldPile();
  greedyChest.position.set(0, 0.08, 0.15);
  zoneGreedy.add(greedyChest);

  const greedyA = new BeanCharacter({ armor: 'enemyBrown', headgear: 'hairCap', expression: 'panicked' });
  greedyA.root.position.set(-0.92, 0.08, 0.15);
  greedyA.root.rotation.y = Math.PI / 2 - 0.15;
  zoneGreedy.add(greedyA.root);

  const greedyB = new BeanCharacter({ armor: 'peasantBrown', headgear: 'hairCap', expression: 'worried' });
  greedyB.root.position.set(0.92, 0.08, 0.15);
  greedyB.root.rotation.y = -Math.PI / 2 + 0.15;
  zoneGreedy.add(greedyB.root);

  const greedyHouse = createSandstoneHouse(5.2, 4.2, 3.6, 0xdfb98a);
  greedyHouse.position.set(0, 0, -4.4);
  zoneGreedy.add(greedyHouse);

  // =========================================================================
  // ZONE A2 (x = 0, z = 0): HOOK TWIST — Both Honest Men Pushing Gold Jar Away
  // =========================================================================
  const zoneTwist = new THREE.Group();
  zoneTwist.position.set(0, 0, 0);
  scene.add(zoneTwist);

  const twistPad = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.7, 0.1, 32), courtyardMat);
  twistPad.position.y = 0.05;
  twistPad.receiveShadow = true;
  zoneTwist.add(twistPad);

  // Low sandstone pedestal for the Gold Jar
  const twistPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.55, 20), sandstoneMat);
  twistPedestal.position.set(0, 0.32, 0);
  twistPedestal.castShadow = true;
  twistPedestal.receiveShadow = true;
  addInkOutline(twistPedestal, 1.035);
  zoneTwist.add(twistPedestal);

  const twistJar = createGoldJarProp(1.08, true);
  twistJar.group.position.set(0, 0.60, 0);
  zoneTwist.add(twistJar.group);

  const twistBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'worried' });
  twistBuyer.root.position.set(-1.12, 0.1, 0.12);
  twistBuyer.root.rotation.y = Math.PI / 2 - 0.15;
  zoneTwist.add(twistBuyer.root);

  const twistSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'worried' });
  twistSeller.root.position.set(1.12, 0.1, 0.12);
  twistSeller.root.rotation.y = -Math.PI / 2 + 0.15;
  zoneTwist.add(twistSeller.root);

  const twistHouse = createSandstoneHouse(6.0, 4.6, 3.8, 0xeed4ac);
  twistHouse.position.set(0, 0, -5.2);
  zoneTwist.add(twistHouse);

  // =========================================================================
  // ZONE B (x = 13, z = -2): LAND PURCHASE & EXCAVATION OF THE GOLD JAR
  // =========================================================================
  const zoneLand = new THREE.Group();
  zoneLand.position.set(13, 0, -2);
  scene.add(zoneLand);

  // Fertile tilled soil plot (slightly raised)
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x6d4728, roughness: 0.94 });
  const soilPlot = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 5.4), soilMat);
  soilPlot.position.y = 0.07;
  soilPlot.receiveShadow = true;
  zoneLand.add(soilPlot);

  // Furrow ridges across the tilled soil
  const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x59381e, roughness: 0.95 });
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue; // leave center clear for excavation pit
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.1, 0.34), ridgeMat);
    ridge.position.set(0, 0.16, i * 0.95);
    ridge.receiveShadow = true;
    zoneLand.add(ridge);
  }

  // Low wooden boundary fence around the purchased land
  for (let x = -3.3; x <= 3.31; x += 1.65) {
    for (const z of [-2.65, 2.65]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 8), woodMat);
      post.position.set(x, 0.36, z);
      post.castShadow = true;
      zoneLand.add(post);
    }
  }
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 0.08), woodMat);
  backRail.position.set(0, 0.56, -2.65);
  zoneLand.add(backRail);

  // Trees bordering the farmland
  const landTree1 = createRoundedTree(3.6, 0x4f8a36);
  landTree1.position.set(-3.9, 0, -3.1);
  zoneLand.add(landTree1);
  const landPalm = createDatePalm(5.0, 23);
  landPalm.position.set(3.8, 0, -3.0);
  zoneLand.add(landPalm);

  // Excavation dirt rim + glowing buried Gold Jar
  const dirtRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.16, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x4b2e18, roughness: 0.95 })
  );
  dirtRim.rotation.x = Math.PI / 2;
  dirtRim.position.set(0, 0.14, 0.2);
  zoneLand.add(dirtRim);

  const dugJar = createGoldJarProp(1.05, true);
  dugJar.group.position.set(0, 0.02, 0.2);
  zoneLand.add(dugJar.group);

  const shovel = createShovelProp();
  shovel.position.set(-0.68, 0.14, 0.55);
  shovel.rotation.z = 0.26;
  zoneLand.add(shovel);

  // Characters in Zone B (land deed handover -> discovery)
  const landBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  landBuyer.root.position.set(-1.15, 0.14, 0.35);
  landBuyer.root.rotation.y = Math.PI / 2 - 0.15;
  zoneLand.add(landBuyer.root);

  const landSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'neutral' });
  landSeller.root.position.set(1.15, 0.14, 0.35);
  landSeller.root.rotation.y = -Math.PI / 2 + 0.15;
  zoneLand.add(landSeller.root);

  const deedScroll = createScrollMesh();
  deedScroll.scale.setScalar(1.3);
  deedScroll.position.set(0, 0.92, 0.35);
  zoneLand.add(deedScroll);

  // =========================================================================
  // ZONE C (x = 0, z = 11): SELLER'S COURTYARD — Honest Dispute Over the Jar
  // =========================================================================
  const zoneCourtyard = new THREE.Group();
  zoneCourtyard.position.set(0, 0, 11);
  scene.add(zoneCourtyard);

  const courtFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 5.6), courtyardMat);
  courtFloor.position.y = 0.06;
  courtFloor.receiveShadow = true;
  zoneCourtyard.add(courtFloor);

  const sellerHouse = createSandstoneHouse(6.6, 4.8, 3.6, 0xead1a7);
  sellerHouse.position.set(0, 0, -4.4);
  zoneCourtyard.add(sellerHouse);

  const courtCarpet = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.2),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.88 })
  );
  courtCarpet.rotation.x = -Math.PI / 2;
  courtCarpet.position.set(0, 0.135, 0.2);
  zoneCourtyard.add(courtCarpet);

  const courtTable = createTableWithLegs(1.1, 0.56, 0.85, woodMat);
  courtTable.position.set(0, 0.12, 0.2);
  zoneCourtyard.add(courtTable);

  const courtJar = createGoldJarProp(0.95, true);
  courtJar.group.position.set(0, 0.68, 0.2);
  zoneCourtyard.add(courtJar.group);

  const courtLamp = createOilLamp(41);
  courtLamp.group.position.set(-2.3, 0.12, -1.6);
  zoneCourtyard.add(courtLamp.group);

  const courtBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'talking' });
  courtBuyer.root.position.set(-1.18, 0.12, 0.3);
  courtBuyer.root.rotation.y = Math.PI / 2 - 0.12;
  zoneCourtyard.add(courtBuyer.root);

  const courtSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'worried' });
  courtSeller.root.position.set(1.18, 0.12, 0.3);
  courtSeller.root.rotation.y = -Math.PI / 2 + 0.12;
  zoneCourtyard.add(courtSeller.root);

  // =========================================================================
  // ZONE D (x = -13, z = 12): WISE ARBITER'S PAVILION — 3-Step Solution
  // =========================================================================
  const zoneArbiter = new THREE.Group();
  zoneArbiter.position.set(-13, 0, 12);
  scene.add(zoneArbiter);

  const pavFloor = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 6.4), courtyardMat);
  pavFloor.position.y = 0.08;
  pavFloor.receiveShadow = true;
  zoneArbiter.add(pavFloor);

  const pavCarpet = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.6),
    new THREE.MeshStandardMaterial({ map: createCarpetTexture(), roughness: 0.88 })
  );
  pavCarpet.rotation.x = -Math.PI / 2;
  pavCarpet.position.set(0, 0.175, 0.1);
  zoneArbiter.add(pavCarpet);

  // 4 sandstone columns + shaded pavilion roof
  for (const cx of [-3.4, 3.4]) {
    for (const cz of [-2.5, 2.5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.8, 16), sandstoneMat);
      col.position.set(cx, 2.0, cz);
      col.castShadow = true;
      addInkOutline(col, 1.03);
      zoneArbiter.add(col);
    }
  }
  const pavRoof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.32, 5.8), sandstoneMat);
  pavRoof.position.y = 4.02;
  pavRoof.castShadow = true;
  addEdgeLines(pavRoof, 0x3b2a1a, 0.38);
  zoneArbiter.add(pavRoof);

  // Low center majelis table with the glowing Gold Jar
  const pavTable = createTableWithLegs(1.25, 0.52, 0.85, woodMat);
  pavTable.position.set(0, 0.16, 0.35);
  zoneArbiter.add(pavTable);

  const pavJar = createGoldJarProp(0.95, true);
  pavJar.group.position.set(0, 0.68, 0.35);
  zoneArbiter.add(pavJar.group);

  // Wise Arbiter standing center-back
  const arbiter = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'focused' });
  addWiseElderDetails(arbiter);
  arbiter.root.position.set(0, 0.16, -0.95);
  arbiter.root.rotation.y = 0;
  zoneArbiter.add(arbiter.root);

  // Buyer (left) & Seller (right)
  const pavBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'neutral' });
  pavBuyer.root.position.set(-1.35, 0.16, 0.45);
  pavBuyer.root.rotation.y = Math.PI * 0.38;
  zoneArbiter.add(pavBuyer.root);

  const pavSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'neutral' });
  pavSeller.root.position.set(1.35, 0.16, 0.45);
  pavSeller.root.rotation.y = -Math.PI * 0.38;
  zoneArbiter.add(pavSeller.root);

  // Son (beside Buyer) & Daughter (beside Seller) — appear when Arbiter asks about children!
  const son = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'hairCap', expression: 'neutral' });
  son.root.scale.setScalar(0.82);
  son.root.position.set(-2.15, 0.16, 0.85);
  son.root.rotation.y = 0.25;
  zoneArbiter.add(son.root);

  const daughter = new BeanCharacter({ armor: 'enemyGreen', headgear: 'none', expression: 'neutral' });
  addModestHeadscarf(daughter, 0xf2b5a7);
  daughter.root.scale.setScalar(0.8);
  daughter.root.position.set(2.15, 0.16, 0.85);
  daughter.root.rotation.y = -0.25;
  zoneArbiter.add(daughter.root);

  // Festive golden wedding arch (rises during Point 1: Nikahkan Mereka)
  const weddingArch = new THREE.Group();
  const archGeo = new THREE.TorusGeometry(1.15, 0.08, 12, 32, Math.PI);
  const archMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.6,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });
  const archMesh = new THREE.Mesh(archGeo, archMat);
  archMesh.position.set(0, 1.25, 1.35);
  weddingArch.add(archMesh);
  weddingArch.scale.setScalar(0.001);
  zoneArbiter.add(weddingArch);

  // Villager in need + charity pouch (for Point 3: Sedekahkan Sebagian)
  const villager = new BeanCharacter({ armor: 'peasantBrown', headgear: 'hairCap', expression: 'neutral' });
  villager.root.position.set(2.65, 0.16, 1.65);
  villager.root.rotation.y = -Math.PI * 0.62;
  zoneArbiter.add(villager.root);

  const charityPouch = createCharityPouch();
  charityPouch.position.set(1.85, 0.92, 1.55);
  charityPouch.visible = false;
  zoneArbiter.add(charityPouch);

  // =========================================================================
  // ZONE E (x = 0, z = 23): GOLDEN CLIMAX & REFLECTIVE OUTRO PLAZA
  // =========================================================================
  const zoneOutro = new THREE.Group();
  zoneOutro.position.set(0, 0, 23);
  scene.add(zoneOutro);

  const outroFloor = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.16, 36), courtyardMat);
  outroFloor.position.y = 0.08;
  outroFloor.receiveShadow = true;
  zoneOutro.add(outroFloor);

  // Hero sandstone plinth + glowing Guci Emas
  const heroPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.72, 24), sandstoneMat);
  heroPlinth.position.set(0, 0.44, 0);
  heroPlinth.castShadow = true;
  heroPlinth.receiveShadow = true;
  addInkOutline(heroPlinth, 1.035);
  zoneOutro.add(heroPlinth);

  const heroJar = createGoldJarProp(1.22, true);
  heroJar.group.position.set(0, 0.80, 0);
  zoneOutro.add(heroJar.group);

  const outroBuyer = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'turban', expression: 'focused' });
  outroBuyer.root.position.set(-1.18, 0.16, 0.25);
  outroBuyer.root.rotation.y = 0.28;
  zoneOutro.add(outroBuyer.root);

  const outroSeller = new BeanCharacter({ armor: 'enemyGreen', headgear: 'turban', expression: 'focused' });
  outroSeller.root.position.set(1.18, 0.16, 0.25);
  outroSeller.root.rotation.y = -0.28;
  zoneOutro.add(outroSeller.root);

  const outroArbiter = new BeanCharacter({ armor: 'peasantBrown', headgear: 'turban', expression: 'neutral' });
  addWiseElderDetails(outroArbiter);
  outroArbiter.root.position.set(0, 0.16, -1.45);
  zoneOutro.add(outroArbiter.root);

  const outroSon = new BeanCharacter({ armor: 'byzantineBlue', headgear: 'hairCap', expression: 'neutral' });
  outroSon.root.scale.setScalar(0.8);
  outroSon.root.position.set(-2.05, 0.16, -0.55);
  outroSon.root.rotation.y = 0.45;
  zoneOutro.add(outroSon.root);

  const outroDaughter = new BeanCharacter({ armor: 'enemyGreen', headgear: 'none', expression: 'neutral' });
  addModestHeadscarf(outroDaughter, 0xf2b5a7);
  outroDaughter.root.scale.setScalar(0.78);
  outroDaughter.root.position.set(2.05, 0.16, -0.55);
  outroDaughter.root.rotation.y = -0.45;
  zoneOutro.add(outroDaughter.root);

  // Decorative palms & trees connecting all zones in the continuous oasis village
  const decoCoords: Array<[number, number, 'palm' | 'tree', number]> = [
    [-6.5, -3.5, 'palm', 101],
    [6.8, -3.8, 'palm', 102],
    [-6.2, 7.2, 'tree', 103],
    [6.4, 7.5, 'palm', 104],
    [-6.0, 17.5, 'palm', 105],
    [6.2, 17.5, 'tree', 106],
    [-4.8, 20.5, 'palm', 107],
    [4.8, 20.5, 'palm', 108],
    [0, 18.2, 'tree', 109],
  ];
  for (const [dx, dz, kind, seed] of decoCoords) {
    const prop = kind === 'palm' ? createDatePalm(4.8, seed) : createRoundedTree(3.2, 0x4d8b31);
    prop.position.set(dx, 0, dz);
    scene.add(prop);
  }

  // Deterministic floating golden sparkle motes around Hero Jar & Dug Jar
  const particleTex = createSoftParticleTexture();
  const sparkles: Array<{ sp: THREE.Sprite; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  const sparkleRng = mulberry32(7711);
  const sparkleCenters: Array<[number, number, number]> = [
    [0, 1.15, 0],        // Zone A2
    [13, 0.65, -1.8],    // Zone B
    [0, 1.25, 11.2],     // Zone C
    [-13, 1.25, 12.35],  // Zone D
    [0, 1.45, 23],       // Zone E
  ];
  for (const [cx, cy, cz] of sparkleCenters) {
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: particleTex,
          color: 0xfde047,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const a = sparkleRng() * Math.PI * 2;
      const r = 0.25 + sparkleRng() * 0.55;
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
  // COMIC SPEECH BUBBLES (HUD-safe headroom y = 2.08-2.22, zero HUD overlap!)
  // =========================================================================
  const bTwistLeft = createSpeechBubbleSprite('AMBIL SAJA', 'EMAS INI!', '#1D4ED8', 'left');
  bTwistLeft.position.set(-0.42, 2.55, 0.15);
  scene.add(bTwistLeft);

  const bTwistRight = createSpeechBubbleSprite('TIDAK! INI', 'BUKAN HAKKU!', '#B91C1C', 'right');
  bTwistRight.position.set(0.42, 2.02, 0.15);
  scene.add(bTwistRight);

  const bBuyerRefuse = createSpeechBubbleSprite('AKU HANYA BELI', 'TANAH, BUKAN EMAS!', '#1D4ED8', 'left');
  bBuyerRefuse.position.set(-0.55, 2.18, 11.3);
  scene.add(bBuyerRefuse);

  const bSellerRefuse = createSpeechBubbleSprite('TANAH & ISINYA', 'SUDAH MILIKMU!', '#15803D', 'right');
  bSellerRefuse.position.set(0.55, 2.18, 11.3);
  scene.add(bSellerRefuse);

  const bArbiterAsk = createSpeechBubbleSprite('APAKAH KALIAN', 'MEMILIKI ANAK?', '#B45309', 'center');
  bArbiterAsk.position.set(-13.0, 2.22, 11.15);
  scene.add(bArbiterAsk);

  const bHasSon = createSpeechBubbleSprite('AKU PUNYA', 'ANAK LAKI-LAKI!', '#1D4ED8', 'left');
  bHasSon.position.set(-13.45, 2.58, 12.45);
  scene.add(bHasSon);

  const bHasDaughter = createSpeechBubbleSprite('AKU PUNYA', 'ANAK PEREMPUAN!', '#15803D', 'right');
  bHasDaughter.position.set(-12.55, 2.04, 12.45);
  scene.add(bHasDaughter);

  const bSol1 = createSpeechBubbleSprite('1. NIKAHKAN', 'ANAK KALIAN!', '#B45309', 'center');
  bSol1.position.set(-13.0, 2.22, 12.95);
  scene.add(bSol1);

  const bSol2 = createSpeechBubbleSprite('2. GUNAKAN EMAS', 'UNTUK MEREKA', '#15803D', 'center');
  bSol2.position.set(-13.0, 2.22, 12.45);
  scene.add(bSol2);

  const bSol3 = createSpeechBubbleSprite('3. SEDEKAHKAN', 'SEBAGIANNYA!', '#B91C1C', 'right');
  bSol3.position.set(-11.1, 2.15, 13.55);
  scene.add(bSol3);

  const speechCues: SpeechBubbleCue[] = [
    { sp: bTwistLeft, start: 5.3, end: 8.6, width: 1.48 },
    { sp: bTwistRight, start: 6.1, end: 8.6, width: 1.48 },
    { sp: bBuyerRefuse, start: 20.6, end: 24.1, width: 1.65 },
    { sp: bSellerRefuse, start: 24.5, end: 30.2, width: 1.65 },
    { sp: bArbiterAsk, start: 34.9, end: 38.5, width: 1.65 },
    { sp: bHasSon, start: 38.9, end: 41.3, width: 1.52 },
    { sp: bHasDaughter, start: 41.1, end: 43.3, width: 1.52 },
    { sp: bSol1, start: 43.7, end: 46.5, width: 1.68 },
    { sp: bSol2, start: 46.7, end: 49.0, width: 1.68 },
    { sp: bSol3, start: 49.2, end: 51.3, width: 1.62 },
  ];

  // =========================================================================
  // FAST-BEAT CAMERA CHOREOGRAPHY (Zero slow creeping zooms, zero hard cuts!)
  // =========================================================================
  const cameraBeats: CameraBeat[] = [
    // Beat 1 (0.0-3.3s): Greedy men fighting over gold chest (Zone A1)
    {
      start: 0.0,
      end: 3.3,
      transDur: 0.5,
      posStart: [-12.0, 2.15, 5.4],
      posEnd: [-11.8, 2.05, 5.1],
      lookStart: [-12.0, 1.05, 0.15],
      lookEnd: [-12.0, 1.05, 0.15],
    },
    // Beat 2 (3.3-8.8s): Whip-pan to honest men refusing the glowing Gold Jar (Zone A2)
    {
      start: 3.3,
      end: 8.8,
      transDur: 0.72,
      arcLiftY: 0.85,
      posStart: [0.0, 2.35, 6.95],
      posEnd: [0.0, 2.25, 6.65],
      lookStart: [0.0, 1.25, 0.0],
      lookEnd: [0.0, 1.28, 0.0],
    },
    // Beat 3 (8.8-12.9s): Aerial swoop to the purchased farmland (Zone B)
    {
      start: 8.8,
      end: 12.9,
      transDur: 0.82,
      arcLiftY: 2.2,
      posStart: [13.0, 2.65, 3.6],
      posEnd: [13.0, 2.45, 3.3],
      lookStart: [13.0, 1.05, -1.7],
      lookEnd: [13.0, 1.0, -1.7],
    },
    // Beat 4 (12.9-16.4s): Swoop close to the newly discovered Gold Jar in the soil
    {
      start: 12.9,
      end: 16.4,
      transDur: 0.65,
      posStart: [12.35, 1.85, 2.25],
      posEnd: [12.5, 1.75, 2.0],
      lookStart: [12.75, 0.82, -1.75],
      lookEnd: [12.82, 0.78, -1.75],
    },
    // Beat 5 (16.4-20.5s): Swoop to Seller's courtyard as Buyer brings the Gold Jar
    {
      start: 16.4,
      end: 20.5,
      transDur: 0.82,
      arcLiftY: 2.0,
      posStart: [0.0, 2.35, 16.9],
      posEnd: [0.0, 2.15, 16.4],
      lookStart: [0.0, 1.12, 11.2],
      lookEnd: [0.0, 1.12, 11.2],
    },
    // Beat 6 (20.5-24.3s): Frame Buyer arguing "Aku hanya beli tanah, bukan emasnya!"
    {
      start: 20.5,
      end: 24.3,
      transDur: 0.6,
      posStart: [-0.85, 1.92, 15.65],
      posEnd: [-0.75, 1.92, 15.5],
      lookStart: [-0.55, 1.22, 11.25],
      lookEnd: [-0.55, 1.22, 11.25],
    },
    // Beat 7 (24.3-30.4s): Pan to Seller refusing "Tanah & isinya sudah milikmu!"
    {
      start: 24.3,
      end: 30.4,
      transDur: 0.62,
      posStart: [0.85, 1.95, 15.65],
      posEnd: [0.55, 1.95, 15.8],
      lookStart: [0.45, 1.22, 11.25],
      lookEnd: [0.25, 1.22, 11.25],
    },
    // Beat 8 (30.4-34.7s): Aerial swoop to Wise Arbiter's shaded pavilion (Zone D)
    {
      start: 30.4,
      end: 34.7,
      transDur: 0.85,
      arcLiftY: 1.9,
      posStart: [-13.0, 2.45, 18.4],
      posEnd: [-13.0, 2.25, 18.0],
      lookStart: [-13.0, 1.15, 12.1],
      lookEnd: [-13.0, 1.15, 12.1],
    },
    // Beat 9 (34.7-38.7s): Push in on Wise Arbiter asking "Apakah kalian punya anak?"
    {
      start: 34.7,
      end: 38.7,
      transDur: 0.62,
      posStart: [-13.0, 1.92, 16.0],
      posEnd: [-13.0, 1.88, 15.8],
      lookStart: [-13.0, 1.25, 11.15],
      lookEnd: [-13.0, 1.25, 11.15],
    },
    // Beat 10 (38.7-43.4s): Wide pavilion shot framing Son (left) & Daughter (right)
    {
      start: 38.7,
      end: 43.4,
      transDur: 0.65,
      posStart: [-13.0, 2.15, 18.8],
      posEnd: [-13.0, 2.12, 18.6],
      lookStart: [-13.0, 1.18, 12.45],
      lookEnd: [-13.0, 1.18, 12.45],
    },
    // Beat 11 (43.4-46.6s): Solution Step 1 — Nikahkan anak mereka (wedding arch)
    {
      start: 43.4,
      end: 46.6,
      transDur: 0.6,
      posStart: [-13.0, 1.95, 17.5],
      posEnd: [-13.0, 1.92, 17.3],
      lookStart: [-13.0, 1.2, 13.1],
      lookEnd: [-13.0, 1.2, 13.1],
    },
    // Beat 12 (46.6-49.1s): Solution Step 2 — Gunakan emas untuk kebutuhan mereka
    {
      start: 46.6,
      end: 49.1,
      transDur: 0.58,
      posStart: [-13.0, 1.9, 16.7],
      posEnd: [-13.0, 1.85, 16.5],
      lookStart: [-13.0, 1.15, 12.35],
      lookEnd: [-13.0, 1.15, 12.35],
    },
    // Beat 13 (49.1-51.4s): Solution Step 3 — Sedekahkan sebagian ke warga yang membutuhkan
    {
      start: 49.1,
      end: 51.4,
      transDur: 0.58,
      posStart: [-10.9, 1.95, 17.5],
      posEnd: [-10.8, 1.92, 17.3],
      lookStart: [-11.1, 1.15, 13.5],
      lookEnd: [-11.1, 1.15, 13.5],
    },
    // Beat 14 (51.4-58.0s): Swoop to Golden Climax Plaza — Two honest men & glowing jar
    {
      start: 51.4,
      end: 58.0,
      transDur: 0.85,
      arcLiftY: 2.1,
      posStart: [0.0, 2.25, 28.8],
      posEnd: [0.0, 2.1, 28.4],
      lookStart: [0.0, 1.15, 23.0],
      lookEnd: [0.0, 1.15, 23.0],
    },
    // Beat 15 (58.0-62.3s): Hero close-up on the glowing Gold Jar on sandstone plinth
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
  // DETERMINISTIC PER-FRAME UPDATE (100% driven by time t = frame / 30)
  // =========================================================================
  const update = (t: number) => {
    applyFastBeatCamera(camera, t, cameraBeats);
    animateSpeechBubbles(speechCues, t);

    // 1. Zone A1 (Greedy hook)
    greedyA.setThrowHandsUp(t, 0.0);
    greedyB.setThrowHandsUp(t, 1.8);
    greedyChest.rotation.y = Math.sin(t * 7.0) * 0.06;

    // 2. Zone A2 (Twist: both pushing Gold Jar away)
    twistBuyer.setHandOver(t, 0.2);
    twistSeller.setThrowHandsUp(t, 1.1);
    twistJar.group.position.x = Math.sin(t * 2.6) * 0.14;
    twistJar.coinsGroup.rotation.y = t * 0.5;

    // 3. Zone B (Land purchase -> discovery of Gold Jar)
    if (t < 12.8) {
      landBuyer.setHandOver(t, 0.0);
      landSeller.setHandOver(t, 1.5);
      deedScroll.visible = true;
      deedScroll.position.y = 0.92 + Math.sin(t * 3.0) * 0.04;
      dugJar.group.position.y = -0.35; // still buried
    } else {
      deedScroll.visible = false;
      landSeller.root.visible = false;
      const reveal = springOut(t, 13.0, 0.75);
      dugJar.group.position.y = -0.35 + reveal * 0.48;
      landBuyer.root.position.set(-0.88, 0.14, 0.35);
      landBuyer.setExpression('worried');
      landBuyer.setInspectLean(t, 0.0);
    }

    // 4. Zone C (Courtyard honest dispute)
    if (t < 20.5) {
      const walkU = THREE.MathUtils.clamp((t - 16.6) / 3.2, 0, 1);
      courtBuyer.root.position.x = THREE.MathUtils.lerp(-2.5, -1.18, walkU);
      if (walkU < 0.98) {
        courtBuyer.setCarryWalk(t, 0.0, 5.2);
      } else {
        courtBuyer.setHandOver(t, 0.0);
      }
      courtSeller.setIdle(t, 0.6);
      courtJar.group.position.x = THREE.MathUtils.lerp(-1.95, 0.0, walkU);
      courtJar.group.position.y = walkU < 0.95 ? 0.92 : 0.68;
    } else if (t < 24.3) {
      courtBuyer.root.position.x = -1.18;
      courtBuyer.setExplain(t, 0.0);
      courtSeller.setInspectLean(t, 0.4);
      courtJar.group.position.set(0.18, 0.68, 0.2);
    } else {
      courtBuyer.root.position.x = -1.18;
      courtBuyer.setShrug(t, 0.2);
      courtSeller.setThrowHandsUp(t, 0.8);
      courtJar.group.position.set(-0.16 + Math.sin(t * 3.2) * 0.1, 0.68, 0.2);
    }
    courtLamp.update(t);

    // 5. Zone D (Wise Arbiter's Pavilion + 3-Step 1-by-1 Simulation)
    const showKids = t >= 38.7;
    son.root.visible = showKids;
    daughter.root.visible = showKids;

    if (t < 34.8) {
      arbiter.setIdle(t, 0.2);
      pavBuyer.setExplain(t, 0.0);
      pavSeller.setExplain(t, 1.4);
    } else if (t < 38.7) {
      arbiter.setExpression('talking');
      arbiter.setExplain(t, 0.0);
      pavBuyer.setIdle(t, 0.5);
      pavSeller.setIdle(t, 1.2);
    } else if (t < 43.4) {
      arbiter.setExpression('focused');
      arbiter.setIdle(t, 0.0);
      pavBuyer.setPoint(t, -1, 0.2);
      pavSeller.setPoint(t, 1, 1.0);
      const kidPop = springOut(t, 38.8, 0.45);
      son.root.scale.setScalar(0.82 * Math.max(0.01, kidPop));
      daughter.root.scale.setScalar(0.8 * Math.max(0.01, kidPop));
      son.setIdle(t, 0.4);
      daughter.setIdle(t, 1.5);
      son.root.position.set(-2.15, 0.16, 0.85);
      daughter.root.position.set(2.15, 0.16, 0.85);
    } else if (t < 46.6) {
      // Step 1: Nikahkan anak mereka! Son & Daughter step together under golden wedding arch
      arbiter.setExplain(t, 0.4);
      const marryU = THREE.MathUtils.clamp((t - 43.5) / 1.4, 0, 1);
      const archPop = springOut(t, 43.8, 0.5);
      weddingArch.scale.setScalar(Math.max(0.001, archPop));
      son.root.position.set(THREE.MathUtils.lerp(-2.15, -0.52, marryU), 0.16, THREE.MathUtils.lerp(0.85, 1.35, marryU));
      daughter.root.position.set(THREE.MathUtils.lerp(2.15, 0.52, marryU), 0.16, THREE.MathUtils.lerp(0.85, 1.35, marryU));
      son.root.rotation.y = 0.5;
      daughter.root.rotation.y = -0.5;
      son.setHandOver(t, 0.2);
      daughter.setHandOver(t, 1.0);
      pavBuyer.setIdle(t, 0.2);
      pavSeller.setIdle(t, 1.1);
    } else if (t < 49.1) {
      // Step 2: Gunakan emas untuk kebutuhan mereka
      weddingArch.scale.setScalar(1.0);
      son.root.position.set(-0.55, 0.16, 1.35);
      daughter.root.position.set(0.55, 0.16, 1.35);
      son.setIdle(t, 0.3);
      daughter.setIdle(t, 1.2);
      arbiter.setPoint(t, 1, 0.0);
      const jarGlowBob = Math.sin(t * 4.0) * 0.05;
      pavJar.group.position.set(0, 0.72 + jarGlowBob, 0.65);
    } else {
      // Step 3: Sedekahkan sebagian darinya!
      weddingArch.scale.setScalar(1.0);
      pavJar.group.position.set(0, 0.68, 0.35);
      const giveU = THREE.MathUtils.clamp((t - 49.2) / 1.2, 0, 1);
      charityPouch.visible = true;
      charityPouch.position.set(
        THREE.MathUtils.lerp(1.45, 2.25, giveU),
        0.92 + Math.sin(giveU * Math.PI) * 0.18,
        1.52
      );
      pavSeller.root.position.set(1.55, 0.16, 1.35);
      pavSeller.root.rotation.y = 1.1;
      pavSeller.setHandOver(t, 0.0);
      villager.setHandOver(t, 1.0);
      arbiter.setExplain(t, 0.6);
    }

    // 6. Zone E (Golden Climax & Outro)
    outroBuyer.setIdle(t, 0.0);
    outroSeller.setIdle(t, 1.2);
    outroArbiter.setIdle(t, 2.1);
    outroSon.setIdle(t, 0.8);
    outroDaughter.setIdle(t, 1.9);
    heroJar.coinsGroup.rotation.y = t * 0.65;
    if (heroJar.light) {
      heroJar.light.intensity = 2.2 + Math.sin(t * 4.5) * 0.35;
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
