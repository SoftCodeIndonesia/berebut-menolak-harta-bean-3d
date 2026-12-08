import * as THREE from 'three';
import { addInkOutline } from './outline';
import { createSoftParticleTexture, mulberry32 } from './textures';

/**
 * Smooth Campfire with rounded river stones (SphereGeometry, zero faceted edges),
 * crossed wood logs, flickering PointLight, soft layered flames, and silky white steam.
 */
export class CampfireSystem {
  public readonly root = new THREE.Group();
  public readonly light: THREE.PointLight;
  private readonly flameSprites: { sprite: THREE.Sprite; seed: number; offsetX: number; offsetZ: number; speed: number; baseScale: number }[] = [];
  private readonly steamSprites: { sprite: THREE.Sprite; seed: number; offsetX: number; offsetZ: number; speed: number }[] = [];
  private readonly logMats: THREE.MeshStandardMaterial[] = [];

  constructor(seed = 11) {
    const rand = mulberry32(seed);
    const particleTex = createSoftParticleTexture();

    // Ring of 9 smooth rounded river stones
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xa69c90,
      roughness: 0.86,
    });
    const stoneGeo = new THREE.SphereGeometry(0.18, 18, 14);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = 0.60 + (rand() - 0.5) * 0.05;
      const stone = new THREE.Mesh(stoneGeo, stoneMat);
      stone.scale.set(1.18 + rand() * 0.16, 0.68, 1.0 + rand() * 0.14);
      stone.position.set(Math.cos(a) * r, 0.085, Math.sin(a) * r);
      stone.rotation.y = rand() * Math.PI;
      stone.castShadow = true;
      stone.receiveShadow = true;
      addInkOutline(stone, 1.055);
      this.root.add(stone);
    }

    // Smooth crossed wooden logs
    const logGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.84, 16);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x633a1d, roughness: 0.88 });
      this.logMats.push(mat);
      const log = new THREE.Mesh(logGeo, mat);
      log.position.set((rand() - 0.5) * 0.08, 0.085 + i * 0.036, (rand() - 0.5) * 0.08);
      log.rotation.set(Math.PI / 2 + (rand() - 0.5) * 0.2, 0, i * 1.05 + 0.3);
      log.castShadow = true;
      addInkOutline(log, 1.055);
      this.root.add(log);
    }

    // Warm flickering fire PointLight
    this.light = new THREE.PointLight(0xff9233, 4.2, 14, 1.6);
    this.light.position.set(0, 0.65, 0);
    this.root.add(this.light);

    // 26 Soft Layered Flame Sprites (silky amber-orange gradient without harsh blowout)
    for (let i = 0; i < 26; i++) {
      const isCore = i < 8;
      const mat = new THREE.SpriteMaterial({
        map: particleTex,
        color: isCore ? 0xffe89e : i < 18 ? 0xff8a24 : 0xd93d08,
        transparent: true,
        opacity: isCore ? 0.68 : 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      this.root.add(sprite);
      this.flameSprites.push({
        sprite,
        seed: rand(),
        offsetX: (rand() - 0.5) * 0.30,
        offsetZ: (rand() - 0.5) * 0.30,
        speed: 0.82 + rand() * 0.55,
        baseScale: isCore ? 0.52 + rand() * 0.22 : 0.72 + rand() * 0.38,
      });
    }

    // 22 Silky White Steam / Extinguish Smoke Sprites
    for (let i = 0; i < 22; i++) {
      const mat = new THREE.SpriteMaterial({
        map: particleTex,
        color: 0xeef2f7,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      this.root.add(sprite);
      this.steamSprites.push({
        sprite,
        seed: rand(),
        offsetX: (rand() - 0.5) * 0.34,
        offsetZ: (rand() - 0.5) * 0.34,
        speed: 0.58 + rand() * 0.38,
      });
    }
  }

  public update(t: number, extinguish: number) {
    const ext = THREE.MathUtils.clamp(extinguish, 0, 1);
    const fireAlive = THREE.MathUtils.clamp(1 - ext * 1.4, 0, 1);

    for (const m of this.logMats) {
      m.color.setRGB(
        THREE.MathUtils.lerp(0.39, 0.08, ext),
        THREE.MathUtils.lerp(0.23, 0.08, ext),
        THREE.MathUtils.lerp(0.11, 0.08, ext)
      );
    }

    const flicker = 0.88 + Math.sin(t * 23) * 0.08 + Math.cos(t * 37) * 0.06;
    this.light.intensity = 4.4 * fireAlive * flicker;

    for (const f of this.flameSprites) {
      const life = (t * f.speed + f.seed) % 1;
      const h = life * 1.62 * (0.4 + 0.6 * fireAlive);
      const sway = Math.sin(t * 5.5 + f.seed * 12) * 0.07 * life;
      f.sprite.position.set(
        f.offsetX * (1 - life * 0.5) + sway,
        0.22 + h,
        f.offsetZ * (1 - life * 0.5)
      );
      const scale = f.baseScale * (1 - life * 0.65) * fireAlive;
      f.sprite.scale.set(scale * 0.76, scale * 1.38, 1);
      (f.sprite.material as THREE.SpriteMaterial).opacity =
        Math.sin(life * Math.PI) * 0.62 * fireAlive;
    }

    const steamStrength = THREE.MathUtils.smoothstep(ext, 0.15, 0.55);
    for (const s of this.steamSprites) {
      const life = (t * s.speed + s.seed) % 1;
      const y = 0.24 + life * 2.9;
      const sway = Math.sin(t * 2.8 + s.seed * 9) * 0.16 * life;
      s.sprite.position.set(s.offsetX + sway, y, s.offsetZ);
      const scale = (0.48 + life * 1.35) * steamStrength;
      s.sprite.scale.set(scale, scale * 1.12, 1);
      (s.sprite.material as THREE.SpriteMaterial).opacity =
        Math.sin(life * Math.PI) * 0.62 * steamStrength;
    }
  }
}

/**
 * Smooth translucent blue water stream pouring from bucket to campfire.
 */
export class WaterStreamSystem {
  public readonly root = new THREE.Group();
  private readonly droplets: { mesh: THREE.Mesh; offset: number; spreadX: number; spreadZ: number }[] = [];

  constructor() {
    const rand = mulberry32(88);
    const geo = new THREE.SphereGeometry(0.055, 12, 10);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x67ccff,
      emissive: 0x1d6ea8,
      emissiveIntensity: 0.22,
      roughness: 0.08,
      transparent: true,
      opacity: 0.78,
    });

    for (let i = 0; i < 32; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      this.root.add(mesh);
      this.droplets.push({
        mesh,
        offset: i / 32,
        spreadX: (rand() - 0.5) * 0.10,
        spreadZ: (rand() - 0.5) * 0.10,
      });
    }
  }

  public update(t: number, active: number, start: THREE.Vector3, end: THREE.Vector3) {
    const a = THREE.MathUtils.clamp(active, 0, 1);
    this.root.visible = a > 0.02;
    if (!this.root.visible) return;

    for (const d of this.droplets) {
      const u = (t * 2.5 + d.offset) % 1;
      const x = THREE.MathUtils.lerp(start.x, end.x, u) + d.spreadX * u;
      const z = THREE.MathUtils.lerp(start.z, end.z, u) + d.spreadZ * u;
      const y = THREE.MathUtils.lerp(start.y, end.y, u) + Math.sin(u * Math.PI) * 0.16 - u * u * 0.18;
      d.mesh.position.set(x, y, z);
      const s = (0.72 + Math.sin(u * Math.PI) * 0.55) * a;
      d.mesh.scale.set(s * 0.78, s * 1.45, s * 0.78);
    }
  }
}

/**
 * Rich, silky deck fire + billowing dark charcoal smoke + seawater explosion flare (Shots 2 & 3).
 */
export class DeckFireSystem {
  public readonly root = new THREE.Group();
  public readonly light: THREE.PointLight;
  private readonly flames: { sprite: THREE.Sprite; seed: number; x: number; z: number; speed: number; baseScale: number }[] = [];
  private readonly smokes: { sprite: THREE.Sprite; seed: number; x: number; z: number; speed: number }[] = [];
  private readonly splashDrops: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];

  constructor(width = 2.6, depth = 1.6, seed = 202) {
    const rand = mulberry32(seed);
    const tex = createSoftParticleTexture();

    this.light = new THREE.PointLight(0xff7e1f, 5.2, 22, 1.5);
    this.light.position.set(0, 1.4, 0);
    this.root.add(this.light);

    for (let i = 0; i < 42; i++) {
      const isCore = i < 12;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color: isCore ? 0xffe48c : i < 28 ? 0xff851a : 0xd93800,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      this.root.add(sprite);
      this.flames.push({
        sprite,
        seed: rand(),
        x: (rand() - 0.5) * width,
        z: (rand() - 0.5) * depth,
        speed: 0.72 + rand() * 0.55,
        baseScale: 0.95 + rand() * 0.85,
      });
    }

    for (let i = 0; i < 26; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color: 0x262321,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      this.root.add(sprite);
      this.smokes.push({
        sprite,
        seed: rand(),
        x: (rand() - 0.5) * width * 0.85,
        z: (rand() - 0.5) * depth * 0.85,
        speed: 0.42 + rand() * 0.32,
      });
    }

    const dropGeo = new THREE.SphereGeometry(0.075, 10, 8);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xcceeff, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 20; i++) {
      const mesh = new THREE.Mesh(dropGeo, dropMat);
      mesh.visible = false;
      this.root.add(mesh);
      const a = rand() * Math.PI * 2;
      this.splashDrops.push({
        mesh,
        vx: Math.cos(a) * (1.2 + rand() * 2.0),
        vy: 1.8 + rand() * 2.4,
        vz: Math.sin(a) * (1.2 + rand() * 2.0),
      });
    }
  }

  public update(t: number, flare = 0) {
    const f = THREE.MathUtils.clamp(flare, 0, 1);
    const boost = 1 + f * 1.35;
    this.light.intensity = (5.2 + Math.sin(t * 25) * 0.7) * boost;

    for (const fl of this.flames) {
      const life = (t * fl.speed * (1 + f * 0.45) + fl.seed) % 1;
      fl.sprite.position.set(
        fl.x * (1 + f * 0.4) + Math.sin(t * 5 + fl.seed * 10) * 0.14,
        0.28 + life * 2.75 * boost,
        fl.z * (1 + f * 0.4)
      );
      const s = fl.baseScale * (1 - life * 0.5) * boost;
      fl.sprite.scale.set(s * 0.82, s * 1.42, 1);
      (fl.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(life * Math.PI) * 0.52;
    }

    for (const sm of this.smokes) {
      const life = (t * sm.speed + sm.seed) % 1;
      sm.sprite.position.set(
        sm.x + Math.sin(t * 2 + sm.seed * 8) * 0.32 * life,
        1.7 + life * 5.0,
        sm.z
      );
      const s = (1.5 + life * 3.1) * (1 + f * 0.3);
      sm.sprite.scale.set(s, s, 1);
      (sm.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(life * Math.PI) * 0.56;
    }

    const showSplash = f > 0.02 && f < 0.65;
    for (const d of this.splashDrops) {
      d.mesh.visible = showSplash;
      if (showSplash) {
        const dt = f * 0.9;
        d.mesh.position.set(d.vx * dt, 0.5 + d.vy * dt - 4.2 * dt * dt, d.vz * dt);
      }
    }
  }
}

/**
 * Pressurized roaring golden Greek Fire flamethrower jet (Shot 3).
 */
export class FlamethrowerJetSystem {
  public readonly root = new THREE.Group();
  public readonly light: THREE.PointLight;
  private readonly particles: { sprite: THREE.Sprite; offset: number; jitterY: number; jitterZ: number; baseScale: number }[] = [];

  constructor(seed = 505) {
    const rand = mulberry32(seed);
    const tex = createSoftParticleTexture();

    this.light = new THREE.PointLight(0xffa030, 7.5, 34, 1.4);
    this.root.add(this.light);

    for (let i = 0; i < 56; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color: i % 3 === 0 ? 0xffefad : i % 3 === 1 ? 0xff9e2c : 0xe84d0e,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      this.root.add(sprite);
      this.particles.push({
        sprite,
        offset: i / 56,
        jitterY: (rand() - 0.5) * 0.72,
        jitterZ: (rand() - 0.5) * 0.72,
        baseScale: 0.7 + rand() * 0.65,
      });
    }
  }

  public update(t: number, start: THREE.Vector3, end: THREE.Vector3) {
    const mid = start.clone().lerp(end, 0.5);
    this.light.position.copy(mid);
    this.light.intensity = 7.5 + Math.sin(t * 32) * 1.2;

    for (const p of this.particles) {
      const u = (t * 2.2 + p.offset) % 1;
      const pos = start.clone().lerp(end, u);
      const spread = u * 1.2;
      pos.y += Math.sin(u * Math.PI) * 0.3 + p.jitterY * spread;
      pos.z += p.jitterZ * spread;
      p.sprite.position.copy(pos);

      const s = p.baseScale * (0.42 + u * 2.0);
      p.sprite.scale.set(s * 1.45, s * 0.9, 1);
      (p.sprite.material as THREE.SpriteMaterial).opacity =
        THREE.MathUtils.smoothstep(u, 0, 0.08) *
        (1 - THREE.MathUtils.smoothstep(u, 0.84, 1.0)) *
        0.58;
    }
  }
}
