import * as THREE from 'three';
import { addInkOutline } from './outline';
import {
  ArmorStyle,
  FaceExpression,
  createFaceTexture,
  createTorsoTexture,
} from './textures';

export type HeadgearType = 'hairCap' | 'byzantineHelmet' | 'turban' | 'none';

export interface BeanCharacterOptions {
  armor: ArmorStyle;
  headgear: HeadgearType;
  expression?: FaceExpression;
  withBucket?: boolean;
  castShadow?: boolean;
}

/**
 * High-smoothness 2-part Bean Character matching the exact Setau Kita silhouette:
 * - Plump smooth spherical cream-white head (32x24)
 * - Smooth oval armored/tunic torso (28 radial segments) right underneath
 * - Crisp dark ink outlines + articulated smooth stick limbs + modular headgear
 */
export class BeanCharacter {
  public readonly root = new THREE.Group();
  public readonly bodyGroup = new THREE.Group();
  public readonly headGroup = new THREE.Group();
  public readonly leftShoulder = new THREE.Group();
  public readonly rightShoulder = new THREE.Group();
  public readonly leftElbow = new THREE.Group();
  public readonly rightElbow = new THREE.Group();
  public readonly rightHandGroup = new THREE.Group();
  public readonly chestPropGroup = new THREE.Group();
  public readonly leftHip = new THREE.Group();
  public readonly rightHip = new THREE.Group();
  public readonly leftKnee = new THREE.Group();
  public readonly rightKnee = new THREE.Group();
  public readonly bucketGroup = new THREE.Group();

  private faceMesh: THREE.Mesh;

  constructor(opts: BeanCharacterOptions) {
    this.root.add(this.bodyGroup);

    // 1. Smooth Oval Armored/Tunic Torso (100% costume coverage, zero bleed!)
    const cast = opts.castShadow ?? true;
    const torsoGeo = new THREE.CapsuleGeometry(0.255, 0.36, 16, 28);
    const torsoMat = new THREE.MeshStandardMaterial({
      map: createTorsoTexture(opts.armor),
      roughness: 0.72,
      metalness: opts.armor === 'byzantineBlue' ? 0.14 : 0.04,
    });
    const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
    torsoMesh.position.y = 0.88;
    torsoMesh.rotation.y = -Math.PI / 2;
    torsoMesh.castShadow = cast;
    torsoMesh.receiveShadow = true;
    addInkOutline(torsoMesh, 1.042);
    this.bodyGroup.add(torsoMesh);

    this.chestPropGroup.position.set(0, 0.88, 0.36);
    this.bodyGroup.add(this.chestPropGroup);

    // 2. Smooth Plump Spherical Cream-White Head
    this.headGroup.position.set(0, 1.38, 0);
    this.bodyGroup.add(this.headGroup);

    const headGeo = new THREE.SphereGeometry(0.32, 32, 24);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xf6f1eb,
      roughness: 0.78,
      metalness: 0.0,
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.scale.set(1.0, 0.96, 0.98);
    headMesh.castShadow = cast;
    headMesh.receiveShadow = true;
    addInkOutline(headMesh, 1.04);
    this.headGroup.add(headMesh);

    // 3. Curved 2D Cartoon Face Decal hugging front (+Z) of head
    const faceGeo = new THREE.SphereGeometry(
      0.323,
      20,
      16,
      -Math.PI * 0.24,
      Math.PI * 0.48,
      Math.PI * 0.30,
      Math.PI * 0.44
    );
    faceGeo.rotateY(Math.PI / 2);
    const faceMat = new THREE.MeshBasicMaterial({
      map: createFaceTexture(opts.expression ?? 'neutral'),
      transparent: true,
      depthWrite: false,
    });
    this.faceMesh = new THREE.Mesh(faceGeo, faceMat);
    this.faceMesh.scale.set(1.0, 0.96, 0.98);
    this.headGroup.add(this.faceMesh);

    // 4. Modular Smooth Headgear
    this.buildHeadgear(opts.headgear);

    // 5. Smooth Articulated Black Stick-Figure Limbs (12-segment tubes)
    const limbMat = new THREE.MeshStandardMaterial({
      color: 0x141414,
      roughness: 0.85,
      metalness: 0.0,
    });
    const armGeo = new THREE.CylinderGeometry(0.023, 0.023, 0.28, 12);
    const legGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.28, 12);
    const jointGeo = new THREE.SphereGeometry(0.026, 12, 10);
    const handGeo = new THREE.SphereGeometry(0.036, 12, 10);

    // Left Arm
    this.leftShoulder.position.set(-0.245, 1.02, 0.0);
    const lUpperArm = new THREE.Mesh(armGeo, limbMat);
    lUpperArm.position.y = -0.14;
    lUpperArm.castShadow = cast;
    this.leftShoulder.add(lUpperArm);
    this.leftElbow.position.set(0, -0.28, 0);
    this.leftElbow.add(new THREE.Mesh(jointGeo, limbMat));
    const lForeArm = new THREE.Mesh(armGeo, limbMat);
    lForeArm.position.y = -0.14;
    lForeArm.castShadow = cast;
    this.leftElbow.add(lForeArm);
    const lHand = new THREE.Mesh(handGeo, limbMat);
    lHand.position.y = -0.28;
    this.leftElbow.add(lHand);
    this.leftShoulder.add(this.leftElbow);
    this.bodyGroup.add(this.leftShoulder);

    // Right Arm
    this.rightShoulder.position.set(0.245, 1.02, 0.0);
    const rUpperArm = new THREE.Mesh(armGeo, limbMat);
    rUpperArm.position.y = -0.14;
    rUpperArm.castShadow = cast;
    this.rightShoulder.add(rUpperArm);
    this.rightElbow.position.set(0, -0.28, 0);
    this.rightElbow.add(new THREE.Mesh(jointGeo, limbMat));
    const rForeArm = new THREE.Mesh(armGeo, limbMat);
    rForeArm.position.y = -0.14;
    rForeArm.castShadow = cast;
    this.rightElbow.add(rForeArm);
    const rHand = new THREE.Mesh(handGeo, limbMat);
    rHand.position.y = -0.28;
    this.rightHandGroup.position.set(0, -0.28, 0);
    this.rightElbow.add(rHand, this.rightHandGroup);
    this.rightShoulder.add(this.rightElbow);
    this.bodyGroup.add(this.rightShoulder);

    // Left Leg
    this.leftHip.position.set(-0.10, 0.54, 0);
    const lThigh = new THREE.Mesh(legGeo, limbMat);
    lThigh.position.y = -0.14;
    lThigh.castShadow = cast;
    this.leftHip.add(lThigh);
    this.leftKnee.position.set(0, -0.28, 0);
    this.leftKnee.add(new THREE.Mesh(jointGeo, limbMat));
    const lShin = new THREE.Mesh(legGeo, limbMat);
    lShin.position.y = -0.14;
    lShin.castShadow = cast;
    this.leftKnee.add(lShin);
    const lFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.06, 6, 10), limbMat);
    lFoot.rotation.x = Math.PI / 2;
    lFoot.position.set(0, -0.27, 0.035);
    this.leftKnee.add(lFoot);
    this.leftHip.add(this.leftKnee);
    this.bodyGroup.add(this.leftHip);

    // Right Leg
    this.rightHip.position.set(0.10, 0.54, 0);
    const rThigh = new THREE.Mesh(legGeo, limbMat);
    rThigh.position.y = -0.14;
    rThigh.castShadow = cast;
    this.rightHip.add(rThigh);
    this.rightKnee.position.set(0, -0.28, 0);
    this.rightKnee.add(new THREE.Mesh(jointGeo, limbMat));
    const rShin = new THREE.Mesh(legGeo, limbMat);
    rShin.position.y = -0.14;
    rShin.castShadow = cast;
    this.rightKnee.add(rShin);
    const rFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.06, 6, 10), limbMat);
    rFoot.rotation.x = Math.PI / 2;
    rFoot.position.set(0, -0.27, 0.035);
    this.rightKnee.add(rFoot);
    this.rightHip.add(this.rightKnee);
    this.bodyGroup.add(this.rightHip);

    // 6. Optional Wooden Bucket
    if (opts.withBucket) {
      this.buildBucket();
      this.bodyGroup.add(this.bucketGroup);
    }
  }

  private buildHeadgear(type: HeadgearType) {
    if (type === 'hairCap') {
      const hairGeo = new THREE.SphereGeometry(
        0.334,
        28,
        18,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.44
      );
      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x3b2314,
        roughness: 0.85,
      });
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.set(0, 0.02, -0.01);
      hair.castShadow = true;
      addInkOutline(hair, 1.04);
      this.headGroup.add(hair);
    } else if (type === 'byzantineHelmet') {
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0x8994a3,
        roughness: 0.28,
        metalness: 0.78,
      });
      const darkSkirtMat = new THREE.MeshStandardMaterial({
        color: 0x22252d,
        roughness: 0.75,
        metalness: 0.25,
        side: THREE.DoubleSide,
      });

      // Smooth conical-domed steel helmet
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
        metalMat
      );
      dome.position.set(0, 0.04, 0);
      dome.castShadow = true;
      addInkOutline(dome, 1.038);
      this.headGroup.add(dome);

      // Sleek top spike
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 14), metalMat);
      spike.position.set(0, 0.44, 0);
      addInkOutline(spike, 1.07);
      this.headGroup.add(spike);

      // Polished brow rim
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.338, 0.022, 10, 28), metalMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.05, 0);
      this.headGroup.add(rim);

      // Dark curved hair/aventail framing sides & back of white face cleanly
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.335, 0.365, 0.24, 24, 1, true, Math.PI * 0.34, Math.PI * 1.32),
        darkSkirtMat
      );
      skirt.position.set(0, -0.06, -0.01);
      this.headGroup.add(skirt);
    } else if (type === 'turban') {
      const clothMat = new THREE.MeshStandardMaterial({
        color: 0xf4efe8,
        roughness: 0.82,
      });
      const topWrap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 18), clothMat);
      topWrap.scale.set(1.08, 0.68, 1.08);
      topWrap.position.set(0, 0.20, 0);
      topWrap.castShadow = true;
      addInkOutline(topWrap, 1.04);
      this.headGroup.add(topWrap);

      const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.088, 14, 26), clothMat);
      rimBand.rotation.x = Math.PI / 2;
      rimBand.position.set(0, 0.13, 0);
      addInkOutline(rimBand, 1.045);
      this.headGroup.add(rimBand);
    }
  }

  private buildBucket() {
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x915725,
      roughness: 0.78,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x2a2a2e,
      roughness: 0.42,
      metalness: 0.72,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x56b9f5,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.135, 0.30, 20), woodMat);
    body.castShadow = true;
    addInkOutline(body, 1.055);
    this.bucketGroup.add(body);

    const bandTop = new THREE.Mesh(new THREE.TorusGeometry(0.174, 0.012, 10, 24), ironMat);
    bandTop.rotation.x = Math.PI / 2;
    bandTop.position.y = 0.09;
    this.bucketGroup.add(bandTop);

    const bandBot = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.012, 10, 24), ironMat);
    bandBot.rotation.x = Math.PI / 2;
    bandBot.position.y = -0.07;
    this.bucketGroup.add(bandBot);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.175, 0.012, 10, 20, Math.PI),
      ironMat
    );
    handle.position.y = 0.14;
    this.bucketGroup.add(handle);

    const water = new THREE.Mesh(new THREE.CircleGeometry(0.165, 20), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.11;
    this.bucketGroup.add(water);

    this.bucketGroup.position.set(0.0, 0.76, 0.46);
  }

  public setExpression(expression: FaceExpression) {
    const mat = this.faceMesh.material as THREE.MeshBasicMaterial;
    mat.map = createFaceTexture(expression);
    mat.needsUpdate = true;
  }

  public setIdle(t: number, phase = 0) {
    this.bodyGroup.position.y = Math.sin(t * 2.5 + phase) * 0.012;
    this.bodyGroup.rotation.x = 0;
    this.leftShoulder.rotation.set(0.1, 0, 0.16);
    this.rightShoulder.rotation.set(0.1, 0, -0.16);
    this.leftElbow.rotation.set(-0.2, 0, 0);
    this.rightElbow.rotation.set(-0.2, 0, 0);
    this.leftHip.rotation.set(0, 0, 0);
    this.rightHip.rotation.set(0, 0, 0);
    this.leftKnee.rotation.set(0, 0, 0);
    this.rightKnee.rotation.set(0, 0, 0);
  }

  public setWalk(t: number, speed = 7.2) {
    const s = Math.sin(t * speed);
    const c = Math.cos(t * speed);
    this.bodyGroup.position.y = Math.abs(c) * 0.04;
    this.bodyGroup.rotation.x = 0.04;

    this.leftHip.rotation.x = s * 0.52;
    this.rightHip.rotation.x = -s * 0.52;
    this.leftKnee.rotation.x = Math.max(0, -s * 0.52);
    this.rightKnee.rotation.x = Math.max(0, s * 0.52);

    this.leftShoulder.rotation.set(-s * 0.34, 0, 0.14);
    this.rightShoulder.rotation.set(s * 0.34, 0, -0.14);
    this.leftElbow.rotation.set(-0.28, 0, 0);
    this.rightElbow.rotation.set(-0.28, 0, 0);
  }

  public setPourBucket(pourProgress: number, walkT = 0, isWalking = false) {
    const p = THREE.MathUtils.clamp(pourProgress, 0, 1);

    if (isWalking) {
      this.setWalk(walkT, 7.2);
      this.rightShoulder.rotation.set(-0.32, 0, -0.12);
      this.rightElbow.rotation.set(-0.42, 0, 0);
      this.bucketGroup.position.set(0.26, 0.66 + Math.abs(Math.cos(walkT * 7.2)) * 0.035, 0.34);
      this.bucketGroup.rotation.set(0.06, 0, 0);
      return;
    }

    this.bodyGroup.position.y = 0;
    this.bodyGroup.rotation.x = p * 0.14;
    this.leftHip.rotation.set(-p * 0.14, 0, 0);
    this.rightHip.rotation.set(-p * 0.14, 0, 0);
    this.leftKnee.rotation.set(0.08, 0, 0);
    this.rightKnee.rotation.set(0.08, 0, 0);

    const lift = -0.52 - p * 0.62;
    this.leftShoulder.rotation.set(lift, 0.24, 0.08);
    this.rightShoulder.rotation.set(lift, -0.24, -0.08);
    this.leftElbow.rotation.set(-0.42 + p * 0.22, 0, 0);
    this.rightElbow.rotation.set(-0.42 + p * 0.22, 0, 0);

    this.bucketGroup.position.set(0, 0.76 + p * 0.24, 0.44 + p * 0.18);
    this.bucketGroup.rotation.set(p * 1.9, 0, 0);
  }

  public setRow(t: number, phase = 0) {
    const s = Math.sin(t * 3.8 + phase);
    this.bodyGroup.rotation.x = 0.12 + s * 0.22;
    this.leftShoulder.rotation.set(-0.85 + s * 0.35, 0.2, 0.1);
    this.rightShoulder.rotation.set(-0.85 + s * 0.35, -0.2, -0.1);
    this.leftElbow.rotation.set(-0.4, 0, 0);
    this.rightElbow.rotation.set(-0.4, 0, 0);
    this.leftHip.rotation.set(-0.9, 0, 0);
    this.rightHip.rotation.set(-0.9, 0, 0);
    this.leftKnee.rotation.set(0.9, 0, 0);
    this.rightKnee.rotation.set(0.9, 0, 0);
  }

  public setPanic(t: number, phase = 0) {
    const s = Math.sin(t * 14 + phase);
    this.bodyGroup.position.y = Math.abs(s) * 0.07;
    this.bodyGroup.rotation.z = s * 0.07;
    this.leftShoulder.rotation.set(-2.15 + s * 0.38, 0, 0.42);
    this.rightShoulder.rotation.set(-2.15 - s * 0.38, 0, -0.42);
    this.leftElbow.rotation.set(-0.35, 0, 0);
    this.rightElbow.rotation.set(-0.35, 0, 0);
    this.leftHip.rotation.set(s * 0.26, 0, 0);
    this.rightHip.rotation.set(-s * 0.26, 0, 0);
  }

  /**
   * Walking gait while actively turning head to scan bookshelves/surroundings.
   */
  public setWalkLook(t: number, lookYaw = 0, scanArm = 0, speed = 6.2) {
    this.setWalk(t, speed);
    this.headGroup.rotation.y = lookYaw;
    this.headGroup.rotation.z = Math.sin(t * 2.1) * 0.05;
    if (scanArm > 0.01) {
      const a = THREE.MathUtils.clamp(scanArm, 0, 1);
      this.rightShoulder.rotation.set(-0.78 * a, -0.22 * a, -0.18 * a);
      this.rightElbow.rotation.set(-0.72 * a, 0, 0);
    }
  }

  /**
   * Realistic seated pose on a stool/chair (seatTopY ~ 0.42 when root.position.y = -0.02).
   * Zero clipping: thighs extend forward, shins drop straight down.
   */
  public setSit(t: number, phase = 0) {
    const breath = Math.sin(t * 2.3 + phase) * 0.008;
    this.bodyGroup.position.y = -0.06 + breath;
    this.bodyGroup.rotation.x = 0.03;
    this.bodyGroup.rotation.z = 0;

    this.leftHip.rotation.set(-Math.PI * 0.48, 0.06, 0);
    this.rightHip.rotation.set(-Math.PI * 0.48, -0.06, 0);
    this.leftKnee.rotation.set(Math.PI * 0.48, 0, 0);
    this.rightKnee.rotation.set(Math.PI * 0.48, 0, 0);

    this.leftShoulder.rotation.set(-0.22, 0.12, 0.14);
    this.rightShoulder.rotation.set(-0.22, -0.12, -0.14);
    this.leftElbow.rotation.set(-0.35, 0, 0);
    this.rightElbow.rotation.set(-0.35, 0, 0);
  }

  /**
   * Seated writing pose: left hand steadies scroll, right hand writes with reed pen above desk.
   */
  public setSitWrite(t: number, phase = 0) {
    this.setSit(t, phase);
    this.bodyGroup.rotation.x = 0.14;
    this.headGroup.rotation.x = 0.22;
    this.headGroup.rotation.y = Math.sin(t * 2.2 + phase) * 0.06;

    this.leftShoulder.rotation.set(-0.72, 0.25, 0.12);
    this.leftElbow.rotation.set(-0.55, 0, 0);

    this.rightShoulder.rotation.set(
      -0.78 + Math.sin(t * 9 + phase) * 0.03,
      -0.18 + Math.sin(t * 7 + phase) * 0.10,
      -0.10
    );
    this.rightElbow.rotation.set(-0.62, 0, Math.cos(t * 7 + phase) * 0.06);
  }

  /**
   * Standing relaxed pose holding a smartphone cleanly in front of chest.
   */
  public setHoldPhone(t: number, phase = 0) {
    this.setIdle(t, phase);
    this.headGroup.rotation.x = 0.24;
    this.headGroup.rotation.y = Math.sin(t * 1.8 + phase) * 0.04;

    this.leftShoulder.rotation.set(-0.82, 0.34, 0.14);
    this.leftElbow.rotation.set(-0.78, 0, 0);

    const tap = Math.sin(t * 10 + phase) * 0.03;
    this.rightShoulder.rotation.set(-0.82 + tap, -0.34, -0.14);
    this.rightElbow.rotation.set(-0.78 - tap, 0, 0);
  }

  /**
   * Assertive pointing gesture toward a target (Ref Image 4).
   */
  public setPoint(t: number, targetSide = 1, phase = 0) {
    this.setIdle(t, phase);
    this.bodyGroup.rotation.x = 0.1;
    this.headGroup.rotation.y = targetSide * 0.18;
    this.headGroup.rotation.x = 0.04;

    this.leftShoulder.rotation.set(-0.22, 0.15, 0.2);
    this.leftElbow.rotation.set(-0.45, 0, 0);

    const pulse = Math.sin(t * 7 + phase) * 0.06;
    this.rightShoulder.rotation.set(-1.45 + pulse, targetSide * 0.25, -0.15);
    this.rightElbow.rotation.set(-0.12, 0, 0);
  }

  /**
   * Open-armed welcoming/explaining gesture with rhythmic head nods.
   */
  public setExplain(t: number, phase = 0) {
    this.setIdle(t, phase);
    const wave = Math.sin(t * 5.5 + phase);
    this.bodyGroup.position.y = Math.abs(wave) * 0.02;
    this.headGroup.rotation.x = Math.sin(t * 4.2 + phase) * 0.08;
    this.headGroup.rotation.y = Math.cos(t * 2.4 + phase) * 0.14;

    this.leftShoulder.rotation.set(-0.85 + wave * 0.18, 0.35, 0.42);
    this.rightShoulder.rotation.set(-0.85 - wave * 0.18, -0.35, -0.42);
    this.leftElbow.rotation.set(-0.62, 0, 0);
    this.rightElbow.rotation.set(-0.62, 0, 0);
  }

  /**
   * Perplexed shrug with raised forearms and tilted head.
   */
  public setShrug(t: number, phase = 0) {
    this.setIdle(t, phase);
    const lift = Math.sin(t * 4.5 + phase) * 0.06;
    this.headGroup.rotation.z = 0.14;
    this.headGroup.rotation.y = Math.sin(t * 2.5 + phase) * 0.12;

    this.leftShoulder.rotation.set(-0.62 + lift, -0.15, 0.62);
    this.rightShoulder.rotation.set(-0.62 + lift, 0.15, -0.62);
    this.leftElbow.rotation.set(-1.15, 0, 0);
    this.rightElbow.rotation.set(-1.15, 0, 0);
  }

  /**
   * Exasperated / dramatic hands-up reaction (Ref Image 2 surrounding guards).
   */
  public setThrowHandsUp(t: number, phase = 0) {
    const s = Math.sin(t * 8 + phase);
    this.bodyGroup.position.y = Math.abs(s) * 0.035;
    this.bodyGroup.rotation.z = s * 0.04;
    this.headGroup.rotation.x = -0.12;
    this.headGroup.rotation.y = Math.cos(t * 5 + phase) * 0.18;

    this.leftShoulder.rotation.set(-2.35 + s * 0.22, 0.18, 0.42);
    this.rightShoulder.rotation.set(-2.35 - s * 0.22, -0.18, -0.42);
    this.leftElbow.rotation.set(-0.28, 0, 0);
    this.rightElbow.rotation.set(-0.28, 0, 0);
    this.leftHip.rotation.set(0.08, 0, 0);
    this.rightHip.rotation.set(-0.08, 0, 0);
  }

  /**
   * Attentive forward lean inspecting an object on a table (zero clipping).
   */
  public setInspectLean(t: number, phase = 0) {
    this.setIdle(t, phase);
    this.bodyGroup.rotation.x = 0.22;
    this.headGroup.rotation.x = 0.26;
    this.headGroup.rotation.y = Math.sin(t * 2.5 + phase) * 0.12;

    this.leftShoulder.rotation.set(-0.62, 0.22, 0.18);
    this.rightShoulder.rotation.set(-0.62, -0.22, -0.18);
    this.leftElbow.rotation.set(-0.48, 0, 0);
    this.rightElbow.rotation.set(-0.48, 0, 0);
  }

  /**
   * Lively conversational gesturing with alternating hand waves and head nods.
   */
  public setTalk(t: number, phase = 0) {
    this.setIdle(t, phase);
    const w = Math.sin(t * 6.5 + phase);
    this.headGroup.rotation.y = Math.sin(t * 2.8 + phase) * 0.18;
    this.headGroup.rotation.x = Math.cos(t * 4.5 + phase) * 0.08;

    this.leftShoulder.rotation.set(-0.62 + w * 0.22, 0.26, 0.25);
    this.rightShoulder.rotation.set(-0.78 - w * 0.26, -0.26, -0.25);
    this.leftElbow.rotation.set(-0.65, 0, 0);
    this.rightElbow.rotation.set(-0.72 + w * 0.15, 0, 0);
  }

  /**
   * Standing reading pose holding an open book or scroll in chestPropGroup.
   */
  public setHoldRead(t: number, phase = 0) {
    this.setIdle(t, phase);
    this.headGroup.rotation.x = 0.22 + Math.sin(t * 2.1 + phase) * 0.04;
    this.headGroup.rotation.y = Math.sin(t * 1.9 + phase) * 0.12;
    this.leftShoulder.rotation.set(-0.74, 0.34, 0.16);
    this.rightShoulder.rotation.set(-0.74, -0.34, -0.16);
    this.leftElbow.rotation.set(-0.82, 0, 0);
    this.rightElbow.rotation.set(-0.82, 0, 0);
  }

  /**
   * Walking pose cradling a stack of books in chestPropGroup.
   */
  public setCarryWalk(t: number, phase = 0, speed = 4.2) {
    const s = Math.sin(t * speed + phase);
    const c = Math.cos(t * speed + phase);
    this.bodyGroup.position.y = Math.abs(c) * 0.032;
    this.bodyGroup.rotation.x = 0.04;
    this.bodyGroup.rotation.z = s * 0.025;
    this.headGroup.rotation.y = Math.sin(t * 1.8 + phase) * 0.10;
    this.headGroup.rotation.x = 0.06;

    this.leftHip.rotation.set(s * 0.48, 0, 0);
    this.rightHip.rotation.set(-s * 0.48, 0, 0);
    this.leftKnee.rotation.set(Math.max(0, -c) * 0.48, 0, 0);
    this.rightKnee.rotation.set(Math.max(0, c) * 0.48, 0, 0);

    this.leftShoulder.rotation.set(-0.82, 0.36, 0.14);
    this.rightShoulder.rotation.set(-0.82, -0.36, -0.14);
    this.leftElbow.rotation.set(-0.78, 0, 0);
    this.rightElbow.rotation.set(-0.78, 0, 0);
  }

  /**
   * Energetic tug-of-war / fighting over treasure pose (pulling backward with braced knees).
   */
  public setTugOfWar(t: number, phase = 0) {
    const tug = Math.sin(t * 9.5 + phase);
    this.bodyGroup.position.y = -0.06 + Math.abs(tug) * 0.03;
    this.bodyGroup.rotation.x = -0.24 - tug * 0.12;
    this.bodyGroup.rotation.z = Math.cos(t * 4.5 + phase) * 0.06;
    this.headGroup.rotation.x = 0.16;
    this.headGroup.rotation.y = tug * 0.14;

    this.leftHip.rotation.set(-0.32, 0, 0);
    this.rightHip.rotation.set(0.28, 0, 0);
    this.leftKnee.rotation.set(0.45, 0, 0);
    this.rightKnee.rotation.set(0.32, 0, 0);

    // Both arms reaching forward yanking back and forth
    this.leftShoulder.rotation.set(-1.35 + tug * 0.22, 0.25, 0.1);
    this.rightShoulder.rotation.set(-1.35 + tug * 0.22, -0.25, -0.1);
    this.leftElbow.rotation.set(-0.35 - tug * 0.2, 0, 0);
    this.rightElbow.rotation.set(-0.35 - tug * 0.2, 0, 0);
  }

  /**
   * Expressive digging pose: lifts shovel high and plunges down into earth pit!
   */
  public setDigAction(t: number, phase = 0) {
    const cycle = ((t * 1.45 + phase) % 1 + 1) % 1;
    // 0..0.45 lift up, 0.45..0.68 fast plunge down, 0.68..1.0 recover
    let strike = 0;
    if (cycle < 0.45) {
      strike = -Math.sin((cycle / 0.45) * (Math.PI / 2)); // -1 (raised high)
    } else if (cycle < 0.68) {
      const u = (cycle - 0.45) / 0.23;
      strike = -1 + 2 * (u * u); // fast downward strike to +1
    } else {
      const u = (cycle - 0.68) / 0.32;
      strike = 1 - u; // return to 0
    }

    this.bodyGroup.position.y = -0.05 - Math.max(0, strike) * 0.08;
    this.bodyGroup.rotation.x = 0.16 + strike * 0.24;
    this.bodyGroup.rotation.z = 0;
    this.headGroup.rotation.x = 0.22 + strike * 0.14;
    this.headGroup.rotation.y = 0;

    this.leftHip.rotation.set(-0.22, 0, 0);
    this.rightHip.rotation.set(0.24, 0, 0);
    this.leftKnee.rotation.set(0.38, 0, 0);
    this.rightKnee.rotation.set(0.34, 0, 0);

    this.rightShoulder.rotation.set(-1.15 + strike * 0.85, -0.18, -0.1);
    this.rightElbow.rotation.set(-0.42 + strike * 0.25, 0, 0);
    this.leftShoulder.rotation.set(-0.95 + strike * 0.55, 0.26, 0.12);
    this.leftElbow.rotation.set(-0.55, 0, 0);
  }

  /**
   * Dramatic shock recoil (Reference 2 & 3 style: leans back, knees bend, hands fly up!).
   */
  public setShockRecoil(t: number, phase = 0) {
    const tremble = Math.sin(t * 24 + phase) * 0.025;
    this.bodyGroup.position.y = -0.07;
    this.bodyGroup.rotation.x = -0.22;
    this.bodyGroup.rotation.z = tremble;
    this.headGroup.rotation.x = -0.12;
    this.headGroup.rotation.y = Math.sin(t * 8 + phase) * 0.12;
    this.headGroup.rotation.z = tremble * 1.4;

    this.leftHip.rotation.set(-0.34, 0, 0);
    this.rightHip.rotation.set(-0.26, 0, 0);
    this.leftKnee.rotation.set(0.55, 0, 0);
    this.rightKnee.rotation.set(0.48, 0, 0);

    this.leftShoulder.rotation.set(-1.65, 0.35, 0.55);
    this.rightShoulder.rotation.set(-1.65, -0.35, -0.55);
    this.leftElbow.rotation.set(-0.95, 0, 0);
    this.rightElbow.rotation.set(-0.95, 0, 0);
  }

  /**
   * Active refusal push: shakes head "NO!", leans back, pushes both palms outward!
   */
  public setRefusePush(t: number, phase = 0) {
    const push = Math.sin(t * 5.2 + phase);
    this.bodyGroup.position.y = -0.05;
    this.bodyGroup.rotation.x = -0.16 - push * 0.06;
    this.bodyGroup.rotation.z = Math.sin(t * 4.0 + phase) * 0.04;
    this.headGroup.rotation.y = Math.sin(t * 10.5 + phase) * 0.32;
    this.headGroup.rotation.x = -0.04;

    this.leftHip.rotation.set(-0.24, 0, 0);
    this.rightHip.rotation.set(-0.18, 0, 0);
    this.leftKnee.rotation.set(0.38, 0, 0);
    this.rightKnee.rotation.set(0.32, 0, 0);

    this.leftShoulder.rotation.set(-1.32 + push * 0.22, 0.18, 0.25);
    this.rightShoulder.rotation.set(-1.32 + push * 0.22, -0.18, -0.25);
    this.leftElbow.rotation.set(-0.28 - push * 0.18, 0, 0);
    this.rightElbow.rotation.set(-0.28 - push * 0.18, 0, 0);
  }

  /**
   * Reference 1 energetic determined stride while cradling a heavy prop in chestPropGroup!
   */
  public setCarryStride(t: number, phase = 0, speed = 7.2) {
    const s = Math.sin(t * speed + phase);
    const c = Math.cos(t * speed + phase);
    this.bodyGroup.position.y = Math.abs(c) * 0.055;
    this.bodyGroup.rotation.x = 0.16;
    this.bodyGroup.rotation.z = s * 0.045;
    this.headGroup.rotation.y = Math.sin(t * 2.2 + phase) * 0.08;
    this.headGroup.rotation.x = -0.06;

    this.leftHip.rotation.set(s * 0.62, 0, 0);
    this.rightHip.rotation.set(-s * 0.62, 0, 0);
    this.leftKnee.rotation.set(Math.max(0, -c) * 0.68, 0, 0);
    this.rightKnee.rotation.set(Math.max(0, c) * 0.68, 0, 0);

    // Arms firmly hugging chestPropGroup
    this.leftShoulder.rotation.set(-0.92, 0.42, 0.12);
    this.rightShoulder.rotation.set(-0.92, -0.42, -0.12);
    this.leftElbow.rotation.set(-0.88, 0, 0);
    this.rightElbow.rotation.set(-0.88, 0, 0);
  }

  /**
   * Wise arbiter inquisitive question pose: head tilted, leaning gently, one hand raised palm-up!
   */
  public setAskQuestion(t: number, phase = 0) {
    this.setIdle(t, phase);
    const w = Math.sin(t * 3.8 + phase);
    this.bodyGroup.rotation.x = 0.08;
    this.headGroup.rotation.z = 0.13 + w * 0.04;
    this.headGroup.rotation.y = Math.sin(t * 1.9 + phase) * 0.18;

    this.rightShoulder.rotation.set(-1.18 + w * 0.14, -0.32, -0.42);
    this.rightElbow.rotation.set(-0.55, 0, 0);
    this.leftShoulder.rotation.set(-0.55, 0.35, 0.22);
    this.leftElbow.rotation.set(-0.95, 0, 0);
  }

  /**
   * Attentive listening pose: one hand near chin/beard, gentle thoughtful head nodding.
   */
  public setListenNod(t: number, phase = 0) {
    this.setIdle(t, phase);
    this.bodyGroup.rotation.x = 0.06;
    this.headGroup.rotation.x = 0.08 + Math.sin(t * 3.2 + phase) * 0.10;
    this.headGroup.rotation.y = Math.sin(t * 1.4 + phase) * 0.16;

    // Right hand resting thoughtfully near chin
    this.rightShoulder.rotation.set(-1.05, -0.38, -0.22);
    this.rightElbow.rotation.set(-1.25, 0, 0);
    this.leftShoulder.rotation.set(-0.35, 0.2, 0.18);
    this.leftElbow.rotation.set(-0.55, 0, 0);
  }

  /**
   * Confused reaction when asked an unexpected question: looks sideways at partner, palms up shrug!
   */
  public setConfusedReact(t: number, lookSide = 1, phase = 0) {
    this.setIdle(t, phase);
    const w = Math.sin(t * 3.0 + phase);
    this.bodyGroup.rotation.x = -0.05;
    this.headGroup.rotation.y = lookSide * (0.28 + w * 0.12);
    this.headGroup.rotation.z = -lookSide * 0.14;

    this.leftShoulder.rotation.set(-0.72, 0.28, 0.48);
    this.rightShoulder.rotation.set(-0.72, -0.28, -0.48);
    this.leftElbow.rotation.set(-0.78, 0, 0);
    this.rightElbow.rotation.set(-0.78, 0, 0);
  }

  /**
   * Proud answering gesture: one hand on chest, other hand gesturing openly toward child!
   */
  public setProudAnswer(t: number, childSide = -1, phase = 0) {
    this.setIdle(t, phase);
    const w = Math.sin(t * 5.2 + phase);
    this.bodyGroup.rotation.x = 0.06;
    this.headGroup.rotation.x = -0.04 + Math.sin(t * 6.0 + phase) * 0.07;
    this.headGroup.rotation.y = childSide * 0.16;

    if (childSide < 0) {
      // Right hand proudly on chest, left arm presenting child on left
      this.rightShoulder.rotation.set(-0.85, -0.52, -0.18);
      this.rightElbow.rotation.set(-1.18, 0, 0);
      this.leftShoulder.rotation.set(-1.05 + w * 0.12, 0.45, 0.55);
      this.leftElbow.rotation.set(-0.35, 0, 0);
    } else {
      // Left hand proudly on chest, right arm presenting child on right
      this.leftShoulder.rotation.set(-0.85, 0.52, 0.18);
      this.leftElbow.rotation.set(-1.18, 0, 0);
      this.rightShoulder.rotation.set(-1.05 + w * 0.12, -0.45, -0.55);
      this.rightElbow.rotation.set(-0.35, 0, 0);
    }
  }

  /**
   * Cheerful waving gesture for the children stepping forward!
   */
  public setCheerfulWave(t: number, phase = 0) {
    this.setIdle(t, phase);
    const wave = Math.sin(t * 9.5 + phase);
    this.bodyGroup.position.y = Math.abs(Math.sin(t * 4.8 + phase)) * 0.04;
    this.headGroup.rotation.z = wave * 0.08;
    this.rightShoulder.rotation.set(-2.35, -0.2, -0.35 + wave * 0.28);
    this.rightElbow.rotation.set(-0.45 + wave * 0.2, 0, 0);
    this.leftShoulder.rotation.set(-0.25, 0.1, 0.18);
    this.leftElbow.rotation.set(-0.35, 0, 0);
  }

  /**
   * Reaching upward toward a high bookshelf while inspecting volumes.
   */
  public setBrowseShelf(t: number, phase = 0) {
    this.setIdle(t, phase);
    this.headGroup.rotation.x = -0.22 + Math.sin(t * 1.8 + phase) * 0.05;
    this.headGroup.rotation.y = Math.sin(t * 1.5 + phase) * 0.18;
    this.leftShoulder.rotation.set(-0.55, 0.25, 0.15);
    this.leftElbow.rotation.set(-0.75, 0, 0);
    this.rightShoulder.rotation.set(-2.05 + Math.sin(t * 2.4 + phase) * 0.16, -0.18, -0.12);
    this.rightElbow.rotation.set(-0.32, 0, 0);
  }

  /**
   * Extending forearms forward to pass a book, scroll, or dinar pouch.
   */
  public setHandOver(t: number, phase = 0) {
    this.setIdle(t, phase);
    const pulse = Math.sin(t * 4.5 + phase) * 0.06;
    this.bodyGroup.rotation.x = 0.14;
    this.headGroup.rotation.x = 0.08;
    this.leftShoulder.rotation.set(-0.95 + pulse, 0.28, 0.12);
    this.rightShoulder.rotation.set(-0.95 + pulse, -0.28, -0.12);
    this.leftElbow.rotation.set(-0.42, 0, 0);
    this.rightElbow.rotation.set(-0.42, 0, 0);
  }

  /**
   * Seated reading pose holding a book in front of chest.
   */
  public setSeatedRead(t: number, phase = 0) {
    this.setSit(t, phase);
    this.bodyGroup.rotation.x = 0.10;
    this.headGroup.rotation.x = 0.22 + Math.sin(t * 2.0 + phase) * 0.04;
    this.headGroup.rotation.y = Math.sin(t * 1.7 + phase) * 0.10;
    this.leftShoulder.rotation.set(-0.74, 0.34, 0.14);
    this.rightShoulder.rotation.set(-0.74, -0.34, -0.14);
    this.leftElbow.rotation.set(-0.82, 0, 0);
    this.rightElbow.rotation.set(-0.82, 0, 0);
  }
}
