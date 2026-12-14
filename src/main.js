import * as THREE from 'three';
import './style.css';
import { COURSES, COURSE_ORDER, getCourseRings, sampleTerrainHeight, evaluateProximity } from './courses.js';
import { WingsuitPhysics } from './physics.js';
import { WingsuitFlyer, createGhostFlyer } from './flyer.js';
import { WorldBuilder } from './worldBuilder.js';
import { RingSystem } from './rings.js';
import { SoundEngine } from './audio.js';
import {
  GhostRecorder,
  encodeChallenge,
  decodeChallenge,
  savePersonalBest,
  loadPersonalBest,
  buildSyntheticGhost,
  sampleGhostAt,
} from './ghost.js';
import { formatTime, renderMedalPostcard } from './postcard.js';
import { CinematicFX } from './fxOverlay.js';
import { initWorldMap } from './worldMap.js';
import { BaseTrickMode } from './baseTrickMode.js';
import { APP_VERSION } from './version.js';

document.title = `IMPOSSIBLE®: WINGSUIT ${APP_VERSION}`;
document.querySelectorAll('[data-app-version]').forEach((el) => {
  el.textContent = APP_VERSION;
});

// Load official IMPOSSIBLE® white horizontal split logo for WebGL textures & X Postcard
const logoImg = new Image();
logoImg.crossOrigin = 'anonymous';
logoImg.src = './brand/impossible-logo-white.png';

// DOM refs
const canvas = document.getElementById('game-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');

const elTime = document.getElementById('hud-time');
const elRings = document.getElementById('hud-rings');
const elProx = document.getElementById('hud-prox');
const elGold = document.getElementById('hud-gold');
const elCue = document.getElementById('hud-cue');
const elSpeed = document.getElementById('hud-speed');
const elSpeedBar = document.getElementById('speed-bar');
const elAlt = document.getElementById('hud-alt');
const elAltBar = document.getElementById('alt-bar');
const elClearance = document.getElementById('hud-clearance');
const elCamLabel = document.getElementById('cam-label');
const elTitleCamVal = document.getElementById('title-cam-val');
const elMuteLabel = document.getElementById('mute-label');
const elVisor = document.getElementById('gopro-visor');
const elFpvOsd = document.getElementById('fpv-osd');
const elFpvHorizon = document.getElementById('fpv-horizon');
const elProxVig = document.getElementById('prox-vignette');
const elProxBanner = document.getElementById('prox-banner');
const elProxBannerVal = document.getElementById('prox-banner-val');
const elStreakBanner = document.getElementById('streak-banner');
const elStreakVal = document.getElementById('streak-val');
const elStreakPts = document.getElementById('streak-pts');
const elStreakFill = document.getElementById('streak-fill');
const elSpeedSub = document.getElementById('hud-speed-sub');
const elReplayBar = document.getElementById('replay-bar');
const elReplayTime = document.getElementById('replay-time');
const elReplayAngleLbl = document.getElementById('replay-angle-label');
const elPhotoBar = document.getElementById('photo-bar');
const elMobileControls = document.getElementById('mobile-controls');
const elEventToast = document.getElementById('event-toast');
const elGhostDelta = document.getElementById('ghost-delta');
const elOpenWingsPrompt = document.getElementById('open-wings-prompt');
const elOpenWingsCursor = document.getElementById('open-wings-cursor');

const elCountdown = document.getElementById('countdown-overlay');
const elCountNum = document.getElementById('countdown-num');
const elCountSub = document.getElementById('countdown-sub');
const elTitleOverlay = document.getElementById('title-overlay');
const elChallengeBanner = document.getElementById('challenge-banner');
const elChallengeText = document.getElementById('challenge-text');
const elCrashOverlay = document.getElementById('crash-overlay');
const elCrashReason = document.getElementById('crash-reason');
const elFinishOverlay = document.getElementById('finish-overlay');

// Renderer tuned for locked 60 FPS Retina crispness (DPR capped at 1.35)
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true, // Enables crisp live flight screenshot for X Medal Postcard!
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Scene & Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.25, 5200);
scene.add(camera);

// Crisp Directional Sunlight (shadows dynamically track the flyer!) + Hemisphere Alpine Fill
const sunLight = new THREE.DirectionalLight(0xfff3dc, 3.1);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1536, 1536);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 1400;
const shadowExtent = 265;
sunLight.shadow.camera.left = -shadowExtent;
sunLight.shadow.camera.right = shadowExtent;
sunLight.shadow.camera.top = shadowExtent;
sunLight.shadow.camera.bottom = -shadowExtent;
sunLight.shadow.bias = -0.00035;
sunLight.shadow.normalBias = 0.06;
scene.add(sunLight);
scene.add(sunLight.target);

const hemiLight = new THREE.HemisphereLight(0x8cc0f8, 0x3b4e38, 1.05);
scene.add(hemiLight);

// Subsystems
const physics = new WingsuitPhysics();
const flyer = new WingsuitFlyer(logoImg);
scene.add(flyer.root);
scene.add(flyer.leftTrail.mesh);
scene.add(flyer.rightTrail.mesh);
camera.add(flyer.goproRig);

function warmupChuteTextures() {
  if (!renderer || !flyer || typeof flyer.getWarmupTextures !== 'function') return;
  try {
    const textures = flyer.getWarmupTextures();
    for (let i = 0; i < textures.length; i++) {
      if (textures[i]) renderer.initTexture(textures[i]);
    }
  } catch (err) {
    console.warn('[Wingsuit] GPU texture warmup skipped:', err);
  }
}

let _didFrame1ChuteWarmup = false;
function renderWithFrame1ChuteWarmup() {
  if (_didFrame1ChuteWarmup) {
    renderer.render(scene, camera);
    return;
  }
  _didFrame1ChuteWarmup = true;
  warmupChuteTextures();

  // Temporarily reveal all deferred chute, pilot-chute, toggle, brake-line, dynamic-wing, reticle & ghost meshes
  // at sub-pixel scale (0.0001) during Frame 1's live render so BOTH main-pass AND shadow-map WebGL programs
  // compile and link in the exact real canvas pipeline with ZERO visual flash and ZERO cold chute-pull freeze!
  const targets = [
    flyer.chuteGroup,
    flyer.pilotChuteRig,
    flyer.leftToggle,
    flyer.rightToggle,
    flyer.brakeLines,
    flyer.dynLeftWing,
    flyer.dynRightWing,
    flyer.dynTailWing,
    typeof landingReticle !== 'undefined' ? landingReticle : null,
    typeof ghostMesh !== 'undefined' ? ghostMesh : null,
  ].filter(Boolean);

  const savedVis = targets.map((o) => o.visible);
  const savedScales = targets.map((o) => o.scale.clone());
  const savedReticlePos = typeof landingReticle !== 'undefined' ? landingReticle.position.clone() : null;
  const savedGhostPos = typeof ghostMesh !== 'undefined' ? ghostMesh.position.clone() : null;
  const savedFrustum = [];

  for (let i = 0; i < targets.length; i++) {
    const obj = targets[i];
    obj.visible = true;
    obj.scale.setScalar(0.0001);
    obj.traverse((child) => {
      if (child.isMesh || child.isLine || child.isLineSegments) {
        savedFrustum.push([child, child.frustumCulled]);
        child.frustumCulled = false;
      }
    });
  }
  if (typeof landingReticle !== 'undefined') landingReticle.position.copy(flyer.root.position);
  if (typeof ghostMesh !== 'undefined') ghostMesh.position.copy(flyer.root.position);

  renderer.render(scene, camera);

  for (let i = 0; i < targets.length; i++) {
    targets[i].visible = savedVis[i];
    targets[i].scale.copy(savedScales[i]);
  }
  if (typeof landingReticle !== 'undefined' && savedReticlePos) landingReticle.position.copy(savedReticlePos);
  if (typeof ghostMesh !== 'undefined' && savedGhostPos) ghostMesh.position.copy(savedGhostPos);
  for (let i = 0; i < savedFrustum.length; i++) {
    savedFrustum[i][0].frustumCulled = savedFrustum[i][1];
  }
}

logoImg.onload = () => {
  flyer.refreshLogoTextures(logoImg);
  warmupChuteTextures();
};

const ghostMesh = createGhostFlyer();
scene.add(ghostMesh);

const worldBuilder = new WorldBuilder(renderer, scene, logoImg);
const ringSystem = new RingSystem(scene);
const sound = new SoundEngine();
const ghostRecorder = new GhostRecorder();
const cinematicFX = new CinematicFX(scene);

// Game State
let currentCourseId = 'lauterbrunnen';
let currentCourse = COURSES[currentCourseId];
let archBounds = [];
let courseRings = [];
let activeGhost = null;
let urlChallengeGhost = null;

let state = 'TITLE'; // TITLE | COUNTDOWN | FLYING | REPLAY | FINISH | CRASHED
const CAMERA_MODES = ['fpv_drone', 'fpv_pilot', 'chase_3p'];
let cameraMode = 'fpv_drone';
let isFirstPerson = false;
let runTime = 0;
let countdownTimer = 0;
let lastCountDigit = 4;
let ringBoostTimer = 0;
let toastTimer = 0;
let lastPostcardUrl = '';
let lastShareUrl = '';
let actionSnapshotCanvas = document.createElement('canvas');
let capturedActionShot = false;

// Replay & Photo Freeze state
let lastReplayRun = null;
let replayTime = 0;
let replayAngle = 0; // 0 = ORBIT DRONE, 1 = FPV DRONE, 2 = 3P CHASE
const REPLAY_ANGLES = ['ORBIT DRONE', 'FPV DRONE', '3P CHASE'];
let photoMode = false;
let photoOrbitYaw = 0.55;
let photoOrbitPitch = 0.28;
let photoOrbitDist = 7.5;
let photoDragId = null;
let photoDragLastX = 0;
let photoDragLastY = 0;
let touchEnabled = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (('ontouchstart' in window) && window.innerWidth <= 1024);

// True Spring-Damped FPV Chase Drone Camera Physics Body (3rd-Person POV)
const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();
const dronePos = new THREE.Vector3();
const droneVel = new THREE.Vector3();
const droneLook = new THREE.Vector3();
const droneLookVel = new THREE.Vector3();
let droneRoll = 0;
let droneRollVel = 0;
let droneFov = 66;
let droneChuteBlend = 0;
let launchExitCamT = 1.0;

// Reusable scratch vectors (zero GC allocations inside 60 FPS render loop)
const tmpFwd = new THREE.Vector3();
const tmpUp = new THREE.Vector3();
const tmpWorldUp = new THREE.Vector3(0, 1, 0);
const tmpPathFwd = new THREE.Vector3();
const tmpPathRight = new THREE.Vector3();
const tmpDesiredPos = new THREE.Vector3();
const tmpDesiredLook = new THREE.Vector3();
const tmpDisp = new THREE.Vector3();
const tmpRelVel = new THREE.Vector3();
const tmpAcc = new THREE.Vector3();
const tmpOffset = new THREE.Vector3();
const tmpGhostPos = new THREE.Vector3();
const tmpGhostRot = new THREE.Euler(0, 0, 0, 'YXZ');

// Input state (keyboard + optional mouse-drag / pointer-steered analog flight)
const input = {
  pitchDown: false,
  pitchUp: false,
  left: false,
  right: false,
  boost: false,
  flare: false,
  analogPitch: 0,
  analogBank: 0,
};

// Optional Mouse-Drag / Pointer-Steered Flight state (hold Left Mouse Button on canvas!)
let pointerSteerActive = false;
let pointerSteerId = null;
let pointerStartX = 0;
let pointerStartY = 0;

// FPS rolling tracker
let fpsFrameCount = 0;
let fpsAcc = 0;
let currentFps = 60;

// Resize handler
function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setSize(w, h);
  fxCanvas.width = w;
  fxCanvas.height = h;
}
window.addEventListener('resize', onResize);
onResize();

// 3D Ground-Projected Canopy Touchdown Aim Reticle (Pilotwings-style live landing spot indicator!)
const landingReticle = new THREE.Group();
const reticleOuterMat = new THREE.MeshBasicMaterial({
  color: 0x2563eb,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const reticleInnerMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.92,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const reticleOuterRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.1, 36), reticleOuterMat);
reticleOuterRing.rotation.x = -Math.PI * 0.5;
landingReticle.add(reticleOuterRing);
const reticleCenterDot = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), reticleInnerMat);
reticleCenterDot.rotation.x = -Math.PI * 0.5;
reticleCenterDot.position.y = 0.05;
landingReticle.add(reticleCenterDot);
const reticleSpire = new THREE.Mesh(
  new THREE.CylinderGeometry(0.14, 0.35, 14, 8, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
);
reticleSpire.position.y = 7.0;
landingReticle.add(reticleSpire);
landingReticle.visible = false;
scene.add(landingReticle);

// Parse ?challenge= URL parameter if present
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.has('challenge')) {
  const decoded = decodeChallenge(urlParams.get('challenge'));
  if (decoded && COURSES[decoded.courseId]) {
    urlChallengeGhost = decoded;
    currentCourseId = decoded.courseId;
    elChallengeBanner.classList.remove('hidden');
    elChallengeText.textContent = `GHOST CHALLENGE LOADED · BEAT ${formatTime(decoded.timeSec)} ON ${COURSES[decoded.courseId].name}`;
  }
}

let worldMap = null;
let baseTrickMode = null;

function updateCourseSelectors() {
  document.querySelectorAll('.course-pill, .dz-card').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.course === currentCourseId);
  });
  worldMap?.setActive(currentCourseId);
}

function loadCourse(courseId, autoStart = false) {
  if (!COURSES[courseId]) return;
  currentCourseId = courseId;
  currentCourse = COURSES[courseId];
  updateCourseSelectors();

  elGold.textContent = formatTime(currentCourse.goldTime);
  archBounds = worldBuilder.build(currentCourse, sunLight, hemiLight);
  courseRings = getCourseRings(currentCourse);
  ringSystem.load(courseRings);
  cinematicFX.setCourse(currentCourse);

  // Select Ghost: URL Challenge > Personal Best > Gold Pace Ghost
  if (urlChallengeGhost && urlChallengeGhost.courseId === courseId) {
    activeGhost = urlChallengeGhost;
  } else {
    activeGhost = loadPersonalBest(courseId) || buildSyntheticGhost(currentCourse, courseRings);
  }

  resetRunState();
  if (autoStart) {
    startCountdown();
  } else {
    state = 'TITLE';
    elTitleOverlay.classList.remove('hidden');
    elCountdown.classList.add('hidden');
    if (elFpvOsd) elFpvOsd.classList.add('hidden');
  }
}

/**
 * Compute ideal JohnnyFPV / Red Bull chase drone anchor position, look-ahead target,
 * Dutch roll tilt, and dynamic speed/dive FOV around the wingsuiter.
 */
function computeChaseDroneTargets(outPos, outLook, timeSec = 0) {
  const mph = physics.getSpeedMph();
  const speedNorm = THREE.MathUtils.clamp((mph - 95) / 73, 0, 1);
  const steepDive = THREE.MathUtils.clamp((-physics.pitch - 0.16) / 0.52, 0, 1);
  const flareSwoop = THREE.MathUtils.clamp(physics.flare + Math.max(0, physics.pitch + 0.06) * 2.2, 0, 1);
  const chuteT = droneChuteBlend;

  // Build horizon-anchored flight-path basis so hard 60-deg rolls swing OUTSIDE the turn cleanly
  // Under canopy, keep basis strictly yaw-horizontal so pitching/flaring doesn't whip camera vertically!
  const effectivePitch = physics.pitch * (1 - chuteT);
  const cp = Math.cos(effectivePitch);
  tmpPathFwd.set(-Math.sin(physics.yaw) * cp, Math.sin(effectivePitch), -Math.cos(physics.yaw) * cp).normalize();
  if (!physics.chuteOpen && physics.velocity.lengthSq() > 100) {
    tmpOffset.copy(physics.velocity).normalize();
    tmpPathFwd.lerp(tmpOffset, 0.35).normalize();
  }
  tmpPathRight.crossVectors(tmpPathFwd, tmpWorldUp);
  if (tmpPathRight.lengthSq() < 1e-4) {
    tmpPathRight.set(1, 0, 0);
  } else {
    tmpPathRight.normalize();
  }

  // Dynamic follow distance & elevation:
  // - Dive / SHIFT tuck boost drops slightly closer & lower behind wingtips for visceral 165 MPH rush
  // - Under canopy: elevated behind-the-shoulder vantage (11.8m back, +7.2m up) looking DOWN over the
  //   IMPOSSIBLE® canopy straight toward the glowing Bullseye landing pad below!
  const isFpvDrone = cameraMode === 'fpv_drone';
  const wingsuitDist = isFpvDrone
    ? (4.35 - physics.tuck * 0.72 - steepDive * 0.30 + flareSwoop * 0.45)
    : (5.55 - physics.tuck * 0.85 - steepDive * 0.32 + flareSwoop * 0.55);
  const wingsuitUp = isFpvDrone
    ? (1.28 - physics.tuck * 0.42 - steepDive * 0.22 - flareSwoop * 0.35)
    : (1.68 - physics.tuck * 0.52 - steepDive * 0.24 - flareSwoop * 0.35);
  const followDist = THREE.MathUtils.lerp(wingsuitDist, 11.8, chuteT);
  const followUp = THREE.MathUtils.lerp(wingsuitUp, 7.2, chuteT);

  // Outside-of-turn carve swing (gentle under canopy so steering feels rock-solid & intuitive, zero idle drift!)
  const bankSin = Math.sin(physics.roll);
  const carveSwing = -bankSin * ((isFpvDrone ? 2.75 : 2.05) + speedNorm * 0.65) * (1 - chuteT * 0.82);

  // Dramatic 0.8s cliff-edge jump exit plunge offset (starts high & back on cliff lip, plunges behind jumper!)
  const exitRem = 1 - THREE.MathUtils.clamp(launchExitCamT / 0.8, 0, 1);
  const exitCurve = exitRem * exitRem;

  outPos.copy(physics.position)
    .addScaledVector(tmpPathFwd, -(followDist + exitCurve * 2.8))
    .addScaledVector(tmpPathRight, carveSwing);
  outPos.y += followUp + exitCurve * 2.35;

  // Keep drone safely above terrain / ridges
  const camGround = sampleTerrainHeight(currentCourse, outPos.x, outPos.z);
  if (outPos.y < camGround + 2.35) {
    outPos.y = camGround + 2.35;
  }

  // Under canopy, look DOWN along the glide slope toward the ground/Bullseye pad so player sees target clearly!
  const lookAheadDist = THREE.MathUtils.lerp(24 + speedNorm * 10, 26, chuteT);
  const lookApexX = bankSin * (isFpvDrone ? 6.4 : 5.2) * (1 - chuteT * 0.85);
  const lookY = THREE.MathUtils.lerp(
    -0.95 - steepDive * 1.1 + flareSwoop * 2.15 - exitCurve * 2.2,
    -6.8,
    chuteT
  );
  outLook.copy(physics.position)
    .addScaledVector(tmpPathFwd, lookAheadDist)
    .addScaledVector(tmpPathRight, lookApexX);
  outLook.y += lookY;

  // When under canopy within 240m of Bullseye pad, gently bias look point toward pad so Bullseye stays framed!
  if (chuteT > 0.05) {
    const padZ = -currentCourse.courseLength;
    const padX = currentCourse.centerX(padZ);
    const padY = sampleTerrainHeight(currentCourse, padX, padZ) + 1.0;
    const dPad = Math.hypot(padX - physics.position.x, padZ - physics.position.z);
    if (dPad < 240) {
      const bias = chuteT * THREE.MathUtils.clamp(1 - dPad / 240, 0.12, 0.36);
      outLook.x = THREE.MathUtils.lerp(outLook.x, padX, bias);
      outLook.y = THREE.MathUtils.lerp(outLook.y, Math.max(padY, physics.position.y - 24), bias);
      outLook.z = THREE.MathUtils.lerp(outLook.z, padZ, bias);
    }
  }

  // Authentic cinematic Dutch tilt (kept super level under canopy so judging Bullseye alignment is effortless!)
  const targetRoll = physics.chuteOpen
    ? (physics.roll * 0.08)
    : (physics.roll * (isFpvDrone ? 0.56 : 0.34));
  const proxFov = THREE.MathUtils.clamp((8.5 - physics.clearance) / 6.5, 0, 1) * (isFpvDrone ? 4.0 : 2.5);
  const targetFov = physics.chuteOpen
    ? 68
    : isFpvDrone
      ? THREE.MathUtils.clamp(84 + speedNorm * 13.5 + physics.tuck * 6.5 + steepDive * 2.2 + proxFov - flareSwoop * 2.0, 80, 106)
      : THREE.MathUtils.clamp(64 + speedNorm * 14.5 + physics.tuck * 7.2 + steepDive * 2.4 + proxFov - flareSwoop * 2.0, 62, 88);

  return { targetRoll, targetFov, speedNorm, followDist };
}

function snapChaseDrone(timeSec = 0) {
  droneChuteBlend = physics.chuteOpen ? 1 : 0;
  const { targetRoll, targetFov } = computeChaseDroneTargets(dronePos, droneLook, timeSec);
  droneVel.copy(physics.velocity);
  droneLookVel.set(0, 0, 0);
  droneRoll = targetRoll;
  droneRollVel = 0;
  droneFov = targetFov;

  camPos.copy(dronePos);
  camLook.copy(droneLook);
  camera.position.copy(dronePos);
  camera.lookAt(droneLook);
  camera.rotateZ(-droneRoll);
  camera.fov = droneFov;
  camera.updateProjectionMatrix();
}

function stepChaseDrone(dt, timeSec) {
  const safeDt = Math.min(dt, 0.05);
  launchExitCamT = Math.min(2.0, launchExitCamT + safeDt);
  droneChuteBlend += ((physics.chuteOpen ? 1 : 0) - droneChuteBlend) * Math.min(1, safeDt * 3.0);

  const { targetRoll, targetFov, speedNorm, followDist } = computeChaseDroneTargets(tmpDesiredPos, tmpDesiredLook, timeSec);

  // Real 2nd-order spring-damped FPV chase drone physics integration (sub-stepped for rock-solid 60/120Hz feel)
  const subSteps = safeDt > 0.02 ? 2 : 1;
  const h = safeDt / subSteps;

  // Juicy JohnnyFPV quadcopter S-turn whip inertia (posK=46/zeta=0.82, rollK=30/zeta=0.84, lookK=108 razor-locked!)
  const exitSoft = THREE.MathUtils.clamp(launchExitCamT / 0.8, 0.45, 1.0);
  const inChuteDeploy = physics.chuteOpen && physics.chuteDeployT < 0.75;
  const chutePosK = inChuteDeploy ? 44 : 26;
  const posK = THREE.MathUtils.lerp(46 + physics.tuck * 22 + speedNorm * 10, chutePosK, droneChuteBlend) * exitSoft;
  const posDamp = inChuteDeploy ? 0.96 : 0.82;
  const posC = 2 * Math.sqrt(posK) * posDamp;

  // Match drone airspeed during canopy opening decel so drone pulls back monotonically instead of lunging into the jumper
  if (inChuteDeploy) {
    droneVel.lerp(physics.velocity, Math.min(1, safeDt * 8.5));
  }

  const lookK = THREE.MathUtils.lerp(108, 46, droneChuteBlend);
  const lookC = 2 * Math.sqrt(lookK) * 0.95;

  const rollK = 30;
  const rollC = 2 * Math.sqrt(rollK) * 0.84;

  for (let s = 0; s < subSteps; s++) {
    // Position spring-damper with velocity-matching feedforward so drone stays in the pocket at 168 MPH
    tmpDisp.subVectors(tmpDesiredPos, dronePos);
    tmpRelVel.subVectors(physics.velocity, droneVel);
    tmpAcc.copy(tmpDisp).multiplyScalar(posK).addScaledVector(tmpRelVel, posC);
    droneVel.addScaledVector(tmpAcc, h);
    dronePos.addScaledVector(droneVel, h);

    // Look-ahead spring-damper
    tmpDisp.subVectors(tmpDesiredLook, droneLook);
    tmpRelVel.subVectors(physics.velocity, droneLookVel);
    tmpAcc.copy(tmpDisp).multiplyScalar(lookK).addScaledVector(tmpRelVel, lookC);
    droneLookVel.addScaledVector(tmpAcc, h);
    droneLook.addScaledVector(droneLookVel, h);

    // Dutch tilt roll spring-damper
    const rollAcc = (targetRoll - droneRoll) * rollK - droneRollVel * rollC;
    droneRollVel += rollAcc * h;
    droneRoll += droneRollVel * h;
  }

  // Hard tether safety clamp so drone never drifts too far on frame hitches & stays above terrain
  tmpOffset.subVectors(dronePos, physics.position);
  const maxTether = followDist + 5.8;
  if (tmpOffset.lengthSq() > maxTether * maxTether) {
    tmpOffset.setLength(maxTether);
    dronePos.copy(physics.position).add(tmpOffset);
  }
  const groundAtDrone = sampleTerrainHeight(currentCourse, dronePos.x, dronePos.z);
  if (dronePos.y < groundAtDrone + 2.1) {
    dronePos.y = groundAtDrone + 2.1;
    if (droneVel.y < 0) droneVel.y *= 0.25;
  }

  // Lateral Obstacle Camera Guard: never clip into sheer cliffs, arches, monoliths, or Dubai glass towers during hard carve swing!
  for (let attempt = 0; attempt < 3; attempt++) {
    const droneProx = evaluateProximity(currentCourse, dronePos, archBounds);
    if (!droneProx.crashed && droneProx.clearance >= 1.9) break;
    const pull = droneProx.crashed ? 0.45 : THREE.MathUtils.clamp((1.9 - droneProx.clearance) / 1.9 * 0.42, 0.12, 0.42);
    dronePos.lerp(physics.position, pull);
    dronePos.y = Math.max(dronePos.y, sampleTerrainHeight(currentCourse, dronePos.x, dronePos.z) + 2.1);
  }

  // Smooth FOV ramp (64 -> 88 deg)
  droneFov += (targetFov - droneFov) * Math.min(1, safeDt * 6.5);

  // Subtle high-frequency aerodynamic buffeting micro-shake proportional to airspeed + cliff proximity (<8m)
  const proxShake = THREE.MathUtils.clamp((8.2 - physics.clearance) / 6.0, 0, 1);
  const buffetAmp = physics.chuteOpen
    ? 0
    : (speedNorm * speedNorm * 0.032 + physics.tuck * 0.026 + proxShake * 0.052);
  const bx = (Math.sin(timeSec * 47.3) * 0.55 + Math.cos(timeSec * 71.1) * 0.30 + Math.sin(timeSec * 19.7) * 0.15) * buffetAmp;
  const by = (Math.cos(timeSec * 53.7) * 0.55 + Math.sin(timeSec * 67.9) * 0.30 + Math.cos(timeSec * 17.3) * 0.15) * buffetAmp;
  const bRoll = (Math.sin(timeSec * 41.2) * 0.6 + Math.cos(timeSec * 63.4) * 0.4) * buffetAmp * 0.14;

  camPos.copy(dronePos);
  camLook.copy(droneLook);
  camera.position.set(dronePos.x + bx, dronePos.y + by, dronePos.z);
  camera.lookAt(droneLook);
  camera.rotateZ(-(droneRoll + bRoll));
  camera.fov = droneFov;
  camera.updateProjectionMatrix();
}

function resetRunState(options = {}) {
  const quickRestart = Boolean(options.quickRestart);
  physics.reset(currentCourse, { quickRestart });
  flyer.resetTrails(physics.position);
  ringSystem.reset(physics.position);
  ghostRecorder.reset();
  cinematicFX.reset();
  runTime = 0;
  ringBoostTimer = 0;
  toastTimer = 0;
  capturedActionShot = false;
  droneChuteBlend = 0;
  launchExitCamT = quickRestart ? 0.28 : 0.0;

  // Reset pointer steering on fresh launch/restart
  pointerSteerActive = false;
  pointerSteerId = null;
  input.analogBank = 0;
  input.analogPitch = 0;

  elTime.textContent = '0:00.00';
  elRings.textContent = `0/${courseRings.length}`;
  elProx.textContent = '1.0x';
  elProxBanner.classList.add('hidden');
  if (elStreakBanner) elStreakBanner.classList.add('hidden');
  if (elReplayBar) elReplayBar.classList.add('hidden');
  if (elPhotoBar) elPhotoBar.classList.add('hidden');
  if (elSpeedSub) elSpeedSub.textContent = 'SHIFT · TUCK-DIVE BOOST';
  landingReticle.visible = false;
  photoMode = false;
  elEventToast.classList.add('hidden');
  elGhostDelta.classList.add('hidden');
  if (elOpenWingsPrompt) elOpenWingsPrompt.classList.add('hidden');
  elCrashOverlay.classList.add('hidden');
  elFinishOverlay.classList.add('hidden');
  elProxVig.style.opacity = '0';
  ghostMesh.visible = false;
  if (elVisor) elVisor.classList.toggle('hidden', cameraMode !== 'fpv_pilot');

  // Position chase drone right behind cliff-edge BASE platform overlooking the gorge!
  flyer.update(0.016, physics, 0, isFirstPerson);
  if (quickRestart) {
    snapChaseDrone(0);
    // Give instant restart a subtle energetic cliff-edge drop impulse
    dronePos.y += 1.4;
    dronePos.z += 1.8;
    droneVel.set(0, -5, -24);
  } else {
    camPos.copy(physics.position).add(new THREE.Vector3(0, 3.2, 8.8));
    camLook.copy(physics.position).add(new THREE.Vector3(0, -14, -120));
    dronePos.copy(camPos);
    droneLook.copy(camLook);
    droneVel.set(0, 0, 0);
    droneLookVel.set(0, 0, 0);
    droneRoll = 0;
    droneRollVel = 0;
    droneFov = 66;
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }
}

function startCountdown() {
  sound.unlock();
  resetRunState({ quickRestart: false });
  elTitleOverlay.classList.add('hidden');
  elCrashOverlay.classList.add('hidden');
  elFinishOverlay.classList.add('hidden');
  elCountdown.classList.remove('hidden');
  elCountSub.textContent = `CLIFF EXIT · ${currentCourse.name}, ${currentCourse.country}`;
  state = 'COUNTDOWN';
  countdownTimer = 2.4; // snappy 3-2-1 cliff-edge jump countdown!
  lastCountDigit = 4;
}

function instantRestart() {
  sound.unlock();
  resetRunState({ quickRestart: true });
  elTitleOverlay.classList.add('hidden');
  elCountdown.classList.add('hidden');
  state = 'FLYING';
  sound.playCountdown(0);
}

function applyCameraMode(mode) {
  cameraMode = CAMERA_MODES.includes(mode) ? mode : 'fpv_drone';
  isFirstPerson = cameraMode === 'fpv_pilot';
  const labels = {
    fpv_drone: ['FPV DRONE', 'FPV DRONE CHASE'],
    fpv_pilot: ['FPV PILOT', '1ST-PERSON FPV PILOT'],
    chase_3p:  ['3P CHASE', '3RD-PERSON CHASE'],
  };
  elCamLabel.textContent = labels[cameraMode][0];
  elTitleCamVal.textContent = labels[cameraMode][1];
  elVisor.classList.toggle('hidden', cameraMode !== 'fpv_pilot');
  if (elFpvOsd) elFpvOsd.classList.toggle('hidden', cameraMode !== 'fpv_drone' || state === 'TITLE');
}

function toggleCamera() {
  const nextIdx = (CAMERA_MODES.indexOf(cameraMode) + 1) % CAMERA_MODES.length;
  applyCameraMode(CAMERA_MODES[nextIdx]);
}

function showToast(msg) {
  elEventToast.textContent = msg;
  elEventToast.classList.remove('hidden');
  toastTimer = 1.45;
}

function captureFlightSnapshot() {
  try {
    actionSnapshotCanvas.width = canvas.width;
    actionSnapshotCanvas.height = canvas.height;
    const ctx = actionSnapshotCanvas.getContext('2d');
    ctx.drawImage(canvas, 0, 0);
    capturedActionShot = true;
  } catch {
    // ignore
  }
}

function evaluateLandingBullseye() {
  const padZ = -currentCourse.courseLength;
  const padX = currentCourse.centerX(padZ);
  const dist = Math.hypot(physics.position.x - padX, physics.position.z - padZ);
  if (dist <= 12.5) {
    return { dist, tier: 'BULLSEYE', timeBonus: 0.75, scoreBonus: 2500, label: '◎ BULLSEYE -0.75s' };
  }
  if (dist <= 26.0) {
    return { dist, tier: 'INNER', timeBonus: 0.35, scoreBonus: 1200, label: '◎ INNER RING -0.35s' };
  }
  if (dist <= 42.0) {
    return { dist, tier: 'PAD', timeBonus: 0.0, scoreBonus: 500, label: 'ON TARGET PAD +500' };
  }
  return { dist, tier: 'MISS', timeBonus: 0.0, scoreBonus: 0, label: '' };
}

function finishRun() {
  state = 'FINISH';
  photoMode = false;
  if (elPhotoBar) elPhotoBar.classList.add('hidden');
  if (elReplayBar) elReplayBar.classList.add('hidden');
  if (elStreakBanner) elStreakBanner.classList.add('hidden');

  const ringsHit = ringSystem.hits;
  const totalRings = courseRings.length;
  const landing = evaluateLandingBullseye();

  // Ring misses add 1.2s penalty; Bullseye/Inner Ring canopy landings shave -0.75s / -0.35s off your time!
  const effectiveTime = Math.max(1.0, runTime + (totalRings - ringsHit) * 1.2 - landing.timeBonus);

  let medal = 'FINISHER';
  if (effectiveTime <= currentCourse.goldTime && ringsHit >= 6) medal = 'GOLD';
  else if (effectiveTime <= currentCourse.silverTime) medal = 'SILVER';
  else if (effectiveTime <= currentCourse.bronzeTime) medal = 'BRONZE';

  const totalScore = Math.round(
    ringsHit * 1000 +
    physics.proximityScore +
    landing.scoreBonus +
    Math.max(0, (34 - effectiveTime) * 280) +
    physics.topSpeedMph * 18
  );

  if (landing.tier === 'BULLSEYE') {
    sound.playBullseye();
  } else {
    sound.playFinish(medal === 'GOLD');
  }

  // Save PB, Ghost & Replay buffer
  const runRecord = {
    courseId: currentCourse.id,
    timeSec: effectiveTime,
    ringsHit,
    maxProx: physics.maxProximity,
    bestStreak: physics.bestStreak,
    dt: 0.1,
    samples: ghostRecorder.samples.slice(),
  };
  lastReplayRun = runRecord.samples.length >= 2 ? runRecord : activeGhost;
  const isPB = savePersonalBest(currentCourse.id, runRecord);
  if (isPB) activeGhost = runRecord;

  // Build 1-click ?challenge= share URL
  const code = encodeChallenge(
    currentCourse.id,
    effectiveTime,
    ringsHit,
    physics.maxProximity,
    ghostRecorder.samples
  );
  const url = new URL(window.location.href);
  url.searchParams.set('challenge', code);
  lastShareUrl = url.toString();

  // Render crisp 1280×720 X Medal Postcard PNG!
  if (!capturedActionShot) captureFlightSnapshot();
  lastPostcardUrl = renderMedalPostcard({
    snapshotCanvas: actionSnapshotCanvas,
    logoImg,
    course: currentCourse,
    timeSec: effectiveTime,
    medal,
    ringsHit,
    totalRings,
    topSpeedMph: physics.topSpeedMph,
    maxProx: physics.maxProximity,
    bestStreak: physics.bestStreak,
    landingLabel: landing.label,
    score: totalScore,
  });

  // Populate Finish Modal
  document.getElementById('fin-course').textContent = `${currentCourse.name}, ${currentCourse.country}`;
  const medalBadge = document.getElementById('fin-medal-badge');
  medalBadge.textContent = `${medal} MEDAL`;
  medalBadge.className = `medal-badge ${medal.toLowerCase()}`;

  const elBullseyeBadge = document.getElementById('fin-bullseye-badge');
  if (elBullseyeBadge) {
    if (landing.label) {
      elBullseyeBadge.textContent = landing.label;
      elBullseyeBadge.classList.remove('hidden');
    } else {
      elBullseyeBadge.classList.add('hidden');
    }
  }

  document.getElementById('fin-pb-badge').classList.toggle('hidden', !isPB);
  document.getElementById('fin-time').textContent = formatTime(effectiveTime);
  document.getElementById('fin-rings').textContent = `${ringsHit}/${totalRings}`;
  document.getElementById('fin-speed').textContent = `${Math.round(physics.topSpeedMph)} MPH`;
  const streakStr = physics.bestStreak > 0 ? ` · x${physics.bestStreak}` : '';
  document.getElementById('fin-prox').textContent = `${physics.maxProximity.toFixed(1)}x${streakStr}`;
  const elFinLand = document.getElementById('fin-landing');
  if (elFinLand) {
    elFinLand.textContent = landing.tier === 'BULLSEYE'
      ? `${Math.round(landing.dist)}M ◎`
      : `${Math.round(landing.dist)}M`;
  }
  document.getElementById('fin-score').textContent = totalScore.toLocaleString();
  document.getElementById('postcard-preview').src = lastPostcardUrl;
  document.getElementById('share-toast').classList.add('hidden');

  const finGhost = document.getElementById('fin-ghost-result');
  if (activeGhost && !isPB) {
    const diff = effectiveTime - activeGhost.timeSec;
    finGhost.textContent = diff <= 0
      ? `BEAT GHOST BY ${diff.toFixed(2)}s!`
      : `GHOST AHEAD BY +${diff.toFixed(2)}s`;
    finGhost.classList.remove('hidden');
  } else if (urlChallengeGhost && urlChallengeGhost.courseId === currentCourse.id) {
    const diff = effectiveTime - urlChallengeGhost.timeSec;
    finGhost.textContent = diff <= 0
      ? `CRUSHED CHALLENGER GHOST BY ${diff.toFixed(2)}s!`
      : `CHALLENGER GHOST AHEAD BY +${diff.toFixed(2)}s`;
    finGhost.classList.remove('hidden');
  } else {
    finGhost.classList.add('hidden');
  }

  elFinishOverlay.classList.remove('hidden');
}

function startReplay() {
  const rep = lastReplayRun || activeGhost;
  if (!rep || !rep.samples || rep.samples.length < 2) return;
  lastReplayRun = rep;
  replayTime = 0;
  photoMode = false;
  state = 'REPLAY';
  elFinishOverlay.classList.add('hidden');
  elTitleOverlay.classList.add('hidden');
  elCrashOverlay.classList.add('hidden');
  elVisor.classList.add('hidden');
  if (elFpvOsd) elFpvOsd.classList.add('hidden');
  if (elPhotoBar) elPhotoBar.classList.add('hidden');
  if (elReplayBar) elReplayBar.classList.remove('hidden');
  if (elReplayAngleLbl) elReplayAngleLbl.textContent = REPLAY_ANGLES[replayAngle];
  ringSystem.reset(currentCourse.launchPos);
  flyer.resetTrails(currentCourse.launchPos);
  ghostMesh.visible = false;
}

function exitReplay() {
  photoMode = false;
  if (elReplayBar) elReplayBar.classList.add('hidden');
  if (elPhotoBar) elPhotoBar.classList.add('hidden');
  state = 'FINISH';
  elFinishOverlay.classList.remove('hidden');
}

function togglePhotoMode() {
  if (state !== 'FLYING' && state !== 'REPLAY') return;
  photoMode = !photoMode;
  if (photoMode) {
    photoOrbitYaw = physics.yaw + 0.55;
    photoOrbitPitch = 0.24;
    photoOrbitDist = physics.chuteOpen ? 12.5 : 7.2;
    if (elPhotoBar) elPhotoBar.classList.remove('hidden');
    if (elReplayBar) elReplayBar.classList.add('hidden');
  } else {
    if (elPhotoBar) elPhotoBar.classList.add('hidden');
    if (state === 'REPLAY' && elReplayBar) elReplayBar.classList.remove('hidden');
  }
}

function savePhotoSnapshot() {
  renderer.render(scene, camera);
  const url = renderMedalPostcard({
    snapshotCanvas: canvas,
    logoImg,
    course: currentCourse,
    timeSec: state === 'REPLAY' ? replayTime : runTime,
    medal: 'IMPOSSIBLE',
    ringsHit: ringSystem.hits,
    totalRings: courseRings.length,
    topSpeedMph: Math.max(physics.topSpeedMph, physics.getSpeedMph()),
    maxProx: Math.max(physics.maxProximity, physics.proximityMult),
    score: Math.round(ringSystem.hits * 1000 + physics.proximityScore),
  });
  const a = document.createElement('a');
  a.href = url;
  a.download = `IMPOSSIBLE-WINGSUIT-PHOTO-${currentCourse.id.toUpperCase()}.png`;
  a.click();
  showToast('1280×720 IMPOSSIBLE® PHOTO SAVED!');
}

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  if (baseTrickMode && baseTrickMode.isActive()) return;
  const code = e.code;
  if (code === 'KeyW' || code === 'ArrowUp') input.pitchDown = true;
  if (code === 'KeyS' || code === 'ArrowDown') input.pitchUp = true;
  if (code === 'KeyA' || code === 'ArrowLeft') input.left = true;
  if (code === 'KeyD' || code === 'ArrowRight') input.right = true;
  if (code === 'ShiftLeft' || code === 'ShiftRight') input.boost = true;
  if (code === 'Space') {
    e.preventDefault();
    input.flare = true;
    if (state === 'TITLE') {
      startCountdown();
    } else if (state === 'CRASHED') {
      instantRestart();
    } else if (state === 'FLYING' && physics.launchPhase === 'FREEFALL') {
      physics.openWings(false);
    } else if (state === 'FLYING' && physics.launchPhase === 'FLYING' && !physics.chuteOpen) {
      const lastRing = courseRings[courseRings.length - 1];
      const pastLastRing = lastRing
        ? physics.position.z < lastRing.position.z - 8
        : physics.position.z < -currentCourse.courseLength + 115;
      if (pastLastRing && physics.deployChute()) {
        if (sound.playPilotChutePop) sound.playPilotChutePop();
        else sound.playChuteOpen();
        showToast('PILOT CHUTE OUT · STEER ONTO BULLSEYE!');
      }
    }
  }
  if (code === 'KeyC' || code === 'KeyV') {
    if (state === 'REPLAY') {
      replayAngle = (replayAngle + 1) % REPLAY_ANGLES.length;
      if (elReplayAngleLbl) elReplayAngleLbl.textContent = REPLAY_ANGLES[replayAngle];
    } else {
      toggleCamera();
    }
  }
  if (code === 'KeyP') togglePhotoMode();
  if (code === 'Escape' && photoMode) togglePhotoMode();
  else if (code === 'Escape' && state === 'REPLAY') exitReplay();
  if (code === 'KeyR' && state !== 'TITLE') instantRestart();
  if (code === 'KeyM') {
    sound.setMuted(!sound.muted);
    elMuteLabel.textContent = sound.muted ? 'SFX OFF' : 'SFX ON';
  }
  // Instant 1-9, 0, -, = Drop Zone hotkeys (all 12 iconic world drop zones!)
  if (code.startsWith('Digit')) {
    const rawNum = parseInt(code.replace('Digit', ''), 10);
    const idx = rawNum === 0 ? 9 : rawNum - 1;
    if (idx >= 0 && idx < COURSE_ORDER.length) {
      loadCourse(COURSE_ORDER[idx], state !== 'TITLE');
    }
  } else if (code === 'Minus' && COURSE_ORDER.length > 10) {
    loadCourse(COURSE_ORDER[10], state !== 'TITLE');
  } else if (code === 'Equal' && COURSE_ORDER.length > 11) {
    loadCourse(COURSE_ORDER[11], state !== 'TITLE');
  }
});

window.addEventListener('keyup', (e) => {
  if (baseTrickMode && baseTrickMode.isActive()) return;
  const code = e.code;
  if (code === 'KeyW' || code === 'ArrowUp') input.pitchDown = false;
  if (code === 'KeyS' || code === 'ArrowDown') input.pitchUp = false;
  if (code === 'KeyA' || code === 'ArrowLeft') input.left = false;
  if (code === 'KeyD' || code === 'ArrowRight') input.right = false;
  if (code === 'ShiftLeft' || code === 'ShiftRight') input.boost = false;
  if (code === 'Space') input.flare = false;
});

// Optional Mouse-Drag / Pointer-Steered Flight (hold Left Mouse Button or touch on canvas to carve & pitch!)
function clearPointerSteer() {
  pointerSteerActive = false;
  pointerSteerId = null;
  input.analogBank = 0;
  input.analogPitch = 0;
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (photoMode) {
    photoDragId = e.pointerId;
    photoDragLastX = e.clientX;
    photoDragLastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    return;
  }
  if (state !== 'FLYING') return;
  sound.unlock();
  pointerSteerActive = true;
  pointerSteerId = e.pointerId;
  pointerStartX = e.clientX;
  pointerStartY = e.clientY;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (photoMode && e.pointerId === photoDragId) {
    photoOrbitYaw -= (e.clientX - photoDragLastX) * 0.008;
    photoOrbitPitch = THREE.MathUtils.clamp(photoOrbitPitch + (e.clientY - photoDragLastY) * 0.006, -0.35, 1.15);
    photoDragLastX = e.clientX;
    photoDragLastY = e.clientY;
    return;
  }
  if (!pointerSteerActive || e.pointerId !== pointerSteerId) return;
  if (state !== 'FLYING') {
    clearPointerSteer();
    return;
  }
  const dx = e.clientX - pointerStartX;
  const dy = e.clientY - pointerStartY;
  const deadzone = 6;
  const bankRaw = Math.abs(dx) > deadzone ? (dx - Math.sign(dx) * deadzone) / 110 : 0;
  const pitchRaw = Math.abs(dy) > deadzone ? (dy - Math.sign(dy) * deadzone) / 100 : 0;
  input.analogBank = THREE.MathUtils.clamp(bankRaw, -1, 1);
  input.analogPitch = THREE.MathUtils.clamp(pitchRaw, -1, 1);
});

canvas.addEventListener('pointerup', (e) => {
  if (e.pointerId === photoDragId) photoDragId = null;
  if (e.pointerId === pointerSteerId) clearPointerSteer();
});
canvas.addEventListener('pointercancel', () => {
  photoDragId = null;
  clearPointerSteer();
});

window.addEventListener('blur', () => {
  input.pitchDown = false;
  input.pitchUp = false;
  input.left = false;
  input.right = false;
  input.boost = false;
  input.flare = false;
  clearPointerSteer();
});

// Mobile Virtual Flight Thumbstick & Touch Buttons
function syncMobileControlsVisibility() {
  if (elMobileControls) {
    elMobileControls.classList.toggle('hidden', !touchEnabled);
  }
}
syncMobileControlsVisibility();

const elStickZone = document.getElementById('touch-stick-zone');
const elStickKnob = document.getElementById('touch-stick-knob');
let stickPointerId = null;
let stickCenterX = 0;
let stickCenterY = 0;
const STICK_MAX_R = 44;

if (elStickZone && elStickKnob) {
  elStickZone.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.unlock();
    stickPointerId = e.pointerId;
    const rect = elStickZone.querySelector('.touch-stick-base').getBoundingClientRect();
    stickCenterX = rect.left + rect.width * 0.5;
    stickCenterY = rect.top + rect.height * 0.5;
    try { elStickZone.setPointerCapture(e.pointerId); } catch {}
    updateTouchStick(e.clientX, e.clientY);
  });
  elStickZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickPointerId) return;
    e.stopPropagation();
    updateTouchStick(e.clientX, e.clientY);
  });
  const resetTouchStick = () => {
    stickPointerId = null;
    elStickKnob.style.transform = 'translate(0px, 0px)';
    input.analogBank = 0;
    input.analogPitch = 0;
  };
  elStickZone.addEventListener('pointerup', (e) => {
    if (e.pointerId === stickPointerId) resetTouchStick();
  });
  elStickZone.addEventListener('pointercancel', resetTouchStick);
}

function updateTouchStick(clientX, clientY) {
  let dx = clientX - stickCenterX;
  let dy = clientY - stickCenterY;
  const dist = Math.hypot(dx, dy);
  if (dist > STICK_MAX_R) {
    dx = (dx / dist) * STICK_MAX_R;
    dy = (dy / dist) * STICK_MAX_R;
  }
  elStickKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  input.analogBank = THREE.MathUtils.clamp(dx / STICK_MAX_R, -1, 1);
  input.analogPitch = THREE.MathUtils.clamp(dy / STICK_MAX_R, -1, 1);
}

function bindHoldTouch(id, onSet) {
  const el = document.getElementById(id);
  if (!el) return;
  const down = (e) => {
    e.preventDefault();
    e.stopPropagation();
    sound.unlock();
    el.classList.add('active');
    onSet(true);
  };
  const up = (e) => {
    e.preventDefault();
    e.stopPropagation();
    el.classList.remove('active');
    onSet(false);
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
}

bindHoldTouch('touch-boost', (v) => { input.boost = v; });
bindHoldTouch('touch-flare', (v) => {
  input.flare = v;
  if (v && state === 'TITLE') startCountdown();
  else if (v && state === 'CRASHED') instantRestart();
  else if (v && state === 'FLYING' && physics.launchPhase === 'FREEFALL') {
    physics.openWings(false);
  } else if (v && state === 'FLYING' && physics.launchPhase === 'FLYING' && !physics.chuteOpen) {
    const lastRing = courseRings[courseRings.length - 1];
    const pastLastRing = lastRing
      ? physics.position.z < lastRing.position.z - 8
      : physics.position.z < -currentCourse.courseLength + 115;
    if (pastLastRing && physics.deployChute()) {
      if (sound.playPilotChutePop) sound.playPilotChutePop();
      else sound.playChuteOpen();
      showToast(`FINISH ${formatTime(runTime)} · STEER ONTO BULLSEYE!`);
    }
  }
});
document.getElementById('touch-cam')?.addEventListener('click', () => toggleCamera());
document.getElementById('touch-restart')?.addEventListener('click', () => instantRestart());

// UI Button Bindings
document.getElementById('btn-jump').addEventListener('click', () => startCountdown());
document.getElementById('btn-cam').addEventListener('click', () => toggleCamera());
document.getElementById('btn-photo')?.addEventListener('click', () => togglePhotoMode());
document.getElementById('btn-photo-snap')?.addEventListener('click', () => savePhotoSnapshot());
document.getElementById('btn-photo-resume')?.addEventListener('click', () => togglePhotoMode());
document.getElementById('btn-watch-replay')?.addEventListener('click', () => startReplay());
document.getElementById('btn-replay-exit')?.addEventListener('click', () => exitReplay());
document.getElementById('btn-replay-photo')?.addEventListener('click', () => togglePhotoMode());
document.getElementById('btn-replay-angle')?.addEventListener('click', () => {
  replayAngle = (replayAngle + 1) % REPLAY_ANGLES.length;
  if (elReplayAngleLbl) elReplayAngleLbl.textContent = REPLAY_ANGLES[replayAngle];
});
document.getElementById('btn-touch-toggle')?.addEventListener('click', () => {
  touchEnabled = !touchEnabled;
  syncMobileControlsVisibility();
});
document.getElementById('btn-fs')?.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});
document.getElementById('btn-title-cam').addEventListener('click', () => toggleCamera());
document.getElementById('btn-restart').addEventListener('click', () => instantRestart());
document.getElementById('btn-crash-retry').addEventListener('click', () => instantRestart());
document.getElementById('btn-fly-again').addEventListener('click', () => instantRestart());
document.getElementById('btn-mute').addEventListener('click', () => {
  sound.unlock();
  sound.setMuted(!sound.muted);
  elMuteLabel.textContent = sound.muted ? 'SFX OFF' : 'SFX ON';
});

document.querySelectorAll('.course-pill, .dz-card').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (baseTrickMode && baseTrickMode.isActive()) baseTrickMode.exit();
    const cid = btn.dataset.course;
    loadCourse(cid, state !== 'TITLE');
  });
});

document.getElementById('btn-next-course').addEventListener('click', () => {
  const nextIdx = (COURSE_ORDER.indexOf(currentCourseId) + 1) % COURSE_ORDER.length;
  loadCourse(COURSE_ORDER[nextIdx], true);
});

document.getElementById('btn-share-ghost').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(lastShareUrl);
  } catch {
    // Fallback
  }
  const t = document.getElementById('share-toast');
  t.classList.remove('hidden');
});

document.getElementById('btn-download-card').addEventListener('click', () => {
  if (!lastPostcardUrl) return;
  const a = document.createElement('a');
  a.href = lastPostcardUrl;
  a.download = `IMPOSSIBLE-WINGSUIT-${currentCourse.id.toUpperCase()}.png`;
  a.click();
});

// Initialize Interactive Global Drop Zone Map Overview & Selector (12 World Drop Zones)
worldMap = initWorldMap({
  courses: COURSES,
  courseOrder: COURSE_ORDER,
  getCurrentCourseId: () => currentCourseId,
  onSelectCourse: (cid) => {
    if (baseTrickMode && baseTrickMode.isActive()) baseTrickMode.exit();
    loadCourse(cid, false);
  },
  onDropIn: (cid) => {
    if (baseTrickMode && baseTrickMode.isActive()) baseTrickMode.exit();
    loadCourse(cid, true);
  },
});

// Initialize BASE Jump / Rope Swing Trick Arena (6 iconic real-world BASE & rope-swing spots)
baseTrickMode = new BaseTrickMode({
  scene,
  flyer,
  physics,
  sound,
  sampleTerrainHeight,
  onSwitchCourse: (courseId) => {
    loadCourse(courseId, false);
    elTitleOverlay.classList.add('hidden');
    elCountdown.classList.add('hidden');
    elFinishOverlay.classList.add('hidden');
    elCrashOverlay.classList.add('hidden');
    if (elOpenWingsPrompt) elOpenWingsPrompt.classList.add('hidden');
    if (elFpvOsd) elFpvOsd.classList.add('hidden');
    if (elVisor) elVisor.classList.add('hidden');
    if (elProxBanner) elProxBanner.classList.add('hidden');
    if (elStreakBanner) elStreakBanner.classList.add('hidden');
    if (elEventToast) elEventToast.classList.add('hidden');
    if (elGhostDelta) elGhostDelta.classList.add('hidden');
    if (landingReticle) landingReticle.visible = false;
    return currentCourse;
  },
  onExitToWingsuit: () => {
    loadCourse(currentCourseId, false);
  },
});

// Initialize default course (Lauterbrunnen or URL challenged course)
loadCourse(currentCourseId, false);
warmupChuteTextures();

// Main 60 FPS Loop
let lastNow = performance.now();
let totalTime = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.max(0.001, Math.min(0.05, (now - lastNow) * 0.001));
  lastNow = now;
  totalTime += dt;

  // FPS measurement
  fpsFrameCount++;
  fpsAcc += dt;
  if (fpsAcc >= 0.5) {
    currentFps = Math.round(fpsFrameCount / fpsAcc);
    fpsFrameCount = 0;
    fpsAcc = 0;
  }

  // Update world animations (waterfalls, mist, clouds, helicopters, skybox follow)
  worldBuilder.update(dt, totalTime, camera.position);

  // Move directional shadow frustum smoothly with flyer so crisp shadows stay locked near player!
  const sunOffset = currentCourse.sunPos;
  sunLight.position.set(
    physics.position.x + sunOffset.x * 0.7,
    physics.position.y + sunOffset.y * 0.7,
    physics.position.z + sunOffset.z * 0.7
  );
  sunLight.target.position.copy(physics.position);
  sunLight.target.updateMatrixWorld();

  if (baseTrickMode && baseTrickMode.isActive()) {
    if (ringSystem && ringSystem.group) ringSystem.group.visible = false;
    if (landingReticle) landingReticle.visible = false;
    if (elOpenWingsPrompt) elOpenWingsPrompt.classList.add('hidden');
    if (elFpvOsd) elFpvOsd.classList.add('hidden');
    if (elVisor) elVisor.classList.add('hidden');
    baseTrickMode.update(dt, totalTime, input, camera, currentCourse, worldBuilder.archBounds);
  } else {
    if (ringSystem && ringSystem.group) ringSystem.group.visible = true;
    if (state === 'TITLE') {
    // Dramatic live cliff-edge overlook breathing camera
    const sway = Math.sin(totalTime * 0.45) * 6;
    camPos.set(
      currentCourse.launchPos.x + sway,
      currentCourse.launchPos.y + 4.5 + Math.cos(totalTime * 0.35) * 1.4,
      currentCourse.launchPos.z + 10
    );
    camLook.set(
      currentCourse.centerX(-480),
      currentCourse.launchPos.y - 115,
      -480
    );
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    camera.fov = 66;
    camera.updateProjectionMatrix();
    flyer.update(dt, physics, totalTime, false);
    sound.updateFlight(0, 0, 0, false, false);
  } else if (state === 'COUNTDOWN') {
    countdownTimer -= dt;
    const digit = Math.ceil(countdownTimer / 0.8);
    if (digit !== lastCountDigit && digit >= 1 && digit <= 3) {
      lastCountDigit = digit;
      elCountNum.textContent = String(digit);
      elCountNum.style.animation = 'none';
      void elCountNum.offsetWidth;
      elCountNum.style.animation = '';
      sound.playCountdown(digit);
    }
    // Lean out over the cliff edge as countdown approaches 0!
    const lean = 1 - Math.max(0, countdownTimer / 2.4);
    camPos.set(
      physics.position.x,
      physics.position.y + 3.0 - lean * 1.1,
      physics.position.z + 8.5 - lean * 4.5
    );
    camLook.set(
      currentCourse.centerX(-320),
      physics.position.y - 48 - lean * 35,
      -320
    );
    dronePos.copy(camPos);
    droneLook.copy(camLook);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    flyer.update(dt, physics, totalTime, isFirstPerson);

    if (countdownTimer <= 0) {
      elCountdown.classList.add('hidden');
      state = 'FLYING';
      // Explosive cliff-edge sprint & leap off the BASE platform -> Freefall -> Press [SPACE] to Open Wings!
      physics.startLaunchSprint();
      launchExitCamT = 0;
      physics.launchExitT = 0;
      dronePos.copy(camPos);
      droneLook.copy(camLook);
      droneVel.set(0, -1.5, -14.0);
      droneLookVel.set(0, -8.0, -24.0);
      droneRoll = 0;
      droneRollVel = 0;
      droneFov = 66;
      sound.playCountdown(0);
    }
  } else if (photoMode && (state === 'FLYING' || state === 'REPLAY')) {
    if (elFpvOsd) elFpvOsd.classList.add('hidden');
    // Freeze-frame interactive 360° Photo Mode orbit around the wingsuiter / parachute
    const focusY = physics.chuteOpen ? physics.position.y + 2.4 : physics.position.y + 0.35;
    const horiz = Math.cos(photoOrbitPitch) * photoOrbitDist;
    camera.position.set(
      physics.position.x + Math.sin(photoOrbitYaw) * horiz,
      focusY + Math.sin(photoOrbitPitch) * photoOrbitDist,
      physics.position.z + Math.cos(photoOrbitYaw) * horiz
    );
    camera.lookAt(physics.position.x, focusY, physics.position.z);
    camera.fov += (54 - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();
    sound.updateFlight(0, 0, 0, false, true);
  } else if (state === 'REPLAY') {
    if (elFpvOsd) elFpvOsd.classList.add('hidden');
    if (elStreakBanner) elStreakBanner.classList.add('hidden');
    if (elProxBanner) elProxBanner.classList.add('hidden');
    if (lastReplayRun && lastReplayRun.samples && lastReplayRun.samples.length >= 2) {
      const repDt = lastReplayRun.dt || 0.1;
      const repDuration = Math.max(1.0, (lastReplayRun.samples.length - 1) * repDt);
      replayTime += dt;
      if (replayTime >= repDuration) {
        replayTime = 0;
        if (sampleGhostAt(lastReplayRun, 0, tmpGhostPos, tmpGhostRot)) {
          flyer.resetTrails(tmpGhostPos);
          snapChaseDrone(0);
        }
      }
      if (sampleGhostAt(lastReplayRun, replayTime, tmpGhostPos, tmpGhostRot)) {
        const prevX = physics.position.x;
        const prevY = physics.position.y;
        const prevZ = physics.position.z;
        physics.position.copy(tmpGhostPos);
        physics.pitch = tmpGhostRot.x;
        physics.yaw = tmpGhostRot.y;
        physics.roll = -tmpGhostRot.z;
        const stepDist = Math.hypot(
          physics.position.x - prevX,
          physics.position.y - prevY,
          physics.position.z - prevZ
        );
        const estSpeed = dt > 0.001 ? THREE.MathUtils.clamp(stepDist / dt, 12, 85) : 58;
        physics.speed = THREE.MathUtils.lerp(physics.speed || 55, estSpeed, Math.min(1, dt * 10));
        const cp = Math.cos(physics.pitch);
        physics.velocity.set(
          -Math.sin(physics.yaw) * cp * physics.speed,
          Math.sin(physics.pitch) * physics.speed,
          -Math.cos(physics.yaw) * cp * physics.speed
        );
        const nearPad = physics.position.z < -currentCourse.courseLength + 145;
        physics.chuteOpen = nearPad;
        physics.chuteDeployT = nearPad
          ? Math.min(1, physics.chuteDeployT + dt * 2.2)
          : Math.max(0, physics.chuteDeployT - dt * 4.0);
        physics.tuck = physics.speed > 62 && !nearPad ? 0.85 : 0.15;
        physics.launchExitT = 1.0;
        flyer.update(dt, physics, totalTime, false);
        ringSystem.update(dt, physics.position, totalTime);

        if (replayAngle === 0) {
          // Cinematic sweeping 360° Hero Orbit Drone
          const orbitAng = totalTime * 0.65 + physics.yaw + 0.5;
          const dist = physics.chuteOpen ? 13.5 : 8.2;
          const lift = physics.chuteOpen ? 4.4 : 2.1;
          camPos.set(
            physics.position.x + Math.sin(orbitAng) * dist,
            physics.position.y + lift + Math.sin(totalTime * 0.9) * 0.8,
            physics.position.z + Math.cos(orbitAng) * dist
          );
          camera.position.lerp(camPos, Math.min(1, dt * 7.5));
          camera.lookAt(physics.position.x, physics.position.y + (physics.chuteOpen ? 2.2 : 0.2), physics.position.z);
          camera.fov += (62 - camera.fov) * Math.min(1, dt * 6);
          camera.updateProjectionMatrix();
        } else if (replayAngle === 1) {
          const prevMode = cameraMode;
          cameraMode = 'fpv_drone';
          stepChaseDrone(dt, totalTime);
          cameraMode = prevMode;
        } else {
          const prevMode = cameraMode;
          cameraMode = 'chase_3p';
          stepChaseDrone(dt, totalTime);
          cameraMode = prevMode;
        }

        if (elReplayTime) {
          elReplayTime.textContent = `${formatTime(replayTime)} / ${formatTime(repDuration)}`;
        }
        elTime.textContent = formatTime(replayTime);
        elSpeed.textContent = String(Math.round(physics.getSpeedMph()));
        sound.updateFlight(physics.getSpeedMph() * 0.6, 0, 0, true, physics.chuteOpen);
      }
    }
  } else if (state === 'FLYING') {
    // Official race clock starts on cliff-edge leap and freezes the instant parachute deploys after Ring 8!
    if (!physics.chuteOpen && physics.launchPhase !== 'SPRINT' && physics.launchPhase !== 'READY') {
      runTime += dt;
    }
    if (ringBoostTimer > 0) ringBoostTimer = Math.max(0, ringBoostTimer - dt);

    physics.step(dt, input, currentCourse, archBounds, ringBoostTimer > 0 ? 1 : 0);

    // Auto-deploy IMPOSSIBLE® Parachute Canopy strictly AFTER clearing the 8th & final ring (runs BEFORE flyer.update so zero 1-frame desync!)
    const distToFinish = physics.position.z - (-currentCourse.courseLength);
    const lastRing = courseRings[courseRings.length - 1];
    const pastLastRing = lastRing
      ? physics.position.z < lastRing.position.z - 14
      : distToFinish < 110;
    if (pastLastRing && !physics.chuteOpen) {
      if (physics.deployChute()) {
        if (sound.playPilotChutePop) sound.playPilotChutePop();
        else sound.playChuteOpen();
        showToast(`CLOCK LOCKED ${formatTime(runTime)} · STEER ONTO BULLSEYE!`);
      }
    }

    flyer.update(dt, physics, totalTime, isFirstPerson);

    // Handle Cliff-Edge Leap & Press [SPACE] to Open Wings Stabilization events
    if (physics.exitEvent === 'LEAP') {
      sound.playDopplerWhoosh(0.85);
      showToast('CLIFF LEAP! PRESS [SPACE] TO OPEN WINGS!');
    } else if (physics.exitEvent === 'OPEN_PERFECT') {
      sound.playWingSnap(true);
      ringBoostTimer = Math.max(ringBoostTimer, 0.85);
      showToast('⚡ PERFECT WINGSUIT EXIT! +12 MPH BOOST!');
    } else if (physics.exitEvent === 'OPEN_GOOD') {
      sound.playWingSnap(false);
      showToast('WINGS STABILIZED · CARVE TO RING 1!');
    } else if (physics.exitEvent === 'OPEN_AUTO') {
      sound.playWingSnap(false);
      showToast('WINGS AUTO-INFLATED · CARVE TO RING 1!');
    }

    if (elOpenWingsPrompt) {
      const inFreefall = physics.launchPhase === 'FREEFALL';
      elOpenWingsPrompt.classList.toggle('hidden', !inFreefall);
      if (inFreefall && elOpenWingsCursor) {
        const pct = THREE.MathUtils.clamp((physics.freefallT / 1.42) * 100, 0, 100);
        elOpenWingsCursor.style.left = `${pct.toFixed(1)}%`;
      }
    }

    // Proximity Combo Streak popup chime & live HUD decay bar
    if (physics.streakPopped > 0 && !physics.chuteOpen) {
      sound.playStreakUp(physics.streakPopped);
      showToast(`PROXIMITY STREAK x${physics.streakPopped}! +${(physics.streakPopped * 500).toLocaleString()}`);
    }
    if (elStreakBanner) {
      if (physics.streakCount > 0 && !physics.chuteOpen) {
        elStreakBanner.classList.remove('hidden');
        if (elStreakVal) elStreakVal.textContent = `x${physics.streakCount}`;
        if (elStreakPts) elStreakPts.textContent = `+${(physics.streakCount * 500).toLocaleString()}`;
        if (elStreakFill) {
          const pct = THREE.MathUtils.clamp((physics.streakTimer / 3.6) * 100, 0, 100);
          elStreakFill.style.width = `${pct.toFixed(1)}%`;
        }
      } else {
        elStreakBanner.classList.add('hidden');
      }
    }

    // Record ghost run
    ghostRecorder.record(dt, physics.position, physics.yaw, physics.pitch, physics.roll);

    // Update translucent live Ghost Flyer (hidden on launch ramp so wireframe never clips athlete boots)
    const allowGhost = physics.launchPhase !== 'READY' && physics.launchPhase !== 'SPRINT' && runTime >= 0.45;
    if (allowGhost && activeGhost && sampleGhostAt(activeGhost, runTime, tmpGhostPos, tmpGhostRot)) {
      ghostMesh.visible = true;
      ghostMesh.position.copy(tmpGhostPos);
      ghostMesh.rotation.copy(tmpGhostRot);
      const zDiff = (tmpGhostPos.z - physics.position.z) / Math.max(40, physics.speed);
      elGhostDelta.textContent = zDiff <= 0
        ? `GHOST ${zDiff.toFixed(2)}s AHEAD`
        : `AHEAD OF GHOST -${Math.abs(zDiff).toFixed(2)}s`;
      elGhostDelta.classList.remove('hidden');
    } else {
      ghostMesh.visible = false;
    }

    // Ring checks with Trackmania-style live Ghost split delta!
    const ringEv = ringSystem.update(dt, physics.position, totalTime);
    if (ringEv && ringEv.type === 'HIT') {
      ringBoostTimer = 1.05;
      sound.playRingHit(ringEv.index);
      let splitTag = '';
      if (activeGhost && ghostMesh.visible) {
        const zDiff = (tmpGhostPos.z - physics.position.z) / Math.max(40, physics.speed);
        splitTag = zDiff > 0.03 ? ` · -${zDiff.toFixed(2)}s` : (zDiff < -0.03 ? ` · +${Math.abs(zDiff).toFixed(2)}s` : ' · EVEN');
      }
      showToast(ringEv.isArch
        ? `ARCH THREADED! RING ${ringEv.index}/${ringEv.total}${splitTag}`
        : `RING ${ringEv.index}/${ringEv.total}${splitTag} · BOOST!`);
      // Capture an iconic mid-flight action shot around ring 3 or 4 for the X Medal Postcard!
      if (!capturedActionShot && (ringEv.index === 3 || ringEv.index === 4)) {
        captureFlightSnapshot();
      }
    }

    // Finish condition: touch down on valley floor / bullseye pad (generous overrun so player can S-turn onto pad!)
    if (physics.landed || physics.position.z < -currentCourse.courseLength - 210) {
      landingReticle.visible = false;
      finishRun();
    }

    // Crash condition
    if (physics.crashed) {
      state = 'CRASHED';
      landingReticle.visible = false;
      sound.playCrash();
      if (elStreakBanner) elStreakBanner.classList.add('hidden');
      elCrashReason.textContent = physics.crashReason || 'CLIFF IMPACT';
      elCrashOverlay.classList.remove('hidden');
    }

    // Camera Tracking (Dual POV: 1st-Person GoPro Helmet vs Spring-Damped JohnnyFPV Chase Drone)
    tmpFwd.set(0, 0, -1).applyQuaternion(flyer.root.quaternion).normalize();
    tmpUp.set(0, 1, 0).applyQuaternion(flyer.root.quaternion).normalize();

    const mph = physics.getSpeedMph();
    const speedNorm = THREE.MathUtils.clamp((mph - 95) / 73, 0, 1);

    if (isFirstPerson) {
      // GoPro Helmet POV mounted right above helmet brow with high-speed & <8m cliff proximity buffeting!
      const proxBuffet = THREE.MathUtils.clamp((8.2 - physics.clearance) / 6.0, 0, 1);
      const buffet = (speedNorm * 0.042 + physics.tuck * 0.02 + proxBuffet * 0.068) * (physics.chuteOpen ? 0.08 : 1);
      const bx = (Math.sin(totalTime * 57) * 0.6 + Math.cos(totalTime * 31) * 0.4) * buffet;
      const by = (Math.cos(totalTime * 63) * 0.6 + Math.sin(totalTime * 29) * 0.4) * buffet;

      if (physics.chuteOpen) {
        // Under canopy: upright seated pilot eye view tilted gently downward so Bullseye & valley floor are super readable!
        camera.position.set(physics.position.x + bx, physics.position.y + 0.32 + by, physics.position.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = physics.yaw;
        camera.rotation.x = -0.26 + physics.pitch * 0.35;
        camera.rotation.z = -physics.roll * 0.28;
      } else {
        camera.position.copy(physics.position)
          .addScaledVector(tmpFwd, 0.72)
          .addScaledVector(tmpUp, 0.22);
        camera.position.x += bx;
        camera.position.y += by;

        camera.rotation.order = 'YXZ';
        camera.rotation.y = physics.yaw;
        camera.rotation.x = physics.pitch - 0.04;
        camera.rotation.z = -physics.roll * 0.85;
      }

      const targetFov = physics.chuteOpen
        ? 78
        : THREE.MathUtils.clamp(80 + speedNorm * 14 + physics.tuck * 7 + proxBuffet * 4, 78, 104);
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
    } else {
      // True Red Bull / JohnnyFPV Spring-Damped Chase Drone Camera Rig!
      stepChaseDrone(dt, totalTime);
    }

    // Live FPV Acro Drone OSD artificial horizon & visibility
    if (elFpvOsd) {
      elFpvOsd.classList.toggle('hidden', cameraMode !== 'fpv_drone' || physics.chuteOpen);
      if (cameraMode === 'fpv_drone' && !physics.chuteOpen && elFpvHorizon) {
        const deg = (-droneRoll * 180) / Math.PI;
        const pitchPx = THREE.MathUtils.clamp((physics.pitch + 0.18) * 140, -64, 64);
        elFpvHorizon.style.transform = `translate(-50%, calc(-50% + ${pitchPx.toFixed(1)}px)) rotate(${deg.toFixed(1)}deg)`;
      }
    }

    // Update HUD Telemetry & Live 3D Ground-Projected Touchdown Aim Reticle
    elTime.textContent = formatTime(runTime);
    elRings.textContent = `${ringSystem.hits}/${courseRings.length}`;
    elProx.textContent = `${physics.proximityMult.toFixed(1)}x`;
    if (physics.chuteOpen) {
      const padZ = -currentCourse.courseLength;
      const padX = currentCourse.centerX(padZ);
      const padTopY = sampleTerrainHeight(currentCourse, padX, padZ) + 1.32;
      const curGroundY = Math.max(
        sampleTerrainHeight(currentCourse, physics.position.x, physics.position.z),
        Math.hypot(physics.position.x - padX, physics.position.z - padZ) <= 44.0 ? padTopY : -1e9
      );
      const altAboveSurface = Math.max(0.2, physics.position.y - (curGroundY + 2.30));
      const sinkRate = Math.max(1.4, -physics.velocity.y);
      const tLand = Math.min(18, altAboveSurface / sinkRate);
      const predX = physics.position.x + physics.velocity.x * tLand;
      const predZ = physics.position.z + physics.velocity.z * tLand;
      const predDistToBullseye = Math.hypot(predX - padX, predZ - padZ);
      const predSurfaceY = Math.max(
        sampleTerrainHeight(currentCourse, predX, predZ),
        predDistToBullseye <= 44.0 ? padTopY : -1e9
      );
      const onBullseye = predDistToBullseye <= 12.5;

      landingReticle.visible = true;
      landingReticle.position.set(predX, predSurfaceY + 0.24, predZ);
      const pulse = 1 + Math.sin(totalTime * 8) * 0.08;
      landingReticle.scale.setScalar(onBullseye ? pulse * 1.15 : 1.0);
      reticleOuterMat.color.setHex(onBullseye ? 0xffffff : 0x2563eb);
      reticleInnerMat.color.setHex(onBullseye ? 0x60a5fa : 0xffffff);

      const dx = padX - physics.position.x;
      const dz = padZ - physics.position.z;
      const padDist = Math.hypot(dx, dz);
      // Right-hand lateral projection relative to current yaw heading
      const rightX = Math.cos(physics.yaw);
      const rightZ = -Math.sin(physics.yaw);
      const lat = dx * rightX + dz * rightZ;
      const steerDir = onBullseye
        ? '◎ LOCKED ON BULLSEYE! FLARE [S/SPACE]'
        : (Math.abs(lat) < 8 ? 'DEAD CENTER ◎' : (lat > 0 ? 'STEER RIGHT →' : '← STEER LEFT'));
      elCue.textContent = onBullseye
        ? `${steerDir} · ${Math.round(padDist)}M`
        : `◎ BULLSEYE · ${Math.round(padDist)}M · ${steerDir} · W DIVE / S+SPACE FLARE`;
      if (elSpeedSub) elSpeedSub.textContent = 'A/D TURN · W DIVE · S/SPACE FLARE';
    } else {
      landingReticle.visible = false;
      elCue.textContent = ringSystem.getNextCue(physics.position, physics.yaw).text;
      if (elSpeedSub) elSpeedSub.textContent = 'MPH AIRSPEED';
    }
    elSpeed.textContent = String(Math.round(mph));
    elSpeedBar.style.width = physics.chuteOpen
      ? `${THREE.MathUtils.clamp((mph / 65) * 100, 10, 100)}%`
      : `${THREE.MathUtils.clamp(((mph - 75) / 95) * 100, 8, 100)}%`;

    const altM = Math.max(0, Math.round(physics.position.y - currentCourse.floorY(physics.position.z)));
    elAlt.textContent = String(altM);
    elAltBar.style.width = `${THREE.MathUtils.clamp((altM / 420) * 100, 2, 100)}%`;
    elClearance.textContent = `CLEARANCE ${Math.round(physics.clearance)}M · ${physics.nearestSource}`;

    // Proximity banner & blue edge vignette
    if (physics.proximityMult >= 1.5 && !physics.chuteOpen) {
      elProxBannerVal.textContent = `${physics.proximityMult.toFixed(1)}x!`;
      elProxBanner.classList.remove('hidden');
    } else {
      elProxBanner.classList.add('hidden');
    }
    elProxVig.style.opacity = String(Math.min(0.88, physics.proximityHeat * 0.72 + physics.tuck * 0.28));

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) elEventToast.classList.add('hidden');
    }

    sound.updateFlight(mph, physics.tuck, physics.proximityHeat, true, physics.chuteOpen, physics.flareActive, physics.bankInput);
  } else {
    if (elFpvOsd) elFpvOsd.classList.add('hidden');
    // FINISH or CRASHED gentle orbit camera showcasing flyer / parachute!
    const orbitAng = totalTime * 0.35;
    camPos.set(
      physics.position.x + Math.sin(orbitAng) * 12,
      physics.position.y + 4.5,
      physics.position.z + Math.cos(orbitAng) * 12
    );
    camera.position.lerp(camPos, Math.min(1, dt * 3));
    camera.lookAt(physics.position.x, physics.position.y + 2.2, physics.position.z);
    sound.updateFlight(0, 0, 0, false, true);
  }
  }

  // Update 3D biome speed-motes & 2D cinema lens flare / waterfall mist / wind-shear FX
  cinematicFX.update(dt, camera, {
    physics,
    isFirstPerson,
    gameState: state,
    ringBoost: ringBoostTimer > 0 ? 1 : 0,
  });
  cinematicFX.render2D(fxCtx, fxCanvas.width, fxCanvas.height);

  renderWithFrame1ChuteWarmup();
}

requestAnimationFrame(animate);

// Deterministic test/capture hook for Playwright Adversarial Gauntlet & FPS audit
window.__WINGSUIT__ = {
  version: APP_VERSION,
  getState: () => ({
    version: APP_VERSION,
    state,
    course: currentCourseId,
    fps: currentFps,
    cameraMode,
    isFirstPerson,
    photoMode,
    touchEnabled,
    replayAngle: REPLAY_ANGLES[replayAngle],
    speedMph: Math.round(physics.getSpeedMph()),
    ringsHit: ringSystem.hits,
    totalRings: courseRings.length,
    clearance: Math.round(physics.clearance),
    proximityMult: Number(physics.proximityMult.toFixed(2)),
    streakCount: physics.streakCount,
    bestStreak: physics.bestStreak,
    chuteOpen: physics.chuteOpen,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    fov: Number(camera.fov.toFixed(1)),
    roll: Number(physics.roll.toFixed(3)),
    pitch: Number(physics.pitch.toFixed(3)),
    gLoad: Number(physics.gLoad.toFixed(2)),
    airCushion: Number(physics.airCushion.toFixed(2)),
    position: { x: Number(physics.position.x.toFixed(1)), y: Number(physics.position.y.toFixed(1)), z: Number(physics.position.z.toFixed(1)) },
    dronePos: { x: Number(dronePos.x.toFixed(1)), y: Number(dronePos.y.toFixed(1)), z: Number(dronePos.z.toFixed(1)) },
    humanReady: Boolean(flyer.humanAthlete?.ready),
    fx: cinematicFX.getDebugInfo(),
  }),
  setCourse: (id) => {
    loadCourse(id, false);
    elTitleOverlay.classList.add('hidden');
    state = 'FLYING';
    snapChaseDrone(0);
  },
  setCamera: (modeOrFirstPerson) => {
    if (typeof modeOrFirstPerson === 'string') {
      applyCameraMode(modeOrFirstPerson);
    } else {
      applyCameraMode(modeOrFirstPerson ? 'fpv_pilot' : 'fpv_drone');
    }
  },
  setPose: ({ x, y, z, yaw = 0, pitch = -0.2, roll = 0, speed = 64, tuck = 0.5, chute = false, chuteDeployT = null, prox = 1.0 }) => {
    if (baseTrickMode && baseTrickMode.isActive()) baseTrickMode.exit();
    elTitleOverlay.classList.add('hidden');
    elCountdown.classList.add('hidden');
    elCrashOverlay.classList.add('hidden');
    elFinishOverlay.classList.add('hidden');
    if (elOpenWingsPrompt) elOpenWingsPrompt.classList.add('hidden');
    state = 'FLYING';
    physics.launchPhase = 'FLYING';
    physics.wingOpenT = 1.0;
    physics.position.set(x, y, z);
    physics.yaw = yaw;
    physics.pitch = pitch;
    physics.roll = roll;
    physics.speed = speed;
    physics.tuck = tuck;
    physics.chuteOpen = chute;
    physics.chuteDeployT = chuteDeployT !== null ? chuteDeployT : (chute ? 1 : 0);
    physics.launchExitT = 1.0;
    launchExitCamT = 1.0;
    physics.proximityMult = prox;
    physics.proximityHeat = prox > 1.5 ? 0.85 : 0;
    physics.airCushion = prox > 1.8 ? 0.8 : 0;
    const cp = Math.cos(pitch);
    physics.velocity.set(-Math.sin(yaw) * cp * speed, Math.sin(pitch) * speed - 3.5, -Math.cos(yaw) * cp * speed);
    flyer.resetTrails(physics.position);
    // Warm up trail ribbon behind flyer for crisp contrail render
    const back = new THREE.Vector3(Math.sin(yaw), -Math.sin(pitch), Math.cos(yaw)).normalize();
    for (let i = 0; i < 18; i++) {
      const p = physics.position.clone().addScaledVector(back, (17 - i) * 1.15);
      physics.position.copy(p);
      flyer.update(0.016, physics, i * 0.016, isFirstPerson);
    }
    physics.position.set(x, y, z);
    flyer.update(0.016, physics, 1.0, isFirstPerson);
    if (!isFirstPerson) {
      snapChaseDrone(1.0);
    }
  },
  triggerFinish: ({ bullseye = true } = {}) => {
    const padZ = -currentCourse.courseLength;
    const padX = currentCourse.centerX(padZ);
    if (bullseye) {
      physics.position.set(padX + 2.5, currentCourse.floorY(padZ) + 1.5, padZ - 1.5);
    }
    physics.topSpeedMph = 158;
    physics.maxProximity = 2.8;
    physics.bestStreak = 4;
    physics.proximityScore = 3840;
    ringSystem.hits = 8;
    runTime = 22.84;
    finishRun();
  },
  startReplay: () => startReplay(),
  togglePhotoMode: () => togglePhotoMode(),
  openWorldMap: () => worldMap?.open(),
  closeWorldMap: () => worldMap?.close(),
  enterBaseMode: (spotId = 'moab') => baseTrickMode?.enter(spotId),
  exitBaseMode: () => baseTrickMode?.exit(),
  getBaseState: () => baseTrickMode?.getState?.() || null,
  baseTriggerTrick: (id = 'gainer') => baseTrickMode?.triggerTrick?.(id),
  baseStep: (steps = 1, dt = 0.016) => {
    if (!baseTrickMode || !baseTrickMode.isActive()) return;
    for (let i = 0; i < steps; i++) {
      totalTime += dt;
      worldBuilder.update(dt, totalTime, camera.position);
      baseTrickMode.update(dt, totalTime, input, camera, currentCourse, worldBuilder.archBounds);
    }
  },
  baseMode: () => baseTrickMode,
  getCourses: () => COURSE_ORDER,
  getCourseInfo: (id) => {
    const c = COURSES[id || currentCourseId];
    const rings = getCourseRings(c);
    return { id: c.id, name: c.name, rings: rings.map((r) => ({ x: r.position.x, y: r.position.y, z: r.position.z, isArch: r.isArch })) };
  },
};
