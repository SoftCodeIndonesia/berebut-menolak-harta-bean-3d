import * as THREE from 'three';
import { addEdgeLines, addInkOutline } from './outline';
import {
  createSandstoneBrickTexture,
  createSkyTexture,
  createSoftParticleTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
  mulberry32,
} from './textures';
import {
  createCourtyardTileTexture,
  createDesertDaySkyTexture,
  createExtrudeSandstoneTexture,
  createLatticeWindowTexture,
  createMesopotamiaGroundTexture,
  createOasisGardenTexture,
} from './extraTextures';

export interface SceneController {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update: (localTime: number) => void;
}

export interface CameraBeat {
  start: number;
  end: number;
  transDur: number;
  posStart: [number, number, number];
  posEnd: [number, number, number];
  lookStart: [number, number, number];
  lookEnd: [number, number, number];
  arcLiftY?: number;
}

export function addSkyDome(scene: THREE.Scene, mood: 'twilight' | 'sunset') {
  const skyTex = createSkyTexture(mood);
  const skyGeo = new THREE.SphereGeometry(280, 40, 24);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}

export function springOut(t: number, start: number, duration = 0.45): number {
  const u = THREE.MathUtils.clamp((t - start) / duration, 0, 1);
  if (u === 0) return 0;
  if (u === 1) return 1;
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

export function easeInOutQuart(u: number): number {
  const x = THREE.MathUtils.clamp(u, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

export function applyFastBeatCamera(
  camera: THREE.PerspectiveCamera,
  t: number,
  beats: CameraBeat[]
): void {
  let idx = beats.length - 1;
  for (let i = 0; i < beats.length; i++) {
    if (t < beats[i].end) {
      idx = i;
      break;
    }
  }
  const beat = beats[idx];
  if (idx > 0 && beat.transDur > 0 && t < beat.start + beat.transDur) {
    const prev = beats[idx - 1];
    const u = easeInOutQuart((t - beat.start) / beat.transDur);
    const lift = Math.sin(u * Math.PI) * (beat.arcLiftY ?? 0);
    camera.position.set(
      THREE.MathUtils.lerp(prev.posEnd[0], beat.posStart[0], u),
      THREE.MathUtils.lerp(prev.posEnd[1], beat.posStart[1], u) + lift,
      THREE.MathUtils.lerp(prev.posEnd[2], beat.posStart[2], u)
    );
    camera.lookAt(
      THREE.MathUtils.lerp(prev.lookEnd[0], beat.lookStart[0], u),
      THREE.MathUtils.lerp(prev.lookEnd[1], beat.lookStart[1], u),
      THREE.MathUtils.lerp(prev.lookEnd[2], beat.lookStart[2], u)
    );
    return;
  }

  const holdStart = idx > 0 ? beat.start + beat.transDur : beat.start;
  const holdDur = Math.max(0.001, beat.end - holdStart);
  const h = THREE.MathUtils.clamp((t - holdStart) / holdDur, 0, 1);
  camera.position.set(
    THREE.MathUtils.lerp(beat.posStart[0], beat.posEnd[0], h),
    THREE.MathUtils.lerp(beat.posStart[1], beat.posEnd[1], h),
    THREE.MathUtils.lerp(beat.posStart[2], beat.posEnd[2], h)
  );
  camera.lookAt(
    THREE.MathUtils.lerp(beat.lookStart[0], beat.lookEnd[0], h),
    THREE.MathUtils.lerp(beat.lookStart[1], beat.lookEnd[1], h),
    THREE.MathUtils.lerp(beat.lookStart[2], beat.lookEnd[2], h)
  );
}

export function createBookMesh(
  w: number,
  h: number,
  d: number,
  coverColor: number,
  withGoldSpine = false
): THREE.Group {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.65 });
  const pagesMat = new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.85 });

  const cover = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), coverMat);
  cover.castShadow = true;
  cover.receiveShadow = true;
  addInkOutline(cover, 1.035);
  addEdgeLines(cover, 30);
  g.add(cover);

  const pages = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.92, d * 0.86), pagesMat);
  pages.position.x = w * 0.05;
  g.add(pages);

  if (withGoldSpine) {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.72,
      roughness: 0.3,
    });
    const band = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 1.01, d * 1.03), goldMat);
    band.position.x = -w * 0.42;
    g.add(band);
  }
  return g;
}

export function createScrollMesh(
  length = 0.72,
  radius = 0.065,
  ribbonColor = 0x9e1b1b
): THREE.Group {
  const g = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf0dfb8, roughness: 0.86 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.78 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.6 });

  const roll = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 16), paperMat);
  roll.rotation.z = Math.PI / 2;
  roll.castShadow = true;
  addInkOutline(roll, 1.045);
  g.add(roll);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, length * 1.18, 10),
    woodMat
  );
  rod.rotation.z = Math.PI / 2;
  g.add(rod);

  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, length * 0.14, 16),
    ribbonMat
  );
  ribbon.rotation.z = Math.PI / 2;
  g.add(ribbon);

  return g;
}

export function createQuestionMarkMesh(color = 0xfacc15): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: 0xb45309,
    emissiveIntensity: 0.55,
    roughness: 0.24,
    metalness: 0.75,
  });

  const curve = new THREE.TorusGeometry(0.18, 0.055, 12, 24, Math.PI * 1.38);
  const hook = new THREE.Mesh(curve, mat);
  hook.position.set(0, 0.28, 0);
  hook.rotation.z = -Math.PI * 0.18;
  addInkOutline(hook, 1.07);
  g.add(hook);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.2, 12), mat);
  stem.position.set(0, 0.06, 0);
  addInkOutline(stem, 1.07);
  g.add(stem);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), mat);
  dot.position.set(0, -0.13, 0);
  addInkOutline(dot, 1.07);
  g.add(dot);

  return g;
}

export function createOilLamp(seed = 17): {
  group: THREE.Group;
  light: THREE.PointLight;
  update: (t: number) => void;
} {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    metalness: 0.78,
    roughness: 0.28,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.07, 18), brassMat);
  base.position.y = 0.035;
  addInkOutline(base, 1.05);
  group.add(base);

  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), brassMat);
  bowl.scale.set(1.25, 0.65, 1.0);
  bowl.position.y = 0.12;
  addInkOutline(bowl, 1.05);
  group.add(bowl);

  const spout = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 12), brassMat);
  spout.rotation.z = -Math.PI / 2.2;
  spout.position.set(0.2, 0.14, 0);
  addInkOutline(spout, 1.06);
  group.add(spout);

  const light = new THREE.PointLight(0xffa43b, 3.0, 9, 1.6);
  light.position.set(0.28, 0.32, 0);
  group.add(light);

  const particleTex = createSoftParticleTexture();
  const rand = mulberry32(seed);
  const sprites: { sp: THREE.Sprite; phase: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: particleTex,
        color: i < 2 ? 0xfff0b3 : 0xff8a24,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.position.set(0.29, 0.24, 0);
    group.add(sp);
    sprites.push({ sp, phase: rand() * 10 });
  }

  const update = (t: number) => {
    const flicker = 0.9 + Math.sin(t * 21) * 0.08 + Math.cos(t * 33) * 0.05;
    light.intensity = 3.0 * flicker;
    sprites.forEach(({ sp, phase }, idx) => {
      const life = (t * 1.4 + phase) % 1;
      sp.position.set(0.29 + Math.sin(t * 7 + phase) * 0.015, 0.2 + life * 0.16, 0);
      const s = (0.16 - life * 0.09) * (idx < 2 ? 0.75 : 1.0);
      sp.scale.set(s, s * 1.4, 1);
      (sp.material as THREE.SpriteMaterial).opacity = Math.sin(life * Math.PI) * 0.75;
    });
  };

  return { group, light, update };
}

export function createWoodenStool(woodMat: THREE.Material, seatTopY = 0.42): THREE.Group {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.06, 18), woodMat);
  seat.position.y = seatTopY - 0.03;
  seat.castShadow = true;
  seat.receiveShadow = true;
  addInkOutline(seat, 1.04);
  g.add(seat);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.028, seatTopY - 0.04, 10),
      woodMat
    );
    leg.position.set(Math.cos(a) * 0.17, (seatTopY - 0.04) / 2, Math.sin(a) * 0.17);
    leg.castShadow = true;
    addInkOutline(leg, 1.05);
    g.add(leg);
  }
  return g;
}

export function createTableWithLegs(
  w: number,
  h: number,
  d: number,
  woodMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), woodMat);
  top.position.y = h - 0.05;
  top.castShadow = true;
  top.receiveShadow = true;
  addInkOutline(top, 1.018);
  g.add(top);

  const lxOff = w * 0.42;
  const lzOff = d * 0.38;
  for (const [lx, lz] of [
    [-lxOff, -lzOff],
    [lxOff, -lzOff],
    [-lxOff, lzOff],
    [lxOff, lzOff],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, h - 0.08, 0.11), woodMat);
    leg.position.set(lx, (h - 0.08) / 2, lz);
    leg.castShadow = true;
    addInkOutline(leg, 1.03);
    g.add(leg);
  }
  return g;
}

export function createRoundedTree(height = 3.2, crownColor = 0x4d8b31): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.2, height * 0.45, 12),
    new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 })
  );
  trunk.position.y = height * 0.225;
  trunk.castShadow = true;
  addInkOutline(trunk, 1.05);
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.78 });
  const crown1 = new THREE.Mesh(new THREE.SphereGeometry(height * 0.32, 18, 14), leafMat);
  crown1.position.y = height * 0.62;
  crown1.castShadow = true;
  addInkOutline(crown1, 1.035);
  g.add(crown1);

  const crown2 = new THREE.Mesh(new THREE.SphereGeometry(height * 0.24, 16, 12), leafMat);
  crown2.position.set(height * 0.14, height * 0.78, height * 0.08);
  crown2.castShadow = true;
  addInkOutline(crown2, 1.04);
  g.add(crown2);

  return g;
}

export function createBookshelf(
  width: number,
  woodMat: THREE.Material,
  seed: number,
  leaveGap: boolean
): {
  group: THREE.Group;
  gapWorldLocal: THREE.Vector3;
} {
  const shelfGroup = new THREE.Group();
  const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(width, 4.1, 0.18), woodMat);
  shelfBack.position.y = 2.05;
  addEdgeLines(shelfBack, 30);
  shelfGroup.add(shelfBack);

  for (const sx of [-width / 2 + 0.08, width / 2 - 0.08]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.1, 0.72), woodMat);
    side.position.set(sx, 2.05, 0.27);
    side.castShadow = true;
    addInkOutline(side, 1.02);
    shelfGroup.add(side);
  }
  const plankYs = [0.35, 1.35, 2.35, 3.35, 4.05];
  for (const py of plankYs) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width - 0.04, 0.14, 0.72), woodMat);
    plank.position.set(0, py, 0.27);
    plank.castShadow = true;
    plank.receiveShadow = true;
    addEdgeLines(plank, 30);
    shelfGroup.add(plank);
  }

  const bookColors = [0x8b261d, 0x1e4e79, 0x2f6343, 0x7c5329, 0x5e2c6b, 0x9b6e24];
  const rand = mulberry32(seed);
  const slots = Math.floor((width - 0.6) / 0.31);
  const gapSlot = Math.floor(slots * 0.62);
  let gapX = 0;

  for (let rowIdx = 0; rowIdx < 3; rowIdx++) {
    const baseY = plankYs[rowIdx] + 0.07;
    for (let slot = 0; slot < slots; slot++) {
      const bx = -width / 2 + 0.34 + slot * 0.31;
      if (leaveGap && rowIdx === 1 && (slot === gapSlot || slot === gapSlot + 1)) {
        if (slot === gapSlot) gapX = bx + 0.15;
        continue;
      }
      if (rowIdx === 2 && slot % 3 === 1) {
        const scr = createScrollMesh(0.44, 0.055, bookColors[(slot + rowIdx) % bookColors.length]);
        scr.rotation.y = Math.PI / 2;
        scr.position.set(bx, baseY + 0.06, 0.32);
        shelfGroup.add(scr);
      } else {
        const bh = 0.54 + rand() * 0.2;
        const bk = createBookMesh(
          0.22,
          bh,
          0.44,
          bookColors[(slot + rowIdx * 2) % bookColors.length],
          slot % 4 === 0
        );
        bk.position.set(bx, baseY + bh / 2, 0.32);
        shelfGroup.add(bk);
      }
    }
  }

  return { group: shelfGroup, gapWorldLocal: new THREE.Vector3(gapX, 1.76, 0.34) };
}

/**
 * Clean Abbasid Architectural Hall (NO crimson logo banners on walls).
 */
export function buildAbbasidHallRoom(
  scene: THREE.Scene,
  opts: {
    width: number;
    depth: number;
    wallZ: number;
    columnXs: number[];
    windowXs: number[];
    bannerXs?: number[];
    withSideWalls?: boolean;
    plasterHex?: number;
    dadoHex?: number;
  }
) {
  const {
    width,
    depth,
    wallZ,
    columnXs,
    windowXs,
    withSideWalls = true,
    plasterHex = 0xe6dcc8,
    dadoHex = 0xa31f1f,
  } = opts;

  const plasterMat = new THREE.MeshStandardMaterial({ color: plasterHex, roughness: 0.85 });
  const dadoMat = new THREE.MeshStandardMaterial({ color: dadoHex, roughness: 0.56 });
  const stoneBaseMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.75, roughness: 0.28 });
  const tileMat = new THREE.MeshStandardMaterial({
    color: 0x595753,
    map: createCourtyardTileTexture(Math.max(4, Math.round(width / 3)), 5),
    roughness: 0.84,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width + 4, depth + 4), tileMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, wallZ + depth * 0.45);
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width + 2, 7.6, 0.45), plasterMat);
  backWall.position.set(0, 3.8, wallZ);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const dado = new THREE.Mesh(new THREE.BoxGeometry(width + 2, 1.15, 0.5), dadoMat);
  dado.position.set(0, 0.575, wallZ + 0.02);
  scene.add(dado);

  const dadoTrim = new THREE.Mesh(new THREE.BoxGeometry(width + 2, 0.1, 0.54), goldMat);
  dadoTrim.position.set(0, 1.18, wallZ + 0.02);
  scene.add(dadoTrim);

  if (withSideWalls) {
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, depth + 2), plasterMat);
      sw.position.set(side * (width / 2), 3.8, wallZ + depth * 0.45);
      sw.receiveShadow = true;
      scene.add(sw);

      const sDado = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.15, depth + 2), dadoMat);
      sDado.position.set(side * (width / 2), 0.575, wallZ + depth * 0.45);
      scene.add(sDado);
    }
  }

  for (const cx of columnXs) {
    const colGroup = new THREE.Group();
    colGroup.position.set(cx, 0, wallZ + 1.05);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.46, 20), stoneBaseMat);
    plinth.position.y = 0.23;
    plinth.castShadow = true;
    addInkOutline(plinth, 1.03);
    colGroup.add(plinth);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 10, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.52;
    colGroup.add(ring);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 6.8, 22), dadoMat);
    shaft.position.y = 3.85;
    shaft.castShadow = true;
    addInkOutline(shaft, 1.022);
    colGroup.add(shaft);

    scene.add(colGroup);
  }

  const winMat = new THREE.MeshBasicMaterial({ map: createLatticeWindowTexture() });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const wx of windowXs) {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 3.1, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.8 })
    );
    frame.position.set(wx, 3.45, wallZ + 0.25);
    addEdgeLines(frame, 30);
    scene.add(frame);

    const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.9), winMat);
    pane.position.set(wx, 3.45, wallZ + 0.33);
    scene.add(pane);

    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.8), beamMat);
    beam.position.set(wx + 0.6, 2.1, wallZ + 2.2);
    beam.rotation.x = -0.65;
    beam.rotation.z = -0.18;
    scene.add(beam);
  }
}

export function createPointedAbbasidDomeGeometry(
  baseRadius: number,
  height: number,
  segments = 24
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(baseRadius * 0.94, 0),
    new THREE.Vector2(baseRadius * 1.01, height * 0.22),
    new THREE.Vector2(baseRadius * 0.96, height * 0.48),
    new THREE.Vector2(baseRadius * 0.72, height * 0.74),
    new THREE.Vector2(baseRadius * 0.34, height * 0.91),
    new THREE.Vector2(0.001, height),
  ];
  return new THREE.LatheGeometry(pts, segments);
}

export function createCurvedWallArc(
  rInner: number,
  rOuter: number,
  height: number,
  startTheta: number,
  endTheta: number,
  mat: THREE.Material,
  steps = 36
): THREE.Mesh {
  const shape = new THREE.Shape();
  for (let i = 0; i <= steps; i++) {
    const a = startTheta + (endTheta - startTheta) * (i / steps);
    const x = rOuter * Math.cos(a);
    const y = -rOuter * Math.sin(a);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = startTheta + (endTheta - startTheta) * (i / steps);
    shape.lineTo(rInner * Math.cos(a), -rInner * Math.sin(a));
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addEdgeLines(mesh, 26, 0x3a2a1a);
  return mesh;
}

export function createPalmRosetteGeometry(): THREE.BufferGeometry {
  const frondCount = 7;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let f = 0; f < frondCount; f++) {
    const angle = (f / frondCount) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const rx = -sinA;
    const rz = cosA;

    const baseIdx = positions.length / 3;
    const droopy = f % 2 === 0 ? -0.18 : -0.32;
    const len = 1.02 + (f % 3) * 0.06;
    const hw = 0.25;

    const pts: [number, number, number, number, number][] = [
      [0, 0.04, 0, 0.5, 0],
      [cosA * len * 0.45 - rx * hw, 0.26, sinA * len * 0.45 - rz * hw, 0, 0.5],
      [cosA * len, droopy, sinA * len, 0.5, 1],
      [cosA * len * 0.45 + rx * hw, 0.26, sinA * len * 0.45 + rz * hw, 1, 0.5],
    ];

    for (const [px, py, pz, pu, pv] of pts) {
      positions.push(px, py, pz);
      uvs.push(pu, pv);
    }

    indices.push(baseIdx, baseIdx + 1, baseIdx + 2);
    indices.push(baseIdx, baseIdx + 2, baseIdx + 3);
    indices.push(baseIdx, baseIdx + 2, baseIdx + 1);
    indices.push(baseIdx, baseIdx + 3, baseIdx + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface BaghdadBaseContext {
  waterNormal: THREE.CanvasTexture;
  plazaY: number;
  rand: () => number;
  GATE_ANGLES: number[];
  towerMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  darkPortalMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
}

/**
 * Reusable Round City of Baghdad (Madinat al-Salam) environment builder:
 * Mesopotamian plain, desert hills, Tigris River, circular moat, 4 bridges,
 * 56 outer buttresses, 4 golden-domed corner gatehouses, 750+ courtyard houses,
 * central date-palm oasis, and expanded central courtyard platform.
 */
export function buildRoundCityBaghdadBase(
  scene: THREE.Scene,
  opts?: { oasisInnerRadius?: number; palmCount?: number; seed?: number }
): BaghdadBaseContext {
  const oasisInnerRadius = opts?.oasisInnerRadius ?? 14.8;
  const palmCount = opts?.palmCount ?? 245;
  const rand = mulberry32(opts?.seed ?? 939);

  scene.fog = new THREE.FogExp2(0xe6d4b5, 0.0019);

  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(440, 40, 24),
    new THREE.MeshBasicMaterial({
      map: createDesertDaySkyTexture(),
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  scene.add(skyMesh);

  const hemi = new THREE.HemisphereLight(0xfff8ea, 0x8f7454, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d0, 1.55);
  sun.position.set(58, 70, 44);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -85;
  sun.shadow.camera.right = 85;
  sun.shadow.camera.top = 85;
  sun.shadow.camera.bottom = -85;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 230;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const plain = new THREE.Mesh(
    new THREE.PlaneGeometry(540, 540),
    new THREE.MeshStandardMaterial({
      map: createMesopotamiaGroundTexture(),
      roughness: 0.94,
    })
  );
  plain.rotation.x = -Math.PI / 2;
  plain.position.y = 0;
  plain.receiveShadow = true;
  scene.add(plain);

  const ridgeConfigs = [
    { z: -158, amp: 14, color: 0xdac29b, seedOff: 0.0 },
    { z: -215, amp: 24, color: 0xcfb58d, seedOff: 1.7 },
  ];
  for (const rc of ridgeConfigs) {
    const ridgeGeo = new THREE.PlaneGeometry(520, 110, 48, 12);
    ridgeGeo.rotateX(-Math.PI / 2);
    const pos = ridgeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const env = Math.max(0, 1 - Math.abs(vz) / 55);
      const h =
        (Math.sin(vx * 0.018 + rc.seedOff) * 0.5 +
          Math.cos(vx * 0.037 - rc.seedOff) * 0.35 +
          1.15) *
        rc.amp *
        0.5 *
        env;
      pos.setY(i, h);
    }
    ridgeGeo.computeVertexNormals();
    const ridge = new THREE.Mesh(
      ridgeGeo,
      new THREE.MeshStandardMaterial({ color: rc.color, roughness: 0.96 })
    );
    ridge.position.set(0, -0.4, rc.z);
    scene.add(ridge);
  }

  const waterNormal = createWaterNormalTexture();
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x2974a8,
    emissive: 0x0b2a42,
    emissiveIntensity: 0.2,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.24,
    metalness: 0.26,
  });
  const moatMat = new THREE.MeshStandardMaterial({
    color: 0x1b5c8c,
    emissive: 0x092236,
    emissiveIntensity: 0.22,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.22,
    metalness: 0.28,
  });

  const tigrisCenterZ = (x: number) => -98 + 0.055 * x + Math.sin(x * 0.015) * 4;
  const riverShape = new THREE.Shape();
  const riverHalfW = 9.2;
  const rSteps = 48;
  for (let i = 0; i <= rSteps; i++) {
    const rx = -260 + (520 * i) / rSteps;
    const rz = tigrisCenterZ(rx) + riverHalfW;
    if (i === 0) riverShape.moveTo(rx, -rz);
    else riverShape.lineTo(rx, -rz);
  }
  for (let i = rSteps; i >= 0; i--) {
    const rx = -260 + (520 * i) / rSteps;
    const rz = tigrisCenterZ(rx) - riverHalfW;
    riverShape.lineTo(rx, -rz);
  }
  riverShape.closePath();
  const riverGeo = new THREE.ShapeGeometry(riverShape);
  riverGeo.rotateX(-Math.PI / 2);
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.position.y = 0.1;
  scene.add(riverMesh);

  const moatGeo = new THREE.RingGeometry(63.8, 71.2, 96);
  moatGeo.rotateX(-Math.PI / 2);
  const moatMesh = new THREE.Mesh(moatGeo, moatMat);
  moatMesh.position.y = 0.09;
  scene.add(moatMesh);

  const wallMat = new THREE.MeshStandardMaterial({
    map: createExtrudeSandstoneTexture(),
    roughness: 0.86,
  });
  const towerTex = createSandstoneBrickTexture(3, 3);
  const towerMat = new THREE.MeshStandardMaterial({ map: towerTex, roughness: 0.85 });
  const sandTrimMat = new THREE.MeshStandardMaterial({ color: 0xc9ab78, roughness: 0.88 });
  const darkPortalMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.92 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.78,
    roughness: 0.24,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodPlankTexture('#754a26', 'rgba(35, 18, 8, 0.55)', 3, 4),
    roughness: 0.82,
  });

  for (const rimR of [63.4, 71.6]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR, 0.42, 8, 96), sandTrimMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.z = 0.42;
    rim.position.y = 0.16;
    scene.add(rim);
  }

  const bermGeo = new THREE.RingGeometry(57.8, 63.8, 96);
  bermGeo.rotateX(-Math.PI / 2);
  const berm = new THREE.Mesh(bermGeo, sandTrimMat);
  berm.position.y = 0.46;
  berm.receiveShadow = true;
  scene.add(berm);

  const GATE_ANGLES = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];

  const neTheta = GATE_ANGLES[3];
  const causeway = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.22, 108),
    new THREE.MeshStandardMaterial({ map: createCourtyardTileTexture(1, 24), roughness: 0.86 })
  );
  causeway.position.set(125 * Math.cos(neTheta), 0.14, 125 * Math.sin(neTheta));
  causeway.rotation.y = Math.PI / 2 - neTheta;
  causeway.receiveShadow = true;
  scene.add(causeway);

  const riverBridgeSpan = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 25), towerMat);
  riverBridgeSpan.position.set(126 * Math.cos(neTheta), 0.46, 126 * Math.sin(neTheta));
  riverBridgeSpan.rotation.y = Math.PI / 2 - neTheta;
  riverBridgeSpan.castShadow = true;
  addInkOutline(riverBridgeSpan, 1.015);
  scene.add(riverBridgeSpan);

  const outerGap = 0.055;
  for (let i = 0; i < 4; i++) {
    const startA = GATE_ANGLES[i] + outerGap;
    const endA = (i < 3 ? GATE_ANGLES[i + 1] : GATE_ANGLES[0] + Math.PI * 2) - outerGap;
    scene.add(createCurvedWallArc(56.0, 58.2, 5.0, startA, endA, wallMat, 36));
    const parapet = createCurvedWallArc(57.8, 58.35, 0.55, startA, endA, sandTrimMat, 36);
    parapet.position.y = 5.0;
    scene.add(parapet);
  }

  const buttressGeo = new THREE.CylinderGeometry(0.88, 1.25, 4.9, 10);
  const buttressInst = new THREE.InstancedMesh(buttressGeo, towerMat, 64);
  buttressInst.castShadow = true;
  buttressInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let bIdx = 0;
  for (let i = 0; i < 64 && bIdx < 64; i++) {
    const theta = (i / 64) * Math.PI * 2;
    const nearGate = GATE_ANGLES.some(
      (ga) => Math.abs(Math.atan2(Math.sin(theta - ga), Math.cos(theta - ga))) < 0.09
    );
    if (nearGate) continue;
    dummy.position.set(58.7 * Math.cos(theta), 2.45, 58.7 * Math.sin(theta));
    dummy.rotation.set(0, Math.PI / 2 - theta, 0);
    dummy.scale.set(1.0, 1.0, 1.35);
    dummy.updateMatrix();
    buttressInst.setMatrixAt(bIdx++, dummy.matrix);
  }
  buttressInst.count = bIdx;
  scene.add(buttressInst);

  const gateDomeGeo = createPointedAbbasidDomeGeometry(1.65, 2.65, 22);
  const aveMat = new THREE.MeshStandardMaterial({
    map: createCourtyardTileTexture(1, 8),
    roughness: 0.85,
  });

  for (const theta of GATE_ANGLES) {
    const rotY = Math.PI / 2 - theta;

    const gateGroup = new THREE.Group();
    gateGroup.position.set(57.2 * Math.cos(theta), 0, 57.2 * Math.sin(theta));
    gateGroup.rotation.y = rotY;

    const tower = new THREE.Mesh(new THREE.BoxGeometry(5.0, 7.0, 5.0), towerMat);
    tower.position.y = 3.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    addInkOutline(tower, 1.018);
    gateGroup.add(tower);

    const archRecess = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.3, 5.2), darkPortalMat);
    archRecess.position.y = 1.65;
    gateGroup.add(archRecess);

    const parapetTrim = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.5, 5.35), sandTrimMat);
    parapetTrim.position.y = 7.05;
    gateGroup.add(parapetTrim);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 1.1, 8), towerMat);
    drum.position.y = 7.65;
    addInkOutline(drum, 1.022);
    gateGroup.add(drum);

    const dome = new THREE.Mesh(gateDomeGeo, goldMat);
    dome.position.y = 8.15;
    dome.castShadow = true;
    addInkOutline(dome, 1.025);
    gateGroup.add(dome);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.45, 8), goldMat);
    spire.position.y = 11.45;
    gateGroup.add(spire);
    scene.add(gateGroup);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 12.6), towerMat);
    bridge.position.set(66.8 * Math.cos(theta), 0.34, 66.8 * Math.sin(theta));
    bridge.rotation.y = rotY;
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    addInkOutline(bridge, 1.02);
    scene.add(bridge);

    const avenue = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 29.6), aveMat);
    avenue.position.set(42.8 * Math.cos(theta), 0.08, 42.8 * Math.sin(theta));
    avenue.rotation.y = rotY;
    avenue.receiveShadow = true;
    scene.add(avenue);

    const innerGate = new THREE.Group();
    innerGate.position.set(28.6 * Math.cos(theta), 0, 28.6 * Math.sin(theta));
    innerGate.rotation.y = rotY;
    const igBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 3.4), towerMat);
    igBody.position.y = 2.2;
    igBody.castShadow = true;
    igBody.receiveShadow = true;
    addInkOutline(igBody, 1.022);
    const igPortal = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.5, 3.6), darkPortalMat);
    igPortal.position.y = 1.25;
    const igCap = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.36, 3.65), sandTrimMat);
    igCap.position.y = 4.45;
    innerGate.add(igBody, igPortal, igCap);
    scene.add(innerGate);
  }

  for (let i = 0; i < 4; i++) {
    const startMid = GATE_ANGLES[i] + 0.065;
    const endMid = (i < 3 ? GATE_ANGLES[i + 1] : GATE_ANGLES[0] + Math.PI * 2) - 0.065;
    scene.add(createCurvedWallArc(45.2, 46.5, 3.6, startMid, endMid, wallMat, 32));

    const startIn = GATE_ANGLES[i] + 0.095;
    const endIn = (i < 3 ? GATE_ANGLES[i + 1] : GATE_ANGLES[0] + Math.PI * 2) - 0.095;
    scene.add(createCurvedWallArc(28.0, 29.2, 3.1, startIn, endIn, wallMat, 28));
  }

  const houseSideMat = new THREE.MeshStandardMaterial({ color: 0xd6b888, roughness: 0.88 });
  const houseRoofMat = new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.84 });
  const houseMats = [
    houseSideMat,
    houseSideMat,
    houseRoofMat,
    houseSideMat,
    houseSideMat,
    houseSideMat,
  ];
  const courtyardMat = new THREE.MeshStandardMaterial({ color: 0x3b2d21, roughness: 0.96 });

  const maxHouses = 620;
  const maxCourtyards = 500;
  const maxWings = 260;
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const houseInst = new THREE.InstancedMesh(unitBox, houseMats, maxHouses);
  houseInst.castShadow = true;
  houseInst.receiveShadow = true;
  const courtyardInst = new THREE.InstancedMesh(unitBox, courtyardMat, maxCourtyards);
  const upperWingInst = new THREE.InstancedMesh(unitBox, houseMats, maxWings);
  upperWingInst.castShadow = true;

  const tints = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xf8efe0),
    new THREE.Color(0xefe0c6),
    new THREE.Color(0xe6d3b3),
  ];

  const urbanRings = [
    { r: 54.1, minSkip: 0.088, hBase: 2.1 },
    { r: 51.3, minSkip: 0.09, hBase: 2.3 },
    { r: 48.2, minSkip: 0.094, hBase: 2.0 },
    { r: 42.0, minSkip: 0.104, hBase: 2.4 },
    { r: 38.4, minSkip: 0.11, hBase: 2.2 },
    { r: 34.8, minSkip: 0.118, hBase: 2.3 },
    { r: 31.2, minSkip: 0.128, hBase: 2.0 },
  ];

  let hIdx = 0;
  let cIdx = 0;
  let wIdx = 0;
  const smallDomes: { x: number; y: number; z: number }[] = [];

  for (const band of urbanRings) {
    const circ = 2 * Math.PI * band.r;
    const count = Math.floor(circ / 3.15);
    for (let i = 0; i < count && hIdx < maxHouses; i++) {
      const theta = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.008;
      const nearAve = GATE_ANGLES.some(
        (ga) => Math.abs(Math.atan2(Math.sin(theta - ga), Math.cos(theta - ga))) < band.minSkip
      );
      if (nearAve) continue;

      const radJitter = band.r + (rand() - 0.5) * 0.45;
      const hx = radJitter * Math.cos(theta);
      const hz = radJitter * Math.sin(theta);
      const w = 2.25 + rand() * 0.85;
      const d = 2.1 + rand() * 0.65;
      const h = band.hBase + (rand() - 0.35) * 0.95;

      dummy.position.set(hx, h * 0.5, hz);
      dummy.rotation.set(0, Math.PI / 2 - theta, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      houseInst.setMatrixAt(hIdx, dummy.matrix);
      houseInst.setColorAt(hIdx, tints[Math.floor(rand() * tints.length)]);
      hIdx++;

      if (rand() > 0.2 && cIdx < maxCourtyards) {
        dummy.position.set(hx, h + 0.04, hz);
        dummy.rotation.set(0, Math.PI / 2 - theta, 0);
        dummy.scale.set(w * 0.52, 0.12, d * 0.52);
        dummy.updateMatrix();
        courtyardInst.setMatrixAt(cIdx++, dummy.matrix);
      }

      if (rand() > 0.58 && wIdx < maxWings) {
        const wingH = h + 0.65 + rand() * 0.45;
        const offTan = (rand() > 0.5 ? 1 : -1) * w * 0.24;
        const wx = hx - Math.sin(theta) * offTan;
        const wz = hz + Math.cos(theta) * offTan;
        dummy.position.set(wx, wingH * 0.5, wz);
        dummy.rotation.set(0, Math.PI / 2 - theta, 0);
        dummy.scale.set(w * 0.42, wingH, d * 0.48);
        dummy.updateMatrix();
        upperWingInst.setMatrixAt(wIdx, dummy.matrix);
        upperWingInst.setColorAt(wIdx, tints[Math.floor(rand() * tints.length)]);
        wIdx++;

        if (rand() > 0.92 && smallDomes.length < 18) {
          smallDomes.push({ x: wx, y: wingH, z: wz });
        }
      }
    }
  }
  houseInst.count = hIdx;
  if (houseInst.instanceColor) houseInst.instanceColor.needsUpdate = true;
  courtyardInst.count = cIdx;
  upperWingInst.count = wIdx;
  if (upperWingInst.instanceColor) upperWingInst.instanceColor.needsUpdate = true;
  scene.add(houseInst, courtyardInst, upperWingInst);

  const miniDomeGeo = new THREE.SphereGeometry(0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const miniDomeInst = new THREE.InstancedMesh(miniDomeGeo, goldMat, smallDomes.length);
  smallDomes.forEach((sd, idx) => {
    dummy.position.set(sd.x, sd.y, sd.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    miniDomeInst.setMatrixAt(idx, dummy.matrix);
  });
  scene.add(miniDomeInst);

  const oasisGeo = new THREE.CircleGeometry(28.1, 72);
  oasisGeo.rotateX(-Math.PI / 2);
  const oasisFloor = new THREE.Mesh(
    oasisGeo,
    new THREE.MeshStandardMaterial({
      map: createOasisGardenTexture(),
      roughness: 0.9,
    })
  );
  oasisFloor.position.y = 0.08;
  oasisFloor.receiveShadow = true;
  scene.add(oasisFloor);

  const palmPositions: { x: number; z: number; h: number; leanX: number; leanZ: number }[] = [];
  const palmSpan = Math.max(2.0, 26.7 - oasisInnerRadius);
  for (let i = 0; i < 420 && palmPositions.length < palmCount; i++) {
    const r = oasisInnerRadius + Math.sqrt(rand()) * palmSpan;
    const theta = rand() * Math.PI * 2;
    const px = r * Math.cos(theta);
    const pz = r * Math.sin(theta);

    const onWalkway = GATE_ANGLES.some(
      (ga) => Math.abs(px * Math.sin(ga) - pz * Math.cos(ga)) < 2.5
    );
    if (onWalkway) continue;

    palmPositions.push({
      x: px,
      z: pz,
      h: 2.7 + rand() * 1.9,
      leanX: (rand() - 0.5) * 0.14,
      leanZ: (rand() - 0.5) * 0.14,
    });
  }

  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.2, 1.0, 7),
    new THREE.MeshStandardMaterial({ color: 0x724a2a, roughness: 0.9 }),
    palmPositions.length
  );
  trunkInst.castShadow = true;

  const crownInst = new THREE.InstancedMesh(
    createPalmRosetteGeometry(),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, side: THREE.DoubleSide }),
    palmPositions.length
  );
  crownInst.castShadow = true;

  const palmGreens = [
    new THREE.Color(0x3a6e34),
    new THREE.Color(0x4c8240),
    new THREE.Color(0x2f5a2b),
    new THREE.Color(0x5e8d44),
  ];

  palmPositions.forEach((p, idx) => {
    dummy.position.set(p.x, p.h * 0.5 + 0.08, p.z);
    dummy.rotation.set(p.leanX, 0, p.leanZ);
    dummy.scale.set(1, p.h, 1);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    const topX = p.x + Math.sin(p.leanZ) * p.h * 0.45;
    const topZ = p.z - Math.sin(p.leanX) * p.h * 0.45;
    dummy.position.set(topX, p.h + 0.04, topZ);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(1.35 + (p.h - 2.7) * 0.35);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);
    crownInst.setColorAt(idx, palmGreens[idx % palmGreens.length]);
  });
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  scene.add(trunkInst, crownInst);

  const shrubInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.65, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x467335, roughness: 0.88 }),
    95
  );
  shrubInst.castShadow = true;
  let sIdx = 0;
  for (let i = 0; i < 160 && sIdx < 95; i++) {
    const r = oasisInnerRadius + 0.2 + rand() * Math.max(1.5, 26.4 - oasisInnerRadius);
    const theta = rand() * Math.PI * 2;
    const sx = r * Math.cos(theta);
    const sz = r * Math.sin(theta);
    const onWalkway = GATE_ANGLES.some(
      (ga) => Math.abs(sx * Math.sin(ga) - sz * Math.cos(ga)) < 2.5
    );
    if (onWalkway) continue;
    dummy.position.set(sx, 0.36, sz);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(0.9 + rand() * 0.65, 0.65 + rand() * 0.35, 0.9 + rand() * 0.65);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(sIdx++, dummy.matrix);
  }
  shrubInst.count = sIdx;
  scene.add(shrubInst);

  const plazaY = 0.28;
  const plazaPlatform = new THREE.Mesh(
    new THREE.BoxGeometry(20.0, 0.28, 19.0),
    new THREE.MeshStandardMaterial({ map: createCourtyardTileTexture(7, 7), roughness: 0.85 })
  );
  plazaPlatform.position.set(0, 0.14, 1.2);
  plazaPlatform.receiveShadow = true;
  addEdgeLines(plazaPlatform, 30, 0x7a5c3a);
  scene.add(plazaPlatform);

  return {
    waterNormal,
    plazaY,
    rand,
    GATE_ANGLES,
    towerMat,
    goldMat,
    darkPortalMat,
    woodMat,
  };
}

/**
 * Compact V-shaped open codex ready for BeanCharacter.chestPropGroup (local +Z).
 */
export function createOpenBookMesh(coverColor = 0x8b261d): THREE.Group {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.65 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfaf3e0, roughness: 0.85 });
  const inkLineMat = new THREE.MeshBasicMaterial({ color: 0x4b3b2a });

  for (const side of [-1, 1]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.02, 0.27), coverMat);
    board.position.set(side * 0.095, -0.008, 0);
    board.rotation.z = side * 0.24;
    addInkOutline(board, 1.05);
    g.add(board);

    const page = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.022, 0.24), pageMat);
    page.position.set(side * 0.092, 0.006, 0);
    page.rotation.z = side * 0.24;
    g.add(page);

    for (let li = 0; li < 4; li++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.012), inkLineMat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.y = side * 0.24;
      strip.position.set(side * 0.092, 0.022, -0.075 + li * 0.05);
      g.add(strip);
    }
  }

  // Tilt slightly toward the reader's face
  g.rotation.x = 0.55;
  return g;
}

/**
 * Neat alternating stack of books ready for BeanCharacter.chestPropGroup.
 */
export function createBookStackMesh(count = 3, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(seed);
  const colors = [0x8b261d, 0x1e4e79, 0x2f6343, 0xb45309, 0x4c1d95];
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd9, roughness: 0.85 });

  for (let i = 0; i < count; i++) {
    const row = new THREE.Group();
    const bw = 0.34 - i * 0.012;
    const bd = 0.25 - i * 0.008;
    const covMat = new THREE.MeshStandardMaterial({
      color: colors[(i + Math.floor(rand() * 5)) % colors.length],
      roughness: 0.72,
    });
    const cov = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.068, bd), covMat);
    addInkOutline(cov, 1.045);
    const pg = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.94, 0.05, bd * 0.92), pageMat);
    pg.position.x = 0.01;
    row.add(cov, pg);
    row.position.y = i * 0.072;
    row.rotation.y = (rand() - 0.5) * 0.26;
    g.add(row);
  }
  return g;
}

/**
 * Reed & feather quill pen mounted in BeanCharacter.rightHandGroup.
 */
export function createQuillPenMesh(): THREE.Group {
  const g = new THREE.Group();
  const reed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.005, 0.28, 8),
    new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.75 })
  );
  reed.position.y = 0.05;
  const vane = new THREE.Mesh(
    new THREE.ConeGeometry(0.032, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: 0xfaf5eb, roughness: 0.82 })
  );
  vane.scale.set(0.35, 1.0, 1.2);
  vane.position.y = 0.17;
  g.add(reed, vane);
  g.rotation.set(Math.PI * 0.35, 0, -0.25);
  return g;
}

/**
 * Monumental floor-to-ceiling bookcase with rolling wooden ladder.
 * Uses instanced/shared book boxes without heavy per-book outlines for SwANGLE speed.
 */
export function createTallCeilingShelf(
  width: number,
  height: number,
  woodMat: THREE.Material,
  seed = 1
): THREE.Group {
  const g = new THREE.Group();
  const rand = mulberry32(seed);
  const depth = 0.78;
  const sideThick = 0.14;

  // Backboard & outer frame
  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), woodMat);
  back.position.set(0, height / 2, -depth / 2);
  back.receiveShadow = true;
  g.add(back);

  for (const sx of [-width / 2 + sideThick / 2, 0, width / 2 - sideThick / 2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(sideThick, height, depth), woodMat);
    post.position.set(sx, height / 2, 0);
    if (sx !== 0) addInkOutline(post, 1.015);
    g.add(post);
  }

  // Crown & plinth cornices
  const crown = new THREE.Mesh(new THREE.BoxGeometry(width + 0.25, 0.28, depth + 0.14), woodMat);
  crown.position.set(0, height - 0.14, 0.04);
  addInkOutline(crown, 1.018);
  g.add(crown);

  const numTiers = Math.max(5, Math.round(height / 1.25));
  const tierH = (height - 0.4) / numTiers;
  const palette = [0x8b261d, 0x1e4e79, 0x2f6343, 0xb45309, 0x4c1d95, 0x92400e, 0x0f766e];
  const bookMats = palette.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 })
  );
  const scrollMat = new THREE.MeshStandardMaterial({ color: 0xf4e3c1, roughness: 0.82 });

  const shelfGeo = new THREE.BoxGeometry(width - 0.1, 0.08, depth);
  const unitBookGeo = new THREE.BoxGeometry(1, 1, 1);

  for (let t = 0; t < numTiers; t++) {
    const sy = 0.2 + t * tierH;
    const plank = new THREE.Mesh(shelfGeo, woodMat);
    plank.position.set(0, sy, 0);
    g.add(plank);

    // Fill left & right bays with dense colorful books & scrolls
    for (const bayCenter of [-width * 0.25, width * 0.25]) {
      const bayW = width * 0.44;
      let cursorX = bayCenter - bayW * 0.48;
      const maxX = bayCenter + bayW * 0.48;
      while (cursorX < maxX - 0.18) {
        if (rand() < 0.12) {
          // Horizontal scroll stack
          const r = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.34, 8), scrollMat);
          r.rotation.x = Math.PI / 2;
          r.position.set(cursorX + 0.1, sy + 0.11, 0.14);
          g.add(r);
          cursorX += 0.22;
        } else {
          const bw = 0.11 + rand() * 0.08;
          const bh = tierH * (0.58 + rand() * 0.26);
          const bd = 0.44 + rand() * 0.12;
          const bMesh = new THREE.Mesh(
            unitBookGeo,
            bookMats[Math.floor(rand() * bookMats.length)]
          );
          bMesh.scale.set(bw, bh, bd);
          bMesh.position.set(cursorX + bw * 0.5, sy + 0.04 + bh * 0.5, 0.08);
          bMesh.rotation.z = (rand() - 0.5) * 0.08;
          g.add(bMesh);
          cursorX += bw + 0.025 + rand() * 0.04;
        }
      }
    }
  }

  // Tall wooden library ladder leaning cleanly in front of shelf
  const ladderH = height * 0.84;
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(width * 0.22, 0, depth * 0.5 + 0.48);
  ladderGroup.rotation.x = -0.11;
  for (const lx of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, ladderH, 0.09), woodMat);
    rail.position.set(lx, ladderH / 2, 0);
    addInkOutline(rail, 1.03);
    ladderGroup.add(rail);
  }
  const rungCount = Math.floor(ladderH / 0.55);
  for (let r = 1; r <= rungCount; r++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.64, 8), woodMat);
    rung.rotation.z = Math.PI / 2;
    rung.position.y = r * 0.55;
    ladderGroup.add(rung);
  }
  g.add(ladderGroup);

  return g;
}

export interface SpeechBubbleCue {
  sp: THREE.Sprite;
  start: number;
  end: number;
  width?: number;
}

/**
 * Animates spring pop-in and smooth fade-out for comic speech bubble sprites.
 */
export function animateSpeechBubbles(cues: SpeechBubbleCue[], t: number): void {
  for (const b of cues) {
    const w = b.width ?? 1.85;
    const h = w * (320 / 768);
    const pop =
      springOut(t, b.start, 0.3) * (1 - THREE.MathUtils.smoothstep(t, b.end - 0.25, b.end));
    b.sp.visible = pop > 0.02;
    b.sp.scale.set(w * pop, h * pop, 1);
  }
}

/**
 * Safe GPU memory disposal for inactive scenes during FullEpisode rendering.
 * Keeps cached procedural CanvasTextures intact so cache entries stay valid.
 */
export function disposeScene(scene: THREE.Scene): void {
  scene.traverse((obj) => {
    const anyObj = obj as unknown as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (anyObj.geometry) {
      anyObj.geometry.dispose();
    }
    if (anyObj.material) {
      if (Array.isArray(anyObj.material)) {
        anyObj.material.forEach((m) => m.dispose());
      } else {
        anyObj.material.dispose();
      }
    }
  });
}
