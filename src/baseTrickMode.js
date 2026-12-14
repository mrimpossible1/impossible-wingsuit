import * as THREE from 'three';
import { APP_VERSION } from './version.js';

/**
 * IMPOSSIBLE®: WINGSUIT — BASE JUMP / ROPE SWING TRICK ARENA
 *
 * Self-contained side-game module supporting 6 iconic real-world BASE & Rope-Swing
 * spots across existing 3D drop zones:
 *   1. MOAB · CORONA ARCH ROPE SWING (150ft pendulum drop beneath the crimson sandstone arch)
 *   2. TWIN FALLS · PERRINE BRIDGE ROPE SWING (486ft steel truss arch pendulum swing)
 *   3. WEST VIRGINIA · BRIDGE DAY SWING (876ft New River Gorge steel arch mega hang-time)
 *   4. LAUTERBRUNNEN · HIGH ULTIMATE RUNNING EXIT (full-tilt Swiss alpine cliff sprint leap)
 *   5. BURJ KHALIFA · SPIRE BASE FREEFALL (465m Dubai spire vertical stunt plunge)
 *   6. PANAMA CITY · PENTHOUSE & HELICOPTER BASE EXIT (395m rooftop terrace launch beside hovering camera chopper)
 *
 * STRICT IMPOSSIBLE® BRAND PALETTE ONLY:
 *   #000000 Pure Black · #FFFFFF Pure White · #0D2856 Navy · #2563EB Royal Blue · #999999 Grey
 *   Typography: League Gothic (display) + Inter (UI)
 *   Official horizontal split logo: ./brand/impossible-logo-white.png
 */

const STORAGE_PB_PREFIX = 'impossible_base_trick_pb_v1_';

export const BASE_TRICK_SPOTS = [
  {
    id: 'moab',
    courseId: 'moab',
    name: 'MOAB · CORONA ARCH ROPE SWING',
    shortName: 'MOAB ARCH',
    location: 'UTAH, USA',
    badge: '150FT ARCH SWING',
    type: 'rope_swing',
    exitType: 'rope',
    ropeLength: 46,
    defaultAnchor: { z: -720, y: 242 },
    description: '150ft pendulum drop slung directly beneath Moab’s crimson sandstone arch.',
  },
  {
    id: 'twinfalls',
    courseId: 'twinfalls',
    name: 'TWIN FALLS · PERRINE BRIDGE ROPE SWING',
    shortName: 'PERRINE BRIDGE',
    location: 'IDAHO, USA',
    badge: '486FT BRIDGE SWING',
    type: 'rope_swing',
    exitType: 'rope',
    ropeLength: 52,
    defaultAnchor: { z: -180, y: 370 },
    description: '486ft legal BASE pendulum swing anchored beneath the Perrine steel truss.',
  },
  {
    id: 'newriver',
    courseId: 'newriver',
    name: 'WEST VIRGINIA · BRIDGE DAY SWING',
    shortName: 'WV BRIDGE',
    location: 'WEST VIRGINIA, USA',
    badge: '876FT MEGA SWING',
    type: 'rope_swing',
    exitType: 'rope',
    ropeLength: 58,
    defaultAnchor: { z: -190, y: 398 },
    description: '876ft New River Gorge steel arch swing with massive canyon hang-time.',
  },
  {
    id: 'lauterbrunnen',
    courseId: 'lauterbrunnen',
    name: 'LAUTERBRUNNEN · HIGH ULTIMATE RUNNING EXIT',
    shortName: 'HIGH ULTIMATE',
    location: 'SWITZERLAND',
    badge: 'RUNNING CLIFF EXIT',
    type: 'running_exit',
    exitType: 'run',
    ropeLength: 0,
    runStartZ: 16,
    runEndZ: 0,
    launchY: 406,
    description: 'Sprint full-tilt off the sheer Swiss cliff ramp into a 370m alpine stunt plunge.',
  },
  {
    id: 'dubai',
    courseId: 'dubai',
    name: 'BURJ KHALIFA · SPIRE BASE FREEFALL',
    shortName: 'BURJ KHALIFA',
    location: 'DUBAI, UAE',
    badge: '465M SPIRE PLUNGE',
    type: 'running_exit',
    exitType: 'run',
    ropeLength: 0,
    runStartZ: 16,
    runEndZ: 0,
    launchY: 465,
    description: 'Sprint & launch off the 465m Dubai spire into a neon supertall vertical trick arena.',
  },
  {
    id: 'panama',
    courseId: 'panama',
    name: 'PANAMA CITY · PENTHOUSE / HELICOPTER BASE EXIT',
    shortName: 'PANAMA ROOF',
    location: 'PANAMA CITY, PANAMA',
    badge: '395M ROOFTOP EXIT',
    type: 'running_exit',
    exitType: 'run',
    ropeLength: 0,
    runStartZ: 16,
    runEndZ: 0,
    launchY: 395,
    description: 'Launch off the 395m oceanfront penthouse terrace right beside the hovering camera helicopter into the skyscraper canyon.',
  },
];

const BASE_TRICKS = [
  {
    id: 'gainer',
    name: 'BACKFLIP GAINER',
    short: 'GAINER',
    keys: ['KeyQ', 'Digit1'],
    keyLabel: 'Q / 1',
    points: 1200,
    duration: 0.72,
    pose: 'layout',
  },
  {
    id: 'frontflip',
    name: 'FRONT FLIP',
    short: 'FRONT FLIP',
    keys: ['KeyE', 'Digit2'],
    keyLabel: 'E / 2',
    points: 1000,
    duration: 0.66,
    pose: 'tuck',
  },
  {
    id: 'barrel',
    name: '360° BARREL ROLL',
    short: 'BARREL ROLL',
    keys: ['KeyZ', 'Digit3'],
    keyLabel: 'Z / 3',
    points: 900,
    duration: 0.58,
    pose: 'layout',
  },
  {
    id: 'corkscrew',
    name: 'CORKSCREW 720',
    short: 'CORKSCREW 720',
    keys: ['KeyX', 'Digit4'],
    keyLabel: 'X / 4',
    points: 1800,
    duration: 0.88,
    pose: 'tuck',
  },
  {
    id: 'superman',
    name: 'SUPERMAN TRACK',
    short: 'SUPERMAN',
    keys: ['KeyF', 'Digit5'],
    keyLabel: 'F / 5',
    points: 850,
    duration: 0.68,
    pose: 'superman',
  },
  {
    id: 'double_gainer',
    name: 'DOUBLE GAINER',
    short: '2x GAINER',
    keys: ['KeyV', 'Digit6'],
    keyLabel: 'V / 6',
    points: 2400,
    duration: 0.96,
    pose: 'tuck',
  },
];

const BASE_CAMERA_MODES = ['CINEMATIC DRONE', 'HERO SIDE', 'WIDE CHASE'];

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) * 0.5;
}

function easeSmoothSpin(t) {
  // Blends linear angular momentum with smooth start/finish snap for crisp Tony Hawk feel
  return THREE.MathUtils.lerp(t, easeInOutQuad(t), 0.55);
}

function createBraidedRopeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Official IMPOSSIBLE® Royal Blue (#2563EB) + Pure White (#FFFFFF) + Navy (#0D2856) braided tracer
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 64, 128);

  // Diagonal braided Royal Blue strands
  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 14;
  for (let y = -64; y < 192; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(64, y + 64);
    ctx.stroke();
  }

  // Subtle Navy cross-weave diamond accent
  ctx.strokeStyle = '#0D2856';
  ctx.lineWidth = 5;
  for (let y = -64; y < 192; y += 32) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(0, y + 64);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadSpotPB(spotId) {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PB_PREFIX}${spotId}`);
    const val = parseInt(raw || '0', 10);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveSpotPB(spotId, score) {
  const prev = loadSpotPB(spotId);
  if (score > prev) {
    try {
      window.localStorage.setItem(`${STORAGE_PB_PREFIX}${spotId}`, String(Math.round(score)));
    } catch {
      // ignore storage quota errors
    }
    return true;
  }
  return false;
}

export class BaseTrickMode {
  constructor({
    scene,
    flyer,
    physics,
    sound,
    sampleTerrainHeight,
    onSwitchCourse,
    onExitToWingsuit,
  } = {}) {
    this.scene = scene || null;
    this.flyer = flyer || null;
    this.physics = physics || null;
    this.sound = sound || null;
    this.sampleTerrainHeight =
      typeof sampleTerrainHeight === 'function'
        ? sampleTerrainHeight
        : (course, _x, z) => (course && typeof course.floorY === 'function' ? course.floorY(z) : 10);
    this.onSwitchCourse = typeof onSwitchCourse === 'function' ? onSwitchCourse : null;
    this.onExitToWingsuit = typeof onExitToWingsuit === 'function' ? onExitToWingsuit : null;

    this.active = false;
    this.spotIndex = 0;
    this.spot = BASE_TRICK_SPOTS[0];
    this.currentCourse = null;

    // Gameplay phase: 'ROPE_SWING' | 'RUN_EXIT' | 'FREEFALL' | 'CANOPY' | 'LANDED' | 'CRASHED'
    this.phase = 'ROPE_SWING';
    this.phaseTime = 0;
    this.totalRunTime = 0;
    this.cameraModeIdx = 0;

    // Rope pendulum state
    this.anchorPos = new THREE.Vector3(0, 240, -740);
    this.swingYaw = 0;
    this.ropeLength = 46;
    this.theta = -1.16;
    this.omega = 0.08;
    this.prevOmega = 0.08;
    this.forwardPeakCount = 0;
    this.apexMeter = 0;
    this.ropeRecoilT = 0;
    this.ropeReleaseEnd = new THREE.Vector3();

    // Running exit state
    this.runElapsed = 0;
    this.runDuration = 0.9;
    this.sprintPower = 0.35;
    this.runStride = 0;

    // Trick & scoring state
    this.activeTrick = null;
    this.queuedTrick = null;
    this.trickChain = [];
    this.distinctTricks = new Set();
    this.baseTrickPoints = 0;
    this.comboMult = 1;
    this.maxComboMult = 1;
    this.releaseMult = 1.0;
    this.releaseTag = '';
    this.lowPullMult = 1.0;
    this.lowPullTag = '';
    this.pullAltitude = 0;
    this.cleanOpeningBonus = 0;
    this.openingTag = '';
    this.lineTwistTimer = 0;
    this.currentAgl = 200;
    this.lastAlarmAt = -10;
    this.finalScore = 0;
    this.isNewPB = false;
    this.crashReason = '';

    // Callout toast timer
    this.calloutTimer = 0;
    this.calloutText = '';
    this.calloutSub = '';

    // Camera smoothing state
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._camInitialized = false;
    this._camFov = 70;
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._tmpC = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3(0, 1, 0);

    // Local input tracking (supplements main.js input cleanly)
    this._keys = {
      w: false,
      s: false,
      a: false,
      d: false,
      space: false,
    };
    this._handledKeyEvents = new WeakSet();
    this._uiPumpHeld = false;

    // Build 3D braided twin rope & anchor assembly
    this.ropeMesh = this._buildRopeMesh();
    if (this.scene) {
      this.scene.add(this.ropeMesh);
    }

    // Build scoped CSS + HUD + Finish modal + Mode Switcher pills
    this._dom = {};
    this._injectStyles();
    this._buildDom();
    this._injectModeSwitchers();

    // Capture-phase keyboard bindings (zero interference when !this.active)
    this._onKeyDownBound = (e) => this.handleKeyDown(e);
    this._onKeyUpBound = (e) => this.handleKeyUp(e);
    this._onBlurBound = () => {
      this._keys.w = this._keys.s = this._keys.a = this._keys.d = this._keys.space = false;
      this._uiPumpHeld = false;
    };
    window.addEventListener('keydown', this._onKeyDownBound, true);
    window.addEventListener('keyup', this._onKeyUpBound, true);
    window.addEventListener('blur', this._onBlurBound);
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  isActive() {
    return this.active;
  }

  enter(spotId = null, courseOverride = null) {
    if (spotId) {
      const idx = BASE_TRICK_SPOTS.findIndex((s) => s.id === spotId);
      if (idx >= 0) {
        this.spotIndex = idx;
        this.spot = BASE_TRICK_SPOTS[idx];
      }
    }

    this.active = true;
    document.body.classList.add('base-trick-active');
    if (this._dom.hud) this._dom.hud.classList.remove('hidden');
    if (this._dom.finish) this._dom.finish.classList.add('hidden');
    this._syncModePillStates();
    this._syncSpotButtons();

    this.sound?.unlock?.();

    // Ask host to load the matching 3D drop zone world
    if (this.onSwitchCourse) {
      const switched = this.onSwitchCourse(this.spot.courseId);
      if (switched && typeof switched === 'object') {
        this.currentCourse = switched;
      }
    }
    if (courseOverride) {
      this.currentCourse = courseOverride;
    }

    this.restart(this.currentCourse);
  }

  exit() {
    if (!this.active) return;
    this.active = false;
    document.body.classList.remove('base-trick-active');
    if (this._dom.hud) this._dom.hud.classList.add('hidden');
    if (this._dom.finish) this._dom.finish.classList.add('hidden');
    if (this.ropeMesh) this.ropeMesh.visible = false;

    this._clearPhysicsBaseFields();
    this._syncModePillStates();

    if (this.onExitToWingsuit) {
      this.onExitToWingsuit();
    }
  }

  selectSpot(spotId) {
    const idx = BASE_TRICK_SPOTS.findIndex((s) => s.id === spotId);
    if (idx < 0) return;
    this.spotIndex = idx;
    this.spot = BASE_TRICK_SPOTS[idx];
    this._syncSpotButtons();

    if (!this.active) {
      this.enter(spotId);
      return;
    }

    this.sound?.unlock?.();
    if (this.onSwitchCourse) {
      const switched = this.onSwitchCourse(this.spot.courseId);
      if (switched && typeof switched === 'object') {
        this.currentCourse = switched;
      }
    }
    this.restart(this.currentCourse);
  }

  nextSpot() {
    const nextIdx = (this.spotIndex + 1) % BASE_TRICK_SPOTS.length;
    this.selectSpot(BASE_TRICK_SPOTS[nextIdx].id);
  }

  setCourseRef(course) {
    if (course) this.currentCourse = course;
  }

  restart(courseRef = null) {
    if (courseRef) this.currentCourse = courseRef;
    const spot = this.spot;
    const course = this.currentCourse;

    this.phaseTime = 0;
    this.totalRunTime = 0;
    this.activeTrick = null;
    this.queuedTrick = null;
    this.trickChain = [];
    this.distinctTricks.clear();
    this.baseTrickPoints = 0;
    this.comboMult = 1;
    this.maxComboMult = 1;
    this.releaseMult = 1.0;
    this.releaseTag = '';
    this.lowPullMult = 1.0;
    this.lowPullTag = '';
    this.pullAltitude = 0;
    this.cleanOpeningBonus = 0;
    this.openingTag = '';
    this.lineTwistTimer = 0;
    this.finalScore = 0;
    this.isNewPB = false;
    this.crashReason = '';
    this.calloutTimer = 0;
    this.lastAlarmAt = -10;
    this.ropeRecoilT = 0;
    this._camInitialized = false;
    this._uiPumpHeld = false;

    if (this._dom.finish) this._dom.finish.classList.add('hidden');

    // Reset core WingsuitPhysics fields cleanly for BASE arena
    const p = this.physics;
    if (p) {
      p.isBaseMode = true;
      p.trickRotX = 0;
      p.trickRotY = 0;
      p.trickRotZ = 0;
      p.trickPose = spot.type === 'rope_swing' ? 'rope' : 'run';
      p.ropeSwingPose = spot.type === 'rope_swing';
      p.runExitStride = 0;
      p.chuteOpen = false;
      p.chuteDeployT = 0;
      p.crashed = false;
      p.landed = false;
      p.crashReason = '';
      p.tuck = 0;
      p.flare = 0;
      p.flareActive = 0;
      p.flareInput = 0;
      p.bankInput = 0;
      p.diveActive = 0;
      p.proximityMult = 1.0;
      p.proximityHeat = 0;
      p.airCushion = 0;
      p.streakCount = 0;
      p.streakTimer = 0;
      p.launchPhase = spot.type === 'running_exit' ? 'SPRINT' : 'FLYING';
      p.wingOpenT = 1.0;
      p.launchExitT = 1.0;
      p.roll = 0;
      p.pitch = 0;
      p.yaw = 0;
      p.rollRate = 0;
      p.yawRate = 0;
      p.pitchRate = 0;
    }

    if (spot.type === 'rope_swing') {
      this.phase = 'ROPE_SWING';
      this.ropeLength = spot.ropeLength || 48;
      this._resolveRopeAnchor(spot, course);

      // Start poised behind the arch/bridge (-66 deg) so jumper drops into a huge forward sweep right beneath it!
      this.theta = -1.16;
      this.omega = 0.14;
      this.prevOmega = this.omega;
      this.forwardPeakCount = 0;
      this.apexMeter = 0;

      this._applyPendulumPose(0.016);
      this.ropeMesh.visible = true;
      this._updateRopeMesh(this.anchorPos, p ? p.position : this.anchorPos, 0);
      this._showCallout(spot.badge, 'HOLD W/D TO PUMP · [SPACE] AT PEAK APEX!');
    } else {
      this.phase = 'RUN_EXIT';
      this.runElapsed = 0;
      this.runDuration = 0.9;
      this.sprintPower = 0.34;
      this.runStride = 0;
      this.ropeMesh.visible = false;

      const lx = course?.launchPos?.x ?? 0;
      const ly = (course?.launchPos?.y ?? spot.launchY ?? 405) + 1.05;
      const startZ = spot.runStartZ ?? 16;
      if (p) {
        p.position.set(lx, ly, startZ);
        p.velocity.set(0, 0, -14);
        p.yaw = course?.launchYaw ?? 0;
        p.pitch = -0.06;
        p.roll = 0;
        p.speed = 14;
        p.sprintT = 0;
      }
      this._showCallout(spot.badge, 'MASH OR HOLD [W] FOR MAX SEND EXIT!');
    }

    if (this.flyer && p) {
      this.flyer.resetTrails?.(p.position);
      this.flyer.update?.(0.016, p, 0, false);
    }

    this._renderTrickDockStates();
    this._renderTicker();
    this._updateHud(0);
  }

  reset() {
    this.restart(this.currentCourse);
  }

  getState() {
    return {
      active: this.active,
      spotId: this.spot.id,
      spotName: this.spot.name,
      spotType: this.spot.type,
      phase: this.phase,
      altitude: Math.round(this.currentAgl),
      score: this.phase === 'LANDED' ? this.finalScore : this._computeLiveScore(),
      baseTrickPoints: Math.round(this.baseTrickPoints),
      tricksLanded: this.trickChain.length,
      distinctTricks: this.distinctTricks.size,
      comboMult: this.comboMult,
      maxComboMult: this.maxComboMult,
      releaseMult: this.releaseMult,
      lowPullMult: this.lowPullMult,
      pullAltitude: this.pullAltitude,
      apexMeter: Number(this.apexMeter.toFixed(2)),
      activeTrick: this.activeTrick ? this.activeTrick.id : null,
      ropeVisible: Boolean(this.ropeMesh && this.ropeMesh.visible),
      crashed: this.phase === 'CRASHED',
      landed: this.phase === 'LANDED',
      personalBest: loadSpotPB(this.spot.id),
      cameraMode: BASE_CAMERA_MODES[this.cameraModeIdx],
    };
  }

  // ---------------------------------------------------------------------------
  // Input Handling
  // ---------------------------------------------------------------------------

  handleKeyDown(e) {
    if (!this.active || !e) return;
    if (this._handledKeyEvents.has(e)) return;
    this._handledKeyEvents.add(e);

    const code = e.code;

    if (code === 'KeyW' || code === 'ArrowUp') {
      if (!this._keys.w && this.phase === 'RUN_EXIT') {
        // Extra crisp tap boost for mashing W on running exit!
        this.sprintPower = Math.min(1, this.sprintPower + 0.16);
      }
      this._keys.w = true;
    }
    if (code === 'KeyS' || code === 'ArrowDown') this._keys.s = true;
    if (code === 'KeyA' || code === 'ArrowLeft') this._keys.a = true;
    if (code === 'KeyD' || code === 'ArrowRight') this._keys.d = true;

    if (code === 'Space') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const firstPress = !this._keys.space;
      this._keys.space = true;
      if (firstPress) {
        this._handlePrimaryAction();
      }
      return;
    }

    if (code === 'KeyR') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.restart();
      return;
    }

    if (code === 'KeyC') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this._cycleCamera();
      return;
    }

    if (code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.exit();
      return;
    }

    // Check 6 Aerial BASE Tricks (Q/1, E/2, Z/3, X/4, F/5, V/6)
    for (let i = 0; i < BASE_TRICKS.length; i++) {
      const trick = BASE_TRICKS[i];
      if (trick.keys.includes(code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.triggerTrick(trick.id);
        return;
      }
    }
  }

  handleKeyUp(e) {
    if (!e) return;
    const code = e.code;
    if (code === 'KeyW' || code === 'ArrowUp') this._keys.w = false;
    if (code === 'KeyS' || code === 'ArrowDown') this._keys.s = false;
    if (code === 'KeyA' || code === 'ArrowLeft') this._keys.a = false;
    if (code === 'KeyD' || code === 'ArrowRight') this._keys.d = false;
    if (code === 'Space') this._keys.space = false;
  }

  triggerTrick(trickId) {
    if (!this.active) return false;
    if (this.phase !== 'FREEFALL') {
      if (this.phase === 'ROPE_SWING') {
        this._showCallout('RELEASE ROPE FIRST!', 'HIT [SPACE] AT PEAK APEX TO START TRICKS!');
      }
      return false;
    }

    const spec = BASE_TRICKS.find((t) => t.id === trickId);
    if (!spec) return false;

    this.sound?.unlock?.();

    if (!this.activeTrick) {
      this._startTrick(spec);
      return true;
    }

    // Tony Hawk / SSX input buffering during final 45% of active trick!
    const frac = this.activeTrick.elapsed / this.activeTrick.duration;
    if (frac >= 0.55) {
      this.queuedTrick = spec;
      this._renderTrickDockStates();
      return true;
    }
    return false;
  }

  _startTrick(spec) {
    this.activeTrick = {
      ...spec,
      elapsed: 0,
    };
    this.queuedTrick = null;
    this.sound?.playDopplerWhoosh?.(0.65);
    this._renderTrickDockStates();
  }

  _handlePrimaryAction() {
    this.sound?.unlock?.();
    if (this.phase === 'ROPE_SWING') {
      this._releaseRope(false);
    } else if (this.phase === 'RUN_EXIT') {
      this.sprintPower = Math.min(1, this.sprintPower + 0.18);
    } else if (this.phase === 'FREEFALL') {
      this._deployBaseChute();
    } else if (this.phase === 'CRASHED' || this.phase === 'LANDED') {
      this.restart();
    }
  }

  _cycleCamera() {
    this.cameraModeIdx = (this.cameraModeIdx + 1) % BASE_CAMERA_MODES.length;
    if (this._dom.camBtnLbl) {
      this._dom.camBtnLbl.textContent = BASE_CAMERA_MODES[this.cameraModeIdx];
    }
    this._showCallout(BASE_CAMERA_MODES[this.cameraModeIdx], 'BASE ARENA CAMERA ANGLE');
  }

  // ---------------------------------------------------------------------------
  // Main 60 FPS Simulation & Render Sync
  // ---------------------------------------------------------------------------

  update(dt, timeSec, input = null, camera = null, course = null, archBounds = []) {
    if (!this.active) {
      if (this.ropeMesh && this.ropeMesh.visible) this.ropeMesh.visible = false;
      return false;
    }

    if (course && course !== this.currentCourse) {
      const needsReanchor = !this.currentCourse || this.currentCourse.id !== course.id;
      this.currentCourse = course;
      if (needsReanchor && this.phase === 'ROPE_SWING' && this.phaseTime < 0.25) {
        this._resolveRopeAnchor(this.spot, course);
      }
    }

    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
    this.phaseTime += safeDt;
    this.totalRunTime += safeDt;
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - safeDt);
    }

    const p = this.physics;
    const c = this.currentCourse;
    if (!p) return true;

    // Enforce BASE jumpsuit flag cleanly every frame
    p.isBaseMode = true;

    // Merge keyboard + host input safely
    const inW = this._keys.w || Boolean(input?.pitchDown) || this._uiPumpHeld;
    const inS = this._keys.s || Boolean(input?.pitchUp);
    const inA = this._keys.a || Boolean(input?.left);
    const inD = this._keys.d || Boolean(input?.right);
    const inSpace = this._keys.space || Boolean(input?.flare);

    const bankDir = (inA ? -1 : 0) + (inD ? 1 : 0) || THREE.MathUtils.clamp(input?.analogBank || 0, -1, 1);
    const pitchDir = (inS ? 1 : 0) + (inW ? -1 : 0) || THREE.MathUtils.clamp(input?.analogPitch || 0, -1, 1);

    if (this.phase === 'ROPE_SWING') {
      this._stepRopeSwing(safeDt, timeSec, inW || inD, bankDir);
    } else if (this.phase === 'RUN_EXIT') {
      this._stepRunningExit(safeDt, timeSec, inW, bankDir);
    } else if (this.phase === 'FREEFALL') {
      this._stepFreefall(safeDt, timeSec, bankDir, pitchDir);
    } else if (this.phase === 'CANOPY') {
      this._stepCanopy(safeDt, timeSec, {
        pitchDown: inW,
        pitchUp: inS,
        left: inA,
        right: inD,
        boost: false,
        flare: inSpace,
        analogPitch: input?.analogPitch || 0,
        analogBank: input?.analogBank || 0,
      }, c, archBounds);
    }

    // Animate released rope snapping back cleanly toward overhead anchor
    if (this.ropeRecoilT > 0) {
      this.ropeRecoilT += safeDt / 0.65;
      if (this.ropeRecoilT >= 1.0) {
        this.ropeRecoilT = 0;
        this.ropeMesh.visible = false;
      } else {
        const recoilEase = 1 - Math.pow(1 - this.ropeRecoilT, 3);
        const whip = Math.sin(this.ropeRecoilT * Math.PI * 4) * (1 - this.ropeRecoilT) * 2.4;
        this._tmpA.lerpVectors(this.ropeReleaseEnd, this.anchorPos, recoilEase);
        this._tmpA.x += whip;
        this._updateRopeMesh(this.anchorPos, this._tmpA, timeSec);
      }
    }

    // Compute live AGL altitude above terrain surface
    const groundY = c ? this.sampleTerrainHeight(c, p.position.x, p.position.z) : 10;
    this.currentAgl = Math.max(0, p.position.y - groundY);

    // Update 3D BASE jumper model & 3-stage pilot chute / canopy kinematics
    if (this.flyer) {
      this.flyer.update?.(safeDt, p, timeSec, false);
    }

    // Update dynamic BASE Trick Arena camera
    if (camera) {
      this._updateCamera(safeDt, timeSec, camera, c);
    }

    // Update continuous wind / chute audio cleanly
    if (this.sound?.updateFlight) {
      const mph = p.getSpeedMph ? p.getSpeedMph() : p.speed * 2.23694;
      const flyingSound = this.phase === 'FREEFALL' || this.phase === 'ROPE_SWING' || this.phase === 'CANOPY';
      this.sound.updateFlight(
        flyingSound ? mph : 0,
        this.activeTrick ? 0.55 : 0.15,
        this.phase === 'FREEFALL' && this.currentAgl < 105 ? 0.85 : 0.1,
        flyingSound,
        this.phase === 'CANOPY',
        p.flareActive || 0,
        p.bankInput || 0
      );
    }

    // Refresh live HUD DOM
    this._updateHud(timeSec);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Phase Implementations
  // ---------------------------------------------------------------------------

  _resolveRopeAnchor(spot, course) {
    // Snap directly into the exact 3D arch keystone or steel bridge truss underside so the rope never floats!
    if (spot.id === 'moab' && course?.arches && course.arches.length > 0) {
      const arch = course.arches[0];
      const az = arch.z;
      const ax = typeof course.centerX === 'function' ? course.centerX(az) + (arch.dx || 0) : 0;
      const ay = (arch.centerY || 186) + (arch.archHeight || 36) + 2.5;
      this.anchorPos.set(ax, ay, az);
    } else if ((spot.id === 'twinfalls' || spot.id === 'newriver') && course?.bridge) {
      const b = course.bridge;
      const bz = b.z;
      const bx = typeof course.centerX === 'function' ? course.centerX(bz) : 0;
      // Bridge lower steel arch chord at center sits at deckY - 7.5 - 11.5 = deckY - 19
      const by = (b.deckY || 320) - 16.5;
      this.anchorPos.set(bx, by, bz);
    } else {
      const az = spot.defaultAnchor?.z ?? -300;
      const ax = typeof course?.centerX === 'function' ? course.centerX(az) : 0;
      const ay = spot.defaultAnchor?.y ?? 320;
      this.anchorPos.set(ax, ay, az);
    }

    // Align swing vertical plane smoothly down the canyon centerline
    if (typeof course?.centerX === 'function') {
      const dx = course.centerX(this.anchorPos.z - 40) - course.centerX(this.anchorPos.z + 40);
      this.swingYaw = THREE.MathUtils.clamp(-Math.atan2(dx, 80), -0.42, 0.42);
    } else {
      this.swingYaw = 0;
    }
  }

  _stepRopeSwing(dt, timeSec, pumping, bankDir) {
    const L = this.ropeLength;
    const gPend = 15.2; // crisp visceral gravity pendulum feel
    const damping = 0.032;

    // Pumping with W / D injects extra tangential swing energy through the bottom arc!
    const pumpEfficiency = Math.max(0.15, Math.cos(this.theta));
    const pumpTorque = pumping ? (0.48 * pumpEfficiency * (this.omega >= 0 ? 1 : -0.65)) : 0;

    // Sub-step pendulum ODE for silky stability
    const sub = 2;
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      const alpha = -(gPend / L) * Math.sin(this.theta) - damping * this.omega + pumpTorque;
      this.omega += alpha * h;
      this.theta += this.omega * h;
    }
    this.theta = THREE.MathUtils.clamp(this.theta, -1.36, 1.38);

    // Count forward upswing peaks -> auto-release cleanly on peak #3!
    if (this.prevOmega > 0 && this.omega <= 0 && this.theta > 0.28) {
      this.forwardPeakCount += 1;
      if (this.forwardPeakCount >= 3) {
        this._releaseRope(true);
        return;
      }
    }
    this.prevOmega = this.omega;

    // Apex release meter peaks in the high-velocity forward upswing launch window!
    if (this.omega > 0.06 && this.theta > 0.05) {
      // Peaks near theta = 0.78 rad (45° forward upswing) where forward + upward loft is maximal!
      const centerDist = Math.abs(this.theta - 0.80);
      const windowScore = THREE.MathUtils.clamp(1.0 - centerDist / 0.62, 0, 1);
      const speedFactor = THREE.MathUtils.clamp(this.omega / 0.48, 0.35, 1.0);
      this.apexMeter = THREE.MathUtils.clamp(windowScore * speedFactor, 0, 1);
    } else {
      this.apexMeter = Math.max(0, this.apexMeter - dt * 2.8);
    }

    this._applyPendulumPose(dt, bankDir);
    this._updateRopeMesh(this.anchorPos, this.physics.position, timeSec);
  }

  _applyPendulumPose(_dt, bankDir = 0) {
    const p = this.physics;
    if (!p) return;
    const L = this.ropeLength;
    const fwdX = -Math.sin(this.swingYaw);
    const fwdZ = -Math.cos(this.swingYaw);

    const sinT = Math.sin(this.theta);
    const cosT = Math.cos(this.theta);

    p.position.set(
      this.anchorPos.x + fwdX * (L * sinT),
      this.anchorPos.y - L * cosT,
      this.anchorPos.z + fwdZ * (L * sinT)
    );

    const tangFwd = L * cosT * this.omega;
    const tangUp = L * sinT * this.omega;
    p.velocity.set(fwdX * tangFwd, tangUp, fwdZ * tangFwd);
    p.speed = p.velocity.length();

    p.yaw = this.swingYaw;
    p.pitch = THREE.MathUtils.clamp(this.theta * 0.68 - 0.14, -0.82, 0.88);
    p.roll = THREE.MathUtils.lerp(p.roll, bankDir * 0.28, 0.18);
    p.ropeSwingPose = true;
    p.trickPose = 'rope';
    p.runExitStride = 0;
    p.trickRotX = 0;
    p.trickRotY = 0;
    p.trickRotZ = 0;
    p.launchPhase = 'FLYING';
    p.wingOpenT = 1.0;
  }

  _releaseRope(isAuto = false) {
    const p = this.physics;
    if (!p || this.phase !== 'ROPE_SWING') return;

    const isPeak = !isAuto && this.apexMeter >= 0.72;
    const isGood = !isPeak && this.apexMeter >= 0.40;

    this.releaseMult = isPeak ? 2.0 : isGood ? 1.4 : 1.0;
    this.releaseTag = isPeak
      ? '⚡ PEAK APEX RELEASE! 2.0x'
      : isAuto
        ? 'PEAK #3 AUTO RELEASE · 1.2x'
        : isGood
          ? 'SOLID SWING RELEASE · 1.4x'
          : 'ROPE RELEASED · 1.0x';
    if (isAuto) this.releaseMult = 1.2;

    const fwdX = -Math.sin(this.swingYaw);
    const fwdZ = -Math.cos(this.swingYaw);
    const L = this.ropeLength;
    const rawFwd = Math.abs(L * Math.cos(this.theta) * this.omega);
    const rawUp = Math.max(0, L * Math.sin(Math.max(0.2, this.theta)) * Math.max(0.2, this.omega));

    // Heroic slingshot launch velocity ensuring huge canyon hang-time for 3-6 trick combos!
    const launchFwd = Math.max(18.5, rawFwd) + (isPeak ? 12.5 : isGood ? 7.5 : 4.5);
    const launchUp = Math.max(13.5, rawUp) + (isPeak ? 12.0 : isGood ? 7.5 : 5.0);

    p.velocity.set(fwdX * launchFwd, launchUp, fwdZ * launchFwd);
    p.speed = p.velocity.length();
    p.yaw = this.swingYaw;
    p.pitch = 0.25;
    p.roll = 0;
    p.ropeSwingPose = false;
    p.trickPose = 'layout';
    p.launchPhase = 'FLYING';
    p.wingOpenT = 1.0;

    // Trigger elastic rope recoil snap-back toward arch/bridge
    this.ropeReleaseEnd.copy(p.position);
    this.ropeRecoilT = 0.001;

    this.phase = 'FREEFALL';
    this.phaseTime = 0;

    if (this.sound?.playRopeRelease) {
      this.sound.playRopeRelease();
    } else {
      this.sound?.playWingSnap?.(isPeak);
    }

    this._showCallout(
      this.releaseTag,
      'MASH TRICKS [Q E Z X F V] · PULL [SPACE] AT 46M–98M!'
    );
    this._renderTrickDockStates();
  }

  _stepRunningExit(dt, _timeSec, holdingW, bankDir) {
    const p = this.physics;
    const c = this.currentCourse;
    if (!p) return;

    this.runElapsed += dt;
    const u = THREE.MathUtils.clamp(this.runElapsed / this.runDuration, 0, 1);

    if (holdingW) {
      this.sprintPower = Math.min(1, this.sprintPower + dt * 0.92);
    } else {
      this.sprintPower = Math.max(0.28, this.sprintPower - dt * 0.14);
    }

    const startZ = this.spot.runStartZ ?? 16;
    const endZ = this.spot.runEndZ ?? 0;
    const lx = c?.launchPos?.x ?? 0;
    const baseY = (c?.launchPos?.y ?? this.spot.launchY ?? 405) + 1.05;

    const runSpeed = THREE.MathUtils.lerp(9.5, 21.5 + this.sprintPower * 10.0, u);
    const zNow = THREE.MathUtils.lerp(startZ, endZ, Math.pow(u, 1.15));
    this.runStride += dt * (11.0 + this.sprintPower * 7.0);
    const strideBounce = Math.abs(Math.sin(this.runStride)) * 0.18 + (u > 0.85 ? (u - 0.85) * 2.4 : 0);

    p.position.set(
      THREE.MathUtils.clamp(p.position.x + bankDir * 3.8 * dt, lx - 2.6, lx + 2.6),
      baseY + strideBounce,
      zNow
    );
    p.yaw = THREE.MathUtils.clamp(-bankDir * 0.16, -0.25, 0.25);
    p.pitch = -0.10 * u;
    p.roll = bankDir * 0.12;
    p.speed = runSpeed;
    p.velocity.set(-Math.sin(p.yaw) * runSpeed, 0, -Math.cos(p.yaw) * runSpeed);
    p.launchPhase = 'SPRINT';
    p.sprintT = u;
    p.runExitStride = this.runStride;
    p.ropeSwingPose = false;
    p.trickPose = 'run';
    p.trickRotX = 0;
    p.trickRotY = 0;
    p.trickRotZ = 0;

    if (this.runElapsed >= this.runDuration) {
      const isMaxSend = this.sprintPower >= 0.78;
      const isGoodSend = !isMaxSend && this.sprintPower >= 0.50;
      this.releaseMult = isMaxSend ? 1.5 : isGoodSend ? 1.2 : 1.0;
      this.releaseTag = isMaxSend
        ? '⚡ MAX SEND! 1.5x'
        : isGoodSend
          ? 'STRONG CLIFF EXIT · 1.2x'
          : 'CLIFF EXIT · 1.0x';

      const launchFwd = 23.5 + this.sprintPower * 13.0;
      const launchUp = 5.5 + this.sprintPower * 7.2;

      p.velocity.set(
        -Math.sin(p.yaw) * launchFwd,
        launchUp,
        -Math.cos(p.yaw) * launchFwd
      );
      p.speed = p.velocity.length();
      p.launchPhase = 'FLYING';
      p.wingOpenT = 1.0;
      p.runExitStride = 0;
      p.trickPose = 'layout';

      this.phase = 'FREEFALL';
      this.phaseTime = 0;

      if (this.sound?.playRopeRelease) {
        this.sound.playRopeRelease();
      } else {
        this.sound?.playDopplerWhoosh?.(0.95);
      }

      this._showCallout(
        this.releaseTag,
        'CHAIN TRICKS [Q E Z X F V] · LOW PULL [SPACE] AT 46M–98M!'
      );
      this._renderTrickDockStates();
    }
  }

  _stepFreefall(dt, timeSec, bankDir, pitchDir) {
    const p = this.physics;
    const c = this.currentCourse;
    if (!p) return;

    // Real BASE freefall arc with exhilarating air-time & realistic terminal drag
    const gravity = 12.2;
    p.velocity.y -= gravity * dt;

    // Terminal velocity aerodynamic drag (caps vertical fall around ~46 m/s)
    const speedSq = p.velocity.lengthSq();
    const dragFactor = 0.0022 * Math.sqrt(speedSq);
    p.velocity.x *= Math.max(0, 1 - dragFactor * dt * 0.45);
    p.velocity.z *= Math.max(0, 1 - dragFactor * dt * 0.45);
    if (p.velocity.y < -46) {
      p.velocity.y = THREE.MathUtils.lerp(p.velocity.y, -46, dt * 4.5);
    }

    // Responsive freefall body steering & tracking
    p.yaw -= bankDir * 1.15 * dt;
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    // Subtle lateral track & forward dive/de-arch tracking control
    p.velocity.x += (rightX * bankDir * 9.5 + fwdX * Math.max(0, -pitchDir) * 8.0) * dt;
    p.velocity.z += (rightZ * bankDir * 9.5 + fwdZ * Math.max(0, -pitchDir) * 8.0) * dt;

    // Active Trick Kinematics (backflip gainer, front flip, barrel roll, corkscrew 720, superman track, double gainer!)
    if (this.activeTrick) {
      this.activeTrick.elapsed += dt;
      const rawT = THREE.MathUtils.clamp(this.activeTrick.elapsed / this.activeTrick.duration, 0, 1);
      const s = easeSmoothSpin(rawT);
      const id = this.activeTrick.id;

      if (id === 'gainer') {
        p.trickRotX = Math.PI * 2 * s;
        p.trickRotY = 0;
        p.trickRotZ = 0;
        p.trickPose = rawT > 0.14 && rawT < 0.84 ? 'layout' : 'tuck';
      } else if (id === 'frontflip') {
        p.trickRotX = -Math.PI * 2 * s;
        p.trickRotY = 0;
        p.trickRotZ = 0;
        p.trickPose = rawT > 0.12 && rawT < 0.86 ? 'tuck' : 'layout';
      } else if (id === 'barrel') {
        p.trickRotX = 0;
        p.trickRotY = 0;
        p.trickRotZ = Math.PI * 2 * s;
        p.trickPose = 'layout';
      } else if (id === 'corkscrew') {
        p.trickRotX = Math.PI * 2 * s;
        p.trickRotY = Math.PI * 4 * s;
        p.trickRotZ = Math.PI * 2 * s;
        p.trickPose = rawT > 0.15 && rawT < 0.82 ? 'tuck' : 'layout';
      } else if (id === 'superman') {
        p.trickRotX = -0.24 * Math.sin(rawT * Math.PI);
        p.trickRotY = 0;
        p.trickRotZ = Math.sin(rawT * Math.PI * 2) * 0.18;
        p.trickPose = 'superman';
        // Real Superman forward track boost — extends glide & gains horizontal canyon distance!
        p.velocity.x += fwdX * 16.5 * dt;
        p.velocity.z += fwdZ * 16.5 * dt;
        p.velocity.y += 4.6 * dt;
      } else if (id === 'double_gainer') {
        p.trickRotX = Math.PI * 4 * s;
        p.trickRotY = 0;
        p.trickRotZ = 0;
        p.trickPose = rawT > 0.08 && rawT < 0.90 ? 'tuck' : 'layout';
      }

      if (this.activeTrick.elapsed >= this.activeTrick.duration) {
        this._completeActiveTrick();
      }
    } else {
      // Smoothly neutralize trick rotations when coasting in arch/layout freefall
      const damp = Math.min(1, dt * 14);
      p.trickRotX *= 1 - damp;
      p.trickRotY *= 1 - damp;
      p.trickRotZ *= 1 - damp;
      p.trickPose = 'layout';
    }

    p.position.addScaledVector(p.velocity, dt);
    p.speed = p.velocity.length();
    p.launchPhase = 'FLYING';
    p.wingOpenT = 1.0;
    p.ropeSwingPose = false;
    p.runExitStride = 0;

    // Gentle canyon corridor guard so trick freefall stays safely over open valley air
    if (c && typeof c.centerX === 'function' && typeof c.halfWidth === 'function') {
      const cx = c.centerX(p.position.z);
      const maxLat = Math.max(28, c.halfWidth(p.position.z) * 0.56);
      const dx = p.position.x - cx;
      if (Math.abs(dx) > maxLat) {
        p.position.x = cx + Math.sign(dx) * maxLat;
        p.velocity.x *= 0.3;
      }
    }

    // Natural body flight pitch & bank beneath trick rotations
    const horizSpeed = Math.hypot(p.velocity.x, p.velocity.z);
    const velPitch = Math.atan2(p.velocity.y, Math.max(8, horizSpeed));
    p.pitch = THREE.MathUtils.lerp(p.pitch, THREE.MathUtils.clamp(velPitch * 0.45, -0.45, 0.22), Math.min(1, dt * 6));
    p.roll = THREE.MathUtils.lerp(p.roll, bankDir * 0.42, Math.min(1, dt * 8));

    // Critical BASE Altimeter check: Low-Pull Warning Alarm & <36m Bounce Crash!
    const groundY = c ? this.sampleTerrainHeight(c, p.position.x, p.position.z) : 10;
    const agl = p.position.y - groundY;
    this.currentAgl = Math.max(0, agl);

    if (agl <= 64 && agl >= 36 && timeSec - this.lastAlarmAt >= 0.28) {
      this.lastAlarmAt = timeSec;
      this.sound?.playLowPullAlarm?.();
    }

    if (agl < 36) {
      this._triggerBounceCrash();
    }
  }

  _completeActiveTrick() {
    const spec = this.activeTrick;
    this.activeTrick = null;

    if (this.physics) {
      this.physics.trickRotX = 0;
      this.physics.trickRotY = 0;
      this.physics.trickRotZ = 0;
      this.physics.trickPose = 'layout';
    }

    const isDistinct = !this.distinctTricks.has(spec.id);
    if (isDistinct) {
      this.distinctTricks.add(spec.id);
    }
    this.comboMult = Math.min(6, Math.max(1, this.distinctTricks.size));
    if (this.comboMult > this.maxComboMult) {
      this.maxComboMult = this.comboMult;
    }

    const awardedPts = isDistinct ? spec.points : Math.round(spec.points * 0.65);
    this.baseTrickPoints += awardedPts;
    this.trickChain.push({
      id: spec.id,
      short: spec.short,
      name: spec.name,
      points: awardedPts,
      distinct: isDistinct,
    });

    if (this.sound?.playTrickLand) {
      this.sound.playTrickLand(this.comboMult);
    } else {
      this.sound?.playStreakUp?.(this.comboMult);
    }

    this._showCallout(
      `+${awardedPts.toLocaleString()} ${spec.name}!`,
      isDistinct
        ? `${this.comboMult}x DISTINCT COMBO · ${this._computeLiveScore().toLocaleString()} PTS`
        : `REPEAT TRICK · ${this.comboMult}x COMBO · TRY NEW TRICKS FOR UP TO 6x!`
    );

    this._renderTicker();
    this._renderTrickDockStates();

    // Seamlessly fire queued trick if buffered!
    if (this.queuedTrick && this.phase === 'FREEFALL') {
      const next = this.queuedTrick;
      this.queuedTrick = null;
      this._startTrick(next);
    }
  }

  _deployBaseChute() {
    const p = this.physics;
    if (!p || this.phase !== 'FREEFALL') return;

    const agl = this.currentAgl;
    this.pullAltitude = Math.round(agl);

    if (agl < 36) {
      this._triggerBounceCrash();
      return;
    }

    // Evaluate real-world BASE Low-Pull multiplier!
    if (agl >= 46 && agl <= 98) {
      this.lowPullMult = 2.0;
      this.lowPullTag = '⚡ BALLS OF STEEL LOW PULL! 2.0x';
    } else if (agl >= 36 && agl < 46) {
      this.lowPullMult = 2.0;
      this.lowPullTag = '⚡ RAZOR-EDGE LOW PULL! 2.0x';
    } else if (agl <= 135) {
      this.lowPullMult = 1.25;
      this.lowPullTag = 'SOLID BASE PULL · 1.25x';
    } else {
      this.lowPullMult = 1.0;
      this.lowPullTag = 'HIGH SAFE PULL · 1.0x';
    }

    // Evaluate Clean Level Opening (+1,000) vs Mid-Flip Line Twist (0.45s recovery wobble!)
    const active = this.activeTrick;
    const midFlip = Boolean(
      active &&
      active.id !== 'superman' &&
      active.elapsed / active.duration > 0.14 &&
      active.elapsed / active.duration < 0.86
    );
    this.activeTrick = null;
    this.queuedTrick = null;

    if (!midFlip) {
      this.cleanOpeningBonus = 1000;
      this.openingTag = 'CLEAN OPENING! +1,000';
      this.lineTwistTimer = 0;
    } else {
      this.cleanOpeningBonus = 0;
      this.openingTag = 'LINE TWIST! RECOVERING (0.45s)';
      this.lineTwistTimer = 0.45;
    }

    p.trickRotX = 0;
    p.trickRotY = 0;
    p.trickRotZ = 0;
    p.trickPose = 'layout';
    p.launchPhase = 'FLYING';
    p.wingOpenT = 1.0;
    p.deployChute();

    this.phase = 'CANOPY';
    this.phaseTime = 0;

    if (this.sound?.playPilotChutePop) {
      this.sound.playPilotChutePop();
    } else {
      this.sound?.playChuteOpen?.();
    }

    this._showCallout(
      this.lowPullTag,
      `${this.openingTag} · PULLED AT ${this.pullAltitude}M — STEER & FLARE TO LAND!`
    );
    this._renderTrickDockStates();
    this._renderTicker();
  }

  _stepCanopy(dt, _timeSec, canopyInput, course, archBounds) {
    const p = this.physics;
    if (!p) return;

    // Brief 0.45s line-twist wobble recovery if pulled mid-flip!
    if (this.lineTwistTimer > 0) {
      this.lineTwistTimer = Math.max(0, this.lineTwistTimer - dt);
      const frac = this.lineTwistTimer / 0.45;
      p.trickRotY = Math.sin(frac * Math.PI * 5.0) * frac * 1.15;
      p.trickRotX = 0;
      p.trickRotZ = Math.cos(frac * Math.PI * 3.0) * frac * 0.22;
    } else {
      p.trickRotX = 0;
      p.trickRotY = 0;
      p.trickRotZ = 0;
    }
    p.trickPose = '';
    p.ropeSwingPose = false;
    p.runExitStride = 0;

    // Reuse existing steerable 9-cell ram-air canopy physics & touchdown check!
    if (course && typeof p.step === 'function') {
      p.step(dt, canopyInput, course, archBounds, 0);
      // Soft valley corridor keep-in under canopy so player lands cleanly in the gorge
      if (typeof course.centerX === 'function' && typeof course.halfWidth === 'function') {
        const cx = course.centerX(p.position.z);
        const maxLat = Math.max(32, course.halfWidth(p.position.z) * 0.62);
        const dx = p.position.x - cx;
        if (Math.abs(dx) > maxLat) {
          p.position.x = cx + Math.sign(dx) * maxLat;
        }
      }
    } else {
      // Fallback vertical glide if course unavailable
      p.chuteDeployT = Math.min(1, p.chuteDeployT + dt / 1.2);
      p.position.y -= 5.2 * dt;
      if (p.position.y <= 12) p.landed = true;
    }

    if (p.landed) {
      this._finishBaseJump();
    }
  }

  _triggerBounceCrash() {
    this.phase = 'CRASHED';
    this.phaseTime = 0;
    this.crashReason = 'BOUNCED! PULLED TOO LOW';
    this.activeTrick = null;
    this.queuedTrick = null;
    if (this.physics) {
      this.physics.crashed = true;
      this.physics.crashReason = this.crashReason;
      this.physics.velocity.set(0, 0, 0);
      this.physics.trickRotX = 0;
      this.physics.trickRotY = 0;
      this.physics.trickRotZ = 0;
    }
    this.sound?.playCrash?.();
    this._showFinishModal(true);
  }

  _finishBaseJump() {
    this.phase = 'LANDED';
    this.phaseTime = 0;
    this.finalScore = this._computeFinalScore();
    this.isNewPB = saveSpotPB(this.spot.id, this.finalScore);

    if (this.sound?.playFinish) {
      this.sound.playFinish(this.isNewPB || this.finalScore >= 10000);
    }

    this._showFinishModal(false);
  }

  _computeLiveScore() {
    return Math.round(
      this.baseTrickPoints * this.comboMult * this.releaseMult * this.lowPullMult +
        this.cleanOpeningBonus
    );
  }

  _computeFinalScore() {
    const safeLandingBonus = 500;
    return Math.round(
      this.baseTrickPoints * this.comboMult * this.releaseMult * this.lowPullMult +
        this.cleanOpeningBonus +
        safeLandingBonus
    );
  }

  // ---------------------------------------------------------------------------
  // Dynamic 3D Braided Twin Pendulum Rope
  // ---------------------------------------------------------------------------

  _buildRopeMesh() {
    const group = new THREE.Group();
    group.name = 'IMPOSSIBLE_BASE_ROPE_RIG';
    group.visible = false;

    const braidTex = createBraidedRopeTexture();
    const ropeMat = new THREE.MeshStandardMaterial({
      map: braidTex,
      roughness: 0.42,
      metalness: 0.08,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.24,
    });
    const tracerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    });

    const strandGeo = new THREE.CylinderGeometry(0.068, 0.068, 1, 8, 1, false);
    this._ropeStrandA = new THREE.Mesh(strandGeo, ropeMat);
    this._ropeStrandB = new THREE.Mesh(strandGeo, ropeMat);
    this._ropeStrandA.frustumCulled = false;
    this._ropeStrandB.frustumCulled = false;

    // Crisp white center tension tracer line for high readability against dark steel & sandstone
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -1, 0),
    ]);
    this._ropeTracer = new THREE.Line(lineGeo, tracerMat);
    this._ropeTracer.frustumCulled = false;

    // Engineered overhead IMPOSSIBLE® Navy/Royal-Blue anchor shackle ring
    const shackleGroup = new THREE.Group();
    const anchorBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.55, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x0d2856, roughness: 0.35, metalness: 0.7 })
    );
    const anchorRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.09, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0x2563eb })
    );
    anchorRing.position.y = -0.35;
    shackleGroup.add(anchorBlock, anchorRing);
    this._anchorShackle = shackleGroup;

    // Harness carabiner connector glowing dot at jumper back/hip
    this._harnessKnot = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa })
    );

    group.add(
      this._ropeStrandA,
      this._ropeStrandB,
      this._ropeTracer,
      this._anchorShackle,
      this._harnessKnot
    );
    return group;
  }

  _updateRopeMesh(anchorVec, harnessVec, timeSec) {
    if (!this.ropeMesh) return;
    this.ropeMesh.visible = true;

    this._anchorShackle.position.copy(anchorVec);
    this._harnessKnot.position.set(harnessVec.x, harnessVec.y + 0.32, harnessVec.z);

    // Lateral separation for authentic twin-line dynamic rope (like Moab Corona Arch!)
    const rightX = Math.cos(this.swingYaw);
    const rightZ = -Math.sin(this.swingYaw);
    const vib = Math.sin(timeSec * 28) * 0.025;

    const orientStrand = (mesh, anchorOff, harnessOff) => {
      const aX = anchorVec.x + rightX * anchorOff;
      const aY = anchorVec.y - 0.35;
      const aZ = anchorVec.z + rightZ * anchorOff;
      const bX = harnessVec.x + rightX * (harnessOff + vib);
      const bY = harnessVec.y + 0.32;
      const bZ = harnessVec.z + rightZ * (harnessOff + vib);

      this._tmpB.set(bX - aX, bY - aY, bZ - aZ);
      const len = Math.max(0.1, this._tmpB.length());
      mesh.position.set((aX + bX) * 0.5, (aY + bY) * 0.5, (aZ + bZ) * 0.5);
      mesh.quaternion.setFromUnitVectors(this._tmpUp, this._tmpB.normalize());
      mesh.scale.set(1, len, 1);
    };

    orientStrand(this._ropeStrandA, -0.34, -0.09);
    orientStrand(this._ropeStrandB, 0.34, 0.09);

    const posAttr = this._ropeTracer.geometry.attributes.position;
    posAttr.setXYZ(0, anchorVec.x, anchorVec.y - 0.35, anchorVec.z);
    posAttr.setXYZ(1, harnessVec.x, harnessVec.y + 0.32, harnessVec.z);
    posAttr.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------
  // Cinematic BASE Arena Camera
  // ---------------------------------------------------------------------------

  _updateCamera(dt, timeSec, camera, course) {
    const p = this.physics;
    if (!p) return;

    const mode = this.cameraModeIdx; // 0: CINEMATIC DRONE, 1: HERO SIDE, 2: WIDE CHASE
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    const desiredPos = this._tmpA;
    const desiredLook = this._tmpB;
    let targetFov = 68;

    if (this.phase === 'ROPE_SWING') {
      // Closer 11-14m framing aiming right at (p.x, p.y + 1.2, p.z) so BOTH jumper and taut braided rope
      // leading up to the Moab arch / bridge truss read clearly in the center-middle above the bottom dock!
      const sideSign = this.spot.id === 'moab' ? 1 : -1;
      if (mode === 1) {
        desiredPos.set(
          p.position.x + rightX * (11.2 * sideSign) - fwdX * 3.2,
          p.position.y + 1.8,
          p.position.z + rightZ * (11.2 * sideSign) - fwdZ * 3.2
        );
        desiredLook.set(p.position.x, p.position.y + 1.2, p.position.z);
        targetFov = 64;
      } else if (mode === 2) {
        desiredPos.set(
          p.position.x - fwdX * 12.2 + rightX * (4.5 * sideSign),
          p.position.y + 2.6,
          p.position.z - fwdZ * 12.2 + rightZ * (4.5 * sideSign)
        );
        desiredLook.set(p.position.x, p.position.y + 1.4, p.position.z);
        targetFov = 70 + this.apexMeter * 5;
      } else {
        desiredPos.set(
          p.position.x - fwdX * 8.6 + rightX * (8.4 * sideSign),
          p.position.y + 2.0,
          p.position.z - fwdZ * 8.6 + rightZ * (8.4 * sideSign)
        );
        desiredLook.set(p.position.x, p.position.y + 1.2, p.position.z);
        targetFov = 66 + this.apexMeter * 5;
      }
    } else if (this.phase === 'RUN_EXIT') {
      // Higher, tighter over-the-shoulder / side-3/4 cliff-edge sprint angle clearing foreground launch flags!
      const sideOff = mode === 1 ? 4.8 : 1.6;
      const backOff = mode === 1 ? 4.2 : 6.5;
      desiredPos.set(
        p.position.x - fwdX * backOff + rightX * sideOff,
        p.position.y + 2.4,
        p.position.z - fwdZ * backOff + rightZ * sideOff
      );
      desiredLook.set(
        p.position.x + fwdX * 12,
        p.position.y + 0.6,
        p.position.z + fwdZ * 12
      );
      targetFov = 68 + this.sprintPower * 8;
    } else if (this.phase === 'FREEFALL') {
      if (mode === 1) {
        // Dramatic level side Red Bull BASE gainer stunt angle!
        const sideDist = this.activeTrick ? 7.2 : 8.0;
        desiredPos.set(
          p.position.x + rightX * sideDist - fwdX * 1.8,
          p.position.y + 0.4,
          p.position.z + rightZ * sideDist - fwdZ * 1.8
        );
        desiredLook.set(p.position.x, p.position.y - 0.15, p.position.z);
        targetFov = 62;
      } else if (mode === 2) {
        // Trailing wide chase keeping jumper dead-center!
        const backDist = this.activeTrick ? 8.6 : 9.4;
        desiredPos.set(
          p.position.x - fwdX * backDist + rightX * 1.2,
          p.position.y + 1.4,
          p.position.z - fwdZ * backDist + rightZ * 1.2
        );
        desiredLook.set(p.position.x, p.position.y - 0.25, p.position.z);
        targetFov = 66 + THREE.MathUtils.clamp((p.speed - 20) / 40, 0, 1) * 8;
      } else {
        // CINEMATIC DRONE: beside/slightly behind & level with the jumper, smoothly orbiting subtly as tricks spin
        // so the flipping jumper fills ~25-35% of frame height DEAD-CENTER with canyon/bridge framing behind!
        const trickSpinOrbit = this.activeTrick
          ? Math.sin((this.activeTrick.elapsed / Math.max(0.01, this.activeTrick.duration)) * Math.PI) * 0.24
          : 0;
        const orbitAng = Math.sin(this.phaseTime * 0.55) * 0.18 + trickSpinOrbit;
        const cosO = Math.cos(orbitAng);
        const sinO = Math.sin(orbitAng);
        const zoomScale = this.activeTrick ? 0.90 : 1.0;
        const baseSide = 5.6 * zoomScale;
        const baseBack = 7.0 * zoomScale;
        const sideOff = baseSide * cosO - baseBack * sinO;
        const backOff = baseSide * sinO + baseBack * cosO;
        desiredPos.set(
          p.position.x + rightX * sideOff - fwdX * backOff,
          p.position.y + 0.5,
          p.position.z + rightZ * sideOff - fwdZ * backOff
        );
        desiredLook.set(p.position.x, p.position.y - 0.15, p.position.z);
        targetFov = 62 + THREE.MathUtils.clamp((p.speed - 20) / 40, 0, 1) * 6;
      }
    } else if (this.phase === 'CANOPY') {
      // Crisp elevated chase showcasing 3-stage pilot chute -> bridle -> 9-cell IMPOSSIBLE® canopy!
      desiredPos.set(
        p.position.x - fwdX * 11.6,
        p.position.y + 6.0,
        p.position.z - fwdZ * 11.6
      );
      desiredLook.set(
        p.position.x + fwdX * 16,
        p.position.y - 4.2,
        p.position.z + fwdZ * 16
      );
      targetFov = 68;
    } else {
      // LANDED / CRASHED hero orbit
      const ang = timeSec * 0.42;
      desiredPos.set(
        p.position.x + Math.sin(ang) * 10.5,
        p.position.y + 3.8,
        p.position.z + Math.cos(ang) * 10.5
      );
      desiredLook.set(p.position.x, p.position.y + 1.6, p.position.z);
      targetFov = 62;
    }

    // Keep camera safely above terrain
    if (course) {
      const camGround = this.sampleTerrainHeight(course, desiredPos.x, desiredPos.z);
      if (desiredPos.y < camGround + 2.4) desiredPos.y = camGround + 2.4;
    }

    if (!this._camInitialized) {
      this._camPos.copy(desiredPos);
      this._camLook.copy(desiredLook);
      this._camFov = targetFov;
      this._camInitialized = true;
    } else {
      // Carry jumper velocity into camera before offset damping so fast rope swings and freefall
      // launches never lag the jumper off the top or bottom of the viewport
      if (this.phase === 'FREEFALL' || this.phase === 'ROPE_SWING' || this.phase === 'RUN_EXIT') {
        this._camPos.addScaledVector(p.velocity, dt);
        this._camLook.addScaledVector(p.velocity, dt);
      }
      const posRate = this.phase === 'FREEFALL' ? 8.5 : 6.8;
      const lookRate = this.phase === 'FREEFALL' ? 16.0 : 12.5;
      this._camPos.lerp(desiredPos, Math.min(1, dt * posRate));
      this._camLook.lerp(desiredLook, Math.min(1, dt * lookRate));
      this._camFov += (targetFov - this._camFov) * Math.min(1, dt * 6.0);
    }

    if (course) {
      const liveGround = this.sampleTerrainHeight(course, this._camPos.x, this._camPos.z);
      if (this._camPos.y < liveGround + 2.0) this._camPos.y = liveGround + 2.0;
    }

    camera.position.copy(this._camPos);
    camera.lookAt(this._camLook);
    camera.fov = this._camFov;
    camera.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------------------
  // Scoped CSS & Self-Contained DOM Construction
  // ---------------------------------------------------------------------------

  _injectStyles() {
    document.getElementById('base-trick-mode-styles')?.remove();
    const style = document.createElement('style');
    style.id = 'base-trick-mode-styles';
    style.textContent = `
      /* Hide regular Wingsuit HUD cleanly ONLY when BASE Trick Arena is active */
      body.base-trick-active #hud-top,
      body.base-trick-active #hud-bottom,
      body.base-trick-active #callout-stack,
      body.base-trick-active #open-wings-prompt,
      body.base-trick-active #mobile-controls,
      body.base-trick-active #countdown-overlay,
      body.base-trick-active #gopro-visor,
      body.base-trick-active #fpv-osd,
      body.base-trick-active #title-overlay,
      body.base-trick-active #crash-overlay,
      body.base-trick-active #finish-overlay {
        display: none !important;
      }

      /* Mode Switcher Pills injected into Wingsuit Title Screen & Top HUD */
      .bt-mode-hud-btn {
        background: linear-gradient(135deg, #2563EB 0%, #0D2856 100%) !important;
        border: 1px solid #60A5FA !important;
        color: #FFFFFF !important;
        box-shadow: 0 0 14px rgba(37, 99, 235, 0.45);
        font-weight: 700 !important;
        letter-spacing: 0.06em;
      }
      .bt-mode-hud-btn:hover {
        background: linear-gradient(135deg, #3B82F6 0%, #2563EB 100%) !important;
        transform: translateY(-1px);
      }
      .bt-title-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 9px 16px;
        border-radius: 999px;
        border: 1px solid #2563EB;
        background: linear-gradient(135deg, rgba(13, 40, 86, 0.94) 0%, rgba(37, 99, 235, 0.88) 100%);
        color: #FFFFFF;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.09em;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 0 0 18px rgba(37, 99, 235, 0.45);
        transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
      }
      .bt-title-pill:hover {
        transform: translateY(-1px);
        background: linear-gradient(135deg, #2563EB 0%, #3B82F6 100%);
        box-shadow: 0 0 24px rgba(59, 130, 246, 0.68);
      }
      .bt-title-pill-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #FFFFFF;
        box-shadow: 0 0 8px #FFFFFF;
      }
      .bt-title-row-fallback {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin: 0 0 12px 0;
      }
      #wm-title-trigger-row {
        display: flex !important;
        justify-content: center;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      /* Root BASE Trick Arena HUD */
      #base-trick-hud {
        position: fixed;
        inset: 0;
        z-index: 42;
        pointer-events: none;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        color: #FFFFFF;
        user-select: none;
      }
      #base-trick-hud.hidden,
      #base-trick-finish.hidden {
        display: none !important;
      }

      /* Clean 2-Row Flex Header (Zero absolute-position collisions at 1280x720!) */
      .bt-top-bar {
        position: absolute;
        top: 10px;
        left: 14px;
        right: 14px;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        pointer-events: none;
      }
      .bt-top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        width: 100%;
        pointer-events: auto;
      }
      .bt-brand-cluster {
        display: flex;
        align-items: center;
        gap: 9px;
        flex-shrink: 0;
        background: rgba(0, 0, 0, 0.80);
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 9px;
        padding: 6px 11px;
        backdrop-filter: blur(8px);
      }
      .bt-logo {
        height: 16px;
        width: auto;
        display: block;
      }
      .bt-mode-tag {
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 19px;
        letter-spacing: 0.08em;
        color: #60A5FA;
        line-height: 1;
        border-left: 1px solid rgba(255, 255, 255, 0.22);
        padding-left: 9px;
        white-space: nowrap;
      }

      /* Row 1 Center: Inline Trick Score + Combo + Launch Bonus Pill */
      .bt-score-row {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        background: rgba(0, 0, 0, 0.82);
        border: 1px solid rgba(37, 99, 235, 0.7);
        border-radius: 10px;
        padding: 4px 14px;
        min-height: 36px;
        backdrop-filter: blur(8px);
        box-shadow: 0 6px 22px rgba(0, 0, 0, 0.5);
        white-space: nowrap;
        flex-shrink: 0;
      }
      .bt-score-lbl {
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.13em;
        color: #999999;
      }
      .bt-score-val {
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 30px;
        line-height: 0.92;
        letter-spacing: 0.04em;
        color: #FFFFFF;
        text-shadow: 0 0 14px rgba(37, 99, 235, 0.65);
      }
      .bt-combo-badge {
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 20px;
        letter-spacing: 0.06em;
        padding: 2px 8px;
        border-radius: 5px;
        background: #2563EB;
        color: #FFFFFF;
        line-height: 1.05;
      }
      .bt-bonus-chip {
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.08em;
        padding: 3px 7px;
        border-radius: 5px;
        background: #0D2856;
        border: 1px solid #60A5FA;
        color: #FFFFFF;
      }
      .bt-bonus-chip.hidden {
        display: none;
      }

      /* Row 1 Right: Camera, Retry & Exit Controls */
      .bt-top-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .bt-top-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: rgba(0, 0, 0, 0.82);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #FFFFFF;
        font-family: 'Inter', sans-serif;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        padding: 7px 10px;
        border-radius: 8px;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.14s ease;
      }
      .bt-btn-key {
        font-size: 9px;
        font-weight: 800;
        padding: 1px 5px;
        border-radius: 4px;
        background: rgba(255, 255, 255, 0.12);
        border: 1px solid rgba(255, 255, 255, 0.25);
        color: #93C5FD;
        line-height: 1.2;
      }
      .bt-top-btn:hover {
        background: #0D2856;
        border-color: #2563EB;
      }
      .bt-top-btn.exit-wingsuit {
        background: #0D2856;
        border-color: #2563EB;
        color: #FFFFFF;
      }
      .bt-top-btn.exit-wingsuit:hover {
        background: #2563EB;
      }

      /* Row 2: Compact Centered 6-Spot Switcher Strip */
      .bt-spot-row {
        display: flex;
        justify-content: center;
        margin-top: 6px;
        width: 100%;
        pointer-events: none;
      }
      .bt-spot-strip {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        flex-wrap: nowrap;
        background: rgba(0, 0, 0, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 9px;
        padding: 4px 5px;
        backdrop-filter: blur(8px);
        pointer-events: auto;
      }
      .bt-spot-btn {
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(13, 40, 86, 0.55);
        color: #D1D5DB;
        font-family: 'Inter', sans-serif;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        padding: 5px 9px;
        border-radius: 6px;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.14s ease;
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .bt-spot-btn:hover {
        background: rgba(37, 99, 235, 0.5);
        color: #FFFFFF;
        border-color: #60A5FA;
      }
      .bt-spot-btn.active {
        background: #2563EB;
        color: #FFFFFF;
        border-color: #FFFFFF;
        box-shadow: 0 0 14px rgba(37, 99, 235, 0.7);
      }
      .bt-spot-type {
        font-size: 9px;
        padding: 1px 5px;
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.42);
        color: #93C5FD;
      }
      .bt-spot-btn.active .bt-spot-type {
        background: #0D2856;
        color: #FFFFFF;
      }

      /* Compact Instruction Subtitle / Trick Chain Ticker directly below Row 2 */
      .bt-ticker-row {
        display: flex;
        justify-content: center;
        margin-top: 5px;
        width: 100%;
        pointer-events: none;
      }
      .bt-ticker {
        max-width: min(760px, calc(100vw - 140px));
        padding: 3px 12px;
        border-radius: 7px;
        background: rgba(0, 0, 0, 0.80);
        border: 1px solid rgba(255, 255, 255, 0.16);
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #93C5FD;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .bt-ticker strong {
        color: #FFFFFF;
      }

      /* Dynamic Floating Callout Banner anchored at top: 122px (never covers center jumper!) */
      .bt-callout {
        position: absolute;
        top: 122px;
        left: 50%;
        transform: translateX(-50%);
        padding: 6px 16px;
        border-radius: 10px;
        background: linear-gradient(135deg, rgba(13, 40, 86, 0.92), rgba(37, 99, 235, 0.92));
        border: 1px solid #FFFFFF;
        box-shadow: 0 0 24px rgba(37, 99, 235, 0.65);
        text-align: center;
        white-space: nowrap;
        pointer-events: none;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      .bt-callout.hidden {
        opacity: 0;
        transform: translateX(-50%) translateY(-6px) scale(0.97);
        pointer-events: none;
      }
      .bt-callout-title {
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 26px;
        letter-spacing: 0.07em;
        line-height: 1;
        color: #FFFFFF;
      }
      .bt-callout-sub {
        font-size: 9.5px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: #E0EEFF;
        margin-top: 2px;
      }

      /* Right-Side Vertical BASE Pull Altimeter Danger Bar */
      .bt-altimeter {
        position: absolute;
        right: 16px;
        top: 50%;
        transform: translateY(-50%);
        width: 78px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 10px 8px;
        border-radius: 12px;
        background: rgba(0, 0, 0, 0.84);
        border: 1px solid rgba(255, 255, 255, 0.18);
        backdrop-filter: blur(8px);
      }
      .bt-altimeter.low-pull-zone {
        border-color: #2563EB;
        box-shadow: 0 0 24px rgba(37, 99, 235, 0.85);
      }
      .bt-altimeter.danger-now {
        border-color: #FFFFFF;
        background: rgba(13, 40, 86, 0.95);
        box-shadow: 0 0 28px rgba(255, 255, 255, 0.85), 0 0 42px rgba(37, 99, 235, 0.95);
        animation: btPulseAlert 0.32s infinite alternate;
      }
      @keyframes btPulseAlert {
        from { transform: translateY(-50%) scale(1); }
        to { transform: translateY(-50%) scale(1.05); }
      }
      .bt-alt-kicker {
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.12em;
        color: #999999;
      }
      .bt-alt-val {
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 36px;
        line-height: 0.92;
        color: #FFFFFF;
      }
      .bt-alt-track {
        position: relative;
        width: 18px;
        height: 170px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        overflow: hidden;
      }
      .bt-alt-sweet {
        position: absolute;
        left: 0;
        right: 0;
        /* 46m..98m out of 380m scale => ~12%..26% from bottom */
        bottom: 12%;
        height: 14%;
        background: rgba(37, 99, 235, 0.58);
        border-top: 1px solid #93C5FD;
        border-bottom: 1px solid #FFFFFF;
      }
      .bt-alt-floor {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 9.5%;
        background: repeating-linear-gradient(
          -45deg,
          #FFFFFF,
          #FFFFFF 3px,
          #000000 3px,
          #000000 6px
        );
        opacity: 0.85;
      }
      .bt-alt-fill {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 60%;
        background: linear-gradient(180deg, #FFFFFF 0%, #3B82F6 45%, #0D2856 100%);
        transition: height 0.06s linear;
      }
      .bt-alt-status {
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.08em;
        text-align: center;
        color: #93C5FD;
        line-height: 1.2;
      }
      .bt-altimeter.danger-now .bt-alt-status {
        color: #FFFFFF;
      }

      /* Bottom Action Dock (Apex Release / Pull Chute CTA + 6 Clickable Trick Buttons) */
      .bt-bottom-dock {
        position: absolute;
        left: 50%;
        bottom: 14px;
        transform: translateX(-50%);
        width: min(860px, calc(100vw - 24px));
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 9px;
        pointer-events: auto;
      }

      .bt-cta-row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        width: 100%;
        flex-wrap: wrap;
      }
      .bt-meter-box {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 220px;
        padding: 8px 12px;
        border-radius: 10px;
        background: rgba(0, 0, 0, 0.82);
        border: 1px solid rgba(255, 255, 255, 0.18);
      }
      .bt-meter-box.hidden {
        display: none;
      }
      .bt-meter-head {
        display: flex;
        justify-content: space-between;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.09em;
        color: #93C5FD;
      }
      .bt-meter-track {
        height: 10px;
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.14);
        overflow: hidden;
        position: relative;
      }
      .bt-meter-sweet-zone {
        position: absolute;
        top: 0;
        bottom: 0;
        right: 0;
        width: 28%;
        background: rgba(37, 99, 235, 0.35);
        border-left: 1px dashed #FFFFFF;
      }
      .bt-meter-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #0D2856 0%, #2563EB 65%, #FFFFFF 100%);
        transition: width 0.05s linear;
      }

      .bt-primary-cta {
        border: 2px solid #60A5FA;
        background: linear-gradient(135deg, #0D2856 0%, #2563EB 100%);
        color: #FFFFFF;
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 28px;
        letter-spacing: 0.08em;
        padding: 8px 26px;
        border-radius: 11px;
        cursor: pointer;
        box-shadow: 0 0 22px rgba(37, 99, 235, 0.55);
        transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }
      .bt-primary-cta:hover {
        transform: translateY(-1px);
        background: linear-gradient(135deg, #2563EB 0%, #3B82F6 100%);
      }
      .bt-primary-cta.glow-peak {
        border-color: #FFFFFF;
        background: linear-gradient(135deg, #2563EB 0%, #60A5FA 100%);
        box-shadow: 0 0 32px rgba(96, 165, 250, 0.95), 0 0 12px #FFFFFF;
        animation: btCtaPulse 0.35s infinite alternate;
      }
      @keyframes btCtaPulse {
        from { transform: scale(1); }
        to { transform: scale(1.045); }
      }
      .bt-key-cap {
        font-family: 'Inter', sans-serif;
        font-size: 11px;
        font-weight: 800;
        padding: 3px 7px;
        border-radius: 5px;
        background: rgba(0, 0, 0, 0.45);
        border: 1px solid rgba(255, 255, 255, 0.45);
        color: #FFFFFF;
        letter-spacing: 0.06em;
      }

      .bt-pump-btn {
        border: 1px solid rgba(255, 255, 255, 0.25);
        background: rgba(0, 0, 0, 0.8);
        color: #FFFFFF;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.08em;
        padding: 10px 14px;
        border-radius: 10px;
        cursor: pointer;
      }
      .bt-pump-btn.hidden {
        display: none;
      }
      .bt-pump-btn:active {
        background: #2563EB;
      }

      /* 6-Trick Interactive Button Dock (Desktop + Mobile One-Tap!) */
      .bt-trick-dock {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 7px;
        width: 100%;
      }
      .bt-trick-btn {
        position: relative;
        overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.2);
        background: rgba(0, 0, 0, 0.84);
        color: #FFFFFF;
        border-radius: 9px;
        padding: 8px 6px 7px 6px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        transition: all 0.12s ease;
        backdrop-filter: blur(8px);
      }
      .bt-trick-btn:hover {
        border-color: #60A5FA;
        background: rgba(13, 40, 86, 0.92);
        transform: translateY(-2px);
      }
      .bt-trick-btn.disabled {
        opacity: 0.46;
      }
      .bt-trick-btn.active-spin {
        border-color: #FFFFFF;
        background: #2563EB;
        box-shadow: 0 0 18px rgba(37, 99, 235, 0.9);
      }
      .bt-trick-btn.queued {
        border-color: #93C5FD;
        box-shadow: 0 0 12px rgba(147, 197, 253, 0.65);
      }
      .bt-trick-btn.landed::after {
        content: '';
        position: absolute;
        top: 5px;
        right: 5px;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #60A5FA;
        box-shadow: 0 0 6px #60A5FA;
      }
      .bt-trick-key {
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #93C5FD;
      }
      .bt-trick-name {
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 20px;
        letter-spacing: 0.06em;
        line-height: 1;
        color: #FFFFFF;
      }
      .bt-trick-pts {
        font-size: 10px;
        font-weight: 700;
        color: #999999;
      }
      .bt-trick-btn.active-spin .bt-trick-pts,
      .bt-trick-btn.active-spin .bt-trick-key {
        color: #FFFFFF;
      }
      .bt-trick-prog {
        position: absolute;
        left: 0;
        bottom: 0;
        height: 3px;
        width: 0%;
        background: #FFFFFF;
      }

      /* BASE Trick Scoreboard / Crash Modal */
      #base-trick-finish {
        position: fixed;
        inset: 0;
        z-index: 60;
        background: rgba(0, 0, 0, 0.78);
        backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .bt-fin-card {
        width: min(560px, 100%);
        background: linear-gradient(160deg, #060D1A 0%, #000000 58%, #0D2856 100%);
        border: 1px solid #2563EB;
        border-radius: 16px;
        padding: 24px 26px;
        color: #FFFFFF;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85), 0 0 36px rgba(37, 99, 235, 0.38);
      }
      .bt-fin-brand {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .bt-fin-brand img {
        height: 20px;
      }
      .bt-fin-spot {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.11em;
        color: #93C5FD;
        text-transform: uppercase;
      }
      .bt-fin-badges {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 8px;
      }
      .bt-fin-pill {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.09em;
        padding: 4px 10px;
        border-radius: 6px;
        background: #2563EB;
        color: #FFFFFF;
        text-transform: uppercase;
      }
      .bt-fin-pill.navy {
        background: #0D2856;
        border: 1px solid #60A5FA;
      }
      .bt-fin-pill.white {
        background: #FFFFFF;
        color: #000000;
      }
      .bt-fin-pill.hidden {
        display: none;
      }
      .bt-fin-headline {
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 62px;
        line-height: 0.92;
        letter-spacing: 0.04em;
        color: #FFFFFF;
        margin: 4px 0 6px 0;
      }
      .bt-fin-chain {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.07em;
        color: #93C5FD;
        margin-bottom: 16px;
        line-height: 1.4;
      }
      .bt-fin-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 9px;
        margin-bottom: 18px;
      }
      .bt-fin-stat {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 10px;
        padding: 10px;
      }
      .bt-fin-stat-lbl {
        display: block;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.11em;
        color: #999999;
        margin-bottom: 4px;
      }
      .bt-fin-stat-val {
        font-family: 'League Gothic', Impact, sans-serif;
        font-size: 28px;
        letter-spacing: 0.05em;
        color: #FFFFFF;
        line-height: 1;
      }
      .bt-fin-stat-val.blue {
        color: #60A5FA;
      }
      .bt-fin-actions {
        display: flex;
        gap: 9px;
        flex-wrap: wrap;
      }
      .bt-fin-btn {
        flex: 1 1 140px;
        padding: 12px 14px;
        border-radius: 10px;
        font-family: 'Inter', sans-serif;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.09em;
        text-transform: uppercase;
        cursor: pointer;
        border: 1px solid transparent;
        transition: all 0.14s ease;
      }
      .bt-fin-btn.primary {
        background: #2563EB;
        color: #FFFFFF;
        border-color: #60A5FA;
      }
      .bt-fin-btn.primary:hover {
        background: #3B82F6;
      }
      .bt-fin-btn.secondary {
        background: #0D2856;
        color: #FFFFFF;
        border-color: #2563EB;
      }
      .bt-fin-btn.secondary:hover {
        background: #1D4ED8;
      }
      .bt-fin-btn.ghost {
        background: rgba(255, 255, 255, 0.08);
        color: #FFFFFF;
        border-color: rgba(255, 255, 255, 0.24);
      }
      .bt-fin-btn.ghost:hover {
        background: rgba(255, 255, 255, 0.16);
      }

      @media (max-width: 960px) {
        .bt-top-row {
          flex-wrap: wrap;
          justify-content: center;
        }
        .bt-spot-strip {
          flex-wrap: wrap;
        }
        .bt-callout {
          top: 168px;
        }
      }
      @media (max-width: 780px) {
        .bt-trick-dock {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        .bt-altimeter {
          width: 62px;
          right: 8px;
        }
        .bt-alt-track {
          height: 120px;
        }
        .bt-fin-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
    `;
    document.head.appendChild(style);
  }

  _buildDom() {
    document.getElementById('base-trick-hud')?.remove();
    document.getElementById('base-trick-finish')?.remove();

    // 1. Main BASE Trick Arena HUD
    const hud = document.createElement('div');
    hud.id = 'base-trick-hud';
    hud.className = 'hidden';

    // Clean 2-Row Flex Header (top: 10px, zero absolute-position overlap)
    const topBar = document.createElement('div');
    topBar.className = 'bt-top-bar';

    // Row 1: Left Brand Lockup | Center Inline Score Pill | Right Camera/Retry/Exit Buttons
    const topRow = document.createElement('div');
    topRow.className = 'bt-top-row';

    const brand = document.createElement('div');
    brand.className = 'bt-brand-cluster';
    const logo = document.createElement('img');
    logo.src = './brand/impossible-logo-white.png';
    logo.alt = 'IMPOSSIBLE®';
    logo.className = 'bt-logo';
    const modeTag = document.createElement('span');
    modeTag.className = 'bt-mode-tag';
    modeTag.textContent = `BASE TRICK ARENA · ${APP_VERSION}`;
    brand.append(logo, modeTag);

    const scoreRow = document.createElement('div');
    scoreRow.className = 'bt-score-row';
    const scoreLbl = document.createElement('span');
    scoreLbl.className = 'bt-score-lbl';
    scoreLbl.textContent = 'TRICK SCORE';
    const scoreVal = document.createElement('span');
    scoreVal.className = 'bt-score-val';
    scoreVal.textContent = '0';
    const comboBadge = document.createElement('span');
    comboBadge.className = 'bt-combo-badge';
    comboBadge.textContent = '1x COMBO';
    const bonusChip = document.createElement('span');
    bonusChip.className = 'bt-bonus-chip hidden';
    bonusChip.textContent = '';
    scoreRow.append(scoreLbl, scoreVal, comboBadge, bonusChip);

    const topActions = document.createElement('div');
    topActions.className = 'bt-top-actions';

    const camBtn = document.createElement('button');
    camBtn.type = 'button';
    camBtn.className = 'bt-top-btn';
    const camKey = document.createElement('span');
    camKey.className = 'bt-btn-key';
    camKey.textContent = 'C';
    const camBtnLbl = document.createElement('span');
    camBtnLbl.textContent = 'CAMERA';
    camBtn.append(camKey, camBtnLbl);
    camBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._cycleCamera();
    });
    this._dom.camBtnLbl = camBtnLbl;

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'bt-top-btn';
    const retryKey = document.createElement('span');
    retryKey.className = 'bt-btn-key';
    retryKey.textContent = 'R';
    const retryLbl = document.createElement('span');
    retryLbl.textContent = 'RETRY';
    retryBtn.append(retryKey, retryLbl);
    retryBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.restart();
    });

    const exitBtn = document.createElement('button');
    exitBtn.id = 'btn-base-exit-wingsuit';
    exitBtn.type = 'button';
    exitBtn.className = 'bt-top-btn exit-wingsuit';
    exitBtn.textContent = '← WINGSUIT MODE';
    exitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.exit();
    });

    topActions.append(camBtn, retryBtn, exitBtn);
    topRow.append(brand, scoreRow, topActions);

    // Row 2: Clean Centered 6-Spot Pills on ONE line at 1280px
    const spotRow = document.createElement('div');
    spotRow.className = 'bt-spot-row';
    const spotStrip = document.createElement('nav');
    spotStrip.className = 'bt-spot-strip';
    spotStrip.setAttribute('aria-label', 'BASE Trick Spots');
    this._dom.spotBtns = {};
    BASE_TRICK_SPOTS.forEach((spot) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bt-spot-btn';
      btn.dataset.spot = spot.id;
      const lbl = document.createElement('span');
      lbl.textContent = spot.shortName;
      const badge = document.createElement('span');
      badge.className = 'bt-spot-type';
      badge.textContent = spot.type === 'rope_swing' ? 'ROPE' : 'RUN';
      btn.append(lbl, badge);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectSpot(spot.id);
      });
      spotStrip.appendChild(btn);
      this._dom.spotBtns[spot.id] = btn;
    });
    spotRow.appendChild(spotStrip);

    // Compact Instruction Subtitle / Trick Chain Ticker directly below Row 2
    const tickerRow = document.createElement('div');
    tickerRow.className = 'bt-ticker-row';
    const ticker = document.createElement('div');
    ticker.className = 'bt-ticker';
    ticker.textContent = 'READY TO SEND · CHAIN DISTINCT TRICKS FOR UP TO 6x COMBO!';
    tickerRow.appendChild(ticker);

    topBar.append(topRow, spotRow, tickerRow);

    // Floating Callout Banner at top: 122px (below header, well above center jumper)
    const callout = document.createElement('div');
    callout.className = 'bt-callout hidden';
    const calloutTitle = document.createElement('div');
    calloutTitle.className = 'bt-callout-title';
    const calloutSub = document.createElement('div');
    calloutSub.className = 'bt-callout-sub';
    callout.append(calloutTitle, calloutSub);

    // Right Vertical Pull Altimeter Danger Bar
    const altimeter = document.createElement('div');
    altimeter.className = 'bt-altimeter';
    const altKicker = document.createElement('div');
    altKicker.className = 'bt-alt-kicker';
    altKicker.textContent = 'PULL ALT';
    const altVal = document.createElement('div');
    altVal.className = 'bt-alt-val';
    altVal.textContent = '220M';
    const altTrack = document.createElement('div');
    altTrack.className = 'bt-alt-track';
    const altFill = document.createElement('div');
    altFill.className = 'bt-alt-fill';
    const altSweet = document.createElement('div');
    altSweet.className = 'bt-alt-sweet';
    const altFloor = document.createElement('div');
    altFloor.className = 'bt-alt-floor';
    altTrack.append(altFill, altSweet, altFloor);
    const altStatus = document.createElement('div');
    altStatus.className = 'bt-alt-status';
    altStatus.textContent = 'SWINGING';
    altimeter.append(altKicker, altVal, altTrack, altStatus);

    // Bottom Dock: Phase CTA + Apex/Sprint Meter + 6 Clickable Trick Buttons
    const bottomDock = document.createElement('div');
    bottomDock.className = 'bt-bottom-dock';

    const ctaRow = document.createElement('div');
    ctaRow.className = 'bt-cta-row';

    const meterBox = document.createElement('div');
    meterBox.className = 'bt-meter-box';
    const meterHead = document.createElement('div');
    meterHead.className = 'bt-meter-head';
    const meterLbl = document.createElement('span');
    meterLbl.textContent = 'APEX RELEASE METER';
    const meterPct = document.createElement('span');
    meterPct.textContent = '0%';
    meterHead.append(meterLbl, meterPct);
    const meterTrack = document.createElement('div');
    meterTrack.className = 'bt-meter-track';
    const meterFill = document.createElement('div');
    meterFill.className = 'bt-meter-fill';
    const meterSweet = document.createElement('div');
    meterSweet.className = 'bt-meter-sweet-zone';
    meterTrack.append(meterFill, meterSweet);
    meterBox.append(meterHead, meterTrack);

    const pumpBtn = document.createElement('button');
    pumpBtn.type = 'button';
    pumpBtn.className = 'bt-pump-btn';
    pumpBtn.textContent = 'HOLD [W] PUMP SWING';
    const setPump = (v) => {
      this._uiPumpHeld = v;
      if (v && this.phase === 'RUN_EXIT') {
        this.sprintPower = Math.min(1, this.sprintPower + 0.16);
      }
    };
    pumpBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setPump(true);
    });
    pumpBtn.addEventListener('pointerup', () => setPump(false));
    pumpBtn.addEventListener('pointerleave', () => setPump(false));
    pumpBtn.addEventListener('pointercancel', () => setPump(false));

    const primaryCta = document.createElement('button');
    primaryCta.id = 'btn-base-primary-cta';
    primaryCta.type = 'button';
    primaryCta.className = 'bt-primary-cta';
    const primaryCtaText = document.createElement('span');
    primaryCtaText.textContent = 'RELEASE ROPE';
    const primaryCtaKey = document.createElement('span');
    primaryCtaKey.className = 'bt-key-cap';
    primaryCtaKey.textContent = 'SPACE';
    primaryCta.append(primaryCtaText, primaryCtaKey);
    primaryCta.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._handlePrimaryAction();
    });

    ctaRow.append(meterBox, pumpBtn, primaryCta);

    // 6-Trick Clickable / Tappable Dock
    const trickDock = document.createElement('div');
    trickDock.className = 'bt-trick-dock';
    this._dom.trickBtns = {};
    BASE_TRICKS.forEach((trick) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bt-trick-btn';
      btn.dataset.trick = trick.id;

      const k = document.createElement('span');
      k.className = 'bt-trick-key';
      k.textContent = trick.keyLabel;

      const n = document.createElement('span');
      n.className = 'bt-trick-name';
      n.textContent = trick.short;

      const pts = document.createElement('span');
      pts.className = 'bt-trick-pts';
      pts.textContent = `+${trick.points.toLocaleString()}`;

      const prog = document.createElement('div');
      prog.className = 'bt-trick-prog';

      btn.append(k, n, pts, prog);
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.triggerTrick(trick.id);
      });

      trickDock.appendChild(btn);
      this._dom.trickBtns[trick.id] = { btn, prog };
    });

    bottomDock.append(ctaRow, trickDock);

    hud.append(topBar, callout, altimeter, bottomDock);
    document.body.appendChild(hud);

    // 2. Finish / Bounce Scoreboard Modal
    const finish = document.createElement('section');
    finish.id = 'base-trick-finish';
    finish.className = 'hidden';

    const card = document.createElement('div');
    card.className = 'bt-fin-card';

    const fBrand = document.createElement('div');
    fBrand.className = 'bt-fin-brand';
    const fLogo = document.createElement('img');
    fLogo.src = './brand/impossible-logo-white.png';
    fLogo.alt = 'IMPOSSIBLE®';
    const fSpot = document.createElement('span');
    fSpot.className = 'bt-fin-spot';
    fBrand.append(fLogo, fSpot);

    const fBadges = document.createElement('div');
    fBadges.className = 'bt-fin-badges';
    const fBadgeMain = document.createElement('span');
    fBadgeMain.className = 'bt-fin-pill';
    const fBadgeOpen = document.createElement('span');
    fBadgeOpen.className = 'bt-fin-pill navy';
    const fBadgePB = document.createElement('span');
    fBadgePB.className = 'bt-fin-pill white hidden';
    fBadgePB.textContent = 'NEW PERSONAL BEST';
    fBadges.append(fBadgeMain, fBadgeOpen, fBadgePB);

    const fHeadline = document.createElement('div');
    fHeadline.className = 'bt-fin-headline';
    const fChain = document.createElement('div');
    fChain.className = 'bt-fin-chain';

    const fGrid = document.createElement('div');
    fGrid.className = 'bt-fin-grid';
    const makeStat = (label, blue = false) => {
      const box = document.createElement('div');
      box.className = 'bt-fin-stat';
      const l = document.createElement('span');
      l.className = 'bt-fin-stat-lbl';
      l.textContent = label;
      const v = document.createElement('span');
      v.className = blue ? 'bt-fin-stat-val blue' : 'bt-fin-stat-val';
      v.textContent = '0';
      box.append(l, v);
      fGrid.appendChild(box);
      return v;
    };

    const stTricks = makeStat('TRICKS LANDED');
    const stCombo = makeStat('MAX COMBO', true);
    const stLaunch = makeStat('LAUNCH BONUS', true);
    const stPullAlt = makeStat('PULL ALTITUDE');
    const stLowPull = makeStat('LOW-PULL MULT', true);
    const stPB = makeStat('PERSONAL BEST');

    const fActions = document.createElement('div');
    fActions.className = 'bt-fin-actions';

    const btnAgain = document.createElement('button');
    btnAgain.id = 'btn-bt-jump-again';
    btnAgain.type = 'button';
    btnAgain.className = 'bt-fin-btn primary';
    btnAgain.textContent = 'JUMP AGAIN [R]';
    btnAgain.addEventListener('click', (e) => {
      e.stopPropagation();
      this.restart();
    });

    const btnNext = document.createElement('button');
    btnNext.id = 'btn-bt-next-spot';
    btnNext.type = 'button';
    btnNext.className = 'bt-fin-btn secondary';
    btnNext.textContent = 'NEXT SPOT →';
    btnNext.addEventListener('click', (e) => {
      e.stopPropagation();
      this.nextSpot();
    });

    const btnBack = document.createElement('button');
    btnBack.id = 'btn-bt-back-wingsuit';
    btnBack.type = 'button';
    btnBack.className = 'bt-fin-btn ghost';
    btnBack.textContent = 'BACK TO WINGSUIT';
    btnBack.addEventListener('click', (e) => {
      e.stopPropagation();
      this.exit();
    });

    fActions.append(btnAgain, btnNext, btnBack);
    card.append(fBrand, fBadges, fHeadline, fChain, fGrid, fActions);
    finish.appendChild(card);
    document.body.appendChild(finish);

    Object.assign(this._dom, {
      hud,
      finish,
      scoreVal,
      comboBadge,
      bonusChip,
      ticker,
      callout,
      calloutTitle,
      calloutSub,
      altimeter,
      altVal,
      altFill,
      altStatus,
      meterBox,
      meterLbl,
      meterPct,
      meterFill,
      pumpBtn,
      primaryCta,
      primaryCtaText,
      primaryCtaKey,
      fSpot,
      fBadgeMain,
      fBadgeOpen,
      fBadgePB,
      fHeadline,
      fChain,
      stTricks,
      stCombo,
      stLaunch,
      stPullAlt,
      stLowPull,
      stPB,
      btnAgain,
    });
  }

  _injectModeSwitchers() {
    document.getElementById('btn-base-trick-arena')?.remove();
    document.getElementById('btn-title-base-tricks')?.remove();

    // 1. Top HUD pill right beside WORLD MAP
    const hudRight =
      document.getElementById('hud-top-right') ||
      document.querySelector('#hud-top .hud-right') ||
      document.querySelector('.hud-right');

    if (hudRight) {
      const hudBtn = document.createElement('button');
      hudBtn.id = 'btn-base-trick-arena';
      hudBtn.type = 'button';
      hudBtn.className = 'hud-btn bt-mode-hud-btn';
      hudBtn.title = `Enter BASE / Rope Swing Trick Arena (${BASE_TRICK_SPOTS.length} Spots)`;
      const k = document.createElement('span');
      k.className = 'btn-key';
      k.textContent = '⚡';
      const lbl = document.createElement('span');
      lbl.textContent = 'BASE TRICKS';
      hudBtn.append(k, lbl);
      hudBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.enter(this.spot.id);
      });

      const worldMapBtn = document.getElementById('btn-world-map');
      if (worldMapBtn && worldMapBtn.parentNode === hudRight) {
        worldMapBtn.after(hudBtn);
      } else {
        hudRight.prepend(hudBtn);
      }
      this._dom.hudModeBtn = hudBtn;
    }

    // 2. Title Screen pill right beside VIEW GLOBAL DROP MAP
    const titlePill = document.createElement('button');
    titlePill.id = 'btn-title-base-tricks';
    titlePill.type = 'button';
    titlePill.className = 'bt-title-pill';

    const dot = document.createElement('span');
    dot.className = 'bt-title-pill-dot';
    const text = document.createElement('span');
    text.textContent = `BASE / ROPE SWING TRICK ARENA (${BASE_TRICK_SPOTS.length} SPOTS)`;
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    titlePill.append(dot, text, arrow);

    titlePill.addEventListener('click', (e) => {
      e.stopPropagation();
      this.enter('moab');
    });

    const wmRow = document.getElementById('wm-title-trigger-row');
    if (wmRow) {
      wmRow.appendChild(titlePill);
    } else {
      const titleGrid =
        document.getElementById('title-courses') ||
        document.querySelector('#title-overlay .dropzone-grid');
      if (titleGrid && titleGrid.parentNode) {
        const row = document.createElement('div');
        row.className = 'bt-title-row-fallback';
        row.appendChild(titlePill);
        titleGrid.parentNode.insertBefore(row, titleGrid);
      }
    }
    this._dom.titleModeBtn = titlePill;
  }

  // ---------------------------------------------------------------------------
  // HUD Rendering Helpers
  // ---------------------------------------------------------------------------

  _syncModePillStates() {
    if (this._dom.hudModeBtn) {
      this._dom.hudModeBtn.classList.toggle('active', this.active);
    }
  }

  _syncSpotButtons() {
    if (!this._dom.spotBtns) return;
    Object.entries(this._dom.spotBtns).forEach(([id, btn]) => {
      btn.classList.toggle('active', id === this.spot.id);
    });
  }

  _showCallout(title, sub = '') {
    this.calloutText = title;
    this.calloutSub = sub;
    this.calloutTimer = 2.0;
    if (this._dom.calloutTitle) this._dom.calloutTitle.textContent = title;
    if (this._dom.calloutSub) this._dom.calloutSub.textContent = sub;
    if (this._dom.callout) this._dom.callout.classList.remove('hidden');
  }

  _renderTicker() {
    if (!this._dom.ticker) return;
    if (this.trickChain.length === 0) {
      this._dom.ticker.textContent =
        this.phase === 'ROPE_SWING'
          ? `${this.spot.name} · HOLD W/D TO PUMP · HIT [SPACE] AT PEAK APEX!`
          : this.phase === 'RUN_EXIT'
            ? `${this.spot.name} · HOLD OR MASH [W] FOR MAX SEND EXIT!`
            : 'AIRBORNE · PRESS Q/E/Z/X/F/V OR TAP TRICKS BELOW TO BUILD A 6x COMBO!';
      return;
    }

    const recent = this.trickChain.slice(-6).map((t) => t.short).join(' + ');
    const prefix = this.trickChain.length > 6 ? '… + ' : '';
    const livePts = this._computeLiveScore().toLocaleString();
    this._dom.ticker.innerHTML = `${prefix}<strong>${recent}</strong> · ${this.comboMult}x COMBO · <strong>${livePts} PTS</strong>`;
  }

  _renderTrickDockStates() {
    const canTrick = this.phase === 'FREEFALL';
    BASE_TRICKS.forEach((trick) => {
      const entry = this._dom.trickBtns?.[trick.id];
      if (!entry) return;
      const isSpinning = Boolean(this.activeTrick && this.activeTrick.id === trick.id);
      const isQueued = Boolean(this.queuedTrick && this.queuedTrick.id === trick.id);
      const isLanded = this.distinctTricks.has(trick.id);

      entry.btn.classList.toggle('disabled', !canTrick);
      entry.btn.classList.toggle('active-spin', isSpinning);
      entry.btn.classList.toggle('queued', isQueued);
      entry.btn.classList.toggle('landed', isLanded);
      if (!isSpinning) {
        entry.prog.style.width = '0%';
      }
    });
  }

  _updateHud(_timeSec) {
    const d = this._dom;
    if (!d.hud) return;

    // Score & multipliers
    const liveScore = this.phase === 'LANDED' ? this.finalScore : this._computeLiveScore();
    d.scoreVal.textContent = liveScore.toLocaleString();
    d.comboBadge.textContent = `${this.comboMult}x COMBO`;

    const bonusParts = [];
    if (this.releaseMult > 1.0) bonusParts.push(`LAUNCH ${this.releaseMult.toFixed(1)}x`);
    if (this.lowPullMult > 1.0) bonusParts.push(`LOW PULL ${this.lowPullMult.toFixed(1)}x`);
    if (this.cleanOpeningBonus > 0) bonusParts.push(`CLEAN +1,000`);
    if (bonusParts.length > 0) {
      d.bonusChip.textContent = bonusParts.join(' · ');
      d.bonusChip.classList.remove('hidden');
    } else {
      d.bonusChip.classList.add('hidden');
    }

    if (this.calloutTimer <= 0) {
      d.callout.classList.add('hidden');
    }

    // Active trick progress bar
    if (this.activeTrick) {
      const entry = d.trickBtns?.[this.activeTrick.id];
      if (entry) {
        const pct = THREE.MathUtils.clamp((this.activeTrick.elapsed / this.activeTrick.duration) * 100, 0, 100);
        entry.prog.style.width = `${pct.toFixed(1)}%`;
      }
    }

    // Vertical Pull Altimeter Danger Bar
    const aglInt = Math.round(this.currentAgl);
    d.altVal.textContent = `${aglInt}M`;
    const fillPct = THREE.MathUtils.clamp((this.currentAgl / 380) * 100, 2, 100);
    d.altFill.style.height = `${fillPct.toFixed(1)}%`;

    const inLowPull = this.phase === 'FREEFALL' && this.currentAgl >= 46 && this.currentAgl <= 98;
    const inDangerNow = this.phase === 'FREEFALL' && this.currentAgl < 46;
    d.altimeter.classList.toggle('low-pull-zone', inLowPull);
    d.altimeter.classList.toggle('danger-now', inDangerNow);

    if (this.phase === 'ROPE_SWING') {
      d.altStatus.textContent = 'ROPE SWING';
    } else if (this.phase === 'RUN_EXIT') {
      d.altStatus.textContent = 'CLIFF SPRINT';
    } else if (this.phase === 'CANOPY') {
      d.altStatus.textContent = 'CANOPY GLIDE';
    } else if (this.phase === 'LANDED') {
      d.altStatus.textContent = 'LANDED';
    } else if (this.phase === 'CRASHED') {
      d.altStatus.textContent = 'BOUNCED!';
    } else if (inDangerNow) {
      d.altStatus.textContent = 'PULL NOW!!';
    } else if (inLowPull) {
      d.altStatus.textContent = 'LOW PULL 2.0x!';
    } else if (this.currentAgl <= 125) {
      d.altStatus.textContent = 'PREPARE PULL';
    } else {
      d.altStatus.textContent = 'CHAIN TRICKS';
    }

    // Bottom Phase CTA & Apex / Sprint Meter
    if (this.phase === 'ROPE_SWING') {
      d.meterBox.classList.remove('hidden');
      d.pumpBtn.classList.remove('hidden');
      d.pumpBtn.textContent = 'HOLD [W/D] PUMP SWING';
      d.meterLbl.textContent = 'APEX RELEASE METER';
      const pct = Math.round(this.apexMeter * 100);
      d.meterPct.textContent = pct >= 72 ? `${pct}% · PEAK 2.0x!` : `${pct}%`;
      d.meterFill.style.width = `${pct}%`;

      d.primaryCtaText.textContent = this.apexMeter >= 0.72 ? '⚡ PEAK APEX RELEASE!' : 'RELEASE ROPE';
      d.primaryCtaKey.textContent = 'SPACE';
      d.primaryCta.classList.toggle('glow-peak', this.apexMeter >= 0.72);
    } else if (this.phase === 'RUN_EXIT') {
      d.meterBox.classList.remove('hidden');
      d.pumpBtn.classList.remove('hidden');
      d.pumpBtn.textContent = 'TAP / HOLD [W] SPRINT';
      d.meterLbl.textContent = 'EXIT VELOCITY';
      const pct = Math.round(this.sprintPower * 100);
      d.meterPct.textContent = pct >= 78 ? `${pct}% · MAX SEND 1.5x!` : `${pct}%`;
      d.meterFill.style.width = `${pct}%`;

      d.primaryCtaText.textContent = 'BOOST SPRINT!';
      d.primaryCtaKey.textContent = 'W / SPACE';
      d.primaryCta.classList.toggle('glow-peak', this.sprintPower >= 0.78);
    } else if (this.phase === 'FREEFALL') {
      d.meterBox.classList.add('hidden');
      d.pumpBtn.classList.add('hidden');
      if (inDangerNow) {
        d.primaryCtaText.textContent = `⚠ PULL NOW!! (${aglInt}M)`;
      } else if (inLowPull) {
        d.primaryCtaText.textContent = `⚡ PULL CHUTE · LOW PULL 2.0x! (${aglInt}M)`;
      } else {
        d.primaryCtaText.textContent = `PULL CHUTE (${aglInt}M)`;
      }
      d.primaryCtaKey.textContent = 'SPACE';
      d.primaryCta.classList.toggle('glow-peak', inLowPull || inDangerNow);
    } else if (this.phase === 'CANOPY') {
      d.meterBox.classList.add('hidden');
      d.pumpBtn.classList.add('hidden');
      d.primaryCtaText.textContent = 'HOLD [S / SPACE] FLARE TO LAND · A/D STEER';
      d.primaryCtaKey.textContent = `${aglInt}M`;
      d.primaryCta.classList.remove('glow-peak');
    } else {
      d.meterBox.classList.add('hidden');
      d.pumpBtn.classList.add('hidden');
      d.primaryCtaText.textContent = 'JUMP AGAIN';
      d.primaryCtaKey.textContent = 'R / SPACE';
      d.primaryCta.classList.remove('glow-peak');
    }
  }

  _showFinishModal(isCrash) {
    const d = this._dom;
    if (!d.finish) return;

    const pb = loadSpotPB(this.spot.id);
    d.fSpot.textContent = `${this.spot.name} · ${this.spot.location}`;

    if (isCrash) {
      d.fBadgeMain.textContent = 'IMPACT · NO CANOPY';
      d.fBadgeOpen.textContent = 'MINIMUM PULL ALTITUDE: 36M';
      d.fBadgePB.classList.add('hidden');
      d.fHeadline.textContent = 'BOUNCED! PULLED TOO LOW';
      const lostPts = this._computeLiveScore().toLocaleString();
      d.fChain.textContent =
        this.trickChain.length > 0
          ? `LOST ${lostPts} PTS (${this.trickChain.length} TRICKS) — PULL BETWEEN 46M–98M FOR 2.0x BALLS OF STEEL BONUS!`
          : 'PULL [SPACE] BETWEEN 46M–98M FOR 2.0x BALLS OF STEEL LOW PULL — NEVER BELOW 36M!';
      d.stTricks.textContent = `${this.trickChain.length}`;
      d.stCombo.textContent = `${this.maxComboMult}x`;
      d.stLaunch.textContent = `${this.releaseMult.toFixed(1)}x`;
      d.stPullAlt.textContent = '<36M';
      d.stLowPull.textContent = '0.0x';
      d.stPB.textContent = pb.toLocaleString();
      d.btnAgain.textContent = 'INSTANT RETRY [R]';
    } else {
      d.fBadgeMain.textContent = 'SAFE CANOPY LANDING · +500';
      d.fBadgeOpen.textContent = this.openingTag || 'CLEAN OPENING';
      d.fBadgePB.classList.toggle('hidden', !this.isNewPB);
      d.fHeadline.textContent = `${this.finalScore.toLocaleString()} PTS`;
      const chainText =
        this.trickChain.length > 0
          ? this.trickChain.map((t) => t.short).join(' + ')
          : 'CLEAN BASE JUMP — MASH Q / E / Z / X / F / V NEXT RUN FOR MASSIVE COMBOS!';
      d.fChain.textContent = chainText;
      d.stTricks.textContent = `${this.trickChain.length}`;
      d.stCombo.textContent = `${this.maxComboMult}x`;
      d.stLaunch.textContent = `${this.releaseMult.toFixed(1)}x`;
      d.stPullAlt.textContent = `${this.pullAltitude}M`;
      d.stLowPull.textContent = `${this.lowPullMult.toFixed(1)}x`;
      d.stPB.textContent = pb.toLocaleString();
      d.btnAgain.textContent = 'JUMP AGAIN [R]';
    }

    d.finish.classList.remove('hidden');
  }

  _clearPhysicsBaseFields() {
    const p = this.physics;
    if (!p) return;
    p.isBaseMode = false;
    p.trickRotX = 0;
    p.trickRotY = 0;
    p.trickRotZ = 0;
    p.trickPose = '';
    p.ropeSwingPose = false;
    p.runExitStride = 0;
  }

  dispose() {
    this.exit();
    window.removeEventListener('keydown', this._onKeyDownBound, true);
    window.removeEventListener('keyup', this._onKeyUpBound, true);
    window.removeEventListener('blur', this._onBlurBound);
    if (this.scene && this.ropeMesh) {
      this.scene.remove(this.ropeMesh);
    }
    document.getElementById('base-trick-hud')?.remove();
    document.getElementById('base-trick-finish')?.remove();
    document.getElementById('btn-base-trick-arena')?.remove();
    document.getElementById('btn-title-base-tricks')?.remove();
    document.getElementById('base-trick-mode-styles')?.remove();
  }
}
