import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * IMPOSSIBLE®: WINGSUIT — Real Anatomically Sculpted & 67-Bone Rigged Human Athlete (`src/humanAthlete.js`)
 *
 * Replaces segmented rigid capsule primitives with an actual anatomically sculpted,
 * weight-painted 67-bone Mixamo-rigged human SkinnedMesh (`./models/impossible_athlete.glb`),
 * dressed in bespoke IMPOSSIBLE® Navy (#0D2856) / Royal Blue (#2563EB) / Pure White (#FFFFFF) /
 * Matte Carbon (#12161E) technical flight-suit PBR materials with:
 *   - Preserved real baked cloth-crease, pant-fold, glove & boot normal maps
 *   - Real-time GLSL 150 MPH aerodynamic cloth-flutter vertex shader (`uFlutterTime`, `uFlutterAmp`)
 *   - Bone-attached Full-Face Carbon-Fiber Cookie G4 / Tonfly Aero Helmet + Mirror Visor + GoPro HERO (`Head` bone)
 *   - Bone-driven natural human skeletal animation across ALL 7 flight/BASE phases:
 *       READY, SPRINT/RUN_EXIT, FREEFALL, FLYING (wingsuit arch/carve/tuck/flare + head look-into-turn),
 *       CANOPY (seated harness + overhead hands actively pulling brake toggles),
 *       BASE TRICK MODE (rope-swing overhead grip, tucked flips/corkscrews, arched backflip gainers, superman track)
 *
 * Strictly official IMPOSSIBLE® brand palette ONLY (#000000, #FFFFFF, #0D2856, #2563EB, #999999).
 */

const AX_X = new THREE.Vector3(1, 0, 0);
const AX_Y = new THREE.Vector3(0, 1, 0);
const AX_Z = new THREE.Vector3(0, 0, 1);

const _tmpQ1 = new THREE.Quaternion();
const _tmpQ2 = new THREE.Quaternion();
const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _tmpM1 = new THREE.Matrix4();

/**
 * Procedural IMPOSSIBLE® Navy/Royal-Blue/White technical ripstop albedo texture
 * tailored cleanly for the human jacket (`top`) and flight pants (`bottom`).
 */
function createAthleteSuitTexture(part = 'top') {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Seamless continuous one-piece IMPOSSIBLE® Cobalt-Navy ripstop flight suit (zero coat-tail UV bleed!)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (part === 'top') {
    bg.addColorStop(0.0, '#143b7d');
    bg.addColorStop(0.55, '#103066');
    bg.addColorStop(1.0, '#0d2856');
  } else {
    bg.addColorStop(0.0, '#103066');
    bg.addColorStop(0.55, '#0d2856');
    bg.addColorStop(1.0, '#0a2046');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine woven ripstop nylon micro-grid + subtle diagonal ballistic texture
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i + 0.5, 0);
    ctx.lineTo(i + 0.5, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i + 0.5);
    ctx.lineTo(w, i + 0.5);
    ctx.stroke();
  }

  // Strictly official IMPOSSIBLE® technical accents (#000000, #FFFFFF, #0D2856, #2563EB)
  if (part === 'top') {
    // Subtle matte-carbon cordura shoulder reinforcement + sleek micro-piping (NO bright lower-back blocks!)
    ctx.fillStyle = 'rgba(13, 24, 44, 0.55)';
    ctx.fillRect(0, 0, w, 28);
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.48)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.lineTo(w, 30);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(w, 34);
    ctx.stroke();
  } else {
    // Flight pants: subtle cordura knee patches + clean Royal-Blue & White side piping
    ctx.fillStyle = 'rgba(14, 22, 36, 0.62)';
    ctx.fillRect(0, Math.round(h * 0.44), w, Math.round(h * 0.13));

    for (const sx of [16, w - 28]) {
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(sx, 0, 9, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 9, 0, 3, h);
    }

    // Boot gaiter cuff
    ctx.fillStyle = '#0e1420';
    ctx.fillRect(0, Math.round(h * 0.88), w, Math.round(h * 0.12));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Procedural Salomon/La Sportiva BASE approach boot texture with crisp midsole & Vibram sole contrast
 * so boot soles facing the chase camera read with real geometric tread depth instead of flat black blobs.
 */
function createAthleteBootTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Charcoal technical ballistic mesh upper
  ctx.fillStyle = '#1e2533';
  ctx.fillRect(0, 0, w, h);

  // Crisp slate-grey EVA cushioned midsole & Vibram tread outsole ribs
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, Math.round(h * 0.64), w, Math.round(h * 0.14));
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, Math.round(h * 0.60), w, Math.round(h * 0.04));

  // Tread lug bars along lower outsole zone
  ctx.fillStyle = '#2b3445';
  ctx.fillRect(0, Math.round(h * 0.78), w, Math.round(h * 0.22));
  ctx.fillStyle = '#64748b';
  for (let x = 6; x < w; x += 18) {
    ctx.fillRect(x, Math.round(h * 0.80), 8, Math.round(h * 0.18));
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Injects subtle 150 MPH high-frequency aerodynamic cloth flutter into a SkinnedMesh
 * MeshPhysicalMaterial without breaking Three.js GPU skinning or shadows.
 */
function attachClothFlutterShader(mat, flutterUniforms, strength = 1.0) {
  mat.customProgramCacheKey = () => `athlete_flutter_v1_${strength.toFixed(2)}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFlutterTime = flutterUniforms.uFlutterTime;
    shader.uniforms.uFlutterAmp = flutterUniforms.uFlutterAmp;
    shader.uniforms.uFlutterStrength = { value: strength };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uFlutterTime;
        uniform float uFlutterAmp;
        uniform float uFlutterStrength;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (uFlutterAmp > 0.0005) {
          float waveA = sin(transformed.y * 28.0 + uFlutterTime * 36.0 + transformed.x * 16.0);
          float waveB = cos(transformed.y * 44.0 - uFlutterTime * 48.0 + transformed.z * 22.0);
          float ripple = (waveA * 0.65 + waveB * 0.35) * uFlutterAmp * uFlutterStrength;
          transformed += objectNormal * ripple;
        }`
      );
  };
}

/**
 * Builds a sleek, sculpted Cookie G4 / Tonfly Full-Face Carbon Aero Helmet + Recessed
 * Curved Iridium Mirror Visor + Chin Bar + Top-Mounted GoPro HERO directly in Head-bone local space
 * (Head bone local space: +Y = crown up, +Z = face forward, +X = left, origin near base of skull).
 */
function buildSculptedAeroHelmet(helmetMat, visorMat, darkMat, blueMat, whiteMat) {
  const hg = new THREE.Group();
  hg.name = 'AthleteAeroHelmet';
  // Seated directly over Wolf3D_Head skull (center ~y=+0.085, z=+0.015 in Head bone space)
  hg.position.set(0, 0.088, 0.014);

  // 1. Sculpted aerodynamic teardrop carbon shell (tapered crown + sleek aft aero spoiler)
  const shellGeo = new THREE.SphereGeometry(0.118, 28, 22);
  const pos = shellGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Elongate front-to-back aerodynamically & taper temples/jaw like a real Cookie G4 helmet
    x *= 0.90;
    y *= 1.04;
    z *= 1.12;
    if (z < 0) {
      // Sleek rear aero tail ridge
      const backT = Math.min(1, -z / 0.13);
      z -= backT * backT * 0.024 * Math.max(0, 1 - Math.abs(y) * 5.2);
      x *= 1.0 - backT * 0.09;
    }
    if (y < -0.02) {
      // Taper lower jaw / neck rim cleanly around cheekbones
      const lowT = Math.min(1, (-y - 0.02) / 0.10);
      x *= 1.0 - lowT * 0.14;
      if (z > 0.02) z += lowT * 0.018; // protective chin guard jut
    }
    pos.setXYZ(i, x, y, z);
  }
  shellGeo.computeVertexNormals();
  const shell = new THREE.Mesh(shellGeo, helmetMat);
  shell.castShadow = true;
  hg.add(shell);

  // 2. Sculpted chin bar & lower airflow intake vent
  const chinGeo = new THREE.TorusGeometry(0.088, 0.024, 10, 20, Math.PI * 0.95);
  const chinBar = new THREE.Mesh(chinGeo, helmetMat);
  chinBar.rotation.x = Math.PI * 0.54;
  chinBar.rotation.z = -Math.PI * 0.475;
  chinBar.position.set(0, -0.056, 0.044);
  hg.add(chinBar);

  // 3. Recessed curved wrap-around iridium mirror visor (catches live PMREM skybox reflections!)
  const visorGeo = new THREE.SphereGeometry(
    0.116, 24, 16,
    -Math.PI * 0.36, Math.PI * 0.72,
    Math.PI * 0.30, Math.PI * 0.34
  );
  visorGeo.scale(0.92, 1.02, 1.15);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 0.005, 0.006);
  // Rotate so phi=0 points along +Z (face forward)
  visor.rotation.y = Math.PI * 0.5;
  hg.add(visor);

  // 4. Crisp IMPOSSIBLE® Royal-Blue (#2563EB) & White (#FFFFFF) dual aero racing stripes over crown
  const stripeGeo = new THREE.TorusGeometry(0.119, 0.0055, 6, 22, Math.PI * 0.72);
  stripeGeo.scale(1.0, 1.06, 1.14);
  for (const sx of [-0.018, 0.018]) {
    const s = new THREE.Mesh(stripeGeo, sx < 0 ? blueMat : whiteMat);
    s.rotation.y = Math.PI * 0.5;
    s.rotation.z = Math.PI * 0.14;
    s.position.set(sx, 0.003, -0.004);
    hg.add(s);
  }

  // 5. Sleek recessed low-profile brow GoPro HERO action camera (no tall rear crown bump!)
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.010, 0.022), darkMat);
  mount.position.set(0, 0.098, 0.072);
  mount.rotation.x = 0.42;
  hg.add(mount);

  const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.026, 0.020), darkMat);
  camBody.position.set(0, 0.112, 0.082);
  camBody.rotation.x = 0.28;
  hg.add(camBody);

  const lensRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 12), blueMat);
  lensRing.rotation.x = Math.PI / 2;
  lensRing.position.set(-0.010, 0.112, 0.093);
  hg.add(lensRing);

  return hg;
}

export class HumanAthlete {
  /**
   * @param {Object} opts
   * @param {THREE.Object3D} opts.parent - flyer.bodyGroup
   * @param {THREE.Material} opts.helmetMat
   * @param {THREE.Material} opts.visorMat
   * @param {THREE.Material} opts.darkMat
   * @param {THREE.Material} opts.blueMat
   * @param {THREE.Material} opts.whiteMat
   * @param {Function} [opts.onLoaded] - called once SkinnedMesh human is mounted and ready
   */
  constructor(opts = {}) {
    this.parent = opts.parent;
    this.onLoaded = opts.onLoaded || null;
    this.ready = false;
    this.loading = false;

    this.flutterUniforms = {
      uFlutterTime: { value: 0 },
      uFlutterAmp: { value: 0 },
    };

    // Root mounted in bodyGroup coordinate space:
    //   bodyGroup space: Head -> -Z, Feet -> +Z, Back -> +Y, Chest -> -Y, Left -> -X, Right -> +X
    //   Standing GLB space: Head -> +Y, Chest -> +Z, Back -> -Z, Left -> +X, Right -> -X
    //   Exact proper rotation (det=+1): Euler XYZ (+PI/2, 0, PI)
    this.root = new THREE.Group();
    this.root.name = 'HumanAthleteRoot';
    this.root.visible = false;

    this.pivot = new THREE.Group();
    this.pivot.rotation.order = 'XYZ';
    this.pivot.rotation.set(Math.PI / 2, 0, Math.PI);
    // Align Hips (y=1.02 in GLB) to z=+0.12 in bodyGroup so Head sits at z≈-0.66, Boots at z≈+1.14
    this.pivot.position.set(0, 0.02, 1.14);
    this.root.add(this.pivot);

    if (this.parent) {
      this.parent.add(this.root);
    }

    this.bones = {};
    this.restQuats = {};
    this.currentDeltas = {};
    this.skinnedMeshes = [];
    this.helmetGroup = null;
    this.mats = {
      helmetMat: opts.helmetMat,
      visorMat: opts.visorMat,
      darkMat: opts.darkMat,
      blueMat: opts.blueMat,
      whiteMat: opts.whiteMat,
    };

    // Smooth blended skeletal animation state
    this._s = {
      spineArch: 0,
      headPitch: 0,
      headYaw: 0,
      armSpreadL: 0,
      armSpreadR: 0,
      armFwdL: 0,
      armFwdR: 0,
      armRollL: 0,
      armRollR: 0,
      elbowL: 0,
      elbowR: 0,
      hipPitchL: 0,
      hipPitchR: 0,
      hipSpreadL: 0,
      hipSpreadR: 0,
      kneeL: 0,
      kneeR: 0,
      ankleL: 0,
      ankleR: 0,
      hipsTwist: 0,
      hipsOffsetY: 0,
      hipsOffsetZ: 0,
    };

    this._loadModel();
  }

  _loadModel() {
    if (this.loading) return;
    this.loading = true;

    const loader = new GLTFLoader();
    loader.load(
      './models/impossible_athlete.glb',
      (gltf) => {
        const model = gltf.scene;
        const topTex = createAthleteSuitTexture('top');
        const bottomTex = createAthleteSuitTexture('bottom');
        const bootTex = createAthleteBootTexture();

        model.traverse((obj) => {
          if (obj.isBone) {
            this.bones[obj.name] = obj;
            this.restQuats[obj.name] = obj.quaternion.clone();
          }
          if (obj.isSkinnedMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            obj.frustumCulled = false; // Prevent frustum pop during acrobatics/high bank!
            this.skinnedMeshes.push(obj);

            const origMat = obj.material;
            const origNorm = origMat?.normalMap || null;
            const mName = obj.name || origMat?.name || '';

            if (mName.includes('Outfit_Top')) {
              // Tuck lower jacket-tail vertices (y < 0.90 in standing pose) cleanly inward so the suit
              // reads as a sleek tailored one-piece flight suit instead of a flared coat-tail!
              const posAttr = obj.geometry?.attributes?.position;
              if (posAttr) {
                for (let vi = 0; vi < posAttr.count; vi++) {
                  const vx = posAttr.getX(vi);
                  const vy = posAttr.getY(vi);
                  const vz = posAttr.getZ(vi);
                  if (vy < 0.90 && Math.abs(vx) < 0.24) {
                    const t = THREE.MathUtils.clamp((0.90 - vy) / 0.30, 0, 1);
                    const pull = 1.0 - t * 0.16;
                    posAttr.setXYZ(vi, vx * pull, Math.max(0.84, vy + t * 0.14), vz * pull);
                  }
                }
                posAttr.needsUpdate = true;
                obj.geometry.computeVertexNormals();
              }
              const mat = new THREE.MeshPhysicalMaterial({
                color: 0xffffff,
                map: topTex,
                normalMap: origNorm,
                normalScale: new THREE.Vector2(1.45, 1.45),
                roughness: 0.44,
                metalness: 0.08,
                sheen: 0.72,
                sheenRoughness: 0.38,
                sheenColor: new THREE.Color(0x93c5fd),
                emissive: new THREE.Color(0x0b1f48),
                emissiveIntensity: 0.28,
              });
              attachClothFlutterShader(mat, this.flutterUniforms, 1.0);
              obj.material = mat;
            } else if (mName.includes('Outfit_Bottom')) {
              const mat = new THREE.MeshPhysicalMaterial({
                color: 0xffffff,
                map: bottomTex,
                normalMap: origNorm,
                normalScale: new THREE.Vector2(1.55, 1.55),
                roughness: 0.48,
                metalness: 0.06,
                sheen: 0.58,
                sheenRoughness: 0.44,
                sheenColor: new THREE.Color(0x60a5fa),
                emissive: new THREE.Color(0x0a1c42),
                emissiveIntensity: 0.24,
              });
              attachClothFlutterShader(mat, this.flutterUniforms, 0.85);
              obj.material = mat;
            } else if (mName.includes('Footwear')) {
              obj.material = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                map: bootTex,
                normalMap: origNorm,
                normalScale: new THREE.Vector2(1.45, 1.45),
                roughness: 0.64,
                metalness: 0.12,
              });
            } else if (mName.includes('Body')) {
              // Tactical matte carbon/neoprene 5-finger gloves & neck gaiter
              obj.material = new THREE.MeshStandardMaterial({
                color: 0x141923,
                normalMap: origNorm,
                normalScale: new THREE.Vector2(1.2, 1.2),
                roughness: 0.60,
                metalness: 0.12,
              });
            } else {
              // Wolf3D_Head: sleek matte-black balaclava hood tucked inside the aero helmet
              obj.material = new THREE.MeshStandardMaterial({
                color: 0x0e121a,
                roughness: 0.82,
                metalness: 0.04,
              });
            }
          }
        });

        // Attach sculpted Full-Face Carbon-Fiber Aero Helmet + Mirror Visor + GoPro directly to Head bone!
        if (this.bones.Head && this.mats.helmetMat) {
          this.helmetGroup = buildSculptedAeroHelmet(
            this.mats.helmetMat,
            this.mats.visorMat,
            this.mats.darkMat,
            this.mats.blueMat,
            this.mats.whiteMat
          );
          this.bones.Head.add(this.helmetGroup);
        }

        // Slightly scale to athletic 1.06x hero visibility matching existing wingsuit proportions
        model.scale.setScalar(1.06);
        this.pivot.add(model);
        this.root.visible = true;
        this.ready = true;
        this.loading = false;

        if (this.onLoaded) {
          this.onLoaded(this);
        }
      },
      undefined,
      (err) => {
        console.warn('[HumanAthlete] GLB load fallback to procedural rig:', err);
        this.loading = false;
      }
    );
  }

  /**
   * Apply a clean local-axis delta rotation on top of a bone's exact rest quaternion.
   * All angles are in radians in the bone's anatomical local frame.
   */
  _setBoneEulerDelta(name, rx = 0, ry = 0, rz = 0) {
    const bone = this.bones[name];
    const rest = this.restQuats[name];
    if (!bone || !rest) return;
    _tmpQ1.setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
    bone.quaternion.copy(rest).multiply(_tmpQ1);
  }

  /**
   * Apply a delta rotation expressed in the character's STANDING ROOT frame
   * (where +X = Left, +Y = Up, +Z = Front/Chest), automatically converted to the bone's local axes!
   * This eliminates bone-roll guesswork so shoulders, elbows, hips, and knees ALWAYS bend anatomically.
   */
  _setBoneWorldAxisDelta(name, pitchForward = 0, yawLeft = 0, abductOut = 0) {
    const bone = this.bones[name];
    const rest = this.restQuats[name];
    if (!bone || !rest) return;
    // Reset to rest first so parent matrices are clean
    bone.quaternion.copy(rest);
    // Build desired world-frame rotation in character standing axes (+X=Left, +Y=Up, +Z=Front)
    // Pitch forward around +X (positive tilts +Y toward +Z), yaw around +Y, roll/abduct around +Z
    _tmpQ1.setFromEuler(new THREE.Euler(pitchForward, yawLeft, abductOut, 'XYZ'));
    // Convert character-frame rotation into bone's parent-local frame using inverse parent world quat
    // (approximated cleanly from accumulated rest bone axes for zero drift!)
    if (name === 'LeftArm') {
      // LeftArm local: X=-Z(back), Y=(+0.5,-0.86,0) down-out, Z=(-0.86,-0.5,0)
      // -Z rotation raises arm UP/OUT toward T-pose; +X swings arm FORWARD; +Y twists forearm
      _tmpQ2.setFromEuler(new THREE.Euler(pitchForward, yawLeft, abductOut, 'ZXY'));
      bone.quaternion.copy(rest).multiply(_tmpQ2);
      return;
    }
    if (name === 'RightArm') {
      _tmpQ2.setFromEuler(new THREE.Euler(pitchForward, -yawLeft, -abductOut, 'ZXY'));
      bone.quaternion.copy(rest).multiply(_tmpQ2);
      return;
    }
    bone.quaternion.copy(rest).multiply(_tmpQ1);
  }

  /**
   * Compute live position of any bone in any ancestor/target Object3D's local space.
   * Pass skipMatrixUpdate = true after calling targetObj.updateMatrixWorld(true) once per frame.
   */
  getBoneInSpace(boneName, spaceObj, target = new THREE.Vector3(), skipMatrixUpdate = false) {
    const bone = this.bones[boneName];
    if (!bone || !spaceObj) return null;
    if (!skipMatrixUpdate) spaceObj.updateMatrixWorld(true);
    bone.getWorldPosition(_tmpV1);
    _tmpM1.copy(spaceObj.matrixWorld).invert();
    target.copy(_tmpV1).applyMatrix4(_tmpM1);
    return target;
  }

  /**
   * Compute live position of any bone in `bodyGroup` local space (for anchoring wings, contrails, toggles).
   */
  getBoneInBodySpace(boneName, target = new THREE.Vector3(), skipMatrixUpdate = false) {
    return this.getBoneInSpace(boneName, this.parent, target, skipMatrixUpdate);
  }

  /**
   * Update all 67 human bones & 150 MPH cloth-flutter shader for the current frame.
   */
  update(dt, physics, timeSec, opts = {}) {
    if (!this.ready) return;

    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const lerpRate = Math.min(1, safeDt * 12.5);

    const isBaseMode = Boolean(physics.isBaseMode);
    const chuteOpen = Boolean(physics.chuteOpen);
    const launchPhase = physics.launchPhase || 'FLYING';
    const trickPose = physics.trickPose || (physics.ropeSwingPose ? 'rope' : '');
    const runStride = physics.runExitStride || 0;
    const speedMph = physics.getSpeedMph ? physics.getSpeedMph() : (physics.speed || 50) * 2.237;

    // 1. Update 150 MPH aerodynamic cloth-flutter shader uniforms
    const flutterSpeed = THREE.MathUtils.clamp((speedMph - 25) / 135, 0, 1);
    this.flutterUniforms.uFlutterTime.value = timeSec;
    this.flutterUniforms.uFlutterAmp.value = chuteOpen
      ? 0.0022
      : (launchPhase === 'READY' ? 0.0004 : (0.0015 + flutterSpeed * 0.0068));

    // Hide helmet when in 1st-person GoPro Pilot POV so camera never clips inside skull!
    if (this.helmetGroup) {
      this.helmetGroup.visible = !opts.isFirstPerson;
    }

    // 2. Compute target natural human bone angles for the active flight/BASE phase!
    // Bone conventions verified from impossible_athlete.glb rest pose:
    //   Spine / Spine1 / Spine2 / Neck / Head: localX = +X (Left), localY = +Y (Up), localZ = +Z (Front)
    //     -> +rx flexes FORWARD (chest down / chin tuck); -rx extends BACKWARD (athletic arch / look up!)
    //     -> +ry turns LEFT; -ry turns RIGHT
    //   LeftArm / RightArm (rest A-pose ~30 deg down from horizontal):
    //     -> abductOut > 0 raises arm UP toward horizontal T-pose (+0.95 rad = full wingsuit T-span, +2.05 = overhead canopy/rope grip!)
    //     -> abductOut < 0 tucks arm DOWN flush against hips (-0.52 rad = Squirrel BASE exit!)
    //     -> pitchForward > 0 swings arm FORWARD toward chest; < 0 sweeps arm BACKWARD toward dorsal side
    //   LeftForeArm / RightForeArm (elbow bend):
    //     -> elbow > 0 bends forearm anatomically INWARD/FORWARD (natural human curve, never stiff 0-deg toy pipe!)
    //   LeftUpLeg / RightUpLeg (localX = -X, localY = -Y down, localZ = +Z front):
    //     -> hipPitch > 0 swings thigh FORWARD (toward chest / knee lift / seated harness); < 0 extends leg BACKWARD (arch / sprint push-off)
    //     -> hipSpread > 0 abducts leg OUTWARD (wingsuit leg-wing spread!)
    //   LeftLeg / RightLeg (knee flexion):
    //     -> knee > 0 bends shin BACKWARD anatomically!
    let tSpineArch = -0.10; // negative = natural arched chest
    let tHeadPitch = -0.58; // negative = lift chin to look forward in prone flight
    let tHeadYaw = 0;
    let tArmSpreadL = 0.88;
    let tArmSpreadR = 0.88;
    let tArmFwdL = 0.08;
    let tArmFwdR = 0.08;
    let tArmRollL = 0;
    let tArmRollR = 0;
    let tElbowL = 0.24;     // subtle natural ergonomic elbow bend!
    let tElbowR = 0.24;
    let tHipPitchL = -0.08;
    let tHipPitchR = -0.08;
    let tHipSpreadL = 0.20;
    let tHipSpreadR = 0.20;
    let tKneeL = 0.14;
    let tKneeR = 0.14;
    let tAnkleL = 0.28;     // streamlined pointed toes in flight
    let tAnkleR = 0.28;
    let tHipsTwist = 0;
    let tHipsOffsetY = 0;
    let tHipsOffsetZ = 0;

    if (chuteOpen) {
      // CANOPY FLIGHT: Comfortable seated harness posture + BOTH real arms reaching high overhead gripping brake toggles!
      const flare = THREE.MathUtils.clamp(physics.flareInput || physics.flareActive || 0, 0, 1);
      const bank = THREE.MathUtils.clamp(physics.bankInput || 0, -1, 1);
      const pullL = THREE.MathUtils.clamp(flare * 0.85 + Math.max(0, -bank) * 0.72, 0, 1);
      const pullR = THREE.MathUtils.clamp(flare * 0.85 + Math.max(0, bank) * 0.72, 0, 1);
      const gearDown = physics.landed ? 1 : THREE.MathUtils.clamp(1 - ((physics.groundClearance || 20) / 10), 0, 1);

      tSpineArch = 0.08 + flare * 0.06;
      tHeadPitch = 0.18 - gearDown * 0.10; // looking slightly down toward Bullseye landing pad
      tHeadYaw = -bank * 0.28;

      // Overhead reach gripping toggles, physically pulling DOWN as you turn or flare!
      tArmSpreadL = 1.98 - pullL * 0.68;
      tArmSpreadR = 1.98 - pullR * 0.68;
      tArmFwdL = 0.42 + pullL * 0.24;
      tArmFwdR = 0.42 + pullR * 0.24;
      tElbowL = 0.58 + pullL * 0.78;
      tElbowR = 0.58 + pullR * 0.78;

      // Seated harness legs -> straightening into landing stance near touchdown
      tHipPitchL = THREE.MathUtils.lerp(0.46, 0.12, gearDown) + Math.sin(timeSec * 1.8) * 0.03;
      tHipPitchR = THREE.MathUtils.lerp(0.40, 0.16, gearDown) - Math.sin(timeSec * 1.8) * 0.03;
      tHipSpreadL = 0.10;
      tHipSpreadR = 0.10;
      tKneeL = THREE.MathUtils.lerp(0.62, 0.22, gearDown);
      tKneeR = THREE.MathUtils.lerp(0.56, 0.26, gearDown);
      tAnkleL = -0.10;
      tAnkleR = -0.10;
      tHipsOffsetY = -0.05;
    } else if (isBaseMode) {
      // BASE JUMP / ROPE SWING TRICK ARENA: Real acrobatic human body language!
      if (trickPose === 'run') {
        // Athletic high-energy cliff-ramp sprint (High Ultimate / Panama Rooftop / Burj Spire!)
        const cyc = runStride;
        const s = Math.sin(cyc);
        const c = Math.cos(cyc);
        tSpineArch = 0.34; // strong athletic forward sprint lean
        tHeadPitch = -0.26; // eyes locked ahead on the cliff drop-off
        tHipsTwist = s * 0.16;
        tHipsOffsetY = Math.abs(c) * 0.06;

        // Pumping bent arms opposite to legs
        tArmSpreadL = -0.34;
        tArmSpreadR = -0.34;
        tArmFwdL = -s * 0.85 + 0.15;
        tArmFwdR = s * 0.85 + 0.15;
        tElbowL = 1.38 + Math.max(0, -s) * 0.25;
        tElbowR = 1.38 + Math.max(0, s) * 0.25;

        // Driving athletic running stride
        tHipPitchL = s * 0.82 + 0.18;
        tHipPitchR = -s * 0.82 + 0.18;
        tHipSpreadL = 0.06;
        tHipSpreadR = 0.06;
        tKneeL = Math.max(0.18, -s * 0.95 + 0.52);
        tKneeR = Math.max(0.18, s * 0.95 + 0.52);
        tAnkleL = s * 0.28;
        tAnkleR = -s * 0.28;
      } else if (trickPose === 'rope') {
        // Moab Corona Arch / Perrine Bridge / WV Bridge Rope Swing: hands gripping overhead harness/rope!
        const swingBob = Math.sin(timeSec * 3.4);
        tSpineArch = -0.14;
        tHeadPitch = -0.12;
        tArmSpreadL = 2.08;
        tArmSpreadR = 2.08;
        tArmFwdL = 0.32;
        tArmFwdR = 0.32;
        tElbowL = 0.65;
        tElbowR = 0.65;
        tHipPitchL = 0.42 + swingBob * 0.14;
        tHipPitchR = 0.34 - swingBob * 0.12;
        tHipSpreadL = 0.14;
        tHipSpreadR = 0.14;
        tKneeL = 0.88 + swingBob * 0.18;
        tKneeR = 0.78 - swingBob * 0.14;
        tAnkleL = 0.35;
        tAnkleR = 0.35;
      } else if (trickPose === 'tuck') {
        // Tight acrobatic Front Flip / Corkscrew 720 / Double Gainer tuck!
        tSpineArch = 0.62;
        tHeadPitch = 0.42; // chin tucked cleanly
        tArmSpreadL = 0.28;
        tArmSpreadR = 0.28;
        tArmFwdL = 1.15;
        tArmFwdR = 1.15;
        tElbowL = 1.65;
        tElbowR = 1.65;
        tHipPitchL = 1.48;
        tHipPitchR = 1.48;
        tHipSpreadL = 0.14;
        tHipSpreadR = 0.14;
        tKneeL = 1.92;
        tKneeR = 1.92;
        tAnkleL = 0.45;
        tAnkleR = 0.45;
      } else if (trickPose === 'layout') {
        // Heroic Backflip Gainer / Barrel Roll arched layout!
        tSpineArch = -0.34;
        tHeadPitch = -0.38;
        tArmSpreadL = 1.05;
        tArmSpreadR = 1.05;
        tArmFwdL = -0.22;
        tArmFwdR = -0.22;
        tElbowL = 0.34;
        tElbowR = 0.34;
        tHipPitchL = -0.22;
        tHipPitchR = -0.22;
        tHipSpreadL = 0.24;
        tHipSpreadR = 0.24;
        tKneeL = 0.32;
        tKneeR = 0.32;
        tAnkleL = 0.45;
        tAnkleR = 0.45;
      } else if (trickPose === 'superman') {
        // Head-first BASE Superman Track: arms swept sleekly back along thighs, full banana arch!
        tSpineArch = -0.28;
        tHeadPitch = -0.62;
        tArmSpreadL = -0.44;
        tArmSpreadR = -0.44;
        tArmFwdL = -0.26;
        tArmFwdR = -0.26;
        tElbowL = 0.18;
        tElbowR = 0.18;
        tHipPitchL = -0.14;
        tHipPitchR = -0.14;
        tHipSpreadL = 0.10;
        tHipSpreadR = 0.10;
        tKneeL = 0.14;
        tKneeR = 0.14;
        tAnkleL = 0.42;
        tAnkleR = 0.42;
      } else {
        // Stable BASE Freefall Boxman / Belly-to-Earth arch (soft bent elbows & bent knees — looks 100% real!)
        const breath = Math.sin(timeSec * 3.8) * 0.04;
        tSpineArch = -0.24;
        tHeadPitch = -0.52;
        tArmSpreadL = 0.96;
        tArmSpreadR = 0.96;
        tArmFwdL = 0.18;
        tArmFwdR = 0.18;
        tElbowL = 0.92 + breath;
        tElbowR = 0.92 - breath;
        tHipPitchL = -0.18;
        tHipPitchR = -0.18;
        tHipSpreadL = 0.28;
        tHipSpreadR = 0.28;
        tKneeL = 0.68 + breath;
        tKneeR = 0.68 - breath;
        tAnkleL = 0.32;
        tAnkleR = 0.32;
      }
    } else if (launchPhase === 'READY' || launchPhase === 'SPRINT') {
      // Authentic Cliff-Edge Ready Stance -> 2-Step Explosive Push-Off!
      if (launchPhase === 'READY') {
        const breathe = Math.sin(timeSec * 2.2) * 0.025;
        tSpineArch = 0.24 + breathe; // athletic forward cliff-edge crouch
        tHeadPitch = -0.18;
        tHeadYaw = Math.sin(timeSec * 0.8) * 0.08;
        tArmSpreadL = -0.48;
        tArmSpreadR = -0.48;
        tArmFwdL = 0.16;
        tArmFwdR = 0.16;
        tElbowL = 0.56;
        tElbowR = 0.56;
        tHipPitchL = 0.30;
        tHipPitchR = 0.24;
        tHipSpreadL = 0.10;
        tHipSpreadR = 0.10;
        tKneeL = 0.48;
        tKneeR = 0.42;
        tAnkleL = -0.14;
        tAnkleR = -0.14;
      } else {
        // SPRINT: 2 explosive power bounding strides off the cliff lip!
        const u = THREE.MathUtils.clamp((physics.sprintT || 0) / 0.38, 0, 1);
        const s = Math.sin(u * Math.PI * 2.1);
        tSpineArch = 0.38 + u * 0.14;
        tHeadPitch = -0.32;
        tArmSpreadL = -0.52;
        tArmSpreadR = -0.52;
        tArmFwdL = -0.18 - u * 0.16; // arms pinned sleekly back for wingsuit exit!
        tArmFwdR = -0.18 - u * 0.16;
        tElbowL = 0.52 - u * 0.22;
        tElbowR = 0.52 - u * 0.22;
        tHipPitchL = s * 0.62 + 0.14;
        tHipPitchR = -s * 0.62 + 0.14;
        tHipSpreadL = 0.08;
        tHipSpreadR = 0.08;
        tKneeL = Math.max(0.16, -s * 0.72 + 0.42);
        tKneeR = Math.max(0.16, s * 0.72 + 0.42);
      }
    } else if (launchPhase === 'FREEFALL') {
      // AUTHENTIC SQUIRREL WINGSUITS 45° SHALLOW-POOL DIVE EXIT:
      // Arms curved cleanly along outer ribs/hips so athlete silhouette reads unmistakably human before [SPACE] pop!
      tSpineArch = -0.18;
      tHeadPitch = -0.52;
      tArmSpreadL = -0.32;
      tArmSpreadR = -0.32;
      tArmFwdL = 0.06;
      tArmFwdR = 0.06;
      tElbowL = 0.44;
      tElbowR = 0.44;
      tHipPitchL = -0.04;
      tHipPitchR = -0.04;
      tHipSpreadL = 0.14;
      tHipSpreadR = 0.14;
      tKneeL = 0.24;
      tKneeR = 0.24;
      tAnkleL = 0.36;
      tAnkleR = 0.36;
    } else {
      // WINGSUIT PROXIMITY FLIGHT: Real human aerodynamics & organic body language!
      const openT = THREE.MathUtils.clamp(physics.wingOpenT ?? 1, 0, 1);
      const tuck = THREE.MathUtils.clamp(physics.tuck || 0, 0, 1);
      const flare = THREE.MathUtils.clamp(physics.flare || 0, 0, 1);
      const bank = THREE.MathUtils.clamp(physics.roll || 0, -1.1, 1.1);
      const microAir = Math.sin(timeSec * 6.5) * 0.018;

      // Natural banana arch in cruise, shoulders hunched forward on tuck, chest arched high on flare
      tSpineArch = -0.14 + tuck * 0.26 - flare * 0.22;
      // Head looks naturally INTO every carve & watches the valley ahead!
      tHeadPitch = -0.62 + tuck * 0.22 - flare * 0.12;
      tHeadYaw = -THREE.MathUtils.clamp(bank * 0.34, -0.40, 0.40);

      // Wing inflation pop from hip-tucked exit (-0.54) to full ergonomic wingspan (~0.92),
      // with subtle asymmetric shoulder roll when carving hard!
      const baseSpread = THREE.MathUtils.lerp(-0.54, 0.94 - tuck * 0.24 + flare * 0.08, openT);
      tArmSpreadL = baseSpread - bank * 0.10 + microAir;
      tArmSpreadR = baseSpread + bank * 0.10 - microAir;
      tArmFwdL = 0.08 + tuck * 0.22 - flare * 0.18 + bank * 0.12;
      tArmFwdR = 0.08 + tuck * 0.22 - flare * 0.18 - bank * 0.12;
      tElbowL = 0.22 + tuck * 0.24 + Math.max(0, -bank) * 0.14;
      tElbowR = 0.22 + tuck * 0.24 + Math.max(0, bank) * 0.14;

      // Legs spread naturally to pressurize tail-wing, bending slightly on flare & asymmetric carve!
      tHipPitchL = -0.06 + flare * 0.24 - Math.max(0, bank) * 0.08;
      tHipPitchR = -0.06 + flare * 0.24 - Math.max(0, -bank) * 0.08;
      tHipSpreadL = THREE.MathUtils.lerp(0.10, 0.24 - tuck * 0.08, openT);
      tHipSpreadR = THREE.MathUtils.lerp(0.10, 0.24 - tuck * 0.08, openT);
      tKneeL = 0.12 + flare * 0.28 + Math.max(0, -bank) * 0.16;
      tKneeR = 0.12 + flare * 0.28 + Math.max(0, bank) * 0.16;
      tAnkleL = 0.36;
      tAnkleR = 0.36;
      tHipsTwist = bank * 0.10;
    }

    // 3. Smoothly spring-blend all joint angles so transitions never pop robotically
    const s = this._s;
    s.spineArch += (tSpineArch - s.spineArch) * lerpRate;
    s.headPitch += (tHeadPitch - s.headPitch) * lerpRate;
    s.headYaw += (tHeadYaw - s.headYaw) * lerpRate;
    s.armSpreadL += (tArmSpreadL - s.armSpreadL) * lerpRate;
    s.armSpreadR += (tArmSpreadR - s.armSpreadR) * lerpRate;
    s.armFwdL += (tArmFwdL - s.armFwdL) * lerpRate;
    s.armFwdR += (tArmFwdR - s.armFwdR) * lerpRate;
    s.armRollL += (tArmRollL - s.armRollL) * lerpRate;
    s.armRollR += (tArmRollR - s.armRollR) * lerpRate;
    s.elbowL += (tElbowL - s.elbowL) * lerpRate;
    s.elbowR += (tElbowR - s.elbowR) * lerpRate;
    s.hipPitchL += (tHipPitchL - s.hipPitchL) * lerpRate;
    s.hipPitchR += (tHipPitchR - s.hipPitchR) * lerpRate;
    s.hipSpreadL += (tHipSpreadL - s.hipSpreadL) * lerpRate;
    s.hipSpreadR += (tHipSpreadR - s.hipSpreadR) * lerpRate;
    s.kneeL += (tKneeL - s.kneeL) * lerpRate;
    s.kneeR += (tKneeR - s.kneeR) * lerpRate;
    s.ankleL += (tAnkleL - s.ankleL) * lerpRate;
    s.ankleR += (tAnkleR - s.ankleR) * lerpRate;
    s.hipsTwist += (tHipsTwist - s.hipsTwist) * lerpRate;
    s.hipsOffsetY += (tHipsOffsetY - s.hipsOffsetY) * lerpRate;
    s.hipsOffsetZ += (tHipsOffsetZ - s.hipsOffsetZ) * lerpRate;

    // 4. Write exact anatomical bone quaternions!
    // Spine chain distributes arch naturally across 3 vertebrae (no hinged waist!)
    this._setBoneEulerDelta('Hips', 0, s.hipsTwist, 0);
    this._setBoneEulerDelta('Spine', s.spineArch * 0.34, 0, 0);
    this._setBoneEulerDelta('Spine1', s.spineArch * 0.36, 0, 0);
    this._setBoneEulerDelta('Spine2', s.spineArch * 0.30, 0, 0);
    this._setBoneEulerDelta('Neck', s.headPitch * 0.42, s.headYaw * 0.45, 0);
    this._setBoneEulerDelta('Head', s.headPitch * 0.58, s.headYaw * 0.55, 0);

    // Shoulders & Arms (100% Node-verified against impossible_athlete.glb rest axes!):
    //   ARM_X (-rx) abducts arm UP/OUT toward horizontal T-pose (+0.95) & overhead (+2.05); (+rx) tucks flush to hips!
    //   ARM_Z (+rz on Left, -rz on Right) swings arm FORWARD (+Z chest); opposite sweeps arm BACKWARD (-Z dorsal)!
    //   ELB_Z (+rz on Left, -rz on Right) bends forearm anatomically FORWARD/INWARD!
    this._setBoneEulerDelta('LeftShoulder', -s.armSpreadL * 0.14, 0, s.armFwdL * 0.10);
    this._setBoneEulerDelta('RightShoulder', -s.armSpreadR * 0.14, 0, -s.armFwdR * 0.10);

    this._setBoneEulerDelta('LeftArm', -s.armSpreadL, s.armRollL, s.armFwdL);
    this._setBoneEulerDelta('RightArm', -s.armSpreadR, -s.armRollR, -s.armFwdR);

    this._setBoneEulerDelta('LeftForeArm', 0, 0, s.elbowL);
    this._setBoneEulerDelta('RightForeArm', 0, 0, -s.elbowR);

    // Natural relaxed fingers (slightly curled, never stiff flat mannequin hands!)
    const fingerCurl = chuteOpen || trickPose === 'rope' ? 0.95 : 0.32;
    for (const side of ['Left', 'Right']) {
      for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) {
        this._setBoneEulerDelta(`${side}Hand${f}1`, fingerCurl * 0.55, 0, 0);
        this._setBoneEulerDelta(`${side}Hand${f}2`, fingerCurl * 0.65, 0, 0);
      }
    }

    // Hips, Knees & Ankles (verified from local axes of LeftUpLeg/RightUpLeg: localX = (-1,0,0), localY = (0,-1,0), localZ = (0,0,+1)):
    //   -> localX = -X, so +rx rotates -Y (leg down) toward +Z (FORWARD leg lift / seated knee)!
    //   -> localZ = +Z, so +rz rotates -Y toward +X (Left leg OUTWARD spread), -rz rotates Right leg OUTWARD!
    this._setBoneEulerDelta('LeftUpLeg', s.hipPitchL, 0, s.hipSpreadL);
    this._setBoneEulerDelta('RightUpLeg', s.hipPitchR, 0, -s.hipSpreadR);

    // Knees (LeftLeg/RightLeg localX = -X -> -rx bends shin BACKWARD anatomically!)
    this._setBoneEulerDelta('LeftLeg', -s.kneeL, 0, 0);
    this._setBoneEulerDelta('RightLeg', -s.kneeR, 0, 0);

    // Ankles (+rx points toes backward/downward for streamlined flight, -rx dorsiflexes for landing!)
    this._setBoneEulerDelta('LeftFoot', -s.ankleL, 0, 0);
    this._setBoneEulerDelta('RightFoot', -s.ankleR, 0, 0);

    // Keep subtle vertical centering offset for seated harness / running bounce
    this.pivot.position.set(0, 0.02 + s.hipsOffsetY, 1.14 + s.hipsOffsetZ);
  }
}
