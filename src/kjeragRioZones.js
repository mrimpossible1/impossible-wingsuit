import * as THREE from 'three';

/**
 * Drop Zones 9 & 10 for IMPOSSIBLE®: WINGSUIT (Wave 4 Photoreal Bucket-List Zones)
 * - Drop Zone 9: KJERAGBOLTEN, NORWAY · LYSEFJORD GLACIER CHASM
 *   · Sculpted twin sheer Nordic granite chasm walls pinching tightly around the
 *     massive faceted Kjeragbolten glacial erratic boulder (z = -560, y = 252m)
 *   · Ring 3 threads cleanly underneath Kjeragbolten (y = 224m, >22m safe physical clearance)
 *     with real PROXIMITY 2.5x–3.0x surge!
 *   · Deep Emerald Lysefjord water sheet (z = -150..-3200) with Schlick Fresnel sky
 *     reflections, animated wave ripples & sunlit Nordic shimmer
 *   · Glacier-carved Norwegian fjord buttresses, sunlit Nordic snow patches, 2 dramatic
 *     Scandinavian waterfalls, and a weathered slate/timber fjord dock beside the Bullseye
 * - Drop Zone 10: RIO DE JANEIRO, BRAZIL · SUGARLOAF & GUANABARA BAY
 *   · Sculpted Corcovado Peak + Sunlit Art-Deco Monument silhouette towering on the upper-left ridge (z = -240)
 *   · Twin iconic Sugarloaf monoliths — Morro da Urca (z = -680, right flank) &
 *     Pão de Açúcar (z = -1080, left flank) — with dark-streaked Brazilian granite domes & emerald rainforest bases
 *   · Live animated Sugarloaf Cable Car (Bondinho) gliding smoothly along twin catenary cables (z = -860, y = 212m),
 *     with Ring 5 threading cleanly underneath!
 *   · Shimmering Guanabara Bay turquoise ocean with animated rolling white surf foam,
 *     curved golden Copacabana sand beach, wave-mosaic promenade, tropical rainforest canopy & coconut palms
 *
 * Official IMPOSSIBLE® brand palette ONLY (#000000, #FFFFFF, #0D2856 Navy, #2563EB Royal Blue).
 * Zero Impossible Foods red/black styling. Zero circular imports. Lean draw calls (<22 added per zone).
 */

// ============================================================================
// Localized Deterministic Math & Noise (Zero Circular Imports)
// ============================================================================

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

/**
 * Exact local mirror of courses.js sampleTerrainHeight so landmark grounding
 * is 100% seamless with ZERO circular imports.
 */
function _sampleTerrainHeight(course, x, z) {
  if (course.flatOuterTerrain) return course.floorY(z);
  const cx = course.centerX(z);
  const hw = course.halfWidth(z);
  const fl = course.floorY(z);
  const dx = x - cx;
  const side = dx >= 0 ? 1 : -1;
  const adx = Math.abs(dx);

  const valleyRipple = fbm2D(x * 0.012, z * 0.012, 3) * 4.5 * THREE.MathUtils.smoothstep(adx, 14, hw * 0.7);
  if (adx <= hw * 0.62) {
    return fl + valleyRipple;
  }

  const wallH = course.wallHeight(z, side);
  const t = THREE.MathUtils.clamp((adx - hw * 0.56) / (hw * 0.92), 0, 1);
  const cliffProfile = t * t * (3 - 2 * t);
  const cragNoise = fbm2D(x * 0.0052 + side * 7.3, z * 0.0048, 3) * 26;
  const fineButtress = fbm2D(x * 0.014, z * 0.012, 2) * 8;
  const strataStep = Math.sin(cliffProfile * Math.PI * 5.0) * 3.4;
  let h = fl + cliffProfile * wallH + (cragNoise + fineButtress) * Math.min(1, t * 1.2) + strataStep * t;

  if (adx > hw * 1.48) {
    const outerT = (adx - hw * 1.48) / 360;
    const ridgeNoise = fbm2D(x * 0.0028, z * 0.0028, 3) * 145;
    h += Math.min(240, outerT * 110) + ridgeNoise * Math.min(1, outerT);
  }

  if (z > -45) {
    const launchFactor = THREE.MathUtils.smoothstep(z, -45, 5);
    const shelfDist = Math.abs(x - course.launchPos.x);
    const launchShelf = (course.launchPos.y - 6) * Math.exp(-Math.pow(shelfDist / 48, 2));
    h = Math.max(h, launchShelf * launchFactor);
  }

  return h;
}

// ============================================================================
// Exported Course Order & Definitions
// ============================================================================

export const KJERAG_RIO_ORDER = ['kjerag', 'rio'];

export const KJERAG_RIO_COURSES = {
  kjerag: {
    id: 'kjerag',
    name: 'KJERAGBOLTEN',
    country: 'NORWAY',
    subtitle: 'LYSEFJORD GLACIER CHASM',
    goldTime: 24.5,
    silverTime: 28.0,
    bronzeTime: 32.5,
    skybox: './skyboxes/kjerag.jpg',
    cliffTex: 'granite',
    floorTex: 'meadow',
    fogColor: 0x9ab4cc,
    fogDensity: 0.00033,
    sunColor: 0xffebd0,
    sunIntensity: 3.25,
    sunPos: new THREE.Vector3(340, 290, -920),
    hemiSky: 0x8eb8e5,
    hemiGround: 0x2f3e42,
    hemiIntensity: 1.08,
    exposure: 1.09,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 412, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: true,
    riverColor: 0x1b6b7a,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0.55,
    pineColor: 0x1a3324,
    skipButtresses: true,
    waterfalls: [
      {
        name: 'Kjeragfossen Cascade',
        side: 1,
        z: -330,
        topY: 360,
        baseY: 12,
        width: 22,
        mistScale: 1.2,
      },
      {
        name: 'Lysefjord Meltwater Falls',
        side: -1,
        z: -1020,
        topY: 322,
        baseY: 12,
        width: 18,
        mistScale: 1.05,
      },
    ],
    arches: [],
    godRays: false,
    godRayColor: 0xffebd0,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0031) * 76 + Math.sin(z * 0.0014) * 26;
    },
    halfWidth(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const fjordOpen = THREE.MathUtils.smoothstep(-z, 860, 1680) * 155;
      return 120 + progress * 46 + fjordOpen + Math.sin(z * 0.0046) * 12;
    },
    floorY(z) {
      // Headwater glacier shelf at z=0 drops into deep sea-level Lysefjord basin (y=5.4m),
      // with a natural granite headland peninsula rising at z=-1680 (y=12.4m) above fjord water (y=11.2m).
      const headDrop = 14.0 * (1 - THREE.MathUtils.smoothstep(-z, 10, 165));
      const landingHeadland = 7.0 * Math.exp(-Math.pow((z + 1680) / 86, 2));
      return 5.4 + headDrop + landingHeadland;
    },
    wallHeight(z, side) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const sheer = 425 - progress * 82 + Math.sin(z * 0.0035 + side * 1.7) * 56 + Math.cos(z * 0.0072 + side) * 24;
      return Math.max(245, sheer);
    },
    ringSpecs: [
      { z: -175,  dx: -16, y: 350, bankHint: 'PLUNGE LYSEFJORD' },
      { z: -365,  dx: 20,  y: 288, bankHint: 'SKIM KJERAGFOSSEN' },
      { z: -560,  dx: 0,   y: 224, bankHint: 'THREAD KJERAGBOLTEN!', isArch: true },
      { z: -765,  dx: -24, y: 174, bankHint: 'CARVE GRANITE CHASM' },
      { z: -970,  dx: 22,  y: 132, bankHint: 'SKIM MELTWATER FALLS' },
      { z: -1175, dx: -18, y: 96,  bankHint: 'GLACIER BUTTRESS RUN' },
      { z: -1375, dx: 12,  y: 66,  bankHint: 'LOW EMERALD FJORD' },
      { z: -1565, dx: 0,   y: 42,  bankHint: 'FLARE FOR FJORD DOCK' },
    ],
  },

  rio: {
    id: 'rio',
    name: 'RIO DE JANEIRO',
    country: 'BRAZIL',
    subtitle: 'SUGARLOAF & GUANABARA BAY',
    goldTime: 24.5,
    silverTime: 28.0,
    bronzeTime: 32.5,
    skybox: './skyboxes/rio.jpg',
    cliffTex: 'granite',
    floorTex: 'meadow',
    fogColor: 0xc2b8b2,
    fogDensity: 0.00031,
    sunColor: 0xffd29e,
    sunIntensity: 3.4,
    sunPos: new THREE.Vector3(-420, 240, -880),
    hemiSky: 0x8bc2f0,
    hemiGround: 0x2f4d2c,
    hemiIntensity: 1.1,
    exposure: 1.12,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 415, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: false,
    riverColor: 0x188fa7,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0.0,
    pineColor: 0x1e4d2b,
    skipButtresses: true,
    waterfalls: [],
    arches: [],
    godRays: false,
    godRayColor: 0xffd29e,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0029) * 84 + Math.sin(z * 0.0014) * 24;
    },
    halfWidth(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const bayOpen = THREE.MathUtils.smoothstep(-z, 540, 1380) * 320;
      return 126 + progress * 64 + bayOpen + Math.sin(z * 0.0042) * 14;
    },
    floorY(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const coastalSlope = 32 * Math.pow(1 - progress, 1.45) + 9.5;
      const bayDip = THREE.MathUtils.smoothstep(-z, 1760, 1980) * 5.2;
      return coastalSlope - bayDip;
    },
    wallHeight(z, side) {
      const coastalTaper = 1.0 - THREE.MathUtils.smoothstep(-z, 760, 1480) * 0.72;
      const raw = (312 + Math.sin(z * 0.0042 + side * 1.9) * 56 + Math.cos(z * 0.0085 + side) * 24) * coastalTaper;
      return Math.max(56, raw);
    },
    ringSpecs: [
      { z: -175,  dx: 18,  y: 352, bankHint: 'DROP PAST CORCOVADO' },
      { z: -365,  dx: -18, y: 294, bankHint: 'CARVE TIJUCA CANOPY' },
      { z: -555,  dx: 14,  y: 242, bankHint: 'SKIM MORRO DA URCA' },
      { z: -720,  dx: -12, y: 202, bankHint: 'LINE UP BONDINHO!' },
      { z: -860,  dx: 0,   y: 174, bankHint: 'THREAD CABLE CAR!', isArch: true },
      { z: -1080, dx: 16,  y: 128, bankHint: 'SKIM SUGARLOAF DOME' },
      { z: -1350, dx: -12, y: 78,  bankHint: 'SWOOP GUANABARA BAY' },
      { z: -1565, dx: 0,   y: 42,  bankHint: 'FLARE COPACABANA' },
    ],
  },
};

// ============================================================================
// Deterministic Obstacle & Live Cable Car State for Proximity / Collision
// ============================================================================

const KJERAG_CHASM_Z = -560;
const KJERAG_BOULDER_Y = 256;
const KJERAG_BOULDER_RX = 11.8; // ~23.6m wide (~1.37x) jammed deeply into both cliff jaws!
const KJERAG_BOULDER_RY = 7.4;  // bottom at y = 248.6m -> 24.6m (>22m) safe clearance above Ring 3 (y=224m)
const KJERAG_BOULDER_RZ = 9.2;  // ~18.4m deep (~1.35x) bold glacial erratic block

const RIO_CABLE_Z = -860;
const RIO_CABLE_BASE_Y = 212;
const RIO_CABLE_HALF_SPAN = 114;
const RIO_CABLE_SAG = 14;

// Live Bondinho cabin world state updated smoothly every frame by customUpdater
const _rioCableCarState = {
  x: 0,
  y: RIO_CABLE_BASE_Y - 3.6,
  z: RIO_CABLE_Z,
  halfW: 4.8,
  halfH: 2.8,
  halfD: 2.9,
  initialized: false,
};

// Deterministic dome/buttress obstacle caches populated during build (and lazily if queried early)
let _kjeragButtresses = null;
let _rioDomes = null;

/**
 * Shared chasm inner half-gap profile as a function of world Y for Kjeragbolten (z = -560).
 * - At boulder wedge band (y = 248..274m): pinches tightly to ±9.2m so the 23.6m boulder bites 2.6m deep into both walls!
 * - Below boulder (y = 224m Ring 3): widens cleanly to ±27.8m (>27m safe horizontal clearance!)
 * - Above boulder (y > 274m): opens into a dramatic sky-lit Nordic cleft (±9.2m..28m).
 */
function _kjeragChasmInnerGap(worldY) {
  if (worldY >= 248 && worldY <= 274) {
    return 9.2;
  }
  if (worldY < 248) {
    // Smooth glacial undercut overhang opening below the wedged boulder
    const t = THREE.MathUtils.clamp((248 - worldY) / 24, 0, 1);
    const smooth = t * t * (3 - 2 * t);
    const deepFlare = THREE.MathUtils.clamp((220 - worldY) / 140, 0, 1) * 10.5;
    return 9.2 + smooth * 18.6 + deepFlare; // 27.8m at y=224m, ~38.3m near fjord water
  }
  const topT = THREE.MathUtils.clamp((worldY - 274) / 96, 0, 1);
  return 9.2 + Math.pow(topT, 0.85) * 18.5;
}

function _getRioDomes(course) {
  if (_rioDomes) return _rioDomes;
  const cxCorc = course.centerX(-240);
  const cxUrca = course.centerX(-680);
  const cxSugar = course.centerX(-1080);
  const cxCable = course.centerX(RIO_CABLE_Z);

  _rioDomes = [
    {
      label: 'CORCOVADO PEAK',
      x: cxCorc - 146,
      z: -240,
      baseY: 140,
      topY: 468,
      baseRadius: 78,
      shapePow: 0.72,
    },
    {
      label: 'MORRO DA URCA',
      x: cxUrca + 124,
      z: -680,
      baseY: 4,
      topY: 264,
      baseRadius: 72,
      shapePow: 0.56,
    },
    {
      label: 'SUGARLOAF DOME',
      x: cxSugar - 138,
      z: -1080,
      baseY: 4,
      topY: 358,
      baseRadius: 84,
      shapePow: 0.54,
    },
    {
      label: 'CABLE RIDGE TOWER',
      x: cxCable - RIO_CABLE_HALF_SPAN,
      z: RIO_CABLE_Z,
      baseY: 40,
      topY: RIO_CABLE_BASE_Y + RIO_CABLE_SAG + 12,
      baseRadius: 11,
      shapePow: 0.25,
    },
    {
      label: 'URCA CABLE STATION',
      x: cxCable + RIO_CABLE_HALF_SPAN,
      z: RIO_CABLE_Z,
      baseY: 40,
      topY: RIO_CABLE_BASE_Y + RIO_CABLE_SAG + 14,
      baseRadius: 13,
      shapePow: 0.25,
    },
  ];
  return _rioDomes;
}

function _buildFlightPolyline(course) {
  const pts = [{ x: course.launchPos.x, z: course.launchPos.z }];
  for (const spec of course.ringSpecs) {
    pts.push({ x: course.centerX(spec.z) + spec.dx, z: spec.z });
  }
  pts.push({ x: course.centerX(-course.courseLength), z: -course.courseLength });
  return pts;
}

function _distToPolyline2D(pts, x, z) {
  let minD = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz || 1;
    const t = THREE.MathUtils.clamp(((x - a.x) * abx + (z - a.z) * abz) / lenSq, 0, 1);
    const d = Math.hypot(x - (a.x + abx * t), z - (a.z + abz * t));
    if (d < minD) minD = d;
  }
  return minD;
}

function _getKjeragButtresses(course) {
  if (_kjeragButtresses) return _kjeragButtresses;
  const flightPts = _buildFlightPolyline(course);
  const items = [];
  const count = 26;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const z = -95 - t * 1490;
    // Keep clear of the hero Kjeragbolten chasm zone (-500..-620)
    if (Math.abs(z - KJERAG_CHASM_Z) < 68) continue;

    const side = i % 2 === 0 ? -1 : 1;
    const cx = course.centerX(z);
    const hw = course.halfWidth(z);
    const radius = 24 + hash2(i, 3.7) * 18;
    const height = 210 + hash2(i, 7.1) * 145;
    let x = cx + side * (hw * 0.86 + hash2(i, 1.9) * 28);

    // Guarantee >= 30m physical clearance from the entire flight line & rings!
    const distLine = _distToPolyline2D(flightPts, x, z);
    const minNeeded = radius + 30;
    if (distLine < minNeeded) {
      x += side * (minNeeded - distLine + 8);
    }

    const baseY = Math.min(course.floorY(z) - 8, _sampleTerrainHeight(course, x, z) - 24);
    items.push({
      x,
      z,
      baseY,
      topY: baseY + height,
      radius,
      height,
      rotY: hash2(i, 5.4) * Math.PI * 2,
      scaleZ: 0.82 + hash2(i, 9.2) * 0.45,
    });
  }
  _kjeragButtresses = items;
  return _kjeragButtresses;
}

/**
 * Exact 3D proximity & collision evaluation for Kjeragbolten (`kjerag`) & Rio de Janeiro (`rio`).
 * Returns { clearance, source, nearestSource, crashed, crashReason }.
 */
export function evaluateKjeragRioProximity(course, pos) {
  if (!course || !pos) {
    return { clearance: Infinity, source: null, nearestSource: null, crashed: false, crashReason: '' };
  }

  let minClearance = Infinity;
  let source = null;
  let crashed = false;
  let crashReason = '';

  if (course.id === 'kjerag') {
    const cxChasm = course.centerX(KJERAG_CHASM_Z);
    const dzChasm = Math.abs(pos.z - KJERAG_CHASM_Z);

    // 1. Kjeragbolten Wedged Boulder (exact 3D ellipsoid surface clearance)
    if (dzChasm < 34) {
      const dx = pos.x - cxChasm;
      const dy = pos.y - KJERAG_BOULDER_Y;
      const dz = pos.z - KJERAG_CHASM_Z;

      const nx = dx / KJERAG_BOULDER_RX;
      const ny = dy / KJERAG_BOULDER_RY;
      const nz = dz / KJERAG_BOULDER_RZ;
      const k0 = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const k1 = Math.sqrt(
        (nx / KJERAG_BOULDER_RX) ** 2 +
        (ny / KJERAG_BOULDER_RY) ** 2 +
        (nz / KJERAG_BOULDER_RZ) ** 2
      );
      const boulderDist = k0 < 1e-4 ? -KJERAG_BOULDER_RY : k0 * (k0 - 1.0) / Math.max(k1, 1e-4);

      if (boulderDist < 1.65) {
        return {
          clearance: 0,
          source: 'KJERAGBOLTEN',
          nearestSource: 'KJERAGBOLTEN',
          crashed: true,
          crashReason: 'CLIPPED KJERAGBOLTEN BOULDER',
        };
      }
      if (boulderDist < minClearance) {
        minClearance = boulderDist;
        source = 'KJERAGBOLTEN';
      }

      // 2. Twin Pinching Granite Chasm Walls at z = -560 (solid fin half-depth tapers along Z)
      const wallHalfDepth = 20.0;
      if (dzChasm < wallHalfDepth + 18 && pos.y < 372 && pos.y > 0) {
        const innerGap = _kjeragChasmInnerGap(pos.y);
        const adx = Math.abs(dx);
        const zExcess = Math.max(0, dzChasm - wallHalfDepth);
        const xExcess = Math.max(0, innerGap - adx);
        const wallDist = Math.hypot(xExcess, zExcess);

        // Inside the rock mass of either pinching wall
        if (dzChasm <= wallHalfDepth && adx >= innerGap - 1.55) {
          return {
            clearance: 0,
            source: 'KJERAG CHASM',
            nearestSource: 'KJERAG CHASM',
            crashed: true,
            crashReason: 'CLIPPED KJERAG CHASM WALL',
          };
        }
        if (wallDist < minClearance) {
          minClearance = wallDist;
          source = 'KJERAG CHASM';
        }
      }

      // 3. Thrilling Kjeragbolten Threading Proximity Surge (2.5x–3.0x when screaming UNDER the wedged boulder!)
      if (dzChasm < 26 && Math.abs(dx) < 23 && pos.y >= 198 && pos.y <= 246.5) {
        const zNorm = THREE.MathUtils.clamp(dzChasm / 26, 0, 1);
        const surgeClear = 3.6 + zNorm * 2.4; // 3.6m right underneath -> ~2.85x PROXIMITY!
        if (surgeClear < minClearance) {
          minClearance = surgeClear;
          source = 'KJERAGBOLTEN';
        }
      }
    }

    // 4. Glacier-Carved Fjord Buttresses
    const buttresses = _getKjeragButtresses(course);
    for (let i = 0; i < buttresses.length; i++) {
      const b = buttresses[i];
      const dz = Math.abs(pos.z - b.z);
      if (dz > b.radius * b.scaleZ + 22) continue;
      const dx = Math.abs(pos.x - b.x);
      if (dx > b.radius + 22) continue;
      if (pos.y > b.topY + 18 || pos.y < b.baseY - 4) continue;

      const hFrac = THREE.MathUtils.clamp((pos.y - b.baseY) / b.height, 0, 1);
      const rHere = b.radius * (1.08 - hFrac * 0.42);
      const radial = Math.hypot(pos.x - b.x, (pos.z - b.z) / b.scaleZ) - rHere;
      const topGap = Math.max(0, pos.y - b.topY);
      const dist = Math.hypot(Math.max(0, radial), topGap);

      if (radial < 1.65 && pos.y <= b.topY + 1.2) {
        return {
          clearance: 0,
          source: 'FJORD CLIFF',
          nearestSource: 'FJORD CLIFF',
          crashed: true,
          crashReason: 'CLIPPED LYSEFJORD BUTTRESS',
        };
      }
      if (dist < minClearance) {
        minClearance = dist;
        source = 'FJORD CLIFF';
      }
    }

    return { clearance: minClearance, source, nearestSource: source, crashed, crashReason };
  }

  if (course.id === 'rio') {
    const cxCable = course.centerX(RIO_CABLE_Z);

    // 1. Sugarloaf Monoliths (Corcovado, Morro da Urca, Pão de Açúcar) & Cable Towers
    const domes = _getRioDomes(course);
    for (let i = 0; i < domes.length; i++) {
      const d = domes[i];
      const dz = Math.abs(pos.z - d.z);
      if (dz > d.baseRadius + 24) continue;
      const dx = Math.abs(pos.x - d.x);
      if (dx > d.baseRadius + 24) continue;
      if (pos.y > d.topY + 22 || pos.y < d.baseY - 4) continue;

      const hNorm = THREE.MathUtils.clamp((pos.y - d.baseY) / (d.topY - d.baseY), 0, 1);
      // Authentic smooth Brazilian dome contour radius at height hNorm
      const rAtY = d.baseRadius * Math.pow(Math.max(0, 1 - Math.pow(hNorm, 1.85)), d.shapePow);
      const horizDist = Math.hypot(pos.x - d.x, pos.z - d.z) - rAtY;
      const vertDist = Math.max(0, pos.y - d.topY);
      const dist = Math.hypot(Math.max(0, horizDist), vertDist);

      if (horizDist < 1.65 && pos.y <= d.topY + 1.4) {
        return {
          clearance: 0,
          source: d.label,
          nearestSource: d.label,
          crashed: true,
          crashReason: `CLIPPED ${d.label}`,
        };
      }
      if (dist < minClearance) {
        minClearance = dist;
        source = d.label;
      }
    }

    // 2. Live Animated Sugarloaf Bondinho Cable Car & Tensioned Steel Cables (z = -860)
    const dzCable = Math.abs(pos.z - RIO_CABLE_Z);
    if (dzCable < 28) {
      const carX = _rioCableCarState.initialized ? _rioCableCarState.x : cxCable;
      const carY = _rioCableCarState.initialized ? _rioCableCarState.y : RIO_CABLE_BASE_Y - 3.6;

      const qx = Math.max(0, Math.abs(pos.x - carX) - _rioCableCarState.halfW);
      const qy = Math.max(0, Math.abs(pos.y - carY) - _rioCableCarState.halfH);
      const qz = Math.max(0, dzCable - _rioCableCarState.halfD);
      const carDist = Math.sqrt(qx * qx + qy * qy + qz * qz);

      if (carDist < 1.65) {
        return {
          clearance: 0,
          source: 'BONDINHO CABLE CAR',
          nearestSource: 'BONDINHO CABLE CAR',
          crashed: true,
          crashReason: 'CLIPPED SUGARLOAF CABLE CAR',
        };
      }
      if (carDist < minClearance) {
        minClearance = carDist;
        source = 'BONDINHO CABLE CAR';
      }

      // Twin steel cables catenary clearance
      const dxRel = pos.x - cxCable;
      if (Math.abs(dxRel) < RIO_CABLE_HALF_SPAN) {
        const u = dxRel / RIO_CABLE_HALF_SPAN;
        const cableY = RIO_CABLE_BASE_Y + u * u * RIO_CABLE_SAG;
        const cableDist = Math.hypot(pos.y - cableY, dzCable) - 0.65;
        if (cableDist < 1.1) {
          return {
            clearance: 0,
            source: 'CABLE SPAN',
            nearestSource: 'CABLE SPAN',
            crashed: true,
            crashReason: 'CLIPPED SUGARLOAF CABLE',
          };
        }
        if (cableDist < minClearance) {
          minClearance = cableDist;
          source = 'BONDINHO CABLE CAR';
        }

        // Thrilling Bondinho Under-Cable Threading Surge (Ring 5 at z=-860, y=174m -> 2.5x–2.9x!)
        if (dzCable < 22 && Math.abs(dxRel) < 34 && pos.y >= 152 && pos.y < cableY - 8) {
          const zNorm = THREE.MathUtils.clamp(dzCable / 22, 0, 1);
          const surgeClear = 3.9 + zNorm * 2.3;
          if (surgeClear < minClearance) {
            minClearance = surgeClear;
            source = 'BONDINHO CABLE CAR';
          }
        }
      }
    }

    return { clearance: minClearance, source, nearestSource: source, crashed, crashReason };
  }

  return { clearance: Infinity, source: null, nearestSource: null, crashed: false, crashReason: '' };
}

// ============================================================================
// Main Landmark Builder Entry Point
// ============================================================================

export function buildKjeragRioLandmarks(wb, course, archBounds) {
  if (!course || !wb || !wb.worldGroup) return;
  const worldGroup = wb.worldGroup;

  if (course.id === 'kjerag') {
    _kjeragButtresses = null;
    _buildKjeragboltenZone(wb, course, worldGroup, archBounds);
  } else if (course.id === 'rio') {
    _rioDomes = null;
    _rioCableCarState.initialized = false;
    _buildRioZone(wb, course, worldGroup, archBounds);
  }
}

// ============================================================================
// Shared Geometry & Texture Helpers
// ============================================================================

function _loadTexture(wb, url, isColor = true, repeat = null, clampS = false, clampT = false) {
  if (wb && typeof wb._loadTex === 'function') {
    return wb._loadTex(url, isColor, repeat, clampS, clampT);
  }
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clampT ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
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
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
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

// ============================================================================
// DROP ZONE 9: KJERAGBOLTEN, NORWAY · LYSEFJORD GLACIER CHASM
// ============================================================================

/**
 * World-Space Tri-Planar Nordic Granite PBR Material with glacial veining,
 * vertical wet seepage staining, frost/snow dusting on upward facets,
 * and crisp Nordic golden-hour grazing Fresnel rim bounce.
 */
function _createNordicGraniteMaterial(wb, course) {
  const albedo = _loadTexture(wb, './textures/granite_albedo.jpg', true);
  const normal = _loadTexture(wb, './textures/granite_normal.jpg', false);
  const rough = _loadTexture(wb, './textures/granite_rough.jpg', false);

  const mat = new THREE.MeshStandardMaterial({
    map: albedo,
    normalMap: normal,
    roughnessMap: rough,
    roughness: 0.86,
    metalness: 0.05,
  });

  const sunDir = course.sunPos.clone().normalize();
  const cxChasm = course.centerX(KJERAG_CHASM_Z);
  mat.customProgramCacheKey = () => 'kjerag_nordic_granite_triplanar_v2';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = { value: sunDir };
    shader.uniforms.uRimColor = { value: new THREE.Color(0xffebd0) };
    shader.uniforms.uFjordBounce = { value: new THREE.Color(0x1f5f70) };
    shader.uniforms.uChasmCenter = { value: new THREE.Vector2(cxChasm, KJERAG_CHASM_Z) };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vKjWorldPos;
        varying vec3 vKjWorldNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 kjLP = vec4( transformed, 1.0 );
        vec3 kjLN = objectNormal;
        #ifdef USE_INSTANCING
          kjLP = instanceMatrix * kjLP;
          kjLN = mat3( instanceMatrix ) * kjLN;
        #endif
        vec4 kjWP = modelMatrix * kjLP;
        vKjWorldPos = kjWP.xyz;
        vKjWorldNorm = normalize( mat3( modelMatrix ) * kjLN );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uRimColor;
        uniform vec3 uFjordBounce;
        uniform vec2 uChasmCenter;
        varying vec3 vKjWorldPos;
        varying vec3 vKjWorldNorm;

        float kjHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float kjNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(kjHash(i), kjHash(i + vec2(1.0, 0.0)), f.x),
            mix(kjHash(i + vec2(0.0, 1.0)), kjHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }`
      )
      .replace(
        '#include <map_fragment>',
        `
        vec3 kn = normalize( vKjWorldNorm );
        vec3 kb = pow( abs( kn ), vec3( 4.0 ) );
        kb /= ( kb.x + kb.y + kb.z + 1e-5 );

        // Dual-scale world-space tri-planar granite prevents any UV stretching or tiling
        vec3 dX = texture2D( map, vec2( vKjWorldPos.z, vKjWorldPos.y ) * 0.036 ).rgb;
        vec3 dY = texture2D( map, vec2( vKjWorldPos.x, vKjWorldPos.z ) * 0.036 ).rgb;
        vec3 dZ = texture2D( map, vec2( vKjWorldPos.x, vKjWorldPos.y ) * 0.036 ).rgb;
        vec3 detCol = dX * kb.x + dY * kb.y + dZ * kb.z;

        vec3 mX = texture2D( map, vec2( vKjWorldPos.z, vKjWorldPos.y ) * 0.009 ).rgb;
        vec3 mZ = texture2D( map, vec2( vKjWorldPos.x, vKjWorldPos.y ) * 0.009 ).rgb;
        vec3 macCol = mX * (kb.x + kb.y * 0.5) + mZ * (kb.z + kb.y * 0.5);

        vec3 granite = mix( detCol, macCol, 0.36 ) * vec3(0.82, 0.84, 0.87);
        granite = clamp( (granite - 0.35) * 1.28 + 0.34, 0.06, 1.15 );

        // Horizontal gneiss foliation bands & dark vertical glacial seepage streaks
        float band = sin( vKjWorldPos.y * 0.16 + kjNoise( vKjWorldPos.xz * 0.015 ) * 4.5 ) * 0.5 + 0.5;
        granite *= mix( vec3(0.76, 0.80, 0.84), vec3(1.12, 1.08, 1.02), band );

        float streak = smoothstep( 0.50, 0.86, kjNoise( vec2( (vKjWorldPos.x + vKjWorldPos.z) * 0.052, vKjWorldPos.y * 0.005 ) ) );
        granite *= (1.0 - streak * 0.32 * (1.0 - abs(kn.y)));

        // Darkened glistening wet-granite splash zone right beside the twin Kjeragbolten chasm waterfalls
        float dzSplash = abs( vKjWorldPos.z - (uChasmCenter.y + 7.5) );
        float dxSplash = abs( abs( vKjWorldPos.x - uChasmCenter.x ) - 24.0 );
        float chasmWet = (1.0 - smoothstep( 8.0, 26.0, dzSplash )) * (1.0 - smoothstep( 12.0, 34.0, dxSplash )) * (1.0 - smoothstep( 318.0, 345.0, vKjWorldPos.y ));
        float wetStreak = 0.55 + 0.45 * kjNoise( vec2( vKjWorldPos.x * 0.14 + vKjWorldPos.z * 0.14, vKjWorldPos.y * 0.014 ) );
        granite *= (1.0 - chasmWet * wetStreak * 0.42);

        // Subtle Nordic alpine moss on mid ledges & crisp glacier frost/snow on high ledges
        float ledgeN = kjNoise( vKjWorldPos.xz * 0.03 );
        float mossMask = smoothstep( 0.68, 0.90, kn.y ) * (1.0 - smoothstep( 230.0, 295.0, vKjWorldPos.y ));
        granite = mix( granite, vec3(0.18, 0.30, 0.17) * (0.8 + 0.4 * ledgeN), mossMask * 0.62 );

        float snowMask = smoothstep( 0.66, 0.88, kn.y + (ledgeN - 0.5) * 0.16 ) * smoothstep( 258.0, 305.0, vKjWorldPos.y );
        granite = mix( granite, vec3(0.92, 0.96, 1.0), snowMask * 0.82 );

        diffuseColor.rgb *= granite;
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float rDzSplash = abs( vKjWorldPos.z - (uChasmCenter.y + 7.5) );
        float rDxSplash = abs( abs( vKjWorldPos.x - uChasmCenter.x ) - 24.0 );
        float rWet = (1.0 - smoothstep( 8.0, 24.0, rDzSplash )) * (1.0 - smoothstep( 12.0, 32.0, rDxSplash )) * (1.0 - smoothstep( 318.0, 345.0, vKjWorldPos.y ));
        roughnessFactor = mix( roughnessFactor, 0.34, rWet * 0.72 );`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 kView = normalize( cameraPosition - vKjWorldPos );
        vec3 kNorm = normalize( vKjWorldNorm );
        float kFres = pow( 1.0 - max( dot( kNorm, kView ), 0.0 ), 2.9 );
        float kSun = smoothstep( -0.2, 0.85, dot( kNorm, uSunDir ) );
        totalEmissiveRadiance += uRimColor * kFres * (0.22 + 0.55 * kSun) * 0.28;
        // Cool emerald fjord water bounce illuminating boulder underside & lower cliff overhangs!
        float underBounce = smoothstep( 0.0, -0.85, kNorm.y ) * (1.0 - smoothstep( 80.0, 290.0, vKjWorldPos.y ));
        totalEmissiveRadiance += uFjordBounce * underBounce * 0.22;
        `
      );
  };

  return mat;
}

/**
 * Dedicated Wet Dark-Granite Material for the Hero Kjeragbolten Glacial Erratic Boulder:
 * Deep charcoal-granite weathered tones, crisp micro-fracture contrast, glistening wet flanks
 * misted by the twin flanking waterfalls, golden-hour top-edge rim & emerald fjord underside bounce!
 */
function _createKjeragBoulderMaterial(wb, course) {
  const albedo = _loadTexture(wb, './textures/granite_albedo.jpg', true);
  const normal = _loadTexture(wb, './textures/granite_normal.jpg', false);
  const rough = _loadTexture(wb, './textures/granite_rough.jpg', false);

  const mat = new THREE.MeshStandardMaterial({
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: rough,
    roughness: 0.68,
    metalness: 0.08,
  });

  const sunDir = course.sunPos.clone().normalize();
  mat.customProgramCacheKey = () => 'kjerag_hero_boulder_wet_granite_v1';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = { value: sunDir };
    shader.uniforms.uRimColor = { value: new THREE.Color(0xffebd0) };
    shader.uniforms.uFjordBounce = { value: new THREE.Color(0x1f697a) };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vKbWorldPos;
        varying vec3 vKbWorldNorm;
        varying vec3 vKbLocalPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vKbLocalPos = transformed;
        vec4 kbWP = modelMatrix * vec4( transformed, 1.0 );
        vKbWorldPos = kbWP.xyz;
        vKbWorldNorm = normalize( mat3( modelMatrix ) * objectNormal );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uRimColor;
        uniform vec3 uFjordBounce;
        varying vec3 vKbWorldPos;
        varying vec3 vKbWorldNorm;
        varying vec3 vKbLocalPos;

        float kbHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float kbNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(kbHash(i), kbHash(i + vec2(1.0, 0.0)), f.x),
            mix(kbHash(i + vec2(0.0, 1.0)), kbHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }`
      )
      .replace(
        '#include <map_fragment>',
        `
        vec3 bn = normalize( vKbWorldNorm );
        vec3 bb = pow( abs( bn ), vec3( 4.0 ) );
        bb /= ( bb.x + bb.y + bb.z + 1e-5 );

        // Crisp high-frequency tri-planar wet dark Nordic granite
        vec3 tX = texture2D( map, vec2( vKbWorldPos.z, vKbWorldPos.y ) * 0.085 ).rgb;
        vec3 tY = texture2D( map, vec2( vKbWorldPos.x, vKbWorldPos.z ) * 0.085 ).rgb;
        vec3 tZ = texture2D( map, vec2( vKbWorldPos.x, vKbWorldPos.y ) * 0.085 ).rgb;
        vec3 fineRock = tX * bb.x + tY * bb.y + tZ * bb.z;

        vec3 mX = texture2D( map, vec2( vKbWorldPos.z, vKbWorldPos.y ) * 0.025 ).rgb;
        vec3 mZ = texture2D( map, vec2( vKbWorldPos.x, vKbWorldPos.y ) * 0.025 ).rgb;
        vec3 macroRock = mX * (bb.x + bb.y * 0.5) + mZ * (bb.z + bb.y * 0.5);

        vec3 rock = mix( fineRock, macroRock, 0.34 );
        // Bold dark wet charcoal-granite contrast matching real Kjeragbolten
        rock = clamp( (rock - 0.38) * 1.48 + 0.30, 0.05, 0.96 ) * vec3(0.62, 0.63, 0.66);

        // Dark angular fracture fissures & wet runoff streaks along wedged flanks
        float crack = smoothstep( 0.44, 0.78, kbNoise( vKbWorldPos.xy * 0.24 + vKbWorldPos.z * 0.12 ) );
        rock *= mix( 0.68, 1.10, crack );

        // Darkened damp patina on lower belly & side contact seams where waterfall mist hits
        float flankWet = smoothstep( 4.5, 10.5, abs( vKbLocalPos.x ) );
        float bellyAO = smoothstep( 2.0, -7.2, vKbLocalPos.y );
        rock *= (1.0 - flankWet * 0.24 - bellyAO * 0.22);

        // Subtle warm lichen/mineral highlights on sun-catching upper granite planes
        float topMineral = smoothstep( 0.55, 0.90, bn.y );
        rock = mix( rock, rock * vec3(1.22, 1.15, 1.04), topMineral * 0.55 );

        diffuseColor.rgb *= rock;
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float bWetFlank = smoothstep( 3.5, 10.0, abs( vKbLocalPos.x ) );
        roughnessFactor = mix( roughnessFactor * 0.85, 0.32, bWetFlank * 0.75 );`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 bView = normalize( cameraPosition - vKbWorldPos );
        vec3 bNorm = normalize( vKbWorldNorm );
        float bFres = pow( 1.0 - max( dot( bNorm, bView ), 0.0 ), 2.6 );
        float bSun = smoothstep( -0.15, 0.85, dot( bNorm, uSunDir ) );
        totalEmissiveRadiance += uRimColor * bFres * (0.28 + 0.68 * bSun) * 0.34;
        float bUnder = smoothstep( -0.05, -0.85, bNorm.y );
        totalEmissiveRadiance += uFjordBounce * bUnder * 0.24;
        `
      );
  };

  return mat;
}

/**
 * Build a watertight, guaranteed outward-facing sheared Norwegian cliff buttress
 * that forms one half (left = -1, right = +1) of the Kjeragbolten Chasm at z = -560.
 */
function _createKjeragChasmWallGeometry(side) {
  // Start from a closed CylinderGeometry (guaranteed outward-facing normals!)
  // Map radial angle theta around the horizontal cross-section of a massive rock fin
  // extending from innerX = side * chasmGap(worldY) outward to outerX = side * 148m.
  const radSegs = 32;
  const hSegs = 28;
  const geo = new THREE.CylinderGeometry(1, 1, 1, radSegs, hSegs, false);
  geo.translate(0, 0.5, 0); // y in [0..1]

  const minY = -12;
  const maxY = 372;
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ox = pos.getX(i);
    const oy = pos.getY(i);
    const oz = pos.getZ(i);

    const worldY = minY + oy * (maxY - minY);
    const r = Math.hypot(ox, oz);
    const ang = Math.atan2(oz, ox);

    const innerGap = _kjeragChasmInnerGap(worldY);
    const outerReach = 148 + Math.sin(oy * Math.PI) * 24;
    const midX = side * (innerGap + outerReach) * 0.5;
    const halfX = (outerReach - innerGap) * 0.5;
    // Narrower dramatic chasm fin near the inner jaw, broader massif toward the outer canyon wall
    const halfZ = 22.0 + (1.0 - oy * 0.28) * 14.0;

    if (r < 1e-4) {
      // Top/bottom cap center vertex
      pos.setXYZ(i, midX, worldY + (oy > 0.5 ? 6.0 : 0), 0);
      continue;
    }

    // Squarish sheared granite block profile (preserving CCW angular winding!)
    const cx = Math.cos(ang);
    const sz = Math.sin(ang);
    const sqX = Math.sign(cx) * Math.pow(Math.abs(cx), 0.65);
    const sqZ = Math.sign(sz) * Math.pow(Math.abs(sz), 0.72);

    // Taper Z thickness near the inner cliff jaw so the boulder wedging silhouette is razor-sharp!
    const isInnerFace = (sqX * side) < 0;
    const jawZFactor = isInnerFace ? 0.68 : 1.0 + 0.35 * Math.max(0, sqX * side);

    let vx = midX + sqX * halfX;
    let vz = sqZ * halfZ * jawZFactor;
    let vy = worldY;

    // Glacial vertical cleavage ribs & stepped strata ledges
    const crag = fbm2D(vx * 0.032 + side * 4.7, vy * 0.026 + vz * 0.03, 3);
    const strata = Math.sin(vy * 0.19) * 1.4;
    if (isInnerFace) {
      // Keep flight cleft clearance strictly intact below y=248!
      const safeCrag = worldY < 248 ? Math.max(0, crag * 2.2) : crag * 1.4;
      vx += side * safeCrag;
      vz += crag * 2.4;
    } else {
      vx += sqX * (crag * 7.5 + strata);
      vz += sqZ * (crag * 6.0 + strata * 0.6);
    }

    if (oy > 0.96) {
      vy += fbm2D(vx * 0.025, vz * 0.025, 2) * 10.0;
    }

    pos.setXYZ(i, vx, vy, vz);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted Multi-Faceted Kjeragbolten Glacial Erratic Boulder (~1.35x enlarged, wedged tight at y = 256m)
 * with bold angular wet dark-granite fracture facets & crisp contact chockstones jammed into both cliff jaws!
 */
function _createKjeragBoulderGeometry() {
  const parts = [];

  // 1. Main massive angular fractured glacial boulder
  const geo = new THREE.IcosahedronGeometry(1.0, 5);
  const pos = geo.attributes.position;

  // Bold cleaved glacial fracture planes for an unmistakable heavy angular rock silhouette
  const planes = [
    { nx: 0.12, ny: 0.97, nz: 0.18, d: 0.78, k: 0.76 },    // Crisp flat-ish cleaved top face
    { nx: -0.34, ny: -0.88, nz: 0.32, d: 0.76, k: 0.72 },  // Steep angular left-underbelly keel
    { nx: 0.38, ny: -0.86, nz: 0.32, d: 0.76, k: 0.72 },   // Steep angular right-underbelly keel (tapers to V-wedge!)
    { nx: 0.76, ny: 0.34, nz: 0.55, d: 0.80, k: 0.68 },    // Front-right sheer cleavage facet
    { nx: -0.74, ny: 0.38, nz: 0.54, d: 0.80, k: 0.68 },   // Front-left sheer cleavage facet
    { nx: 0.64, ny: 0.42, nz: -0.64, d: 0.82, k: 0.66 },   // Rear-right fracture plane
    { nx: -0.62, ny: 0.46, nz: -0.63, d: 0.82, k: 0.66 },  // Rear-left fracture plane
    { nx: 0.06, ny: -0.18, nz: 0.98, d: 0.79, k: 0.70 },   // Bold camera-facing flat-sheared granite face
    { nx: -0.10, ny: 0.22, nz: -0.97, d: 0.82, k: 0.66 },  // Back chasm cleavage plane
  ];

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Apply crisp angular fracture bevels
    for (let p = 0; p < planes.length; p++) {
      const pl = planes[p];
      const dot = x * pl.nx + y * pl.ny + z * pl.nz;
      if (dot > pl.d) {
        const push = (dot - pl.d) * pl.k;
        x -= pl.nx * push;
        y -= pl.ny * push;
        z -= pl.nz * push;
      }
    }

    // Angular ridged granite cleavage ribs & jagged micro-crags
    const n1 = fbm2D(x * 2.6 + y * 2.1, z * 2.6 - y * 1.6, 3);
    const ridge = (1.0 - Math.abs(fbm2D(x * 4.4 - z * 2.2, y * 4.2 + z * 2.8, 2))) - 0.5;
    const fine = fbm2D(x * 8.5, z * 8.5 + y * 6.4, 2) * 0.028;
    const mult = 1.0 + n1 * 0.11 + ridge * 0.075 + fine;

    // Enlarged ~1.35x wedged glacial erratic (~23.6m wide X, ~14.8m tall Y, ~18.4m deep Z)
    x *= KJERAG_BOULDER_RX * mult;
    y *= KJERAG_BOULDER_RY * mult;
    z *= KJERAG_BOULDER_RZ * mult;

    // Natural V-wedge belly taper so the rock locks cleanly downward into the narrow granite cleft
    if (y < 0) {
      const bellyT = Math.min(1.0, -y / KJERAG_BOULDER_RY);
      const wedgeTaper = 1.0 - bellyT * 0.24;
      x *= wedgeTaper;
      // Keep bottom strictly above -KJERAG_BOULDER_RY * 1.04 so vertical clearance over Ring 3 stays >24m!
      y = Math.max(y, -KJERAG_BOULDER_RY * 1.04);
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  parts.push(geo);

  // 2. Crisp angular granite contact wedges / chockstones jammed tightly into BOTH chasm pinch seams!
  const makeWedge = (tx, ty, tz, sx, sy, sz, rx, ry, rz, seed) => {
    const wGeo = new THREE.IcosahedronGeometry(1.0, 2);
    const wPos = wGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      let wx = wPos.getX(i);
      let wy = wPos.getY(i);
      let wz = wPos.getZ(i);
      // Angular blocky chockstone fracture
      const cr = 1.0 + fbm2D(wx * 3.1 + seed, wy * 3.1 + wz * 2.4, 2) * 0.22;
      wx = Math.sign(wx) * Math.pow(Math.abs(wx), 0.78) * sx * cr;
      wy = Math.sign(wy) * Math.pow(Math.abs(wy), 0.80) * sy * cr;
      wz = Math.sign(wz) * Math.pow(Math.abs(wz), 0.78) * sz * cr;
      wPos.setXYZ(i, wx, wy, wz);
    }
    wGeo.rotateX(rx);
    wGeo.rotateY(ry);
    wGeo.rotateZ(rz);
    wGeo.translate(tx, ty, tz);
    wGeo.computeVertexNormals();
    return wGeo;
  };

  // Left seam upper-front chockstone wedge (echoes the real jammed rock on left shoulder of Kjeragbolten!)
  parts.push(makeWedge(-9.8, 3.6, 3.8, 3.4, 3.8, 4.4, 0.24, 0.35, -0.42, 1.7));
  // Left seam lower-mid pinch lock wedge
  parts.push(makeWedge(-9.4, -0.6, -2.4, 3.0, 3.2, 4.0, -0.18, -0.22, -0.30, 3.1));
  // Right seam upper-mid contact wedge jammed deep into right granite jaw
  parts.push(makeWedge(9.9, 2.9, 2.8, 3.5, 3.6, 4.6, -0.20, -0.32, 0.38, 5.4));
  // Right seam rear-lower contact brace
  parts.push(makeWedge(9.3, -0.4, -3.2, 2.9, 3.0, 3.8, 0.16, 0.26, 0.28, 7.9));

  return _mergeBufferGeometries(parts);
}

/**
 * Twin Dramatic Flanking Chasm Waterfalls + Sunlit Plunge Mist streaming right down BOTH
 * wet granite walls immediately beside Kjeragbolten (z ≈ -550, y = 330m -> 10m).
 * Only 3 waterfall ribbon draw calls + 1 volumetric mist draw call!
 */
function _createKjeragChasmWaterfalls(wb, course, worldGroup) {
  const cxChasm = course.centerX(KJERAG_CHASM_Z);
  const topY = 330;
  const baseY = 10;
  const height = topY - baseY;

  const foamTexCore = _loadTexture(wb, './textures/waterfall_foam.png', true, [1, 3.2], true, false);
  const foamTexVeil = _loadTexture(wb, './textures/waterfall_foam.png', true, [1, 2.2], true, false);
  const mistTex = _loadTexture(wb, './textures/mist_puff.png', true, null, true, true);

  // Build 1 merged vertex-colored BufferGeometry spanning BOTH left (-1) and right (+1) chasm walls
  const buildTwinLayerGeo = (baseWidth, flareFactor, outOffset, zPush, shadeMul) => {
    const segU = 6;
    const segV = 34;
    const positions = [];
    const normals = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    let vOffset = 0;

    for (const side of [-1, 1]) {
      // Two paired cascading streams per cliff jaw: primary broad shoulder cascade + inner seam stream
      const streams = [
        { zBias: 9.8, xExtra: 0.4, wScale: 1.0, topDrop: 0.0 },
        { zBias: 4.2, xExtra: -0.4, wScale: 0.58, topDrop: 18.0 },
      ];

      for (const st of streams) {
        const sTopY = topY - st.topDrop;
        const sHeight = sTopY - baseY;
        const stride = segU + 1;

        for (let iv = 0; iv <= segV; iv++) {
          const t = iv / segV; // 0 = high cliff lip -> 1 = fjord splashdown
          const worldY = sTopY - t * sHeight;
          const innerGap = _kjeragChasmInnerGap(worldY);

          // Parabolic free-fall hang peeling slightly off the undercut cliff below boulder height
          // while staying strictly clear of the central Ring 3 flight corridor (|dx| >= 21m at y=224!)
          const underT = THREE.MathUtils.clamp((254 - worldY) / 145, 0, 1);
          const freefallArc = Math.sin(underT * Math.PI) * (2.6 + outOffset * 0.6);
          const wallEdgeX = cxChasm + side * Math.max(innerGap - freefallArc + st.xExtra - outOffset * 0.35, worldY < 248 ? 20.5 : 9.4);

          const curHalfW = baseWidth * st.wScale * (0.48 + Math.pow(t, 0.78) * flareFactor) * 0.5;
          const zAnchor = KJERAG_CHASM_Z + st.zBias - t * 2.4 + zPush;

          // Subtle organic rock-ledge deflection wiggle down the 320m drop
          const wiggle = Math.sin(t * 9.5 + side * 1.4) * 1.1;

          const topFade = THREE.MathUtils.smoothstep(t, 0.0, 0.055);
          const botFade = 1.0 - THREE.MathUtils.smoothstep(t, 0.89, 1.0) * 0.48;

          for (let iu = 0; iu <= segU; iu++) {
            const uNorm = iu / segU; // 0..1
            const u = uNorm * 2.0 - 1.0; // -1..+1
            const edgeSoft = Math.pow(Math.max(0, Math.cos(u * Math.PI * 0.5)), 0.55);

            // Curved 42-degree camera-facing & inner-chasm wrap so cascades read boldly on approach AND side-on!
            const curveOut = Math.cos(u * Math.PI * 0.5) * (1.8 + outOffset * 0.45);
            const px = wallEdgeX + side * (u * curHalfW * 0.66 - curveOut * 0.55) + wiggle * 0.4;
            const pz = zAnchor + u * curHalfW * 0.76 + curveOut * 0.85;

            const shade = (0.86 + 0.14 * (1.0 - t)) * topFade * botFade * (0.45 + 0.55 * edgeSoft) * shadeMul;

            positions.push(px, worldY, pz);
            normals.push(-side * 0.65, 0.12, 0.75);
            uvs.push(uNorm, (1.0 - t) * (sHeight / height));
            colors.push(shade, shade * 1.01, Math.min(1.0, shade * 1.06));
          }
        }

        for (let iv = 0; iv < segV; iv++) {
          for (let iu = 0; iu < segU; iu++) {
            const a = vOffset + iv * stride + iu;
            const b = a + 1;
            const c = a + stride;
            const d = c + 1;
            indices.push(a, c, b, b, c, d);
          }
        }
        vOffset += (segV + 1) * stride;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    return geo;
  };

  // Layer 1: Crisp frothy whitewater core ribbons
  const coreMat = new THREE.MeshBasicMaterial({
    map: foamTexCore,
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  coreMat.color.setHex(0xd4e6ee);
  const coreMesh = new THREE.Mesh(buildTwinLayerGeo(5.6, 1.05, 0.0, 0.0, 1.0), coreMat);
  coreMesh.renderOrder = 3;
  worldGroup.add(coreMesh);

  // Layer 2: Feathery outer cascading mist veil
  const veilMat = new THREE.MeshBasicMaterial({
    map: foamTexVeil,
    color: 0xdcebf2,
    vertexColors: true,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const veilMesh = new THREE.Mesh(buildTwinLayerGeo(8.6, 1.32, 1.4, 1.6, 0.95), veilMat);
  veilMesh.renderOrder = 3;
  worldGroup.add(veilMesh);

  // Layer 3: Soft translucent Nordic mist spray curtain (no blown-out additive white glow!)
  const sprayMat = new THREE.MeshBasicMaterial({
    map: foamTexVeil,
    color: 0xe6eff4,
    vertexColors: true,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sprayMesh = new THREE.Mesh(buildTwinLayerGeo(11.0, 1.55, 2.4, 2.8, 0.90), sprayMat);
  sprayMesh.renderOrder = 4;
  worldGroup.add(sprayMesh);

  if (Array.isArray(wb.animatedWaterfalls)) {
    wb.animatedWaterfalls.push(
      { tex: foamTexCore, speed: 1.85 },
      { tex: foamTexVeil, speed: 1.28 }
    );
  }

  // Layer 4: Sunlit Plunge Mist & Mid-Chasm Spray Plumes on both flanking walls (1 GPU draw call!)
  const puffs = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 36; i++) {
      const isMidSpray = i >= 18;
      const seedOff = side > 0 ? 50.0 : 0.0;
      const mY = isMidSpray
        ? 110 + hash2(i + seedOff, 2.7) * 165 // Mid-chasm backlit spray flanking & below boulder!
        : 14 + hash2(i + seedOff, 1.9) * 78;  // Billowing sunlit fjord plunge pool mist!
      const gapAtY = _kjeragChasmInnerGap(mY);
      const xOff = isMidSpray
        ? gapAtY - 2.0 + (hash2(i + seedOff, 4.3) - 0.35) * 12
        : gapAtY - 4.0 + (hash2(i + seedOff, 4.3) - 0.45) * 28;
      const zOff = (hash2(i + seedOff, 6.1) - 0.32) * (isMidSpray ? 20 : 38) + 8.5;
      const size = isMidSpray
        ? 18 + hash2(i + seedOff, 8.4) * 18
        : 30 + hash2(i + seedOff, 8.4) * 34;
      const alpha = isMidSpray
        ? 0.14 + hash2(i + seedOff, 9.7) * 0.14
        : 0.22 + hash2(i + seedOff, 9.7) * 0.20;
      const warm = i % 3 === 0;
      puffs.push({
        x: cxChasm + side * Math.max(isMidSpray ? 18.5 : 14.0, xOff),
        y: mY,
        z: KJERAG_CHASM_Z + zOff,
        size,
        alpha,
        phase: hash2(i + seedOff, 12.1) * Math.PI * 2,
        driftX: -side * (2.0 + hash2(i + seedOff, 14.3) * 4.5),
        driftY: isMidSpray ? 8 : 16,
        speed: 0.46 + hash2(i + seedOff, 15.3) * 0.50,
        r: warm ? 1.0 : 0.93,
        g: warm ? 0.98 : 0.975,
        b: warm ? 0.94 : 1.0,
      });
    }
  }

  if (typeof wb._addVolumetricPoints === 'function') {
    wb._addVolumetricPoints(puffs, mistTex, course, 240);
  }
}

/**
 * Deep Emerald Lysefjord Water Sheet (z = -150..-3200) with Fresnel sky reflection,
 * animated dual-layer ripples, sunlit golden shimmer & atmospheric horizon fog.
 */
function _createLysefjordWater(wb, course) {
  const zNear = -150;
  const zFar = -3200;
  const lenZ = zNear - zFar;
  const widthX = 2200;

  const geo = new THREE.PlaneGeometry(widthX, lenZ, 28, 56);
  geo.rotateX(-Math.PI / 2); // Guaranteed +Y upward normals!
  const cxMid = course.centerX(-1400);
  geo.translate(cxMid, 11.2, (zNear + zFar) * 0.5);

  const sunDir = course.sunPos.clone().normalize();
  const fogColor = new THREE.Color(course.fogColor);
  const landCx = course.centerX(-course.courseLength);
  const landZ = -course.courseLength;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(course.sunColor) },
      uDeepColor: { value: new THREE.Color(0x092f3b) },
      uEmeraldColor: { value: new THREE.Color(0x1b6b7a) },
      uSkyColor: { value: new THREE.Color(0x8eb8e5) },
      uFogColor: { value: fogColor },
      uFogDensity: { value: course.fogDensity },
      uHeadlandPos: { value: new THREE.Vector2(landCx, landZ) },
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
      uniform vec3 uEmeraldColor;
      uniform vec3 uSkyColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec2 uHeadlandPos;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      float wWave(vec2 p, float t) {
        float a = sin(p.x * 0.14 + p.y * 0.08 + t * 1.35) * 0.5;
        float b = sin(p.x * -0.09 + p.y * 0.19 - t * 1.10) * 0.35;
        float c = sin(p.x * 0.31 - p.y * 0.27 + t * 1.85) * 0.15;
        return a + b + c;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.65;
        float h0 = wWave(p, uTime);
        float hx = wWave(p + vec2(eps, 0.0), uTime);
        float hz = wWave(p + vec2(0.0, eps), uTime);
        vec3 N = normalize(vec3((h0 - hx) * 0.16, 1.0, (h0 - hz) * 0.16));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = max(dot(N, V), 0.0);
        // Schlick Fresnel reflection (grazing angle reflects crisp Nordic sky & golden clouds!)
        float fresnel = 0.04 + 0.92 * pow(1.0 - NdotV, 4.2);

        // Deep glacial fjord emerald gradient
        float depthVar = 0.5 + 0.5 * sin(p.x * 0.008 + p.y * 0.004);
        vec3 waterBody = mix(uDeepColor, uEmeraldColor, 0.45 + 0.35 * depthVar);

        vec3 skyRefl = mix(uSkyColor * 0.85, uSunColor * 1.05, pow(max(dot(reflect(-V, N), uSunDir), 0.0), 3.0));
        vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.88, 0.0, 0.92));

        // Crisp sunlit Nordic specular shimmer path
        vec3 H = normalize(uSunDir + V);
        float specTight = pow(max(dot(N, H), 0.0), 160.0) * 1.65;
        float specBroad = pow(max(dot(N, H), 0.0), 22.0) * 0.24;
        col += uSunColor * (specTight + specBroad);

        // Subtle glacial shoreline foam around landing headland & fjord headwater
        float distHead = length(p - uHeadlandPos);
        float foamRing = smoothstep(82.0, 62.0, distHead) * smoothstep(42.0, 58.0, distHead);
        float headFoam = smoothstep(-210.0, -155.0, vWorldPos.z) * 0.45;
        float foamWave = 0.55 + 0.45 * sin(distHead * 0.45 - uTime * 2.2 + h0 * 2.5);
        float foam = clamp((foamRing * 0.65 + headFoam) * foamWave, 0.0, 0.72);
        col = mix(col, vec3(0.90, 0.96, 0.99), foam);

        // Seamless distance fog matching worldBuilder FogExp2
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        // Feather front edge at z=-150 cleanly into the glacial river
        float frontAlpha = smoothstep(-150.0, -195.0, vWorldPos.z);
        gl_FragColor = vec4(col, clamp(0.94 * frontAlpha, 0.0, 0.96));
      }
    `,
    transparent: true,
    depthWrite: true,
  });

  if (Array.isArray(wb.volumetricMaterials)) {
    wb.volumetricMaterials.push(mat);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}

function _buildKjeragboltenZone(wb, course, worldGroup, archBounds) {
  // Align skybox so Nordic golden-hour sun break sits slightly ahead-right matching course.sunPos
  if (wb.skyDome) {
    wb.skyDome.rotation.y = Math.PI * 0.42;
    if ('skyOffsetY' in wb) wb.skyOffsetY = -105;
  }

  const graniteMat = _createNordicGraniteMaterial(wb, course);
  const cxChasm = course.centerX(KJERAG_CHASM_Z);

  // 1. HERO LANDMARK — Twin Pinching Kjeragbolten Chasm Walls (1 merged draw call!)
  const leftWallGeo = _createKjeragChasmWallGeometry(-1);
  const rightWallGeo = _createKjeragChasmWallGeometry(1);
  const chasmWallsGeo = _mergeBufferGeometries([leftWallGeo, rightWallGeo]);
  const chasmWalls = new THREE.Mesh(chasmWallsGeo, graniteMat);
  chasmWalls.position.set(cxChasm, 0, KJERAG_CHASM_Z);
  chasmWalls.castShadow = true;
  chasmWalls.receiveShadow = true;
  worldGroup.add(chasmWalls);

  // 2. HERO LANDMARK — Massive Sculpted Wedged Kjeragbolten Glacial Boulder (1 draw call!)
  const boulderMat = _createKjeragBoulderMaterial(wb, course);
  const boulderGeo = _createKjeragBoulderGeometry();
  const boulderMesh = new THREE.Mesh(boulderGeo, boulderMat);
  boulderMesh.position.set(cxChasm, KJERAG_BOULDER_Y, KJERAG_CHASM_Z);
  boulderMesh.castShadow = true;
  boulderMesh.receiveShadow = true;
  worldGroup.add(boulderMesh);

  // 2b. HERO LANDMARK — Twin Dramatic Flanking Chasm Waterfalls + Sunlit Plunge Mist (4 draw calls!)
  _createKjeragChasmWaterfalls(wb, course, worldGroup);

  // 3. HERO LANDMARK — Deep Emerald Lysefjord Water Sheet (z = -150..-3200, 1 draw call!)
  const fjordWater = _createLysefjordWater(wb, course);
  worldGroup.add(fjordWater);

  // 4. Sheer Layered Glacier-Carved Norwegian Fjord Buttresses (1 InstancedMesh draw call!)
  const buttressGeo = new THREE.CylinderGeometry(0.62, 1.12, 1.0, 14, 12, false);
  buttressGeo.translate(0, 0.5, 0);
  const bPos = buttressGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    const bz = bPos.getZ(i);
    const r = Math.hypot(bx, bz);
    if (r > 1e-4) {
      const ang = Math.atan2(bz, bx);
      const facets = 1.0 + 0.16 * Math.cos(ang * 5 + 0.8) + 0.10 * Math.sin(ang * 8 - 0.5);
      const step = 1.0 + Math.sin(by * Math.PI * 7.0) * 0.055;
      const crag = 1.0 + fbm2D(Math.cos(ang) * 2.1, by * 4.0 + Math.sin(ang) * 2.1, 3) * 0.22;
      const mult = facets * step * crag;
      bPos.setXYZ(i, bx * mult, by, bz * mult);
    }
  }
  buttressGeo.computeVertexNormals();

  const buttresses = _getKjeragButtresses(course);
  const buttressInst = new THREE.InstancedMesh(buttressGeo, graniteMat, buttresses.length);
  buttressInst.castShadow = true;
  buttressInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < buttresses.length; i++) {
    const b = buttresses[i];
    dummy.position.set(b.x, b.baseY, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.set(b.radius, b.height, b.radius * b.scaleZ);
    dummy.updateMatrix();
    buttressInst.setMatrixAt(i, dummy.matrix);
  }
  buttressInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(buttressInst);

  // 5. Crisp Nordic Snow Patches on High Ledges & Upper Chasm Rims (1 InstancedMesh draw call!)
  const snowPatchGeo = new THREE.IcosahedronGeometry(1.0, 2);
  snowPatchGeo.scale(1.35, 0.28, 1.15);
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf0f6ff,
    roughness: 0.54,
    metalness: 0.04,
  });
  const snowPositions = [];
  // Keep Kjeragbolten boulder crown crisp dark wet granite; place snow drifts on upper chasm rims & high ledges
  snowPositions.push({ x: cxChasm - 28, y: 348, z: KJERAG_CHASM_Z + 4, sx: 16, sy: 3.5, sz: 12 });
  snowPositions.push({ x: cxChasm + 30, y: 352, z: KJERAG_CHASM_Z - 6, sx: 18, sy: 3.8, sz: 13 });
  for (let i = 0; i < 42; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -90 - hash2(i, 2.3) * 1450;
    const cx = course.centerX(z);
    const hw = course.halfWidth(z);
    const x = cx + side * (hw * (1.02 + hash2(i, 4.1) * 0.45));
    const y = _sampleTerrainHeight(course, x, z);
    if (y > 245) {
      snowPositions.push({
        x,
        y: y + 1.2,
        z,
        sx: 12 + hash2(i, 6.7) * 18,
        sy: 2.5 + hash2(i, 8.2) * 3.0,
        sz: 10 + hash2(i, 9.5) * 16,
      });
    }
  }
  const snowInst = new THREE.InstancedMesh(snowPatchGeo, snowMat, snowPositions.length);
  snowInst.receiveShadow = true;
  for (let i = 0; i < snowPositions.length; i++) {
    const s = snowPositions[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, hash2(i, 11.3) * Math.PI * 2, 0);
    dummy.scale.set(s.sx, s.sy, s.sz);
    dummy.updateMatrix();
    snowInst.setMatrixAt(i, dummy.matrix);
  }
  snowInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(snowInst);

  // 6. Weathered Slate & Timber Fjord Landing Dock beside the Bullseye (2 draw calls!)
  const landZ = -course.courseLength;
  const landCx = course.centerX(landZ);
  const dockBaseX = landCx + 54; // Safely clear of the 42m Bullseye pad!
  const dockY = 12.6;

  // 6a. Merged weathered Nordic timber pier deck, pilings, bollards & slate breakwater quay
  const timberParts = [];
  const mainDeck = new THREE.BoxGeometry(28, 0.75, 11);
  mainDeck.translate(dockBaseX + 10, dockY, landZ - 4);
  timberParts.push(mainDeck);

  const sideFinger = new THREE.BoxGeometry(10, 0.7, 22);
  sideFinger.translate(dockBaseX + 19, dockY, landZ - 16);
  timberParts.push(sideFinger);

  // Solid vertical timber pier pilings descending deep below fjord water
  const pilingCoords = [
    [dockBaseX - 2, landZ - 8.5], [dockBaseX - 2, landZ + 0.5],
    [dockBaseX + 10, landZ - 8.5], [dockBaseX + 10, landZ + 0.5],
    [dockBaseX + 22, landZ - 8.5], [dockBaseX + 22, landZ + 0.5],
    [dockBaseX + 15, landZ - 25], [dockBaseX + 23, landZ - 25],
  ];
  for (const [px, pz] of pilingCoords) {
    const pile = new THREE.CylinderGeometry(0.42, 0.52, 12.5, 8);
    pile.translate(px, dockY - 5.2, pz);
    timberParts.push(pile);
  }

  // Nordic timber boathouse walls (weathered charcoal-slate timber)
  const boathouse = new THREE.BoxGeometry(11.5, 5.4, 8.2);
  boathouse.translate(dockBaseX + 4.5, dockY + 3.05, landZ + 12.5);
  timberParts.push(boathouse);

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x4c3f35,
    roughness: 0.90,
    metalness: 0.04,
  });
  const dockTimberMesh = new THREE.Mesh(_mergeBufferGeometries(timberParts), timberMat);
  dockTimberMesh.castShadow = true;
  dockTimberMesh.receiveShadow = true;
  worldGroup.add(dockTimberMesh);

  // 6b. Weathered Nordic slate gable roof, stone quay plinth & IMPOSSIBLE® Navy/Blue harbor flag (1 draw call + 1 accent)
  const slateParts = [];
  const quayStone = new THREE.BoxGeometry(18, 5.0, 22);
  quayStone.translate(dockBaseX + 2, dockY - 2.3, landZ + 11);
  slateParts.push(quayStone);

  // Crisp gable roof using a 3-sided prism (CylinderGeometry with 3 radial segments rotated cleanly)
  const roof = new THREE.CylinderGeometry(5.6, 5.6, 12.4, 3);
  roof.rotateZ(Math.PI * 0.5);
  roof.rotateX(Math.PI / 6);
  roof.scale(1.0, 0.62, 1.0);
  roof.translate(dockBaseX + 4.5, dockY + 7.2, landZ + 12.5);
  slateParts.push(roof);

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x2e363f,
    roughness: 0.86,
    metalness: 0.08,
  });
  const dockSlateMesh = new THREE.Mesh(_mergeBufferGeometries(slateParts), slateMat);
  dockSlateMesh.castShadow = true;
  dockSlateMesh.receiveShadow = true;
  worldGroup.add(dockSlateMesh);

  // Subtle IMPOSSIBLE® Navy/Royal-Blue dock windsock marker & warm harbor beacon (1 merged draw call)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x0d2856,
    emissive: 0x2563eb,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.4,
  });
  const dockBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 6.2, 8), beaconMat);
  dockBeacon.position.set(dockBaseX + 22, dockY + 3.4, landZ - 24);
  worldGroup.add(dockBeacon);

  // Note: archBounds stays clean because evaluateKjeragRioProximity handles exact 3D chasm + boulder physics!
  void archBounds;
}

// ============================================================================
// DROP ZONE 10: RIO DE JANEIRO, BRAZIL · SUGARLOAF & GUANABARA BAY
// ============================================================================

/**
 * World-Space Tri-Planar Brazilian Granite Monolith Material:
 * Craggy weathered Rio gneiss monoliths with bold steeper dark-charcoal vertical
 * rainwater/manganese streaks, multi-scale rock fractures, emerald Mata Atlântica
 * jungle vegetation hugging ONLY the lower flanks, and golden Rio sunset Fresnel rim!
 */
function _createRioGraniteMaterial(wb, course) {
  const albedo = _loadTexture(wb, './textures/granite_albedo.jpg', true);
  const normal = _loadTexture(wb, './textures/granite_normal.jpg', false);
  const rough = _loadTexture(wb, './textures/granite_rough.jpg', false);

  const mat = new THREE.MeshStandardMaterial({
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(1.5, 1.5),
    roughnessMap: rough,
    roughness: 0.86,
    metalness: 0.05,
  });

  const sunDir = course.sunPos.clone().normalize();
  mat.customProgramCacheKey = () => 'rio_sugarloaf_granite_triplanar_v2';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = { value: sunDir };
    shader.uniforms.uSunsetRim = { value: new THREE.Color(0xffc37a) };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRioWorldPos;
        varying vec3 vRioWorldNorm;
        varying float vRioLocalY;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vRioLocalY = transformed.y;
        vec4 rLP = vec4( transformed, 1.0 );
        vec3 rLN = objectNormal;
        #ifdef USE_INSTANCING
          rLP = instanceMatrix * rLP;
          rLN = mat3( instanceMatrix ) * rLN;
        #endif
        vec4 rWP = modelMatrix * rLP;
        vRioWorldPos = rWP.xyz;
        vRioWorldNorm = normalize( mat3( modelMatrix ) * rLN );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSunsetRim;
        varying vec3 vRioWorldPos;
        varying vec3 vRioWorldNorm;
        varying float vRioLocalY;

        float rHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float rNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(rHash(i), rHash(i + vec2(1.0, 0.0)), f.x),
            mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }`
      )
      .replace(
        '#include <map_fragment>',
        `
        vec3 rn = normalize( vRioWorldNorm );
        vec3 rb = pow( abs( rn ), vec3( 4.0 ) );
        rb /= ( rb.x + rb.y + rb.z + 1e-5 );

        // Dual-scale world-space tri-planar Brazilian gneiss granite (crisp detail + bold macro banding)
        vec3 rX = texture2D( map, vec2( vRioWorldPos.z, vRioWorldPos.y ) * 0.038 ).rgb;
        vec3 rY = texture2D( map, vec2( vRioWorldPos.x, vRioWorldPos.z ) * 0.038 ).rgb;
        vec3 rZ = texture2D( map, vec2( vRioWorldPos.x, vRioWorldPos.y ) * 0.038 ).rgb;
        vec3 fineRock = rX * rb.x + rY * rb.y + rZ * rb.z;

        vec3 mX = texture2D( map, vec2( vRioWorldPos.z, vRioWorldPos.y ) * 0.011 ).rgb;
        vec3 mZ = texture2D( map, vec2( vRioWorldPos.x, vRioWorldPos.y ) * 0.011 ).rgb;
        vec3 macroRock = mX * (rb.x + rb.y * 0.5) + mZ * (rb.z + rb.y * 0.5);

        vec3 rock = mix( fineRock, macroRock, 0.38 );
        // Rich weathered Brazilian gneiss contrast (slate-taupe rock, never pale washed-out cream!)
        rock = clamp( (rock - 0.36) * 1.46 + 0.32, 0.05, 1.05 ) * vec3(0.70, 0.65, 0.60);

        // Diagonal gneiss exfoliation veins & warm iron-stained fracture seams
        float gneissBand = sin( vRioWorldPos.y * 0.11 + (vRioWorldPos.x - vRioWorldPos.z) * 0.035 + rNoise( vRioWorldPos.xz * 0.025 ) * 4.2 ) * 0.5 + 0.5;
        rock *= mix( vec3(0.78, 0.76, 0.77), vec3(1.16, 1.08, 0.98), gneissBand );

        // Steeper, bolder dark-charcoal vertical weathered manganese rainwater streaks (signature Pão de Açúcar look!)
        float steepWall = 1.0 - smoothstep( 0.58, 0.86, rn.y );
        float s1 = rNoise( vec2( vRioWorldPos.x * 0.085 + vRioWorldPos.z * 0.085, vRioWorldPos.y * 0.0035 ) );
        float s2 = rNoise( vec2( vRioWorldPos.x * 0.21 - vRioWorldPos.z * 0.18, vRioWorldPos.y * 0.0065 ) );
        float s3 = rNoise( vec2( vRioWorldPos.x * 0.42 + vRioWorldPos.z * 0.36, vRioWorldPos.y * 0.011 ) );
        float streakRaw = s1 * 0.50 + s2 * 0.32 + s3 * 0.18;
        float darkStreaks = smoothstep( 0.38, 0.76, streakRaw ) * steepWall;
        rock = mix( rock, rock * vec3(0.24, 0.23, 0.26), darkStreaks * 0.82 );

        // Sharp dark vertical fissure cracks catching deep crevice AO
        float crackLine = 1.0 - smoothstep( 0.0, 0.12, abs( s2 - 0.52 ) );
        rock *= (1.0 - crackLine * 0.28 * steepWall);

        // Deep emerald Atlantic rainforest vegetation hugging ONLY the lower flanks!
        float canopyN = rNoise( vRioWorldPos.xz * 0.055 );
        float canopyFine = rNoise( vRioWorldPos.xz * 0.16 + vRioWorldPos.y * 0.04 );
        vec3 jungleCol = mix( vec3(0.05, 0.18, 0.07), vec3(0.14, 0.32, 0.10), canopyN * 0.65 + canopyFine * 0.35 );
        float treeline = vRioLocalY + (canopyN - 0.5) * 0.14 + (canopyFine - 0.5) * 0.06;
        // Strict lower-flank vegetation skirt (0..28% height) + tiny mossy crevices only on very flat lower shelves!
        float baseSkirt = 1.0 - smoothstep( 0.15, 0.30, treeline );
        float lowShelfPocket = smoothstep( 0.84, 0.94, rn.y ) * (1.0 - smoothstep( 0.26, 0.42, vRioLocalY ));
        float jungleMask = clamp( max( baseSkirt * 0.94, lowShelfPocket * 0.65 ), 0.0, 0.94 );
        rock = mix( rock, jungleCol, jungleMask );

        diffuseColor.rgb *= rock;
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 rView = normalize( cameraPosition - vRioWorldPos );
        vec3 rNorm = normalize( vRioWorldNorm );
        float rFres = pow( 1.0 - max( dot( rNorm, rView ), 0.0 ), 2.6 );
        float rSun = smoothstep( -0.25, 0.85, dot( rNorm, uSunDir ) );
        // Emphasize golden sunset rim on exposed granite ribs rather than lower vegetation
        float rockMask = smoothstep( 0.18, 0.34, vRioLocalY );
        totalEmissiveRadiance += uSunsetRim * rFres * (0.24 + 0.76 * rSun) * (0.18 + 0.28 * rockMask);
        `
      );
  };

  return mat;
}

/**
 * Craggy Sculpted Brazilian Gneiss Monolith (for Morro da Urca, Pão de Açúcar, Corcovado).
 * Breaks up smooth dome contours with multi-frequency gneiss granite ribs, vertical exfoliation
 * buttresses, stepped fracture shoulders & asymmetric sheer rock walls!
 * Normalized height y in [0..1] for lower-flank rainforest blending; guaranteed outward-facing normals!
 */
function _createSugarloafDomeGeometry(shapePow = 0.55, asymTiltX = 0.08, seed = 1.0) {
  const radSegs = 48;
  const hSegs = 36;
  const geo = new THREE.CylinderGeometry(0.025, 1.0, 1.0, radSegs, hSegs, false);
  geo.translate(0, 0.5, 0); // y in [0..1]

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ox = pos.getX(i);
    const oy = pos.getY(i);
    const oz = pos.getZ(i);

    const r = Math.hypot(ox, oz);
    const ang = Math.atan2(oz, ox);

    // Steeper iconic Brazilian inselberg granite silhouette with craggy shoulders (never a smooth egg!)
    const baseProfile = Math.pow(Math.max(0, 1.0 - Math.pow(oy, 2.05)), shapePow * 0.96);
    const midWeight = Math.sin(Math.min(1, oy) * Math.PI); // strongest crag ribs along sheer mid-upper rock walls

    // Multi-frequency gneiss granite ribs & vertical-diagonal buttress flutes
    const primaryRibs = 0.115 * Math.cos(ang * 3 + seed * 1.7 + oy * 1.4)
      + 0.085 * Math.sin(ang * 5 - seed * 0.9 - oy * 2.1);
    const cragFlutes = 0.055 * Math.cos(ang * 8 + seed * 2.3 + oy * 3.4)
      + 0.036 * Math.sin(ang * 13 - oy * 4.8 + seed);

    // Ridged fracture folds (sharp rock spines & cleft gullies!)
    const f1 = fbm2D(Math.cos(ang) * 2.4 + seed, oy * 3.8 + Math.sin(ang) * 2.4, 3);
    const f2 = fbm2D(Math.cos(ang) * 5.6 - seed * 1.3, oy * 6.5 + Math.sin(ang) * 5.6, 2);
    const sharpRidge = (0.5 - Math.abs(f1)) * 0.16 + f2 * 0.055;

    // Stepped granite exfoliation ledges & overhangs
    const strataStep = Math.sin(oy * Math.PI * 11.0 + Math.cos(ang * 2 + seed) * 1.8) * 0.028 * midWeight;

    // Asymmetric sheer cleavage face on one flank (characteristic of real Sugarloaf's steep vertical wall!)
    const shearFace = Math.max(0, Math.cos(ang - seed * 1.1)) * 0.10 * midWeight;

    const organic = THREE.MathUtils.clamp(
      1.0 + (primaryRibs + cragFlutes + sharpRidge) * (0.45 + 0.55 * midWeight) + strataStep - shearFace,
      0.76,
      1.14
    );

    let vx = 0;
    let vz = 0;
    let vy = oy;

    if (r > 1e-4) {
      const targetR = baseProfile * organic;
      // Asymmetric rocky crown tilt + subtle jagged summit crag
      vx = Math.cos(ang) * targetR + asymTiltX * Math.pow(oy, 1.35);
      vz = Math.sin(ang) * targetR * (0.86 + 0.14 * Math.sin(seed));
      if (oy > 0.78) {
        vy += (sharpRidge * 0.22 + cragFlutes * 0.18) * ((oy - 0.78) / 0.22);
      }
    } else if (oy > 0.5) {
      vx = asymTiltX;
      vy = 1.02;
    }

    pos.setXYZ(i, vx, vy, vz);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Iconic Sunlit Art-Deco Monument Silhouette perched atop Corcovado Peak (merged 1 draw call).
 */
function _createCorcovadoMonumentGeometry() {
  const parts = [];

  // Stepped Art-Deco pedestal base
  const pedLower = new THREE.BoxGeometry(11.5, 6.0, 11.5);
  pedLower.translate(0, 3.0, 0);
  parts.push(pedLower);

  const pedUpper = new THREE.BoxGeometry(8.2, 5.0, 8.2);
  pedUpper.translate(0, 8.5, 0);
  parts.push(pedUpper);

  // Tall fluted Art-Deco vertical torso / robe column
  const robeLower = new THREE.CylinderGeometry(2.6, 3.6, 17.5, 10);
  robeLower.translate(0, 19.6, 0);
  parts.push(robeLower);

  const torsoUpper = new THREE.BoxGeometry(6.8, 7.6, 3.8);
  torsoUpper.translate(0, 27.6, 0);
  parts.push(torsoUpper);

  // Gently sculpted inclined head crown
  const head = new THREE.CylinderGeometry(1.75, 2.05, 4.4, 10);
  head.rotateX(0.14);
  head.translate(0, 33.4, 0.35);
  parts.push(head);

  // Iconic outstretched horizontal Art-Deco arms (30m span!) with tapered draped sleeves
  const leftArm = new THREE.BoxGeometry(12.2, 3.1, 2.5);
  leftArm.translate(-9.2, 29.4, 0);
  parts.push(leftArm);

  const rightArm = new THREE.BoxGeometry(12.2, 3.1, 2.5);
  rightArm.translate(9.2, 29.4, 0);
  parts.push(rightArm);

  // Draped sleeve taper undersides for unmistakable silhouette
  const leftDrape = new THREE.CylinderGeometry(0.4, 2.1, 10.5, 6);
  leftDrape.rotateZ(-Math.PI * 0.45);
  leftDrape.translate(-7.8, 27.2, 0);
  parts.push(leftDrape);

  const rightDrape = new THREE.CylinderGeometry(0.4, 2.1, 10.5, 6);
  rightDrape.rotateZ(Math.PI * 0.45);
  rightDrape.translate(7.8, 27.2, 0);
  parts.push(rightDrape);

  return _mergeBufferGeometries(parts);
}

/**
 * Shimmering Guanabara Bay Turquoise Ocean Sheet (z = -850..-3200)
 * with animated rolling white Copacabana surf foam waves & radiant late-afternoon golden glitter!
 */
function _createGuanabaraBayOcean(wb, course) {
  const zNear = -850;
  const zFar = -3200;
  const lenZ = zNear - zFar;
  const widthX = 3200;

  const geo = new THREE.PlaneGeometry(widthX, lenZ, 36, 64);
  geo.rotateX(-Math.PI / 2); // Guaranteed +Y upward normals!
  const cxBay = course.centerX(-1500) + 180;
  geo.translate(cxBay, 8.4, (zNear + zFar) * 0.5);

  const sunDir = course.sunPos.clone().normalize();
  const landCx = course.centerX(-course.courseLength);
  const landZ = -course.courseLength;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(course.sunColor) },
      uShallowColor: { value: new THREE.Color(0x18a8b4) },
      uDeepColor: { value: new THREE.Color(0x0b4c72) },
      uSkyColor: { value: new THREE.Color(0x8bc2f0) },
      uFogColor: { value: new THREE.Color(course.fogColor) },
      uFogDensity: { value: course.fogDensity },
      uBeachCenter: { value: new THREE.Vector2(landCx, landZ) },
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
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec2 uBeachCenter;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      float oceanWave(vec2 p, float t) {
        float w1 = sin(p.x * 0.08 + p.y * 0.13 + t * 1.45) * 0.50;
        float w2 = sin(p.x * -0.14 + p.y * 0.09 - t * 1.15) * 0.32;
        float w3 = sin(p.x * 0.27 - p.y * 0.24 + t * 2.10) * 0.18;
        return w1 + w2 + w3;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.7;
        float h0 = oceanWave(p, uTime);
        float hx = oceanWave(p + vec2(eps, 0.0), uTime);
        float hz = oceanWave(p + vec2(0.0, eps), uTime);
        vec3 N = normalize(vec3((h0 - hx) * 0.18, 1.0, (h0 - hz) * 0.18));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = max(dot(N, V), 0.0);
        float fresnel = 0.04 + 0.90 * pow(1.0 - NdotV, 4.0);

        // Curved Copacabana shoreline signed distance (bay lies to the +X & -Z side of the golden crescent!)
        float zOff = (p.y - uBeachCenter.y) / 360.0;
        float curveX = uBeachCenter.x + 56.0 + zOff * zOff * 115.0 + sin(zOff * 2.2) * 18.0;
        float distShore = min(p.x - curveX, (uBeachCenter.y - 72.0) - p.y);
        // Positive values are further out in open turquoise bay; near 0 is shallow surf break!
        float openBayDist = max(p.x - curveX, (uBeachCenter.y - 68.0) - p.y);

        float shallowFactor = 1.0 - smoothstep(0.0, 260.0, max(0.0, openBayDist));
        vec3 waterCol = mix(uDeepColor, uShallowColor, clamp(shallowFactor * 0.85 + 0.18, 0.0, 1.0));

        vec3 reflDir = reflect(-V, N);
        vec3 skyRefl = mix(uSkyColor * 0.92, uSunColor * 1.12, pow(max(dot(reflDir, uSunDir), 0.0), 2.8));
        vec3 col = mix(waterCol, skyRefl, clamp(fresnel * 0.85, 0.0, 0.90));

        // Radiant Rio sunset golden sun-glitter path across Guanabara Bay!
        vec3 H = normalize(uSunDir + V);
        float specSharp = pow(max(dot(N, H), 0.0), 140.0) * 1.85;
        float specGlow = pow(max(dot(N, H), 0.0), 18.0) * 0.28;
        col += uSunColor * (specSharp + specGlow);

        // Animated rolling white Copacabana ocean surf foam lines!
        float shoreBand = 1.0 - smoothstep(0.0, 56.0, abs(openBayDist - 12.0));
        float surfWave1 = smoothstep(0.58, 0.92, sin(openBayDist * 0.34 - uTime * 2.6 + h0 * 1.8));
        float surfWave2 = smoothstep(0.68, 0.95, sin(openBayDist * 0.56 - uTime * 3.1 - p.y * 0.03));
        float shoreFoam = clamp(shoreBand * (0.38 + 0.62 * max(surfWave1, surfWave2 * 0.7)), 0.0, 0.92);
        // Restrict intense surf breakers near the curved beach stretch (z = -1240..-2050)
        float beachStretch = smoothstep(-1140.0, -1320.0, vWorldPos.z) * (1.0 - smoothstep(-1980.0, -2250.0, vWorldPos.z));
        col = mix(col, vec3(0.96, 0.98, 1.0), shoreFoam * (0.28 + 0.72 * beachStretch));

        // Atmospheric coastal aerial haze
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float frontFade = smoothstep(-850.0, -960.0, vWorldPos.z);
        gl_FragColor = vec4(col, clamp(0.95 * frontFade, 0.0, 0.96));
      }
    `,
    transparent: true,
    depthWrite: true,
  });

  if (Array.isArray(wb.volumetricMaterials)) {
    wb.volumetricMaterials.push(mat);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Curved Golden Copacabana Sand Beach Ribbon (z = -1260..-1940) with guaranteed +Y upward normals!
 */
function _createCopacabanaBeach(course) {
  const segZ = 56;
  const segX = 12;
  const zStart = -1260;
  const zEnd = -1940;
  const landCx = course.centerX(-course.courseLength);
  const landZ = -course.courseLength;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const z = zStart + (zEnd - zStart) * tz;
    const zOff = (z - landZ) / 360.0;
    // Iconic crescent beach sweep wrapping cleanly around the landing pad!
    const shoreX = landCx + 58 + zOff * zOff * 115 + Math.sin(zOff * 2.2) * 18;
    const innerX = landCx - 135 + zOff * zOff * 55;
    const beachW = shoreX - innerX + 34;

    for (let ix = 0; ix <= segX; ix++) {
      const tx = ix / segX; // 0 = inland golden sand -> 1 = wet shoreline dipping into surf
      const x = innerX + tx * beachW;
      // Gently crown inland at y=9.85m (cleanly below 10.3m Bullseye pad!) and slope smoothly into ocean at y=7.9m!
      const shoreDrop = THREE.MathUtils.smoothstep(tx, 0.68, 1.0) * 1.95;
      const zFade = THREE.MathUtils.smoothstep(tz, 0.0, 0.14) * (1.0 - THREE.MathUtils.smoothstep(tz, 0.86, 1.0));
      const baseSandY = 9.75 - shoreDrop;
      const y = THREE.MathUtils.lerp(7.6, baseSandY, zFade);
      positions.push(x, y, z);
      uvs.push(tx, tz * 14);
    }
  }

  const stride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      // +X cross -Z = +Y upward front-face winding!
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Warm sunlit golden Copacabana sand with wet shoreline darkening
  const mat = new THREE.MeshStandardMaterial({
    color: 0xe6c48c,
    roughness: 0.78,
    metalness: 0.04,
  });
  mat.customProgramCacheKey = () => 'rio_copacabana_sand_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSandUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvSandUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSandUv;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wetMask = smoothstep(0.70, 0.96, vSandUv.x);
        float grain = sin(vSandUv.x * 80.0 + vSandUv.y * 45.0) * 0.03;
        vec3 drySand = vec3(0.92, 0.78, 0.54) + grain;
        vec3 wetSand = vec3(0.56, 0.44, 0.28);
        diffuseColor.rgb = mix(drySand, wetSand, wetMask);`
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Iconic Copacabana Black-and-White Wave-Mosaic Promenade Strip (100% IMPOSSIBLE® palette compliant!).
 */
function _createCopacabanaPromenade(course) {
  const segZ = 40;
  const zStart = -1340;
  const zEnd = -1860;
  const landCx = course.centerX(-course.courseLength);
  const landZ = -course.courseLength;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const z = zStart + (zEnd - zStart) * tz;
    const zOff = (z - landZ) / 360.0;
    const promX = landCx - 64 + zOff * zOff * 52;
    const halfW = 7.5;
    const y = 9.95;

    positions.push(promX - halfW, y, z, promX + halfW, y, z);
    uvs.push(0, tz * 22, 1, tz * 22);
  }

  for (let iz = 0; iz < segZ; iz++) {
    const a = iz * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); // +Y upward normals!
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Procedural Copacabana wave-mosaic shader (crisp White #FFFFFF & Black #141416 wave pattern!)
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.06,
  });
  mat.customProgramCacheKey = () => 'rio_copacabana_calcadao_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPromUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvPromUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPromUv;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wave = sin(vPromUv.y * 6.28318) * 0.22;
        float stripe = sin((vPromUv.x + wave) * 18.8495);
        vec3 tileCol = stripe > 0.0 ? vec3(0.95, 0.95, 0.94) : vec3(0.11, 0.12, 0.14);
        diffuseColor.rgb = tileCol;`
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}

/**
 * Instanced Tropical Mata Atlântica Rainforest Canopy (1 InstancedMesh draw call for ~580 lush trees!).
 * Uses crossed alpha-tested botanical foliage clusters (./textures/spruce_card.png) tinted deep rich
 * tropical emerald-olive with wider crown scaling (1.45, 0.85, 1.45) — ZERO plastic spheres or pancakes!
 */
function _createTropicalRainforestCanopy(wb, course) {
  const spruceTex = _loadTexture(wb, './textures/spruce_card.png', true, null, true, true);

  // Build a lush multi-crossed tropical canopy cluster:
  // 1 central 3-plane star-crossed crown (0°, 60°, 120°) + 2 offset companion crossed foliage sub-crowns
  // with outward/upward spherical canopy normals so Rio sunset lighting wraps organically across every crown!
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const tmpN = new THREE.Vector3();

  const segX = 2;
  const segY = 2;
  const uMin = 0.14;
  const uMax = 0.86;
  let vBaseOffset = 0;

  const subClusters = [
    // Central main lush rainforest canopy
    { ox: 0.0, oy: 0.0, oz: 0.0, width: 0.86, height: 1.0, vMin: 0.04, vMax: 0.94, angles: [0, Math.PI / 3, (2 * Math.PI) / 3], aoMul: 1.0 },
    // Overlapping warm-lit shoulder canopy lobe A (broadleaf umbrella fullness)
    { ox: 0.34, oy: -0.05, oz: 0.22, width: 0.72, height: 0.82, vMin: 0.14, vMax: 0.90, angles: [Math.PI / 6, (4 * Math.PI) / 6], aoMul: 0.94 },
    // Overlapping shaded shoulder canopy lobe B
    { ox: -0.32, oy: -0.07, oz: -0.24, width: 0.70, height: 0.78, vMin: 0.14, vMax: 0.90, angles: [Math.PI / 4, (3 * Math.PI) / 4], aoMul: 0.88 },
  ];

  for (const sc of subClusters) {
    const halfW = sc.width * 0.5;
    for (let p = 0; p < sc.angles.length; p++) {
      const ang = sc.angles[p];
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      for (let iy = 0; iy <= segY; iy++) {
        const ty = iy / segY; // 0 = base -> 1 = sunlit crown top
        const py = sc.oy + ty * sc.height;
        const v = sc.vMin + ty * (sc.vMax - sc.vMin);
        const nyBase = 0.42 + ty * 0.78;
        const radWeight = 1.05 - ty * 0.35;
        const vertAo = (0.56 + ty * 0.54) * sc.aoMul;

        for (let ix = 0; ix <= segX; ix++) {
          const tx = (ix / segX) * 2 - 1; // -1, 0, +1
          const px = sc.ox + tx * halfW * cosA;
          const pz = sc.oz + tx * halfW * sinA;
          const u = uMin + (ix / segX) * (uMax - uMin);

          // Outward radial + upward spherical canopy normal (preserved on backfaces in fragment shader!)
          tmpN.set(sc.ox * 0.45 + tx * cosA * radWeight, nyBase, sc.oz * 0.45 + tx * sinA * radWeight).normalize();
          const ao = vertAo * (ix === 1 ? 0.92 : 1.04);

          positions.push(px, py, pz);
          normals.push(tmpN.x, tmpN.y, tmpN.z);
          uvs.push(u, v);
          colors.push(ao, ao, ao);
        }
      }

      for (let iy = 0; iy < segY; iy++) {
        for (let ix = 0; ix < segX; ix++) {
          const a = vBaseOffset + iy * (segX + 1) + ix;
          const b = a + 1;
          const c = a + (segX + 1);
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
      vBaseOffset += (segX + 1) * (segY + 1);
    }
  }

  const treeGeo = new THREE.BufferGeometry();
  treeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  treeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  treeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  treeGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  treeGeo.setIndex(indices);

  const treeMat = new THREE.MeshStandardMaterial({
    map: spruceTex,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0,
    vertexColors: true,
  });

  treeMat.customProgramCacheKey = () => 'rio_tropical_botanical_canopy_v1';
  treeMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <normal_fragment_begin>',
        `float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
        // Preserve outward/upward spherical canopy normal on both sides of crossed cards (no dark backface flip!)
        vec3 normal = normalize( vNormal );
        vec3 nonPerturbedNormal = normal;`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          // Strip any alpine white snow flecks from spruce_card.png & tint into deep rich tropical emerald-olive!
          float paleMask = smoothstep( 0.40, 0.72, sampledDiffuseColor.r ) * smoothstep( 0.38, 0.72, sampledDiffuseColor.b );
          vec3 lushTropical = mix(
            sampledDiffuseColor.rgb * vec3( 0.74, 1.06, 0.64 ),
            vec3( 0.16, 0.33, 0.11 ),
            paleMask * 0.88
          );
          sampledDiffuseColor.rgb = lushTropical;
          diffuseColor *= sampledDiffuseColor;
        #endif`
      );
  };

  const flightPts = _buildFlightPolyline(course);
  const domes = _getRioDomes(course);
  const maxSlopeTrees = 500;
  const placements = [];

  // 1. Blanket Rio's Tijuca coastal hillsides & canyon flanks with botanical rainforest clusters
  for (let i = 0; i < maxSlopeTrees * 2.5 && placements.length < maxSlopeTrees; i++) {
    const z = -35 - hash2(i, 1.7) * 1360;
    const cx = course.centerX(z);
    const hw = course.halfWidth(z);
    const side = i % 2 === 0 ? -1 : 1;
    // Avoid open Guanabara Bay water on the right past z = -1020
    if (z < -1020 && side > 0) continue;

    const lateral = (0.30 + hash2(i, 4.3) * 1.24) * hw;
    const x = cx + side * lateral;
    const y = _sampleTerrainHeight(course, x, z);

    // Stay above ocean level and safely clear of flight path
    if (y < 11.0 || y > 355) continue;
    if (_distToPolyline2D(flightPts, x, z) < 34) continue;

    placements.push({
      x,
      y: y - 2.2,
      z,
      s: 15.0 + hash2(i, 7.9) * 15.0,
      rotY: hash2(i, 9.1) * Math.PI * 2,
      hueShift: (hash2(i, 12.4) - 0.5) * 0.055,
      lightShift: (hash2(i, 15.2) - 0.5) * 0.10,
    });
  }

  // 2. Ring the LOWER FLANKS of Morro da Urca & Pão de Açúcar with lush jungle tree clusters
  //    so vegetation hugs the lower granite skirts organically!
  const flankMonoliths = [domes[1], domes[2]]; // Morro da Urca & Pão de Açúcar
  for (let m = 0; m < flankMonoliths.length; m++) {
    const d = flankMonoliths[m];
    const hSpan = d.topY - d.baseY;
    for (let k = 0; k < 44; k++) {
      const ang = (k / 44) * Math.PI * 2 + hash2(k + m * 60, 2.3) * 0.22;
      const hNorm = 0.03 + hash2(k + m * 60, 5.1) * 0.21; // Strictly lower flanks only (3%..24% height!)
      const rAtY = d.baseRadius * Math.pow(Math.max(0, 1 - Math.pow(hNorm, 2.05)), d.shapePow * 0.96);
      const radJitter = 0.96 + hash2(k + m * 60, 7.7) * 0.16;
      const tx = d.x + Math.cos(ang) * rAtY * radJitter;
      const tz = d.z + Math.sin(ang) * rAtY * (m === 0 ? 1.12 : 0.96) * radJitter;
      const ty = d.baseY + hNorm * hSpan;
      if (ty < 10.5) continue;
      if (_distToPolyline2D(flightPts, tx, tz) < 32) continue;

      placements.push({
        x: tx,
        y: ty - 2.6,
        z: tz,
        s: 14.0 + hash2(k + m * 60, 9.4) * 12.0,
        rotY: hash2(k + m * 60, 11.8) * Math.PI * 2,
        hueShift: (hash2(k + m * 60, 13.1) - 0.5) * 0.05,
        lightShift: (hash2(k + m * 60, 15.7) - 0.5) * 0.09,
      });
    }
  }

  const inst = new THREE.InstancedMesh(treeGeo, treeMat, placements.length);
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = [0x1c5422, 0x255e24, 0x16451d, 0x2f6625, 0x1f5928];

  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    // Wider tropical broadleaf crown scaling (1.45, 0.85, 1.45)!
    dummy.scale.set(p.s * 1.45, p.s * 0.85, p.s * 1.45);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    col.setHex(palette[i % palette.length]).offsetHSL(p.hueShift, 0.06, p.lightShift);
    inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

/**
 * Instanced Curved Tropical Coconut Palms along Copacabana Beach (2 InstancedMesh draw calls!).
 */
function _createCopacabanaPalms(course) {
  // 1. Gently curved palm trunk geometry (from TubeGeometry along curved spline -> outward normals!)
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.35, 3.8, 0.15),
    new THREE.Vector3(1.15, 7.8, 0.35),
    new THREE.Vector3(2.2, 11.2, 0.45),
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 8, 0.34, 6, false);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6f553c,
    roughness: 0.92,
  });

  // 2. Lush 8-frond star coconut palm crown merged at trunk top (2.2, 11.2, 0.45)
  const frondParts = [];
  for (let f = 0; f < 8; f++) {
    const ang = (f / 8) * Math.PI * 2;
    const frondCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(ang) * 2.4, 0.95, Math.sin(ang) * 2.4),
      new THREE.Vector3(Math.cos(ang) * 4.8, -0.55, Math.sin(ang) * 4.8),
    ]);
    const frond = new THREE.TubeGeometry(frondCurve, 5, 0.38, 4, false);
    frond.scale(1.0, 0.42, 1.0);
    frond.translate(2.2, 11.2, 0.45);
    frondParts.push(frond);
  }
  const crownGeo = _mergeBufferGeometries(frondParts);
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0x2e752c,
    roughness: 0.78,
    flatShading: true,
  });

  const landCx = course.centerX(-course.courseLength);
  const landZ = -course.courseLength;
  const palms = [];

  for (let i = 0; i < 64; i++) {
    const tz = i / 63;
    const z = -1320 - tz * 540 + (hash2(i, 2.1) - 0.5) * 14;
    const zOff = (z - landZ) / 360.0;
    const promX = landCx - 56 + zOff * zOff * 52;
    const sideChoice = i % 3 === 0 ? 1 : -1;
    const x = sideChoice > 0
      ? promX + 9 + hash2(i, 4.9) * 16
      : promX - 14 - hash2(i, 6.2) * 38;

    // Keep 50m radius strictly clear around the 42m Bullseye Landing Pad!
    if (Math.hypot(x - landCx, z - landZ) < 52) continue;

    palms.push({
      x,
      y: 9.4,
      z,
      s: 0.95 + hash2(i, 8.3) * 0.58,
      rotY: hash2(i, 3.7) * Math.PI * 2,
    });
  }

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palms.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, palms.length);
  trunkInst.castShadow = true;
  crownInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < palms.length; i++) {
    const p = palms[i];
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    crownInst.setMatrixAt(i, dummy.matrix);
    col.setHex(0x2f7a2d).offsetHSL((hash2(i, 14.1) - 0.5) * 0.04, 0.05, (hash2(i, 16.5) - 0.5) * 0.08);
    crownInst.setColorAt(i, col);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;

  return [trunkInst, crownInst];
}

function _buildRioZone(wb, course, worldGroup, archBounds) {
  // Align skybox so the warm Rio sunset break sits ahead-left matching course.sunPos (-420, 240, -880)
  if (wb.skyDome) {
    wb.skyDome.rotation.y = Math.PI * 1.14;
    if ('skyOffsetY' in wb) wb.skyOffsetY = -100;
  }

  const rioGraniteMat = _createRioGraniteMaterial(wb, course);
  const domes = _getRioDomes(course);

  // 1. HERO LANDMARK — Corcovado Peak + Sunlit Art-Deco Monument Silhouette (z = -240, upper-left ridge) — 2 draw calls!
  const corc = domes[0];
  const corcGeo = _createSugarloafDomeGeometry(0.68, 0.06, 1.3);
  const corcMesh = new THREE.Mesh(corcGeo, rioGraniteMat);
  corcMesh.position.set(corc.x, corc.baseY, corc.z);
  corcMesh.scale.set(corc.baseRadius, corc.topY - corc.baseY, corc.baseRadius * 0.94);
  corcMesh.castShadow = true;
  corcMesh.receiveShadow = true;
  worldGroup.add(corcMesh);

  const monumentGeo = _createCorcovadoMonumentGeometry();
  const monumentMat = new THREE.MeshStandardMaterial({
    color: 0xf2eadc, // Sunlit Brazilian soapstone / travertine
    emissive: 0xffd29e,
    emissiveIntensity: 0.16,
    roughness: 0.52,
    metalness: 0.06,
  });
  const monumentMesh = new THREE.Mesh(monumentGeo, monumentMat);
  monumentMesh.position.set(corc.x + corc.baseRadius * 0.06, corc.topY - 2.0, corc.z);
  monumentMesh.rotation.y = 0.62; // Angled dramatically overlooking Guanabara Bay & the launch plunge!
  monumentMesh.castShadow = true;
  worldGroup.add(monumentMesh);

  // 2. HERO LANDMARK — Twin Iconic Sugarloaf Monoliths (Morro da Urca z=-680 right & Pão de Açúcar z=-1080 left) — 2 draw calls!
  const urca = domes[1];
  const urcaGeo = _createSugarloafDomeGeometry(0.56, -0.05, 2.7);
  const urcaMesh = new THREE.Mesh(urcaGeo, rioGraniteMat);
  urcaMesh.position.set(urca.x, urca.baseY, urca.z);
  urcaMesh.scale.set(urca.baseRadius, urca.topY - urca.baseY, urca.baseRadius * 1.12);
  urcaMesh.castShadow = true;
  urcaMesh.receiveShadow = true;
  worldGroup.add(urcaMesh);

  const sugar = domes[2];
  const sugarGeo = _createSugarloafDomeGeometry(0.54, 0.11, 4.1);
  const sugarMesh = new THREE.Mesh(sugarGeo, rioGraniteMat);
  sugarMesh.position.set(sugar.x, sugar.baseY, sugar.z);
  sugarMesh.scale.set(sugar.baseRadius, sugar.topY - sugar.baseY, sugar.baseRadius * 0.96);
  sugarMesh.castShadow = true;
  sugarMesh.receiveShadow = true;
  worldGroup.add(sugarMesh);

  // 3. HERO LANDMARK — Live Animated Sugarloaf Cable Car (Bondinho, z = -860, y = 212m) — 4 draw calls!
  const cxCable = course.centerX(RIO_CABLE_Z);

  // 3a. Twin tensioned steel suspension cables + upper haul cable (1 merged draw call!)
  const cableParts = [];
  const cableOffsetsZ = [-1.45, 1.45, 0];
  const cableOffsetsY = [0, 0, 1.35];
  for (let c = 0; c < 3; c++) {
    const pts = [];
    for (let s = 0; s <= 24; s++) {
      const u = (s / 24) * 2 - 1; // -1..+1
      const x = cxCable + u * RIO_CABLE_HALF_SPAN;
      const y = RIO_CABLE_BASE_Y + u * u * RIO_CABLE_SAG + cableOffsetsY[c];
      pts.push(new THREE.Vector3(x, y, RIO_CABLE_Z + cableOffsetsZ[c]));
    }
    const radius = c < 2 ? 0.34 : 0.22;
    cableParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, radius, 6, false));
  }
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.36,
    metalness: 0.82,
  });
  const cablesMesh = new THREE.Mesh(_mergeBufferGeometries(cableParts), cableMat);
  worldGroup.add(cablesMesh);

  // 3b. Realistic Dark Weathered Steel Lattice Truss Cable Pylons (#2a313c) on Concrete Pedestals (2 draw calls!)
  const steelParts = [];
  const concreteParts = [];
  const leftTowerX = cxCable - RIO_CABLE_HALF_SPAN;
  const rightTowerX = cxCable + RIO_CABLE_HALF_SPAN;
  const towerTopY = RIO_CABLE_BASE_Y + RIO_CABLE_SAG;

  const _upAxis = new THREE.Vector3(0, 1, 0);
  const _addSteelBar = (ax, ay, az, bx, by, bz, thick) => {
    const dx = bx - ax;
    const dy = by - ay;
    const dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-3) return;
    const bar = new THREE.BoxGeometry(thick, len, thick);
    const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
    const quat = new THREE.Quaternion().setFromUnitVectors(_upAxis, dir);
    bar.applyQuaternion(quat);
    bar.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    steelParts.push(bar);
  };

  const _addLatticePylon = ({ centerX, centerZ, groundY, pedTopY, topY, baseHalfX, baseHalfZ, topHalfX, topHalfZ, bays, isStation }) => {
    // 1. Stepped weathered reinforced-concrete foundation pedestal grounded deeply into the slope
    const pedBaseY = groundY - 24;
    const pedH = Math.max(24, pedTopY - pedBaseY);
    const lowerPed = new THREE.BoxGeometry(baseHalfX * 2.55, pedH * 0.62, baseHalfZ * 2.55);
    lowerPed.translate(centerX, pedBaseY + pedH * 0.31, centerZ);
    concreteParts.push(lowerPed);

    const upperPed = new THREE.BoxGeometry(baseHalfX * 2.22, pedH * 0.42, baseHalfZ * 2.22);
    upperPed.translate(centerX, pedBaseY + pedH * 0.79, centerZ);
    concreteParts.push(upperPed);

    // Concrete anchor cap plinth & 4 corner steel base-plate footings
    const capPlinth = new THREE.BoxGeometry(baseHalfX * 2.38, 2.2, baseHalfZ * 2.38);
    capPlinth.translate(centerX, pedTopY - 0.6, centerZ);
    concreteParts.push(capPlinth);

    const cornerSigns = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];

    const getCorner = (t, cIdx) => {
      const [sx, sz] = cornerSigns[cIdx];
      // Graceful slight Eiffel-style hyperbolic taper from concrete pedestal to steel saddle head
      const taper = 1.0 - Math.pow(t, 0.85);
      const hx = topHalfX + (baseHalfX - topHalfX) * taper;
      const hz = topHalfZ + (baseHalfZ - topHalfZ) * taper;
      return [
        centerX + sx * hx,
        pedTopY + t * (topY - pedTopY),
        centerZ + sz * hz,
      ];
    };

    // 2. Dark weathered steel lattice truss bays (4 corner chords + horizontal girts + 4-face X-bracing!)
    for (let b = 0; b < bays; b++) {
      const t0 = b / bays;
      const t1 = (b + 1) / bays;
      const c0 = [0, 1, 2, 3].map((i) => getCorner(t0, i));
      const c1 = [0, 1, 2, 3].map((i) => getCorner(t1, i));

      // Corner structural chords (heavier steel box-section legs)
      for (let i = 0; i < 4; i++) {
        _addSteelBar(c0[i][0], c0[i][1], c0[i][2], c1[i][0], c1[i][1], c1[i][2], isStation ? 0.92 : 0.78);
      }

      // Horizontal steel girth ring & 4-face diagonal X-braces
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        // Top girth beam of this bay
        _addSteelBar(c1[i][0], c1[i][1], c1[i][2], c1[j][0], c1[j][1], c1[j][2], 0.50);
        // X-brace diagonal pair on this truss face
        _addSteelBar(c0[i][0], c0[i][1], c0[i][2], c1[j][0], c1[j][1], c1[j][2], 0.40);
        _addSteelBar(c0[j][0], c0[j][1], c0[j][2], c1[i][0], c1[i][1], c1[i][2], 0.40);
      }
    }

    // 3. Cantilevered steel cable-saddle gantry crossarm, sheave frames & upper bracing head
    const armHalfX = isStation ? topHalfX + 5.8 : topHalfX + 4.2;
    const armHalfZ = topHalfZ + 3.0;
    const saddleY = topY + 0.6;
    const gantryTopY = topY + (isStation ? 7.2 : 4.8);

    // Lower & upper crossarm steel girder beams spanning across the cables
    for (const sz of [-1, 1]) {
      const zPos = centerZ + sz * (topHalfZ + 0.8);
      _addSteelBar(centerX - armHalfX, saddleY, zPos, centerX + armHalfX, saddleY, zPos, 0.72);
      _addSteelBar(centerX - armHalfX * 0.88, gantryTopY, zPos, centerX + armHalfX * 0.88, gantryTopY, zPos, 0.56);
      // Diagonal knee-brace struts supporting the cantilevered cable-saddle arms
      _addSteelBar(centerX - topHalfX, topY - 8.0, zPos, centerX - armHalfX, saddleY, zPos, 0.46);
      _addSteelBar(centerX + topHalfX, topY - 8.0, zPos, centerX + armHalfX, saddleY, zPos, 0.46);
      // End vertical portal posts + diagonal top braces
      _addSteelBar(centerX - armHalfX, saddleY, zPos, centerX - armHalfX * 0.88, gantryTopY, zPos, 0.52);
      _addSteelBar(centerX + armHalfX, saddleY, zPos, centerX + armHalfX * 0.88, gantryTopY, zPos, 0.52);
      _addSteelBar(centerX - topHalfX, saddleY, zPos, centerX + topHalfX, gantryTopY, zPos, 0.38);
      _addSteelBar(centerX + topHalfX, saddleY, zPos, centerX - topHalfX, gantryTopY, zPos, 0.38);
    }

    // Cross-ties along Z & twin heavy cable-sheave saddle housings directly at z = RIO_CABLE_Z ± 1.45
    for (const sx of [-1, 0, 1]) {
      const xPos = centerX + sx * (armHalfX * 0.72);
      _addSteelBar(xPos, saddleY, centerZ - armHalfZ, xPos, saddleY, centerZ + armHalfZ, 0.52);
      _addSteelBar(xPos, gantryTopY, centerZ - topHalfZ - 0.8, xPos, gantryTopY, centerZ + topHalfZ + 0.8, 0.44);
    }

    // Twin grooved steel cable-sheave roller shoes riding directly under the suspension cables
    for (const czOff of [-1.45, 1.45, 0]) {
      const shoe = new THREE.BoxGeometry(isStation ? 7.6 : 6.4, 1.35, 0.95);
      shoe.translate(centerX + (isStation ? -2.2 : 1.6), topY + (czOff === 0 ? 1.55 : 0.25), centerZ + czOff);
      steelParts.push(shoe);
    }

    // Right Urca Cable Station cantilevered steel walkway & truss roof frame
    if (isStation) {
      const deckBeam = new THREE.BoxGeometry(13.5, 1.1, 14.2);
      deckBeam.translate(centerX + 2.0, topY - 2.4, centerZ);
      steelParts.push(deckBeam);
      const roofCanopy = new THREE.BoxGeometry(14.0, 0.85, 14.8);
      roofCanopy.translate(centerX + 2.0, gantryTopY + 1.2, centerZ);
      steelParts.push(roofCanopy);
    }
  };

  const leftGroundY = _sampleTerrainHeight(course, leftTowerX - 2.2, RIO_CABLE_Z);
  const rightGroundY = _sampleTerrainHeight(course, rightTowerX + 3.5, RIO_CABLE_Z);

  _addLatticePylon({
    centerX: leftTowerX - 2.2,
    centerZ: RIO_CABLE_Z,
    groundY: leftGroundY,
    pedTopY: Math.min(towerTopY - 108, Math.max(leftGroundY + 26, 62)),
    topY: towerTopY,
    baseHalfX: 5.4,
    baseHalfZ: 4.8,
    topHalfX: 2.3,
    topHalfZ: 2.8,
    bays: 11,
    isStation: false,
  });

  _addLatticePylon({
    centerX: rightTowerX + 3.8,
    centerZ: RIO_CABLE_Z,
    groundY: rightGroundY,
    pedTopY: Math.min(towerTopY - 98, Math.max(rightGroundY + 32, 74)),
    topY: towerTopY,
    baseHalfX: 6.4,
    baseHalfZ: 6.0,
    topHalfX: 3.1,
    topHalfZ: 3.6,
    bays: 10,
    isStation: true,
  });

  const steelTrussMat = new THREE.MeshStandardMaterial({
    color: 0x2a313c, // Dark weathered structural steel lattice frame!
    roughness: 0.54,
    metalness: 0.68,
  });
  const steelTowersMesh = new THREE.Mesh(_mergeBufferGeometries(steelParts), steelTrussMat);
  steelTowersMesh.castShadow = true;
  steelTowersMesh.receiveShadow = true;
  worldGroup.add(steelTowersMesh);

  const concretePedMat = new THREE.MeshStandardMaterial({
    color: 0x767874, // Raw weathered reinforced concrete pedestal!
    roughness: 0.90,
    metalness: 0.05,
  });
  const concretePedsMesh = new THREE.Mesh(_mergeBufferGeometries(concreteParts), concretePedMat);
  concretePedsMesh.castShadow = true;
  concretePedsMesh.receiveShadow = true;
  worldGroup.add(concretePedsMesh);

  // 3c. Sleek Sunlit Glass-and-White Bondinho Cable Car Cabin (2 draw calls inside animated Group!)
  const cableCarGroup = new THREE.Group();

  // White sunlit aluminum roof, lower hull, suspension hanger arm & top bogie trolley
  const hullParts = [];
  const bogie = new THREE.BoxGeometry(6.4, 1.35, 3.6);
  bogie.translate(0, 0.3, 0);
  hullParts.push(bogie);
  const armL = new THREE.BoxGeometry(0.65, 4.2, 0.65);
  armL.translate(-2.0, -1.9, 0);
  hullParts.push(armL);
  const armR = new THREE.BoxGeometry(0.65, 4.2, 0.65);
  armR.translate(2.0, -1.9, 0);
  hullParts.push(armR);
  const roofCap = new THREE.BoxGeometry(9.6, 0.72, 5.8);
  roofCap.translate(0, -3.7, 0);
  hullParts.push(roofCap);
  const lowerHull = new THREE.BoxGeometry(9.4, 1.45, 5.6);
  lowerHull.translate(0, -7.25, 0);
  hullParts.push(lowerHull);
  // Subtle IMPOSSIBLE® Royal Blue trim accent band (zero red!)
  const hullMesh = new THREE.Mesh(
    _mergeBufferGeometries(hullParts),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.35 })
  );
  hullMesh.castShadow = true;
  cableCarGroup.add(hullMesh);

  // Panoramic sunlit reflective glass cabin + subtle warm interior glow
  const glassParts = [];
  const glassBox = new THREE.BoxGeometry(9.1, 2.8, 5.3);
  glassBox.translate(0, -5.3, 0);
  glassParts.push(glassBox);
  const glassMesh = new THREE.Mesh(
    _mergeBufferGeometries(glassParts),
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0xffd29e,
      emissiveIntensity: 0.34,
      roughness: 0.12,
      metalness: 0.78,
      transparent: true,
      opacity: 0.86,
    })
  );
  cableCarGroup.add(glassMesh);

  const updateBondinho = (_dt, timeSec) => {
    const phase = timeSec * 0.28;
    const u = Math.sin(phase) * 0.68; // Smoothly glides back & forth across the central gorge!
    const x = cxCable + u * RIO_CABLE_HALF_SPAN;
    const y = RIO_CABLE_BASE_Y + u * u * RIO_CABLE_SAG;
    cableCarGroup.position.set(x, y, RIO_CABLE_Z);
    // Gentle authentic pendulum sway as it accelerates/decelerates along the catenary
    cableCarGroup.rotation.z = Math.cos(phase) * 0.045;
    _rioCableCarState.x = x;
    _rioCableCarState.y = y - 5.4;
    _rioCableCarState.z = RIO_CABLE_Z;
    _rioCableCarState.initialized = true;
  };
  updateBondinho(0, 0.35); // Start gracefully slightly off-center for dramatic opening sightline!
  worldGroup.add(cableCarGroup);

  if (Array.isArray(wb.customUpdaters)) {
    wb.customUpdaters.push(updateBondinho);
  }

  // 4. HERO LANDMARK — Shimmering Guanabara Bay Turquoise Ocean + Surf Foam (1 draw call!)
  const bayOcean = _createGuanabaraBayOcean(wb, course);
  worldGroup.add(bayOcean);

  // 5. HERO LANDMARK — Curved Golden Copacabana Sand Beach + Wave-Mosaic Promenade (2 draw calls!)
  const beachMesh = _createCopacabanaBeach(course);
  worldGroup.add(beachMesh);

  const promenadeMesh = _createCopacabanaPromenade(course);
  worldGroup.add(promenadeMesh);

  // 6. Instanced Tropical Atlantic Rainforest Canopy (1 InstancedMesh draw call!)
  const rainforestInst = _createTropicalRainforestCanopy(wb, course);
  worldGroup.add(rainforestInst);

  // 7. Instanced Tropical Coconut Palms lining Copacabana Beach (2 InstancedMesh draw calls!)
  const [palmTrunks, palmCrowns] = _createCopacabanaPalms(course);
  worldGroup.add(palmTrunks, palmCrowns);

  void archBounds;
}
