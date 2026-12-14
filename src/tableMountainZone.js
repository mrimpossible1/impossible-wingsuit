import * as THREE from 'three';

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function noise2D(x, z) {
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

function fbm2D(x, z, octaves = 4) {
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

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(x, edge0, edge1) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Drop Zone 11 for IMPOSSIBLE®: WINGSUIT (Wave 4 Bucket-List Drop Zone)
 * - TABLE MOUNTAIN, SOUTH AFRICA · TWELVE APOSTLES & CAMPS BAY
 *   · HERO LANDMARK #1: Razor-flat horizontal Table Mountain quartzitic sandstone plateau rim
 *     plunging sheer beneath launch + modern glass-and-sandstone Upper Aerial Cableway Station
 *     with twin catenary haul cables sweeping down to the lower Kloof Nek pylon
 *   · HERO LANDMARK #2: Iconic "Tablecloth" orographic cloud cascade — multi-layered GPU-animated
 *     volumetric white mist blanket & billowing rim plumes spilling over the flat summit lip
 *     while keeping all 8 rings 100% unobstructed
 *   · HERO LANDMARK #3: The Twelve Apostles coastal buttress chain (8 sculpted flat-capped
 *     quartzitic sandstone columns using cape_albedo/cape_normal/cape_rough with exact proximity
 *     bounds for PROXIMITY 2.5x–3.0x!) + unmistakable conical Lion's Head Peak & Signal Hill saddle
 *   · HERO LANDMARK #4: Expansive shimmering Fresnel South Atlantic Ocean with animated sun-glint
 *     waves & rolling white surf foam washing onto the curved golden Camps Bay beachfront,
 *     accented by instanced Cape Fynbos olive shrubs, beachfront palms, and sunlit white hillside villas
 *
 * Official IMPOSSIBLE® brand palette ONLY (#000000, #FFFFFF, #0D2856 Navy, #2563EB Royal Blue).
 * Zero circular imports. Lean batched/instanced rendering (15 added draw calls -> locked 60 FPS).
 */

export const TABLE_MTN_ORDER = ['tablemountain'];

const SEA_LEVEL = 4.0;
const PLATEAU_TOP_Y = 411.5;

function _tableMountainCenterX(z) {
  const p = clamp(-z / 1680, 0, 1);
  // Sweeps gracefully left along the Twelve Apostles cliff chain, then carves right into Camps Bay beach
  return Math.sin(z * 0.0026) * 44 - Math.sin(p * Math.PI) * 32 + p * p * 34;
}

export const TABLE_MTN_COURSES = {
  tablemountain: {
    id: 'tablemountain',
    name: 'TABLE MOUNTAIN',
    country: 'SOUTH AFRICA',
    subtitle: 'TWELVE APOSTLES & CAMPS BAY',
    goldTime: 24.5,
    silverTime: 28.0,
    bronzeTime: 32.5,
    skybox: './skyboxes/tablemountain.jpg',
    cliffTex: 'cape',
    floorTex: 'meadow',
    fogColor: 0xb3cce0,
    fogDensity: 0.00030,
    sunColor: 0xffe8c2,
    sunIntensity: 3.35,
    sunPos: new THREE.Vector3(620, 290, -1180),
    hemiSky: 0x80b8f0,
    hemiGround: 0x454a3a,
    hemiIntensity: 1.08,
    exposure: 1.11,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 415, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: false,
    riverColor: 0x0c4a7a,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0.0,
    pineColor: 0x4a5938,
    skipMeadow: true,
    skipButtresses: true,
    flatOuterTerrain: true,
    waterfalls: [],
    arches: [],
    godRays: true,
    godRayColor: 0xffe4b4,
    cloudSea: false,
    centerX(z) {
      return _tableMountainCenterX(z);
    },
    halfWidth(z) {
      const progress = clamp(-z / 1680, 0, 1);
      return 128 + progress * 86;
    },
    floorY() {
      return SEA_LEVEL;
    },
    wallHeight() {
      return 0;
    },
    ringSpecs: [
      { z: -180,  dx: -6,  y: 350, bankHint: 'DROP OFF TABLE MTN' },
      { z: -370,  dx: -10, y: 296, bankHint: 'SKIM TWELVE APOSTLES' },
      { z: -560,  dx: -12, y: 244, bankHint: 'CARVE SANDSTONE CLIFFS' },
      { z: -755,  dx: 8,   y: 194, bankHint: "SPOT LION'S HEAD" },
      { z: -955,  dx: -12, y: 148, bankHint: 'HUG APOSTLES BUTTRESS' },
      { z: -1155, dx: 10,  y: 106, bankHint: 'SWOOP ATLANTIC COAST' },
      { z: -1360, dx: 10,  y: 70,  bankHint: 'CAMPS BAY VILLAS RUN' },
      { z: -1565, dx: 0,   y: 42,  bankHint: 'FLARE FOR CAMPS BAY' },
    ],
  },
};

// ============================================================================
// Exact Analytical Cape Peninsula Topography (Shared by Mesh, Props & Physics)
// ============================================================================

function _smin(a, b, k) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return b * (1 - h) + a * h - k * h * (1 - h);
}

function _smax(a, b, k) {
  return -_smin(-a, -b, k);
}

/**
 * Base mainland Camps Bay / Clifton coastline X (excluding the Lion's Head / Signal Hill headland bulge).
 */
function _getBaseCoastX(z) {
  const southCove = Math.exp(-Math.pow((z + 1560) / 230, 2)) * 28;
  const northernHeadland = smoothstep(z, -220, 120) * 32;
  const gentleWave = Math.sin(z * 0.0042 + 0.5) * 14 + Math.sin(z * 0.0115 - 0.8) * 6;
  return 126 + southCove + northernHeadland + gentleWave;
}

/**
 * Broad, asymmetric Cape Peninsula headland extension carrying Lion's Head & Signal Hill seamlessly
 * out from the Camps Bay / Clifton mainland coast (ZERO ocean gap separating them from shore!).
 */
function _getPeninsulaBulge(z) {
  const d = -z; // distance south from Table Mountain launch (> 0)
  const headEnv = smoothstep(d, 520, 740) * (1.0 - smoothstep(d, 1180, 1430));
  const lionProm = Math.exp(-Math.pow((d - 845) / 215, 2)) * 345;
  const signalProm = Math.exp(-Math.pow((d - 1135) / 245, 2)) * 365;
  const rockyCoves = (Math.sin(d * 0.019 + 1.2) * 18 + Math.cos(d * 0.037 - 0.4) * 9) * headEnv;
  return Math.max(lionProm, signalProm) * 0.86 + Math.min(lionProm, signalProm) * 0.24 + rockyCoves;
}

/**
 * True connected Cape Peninsula & Camps Bay Atlantic shoreline X coordinate for a given Z.
 * Ocean lies to the right (x > shoreX) and beyond Camps Bay cove (z < -1738).
 * Mirrored identically in the South Atlantic Ocean fragment shader for exact surf foam alignment!
 */
function _getShorelineX(z) {
  return _getBaseCoastX(z) + _getPeninsulaBulge(z);
}

/**
 * Inner cliff toe X of the continuous Twelve Apostles Back Table escarpment (left flank, x < 0).
 */
function _getEscarpmentX(z) {
  const cx = _tableMountainCenterX(z);
  const progress = clamp(-z / 1680, 0, 1);
  // Stays solidly left of the 8 sculpted Apostles buttresses so they jut out naturally
  return cx - 108 - progress * 24 + Math.sin(z * 0.0055) * 12;
}

/**
 * Sculpted asymmetric Cape Peninsula Headland: Kloof Nek hillside saddle + Lion's Head rugged rocky
 * crag summit + Signal Hill long sweeping olive-green fynbos whaleback ridge.
 * Fully anchored to the mainland coast inside _getShorelineX(z) — zero floating cones!
 */
function _samplePeninsulaHeadlandY(x, z, shoreX, baseShoreX) {
  const headDistInland = shoreX - x;
  if (headDistInland <= -24 || x < baseShoreX - 85 || z > -460 || z < -1500) {
    return -18;
  }

  // Smooth taper to sea floor right along the connected Cape Peninsula headland coastline
  const shoreTaper = smoothstep(headDistInland, -4, 42);
  const d = -z;
  const headlandMask = smoothstep(d, 510, 710) * (1.0 - smoothstep(d, 1210, 1455));

  // 1. Broad rolling Cape Peninsula coastal bluff & Kloof Nek hillside saddle bridging seamlessly from mainland
  const saddleInlandMask = smoothstep(x, baseShoreX - 55, baseShoreX + 35);
  const bluffUndul = fbm2D(x * 0.0075 + 2.3, z * 0.0075 - 1.7, 3) * 11.5;
  const bluffY = SEA_LEVEL + (14.0 + smoothstep(headDistInland, 20, 130) * 26.0 + bluffUndul) * shoreTaper * headlandMask * saddleInlandMask;

  // Gentle Kloof Nek hillside bridge anchoring Lion's Head's inland western flank cleanly into Camps Bay foothills
  const kx = (x - 215) / 135;
  const kz = (z + 860) / 195;
  const kR = Math.hypot(kx, kz);
  let kloofSaddleY = SEA_LEVEL - 10;
  if (kR < 1.25) {
    const kProf = Math.pow(1.0 - smoothstep(kR, 0.05, 1.22), 1.35);
    const kUndul = fbm2D(x * 0.009 + 7.1, z * 0.009 + 3.4, 3) * 9.0;
    kloofSaddleY = SEA_LEVEL + (64.0 * kProf + kUndul * kProf) * shoreTaper;
  }

  // 2. Lion's Head: broad, asymmetric, multi-ridged fynbos mountain base + iconic rugged rocky crag cap
  // Centered inland on the peninsula at (345, -848), domain-warped & spur-sculpted (NEVER a circular cone!)
  const ldx0 = x - 345;
  const ldz0 = z + 848;
  const lCos = Math.cos(-0.34);
  const lSin = Math.sin(-0.34);
  const lRotX = ldx0 * lCos - ldz0 * lSin;
  const lRotZ = ldx0 * lSin + ldz0 * lCos;

  // Non-periodic FBM domain warp breaks all circular symmetry
  const warpX = fbm2D(x * 0.0058 + 1.4, z * 0.0058 + 6.2, 3) * 44.0;
  const warpZ = fbm2D(x * 0.0058 + 9.1, z * 0.0058 - 3.8, 3) * 44.0;
  const wLx = lRotX + warpX;
  const wLz = lRotZ + warpZ;

  // Asymmetric inland vs seaward breadth: sweeping broader inland shoulder toward Camps Bay/Kloof Nek
  const rxScale = wLx < 0 ? 228.0 : 158.0;
  const rzScale = wLz < 0 ? 198.0 : 172.0;
  const lAng = Math.atan2(wLz, wLx);
  // Sculpted radiating mountain spurs & erosion gullies (3 primary buttress shoulders)
  const spurMod = 1.0 + 0.14 * Math.cos(lAng * 3.0 + 0.55) + 0.08 * Math.sin(lAng * 5.0 - 1.15);
  const lBaseR = Math.hypot(wLx / (rxScale * spurMod), wLz / (rzScale * spurMod));

  let lionY = SEA_LEVEL - 10;
  if (lBaseR < 1.32) {
    // Sweeping olive-green fynbos mountain apron (gentle 22–32° slopes up to ~162m)
    const baseBody = Math.pow(1.0 - smoothstep(lBaseR, 0.04, 1.26), 1.42);
    const gullyNoise = fbm2D(x * 0.011 + 4.3, z * 0.011 - 2.1, 3) * 16.0 * baseBody;
    const apronH = 158.0 * baseBody + gullyNoise;

    // Iconic rugged, slightly flat-crested asymmetric quartzitic sandstone summit head (162m -> ~256m)
    const cx = (lRotX - 10 + warpX * 0.42) / 62.0;
    const cz = (lRotZ + 4 + warpZ * 0.42) / 48.0;
    const cAng = Math.atan2(cz, cx);
    const cragFacet = 1.0 + 0.16 * Math.cos(cAng * 4.0 - 0.7) + 0.10 * Math.sin(cAng * 7.0 + 1.2);
    const capR = Math.hypot(cx / cragFacet, cz / cragFacet);
    let cragH = 0;
    if (capR < 1.18) {
      // Steep shoulder rising to a rugged rocky turret crown (NOT a sharp needle/traffic cone!)
      const turret = 1.0 - smoothstep(capR, 0.22, 1.12);
      const crownPlateau = Math.pow(turret, 0.78);
      const cragRough = fbm2D(x * 0.024 + 12.7, z * 0.024 + 4.1, 3) * 14.0 * turret;
      cragH = 98.0 * crownPlateau + cragRough;
    }

    lionY = SEA_LEVEL + (apronH + cragH) * shoreTaper;
  }

  // 3. Signal Hill: long, sweeping, gently-crested olive-green fynbos whaleback ridge!
  // Sculpted around a 265m diagonal ridge spine segment from (372, -975) to (412, -1235) — ZERO cone peak!
  const ax = 372;
  const az = -975;
  const bx = 412;
  const bz = -1235;
  const abx = bx - ax;
  const abz = bz - az;
  const abLen2 = abx * abx + abz * abz;
  const segT = clamp(((x - ax) * abx + (z - az) * abz) / abLen2, 0, 1);
  const px = ax + abx * segT;
  const pz = az + abz * segT;

  // Signed lateral offset across the whaleback (negative = inland toward Camps Bay, positive = seaward Atlantic)
  const ux = abx / Math.sqrt(abLen2);
  const uz = abz / Math.sqrt(abLen2);
  // Perpendicular pointing seaward (+X)
  const nx = -uz;
  const nz = ux;
  const sdx = x - px + warpX * 0.55;
  const sdz = z - pz + warpZ * 0.55;
  const lat = sdx * nx + sdz * nz;
  const lon = sdx * ux + sdz * uz;

  // Wider gentle fynbos slope on inland side (185m), steeper coastal drop on seaward Atlantic side (118m)
  const latScale = lat < 0 ? 185.0 : 118.0;
  const lonScale = 128.0;
  const sigR = Math.hypot(lat / latScale, lon / lonScale);

  let signalY = SEA_LEVEL - 10;
  if (sigR < 1.28) {
    // Broad flat-backed / gently domed whaleback cross-section (peak crest ~128–136m)
    const whaleback = Math.pow(1.0 - smoothstep(sigR, 0.14, 1.24), 1.15);
    // Gentle longitudinal spine profile: merges smoothly into Lion's Head neck, broadens across Signal Hill,
    // then tapers gracefully down toward the southern Camps Bay headland
    const spineProfile = 0.88 + 0.16 * Math.sin(segT * Math.PI * 0.85 + 0.25) - 0.22 * segT * segT;
    const ridgeUndul = fbm2D(x * 0.0085 + 9.4, z * 0.0085 - 5.2, 3) * 10.5 * whaleback;
    signalY = SEA_LEVEL + (134.0 * whaleback * spineProfile + ridgeUndul) * shoreTaper;
  }

  // Seamlessly blend coastal bluff, Kloof Nek saddle, Lion's Head, and Signal Hill whaleback with smooth-max
  let combined = _smax(bluffY, kloofSaddleY, 18.0);
  combined = _smax(combined, lionY, 22.0);
  combined = _smax(combined, signalY, 24.0);
  return combined;
}

/**
 * Deterministic heightfield for the unified Cape Peninsula: Table Mountain plateau, Twelve Apostles
 * back escarpment, Cape Fynbos coastal foothills, golden Camps Bay beachfront coves, AND the
 * connected Cape Peninsula headland carrying Lion's Head & Signal Hill.
 */
function _sampleCapeMassifY(x, z) {
  const baseShoreX = _getBaseCoastX(z);
  const shoreX = _getShorelineX(z);
  const escX = _getEscarpmentX(z);
  const southCoveFade = 1.0 - smoothstep(-z, 1712, 1765);

  // 1. Curved golden Camps Bay beachfront & coastal foothills sloping up from ocean -> cliff toe
  // Uses baseShoreX for foothill rise so flight corridor & Twelve Apostles foothills stay 100% unchanged!
  const distInlandBase = baseShoreX - x;
  const distInlandTrue = shoreX - x;
  let coastalY;
  if (distInlandTrue <= 0) {
    // Submerge smoothly below sea level for seamless surf transition
    coastalY = SEA_LEVEL - clamp(-distInlandTrue * 0.26, 0, 20);
  } else {
    // Gentle flat golden beach apron around Camps Bay landing pad (y = 4.65m), then rising hillside foothills
    const beachBand = smoothstep(distInlandTrue, 0, 18) * 0.68;
    const hillStart = baseShoreX - (escX + 86);
    const hillFrac = clamp((distInlandBase - 52) / Math.max(55, hillStart), 0, 1.35);
    const hillRise = Math.pow(clamp(hillFrac, 0, 1), 1.65) * 58;
    const foothillUndul = fbm2D(x * 0.0085, z * 0.0085, 3) * 7.5 * smoothstep(distInlandBase, 48, 120);
    coastalY = SEA_LEVEL + beachBand + hillRise + foothillUndul;
  }

  // Smoothly dip the southern tip of Camps Bay cove underwater beyond z = -1735
  const beachFloorY = SEA_LEVEL + (coastalY - SEA_LEVEL) * southCoveFade - (1.0 - southCoveFade) * 14.0;

  // 2. Sheer Twelve Apostles Back Table Mountain Escarpment rising on the left (x < escX)
  const cliffProgress = smoothstep(escX + 26 - x, 0, 108);
  const zFade = clamp((-z - 40) / 1640, 0, 1);
  const ridgeTop = 382 - zFade * 94 + fbm2D(x * 0.0022, z * 0.0022, 3) * 28;
  // Flat-topped Back Table crest with crisp sedimentary horizontal stepping on sheer face
  const strataLedge = Math.sin(cliffProgress * Math.PI * 6.0) * 5.2 * cliffProgress * (1.0 - cliffProgress) * 4.0;
  const cragDetail = fbm2D(x * 0.0075 + 3.1, z * 0.0072, 3) * 16.0 * cliffProgress;
  // Softly taper escarpment south of Camps Bay toward Hout Bay headland
  const southRidgeFade = 1.0 - smoothstep(-z, 1520, 1880);
  const escarpmentY = SEA_LEVEL + (ridgeTop - SEA_LEVEL + strataLedge + cragDetail) * cliffProgress * southRidgeFade;

  let h = Math.max(beachFloorY, escarpmentY);

  // 2b. Connected Cape Peninsula Headland: Kloof Nek saddle + Lion's Head + Signal Hill whaleback
  const headlandY = _samplePeninsulaHeadlandY(x, z, shoreX, baseShoreX);
  if (headlandY > h - 16) {
    h = _smax(h, headlandY, 10.0);
  }

  // 3. HERO LANDMARK #1: Iconic Razor-Flat Horizontal Table Mountain Summit Plateau (z = +260..-10)
  // Unmistakable sheer flat-topped sandstone tabletop plunging straight down beneath launch (0, 415, 0)!
  const frontCliffMask = smoothstep(z, -62, -9); // Steep 370m vertical cliff wall from z=-9 to z=-62!
  const rightRimMask = 1.0 - smoothstep(x, 86, 156); // Drops sharply on right side toward Kloof Nek & Atlantic!
  const leftRimMask = smoothstep(x, -1180, -820);
  const backRimMask = 1.0 - smoothstep(z, 265, 390);
  const plateauMask = frontCliffMask * rightRimMask * leftRimMask * backRimMask;

  if (plateauMask > 0.001) {
    // Crisp, razor-flat horizontal summit table (micro-slab variation only ±1.1m on top!)
    const isTop = smoothstep(plateauMask, 0.82, 0.99);
    const slabMicro = fbm2D(x * 0.018, z * 0.018, 2) * 1.15;
    const faceCrag = fbm2D(x * 0.011, z * 0.015, 3) * 14.0 * (1.0 - isTop);
    const frontSteep = Math.pow(plateauMask, 0.72);
    const plateauY = SEA_LEVEL + (PLATEAU_TOP_Y - SEA_LEVEL + slabMicro) * frontSteep + faceCrag * frontSteep;
    h = Math.max(h, plateauY);
  }

  // Keep Camps Bay landing pad zone gently flat at y = 4.6m (landing pad sits at y = 4.8m, bottom 4.35m)
  const padX = _tableMountainCenterX(-1680);
  const padDist = Math.hypot(x - padX, z + 1680);
  if (padDist < 62) {
    const padBlend = 1.0 - smoothstep(padDist, 38, 62);
    h = THREE.MathUtils.lerp(h, SEA_LEVEL + 0.58, padBlend);
  }

  return h;
}

// ============================================================================
// Exact Twelve Apostles Buttress & Cableway Proximity Bounds (Deterministic)
// ============================================================================

/**
 * 8 Dramatic Twelve Apostles Quartzitic Sandstone Buttresses marching down the left flank
 * (x < 0, z = -245..-1315). All 8 rings maintain >30m clearance; banking left lets players
 * skim their sheer vertical faces at <6m for PROXIMITY 2.5x–3.0x!
 */
const APOSTLE_SPECS = [
  { name: 'BARRIER BUTTRESS',       x: -124, z: -245,  rx: 42, rz: 46, baseY: 16, topY: 392, rotY:  0.14 },
  { name: 'VALKEN BUTTRESS',        x: -146, z: -395,  rx: 44, rz: 48, baseY: 14, topY: 378, rotY: -0.22 },
  { name: 'KASTEELSPOORT BUTTRESS', x: -156, z: -545,  rx: 44, rz: 48, baseY: 12, topY: 368, rotY:  0.31 },
  { name: 'POSTERN BUTTRESS',       x: -142, z: -695,  rx: 43, rz: 46, baseY: 12, topY: 356, rotY: -0.15 },
  { name: 'WOOD BUTTRESS',          x: -138, z: -850,  rx: 44, rz: 48, baseY: 10, topY: 342, rotY:  0.25 },
  { name: 'SPRING BUTTRESS',        x: -126, z: -1005, rx: 42, rz: 46, baseY:  8, topY: 326, rotY: -0.28 },
  { name: 'SLANGOLIE BUTTRESS',     x: -100, z: -1160, rx: 44, rz: 48, baseY:  6, topY: 306, rotY:  0.19 },
  { name: 'JUDAS PEAK BUTTRESS',    x:  -82, z: -1315, rx: 44, rz: 50, baseY:  5, topY: 285, rotY: -0.11 },
];

const CABLEWAY_STATION_BOUND = {
  x: -46,
  z: -14,
  halfW: 13.5,
  halfD: 11.5,
  baseY: PLATEAU_TOP_Y - 12,
  topY: PLATEAU_TOP_Y + 13.5,
};

/**
 * Exact real-time proximity & collision evaluation for Drop Zone 11 (Table Mountain).
 * Checks:
 *  1. Table Mountain flat summit plateau, sheer front drop & Twelve Apostles back escarpment
 *  2. All 8 sculpted Twelve Apostles quartzitic sandstone buttresses (triggers PROXIMITY 2.5x–3.0x!)
 *  3. Upper Aerial Cableway Station on the plateau rim
 *  4. Lion's Head Peak & Signal Hill coastal headland
 *
 * Returns `{ clearance, source, crashed, crashReason }`.
 */
export function evaluateTableMountainProximity(course, pos) {
  if (!course || course.id !== 'tablemountain' || !pos) {
    return { clearance: Infinity, source: null, crashed: false, crashReason: '' };
  }

  let minClearance = Infinity;
  let source = null;
  let crashed = false;
  let crashReason = '';

  // 1. Check main Table Mountain massif / escarpment / Camps Bay hillside heightfield
  const massifY = _sampleCapeMassifY(pos.x, pos.z);
  const massifVertClear = pos.y - massifY;

  // Give a brief grace margin right at the launch deck (z > -6, |x| < 10) where launch platform sits over plateau top
  const onLaunchDeck = pos.z > -7 && Math.abs(pos.x) < 10 && pos.y > PLATEAU_TOP_Y - 1.5;

  if (!onLaunchDeck && massifVertClear < 1.65) {
    const onLionsHeadland = pos.x > 190 && pos.z < -560 && pos.z > -1420 && massifY > 45;
    return {
      clearance: 0,
      source: onLionsHeadland ? "LION'S HEAD" : (massifY > 95 ? 'TABLE MOUNTAIN' : 'CAMPS BAY SLOPE'),
      crashed: true,
      crashReason: onLionsHeadland
        ? "CLIPPED LION'S HEAD HEADLAND"
        : (massifY > 95 ? 'CLIPPED TABLE MOUNTAIN CLIFF' : 'GROUND IMPACT'),
    };
  }
  if (!onLaunchDeck && massifVertClear < minClearance) {
    const onLionsHeadland = pos.x > 190 && pos.z < -560 && pos.z > -1420 && massifY > 45;
    minClearance = massifVertClear;
    source = onLionsHeadland ? "LION'S HEAD" : (massifY > 95 ? 'TABLE MOUNTAIN' : 'GROUND');
  }

  // Horizontal cliff-face proximity probing against the sheer Table Mountain / Back Table / Lion's Head walls
  const probeDists = [2.5, 5, 8, 12, 16, 22];
  const probeDirs = [
    [-1, 0],
    [-0.75, -0.66],
    [-0.75, 0.66],
    [0, 1],
    [1, 0],
  ];
  if (!onLaunchDeck) {
    for (let i = 0; i < probeDirs.length; i++) {
      const [dx, dz] = probeDirs[i];
      for (let j = 0; j < probeDists.length; j++) {
        const d = probeDists[j];
        if (d >= minClearance) break;
        const h = _sampleCapeMassifY(pos.x + dx * d, pos.z + dz * d);
        if (h >= pos.y - 1.4) {
          minClearance = d;
          source = pos.x + dx * d > 190 ? "LION'S HEAD" : 'CLIFF';
          break;
        }
      }
    }
  }

  // 2. Check all 8 sculpted Twelve Apostles buttresses (exact tapered vertical column distance!)
  for (let i = 0; i < APOSTLE_SPECS.length; i++) {
    const b = APOSTLE_SPECS[i];
    const dz = pos.z - b.z;
    if (Math.abs(dz) > b.rz + 32) continue;
    const dx = pos.x - b.x;
    if (Math.abs(dx) > b.rx + 32) continue;
    if (pos.y > b.topY + 24 || pos.y < b.baseY - 4) continue;

    // Account for sculpted flared talus base & slight crown taper of each sandstone buttress
    const yFrac = clamp((pos.y - b.baseY) / Math.max(1, b.topY - b.baseY), 0, 1);
    const taper = yFrac < 0.22
      ? 1.0 + (0.22 - yFrac) * 0.48
      : (yFrac > 0.86 ? 1.0 - (yFrac - 0.86) * 0.55 : 0.96);

    const effRx = b.rx * taper;
    const effRz = b.rz * taper;
    const normR = Math.hypot(dx / effRx, dz / effRz);
    const radialDist = (normR - 1.0) * Math.min(effRx, effRz);
    const topDist = Math.max(0, pos.y - b.topY);
    const dist = radialDist > 0
      ? Math.hypot(radialDist, topDist)
      : (pos.y > b.topY ? topDist : radialDist);

    if (dist < 1.65) {
      return {
        clearance: 0,
        source: 'TWELVE APOSTLES',
        crashed: true,
        crashReason: `CLIPPED ${b.name}`,
      };
    }

    if (dist < minClearance) {
      minClearance = dist;
      source = 'TWELVE APOSTLES';
    }
  }

  // 3. Check Upper Aerial Cableway Station AABB on the Table Mountain plateau rim
  {
    const c = CABLEWAY_STATION_BOUND;
    const dxBox = Math.abs(pos.x - c.x) - c.halfW;
    const dzBox = Math.abs(pos.z - c.z) - c.halfD;
    if (dxBox < 26 && dzBox < 26 && pos.y <= c.topY + 20 && pos.y >= c.baseY - 4) {
      const qx = Math.max(0, dxBox);
      const qy = Math.max(0, pos.y - c.topY);
      const qz = Math.max(0, dzBox);
      const dist = Math.sqrt(qx * qx + qy * qy + qz * qz);
      if (dist < 1.65) {
        return {
          clearance: 0,
          source: 'CABLEWAY STATION',
          crashed: true,
          crashReason: 'CLIPPED UPPER CABLEWAY STATION',
        };
      }
      if (dist < minClearance) {
        minClearance = dist;
        source = 'CABLEWAY STATION';
      }
    }
  }

  return {
    clearance: Math.max(0, minClearance),
    source,
    crashed,
    crashReason,
  };
}

// ============================================================================
// Internal Texture, Geometry & Material Builders
// ============================================================================

function _loadTexture(wb, url, isColor = true, repeat = null) {
  if (wb && typeof wb._loadTex === 'function') {
    return wb._loadTex(url, isColor, repeat);
  }
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  return tex;
}

function _mergeBufferGeometries(geos) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vOffset = 0;

  for (const g of geos) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) normals.push(n.getX(i), n.getY(i), n.getZ(i));
      else normals.push(0, 1, 0);
      if (u) uvs.push(u.getX(i), u.getY(i));
      else uvs.push(0, 0);
    }
    if (g.index) {
      const idx = g.index;
      for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + vOffset);
    } else {
      for (let i = 0; i < p.count; i++) indices.push(i + vOffset);
    }
    vOffset += p.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

/**
 * Photoreal World-Space Tri-Planar Cape Quartzitic Sandstone + Fynbos + Golden Beach Material.
 * Supports both regular meshes (massif / Lion's Head) AND InstancedMesh (Twelve Apostles buttresses!).
 */
function _createCapeRockBiomeMaterial(wb, course, { includeBeach = true, cacheKey = 'cape_massif_triplanar_v1' } = {}) {
  const capeAlbedo = _loadTexture(wb, './textures/cape_albedo.jpg', true);
  const capeNormal = _loadTexture(wb, './textures/cape_normal.jpg', false);
  const capeRough = _loadTexture(wb, './textures/cape_rough.jpg', false);
  const meadowAlbedo = _loadTexture(wb, './textures/meadow_albedo.jpg', true);

  const mat = new THREE.MeshStandardMaterial({
    map: capeAlbedo,
    normalMap: capeNormal,
    roughnessMap: capeRough,
    roughness: 0.88,
    metalness: 0.04,
  });

  const sunDir = course.sunPos.clone().normalize();
  mat.customProgramCacheKey = () => cacheKey;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMeadowMap = { value: meadowAlbedo };
    shader.uniforms.uSunDir = { value: sunDir };
    shader.uniforms.uIncludeBeach = { value: includeBeach ? 1.0 : 0.0 };
    shader.uniforms.uSeaLevel = { value: SEA_LEVEL };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vCapeWorldPos;
        varying vec3 vCapeWorldNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 cLocalP = vec4( transformed, 1.0 );
        vec3 cLocalN = objectNormal;
        #ifdef USE_INSTANCING
          cLocalP = instanceMatrix * cLocalP;
          cLocalN = mat3( instanceMatrix ) * cLocalN;
        #endif
        vec4 cWP = modelMatrix * cLocalP;
        vCapeWorldPos = cWP.xyz;
        vCapeWorldNorm = normalize( mat3( modelMatrix ) * cLocalN );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uMeadowMap;
        uniform vec3 uSunDir;
        uniform float uIncludeBeach;
        uniform float uSeaLevel;
        varying vec3 vCapeWorldPos;
        varying vec3 vCapeWorldNorm;

        float capeHash21(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float capeNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(capeHash21(i), capeHash21(i + vec2(1.0, 0.0)), u.x),
            mix(capeHash21(i + vec2(0.0, 1.0)), capeHash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float capeFbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
          for (int i = 0; i < 3; i++) {
            v += a * capeNoise(p);
            p = rot * p * 2.07 + vec2(11.3, 7.1);
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <map_fragment>',
        `
        vec3 cN = normalize( vCapeWorldNorm );
        vec3 cBlend = pow( abs( cN ), vec3( 4.2 ) );
        cBlend /= ( cBlend.x + cBlend.y + cBlend.z + 1e-5 );

        // Dual-scale world-space tri-planar Cape quartzitic sandstone sampling (zero cliff UV stretching!)
        float scaleNear = 0.026;
        float scaleFar  = 0.0068;
        vec2 uvX = vec2( vCapeWorldPos.z, vCapeWorldPos.y ) * scaleNear;
        vec2 uvY = vec2( vCapeWorldPos.x, vCapeWorldPos.z ) * scaleNear;
        vec2 uvZ = vec2( vCapeWorldPos.x, vCapeWorldPos.y ) * scaleNear;

        vec3 rockNear =
          texture2D( map, uvX ).rgb * cBlend.x +
          texture2D( map, uvY ).rgb * cBlend.y +
          texture2D( map, uvZ ).rgb * cBlend.z;

        vec3 rockMacro =
          texture2D( map, vec2( vCapeWorldPos.z, vCapeWorldPos.y ) * scaleFar ).rgb * cBlend.x +
          texture2D( map, vec2( vCapeWorldPos.x, vCapeWorldPos.z ) * scaleFar ).rgb * cBlend.y +
          texture2D( map, vec2( vCapeWorldPos.x, vCapeWorldPos.y ) * scaleFar ).rgb * cBlend.z;

        vec3 rockTex = mix( rockNear, rockMacro, 0.34 );

        // Non-periodic multi-scale Cape terrain variation (breaks up strata on Lion's Head & adds natural scrub/sand grain)
        float dSouth = -vCapeWorldPos.z;
        float headlandMask = smoothstep( 128.0, 205.0, vCapeWorldPos.x )
          * smoothstep( 470.0, 650.0, dSouth )
          * (1.0 - smoothstep( 1280.0, 1470.0, dSouth ));
        float terrainFbm = capeFbm( vCapeWorldPos.xz * 0.014 );
        float detailFbm = capeFbm( vCapeWorldPos.xz * 0.048 + vec2(3.7, 9.2) );

        // Authentic horizontal Table Mountain quartzitic sandstone sedimentary strata on Twelve Apostles;
        // dampened & fractured into weathered rugged crag rock on Lion's Head (ZERO traffic-cone horizontal stripes!)
        float strataWave = sin( vCapeWorldPos.y * 0.24 + sin( vCapeWorldPos.z * 0.014 ) * 1.4 ) * 0.5 + 0.5;
        float fineBed = sin( vCapeWorldPos.y * 0.72 + vCapeWorldPos.x * 0.015 ) * 0.5 + 0.5;
        float cragVar = capeFbm( vec2( vCapeWorldPos.x * 0.019 + vCapeWorldPos.z * 0.013, vCapeWorldPos.y * 0.024 ) );
        float rockMix = mix( strataWave * 0.65 + fineBed * 0.35, cragVar * 0.85 + 0.08, headlandMask * 0.88 );

        vec3 slateQuartz = vec3( 0.74, 0.75, 0.77 );
        vec3 ochreSand = vec3( 1.08, 0.87, 0.67 );
        vec3 headGranite = mix( vec3( 0.58, 0.57, 0.54 ), vec3( 0.82, 0.75, 0.64 ), cragVar );
        vec3 rockTint = mix( mix( slateQuartz, ochreSand, rockMix ), headGranite, headlandMask * 0.65 );
        vec3 rockCol = rockTex * rockTint;

        // Subtle crevice darkening in deep sandstone beds (softened on headland crags)
        float strataAO = mix( 0.84 + 0.22 * smoothstep( 0.15, 0.85, fineBed ), 0.82 + 0.24 * detailFbm, headlandMask * 0.85 );
        rockCol *= strataAO;

        // Cape Fynbos olive-green & sage mountain vegetation on foothills, plateau, Signal Hill & Lion's Head apron
        vec3 fynbosTex = texture2D( uMeadowMap, vCapeWorldPos.xz * 0.018 ).rgb;
        float fynbosPatch = terrainFbm * 0.65 + detailFbm * 0.35;
        vec3 fynbosCol = fynbosTex * mix( vec3(0.40, 0.48, 0.28), vec3(0.58, 0.62, 0.39), fynbosPatch );

        float slopeFlat = smoothstep( 0.56, 0.84, cN.y );
        float foothillAlt = 1.0 - smoothstep( 105.0, 215.0, vCapeWorldPos.y );
        float plateauAlt = smoothstep( 394.0, 409.0, vCapeWorldPos.y );
        float fynbosMask = clamp( slopeFlat * (foothillAlt * 0.86 + plateauAlt * 0.52 + 0.18), 0.0, 0.92 );

        // Blanket Lion's Head lower/mid slopes & ALL of Signal Hill's whaleback ridge in lush mottled olive Cape fynbos,
        // leaving Lion's Head's upper rocky summit crag (y > 168m) exposed as rugged weathered sandstone!
        float headSlope = smoothstep( 0.38, 0.70, cN.y );
        float headFynbosAlt = 1.0 - smoothstep( 158.0, 196.0, vCapeWorldPos.y + (terrainFbm - 0.5) * 28.0 );
        float headCoastalRock = smoothstep( uSeaLevel + 4.0, uSeaLevel + 18.0, vCapeWorldPos.y );
        float headGullyBreak = smoothstep( 0.24, 0.68, fynbosPatch + cN.y * 0.32 );
        float headFynbos = headlandMask * headSlope * headFynbosAlt * headCoastalRock * headGullyBreak * 0.93;
        fynbosMask = max( fynbosMask, headFynbos );

        vec3 surfaceCol = mix( rockCol, fynbosCol, fynbosMask );

        // Dark weathered Cape granite coastal boulders along the rugged headland shoreline (x > 195 near sea level)
        if ( headlandMask > 0.01 ) {
          float rockShoreAlt = 1.0 - smoothstep( uSeaLevel + 2.0, uSeaLevel + 17.0, vCapeWorldPos.y );
          vec3 graniteCoast = rockTex * mix( vec3( 0.34, 0.33, 0.32 ), vec3( 0.52, 0.49, 0.44 ), detailFbm );
          surfaceCol = mix( surfaceCol, graniteCoast, headlandMask * rockShoreAlt * 0.85 );
        }

        // Warm Sunlit Golden Camps Bay Beachfront Sand (#d8c7a8 in sRGB under ACES sunlight, NEVER stark white!)
        if ( uIncludeBeach > 0.5 ) {
          float coveSandArea = 1.0 - headlandMask * 0.92;
          float sandEdgeNoise = (terrainFbm - 0.5) * 2.8 + (detailFbm - 0.5) * 1.4;
          float beachAlt = 1.0 - smoothstep( uSeaLevel + 1.9, uSeaLevel + 7.4, vCapeWorldPos.y + sandEdgeNoise );
          float beachFlat = smoothstep( 0.76, 0.95, cN.y );
          float beachMask = beachAlt * beachFlat * coveSandArea;
          float wetBand = 1.0 - smoothstep( uSeaLevel + 0.05, uSeaLevel + 1.45, vCapeWorldPos.y );
          // True linear albedo for warm sunlit golden Cape sand (#d8c7a8) + subtle coastal sand/dune texture variation
          float sandGrain = 0.88 + 0.14 * detailFbm + 0.10 * rockNear.r;
          vec3 drySand = mix( vec3( 0.52, 0.43, 0.29 ), vec3( 0.61, 0.51, 0.35 ), terrainFbm ) * sandGrain;
          vec3 wetSand = vec3( 0.27, 0.22, 0.15 ) * (0.90 + 0.14 * rockNear.r);
          vec3 sandCol = mix( drySand, wetSand, wetBand * 0.82 );
          surfaceCol = mix( surfaceCol, sandCol, beachMask );
        }

        diffuseColor.rgb *= surfaceCol;
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Crisp Cape Town golden-hour Atlantic grazing rim-light separating cliff ribs cleanly!
        vec3 cView = normalize( cameraPosition - vCapeWorldPos );
        vec3 cNorm = normalize( vCapeWorldNorm );
        float cFres = pow( 1.0 - max( dot( cNorm, cView ), 0.0 ), 3.0 );
        float cSun = smoothstep( -0.2, 0.85, dot( cNorm, uSunDir ) );
        float altWeight = smoothstep( 14.0, 120.0, vCapeWorldPos.y );
        totalEmissiveRadiance += vec3( 1.0, 0.82, 0.58 ) * cFres * (0.18 + 0.55 * cSun) * altWeight * 0.24;
        `
      );
  };

  return mat;
}

// ============================================================================
// HERO LANDMARK #1: Unified Flat-Topped Table Mountain, Twelve Apostles &
// Connected Cape Peninsula Headland (Lion's Head + Signal Hill) Massif Mesh
// ============================================================================

function _buildCapeMassifMesh(course, capeMat, worldGroup) {
  // Single unified high-resolution Cape Peninsula massif mesh (1 single draw call, ZERO seams!).
  // Covers Table Mountain plateau (z=+390..-10), Twelve Apostles back ridge (x=-1580..-60),
  // Cape Fynbos coastal foothills, warm golden Camps Bay coves, AND the seamlessly connected
  // Cape Peninsula headland carrying Lion's Head & Signal Hill (x=+120..+680, z=-520..-1460).
  const segX = 164;
  const segZ = 156;
  const xMin = -1580;
  const xMax = 680;
  const zMax = 390;   // behind launch
  const zMin = -1920; // beyond Camps Bay beach into Atlantic Ocean

  const positions = new Float32Array((segX + 1) * (segZ + 1) * 3);
  const uvs = new Float32Array((segX + 1) * (segZ + 1) * 2);
  const indices = [];

  let ptr = 0;
  let uvPtr = 0;

  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const z = zMax + (zMin - zMax) * tz; // decreases from +390 to -1920
    for (let ix = 0; ix <= segX; ix++) {
      const tx = ix / segX;
      // Three-zone non-linear X packing:
      //  - [0.00..0.20]: Back Table far left plateau (-1580..-280)
      //  - [0.20..0.64]: Active sheer cliffs, foothills & Camps Bay coves (-280..+180, ~6.3m spacing!)
      //  - [0.64..1.00]: Connected Cape Peninsula headland, Lion's Head & Signal Hill (+180..+680, ~8.5m spacing!)
      let x;
      if (tx < 0.20) {
        const u = tx / 0.20;
        x = xMin + Math.pow(u, 0.72) * (-280 - xMin);
      } else if (tx < 0.64) {
        const u = (tx - 0.20) / 0.44;
        x = -280 + u * (180 - (-280));
      } else {
        const u = (tx - 0.64) / 0.36;
        x = 180 + u * (xMax - 180);
      }

      let y = _sampleCapeMassifY(x, z);

      // Ground outer perimeter edges cleanly below ocean level so ZERO undersides/floating edges ever appear
      const isEdge = ix === 0 || ix === segX || iz === 0 || iz === segZ;
      if (isEdge) {
        y = -24;
      }

      positions[ptr++] = x;
      positions[ptr++] = y;
      positions[ptr++] = z;
      uvs[uvPtr++] = tx * 20;
      uvs[uvPtr++] = tz * 22;
    }
  }

  // Because x increases with ix (+X) and z decreases with iz (-Z):
  // Triangle (a, b, c) has (b-a) x (c-a) = (+X) x (-Z) = +Y outward-facing normal!
  const stride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, capeMat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  worldGroup.add(mesh);
}

/**
 * Modern Glass-and-Sandstone Table Mountain Upper Aerial Cableway Station perched on the
 * flat plateau rim (x = -46, z = -14, y = 411.5) + twin steel haul cables sweeping down to Kloof Nek!
 * Only 3 draw calls total (architecture, reflective panoramic glass, steel pylons/cables/trim).
 */
function _buildUpperCablewayStation(wb, worldGroup) {
  const sx = CABLEWAY_STATION_BOUND.x;
  const sz = CABLEWAY_STATION_BOUND.z;
  const sy = PLATEAU_TOP_Y;

  const bodyParts = [];
  const glassParts = [];
  const steelParts = [];

  // 1. Anchored Cape quartzitic stone foundation plinth sunk 16m deep into tabletop rock (zero floating!)
  const plinth = new THREE.BoxGeometry(25, 18, 21);
  plinth.translate(sx, sy - 7.5, sz);
  bodyParts.push(plinth);

  // Main upper station crisp white-and-stone concrete wing
  const mainHall = new THREE.BoxGeometry(21, 7.2, 16);
  mainHall.translate(sx, sy + 4.8, sz + 1.2);
  bodyParts.push(mainHall);

  // Iconic cantilevered flat architectural viewing deck roof slab overlooking Camps Bay
  const roofDeck = new THREE.BoxGeometry(26.5, 1.35, 22);
  roofDeck.translate(sx + 0.8, sy + 9.0, sz - 0.5);
  bodyParts.push(roofDeck);

  // Circular panoramic observation drum (signature Table Mountain Upper Cableway silhouette!)
  const rotundaBase = new THREE.CylinderGeometry(8.2, 8.8, 3.2, 20);
  rotundaBase.translate(sx + 8.5, sy + 2.6, sz - 4.2);
  bodyParts.push(rotundaBase);

  const rotundaCap = new THREE.CylinderGeometry(9.6, 9.2, 1.1, 20);
  rotundaCap.translate(sx + 8.5, sy + 8.8, sz - 4.2);
  bodyParts.push(rotundaCap);

  // 2. Wrap-around panoramic dark tinted observation glass windows
  const frontGlass = new THREE.BoxGeometry(18.5, 4.6, 1.2);
  frontGlass.translate(sx - 0.8, sy + 5.4, sz - 6.7);
  glassParts.push(frontGlass);

  const sideGlass = new THREE.BoxGeometry(1.2, 4.6, 13.5);
  sideGlass.translate(sx + 10.4, sy + 5.4, sz + 1.0);
  glassParts.push(sideGlass);

  const rotundaGlass = new THREE.CylinderGeometry(8.35, 8.35, 4.4, 20);
  rotundaGlass.translate(sx + 8.5, sy + 6.2, sz - 4.2);
  glassParts.push(rotundaGlass);

  // 3. Official IMPOSSIBLE® Navy / Steel Cableway Portal Frame, Observation Mast & Twin Haul Cables
  const accentBand = new THREE.BoxGeometry(26.8, 0.65, 22.3);
  accentBand.translate(sx + 0.8, sy + 9.75, sz - 0.5);
  steelParts.push(accentBand);

  // Twin steel A-frame cableway portal masts on the front cliff edge of the station
  [-5.2, 5.2].forEach((ox) => {
    const leg = new THREE.CylinderGeometry(0.45, 0.72, 11.5, 8);
    leg.translate(sx + ox - 3.5, sy + 5.5, sz - 10.2);
    steelParts.push(leg);
  });
  const crossBeam = new THREE.BoxGeometry(12.2, 0.95, 1.1);
  crossBeam.translate(sx - 3.5, sy + 11.1, sz - 10.2);
  steelParts.push(crossBeam);

  // Lower Kloof Nek Cableway Anchor Pylon anchored firmly into the lower left coastal slope
  const lowX = -114;
  const lowZ = -215;
  const lowGroundY = _sampleCapeMassifY(lowX, lowZ);
  const lowTopY = lowGroundY + 26;
  const lowTower = new THREE.CylinderGeometry(1.1, 2.8, 34, 8);
  lowTower.translate(lowX, lowGroundY + 11, lowZ);
  steelParts.push(lowTower);
  const lowCross = new THREE.BoxGeometry(11.0, 1.1, 1.2);
  lowCross.translate(lowX, lowTopY, lowZ);
  steelParts.push(lowCross);

  // Twin taut catenary steel cableway cables swooping from Upper Station down to lower pylon
  const cableOffsets = [-3.6, 3.6];
  for (const co of cableOffsets) {
    const p0 = new THREE.Vector3(sx - 3.5 + co, sy + 10.8, sz - 10.2);
    const p1 = new THREE.Vector3(lowX + co, lowTopY - 0.4, lowZ);
    const segs = 10;
    for (let s = 0; s < segs; s++) {
      const tA = s / segs;
      const tB = (s + 1) / segs;
      const a = new THREE.Vector3().lerpVectors(p0, p1, tA);
      const b = new THREE.Vector3().lerpVectors(p0, p1, tB);
      // Natural catenary sag
      a.y -= Math.sin(tA * Math.PI) * 18.0;
      b.y -= Math.sin(tB * Math.PI) * 18.0;
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const cyl = new THREE.CylinderGeometry(0.16, 0.16, len, 6);
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      cyl.applyQuaternion(quat);
      cyl.translate(mid.x, mid.y, mid.z);
      steelParts.push(cyl);
    }
  }

  // Iconic rotating cylindrical glass-and-Navy Table Mountain Aerial Cablecar suspended mid-span!
  const carT = 0.34;
  const carPos = new THREE.Vector3(
    THREE.MathUtils.lerp(sx - 3.5 - 3.6, lowX - 3.6, carT),
    THREE.MathUtils.lerp(sy + 10.8, lowTopY - 0.4, carT) - Math.sin(carT * Math.PI) * 18.0 - 4.4,
    THREE.MathUtils.lerp(sz - 10.2, lowZ, carT)
  );
  const carHanger = new THREE.CylinderGeometry(0.22, 0.28, 4.2, 6);
  carHanger.translate(carPos.x, carPos.y + 2.6, carPos.z);
  steelParts.push(carHanger);

  const carRoof = new THREE.CylinderGeometry(2.6, 2.9, 1.0, 14);
  carRoof.translate(carPos.x, carPos.y + 1.2, carPos.z);
  bodyParts.push(carRoof);

  const carGlass = new THREE.CylinderGeometry(2.75, 2.65, 2.2, 14);
  carGlass.translate(carPos.x, carPos.y - 0.3, carPos.z);
  glassParts.push(carGlass);

  const carBase = new THREE.CylinderGeometry(2.6, 2.1, 1.1, 14);
  carBase.translate(carPos.x, carPos.y - 1.8, carPos.z);
  steelParts.push(carBase);

  const stoneWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe6e1d6,
    roughness: 0.72,
    metalness: 0.08,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0d2856,
    emissive: 0x1e3a6e,
    emissiveIntensity: 0.22,
    roughness: 0.12,
    metalness: 0.88,
    envMapIntensity: 1.45,
  });

  const navySteelMat = new THREE.MeshStandardMaterial({
    color: 0x0d2856,
    emissive: 0x2563eb,
    emissiveIntensity: 0.14,
    roughness: 0.38,
    metalness: 0.72,
  });

  const bodyMesh = new THREE.Mesh(_mergeBufferGeometries(bodyParts), stoneWhiteMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  const glassMesh = new THREE.Mesh(_mergeBufferGeometries(glassParts), glassMat);
  const steelMesh = new THREE.Mesh(_mergeBufferGeometries(steelParts), navySteelMat);
  steelMesh.castShadow = true;

  worldGroup.add(bodyMesh, glassMesh, steelMesh);
}

// ============================================================================
// HERO LANDMARK #2: The Iconic "Tablecloth" Orographic Cloud Cascade
// ============================================================================

/**
 * Multi-layered GPU-animated volumetric "Tablecloth" cloud cascade drifting gracefully over
 * the razor-flat Table Mountain rim and spilling softly down the sheer upper cliff face (y=355..430),
 * while maintaining a crystal-clear central launch channel so all 8 rings stay 100% unobstructed!
 * Only 2 draw calls total (1 draped volumetric cloud cascade mesh + 1 GPU volumetric points system).
 */
function _buildTableclothCloudCascade(wb, course, worldGroup) {
  const mistTex = _loadTexture(wb, './textures/mist_puff.png', true);

  // 1. Draped Volumetric Orographic Cloud Waterfall Sheet (left & right wings framing launch cleanly!)
  const drapeGeos = [];
  const wings = [
    { x0: -480, x1: -26, segX: 30 }, // Wide sweeping left Tablecloth spilling over rim & upper Apostles
    { x0: 26,   x1: 175, segX: 14 }, // Crisp right shoulder Tablecloth spilling toward Devil's Peak edge
  ];

  const segV = 22; // 0..1 along flow: 0 = across flat tabletop (+115), 0.55 = lip (-10), 1.0 = cliff spill (y=352)
  for (const w of wings) {
    const pos = [];
    const uvs = [];
    const idx = [];
    const stride = w.segX + 1;

    for (let iv = 0; iv <= segV; iv++) {
      const tv = iv / segV;
      // Smooth curved cascade profile: horizontal over flat tabletop, bending gently over the lip & spilling down
      let z;
      let y;
      if (tv < 0.52) {
        const u = tv / 0.52;
        z = THREE.MathUtils.lerp(115, -10, u);
        y = PLATEAU_TOP_Y + 7.5 + Math.sin(u * Math.PI) * 6.0;
      } else {
        const u = (tv - 0.52) / 0.48;
        // Curves slightly forward as it pours over the cliff edge, then drapes softly down y=418 -> y=354
        z = -10 - Math.sin(u * Math.PI * 0.55) * 34;
        y = THREE.MathUtils.lerp(PLATEAU_TOP_Y + 7.5, 354, Math.pow(u, 1.38));
      }

      for (let ix = 0; ix <= w.segX; ix++) {
        const tx = ix / w.segX;
        const x = THREE.MathUtils.lerp(w.x0, w.x1, tx);
        const billow = fbm2D(x * 0.015, tv * 4.2, 3) * 8.5;
        pos.push(x, y + billow, z - Math.abs(billow) * 0.4);
        uvs.push(tx, tv);
      }
    }

    for (let iv = 0; iv < segV; iv++) {
      for (let ix = 0; ix < w.segX; ix++) {
        const a = iv * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    drapeGeos.push(g);
  }

  const tableclothGeo = _mergeBufferGeometries(drapeGeos);
  const fogColor = new THREE.Color(course.fogColor || 0xb3cce0);
  const fogDensity = course.fogDensity || 0.00030;

  const tableclothMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFogColor: { value: fogColor },
      uFogDensity: { value: fogDensity },
      uSunColor: { value: new THREE.Color(0xfff5e4) },
      uShadowColor: { value: new THREE.Color(0xc5d6e8) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vUv = uv;
        vec3 p = position;
        // Subtle rolling orographic cloud heave animated smoothly on GPU
        float wave = sin(p.x * 0.025 + uTime * 0.35 + uv.y * 4.0) * 2.8;
        p.y += wave;
        p.z -= cos(p.x * 0.018 - uTime * 0.28) * 1.6 * uv.y;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uSunColor;
      uniform vec3 uShadowColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.05 + vec2(17.1, 31.4);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        // Cloud billows flow smoothly from plateau (+Z) over lip down the sheer cliff face (-Y)
        vec2 flowUv = vec2(vWorldPos.x * 0.014, vUv.y * 3.8 - uTime * 0.16);
        float n1 = fbm(flowUv);
        float n2 = fbm(flowUv * 2.1 + vec2(uTime * 0.06, -uTime * 0.12));
        float cloudDensity = smoothstep(0.28, 0.78, n1 * 0.68 + n2 * 0.32);

        // Soft feathered horizontal & vertical margins so ZERO hard quad edges ever show!
        float edgeX = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
        float edgeTop = smoothstep(0.0, 0.16, vUv.y);
        // Dissolve gracefully into thin golden-hour wisps at the lower cascade apron (y ~ 355m)
        float dissolveBottom = 1.0 - smoothstep(0.62, 1.0, vUv.y + (n2 - 0.5) * 0.22);

        float alpha = cloudDensity * edgeX * edgeTop * dissolveBottom * 0.76;
        if (alpha < 0.015) discard;

        // Warm sunlit cloud tops blending to cool Atlantic sky-lit undersides
        float lightMix = clamp(0.45 + (1.0 - vUv.y) * 0.42 + (n1 - 0.5) * 0.35, 0.0, 1.0);
        vec3 col = mix(uShadowColor, uSunColor, lightMix);

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const tableclothMesh = new THREE.Mesh(tableclothGeo, tableclothMat);
  tableclothMesh.frustumCulled = false;
  worldGroup.add(tableclothMesh);
  if (Array.isArray(wb.volumetricMaterials)) {
    wb.volumetricMaterials.push(tableclothMat);
  }

  // 2. 135 Billowing Volumetric "Tablecloth" Rim Puffs & High Apostles Ridge Mist (1 draw call!)
  const puffs = [];
  for (let i = 0; i < 135; i++) {
    let x;
    let y;
    let z;
    let size;
    let alpha;

    if (i < 75) {
      // Main Tablecloth billowing over left Table Mountain rim (x = -460..-32, y = 365..432)
      const side = i < 56 ? -1 : 1;
      x = side < 0
        ? -34 - hash2(i, 11.3) * 420
        : 34 + hash2(i, 11.3) * 145;
      const lipT = hash2(i, 17.7); // 0 = plateau top, 1 = cascading down front cliff lip
      z = THREE.MathUtils.lerp(90, -48, lipT);
      y = lipT < 0.55
        ? PLATEAU_TOP_Y + 4 + hash2(i, 23.1) * 18
        : THREE.MathUtils.lerp(PLATEAU_TOP_Y + 12, 358, (lipT - 0.55) / 0.45) + (hash2(i, 23.1) - 0.5) * 14;
      size = 68 + hash2(i, 29.7) * 95;
      alpha = 0.24 + hash2(i, 31.9) * 0.22;
    } else {
      // Wispy sunlit Atlantic orographic cloud plumes hugging the high Twelve Apostles summit crest (x < -155)
      z = -180 - hash2(i, 41.3) * 1180;
      const escX = _getEscarpmentX(z);
      x = escX - 35 - hash2(i, 43.7) * 260;
      const zFrac = clamp(-z / 1400, 0, 1);
      y = 372 - zFrac * 68 + (hash2(i, 47.1) - 0.5) * 32;
      size = 95 + hash2(i, 53.3) * 115;
      alpha = 0.18 + hash2(i, 59.9) * 0.16;
    }

    const sunlit = hash2(i, 67.3) > 0.35;
    puffs.push({
      x,
      y,
      z,
      size,
      alpha,
      phase: hash2(i, 71.1) * Math.PI * 2,
      driftX: 10 + hash2(i, 73.7) * 12,
      driftY: 6 + hash2(i, 79.3) * 6,
      speed: 0.18 + hash2(i, 83.1) * 0.16,
      r: sunlit ? 1.0 : 0.90,
      g: sunlit ? 0.98 : 0.94,
      b: sunlit ? 0.95 : 0.98,
    });
  }

  if (typeof wb._addVolumetricPoints === 'function') {
    wb._addVolumetricPoints(puffs, mistTex, course, 320);
  }
}

// ============================================================================
// HERO LANDMARK #3: Twelve Apostles Buttresses + Lion's Head & Signal Hill
// ============================================================================

/**
 * Sculpted flat-capped, vertically fluted Table Mountain quartzitic sandstone buttress geometry.
 * Guaranteed 100% outward-facing normals!
 */
function _createApostleButtressGeometry() {
  const radialSegs = 22;
  const heightSegs = 18;
  const geo = new THREE.CylinderGeometry(0.84, 1.18, 1.0, radialSegs, heightSegs, false);
  geo.translate(0, 0.5, 0);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);

    if (r > 0.001) {
      // Bold vertical sandstone buttress ribs (classic Twelve Apostles organ-pipe fluting!)
      const ribs = 1.0 + 0.16 * Math.sin(ang * 5.0 + 0.4) + 0.10 * Math.cos(ang * 9.0 - 0.8);
      // Horizontal sedimentary quartzitic rock ledges
      const strata = 1.0 + Math.sin(y * Math.PI * 10.0) * 0.052;
      // Flared coastal talus apron at base, razor-sharp flat eroded mesa-like top cap!
      const baseFlare = y < 0.25 ? 1.0 + Math.pow((0.25 - y) / 0.25, 1.45) * 0.46 : 1.0;
      const crownStep = y > 0.92 ? 1.0 - ((y - 0.92) / 0.08) * 0.14 : 1.0;
      const organic = 1.0 + fbm2D(Math.cos(ang) * 2.1 + 1.3, y * 4.0 + Math.sin(ang) * 2.1, 3) * 0.14;

      const mult = Math.max(0.45, ribs * strata * baseFlare * crownStep * organic);
      x *= mult;
      z *= mult;
    } else if (y > 0.95) {
      // Keep summit cap recognizably flat-topped like Table Mountain & the Twelve Apostles!
      y = 1.006;
    }

    pos.setXYZ(i, x, y, z);
    uv.setXY(i, (ang / (Math.PI * 2) + 0.5) * 3.0, y * 2.5);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * 8 Dramatic Sculpted Twelve Apostles Sandstone Buttresses (1 InstancedMesh draw call!)
 * + registers exact bounds into archBounds for seamless proximity integration.
 */
function _buildTwelveApostlesButtresses(wb, course, worldGroup, archBounds) {
  const buttressMat = _createCapeRockBiomeMaterial(wb, course, {
    includeBeach: false,
    cacheKey: 'cape_apostles_instanced_v1',
  });
  const buttressGeo = _createApostleButtressGeometry();

  const inst = new THREE.InstancedMesh(buttressGeo, buttressMat, APOSTLE_SPECS.length);
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const palette = [0xf5f0e6, 0xede6da, 0xf8f3eb, 0xe8dfd2];

  for (let i = 0; i < APOSTLE_SPECS.length; i++) {
    const b = APOSTLE_SPECS[i];
    const h = b.topY - (b.baseY - 14);
    dummy.position.set(b.x, b.baseY - 14, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.set(b.rx, h, b.rz);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    tint.setHex(palette[i % palette.length]);
    inst.setColorAt(i, tint);

    if (Array.isArray(archBounds)) {
      archBounds.push({
        type: 'apostle_buttress',
        label: b.name,
        x: b.x,
        z: b.z,
        halfW: b.rx,
        halfD: b.rz,
        baseY: b.baseY,
        topY: b.topY,
      });
    }
  }

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  worldGroup.add(inst);
}

// ============================================================================
// HERO LANDMARK #4: South Atlantic Ocean + Surf Foam + Fynbos + Palms + Villas
// ============================================================================

/**
 * Expansive Shimmering Fresnel South Atlantic Ocean with multi-octave domain-warped non-periodic
 * FBM wind chop, smooth distance-damped normals (silky deep Atlantic sapphire #0e3456 with soft
 * golden sun-glint sheen — ZERO periodic sin() moiré striping!), and organic irregular breaking
 * white surf foam hugging ONLY the connected Camps Bay & Cape Peninsula coastline curve!
 * 1 draw call, GPU-animated via wb.volumetricMaterials!
 */
function _buildSouthAtlanticOcean(wb, course, worldGroup) {
  const oceanGeo = new THREE.PlaneGeometry(8600, 8600, 1, 1);
  oceanGeo.rotateX(-Math.PI / 2);

  const sunDir = course.sunPos.clone().normalize();
  const fogColor = new THREE.Color(course.fogColor || 0xb3cce0);
  const fogDensity = course.fogDensity || 0.00030;

  const oceanMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(0xffebd0) },
      uDeepColor: { value: new THREE.Color(0x0e3456) },
      uMidColor: { value: new THREE.Color(0x134a70) },
      uShallowColor: { value: new THREE.Color(0x217a8c) },
      uSkyHorizon: { value: new THREE.Color(0x98bad6) },
      uFogColor: { value: fogColor },
      uFogDensity: { value: fogDensity },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uMidColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyHorizon;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      const mat2 ROT2 = mat2(0.80, -0.60, 0.60, 0.80);

      // Non-trigonometric hash (zero sine moire or precision striping across large world coords)
      float hash21(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm3(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = ROT2 * p * 2.04 + vec2(13.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      // Multi-octave domain-warped non-periodic FBM Atlantic swell & wind chop (strictly band-limited by distance!)
      float oceanWaveFbm(vec2 p, float t, float midWeight, float fineWeight) {
        vec2 q = vec2(
          vnoise(p * 0.0058 + vec2(t * 0.042, -t * 0.030)),
          vnoise(p * 0.0058 + vec2(-t * 0.036 + 5.2, t * 0.038 + 1.3))
        );
        vec2 wp = p + (q - 0.5) * 44.0;

        // Broad Benguela Atlantic swell (~145m wavelength)
        float h = (vnoise(wp * 0.0068 + vec2(-t * 0.13, t * 0.08)) - 0.5) * 1.0;

        // Crossed secondary ocean swell (~64m), rotated to eliminate any grid orientation
        vec2 p2 = ROT2 * wp;
        h += (vnoise(p2 * 0.0155 + vec2(t * 0.19, -t * 0.14)) - 0.5) * 0.56 * (0.20 + 0.80 * midWeight);

        // Mid-scale wind chop (~28m), smoothly damped out with distance
        if (midWeight > 0.002) {
          vec2 p3 = ROT2 * p2;
          h += (vnoise(p3 * 0.035 + vec2(-t * 0.31, t * 0.24)) - 0.5) * 0.30 * midWeight;
        }

        // Fine near-field wind ripples (~13m & ~6.5m), strictly near camera -> ZERO distant aliasing!
        if (fineWeight > 0.002) {
          vec2 p4 = ROT2 * (ROT2 * p2);
          h += (vnoise(p4 * 0.076 + vec2(t * 0.48, t * 0.34)) - 0.5) * 0.15 * fineWeight;
          vec2 p5 = ROT2 * p4;
          h += (vnoise(p5 * 0.15 + vec2(-t * 0.62, t * 0.50)) - 0.5) * 0.07 * fineWeight * fineWeight;
        }
        return h;
      }

      // Exact mirror of _getShorelineX(z): connected Camps Bay coves + Cape Peninsula headland coastline
      float capeShorelineX(float z) {
        float southCove = exp(-pow((z + 1560.0) / 230.0, 2.0)) * 28.0;
        float north = smoothstep(-220.0, 120.0, z) * 32.0;
        float gentle = sin(z * 0.0042 + 0.5) * 14.0 + sin(z * 0.0115 - 0.8) * 6.0;

        float d = -z;
        float headEnv = smoothstep(520.0, 740.0, d) * (1.0 - smoothstep(1180.0, 1430.0, d));
        float lionProm = exp(-pow((d - 845.0) / 215.0, 2.0)) * 345.0;
        float signalProm = exp(-pow((d - 1135.0) / 245.0, 2.0)) * 365.0;
        float rockyCoves = (sin(d * 0.019 + 1.2) * 18.0 + cos(d * 0.037 - 0.4) * 9.0) * headEnv;
        float bulge = max(lionProm, signalProm) * 0.86 + min(lionProm, signalProm) * 0.24 + rockyCoves;

        return 126.0 + southCove + north + gentle + bulge;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float t = uTime;
        vec3 toCam = cameraPosition - vWorldPos;
        float camDist = length(toCam);
        vec3 V = toCam / max(camDist, 1e-4);

        // Smooth distance-damped normal attenuation (equivalent to smoothstep(2200.0, 120.0, camDist)):
        // crisp organic wind chop up close, silky deep Atlantic sapphire #0e3456 in the distance!
        float normalFade = 1.0 - smoothstep(120.0, 2200.0, camDist);
        float midWeight = 1.0 - smoothstep(160.0, 1650.0, camDist);
        float fineWeight = 1.0 - smoothstep(90.0, 760.0, camDist);

        float eps = mix(6.5, 1.3, normalFade);
        float hC = oceanWaveFbm(p, t, midWeight, fineWeight);
        float hX = oceanWaveFbm(p + vec2(eps, 0.0), t, midWeight, fineWeight);
        float hZ = oceanWaveFbm(p + vec2(0.0, eps), t, midWeight, fineWeight);

        float farSwell = 0.28 * (1.0 - smoothstep(1400.0, 3800.0, camDist));
        float slopeGain = 6.2 * normalFade + farSwell;
        float nx = ((hC - hX) / eps) * slopeGain;
        float nz = ((hC - hZ) / eps) * slopeGain;
        vec3 N = normalize(vec3(nx, 1.0, nz));

        // Exact perpendicular Euclidean distance outside the connected Cape Peninsula & Camps Bay coastline
        float shoreX = capeShorelineX(p.y);
        float shoreXNext = capeShorelineX(p.y - 8.0);
        float dShoreDz = (shoreX - shoreXNext) / 8.0;
        float dCoastPerp = (p.x - shoreX) / sqrt(1.0 + dShoreDz * dShoreDz);
        float dSouthCove = -1738.0 - p.y;
        float coastDist = (dCoastPerp > 0.0 && dSouthCove > 0.0)
          ? length(vec2(dCoastPerp, dSouthCove))
          : max(dCoastPerp, dSouthCove);
        float shoreProx = max(0.0, coastDist);

        // Rich Deep South Atlantic Sapphire (#0e3456) -> Coastal Cobalt -> Translucent Camps Bay Shallows
        float shallowMask = 1.0 - smoothstep(0.0, 130.0, shoreProx);
        float midMask = 1.0 - smoothstep(65.0, 520.0, shoreProx);
        vec3 waterBase = mix(uDeepColor, uMidColor, midMask * 0.68);
        waterBase = mix(waterBase, uShallowColor, shallowMask * 0.72);

        // Subtle organic swell trough/crest luminance variation (zero periodic stripes!)
        waterBase += vec3(0.012, 0.032, 0.048) * (hC + 0.5) * (0.25 + 0.75 * normalFade);

        // Balanced Schlick Fresnel: keeps deep sapphire #0e3456 rich while giving soft golden grazing horizon sheen
        float cosTheta = max(dot(N, V), 0.0);
        float fresnel = 0.03 + 0.66 * pow(1.0 - cosTheta, 4.5);
        float sunReflAlign = pow(max(dot(reflect(-V, N), uSunDir), 0.0), 4.5);
        vec3 reflCol = mix(uSkyHorizon, uSunColor * 0.96, sunReflAlign * 0.58);
        vec3 col = mix(waterBase, reflCol, clamp(fresnel, 0.0, 0.84));

        // Distance-softened Golden-Hour South Atlantic Sun-Glint Sheen (silky far glint, crisp near chop sparkle)
        vec3 H = normalize(uSunDir + V);
        float ndh = max(dot(N, H), 0.0);
        float specTight = pow(ndh, mix(36.0, 175.0, normalFade)) * mix(0.24, 1.35, normalFade);
        float specSheen = pow(ndh, 14.0) * 0.22;
        col += uSunColor * (specTight + specSheen);

        // Organic Irregular Breaking White Surf Foam hugging ONLY the connected Camps Bay & Cape coastline curve!
        float surfZone = 1.0 - smoothstep(0.0, 62.0, shoreProx);
        if (surfZone > 0.005) {
          float warpBig = fbm3(p * 0.015 + vec2(-t * 0.06, t * 0.035));
          float warpMid = fbm3(p * 0.046 + vec2(t * 0.09, -t * 0.07));
          float foamLace = fbm3(p * 0.125 + vec2(-t * 0.14, t * 0.11));

          // Non-periodic FBM-warped shoreline distance breaks surf into realistic curved bay arcs & patches
          float warpedDist = shoreProx + (warpBig - 0.5) * 26.0 + (warpMid - 0.5) * 9.5;

          // 1. Irregular shore-hugging swash foam along the golden sand & rocky headland edge
          float swashEdge = 1.0 - smoothstep(0.0, 8.5 + warpMid * 7.5, shoreProx);
          float swashFoam = swashEdge * smoothstep(0.22, 0.70, foamLace + swashEdge * 0.45);

          // 2. Discontinuous curling Atlantic breaker lines with feathery trailing seafoam wake
          float rollPhase = fract(warpedDist * 0.030 - t * 0.16);
          float breakerCrest = smoothstep(0.74, 0.88, rollPhase) * (1.0 - smoothstep(0.88, 0.99, rollPhase));
          float breakerWake = smoothstep(0.36, 0.78, rollPhase) * (1.0 - smoothstep(0.78, 0.95, rollPhase)) * 0.44;
          float patchBreak = smoothstep(0.28, 0.70, warpBig * 0.65 + warpMid * 0.35);
          float outerFoam = (breakerCrest + breakerWake * foamLace) * patchBreak * surfZone * smoothstep(2.0, 12.0, shoreProx);

          float foamFade = 1.0 - smoothstep(950.0, 2600.0, camDist);
          float foamAmt = clamp((swashFoam * 0.88 + outerFoam * 0.76) * (0.45 + 0.55 * foamFade), 0.0, 0.90);
          vec3 foamCol = mix(vec3(0.86, 0.93, 0.97), vec3(0.99, 0.97, 0.92), 0.56);
          col = mix(col, foamCol, foamAmt);
        }

        // Exact FogExp2 atmospheric blending into the golden-hour South Atlantic skybox horizon
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(850, SEA_LEVEL, -1100);
  worldGroup.add(oceanMesh);

  if (Array.isArray(wb.volumetricMaterials)) {
    wb.volumetricMaterials.push(oceanMat);
  }
}

/**
 * Instanced Cape Fynbos olive-green mountain shrubs blanketing the coastal foothills,
 * Twelve Apostles talus aprons, Table Mountain plateau edges, Kloof Nek saddle,
 * Lion's Head lower flanks, and Signal Hill whaleback ridge (1 draw call!).
 */
function _buildCapeFynbos(worldGroup) {
  // Organic multi-tuft windswept fynbos bush geometry (guaranteed outward-facing normals!)
  const tufts = [];
  const offsets = [
    [0, 0.75, 0, 1.35, 0.82, 1.35],
    [0.72, 0.58, 0.42, 0.98, 0.68, 0.95],
    [-0.68, 0.55, 0.35, 0.92, 0.65, 1.02],
    [0.12, 0.52, -0.70, 0.96, 0.64, 0.90],
  ];
  for (const [ox, oy, oz, sx, sy, sz] of offsets) {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    g.scale(sx, sy, sz);
    g.translate(ox, oy, oz);
    tufts.push(g);
  }
  const fynbosGeo = _mergeBufferGeometries(tufts);
  const fynbosMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
  });

  const maxCount = 580;
  const inst = new THREE.InstancedMesh(fynbosGeo, fynbosMat, maxCount);
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const fynbosPalette = [0x4c5d36, 0x5d6b44, 0x3e4f2e, 0x6c754d, 0x52613b, 0x726f48];
  const padX = _tableMountainCenterX(-1680);

  let placed = 0;
  for (let i = 0; i < 1050 && placed < maxCount; i++) {
    let x;
    let z;
    let y;

    if (i < 120) {
      // Table Mountain plateau rim shrubs (strictly clear of launch deck & cableway station!)
      x = -340 + hash2(i, 3.1) * 445;
      z = -4 + hash2(i, 7.3) * 165;
      if (Math.abs(x) < 16 && z < 24) continue;
      if (Math.hypot(x - CABLEWAY_STATION_BOUND.x, z - CABLEWAY_STATION_BOUND.z) < 22) continue;
      y = _sampleCapeMassifY(x, z);
      if (y < PLATEAU_TOP_Y - 6) continue;
    } else if (i < 700) {
      // Coastal foothills & Twelve Apostles talus slopes
      z = -75 - hash2(i, 13.7) * 1580;
      const baseShoreX = _getBaseCoastX(z);
      const escX = _getEscarpmentX(z);
      x = escX + 18 + hash2(i, 19.1) * Math.max(20, baseShoreX - 24 - (escX + 18));
      // Keep Camps Bay Bullseye pad & beach swimming zone clear
      if (Math.hypot(x - padX, z + 1680) < 56) continue;
      y = _sampleCapeMassifY(x, z);
      if (y < SEA_LEVEL + 4.5 || y > 165) continue;
      // Skip sheer vertical cliff patches
      const slope = Math.abs(_sampleCapeMassifY(x + 4, z) - y);
      if (slope > 3.6) continue;
    } else {
      // Connected Kloof Nek saddle, Lion's Head sweeping fynbos apron & Signal Hill whaleback ridge
      z = -620 - hash2(i, 31.7) * 740;
      const shoreX = _getShorelineX(z);
      x = 128 + hash2(i, 29.3) * Math.max(30, shoreX - 150);
      y = _sampleCapeMassifY(x, z);
      if (y < SEA_LEVEL + 10 || y > 162) continue;
      const slopeX = Math.abs(_sampleCapeMassifY(x + 4, z) - y);
      const slopeZ = Math.abs(_sampleCapeMassifY(x, z + 4) - y);
      if (Math.max(slopeX, slopeZ) > 3.8) continue;
    }

    const s = 1.65 + hash2(i, 37.9) * 2.55;
    dummy.position.set(x, y - 0.35, z);
    dummy.rotation.set(0, hash2(i, 41.3) * Math.PI * 2, 0);
    dummy.scale.set(s * (0.85 + hash2(i, 43.1) * 0.45), s * 0.72, s * (0.85 + hash2(i, 47.7) * 0.45));
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);

    col.setHex(fynbosPalette[placed % fynbosPalette.length]);
    inst.setColorAt(placed, col);
    placed++;
  }

  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  worldGroup.add(inst);
}

/**
 * Iconic Camps Bay & Clifton Beachfront Palm Tree Clusters (2 InstancedMesh draw calls: trunks + lush frond crowns!)
 */
function _buildCampsBayPalms(worldGroup) {
  // Gently curved coastal palm trunk
  const trunkSegs = 6;
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.46, 13.5, 7, trunkSegs);
  trunkGeo.translate(0, 6.75, 0);
  const tPos = trunkGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const ty = tPos.getY(i);
    const bend = Math.pow(ty / 13.5, 1.7) * 1.45;
    tPos.setX(i, tPos.getX(i) + bend);
  }
  trunkGeo.computeVertexNormals();

  // Lush 8-frond arched palm crown merged into 1 geometry
  const frondGeos = [];
  for (let f = 0; f < 8; f++) {
    const ang = (f / 8) * Math.PI * 2 + (f % 2) * 0.16;
    const pitch = f % 2 === 0 ? 0.38 : 0.62;
    const frond = new THREE.ConeGeometry(1.15, 5.4, 4, 2);
    frond.scale(1.0, 1.0, 0.22);
    frond.translate(0, 2.5, 0);
    // Arch frond gracefully outward
    const fp = frond.attributes.position;
    for (let k = 0; k < fp.count; k++) {
      const fy = fp.getY(k);
      fp.setZ(k, fp.getZ(k) - Math.pow(fy / 5.2, 2.0) * 1.45);
    }
    frond.rotateX(Math.PI * 0.5 - pitch);
    frond.rotateY(ang);
    frond.translate(1.45, 13.3, 0);
    frond.computeVertexNormals();
    frondGeos.push(frond);
  }
  const crownGeo = _mergeBufferGeometries(frondGeos);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7a654f, roughness: 0.92 });
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e35,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  const maxPalms = 82;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, maxPalms);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, maxPalms);
  trunkInst.castShadow = true;
  crownInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palmColors = [0x3d7236, 0x4b7f3d, 0x32622e, 0x528543];
  const padX = _tableMountainCenterX(-1680);

  let placed = 0;
  for (let i = 0; i < 140 && placed < maxPalms; i++) {
    // Cluster palms along BOTH sandy coves: northern Bakoven/Clifton cove (-230..-560) & Camps Bay landing beach (-1355..-1715)!
    const isNorthCove = i < 46;
    const z = isNorthCove
      ? -230 - (i / 46) * 330 + (hash2(i, 51.7) - 0.5) * 14
      : -1355 - ((i - 46) / 94) * 360 + (hash2(i, 51.7) - 0.5) * 16;
    const shoreX = _getShorelineX(z);
    // 18m..50m inland from the surf edge along the golden sand cove
    const x = shoreX - 18 - hash2(i, 53.3) * 32;
    if (Math.hypot(x - padX, z + 1680) < 52) continue;

    const y = _sampleCapeMassifY(x, z);
    if (y < SEA_LEVEL + 0.5 || y > SEA_LEVEL + 13) continue;

    const s = 0.78 + hash2(i, 59.1) * 0.46;
    dummy.position.set(x, y - 0.3, z);
    dummy.rotation.set(0, hash2(i, 61.7) * Math.PI * 2, (hash2(i, 63.3) - 0.5) * 0.08);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(placed, dummy.matrix);
    crownInst.setMatrixAt(placed, dummy.matrix);

    col.setHex(palmColors[placed % palmColors.length]);
    crownInst.setColorAt(placed, col);
    placed++;
  }

  trunkInst.count = placed;
  crownInst.count = placed;
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  worldGroup.add(trunkInst, crownInst);
}

/**
 * Crisp Sunlit White Cape Town, Clifton & Camps Bay Hillside Villas (2 InstancedMesh draw calls:
 * sunlit modernist white stucco bodies + dark charcoal architectural roofs/panoramic ocean glass!).
 */
function _buildCampsBayVillas(worldGroup) {
  // Tiered modernist Cape Town luxury villa (deep foundation plinth prevents any slope floating!)
  const bodyParts = [];
  const baseBlock = new THREE.BoxGeometry(14.5, 9.5, 11.5);
  baseBlock.translate(0, 1.2, 0);
  bodyParts.push(baseBlock);
  const upperWing = new THREE.BoxGeometry(10.5, 4.4, 8.8);
  upperWing.translate(-1.2, 7.6, -0.4);
  bodyParts.push(upperWing);
  const villaBodyGeo = _mergeBufferGeometries(bodyParts);

  // Dark slate roof overhangs + ocean-facing panoramic glass strip
  const roofParts = [];
  const lowerRoof = new THREE.BoxGeometry(15.6, 0.75, 12.6);
  lowerRoof.translate(0, 6.1, 0);
  roofParts.push(lowerRoof);
  const upperRoof = new THREE.BoxGeometry(11.6, 0.7, 9.8);
  upperRoof.translate(-1.2, 10.0, -0.4);
  roofParts.push(upperRoof);
  const oceanWindow = new THREE.BoxGeometry(0.6, 2.8, 9.2);
  oceanWindow.translate(7.15, 4.1, 0);
  roofParts.push(oceanWindow);
  const villaTrimGeo = _mergeBufferGeometries(roofParts);

  const whiteStuccoMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5ef,
    roughness: 0.68,
    metalness: 0.04,
  });
  const darkRoofGlassMat = new THREE.MeshStandardMaterial({
    color: 0x16243b,
    roughness: 0.28,
    metalness: 0.55,
  });

  const maxVillas = 96;
  const bodyInst = new THREE.InstancedMesh(villaBodyGeo, whiteStuccoMat, maxVillas);
  const trimInst = new THREE.InstancedMesh(villaTrimGeo, darkRoofGlassMat, maxVillas);
  bodyInst.castShadow = true;
  bodyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const villaShades = [0xffffff, 0xf8f4ec, 0xf2eee4, 0xfaf8f2];
  const padX = _tableMountainCenterX(-1680);

  let placed = 0;
  for (let i = 0; i < 210 && placed < maxVillas; i++) {
    let x;
    let z;
    let y;

    if (i < 110) {
      // Terraced Camps Bay & Bakoven hillside villas overlooking the Atlantic coves
      z = i < 40
        ? -260 - hash2(i, 71.3) * 380
        : -1240 - hash2(i, 71.3) * 440;
      const baseShoreX = _getBaseCoastX(z);
      const escX = _getEscarpmentX(z);
      const laneT = hash2(i, 73.9);
      x = THREE.MathUtils.lerp(escX + 46, baseShoreX - 44, laneT);
      if (Math.hypot(x - padX, z + 1680) < 68) continue;
      y = _sampleCapeMassifY(x, z);
      if (y < SEA_LEVEL + 3.2 || y > 72) continue;
    } else {
      // Iconic sunlit white Clifton & Camps Bay hillside enclave nestled across the Kloof Nek coastal saddle
      // & sweeping lower skirts of Lion's Head and Signal Hill (matching real Cape Peninsula aerials!)
      z = -620 - hash2(i, 83.7) * 660;
      x = 112 + hash2(i, 79.1) * 180;
      y = _sampleCapeMassifY(x, z);
      if (y < SEA_LEVEL + 7 || y > 68) continue;
    }

    const slopeX = Math.abs(_sampleCapeMassifY(x + 4, z) - y);
    const slopeZ = Math.abs(_sampleCapeMassifY(x, z + 4) - y);
    if (Math.max(slopeX, slopeZ) > 3.2) continue;

    const s = 0.70 + hash2(i, 89.3) * 0.48;
    dummy.position.set(x, y - 0.9, z);
    dummy.rotation.set(0, (hash2(i, 97.1) - 0.5) * 0.42, 0);
    dummy.scale.set(s, s * (0.85 + hash2(i, 101.3) * 0.35), s);
    dummy.updateMatrix();
    bodyInst.setMatrixAt(placed, dummy.matrix);
    trimInst.setMatrixAt(placed, dummy.matrix);

    col.setHex(villaShades[placed % villaShades.length]);
    bodyInst.setColorAt(placed, col);
    placed++;
  }

  bodyInst.count = placed;
  trimInst.count = placed;
  bodyInst.instanceMatrix.needsUpdate = true;
  trimInst.instanceMatrix.needsUpdate = true;
  if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
  worldGroup.add(bodyInst, trimInst);
}

/**
 * Curved Camps Bay Beachfront Promenade Seawall & Subtle Official IMPOSSIBLE® Coastal Trim (1 draw call).
 */
function _buildCampsBayPromenade(worldGroup) {
  const segs = 32;
  const z0 = -1360;
  const z1 = -1705;
  const pos = [];
  const idx = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = z0 + (z1 - z0) * t;
    const promX = _getBaseCoastX(z) - 40;
    const y = Math.max(SEA_LEVEL + 0.9, _sampleCapeMassifY(promX, z) + 0.35);
    // Raised crisp beachfront walkway ribbon (6m wide)
    pos.push(promX - 3.0, y, z, promX + 3.0, y, z);
  }

  // Since x increases across pair (+X) and z decreases with i (-Z): (a, b, c) -> +Y upward normal!
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idx.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const promMat = new THREE.MeshStandardMaterial({
    color: 0xcfc4b0,
    roughness: 0.84,
    metalness: 0.04,
  });
  const promMesh = new THREE.Mesh(geo, promMat);
  promMesh.receiveShadow = true;
  worldGroup.add(promMesh);
}

// ============================================================================
// Main Landmark Builder Entry Point
// ============================================================================

/**
 * Build all bespoke Drop Zone 11 (Table Mountain · Twelve Apostles & Camps Bay) landmarks,
 * materials, volumetric Tablecloth clouds, South Atlantic Ocean, coastal flora/villas,
 * and exact proximity bounds.
 */
export function buildTableMountainLandmarks(wb, course, archBounds = []) {
  if (!wb || !course || course.id !== 'tablemountain') return;
  const worldGroup = wb.worldGroup || wb;

  // Align skybox so the golden-hour Atlantic horizon sun glow matches sunPos (620, 290, -1180)
  if (wb.skyDome) {
    wb.skyDome.rotation.y = -1.70;
    if ('skyOffsetY' in wb) wb.skyOffsetY = -55;
  }

  // Hide the flat base aBiome placeholder plane -> ZERO South Atlantic Ocean Z-fighting & saves 67k tris/frame!
  if (Array.isArray(worldGroup.children)) {
    for (let i = worldGroup.children.length - 1; i >= 0; i--) {
      const obj = worldGroup.children[i];
      if (obj && obj.isMesh && obj.geometry?.attributes?.aBiome) {
        obj.visible = false;
      }
    }
  }

  // Shared photoreal world-space Tri-Planar Cape Quartzitic Sandstone + Fynbos + Golden Beach material
  const capeMassifMat = _createCapeRockBiomeMaterial(wb, course, {
    includeBeach: true,
    cacheKey: 'cape_massif_triplanar_v2',
  });

  // 1. Unified Table Mountain Massif + Twelve Apostles Escarpment + Golden Camps Bay Coves +
  //    Connected Cape Peninsula Headland (Kloof Nek Saddle + Lion's Head + Signal Hill) (1 draw call)
  _buildCapeMassifMesh(course, capeMassifMat, worldGroup);

  // 2. Modern Glass-and-Sandstone Upper Aerial Cableway Station + Twin Haul Cables & Cablecar (3 draw calls)
  _buildUpperCablewayStation(wb, worldGroup);

  // 3. Iconic "Tablecloth" Orographic Cloud Cascade + Rim Volumetric Plumes (2 draw calls)
  _buildTableclothCloudCascade(wb, course, worldGroup);

  // 4. Twelve Apostles — 8 Sculpted Quartzitic Sandstone Buttresses (1 InstancedMesh draw call)
  _buildTwelveApostlesButtresses(wb, course, worldGroup, archBounds);

  // 5. Expansive Non-Periodic FBM South Atlantic Ocean + Organic Coastline Surf Foam (1 draw call)
  _buildSouthAtlanticOcean(wb, course, worldGroup);

  // 6. Instanced Cape Fynbos Olive-Green Mountain Shrubs (1 draw call)
  _buildCapeFynbos(worldGroup);

  // 7. Instanced Camps Bay & Clifton Beachfront Palm Clusters (2 draw calls)
  _buildCampsBayPalms(worldGroup);

  // 8. Instanced Sunlit White Cape Town / Clifton / Camps Bay Hillside Villas (2 draw calls)
  _buildCampsBayVillas(worldGroup);

  // 9. Curved Camps Bay Beachfront Promenade (1 draw call)
  _buildCampsBayPromenade(worldGroup);
}
