import * as THREE from 'three';
import { EXTRA_COURSES, EXTRA_COURSE_ORDER, evaluateExtraProximity } from './extraDropZones.js';
import { KJERAG_RIO_COURSES, KJERAG_RIO_ORDER, evaluateKjeragRioProximity } from './kjeragRioZones.js';
import { TABLE_MTN_COURSES, TABLE_MTN_ORDER, evaluateTableMountainProximity } from './tableMountainZone.js';
import { PANAMA_COURSES, PANAMA_ORDER } from './panamaZone.js';

/**
 * Deterministic hash & smooth 2D noise so terrain geometry,
 * tree placement, ring flight lines, and real-time proximity checks
 * share one exact mathematical source of truth.
 */
export function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 4) {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += amp * (noise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.04;
    amp *= 0.5;
  }
  return v;
}

/**
 * All 11 iconic world drop zones.
 * Flight runs along -Z (from z = 0 cliff/spire launch down to z = -1680 landing zone).
 * Average wingsuit speed ~62 m/s (139 MPH), tuck-dive ~74 m/s (165 MPH) => ~24s Gold time!
 */
export const COURSE_ORDER = [
  'lauterbrunnen',
  'moab',
  'yosemite',
  'tianmen',
  'newriver',
  'twinfalls',
  ...EXTRA_COURSE_ORDER,
  ...KJERAG_RIO_ORDER,
  ...TABLE_MTN_ORDER,
  ...PANAMA_ORDER,
];

export const COURSES = {
  lauterbrunnen: {
    id: 'lauterbrunnen',
    name: 'LAUTERBRUNNEN',
    country: 'SWITZERLAND',
    subtitle: 'STAUBBACH LIMESTONE GORGE',
    goldTime: 24.0,
    silverTime: 27.5,
    bronzeTime: 32.0,
    skybox: './skyboxes/lauterbrunnen.jpg',
    cliffTex: 'limestone',
    floorTex: 'meadow',
    fogColor: 0x9ec4e8,
    fogDensity: 0.00038,
    sunColor: 0xffe9c4,
    sunIntensity: 3.35,
    sunPos: new THREE.Vector3(380, 420, -1480),
    hemiSky: 0x8cc0f8,
    hemiGround: 0x3b4e38,
    hemiIntensity: 1.05,
    exposure: 1.08,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 405, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: true,
    riverColor: 0x267486,
    hasChalets: true,
    hasSnowPeaks: true,
    pineDensity: 1.0,
    pineColor: 0x1b3b24,
    waterfalls: [
      {
        name: 'Staubbach Falls',
        side: 1, // right cliff wall
        z: -560,
        topY: 365,
        baseY: 22,
        width: 24,
        mistScale: 1.25,
      },
      {
        name: 'Trümmelbach Cascade',
        side: -1, // left cliff wall
        z: -1120,
        topY: 315,
        baseY: 16,
        width: 15,
        mistScale: 0.85,
      },
    ],
    arches: [],
    godRays: false,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0032) * 82 + Math.sin(z * 0.0014) * 35;
    },
    halfWidth(z) {
      // Authentic wide U-shaped Swiss glacial valley opening into lush Lauterbrunnen meadows!
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const pinch = Math.sin(progress * Math.PI * 2.5) * 16;
      return 132 + progress * progress * 98 - pinch;
    },
    floorY(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 36 * (1 - progress) + 6;
    },
    wallHeight(z, side) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const ridge = 435 - progress * 75 + Math.sin(z * 0.0032 + side * 1.4) * 52;
      return Math.max(240, ridge);
    },
    // Ring flight path (8 rings threading sheer cliff shoulders, Staubbach waterfall mist, and emerald valley)
    ringSpecs: [
      { z: -170, dx: -18, y: 342, bankHint: 'BANK LEFT' },
      { z: -360, dx: -42, y: 292, bankHint: 'SKIM LEFT CLIFF' },
      { z: -555, dx: 22,  y: 238, bankHint: 'THREAD STAUBBACH FALLS' },
      { z: -760, dx: 30,  y: 190, bankHint: 'CARVE RIGHT WALL' },
      { z: -960, dx: -24, y: 146, bankHint: 'BANK LEFT' },
      { z: -1150, dx: -30, y: 108, bankHint: 'SKIM CASCADE' },
      { z: -1355, dx: 16,  y: 74,  bankHint: 'DIVE SWISS VALLEY' },
      { z: -1560, dx: 0,   y: 44,  bankHint: 'FLARE FOR LANDING' },
    ],
  },

  moab: {
    id: 'moab',
    name: 'MOAB',
    country: 'UTAH',
    subtitle: 'CRIMSON ARCH CANYON',
    goldTime: 24.0,
    silverTime: 27.5,
    bronzeTime: 32.0,
    skybox: './skyboxes/moab.jpg',
    cliffTex: 'sandstone',
    floorTex: 'sandstone',
    fogColor: 0xe8a774,
    fogDensity: 0.00042,
    sunColor: 0xffb86c,
    sunIntensity: 3.35,
    sunPos: new THREE.Vector3(-520, 310, -760),
    hemiSky: 0xffc891,
    hemiGround: 0x6b321d,
    hemiIntensity: 1.0,
    exposure: 1.12,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 395, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: false,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0.14,
    pineColor: 0x4b562e,
    waterfalls: [],
    arches: [
      {
        name: 'Delicate Crimson Arch',
        z: -740,
        dx: 0,
        centerY: 186,
        spanHalfWidth: 42,
        archHeight: 36,
        thickness: 14,
        rotY: 0.16,
      },
      {
        name: 'Red Fin Portal',
        z: -1240,
        dx: -8,
        centerY: 96,
        spanHalfWidth: 38,
        archHeight: 32,
        thickness: 12,
        rotY: -0.18,
      },
    ],
    godRays: true,
    godRayColor: 0xffc878,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0036) * 95 + Math.cos(z * 0.0018) * 28 - 28;
    },
    halfWidth(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 92 + progress * 84 + Math.sin(z * 0.005) * 14;
    },
    floorY(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 34 * (1 - progress) + 8;
    },
    wallHeight(z, side) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      // Stepped mesa plateaus
      const raw = 380 - progress * 75 + Math.sin(z * 0.0055 + side * 2.1) * 65;
      return Math.round(raw / 45) * 45 + 15;
    },
    ringSpecs: [
      { z: -175, dx: 18,  y: 332, bankHint: 'BANK RIGHT' },
      { z: -365, dx: -22, y: 280, bankHint: 'CARVE CANYON' },
      { z: -555, dx: -8,  y: 232, bankHint: 'LINE UP ARCH' },
      { z: -740, dx: 0,   y: 186, bankHint: 'THREAD THE ARCH!', isArch: true },
      { z: -945, dx: 24,  y: 142, bankHint: 'SKIM RED FIN' },
      { z: -1240, dx: -8, y: 96,  bankHint: 'THREAD FIN PORTAL!', isArch: true },
      { z: -1410, dx: 14, y: 66,  bankHint: 'GOLDEN DIVE' },
      { z: -1565, dx: 0,  y: 42,  bankHint: 'FLARE FOR LANDING' },
    ],
  },

  yosemite: {
    id: 'yosemite',
    name: 'YOSEMITE',
    country: 'CALIFORNIA',
    subtitle: 'EL CAPITAN GRANITE WALL',
    goldTime: 24.0,
    silverTime: 27.5,
    bronzeTime: 32.0,
    skybox: './skyboxes/yosemite.jpg',
    cliffTex: 'granite',
    floorTex: 'meadow',
    fogColor: 0xb7cde0,
    fogDensity: 0.00035,
    sunColor: 0xffe9c2,
    sunIntensity: 3.15,
    sunPos: new THREE.Vector3(520, 480, -420),
    hemiSky: 0x9ac6f0,
    hemiGround: 0x45523b,
    hemiIntensity: 1.05,
    exposure: 1.08,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 420, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: true,
    riverColor: 0x3b8ea5,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 1.15,
    pineColor: 0x1c3a22,
    waterfalls: [
      {
        name: 'Bridalveil Fall',
        side: 1,
        z: -740,
        topY: 360,
        baseY: 20,
        width: 28,
        mistScale: 1.4,
      },
    ],
    arches: [],
    godRays: true,
    godRayColor: 0xfff0cc,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0028) * 76 - Math.sin(z * 0.0012) * 32;
    },
    halfWidth(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 132 + progress * progress * 98;
    },
    floorY(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 36 * (1 - progress) + 6;
    },
    wallHeight(z, side) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      // Towering sheer El Capitan monolith on the left (side < 0)
      const elCapBoost = side < 0 ? 155 * Math.exp(-Math.pow((z + 620) / 480, 2)) : 0;
      return 410 - progress * 70 + elCapBoost + Math.sin(z * 0.004 + side) * 44;
    },
    ringSpecs: [
      { z: -175, dx: -24, y: 356, bankHint: 'HUG EL CAPITAN' },
      { z: -370, dx: -28, y: 302, bankHint: 'SKIM GRANITE WALL' },
      { z: -560, dx: -16, y: 248, bankHint: 'SWOOP RIGHT' },
      { z: -740, dx: 26,  y: 196, bankHint: 'BRIDALVEIL MIST' },
      { z: -945, dx: 22,  y: 148, bankHint: 'CARVE PINE GORGE' },
      { z: -1150, dx: -18, y: 108, bankHint: 'BANK LEFT' },
      { z: -1360, dx: 10,  y: 72,  bankHint: 'MERCED RIVER RUN' },
      { z: -1565, dx: 0,   y: 44,  bankHint: 'FLARE FOR LANDING' },
    ],
  },

  tianmen: {
    id: 'tianmen',
    name: 'TIANMEN',
    country: 'CHINA',
    subtitle: "HEAVEN'S GATE KARST ARCH",
    goldTime: 25.0,
    silverTime: 28.5,
    bronzeTime: 33.0,
    skybox: './skyboxes/tianmen.jpg',
    cliffTex: 'karst',
    floorTex: 'meadow',
    fogColor: 0xc2d4e0,
    fogDensity: 0.00052,
    sunColor: 0xffe8c8,
    sunIntensity: 2.95,
    sunPos: new THREE.Vector3(340, 440, -1100),
    hemiSky: 0xc8ddf0,
    hemiGround: 0x3b4d4a,
    hemiIntensity: 1.15,
    exposure: 1.1,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 425, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: false,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0.72,
    pineColor: 0x1e3c2c,
    waterfalls: [],
    arches: [
      {
        name: "Heaven's Gate",
        z: -740,
        dx: 0,
        centerY: 202,
        spanHalfWidth: 46,
        archHeight: 54,
        thickness: 22,
        rotY: 0.06,
        isHeavensGate: true,
      },
    ],
    godRays: true,
    godRayColor: 0xfff0d4,
    cloudSea: true,
    centerX(z) {
      return Math.sin(z * 0.003) * 74 + Math.cos(z * 0.0016) * 24 - 24;
    },
    halfWidth(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 112 + progress * 92 + Math.sin(z * 0.005) * 16;
    },
    floorY(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 30 * (1 - progress) + 6;
    },
    wallHeight(z, side) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 460 - progress * 80 + Math.sin(z * 0.0065 + side * 1.9) * 85;
    },
    ringSpecs: [
      { z: -175, dx: -18, y: 362, bankHint: 'DIVE KARST SPIRES' },
      { z: -365, dx: 20,  y: 306, bankHint: 'CARVE MIST RIDGE' },
      { z: -555, dx: 6,   y: 252, bankHint: "AIM HEAVEN'S GATE" },
      { z: -740, dx: 0,   y: 202, bankHint: "THREAD HEAVEN'S GATE!", isArch: true },
      { z: -955, dx: -24, y: 152, bankHint: 'SKIM CLOUD SEA' },
      { z: -1160, dx: 22, y: 110, bankHint: 'BANK RIGHT' },
      { z: -1365, dx: -10, y: 74, bankHint: 'FINAL PLUNGE' },
      { z: -1565, dx: 0,  y: 44,  bankHint: 'FLARE FOR LANDING' },
    ],
  },

  newriver: {
    id: 'newriver',
    name: 'NEW RIVER GORGE',
    country: 'WEST VIRGINIA',
    subtitle: 'BRIDGE DAY STEEL ARCH',
    goldTime: 24.0,
    silverTime: 27.5,
    bronzeTime: 32.0,
    skybox: './skyboxes/yosemite.jpg',
    cliffTex: 'limestone',
    floorTex: 'meadow',
    fogColor: 0xbcd0e2,
    fogDensity: 0.00040,
    sunColor: 0xffe4b8,
    sunIntensity: 3.1,
    sunPos: new THREE.Vector3(460, 460, -380),
    hemiSky: 0x99c4ef,
    hemiGround: 0x4b4228,
    hemiIntensity: 1.05,
    exposure: 1.08,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 395, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: true,
    riverColor: 0x2d7f8f,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 1.25,
    pineColor: 0x2a4a24,
    autumnTint: true,
    waterfalls: [],
    arches: [],
    bridge: {
      name: 'New River Gorge Bridge',
      z: -320,
      deckY: 325,
      archDrop: 95,
      spanWidth: 340,
      steelColor: 0x5c3a2a,
    },
    godRays: true,
    godRayColor: 0xffe6b3,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0030) * 86;
    },
    halfWidth(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 114 + progress * 86 + Math.sin(z * 0.004) * 14;
    },
    floorY(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 32 * (1 - progress) + 6;
    },
    wallHeight(z, side) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 375 - progress * 65 + Math.sin(z * 0.0045 + side * 1.6) * 48;
    },
    ringSpecs: [
      { z: -155, dx: 0,   y: 342, bankHint: 'AIM UNDER BRIDGE' },
      { z: -320, dx: 0,   y: 278, bankHint: 'THREAD STEEL ARCH!', isArch: true },
      { z: -530, dx: 42,  y: 224, bankHint: 'SKIM APPALACHIAN RIDGE' },
      { z: -740, dx: -38, y: 178, bankHint: 'CARVE GORGE LEFT' },
      { z: -950, dx: -22, y: 138, bankHint: 'HUG CANYON TREES' },
      { z: -1160, dx: 18, y: 102, bankHint: 'SWOOP OVER RIVER' },
      { z: -1365, dx: 16, y: 68,  bankHint: 'NEW RIVER SPRINT' },
      { z: -1565, dx: 0,  y: 42,  bankHint: 'FLARE FOR LANDING' },
    ],
  },

  twinfalls: {
    id: 'twinfalls',
    name: 'TWIN FALLS',
    country: 'IDAHO',
    subtitle: 'PERRINE BRIDGE & SNAKE RIVER',
    goldTime: 24.0,
    silverTime: 27.5,
    bronzeTime: 32.0,
    skybox: './skyboxes/moab.jpg',
    cliffTex: 'karst',
    floorTex: 'meadow',
    fogColor: 0xd4c3b0,
    fogDensity: 0.00038,
    sunColor: 0xffe0b2,
    sunIntensity: 3.2,
    sunPos: new THREE.Vector3(-480, 420, -480),
    hemiSky: 0xafd0ee,
    hemiGround: 0x4b4238,
    hemiIntensity: 1.0,
    exposure: 1.1,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 390, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: true,
    riverColor: 0x2a959e,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0.42,
    pineColor: 0x2b4528,
    waterfalls: [
      {
        name: 'Shoshone Mist Cascade',
        side: -1,
        z: -940,
        topY: 290,
        baseY: 16,
        width: 24,
        mistScale: 1.25,
      },
    ],
    arches: [],
    bridge: {
      name: 'Perrine Bridge',
      z: -310,
      deckY: 320,
      archDrop: 88,
      spanWidth: 325,
      steelColor: 0x5c7282,
    },
    godRays: true,
    godRayColor: 0xffe4b8,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0033) * 84 - 16;
    },
    halfWidth(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 108 + progress * 82 + Math.cos(z * 0.0045) * 12;
    },
    floorY(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 30 * (1 - progress) + 6;
    },
    wallHeight(z, side) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const raw = 345 - progress * 55 + Math.sin(z * 0.004 + side) * 28;
      return Math.round(raw / 30) * 30 + 18;
    },
    ringSpecs: [
      { z: -155, dx: 0,   y: 338, bankHint: 'DIVE PERRINE SPAN' },
      { z: -310, dx: 0,   y: 274, bankHint: 'THREAD PERRINE ARCH!', isArch: true },
      { z: -520, dx: -24, y: 222, bankHint: 'SKIM BASALT RIM' },
      { z: -735, dx: 24,  y: 176, bankHint: 'CARVE SNAKE RIVER' },
      { z: -940, dx: -22, y: 134, bankHint: 'SHOSHONE MIST' },
      { z: -1150, dx: 18, y: 98,  bankHint: 'LOW RIVER SKIM' },
      { z: -1360, dx: -8, y: 66,  bankHint: 'CANYON SPRINT' },
      { z: -1565, dx: 0,  y: 40,  bankHint: 'FLARE FOR LANDING' },
    ],
  },

  ...EXTRA_COURSES,
  ...KJERAG_RIO_COURSES,
  ...TABLE_MTN_COURSES,
  ...PANAMA_COURSES,
};

/**
 * Exact terrain heightfield function shared by mesh builder, prop scattering,
 * collision detection, and real-time proximity sensor.
 */
export function sampleTerrainHeight(course, x, z) {
  if (course.flatOuterTerrain) return course.floorY(z);
  const cx = course.centerX(z);
  const hw = course.halfWidth(z);
  const fl = course.floorY(z);
  const dx = x - cx;
  const side = dx >= 0 ? 1 : -1;
  const adx = Math.abs(dx);

  // Subtle valley floor undulation (flat near river center)
  const valleyRipple = fbm2D(x * 0.012, z * 0.012, 3) * 4.5 * THREE.MathUtils.smoothstep(adx, 14, hw * 0.7);
  if (adx <= hw * 0.62) {
    return fl + valleyRipple;
  }

  // Broad glacial U-profile cliff rise from 0.56*hw -> 1.45*hw (massive solid mountain walls, zero vertical knife-spikes!)
  const wallH = course.wallHeight(z, side);
  const t = THREE.MathUtils.clamp((adx - hw * 0.56) / (hw * 0.92), 0, 1);
  const cliffProfile = t * t * (3 - 2 * t);
  const cragNoise = fbm2D(x * 0.0052 + side * 7.3, z * 0.0048, 3) * 26;
  const fineButtress = fbm2D(x * 0.014, z * 0.012, 2) * 8;
  const strataStep = Math.sin(cliffProfile * Math.PI * 5.0) * (course.id === 'moab' ? 9.5 : 3.4);
  let h = fl + cliffProfile * wallH + (cragNoise + fineButtress) * Math.min(1, t * 1.2) + strataStep * t;

  // Beyond the rim, sweep smoothly into massive surrounding mountain ranges (continuous all the way out!)
  if (adx > hw * 1.48) {
    const outerT = (adx - hw * 1.48) / 360;
    const ridgeNoise = fbm2D(x * 0.0028, z * 0.0028, 3) * 145;
    h += Math.min(240, outerT * 110) + ridgeNoise * Math.min(1, outerT);
  }

  // Gentle launch cliff terrace behind z = 0 so the cliff exit ledge feels monumental
  if (z > -45) {
    const launchFactor = THREE.MathUtils.smoothstep(z, -45, 5);
    const shelfDist = Math.abs(x - course.launchPos.x);
    const launchShelf = (course.launchPos.y - 6) * Math.exp(-Math.pow(shelfDist / 48, 2));
    h = Math.max(h, launchShelf * launchFactor);
  }

  return h;
}

/**
 * Compute world ring center positions for a course.
 */
export function getCourseRings(course) {
  return course.ringSpecs.map((spec, idx) => {
    const cx = course.centerX(spec.z) + spec.dx;
    const nextSpec = course.ringSpecs[idx + 1];
    let dirX = 0;
    let dirY = -0.2;
    let dirZ = -1;
    if (nextSpec) {
      const ncx = course.centerX(nextSpec.z) + nextSpec.dx;
      const v = new THREE.Vector3(ncx - cx, nextSpec.y - spec.y, nextSpec.z - spec.z).normalize();
      dirX = v.x; dirY = v.y; dirZ = v.z;
    }
    return {
      index: idx,
      position: new THREE.Vector3(cx, spec.y, spec.z),
      direction: new THREE.Vector3(dirX, dirY, dirZ).normalize(),
      radius: spec.isArch ? 16.5 : 14.5,
      bankHint: spec.bankHint,
      isArch: Boolean(spec.isArch),
    };
  });
}

/**
 * Fast, exact clearance & proximity calculation against terrain cliffs,
 * arches, and hero rock buttresses.
 * Returns { clearance, groundClearance, nearestSource, crashed }.
 */
export function evaluateProximity(course, pos, archBounds = []) {
  const groundY = sampleTerrainHeight(course, pos.x, pos.z);
  const groundClearance = pos.y - groundY;

  // Sample surrounding cliff wall offsets at flyer altitude to detect side-cliff skimming!
  let minWallClearance = groundClearance;
  let nearestSource = 'GROUND';

  const probeDists = [2, 4, 6, 9, 12, 16, 22];
  const dirs = [
    [-1, 0], [1, 0], [-0.7, -0.7], [0.7, -0.7], [0, -1],
  ];

  for (let i = 0; i < dirs.length; i++) {
    const [dx, dz] = dirs[i];
    for (let j = 0; j < probeDists.length; j++) {
      const d = probeDists[j];
      if (d >= minWallClearance) break;
      const h = sampleTerrainHeight(course, pos.x + dx * d, pos.z + dz * d);
      if (h >= pos.y - 1.5) {
        minWallClearance = d;
        nearestSource = 'CLIFF';
        break;
      }
    }
  }

  // Check distance to arch rock spans & steel arch bridges (Moab / Tianmen / Wadi Rum / WV / Twin Falls!)
  let crashedArch = false;
  for (let i = 0; i < archBounds.length; i++) {
    const a = archBounds[i];
    if (!a || a.type === 'tower' || a.type === 'monolith' || (a.type && a.type !== 'arch' && a.type !== 'bridge') || !a.spanHalfWidth || !a.archHeight) continue;
    const dz = Math.abs(pos.z - a.z);
    if (dz < a.thickness * 0.8 + 26) {
      const dx = pos.x - a.x;
      const dy = pos.y - a.centerY;
      const rx = a.spanHalfWidth - a.thickness * 0.45;
      const ry = a.archHeight - a.thickness * 0.45;
      const normDist = Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
      const srcLabel = a.isBridge ? 'BRIDGE' : 'ARCH';

      if (dz < a.thickness * 0.65) {
        // CRITICAL FIX: Steel bridges are open canyon air below the arch — NEVER crash on lower half (dy < 0) unless hitting side abutments!
        const hitBridge = a.isBridge
          ? ((dy >= 0 && normDist >= 1.0 && normDist <= 1.55) || Math.abs(dx) > rx * 1.08)
          : (normDist >= 1.0 && normDist <= 1.55 && dy > -ry * 1.15);

        if (hitBridge) {
          crashedArch = true;
          nearestSource = srcLabel;
        } else if (normDist < 1.0 || (a.isBridge && dy < 0 && Math.abs(dx) < rx)) {
          // Thrilling Arch / Bridge Threading Proximity Surge! Rewards threading under arches & bridges with 2.5x–2.8x!
          const edgeDist = Math.min(5.0, Math.max(2.4, (1.0 - normDist) * Math.min(rx, ry)));
          if (edgeDist < minWallClearance) {
            minWallClearance = edgeDist;
            nearestSource = srcLabel;
          }
        }
      } else {
        // Approaching arch/bridge portal rim builds proximity anticipation smoothly
        const rimGap = Math.max(0, dz - a.thickness * 0.65);
        const portalProx = rimGap * 0.45 + 3.5;
        if (normDist < 1.05 && portalProx < minWallClearance) {
          minWallClearance = portalProx;
          nearestSource = srcLabel;
        }
      }
    }
  }

  // Check distance to Dubai supertall skyscrapers, Wadi Rum monoliths, Kjerag/Rio & Table Mountain landmarks!
  const extraProx = evaluateExtraProximity(pos, archBounds);
  if (extraProx && typeof extraProx.clearance === 'number' && extraProx.clearance < minWallClearance) {
    minWallClearance = extraProx.clearance;
    nearestSource = extraProx.nearestSource || nearestSource;
  }

  const kjeragRioProx = evaluateKjeragRioProximity(course, pos);
  if (kjeragRioProx && typeof kjeragRioProx.clearance === 'number' && kjeragRioProx.clearance < minWallClearance) {
    minWallClearance = kjeragRioProx.clearance;
    nearestSource = kjeragRioProx.nearestSource || kjeragRioProx.source || nearestSource;
  }

  const tableMtnProx = evaluateTableMountainProximity(course, pos);
  if (tableMtnProx && typeof tableMtnProx.clearance === 'number' && tableMtnProx.clearance < minWallClearance) {
    minWallClearance = tableMtnProx.clearance;
    nearestSource = tableMtnProx.nearestSource || tableMtnProx.source || nearestSource;
  }

  let crashReason = null;
  if (kjeragRioProx?.crashed) {
    nearestSource = kjeragRioProx.nearestSource || kjeragRioProx.source || nearestSource;
    crashReason = kjeragRioProx.crashReason || crashReason;
  } else if (tableMtnProx?.crashed) {
    nearestSource = tableMtnProx.nearestSource || tableMtnProx.source || nearestSource;
    crashReason = tableMtnProx.crashReason || crashReason;
  }

  const crashed =
    groundClearance < 1.8 ||
    crashedArch ||
    Boolean(extraProx?.crashed) ||
    Boolean(kjeragRioProx?.crashed) ||
    Boolean(tableMtnProx?.crashed);

  return {
    clearance: Math.max(0, minWallClearance),
    groundClearance: Math.max(0, groundClearance),
    nearestSource,
    crashed,
    ...(crashReason ? { crashReason } : {}),
  };
}
