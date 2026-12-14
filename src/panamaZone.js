import * as THREE from 'three';

/**
 * Drop Zone #12 for IMPOSSIBLE®: WINGSUIT
 * - PANAMA CITY, PANAMA · PUNTA PACÍFICA & CINTA COSTERA
 *   Inspired by Brandon Mikesell / IMPOSSIBLE HQ Panama City skyscraper & helicopter wingsuit BASE jumps!
 *
 *   · HERO #1: Top-Floor Penthouse / Rooftop Balcony Launch Deck (z = 0, y = 395m)
 *     Luxury white-and-teal-glass Panama skyscraper rising from y = 4 right up under the jumper,
 *     cantilevered open-air terrace & rooftop helipad deck with side glass balustrades (open front lip!),
 *     painted white circular 'H' helipad markings, concrete rooftop HVAC units, and official IMPOSSIBLE®
 *     Navy/Royal-Blue launch banners (using official split logo via wb._makeLogoCanvasTex).
 *   · HERO #2: 4 Hovering Animated Matte-Black AStar Cinema Helicopters
 *     Sculpted teardrop fuselage, wrap-around tinted cockpit canopy, landing skids, tapered tail boom,
 *     vertical stabilizer fin, nose-mounted gimbal cinema camera pod, spinning 3-blade main rotor +
 *     motion-blur rotor disc (28 rad/s), spinning tail rotor (48 rad/s), hover bobbing & micro-banking,
 *     and blinking crisp white / IMPOSSIBLE® Royal-Blue aviation strobes — all driven via 1 updater!
 *   · HERO #3: Iconic Panama City Skyline
 *     - JW Marriott Sail Tower (former Trump Ocean Club, ~340m) with unmistakable curved billowing
 *       white-ribbed sail facade, recessed coastal teal-glass balcony bands & stepped podium
 *     - F&F Revolution Tower (El Tornillo, ~285m) with 360°-twisting emerald-teal glass diamond slabs
 *       rising from a crisp white podium to a gleaming needle spire
 *     - 42 coastal Panama City high-rises (Financial District left + Punta Pacífica waterfront right)
 *       with sunlit architectural balcony/glass facade textures, PMREM skybox reflections & rooftop 'H' pads
 *   · HERO #4: Cinta Costera Waterfront, Avenida Balboa & Pacific Ocean (Panama Bay)
 *     Multi-lane Avenida Balboa coastal boulevard + inner financial canyon avenue, animated golden-hour
 *     traffic vehicles, lush green palm-lined Cinta Costera waterfront park & white seawall,
 *     non-periodic domain-warped FBM Pacific Ocean shader with golden sun-glitter path (zero sine moiré!),
 *     4 distant Panama Canal container ships anchored in Panama Bay, and clean Bayfront Landing Plaza.
 *
 * Official IMPOSSIBLE® brand palette ONLY (#000000, #FFFFFF, #0D2856 Navy, #2563EB Royal Blue).
 * Zero Impossible Foods red/black branding. Lean batched/instanced rendering (23 added draw calls -> 60 FPS).
 */

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(x, edge0, edge1) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

const SEA_LEVEL = 3.2;
const GROUND_Y = 4.0;
const COURSE_LEN = 1680;

function _panamaCenterX(z) {
  // Sweeping urban coastal canyon curve; guaranteed centerX(0) === 0!
  return Math.sin(z * 0.0027) * 58 - Math.cos(z * 0.0014) * 18 + 18;
}

/**
 * Connected Panama Bay / Cinta Costera coastline X coordinate for a given Z.
 * Pacific Ocean lies seaward (x > coastX) on the right/front Panama Bay side (NEVER on the inland left).
 * Mirrored identically in the Pacific Ocean GLSL shader for exact shallow-water & seawall alignment!
 */
function _getPanamaCoastX(z) {
  const cx = _panamaCenterX(z);
  const p = clamp(-z / COURSE_LEN, 0, 1);
  const s = smoothstep(p, 0.56, 0.94);
  const widthRight = 162 * (1 - s) + 88 * s;
  const bayWave = (Math.sin(z * 0.0038 + 0.6) * 14 + Math.cos(z * 0.0082) * 5) * (1 - smoothstep(p, 0.80, 1.0));
  // Smooth Casco Viejo / Panama Bay shoreline curve south of the Bayfront Landing Plaza (z < -1740)
  const baySweep = smoothstep(-z, 1740, 2320) * 290;
  return cx + widthRight + bayWave - baySweep;
}

export const PANAMA_ORDER = ['panama'];

export const PANAMA_COURSES = {
  panama: {
    id: 'panama',
    name: 'PANAMA CITY',
    country: 'PANAMA',
    subtitle: 'PUNTA PACÍFICA & CINTA COSTERA',
    goldTime: 24.5,
    silverTime: 28.0,
    bronzeTime: 32.5,
    skybox: './skyboxes/panama.jpg',
    cliffTex: 'granite',
    floorTex: 'granite',
    fogColor: 0x9ec4dc,
    fogDensity: 0.00028,
    sunColor: 0xffdfab,
    sunIntensity: 3.45,
    sunPos: new THREE.Vector3(520, 260, -1100),
    hemiSky: 0x6cb8f5,
    hemiGround: 0x2c4257,
    hemiIntensity: 1.15,
    exposure: 1.12,
    courseLength: COURSE_LEN,
    launchPos: new THREE.Vector3(0, 395, 0),
    launchYaw: 0,
    launchPitch: -0.19,
    hasRiver: false,
    riverColor: 0x105b78,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0,
    pineColor: 0x2f6b35,
    skipMeadow: true,
    skipButtresses: true,
    skipLaunchShelf: true,
    flatOuterTerrain: true,
    waterfalls: [],
    arches: [],
    godRays: false,
    godRayColor: 0xffdfab,
    cloudSea: false,
    centerX(z) {
      return _panamaCenterX(z);
    },
    halfWidth() {
      return 640;
    },
    floorY() {
      return GROUND_Y;
    },
    wallHeight() {
      return 0;
    },
    ringSpecs: [
      { z: -175,  dx: -12, y: 338, bankHint: 'LEAP PENTHOUSE ROOF!' },
      { z: -365,  dx: 16,  y: 288, bankHint: 'DODGE FILM CHOPPER!' },
      { z: -555,  dx: -18, y: 238, bankHint: 'SKIM SAIL TOWER!' },
      { z: -745,  dx: 18,  y: 192, bankHint: 'THREAD F&F CORKSCREW!' },
      { z: -945,  dx: -16, y: 148, bankHint: 'CARVE AVENIDA BALBOA' },
      { z: -1155, dx: 16,  y: 108, bankHint: 'BUZZ HELICOPTER #2!' },
      { z: -1360, dx: -8,  y: 72,  bankHint: 'CINTA COSTERA SPRINT' },
      { z: -1565, dx: 0,   y: 42,  bankHint: 'FLARE FOR BAYFRONT PAD' },
    ],
  },
};

// ============================================================================
// Self-Contained Geometry Merge & Collision-Safety Helpers
// ============================================================================

/**
 * Merge multiple BufferGeometries cleanly into one non-indexed BufferGeometry.
 * Preserves position, normal, uv, and optional vertex color attributes.
 */
function _mergeBufferGeometries(geos, includeColor = false) {
  const normalized = [];
  let totalVerts = 0;

  for (let i = 0; i < geos.length; i++) {
    const src = geos[i];
    if (!src) continue;
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    totalVerts += g.attributes.position.count;
    normalized.push(g);
    src.dispose();
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = includeColor ? new Float32Array(totalVerts * 3) : null;

  let vOffset = 0;
  for (let i = 0; i < normalized.length; i++) {
    const g = normalized[i];
    const count = g.attributes.position.count;
    positions.set(g.attributes.position.array, vOffset * 3);
    normals.set(g.attributes.normal.array, vOffset * 3);
    if (g.attributes.uv) {
      uvs.set(g.attributes.uv.array, vOffset * 2);
    }
    if (includeColor) {
      if (g.attributes.color) {
        colors.set(g.attributes.color.array, vOffset * 3);
      } else {
        for (let k = 0; k < count * 3; k++) {
          colors[vOffset * 3 + k] = 1.0;
        }
      }
    }
    vOffset += count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (includeColor) {
    out.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  return out;
}

function _tintGeometry(geo, hex) {
  const col = new THREE.Color(hex);
  const count = geo.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

function _tileWallUVs(boxGeo, repX, repY) {
  const uv = boxGeo.attributes.uv;
  const norm = boxGeo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(norm.getY(i)) > 0.55) {
      uv.setXY(i, 0.02, 0.02);
    } else {
      uv.setXY(i, uv.getX(i) * repX, uv.getY(i) * repY);
    }
  }
}

function _aabbHorizDist(px, pz, bx, bz, halfW, halfD) {
  const dx = Math.max(0, Math.abs(px - bx) - halfW);
  const dz = Math.max(0, Math.abs(pz - bz) - halfD);
  return Math.hypot(dx, dz);
}

function _buildFlightPolyline(course) {
  const pts = [{ x: course.launchPos.x, z: course.launchPos.z }];
  for (const r of course.ringSpecs) {
    pts.push({ x: course.centerX(r.z) + r.dx, z: r.z });
  }
  pts.push({ x: course.centerX(-course.courseLength), z: -course.courseLength });
  return pts;
}

function _distToPolyline2D(pts, x, z) {
  let minD = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i].x;
    const az = pts[i].z;
    const bx = pts[i + 1].x;
    const bz = pts[i + 1].z;
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    let t = lenSq > 1e-6 ? ((x - ax) * abx + (z - az) * abz) / lenSq : 0;
    t = clamp(t, 0, 1);
    const px = ax + abx * t;
    const pz = az + abz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < minD) minD = d;
  }
  return minD;
}

function _minAabbDistToRings(course, bx, bz, halfW, halfD) {
  let minD = Infinity;
  for (const r of course.ringSpecs) {
    const rx = course.centerX(r.z) + r.dx;
    const d = _aabbHorizDist(rx, r.z, bx, bz, halfW, halfD);
    if (d < minD) minD = d;
  }
  return minD;
}

// ============================================================================
// Procedural Golden-Hour Architectural & Waterfront Canvas Textures
// ============================================================================

function _getMaxAniso(wb) {
  try {
    return Math.min(8, wb?.renderer?.capabilities?.getMaxAnisotropy?.() || 4);
  } catch {
    return 4;
  }
}

/**
 * Archetype A — Sunlit Panama City coastal luxury condo facade:
 * Crisp sunlit warm-white horizontal concrete balcony slabs (#eef4f8), recessed sky-reflecting
 * teal-blue sliding glass doors (#4a90a8..#7cc2d8), and warm sunset gold specular glints.
 * Uses paired roughnessMap + metalnessMap so white balconies stay bright sunlit concrete while
 * recessed glass doors gleam with golden-hour skybox reflections!
 */
function _createCoastalTowerTextures(wb) {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = size;
  metalCanvas.height = size;
  const mctx = metalCanvas.getContext('2d');

  // Base bright sky-reflecting coastal teal-blue sliding glass
  const glassGrad = ctx.createLinearGradient(0, 0, size, size);
  glassGrad.addColorStop(0.0, '#7cc2d8');
  glassGrad.addColorStop(0.32, '#5ca8be');
  glassGrad.addColorStop(0.66, '#4a90a8');
  glassGrad.addColorStop(1.0, '#6bb5cc');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(0, 0, size, size);

  // Smooth glass baseline roughness (~0.15 -> #262626) & reflective glass metalness (~0.56 -> #8f8f8f)
  rctx.fillStyle = '#262626';
  rctx.fillRect(0, 0, size, size);
  mctx.fillStyle = '#8f8f8f';
  mctx.fillRect(0, 0, size, size);

  const floors = 16;
  const cols = 8;
  const floorH = size / floors;
  const colW = size / cols;

  for (let f = 0; f < floors; f++) {
    const y0 = f * floorH;
    const skyLift = 1.0 - f / floors; // upper floors catch brighter sky & warm golden sun

    // Recessed coastal sliding glass door panes with sky reflections & warm sunset gold glints
    for (let c = 0; c < cols; c++) {
      const x0 = c * colW;
      const h = hash2(c * 3.1 + 1.7, f * 5.3 + 2.9);

      if (h > 0.70) {
        // Warm golden-hour sunset specular glint across glass sliding doors
        ctx.fillStyle = `rgba(255, 232, 184, ${0.34 + (h - 0.70) * 1.15})`;
      } else if (h < 0.20) {
        // Shaded luxury apartment interior recess (clean deep ocean blue, never muddy black)
        ctx.fillStyle = 'rgba(32, 74, 96, 0.44)';
      } else {
        // Luminous sky-reflecting teal-blue glass sheen
        ctx.fillStyle = `rgba(148, 214, 235, ${0.20 + skyLift * 0.18 + h * 0.16})`;
      }
      ctx.fillRect(x0 + 3.5, y0 + 8.5, colW - 7, floorH - 13.5);

      // Subtle vertical sunlit silver-white balcony glass frame / sliding door mullion
      ctx.fillStyle = '#e8f0f6';
      ctx.fillRect(x0, y0 + 7, 3.5, floorH - 8);
      rctx.fillStyle = '#9a9a9a';
      rctx.fillRect(x0, y0 + 7, 3.5, floorH - 8);
      mctx.fillStyle = '#242424';
      mctx.fillRect(x0, y0 + 7, 3.5, floorH - 8);
    }

    // Crisp sunlit warm-white horizontal concrete balcony floor slab (#eef4f8)
    ctx.fillStyle = '#eef4f8';
    ctx.fillRect(0, y0, size, 8.0);
    // Warm sunlit top highlight edge on slab
    ctx.fillStyle = '#fafcfd';
    ctx.fillRect(0, y0, size, 2.2);
    // Subtle architectural underside shadow lip beneath balcony overhang for crisp 3D depth
    ctx.fillStyle = 'rgba(36, 72, 94, 0.34)';
    ctx.fillRect(0, y0 + 8.0, size, 2.4);

    // Frosted sky-tinted glass balcony railing & crisp white handrail
    ctx.fillStyle = 'rgba(208, 238, 248, 0.44)';
    ctx.fillRect(0, y0 + floorH - 6.5, size, 5.5);
    ctx.fillStyle = '#f2f6fa';
    ctx.fillRect(0, y0 + floorH - 7.5, size, 1.8);

    // Matte dielectric concrete balcony slab (roughness ~0.78 -> #c8c8c8, metalness ~0.04 -> #0a0a0a)
    rctx.fillStyle = '#c8c8c8';
    rctx.fillRect(0, y0, size, 8.5);
    mctx.fillStyle = '#0a0a0a';
    mctx.fillRect(0, y0, size, 8.5);
    mctx.fillStyle = '#2a2a2a';
    mctx.fillRect(0, y0 + floorH - 7.5, size, 7.5);
  }

  // Clean sunlit warm concrete band at canvas bottom (v ~ 0.02) so building rooftops sample crisp white concrete
  ctx.fillStyle = '#e6ecf0';
  ctx.fillRect(0, size - 14, size, 14);
  rctx.fillStyle = '#d0d0d0';
  rctx.fillRect(0, size - 14, size, 14);
  mctx.fillStyle = '#0a0a0a';
  mctx.fillRect(0, size - 14, size, 14);

  const aniso = _getMaxAniso(wb);
  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = aniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = aniso;

  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.colorSpace = THREE.NoColorSpace;
  metalnessMap.wrapS = THREE.RepeatWrapping;
  metalnessMap.wrapT = THREE.RepeatWrapping;
  metalnessMap.anisotropy = aniso;

  return { map, roughnessMap, metalnessMap };
}

/**
 * Archetype B — Gleaming blue-green glass corporate skyscrapers & F&F Revolution Tower (El Tornillo):
 * Crisp reflective cyan-emerald curtain-wall glass panels (#2e7d92..#64b8cc), bright silver-white
 * aluminum mullions, and warm golden sky reflections on upper floors!
 */
function _createEmeraldGlassTexture(wb) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Luminous reflective cyan-emerald curtain-wall glass gradient (#2e7d92..#64b8cc)
  const grad = ctx.createLinearGradient(0, 0, size * 0.65, size);
  grad.addColorStop(0.0, '#64b8cc');
  grad.addColorStop(0.28, '#4ba5ba');
  grad.addColorStop(0.56, '#3991a6');
  grad.addColorStop(0.82, '#2e7d92');
  grad.addColorStop(1.0, '#3c8ea3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Warm golden-hour sky reflection wash across upper curtain-wall floors (top of canvas = upper floors)
  const skyWash = ctx.createLinearGradient(0, 0, 0, size * 0.48);
  skyWash.addColorStop(0.0, 'rgba(255, 232, 180, 0.42)');
  skyWash.addColorStop(0.45, 'rgba(255, 224, 168, 0.20)');
  skyWash.addColorStop(1.0, 'rgba(255, 224, 168, 0.0)');
  ctx.fillStyle = skyWash;
  ctx.fillRect(0, 0, size, size * 0.48);

  const rows = 18;
  const cols = 10;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    const isUpper = r < rows * 0.45;

    for (let c = 0; c < cols; c++) {
      const x0 = c * cw;
      const h = hash2(c * 4.7 + 0.9, r * 6.1 + 3.3);
      if (isUpper && h > 0.56) {
        // Warm golden sky reflection panels on upper stories
        ctx.fillStyle = `rgba(255, 238, 198, ${0.26 + (h - 0.56) * 0.72})`;
        ctx.fillRect(x0 + 2.5, y0 + 5.5, cw - 5, rh - 7.5);
      } else if (h > 0.68) {
        // Bright sunlit cyan-silver specular glass catch
        ctx.fillStyle = `rgba(176, 234, 246, ${0.24 + (h - 0.68) * 0.65})`;
        ctx.fillRect(x0 + 2.5, y0 + 5.5, cw - 5, rh - 7.5);
      } else if (h < 0.22) {
        // Subtle architectural curtain-wall depth variation (clean deep teal, never muddy)
        ctx.fillStyle = 'rgba(22, 68, 84, 0.34)';
        ctx.fillRect(x0 + 2.5, y0 + 5.5, cw - 5, rh - 7.5);
      }

      // Crisp bright silver-white vertical aluminum curtain-wall mullion
      ctx.fillStyle = 'rgba(232, 245, 250, 0.82)';
      ctx.fillRect(x0, y0, 2.6, rh);
    }

    // Sleek teal-blue floor spandrel + bright silver-white aluminum horizontal transom
    ctx.fillStyle = 'rgba(30, 82, 98, 0.44)';
    ctx.fillRect(0, y0, size, 4.0);
    ctx.fillStyle = 'rgba(238, 248, 252, 0.88)';
    ctx.fillRect(0, y0 + 4.0, size, 2.0);
  }

  // Clean silver-grey concrete rooftop sample strip at canvas bottom (v ~ 0.02)
  ctx.fillStyle = '#dce6ec';
  ctx.fillRect(0, size - 12, size, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = _getMaxAniso(wb);
  return tex;
}

/**
 * Iconic JW Marriott Sail Tower facade: bright crisp sunlit warm-white horizontal oceanfront balcony
 * slabs & fins framing recessed sky-reflecting teal-blue floor-to-ceiling glass bays.
 */
function _createSailFacadeTexture(wb) {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = size;
  metalCanvas.height = size;
  const mctx = metalCanvas.getContext('2d');

  // Bright coastal sky-reflecting teal-blue glass backing
  const bgGrad = ctx.createLinearGradient(0, 0, size, size);
  bgGrad.addColorStop(0.0, '#6bb8cf');
  bgGrad.addColorStop(0.5, '#4b94ac');
  bgGrad.addColorStop(1.0, '#64aec4');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#282828';
  rctx.fillRect(0, 0, size, size);
  mctx.fillStyle = '#888888';
  mctx.fillRect(0, 0, size, size);

  const floors = 22;
  const bays = 12;
  const fh = size / floors;
  const bw = size / bays;

  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;
    for (let b = 0; b < bays; b++) {
      const x0 = b * bw;
      const h = hash2(b * 2.9, f * 7.3);
      ctx.fillStyle = h > 0.68
        ? 'rgba(255, 236, 194, 0.42)'
        : h < 0.22
          ? 'rgba(28, 72, 92, 0.42)'
          : 'rgba(130, 206, 228, 0.36)';
      ctx.fillRect(x0 + 4.5, y0 + 8.5, bw - 9, fh - 9.5);

      // Crisp warm-white vertical balcony partition fin
      ctx.fillStyle = '#f2f7fa';
      ctx.fillRect(x0, y0 + 6, 4.8, fh - 6);
      rctx.fillStyle = '#c4c4c4';
      rctx.fillRect(x0, y0 + 6, 4.8, fh - 6);
      mctx.fillStyle = '#0c0c0c';
      mctx.fillRect(x0, y0 + 6, 4.8, fh - 6);
    }

    // Thick gleaming sunlit warm-white horizontal curved balcony louver (#f5f9fc)
    ctx.fillStyle = '#f5f9fc';
    ctx.fillRect(0, y0, size, 9.0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, y0, size, 2.5);
    ctx.fillStyle = 'rgba(34, 68, 88, 0.30)';
    ctx.fillRect(0, y0 + 9.0, size, 2.2);

    rctx.fillStyle = '#c4c4c4';
    rctx.fillRect(0, y0, size, 9.2);
    mctx.fillStyle = '#0a0a0a';
    mctx.fillRect(0, y0, size, 9.2);
  }

  const aniso = _getMaxAniso(wb);
  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = aniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = aniso;

  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.colorSpace = THREE.NoColorSpace;
  metalnessMap.wrapS = THREE.RepeatWrapping;
  metalnessMap.wrapT = THREE.RepeatWrapping;
  metalnessMap.anisotropy = aniso;

  return { map, roughnessMap, metalnessMap };
}

/**
 * Procedural architectural poured concrete-tile & brushed expansion-joint texture (512x512)
 * for the cantilevered penthouse launch rooftop deck (roughness: 0.78).
 */
function _createPenthouseDeckTexture(wb) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm sunlit architectural poured concrete base
  ctx.fillStyle = '#d8dee4';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const tileSz = size / tiles;

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const x0 = tx * tileSz;
      const y0 = ty * tileSz;
      const tone = (hash2(tx * 3.7 + 1.1, ty * 5.3 + 2.7) - 0.5) * 14;
      const r = clamp(Math.round(218 + tone), 196, 236);
      const g = clamp(Math.round(223 + tone), 202, 240);
      const b = clamp(Math.round(229 + tone * 0.9), 208, 244);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x0 + 2, y0 + 2, tileSz - 4, tileSz - 4);

      // Subtle brushed broom-finish concrete streaks across each paver
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let s = 6; s < tileSz - 6; s += 5) {
        const wOff = (hash2(tx * 11 + s, ty * 7.1) - 0.5) * 12;
        ctx.fillRect(x0 + 4, y0 + s, tileSz - 8 + wOff * 0.2, 1.5);
      }

      // Fine mineral concrete aggregate speckle
      for (let k = 0; k < 28; k++) {
        const sx = x0 + 5 + hash2(tx * 31 + k, ty * 17 + 0.5) * (tileSz - 10);
        const sy = y0 + 5 + hash2(tx * 19 + 0.3, ty * 29 + k) * (tileSz - 10);
        const bright = hash2(k, tx + ty * 4) > 0.5;
        ctx.fillStyle = bright ? 'rgba(250, 252, 255, 0.24)' : 'rgba(112, 124, 138, 0.18)';
        ctx.fillRect(sx, sy, 2.2, 2.2);
      }
    }
  }

  // Crisp brushed recessed concrete expansion joints with subtle sunlit bevel edges
  for (let i = 0; i <= tiles; i++) {
    const p = i * tileSz;
    // Recessed joint shadow groove
    ctx.fillStyle = 'rgba(98, 110, 124, 0.56)';
    ctx.fillRect(p - 1.5, 0, 3.0, size);
    ctx.fillRect(0, p - 1.5, size, 3.0);
    // Sunlit bevel highlight lip adjacent to expansion joint
    ctx.fillStyle = 'rgba(248, 252, 255, 0.65)';
    ctx.fillRect(p + 1.5, 0, 1.8, size);
    ctx.fillRect(0, p + 1.5, size, 1.8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = _getMaxAniso(wb);
  return tex;
}

/**
 * Rich procedural 512x512 Panama City urban city-block & palm-lined avenue ground texture:
 * Crisp warm charcoal asphalt avenues, sunlit sidewalks, architectural building footprints,
 * lush tropical green park blocks, palm canopies & golden-hour directional cast shadows!
 */
function _createUrbanCityBlockTexture(wb) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm sunlit urban concrete/terracotta Panama city base (never cold flat grey!)
  ctx.fillStyle = '#b4b1a8';
  ctx.fillRect(0, 0, size, size);

  const grid = 4; // 4x4 city blocks per 512x512 tile (~170m world tile -> ~42m realistic Panama blocks!)
  const cell = size / grid;
  const roadW = 22;

  // 1. Paint diverse Panama City urban blocks inside each grid cell
  const roofPalette = ['#d8d4c8', '#cfd5db', '#c8beb0', '#dfe2e5', '#b8c4cc', '#d4c9b8'];
  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const x0 = gx * cell + roadW * 0.5 + 4;
      const y0 = gy * cell + roadW * 0.5 + 4;
      const bw = cell - roadW - 8;
      const bh = cell - roadW - 8;
      const h = hash2(gx * 5.7 + 1.3, gy * 8.9 + 2.1);

      // Sunlit warm concrete sidewalk border around block
      ctx.fillStyle = '#ccc8be';
      ctx.fillRect(x0 - 3, y0 - 3, bw + 6, bh + 6);

      // ~28% tropical urban park blocks (Parque Urracá / Bella Vista green plazas!)
      if (h < 0.28) {
        ctx.fillStyle = '#488c42';
        ctx.fillRect(x0, y0, bw, bh);
        // Inner lush lawn & diagonal pale stone walkway
        ctx.fillStyle = '#579c4c';
        ctx.fillRect(x0 + 6, y0 + 6, bw - 12, bh - 12);
        ctx.strokeStyle = '#d9d5c8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x0, y0 + bh * 0.5);
        ctx.lineTo(x0 + bw, y0 + bh * 0.5);
        ctx.moveTo(x0 + bw * 0.5, y0);
        ctx.lineTo(x0 + bw * 0.5, y0 + bh);
        ctx.stroke();
        // Tropical park tree clusters with warm golden-hour cast shadows
        for (let t = 0; t < 7; t++) {
          const tx = x0 + 10 + hash2(gx * 17 + t, gy * 13) * (bw - 20);
          const ty = y0 + 10 + hash2(gx * 23, gy * 19 + t) * (bh - 20);
          const tr = 6 + hash2(t, gx + gy * 4) * 5;
          ctx.fillStyle = 'rgba(24, 48, 32, 0.35)';
          ctx.beginPath();
          ctx.arc(tx - 4, ty + 3, tr, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = t % 2 === 0 ? '#367536' : '#4f9645';
          ctx.beginPath();
          ctx.arc(tx, ty, tr, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Urban building block with sunlit courtyard/paving & 2–4 architectural building footprints + cast shadows
        ctx.fillStyle = '#9fa3a6';
        ctx.fillRect(x0, y0, bw, bh);

        const subCols = 2;
        const subRows = 2;
        const sw = (bw - 8) / subCols;
        const sh = (bh - 8) / subRows;
        for (let sr = 0; sr < subRows; sr++) {
          for (let sc = 0; sc < subCols; sc++) {
            const shash = hash2(gx * 11 + sc * 3.1, gy * 13 + sr * 5.7);
            const padX = 3 + shash * 4;
            const padY = 3 + hash2(sc, sr + gx * 2) * 4;
            const bx = x0 + 4 + sc * sw + padX * 0.5;
            const by = y0 + 4 + sr * sh + padY * 0.5;
            const w = Math.max(12, sw - padX);
            const d = Math.max(12, sh - padY);

            // Golden-hour cast shadow angled west/southwest away from eastern sun (+X, -Z)
            ctx.fillStyle = 'rgba(28, 38, 50, 0.38)';
            ctx.fillRect(bx - 6, by + 4, w, d);

            // Architectural rooftop footprint (warm concrete / sunlit terracotta-cream / coastal glass atrium)
            const colIdx = Math.floor(shash * roofPalette.length) % roofPalette.length;
            ctx.fillStyle = roofPalette[colIdx];
            ctx.fillRect(bx, by, w, d);

            // Sunlit eastern parapet highlight & rooftop mechanical penthouse inset
            ctx.fillStyle = 'rgba(255, 250, 238, 0.45)';
            ctx.fillRect(bx + w - 2.5, by, 2.5, d);
            ctx.fillStyle = 'rgba(92, 108, 122, 0.32)';
            ctx.fillRect(bx + w * 0.24, by + d * 0.24, w * 0.46, d * 0.44);
          }
        }
      }
    }
  }

  // 2. Crisp warm charcoal asphalt avenues & cross-streets
  for (let i = 0; i <= grid; i++) {
    const p = i * cell;
    const isBoulevard = i % 2 === 0;
    const rw = isBoulevard ? roadW + 4 : roadW - 4;

    ctx.fillStyle = '#333a42';
    ctx.fillRect(p - rw * 0.5, 0, rw, size);
    ctx.fillRect(0, p - rw * 0.5, size, rw);

    // Subtle sunlit lane dashes along avenues
    ctx.fillStyle = 'rgba(238, 240, 242, 0.48)';
    for (let d = 8; d < size; d += 24) {
      ctx.fillRect(p - 1, d, 2, 11);
      ctx.fillRect(d, p - 1, 11, 2);
    }

    // Palm-lined boulevard green median dots along major avenues!
    if (isBoulevard) {
      for (let d = 18; d < size; d += 32) {
        if (Math.abs((d % cell) - 0) < 16 || Math.abs((d % cell) - cell) < 16) continue;
        ctx.fillStyle = '#3e843c';
        ctx.beginPath();
        ctx.arc(p, d, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(d, p, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = _getMaxAniso(wb);
  return tex;
}

/**
 * Concrete rooftop helipad texture with crisp white circular 'H' marking & IMPOSSIBLE® Navy/Royal-Blue accents.
 */
function _createHelipadTexture(wb) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Sunlit poured concrete deck
  ctx.fillStyle = '#bfc5cc';
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural concrete expansion grid
  ctx.strokeStyle = 'rgba(68, 78, 92, 0.22)';
  ctx.lineWidth = 3;
  for (let i = 64; i < size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Outer IMPOSSIBLE® Navy concrete border & Royal-Blue corner safety chevrons
  ctx.strokeStyle = '#0D2856';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 10;
  const cLen = 58;
  const corners = [
    [34, 34, 1, 1],
    [size - 34, 34, -1, 1],
    [34, size - 34, 1, -1],
    [size - 34, size - 34, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * cLen, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * cLen);
    ctx.stroke();
  }

  // Circular helipad landing apron (soft navy tint) + crisp white circle
  const mid = size * 0.5;
  ctx.fillStyle = 'rgba(13, 40, 86, 0.16)';
  ctx.beginPath();
  ctx.arc(mid, mid, 168, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(mid, mid, 168, 0, Math.PI * 2);
  ctx.stroke();

  // Bold white 'H' helipad center marking
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(mid - 74, mid - 98, 32, 196);
  ctx.fillRect(mid + 42, mid - 98, 32, 196);
  ctx.fillRect(mid - 56, mid - 18, 112, 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = _getMaxAniso(wb);
  return tex;
}

/**
 * Crisp multi-lane Avenida Balboa coastal asphalt texture with white lane stripes & center divider.
 */
function _createRoadAsphaltTexture(wb) {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Sunlit charcoal coastal tarmac
  ctx.fillStyle = '#252c35';
  ctx.fillRect(0, 0, w, h);

  // Subtle tire-wear longitudinal polish bands
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  [36, 86, 170, 220].forEach((lx) => {
    ctx.fillRect(lx - 14, 0, 28, h);
  });

  // Outer crisp white concrete curb edges
  ctx.fillStyle = '#dde4ec';
  ctx.fillRect(0, 0, 9, h);
  ctx.fillRect(w - 9, 0, 9, h);

  // Center raised concrete median island strip
  ctx.fillStyle = '#9aa6b4';
  ctx.fillRect(w * 0.5 - 8, 0, 16, h);
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(w * 0.5 - 9, 0, 2.5, h);
  ctx.fillRect(w * 0.5 + 6.5, 0, 2.5, h);

  // Dashed crisp white lane dividers (2 lanes per direction)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  for (let y = 16; y < h; y += 64) {
    ctx.fillRect(w * 0.25 - 2.5, y, 5, 32);
    ctx.fillRect(w * 0.75 - 2.5, y, 5, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 52);
  tex.anisotropy = _getMaxAniso(wb);
  return tex;
}

/**
 * Radial motion-blur rotor disc texture for spinning AStar main helicopter blades.
 */
function _createRotorBlurTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const mid = size * 0.5;

  const grad = ctx.createRadialGradient(mid, mid, 10, mid, mid, mid - 2);
  grad.addColorStop(0.0, 'rgba(18, 24, 34, 0.45)');
  grad.addColorStop(0.18, 'rgba(30, 38, 52, 0.16)');
  grad.addColorStop(0.76, 'rgba(24, 34, 48, 0.22)');
  grad.addColorStop(0.92, 'rgba(235, 245, 255, 0.34)'); // crisp swept white tip-band glint!
  grad.addColorStop(1.0, 'rgba(235, 245, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(mid, mid, mid - 2, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// Architectural Skyscraper & Landmark Geometry Builders
// ============================================================================

/**
 * Sculpted JW Marriott Sail Tower (former Trump Ocean Club) widened & angled billowing curved sail
 * + layered 3D horizontal white oceanfront balcony collars, sweeping white concrete arch ribs & podium!
 */
function _buildSailTowerGeometries(x, z, totalH, whiteParts, sailYaw = -0.94) {
  const podiumH = 32;
  const sailH = totalH - podiumH;
  const segY = 24;
  const segU = 20; // around perimeter

  const calcSailProfile = (t) => {
    const sailArc = Math.sin(t * Math.PI * 0.84 + 0.20);
    const halfDepthZ = (17.5 + 19.5 * Math.pow(sailArc, 0.72)) * (1 - Math.pow(t, 2.9) * 0.48);
    const centerZShift = Math.sin(t * Math.PI) * 6.5;
    const halfWidthX = 13.0 - t * 3.2 + Math.sin(t * Math.PI) * 4.2;
    return { halfDepthZ, centerZShift, halfWidthX };
  };

  // Curved billowing sail shaft built in local space then rotated by sailYaw & translated to (x, 0, z)
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const t = iy / segY;
    const y = GROUND_Y + podiumH + t * sailH;
    const { halfDepthZ, centerZShift, halfWidthX } = calcSailProfile(t);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const ang = u * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Slight teardrop sharpening on leading/trailing edges for crisp sculptural sail silhouette
      const sharp = 1.0 - 0.10 * Math.abs(ca * sa);
      const vx = ca * halfWidthX * sharp;
      const vz = centerZShift + sa * halfDepthZ;
      positions.push(vx, y, vz);
      uvs.push(u * 5.2, t * 8.2);
    }
  }

  const ringStride = segU + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iy * ringStride + iu;
      const b = a + 1;
      const c = a + ringStride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Flat top cap closing the sail crest
  const topCenterIdx = positions.length / 3;
  const topY = GROUND_Y + totalH;
  positions.push(0, topY, 0);
  uvs.push(0.5, 1.0);
  const lastRow = segY * ringStride;
  for (let iu = 0; iu < segU; iu++) {
    indices.push(topCenterIdx, lastRow + iu + 1, lastRow + iu);
  }

  const sailCoreGeo = new THREE.BufferGeometry();
  sailCoreGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sailCoreGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sailCoreGeo.setIndex(indices);
  sailCoreGeo.rotateY(sailYaw);
  sailCoreGeo.translate(x, 0, z);
  sailCoreGeo.computeVertexNormals();

  const pushSailWhite = (geo, hex) => {
    geo.rotateY(sailYaw);
    geo.translate(x, 0, z);
    whiteParts.push(_tintGeometry(geo, hex));
  };

  // Sweeping bold white concrete architectural sail arch ribs hugging the front (-Z) & rear (+Z) edges
  // and arching cleanly over the crown (added to shared whiteParts -> 0 extra draw calls!)
  const archSegs = 22;
  for (const zSign of [-1, 1]) {
    for (let s = 0; s < archSegs; s++) {
      const t0 = s / archSegs;
      const t1 = (s + 1) / archSegs;
      const tm = (t0 + t1) * 0.5;
      const y0 = GROUND_Y + podiumH + t0 * sailH;
      const y1 = GROUND_Y + podiumH + t1 * sailH;

      const p0 = calcSailProfile(t0);
      const p1 = calcSailProfile(t1);
      const pm = calcSailProfile(tm);
      const z0 = p0.centerZShift + zSign * (p0.halfDepthZ + 1.6);
      const z1 = p1.centerZShift + zSign * (p1.halfDepthZ + 1.6);
      const segLen = Math.hypot(y1 - y0, z1 - z0) + 1.8;
      const pitch = Math.atan2(z1 - z0, y1 - y0);
      const ribW = pm.halfWidthX * 1.62;

      const rib = new THREE.BoxGeometry(ribW, segLen, 5.4);
      rib.rotateX(pitch);
      rib.translate(0, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      pushSailWhite(rib, 0xfafcfd);
    }
  }

  // Layered 3D horizontal white oceanfront balcony belt ledges wrapping around the billowing sail!
  for (let b = 1; b <= 13; b++) {
    const t = b / 14;
    const y = GROUND_Y + podiumH + t * sailH;
    const { halfDepthZ, centerZShift, halfWidthX } = calcSailProfile(t);
    const belt = new THREE.CylinderGeometry(1, 1, 1.35, 16, 1, false);
    belt.scale(halfWidthX + 0.9, 1, halfDepthZ + 0.6);
    belt.translate(0, y, centerZShift);
    pushSailWhite(belt, 0xf2f7fa);
  }

  // Sweeping arched crown cap bridging the two white sail ribs at the very top!
  const topProf = calcSailProfile(1.0);
  const crownBridge = new THREE.BoxGeometry(topProf.halfWidthX * 1.55, 9.5, topProf.halfDepthZ * 2.25);
  crownBridge.translate(0, GROUND_Y + totalH + 2.6, topProf.centerZShift);
  pushSailWhite(crownBridge, 0xffffff);

  // Stepped luxury white coastal podium base + cantilevered waterfront deck
  const pod1 = new THREE.BoxGeometry(44, 18, 64);
  pod1.translate(0, GROUND_Y + 9, 2);
  pushSailWhite(pod1, 0xf0f5f8);

  const pod2 = new THREE.BoxGeometry(36, 14, 56);
  pod2.translate(0, GROUND_Y + 25, 1);
  pushSailWhite(pod2, 0xf8fafc);

  return sailCoreGeo;
}

/**
 * Iconic F&F Revolution Tower (El Tornillo) — 52-story 360°-twisting emerald-cyan glass corkscrew
 * composed of 26 rotated stepped diamond floor slabs with bright white chamfered floor-slab edges,
 * crisp white commercial podium & gleaming architectural needle spire!
 */
function _buildFFRevolutionGeometries(x, z, totalH, whiteParts) {
  const podiumH = 32;
  const spireH = 42;
  const shaftH = totalH - podiumH - spireH;
  const slabCount = 26;
  const slabH = shaftH / slabCount;

  const glassSlabs = [];
  for (let i = 0; i < slabCount; i++) {
    const t = i / (slabCount - 1);
    const y = GROUND_Y + podiumH + (i + 0.5) * slabH;
    // Bold twisted diamond corners tapering gracefully near the upper crown
    const size = 28.5 * (1.0 - Math.pow(t, 2.2) * 0.22);
    const rotY = t * Math.PI * 2.0; // Full unmistakable 360° corkscrew!

    const slab = new THREE.BoxGeometry(size, slabH * 0.92, size);
    _tileWallUVs(slab, 1.5, 0.34);
    slab.rotateY(rotY);
    slab.translate(x, y, z);
    glassSlabs.push(slab);

    // Crisp bright white chamfered floor-slab cornice collar on EVERY floor to make the spiral gleam!
    const collar = new THREE.BoxGeometry(size + 1.25, 1.15, size + 1.25);
    collar.rotateY(rotY);
    collar.translate(x, y - slabH * 0.46, z);
    whiteParts.push(_tintGeometry(collar, 0xf5fafc));
  }

  // Crisp white commercial podium base (matching reference photo!)
  const podBase = new THREE.BoxGeometry(38, podiumH, 38);
  podBase.translate(x, GROUND_Y + podiumH * 0.5, z);
  whiteParts.push(_tintGeometry(podBase, 0xf4f8fa));

  // Decorative white cornice collar atop podium
  const podLip = new THREE.BoxGeometry(40, 2.4, 40);
  podLip.translate(x, GROUND_Y + podiumH + 0.6, z);
  whiteParts.push(_tintGeometry(podLip, 0xffffff));

  // Gleaming white/silver architectural needle spire capping the corkscrew!
  const spireBase = new THREE.CylinderGeometry(3.8, 10.2, 14, 4);
  spireBase.rotateY(Math.PI * 0.25);
  spireBase.translate(x, GROUND_Y + podiumH + shaftH + 7, z);
  whiteParts.push(_tintGeometry(spireBase, 0xf8fafc));

  const spireNeedle = new THREE.CylinderGeometry(0.28, 3.6, spireH - 12, 8);
  spireNeedle.translate(x, GROUND_Y + podiumH + shaftH + 12 + (spireH - 12) * 0.5, z);
  whiteParts.push(_tintGeometry(spireNeedle, 0xffffff));

  return _mergeBufferGeometries(glassSlabs, false);
}

/**
 * 3 Varied Sunlit Coastal Panama City Skyscraper Archetypes (instanced for ultra-lean draw calls!)
 */
function _createPanamaSkyscraperArchetype(archetype, baseH) {
  const parts = [];

  if (archetype === 0) {
    // Coastal White-Balcony Luxury Condo Tower: broad podium + stepped residential tower + penthouse crown
    const podium = new THREE.BoxGeometry(1.10, baseH * 0.14, 1.10);
    podium.translate(0, baseH * 0.07, 0);
    _tileWallUVs(podium, 2.0, 1.2);
    parts.push(podium);

    const lower = new THREE.BoxGeometry(1.0, baseH * 0.58, 0.92);
    lower.translate(0, baseH * 0.43, 0);
    _tileWallUVs(lower, 2.2, 5.2);
    parts.push(lower);

    const upper = new THREE.BoxGeometry(0.80, baseH * 0.28, 0.78);
    upper.translate(0, baseH * 0.86, 0);
    _tileWallUVs(upper, 1.8, 2.6);
    parts.push(upper);
  } else if (archetype === 1) {
    // Sleek Emerald-Glass Financial Skyscraper (chamfered/stepped corporate tower like ref right-center!)
    const main = new THREE.BoxGeometry(0.96, baseH * 0.84, 0.96);
    main.translate(0, baseH * 0.42, 0);
    _tileWallUVs(main, 2.2, 7.6);
    parts.push(main);

    const sideFin = new THREE.BoxGeometry(0.56, baseH * 0.94, 1.06);
    sideFin.translate(0, baseH * 0.47, 0);
    _tileWallUVs(sideFin, 1.4, 8.6);
    parts.push(sideFin);

    const crown = new THREE.BoxGeometry(0.64, baseH * 0.08, 0.64);
    crown.translate(0, baseH * 0.96, 0);
    _tileWallUVs(crown, 1.4, 0.8);
    parts.push(crown);
  } else {
    // Twin-Wing Waterfront High-Rise with Setback Terraces
    const base = new THREE.BoxGeometry(1.06, baseH * 0.52, 0.84);
    base.translate(0, baseH * 0.26, 0);
    _tileWallUVs(base, 2.4, 4.4);
    parts.push(base);

    const wingA = new THREE.BoxGeometry(0.62, baseH * 0.48, 0.96);
    wingA.translate(-0.18, baseH * 0.76, 0);
    _tileWallUVs(wingA, 1.5, 4.0);
    parts.push(wingA);

    const wingB = new THREE.BoxGeometry(0.46, baseH * 0.34, 0.74);
    wingB.translate(0.24, baseH * 0.69, 0.04);
    _tileWallUVs(wingB, 1.2, 3.0);
    parts.push(wingB);
  }

  return _mergeBufferGeometries(parts, false);
}

// ============================================================================
// HERO #1: Top-Floor Penthouse / Rooftop Balcony Launch Deck (z = 0, y = 395m)
// ============================================================================

function _buildPenthouseLaunchTower(wb, course, coastalMat, whiteParts, worldGroup, archBounds, helipadPlacements) {
  const launchY = course.launchPos.y; // 395.0m
  const deckTopY = launchY - 0.92;    // 394.08m — matches jumper boot soles cleanly!

  // 1. Towering Luxury White-and-Teal-Glass Launch Skyscraper rising from y = 4 right up to y = 393.8
  // Centered slightly behind z = 0 (z = +15, depth = 30 -> front facade at z = 0.0!) so jumper dives straight off the front face!
  const shaftH = deckTopY - GROUND_Y - 0.4;
  const shaftParts = [];
  const mainShaft = new THREE.BoxGeometry(28, shaftH, 30);
  mainShaft.translate(0, GROUND_Y + shaftH * 0.5, 15.2);
  _tileWallUVs(mainShaft, 3.2, 16.0);
  shaftParts.push(mainShaft);

  // Stepped luxury lower podium wings framing the launch skyscraper base
  const lowerWing = new THREE.BoxGeometry(38, 120, 36);
  lowerWing.translate(0, GROUND_Y + 60, 17.5);
  _tileWallUVs(lowerWing, 4.2, 5.2);
  shaftParts.push(lowerWing);

  const launchGlassMesh = new THREE.Mesh(_mergeBufferGeometries(shaftParts, false), coastalMat);
  launchGlassMesh.castShadow = true;
  launchGlassMesh.receiveShadow = true;
  worldGroup.add(launchGlassMesh);

  // 2. Textured Cantilevered Rooftop Concrete-Tile & Brushed Expansion-Joint Launch Deck (1 draw call, roughness: 0.78!)
  const tileDeckUVs = (boxGeo, w, d) => {
    const uv = boxGeo.attributes.uv;
    const norm = boxGeo.attributes.normal;
    const repX = w / 6.8;
    const repZ = d / 6.8;
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(norm.getY(i)) > 0.55) {
        uv.setXY(i, uv.getX(i) * repX, uv.getY(i) * repZ);
      } else {
        uv.setXY(i, uv.getX(i) * repX, uv.getY(i) * 0.25);
      }
    }
  };

  const deckParts = [];
  // Cantilevered open-air top-floor terrace / rooftop helipad deck (z = +14.0 to -2.5, width = 16.4m)
  const terraceDeck = new THREE.BoxGeometry(16.4, 1.4, 16.5);
  tileDeckUVs(terraceDeck, 16.4, 16.5);
  terraceDeck.translate(0, deckTopY - 0.7, 5.75);
  deckParts.push(terraceDeck);

  // Rear penthouse roof deck continuing cleanly back over the main skyscraper shaft (z = +14 to +30)
  const rearRoof = new THREE.BoxGeometry(28.6, 1.4, 17.0);
  tileDeckUVs(rearRoof, 28.6, 17.0);
  rearRoof.translate(0, deckTopY - 0.75, 22.0);
  deckParts.push(rearRoof);

  const launchDeckMesh = new THREE.Mesh(
    _mergeBufferGeometries(deckParts, false),
    new THREE.MeshStandardMaterial({
      map: _createPenthouseDeckTexture(wb),
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.9,
    })
  );
  launchDeckMesh.castShadow = true;
  launchDeckMesh.receiveShadow = true;
  worldGroup.add(launchDeckMesh);

  // Cantilevered underside structural concrete beams anchoring the open-air jump lip
  [-6.2, 6.2].forEach((bx) => {
    const beam = new THREE.BoxGeometry(1.6, 3.4, 12.0);
    beam.translate(bx, deckTopY - 2.6, 2.5);
    whiteParts.push(_tintGeometry(beam, 0xe2e8f0));
  });

  // Crisp IMPOSSIBLE® Navy & Royal-Blue takeoff threshold edge strip along open front lip (z = -2.4)
  const navyLip = new THREE.BoxGeometry(16.5, 0.24, 0.65);
  navyLip.translate(0, deckTopY - 0.08, -2.2);
  whiteParts.push(_tintGeometry(navyLip, 0x0d2856));

  const royalLip = new THREE.BoxGeometry(16.54, 0.14, 0.24);
  royalLip.translate(0, deckTopY + 0.02, -2.42);
  whiteParts.push(_tintGeometry(royalLip, 0x2563eb));

  // Bold white horizontal penthouse balcony rings down the launch skyscraper facade
  for (let y = GROUND_Y + 34; y < deckTopY - 10; y += 22) {
    const band = new THREE.BoxGeometry(29.4, 1.5, 31.2);
    band.translate(0, y, 15.2);
    whiteParts.push(_tintGeometry(band, 0xf8fafc));
  }

  // Side balustrade brushed-steel stanchion posts (strictly on left/right sides x = ±7.9; front exit edge 100% OPEN!)
  [-7.95, 7.95].forEach((sx) => {
    const topRail = new THREE.BoxGeometry(0.16, 0.12, 15.8);
    topRail.translate(sx, deckTopY + 1.18, 5.6);
    whiteParts.push(_tintGeometry(topRail, 0x1e293b));

    for (let pz = -2.1; pz <= 13.4; pz += 3.1) {
      const post = new THREE.BoxGeometry(0.14, 1.22, 0.14);
      post.translate(sx, deckTopY + 0.61, pz);
      whiteParts.push(_tintGeometry(post, 0x1e293b));
    }

    // Banner stanchion masts framing the open terrace flanks
    const mastA = new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8);
    mastA.translate(sx * 1.03, deckTopY + 1.3, -1.2);
    whiteParts.push(_tintGeometry(mastA, 0x0d2856));

    const mastB = new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8);
    mastB.translate(sx * 1.03, deckTopY + 1.3, 4.2);
    whiteParts.push(_tintGeometry(mastB, 0x0d2856));
  });

  // Concrete rooftop HVAC mechanical units & penthouse stairwell bulkhead (kept cleanly out of camera sightline at z >= +17 or |x| >= 9.6!)
  const hvacSpecs = [
    { x: -10.8, y: deckTopY + 1.2, z: 18.5, w: 4.4, h: 2.4, d: 5.2, col: 0xcbd5e1 },
    { x: -10.8, y: deckTopY + 0.9, z: 24.8, w: 3.8, h: 1.8, d: 4.0, col: 0x94a3b8 },
    { x: 10.6,  y: deckTopY + 1.3, z: 19.0, w: 4.6, h: 2.6, d: 5.8, col: 0xcbd5e1 },
    { x: 10.6,  y: deckTopY + 0.9, z: 25.4, w: 3.6, h: 1.8, d: 3.8, col: 0x94a3b8 },
    { x: 0.0,   y: deckTopY + 1.7, z: 24.5, w: 11.0, h: 3.4, d: 6.4, col: 0xe2e8f0 },
  ];
  for (const u of hvacSpecs) {
    const box = new THREE.BoxGeometry(u.w, u.h, u.d);
    box.translate(u.x, u.y, u.z);
    whiteParts.push(_tintGeometry(box, u.col));

    // Cooling fan louver housing atop each HVAC unit
    const louver = new THREE.CylinderGeometry(Math.min(u.w, u.d) * 0.24, Math.min(u.w, u.d) * 0.26, 0.35, 10);
    louver.translate(u.x, u.y + u.h * 0.5 + 0.18, u.z);
    whiteParts.push(_tintGeometry(louver, 0x334155));
  }

  // 3. Translucent Side Glass Balustrade Railings (1 draw call)
  const glassRailParts = [];
  [-7.92, 7.92].forEach((sx) => {
    const pane = new THREE.BoxGeometry(0.08, 1.08, 15.6);
    pane.translate(sx, deckTopY + 0.58, 5.6);
    glassRailParts.push(pane);
  });
  const glassRailMat = new THREE.MeshStandardMaterial({
    color: 0xa5d8eb,
    roughness: 0.08,
    metalness: 0.55,
    transparent: true,
    opacity: 0.42,
    envMapIntensity: 1.6,
  });
  worldGroup.add(new THREE.Mesh(_mergeBufferGeometries(glassRailParts, false), glassRailMat));

  // 4. Register Launch Rooftop Painted White Circular 'H' Helipad into Shared Helipad InstancedMesh (0 extra draw calls!)
  helipadPlacements.push({ x: 0, y: deckTopY + 0.01, z: 5.4, size: 11.4, rotY: 0 });

  // 5. Official IMPOSSIBLE® Navy/Royal-Blue Launch Banners along both terrace flanks (1 draw call)
  // Strictly uses wb._makeLogoCanvasTex so the authentic official split IMPOSSIBLE® wordmark renders!
  let bannerTex;
  if (wb && typeof wb._makeLogoCanvasTex === 'function') {
    bannerTex = wb._makeLogoCanvasTex(512, 256, '#0D2856', (ctx, w, h) => {
      // Official IMPOSSIBLE® Royal-Blue top/bottom accent stripes + crisp white inner hairlines
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(0, 0, w, 24);
      ctx.fillRect(0, h - 24, w, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 24, w, 4);
      ctx.fillRect(0, h - 28, w, 4);
      // Clean matte-black vertical edge tabs
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 12, h);
      ctx.fillRect(w - 12, 0, 12, h);
    });
  } else {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0D2856';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(0, 0, 512, 28);
    ctx.fillRect(0, 228, 512, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 28, 512, 5);
    ctx.fillRect(0, 223, 512, 5);
    bannerTex = new THREE.CanvasTexture(c);
    bannerTex.colorSpace = THREE.SRGBColorSpace;
  }

  const bannerParts = [];
  [-1, 1].forEach((side) => {
    const p = new THREE.PlaneGeometry(5.2, 1.55);
    p.rotateY(side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
    p.translate(side * 8.18, deckTopY + 1.65, 1.5);
    bannerParts.push(p);
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.44,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  worldGroup.add(new THREE.Mesh(_mergeBufferGeometries(bannerParts, false), bannerMat));

  // Rear structural core AABB well behind the sprint/launch path (front at z = +10, topY = 390 -> ZERO launch crash risk!)
  archBounds.push({
    type: 'tower',
    label: 'SKYSCRAPER',
    x: 0,
    z: 20,
    halfW: 14,
    halfD: 10,
    baseY: GROUND_Y,
    topY: launchY - 5,
  });
}

// ============================================================================
// HERO #2: 4 Hovering Animated Matte-Black AStar Cinema Helicopters
// ============================================================================

function _createHelicopterGeometries() {
  // 1. Matte-black / deep-charcoal sculpted AStar AS350 fuselage, skids, tail boom, tail fin & nose cinema gimbal
  const bodyParts = [];

  // Streamlined teardrop cabin fuselage (oriented nose toward -Z!)
  const hull = new THREE.SphereGeometry(1.42, 16, 12);
  hull.scale(0.86, 0.94, 2.15);
  const hp = hull.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let vx = hp.getX(i);
    let vy = hp.getY(i);
    let vz = hp.getZ(i);
    // Taper rear transition into tail boom (+Z) & slightly flatten cabin belly
    if (vz > 0.3) {
      const t = clamp((vz - 0.3) / 2.75, 0, 1);
      vx *= 1.0 - t * 0.42;
      vy = vy * (1.0 - t * 0.38) + t * 0.32;
    }
    if (vy < -0.55) {
      vy = -0.55 + (vy + 0.55) * 0.55;
    }
    hp.setXYZ(i, vx, vy, vz);
  }
  hull.computeVertexNormals();
  bodyParts.push(hull);

  // Upper turbine engine cowling doghouse & twin exhaust fairing
  const cowling = new THREE.BoxGeometry(1.18, 0.72, 2.35);
  cowling.translate(0, 1.08, 0.45);
  bodyParts.push(cowling);

  const rotorMast = new THREE.CylinderGeometry(0.14, 0.18, 0.85, 8);
  rotorMast.translate(0, 1.72, -0.05);
  bodyParts.push(rotorMast);

  // Tapered circular tail boom extending aft (+Z)
  const boom = new THREE.CylinderGeometry(0.16, 0.46, 5.8, 10);
  boom.rotateX(Math.PI * 0.5);
  boom.translate(0, 0.42, 4.9);
  bodyParts.push(boom);

  // Swept vertical tail stabilizer fin (upper & lower ventral fin — signature AStar silhouette!)
  const upperFin = new THREE.BoxGeometry(0.14, 1.75, 0.92);
  upperFin.rotateX(-0.34);
  upperFin.translate(0, 1.12, 7.65);
  bodyParts.push(upperFin);

  const lowerFin = new THREE.BoxGeometry(0.12, 0.85, 0.65);
  lowerFin.rotateX(0.28);
  lowerFin.translate(0, -0.10, 7.55);
  bodyParts.push(lowerFin);

  // Horizontal tailplane stabilizers
  const hStab = new THREE.BoxGeometry(2.15, 0.08, 0.52);
  hStab.translate(0, 0.44, 6.25);
  bodyParts.push(hStab);

  // Tubular landing skids with upturned front tips & twin cross-struts
  [-1.08, 1.08].forEach((sx) => {
    const skid = new THREE.CylinderGeometry(0.065, 0.065, 4.4, 8);
    skid.rotateX(Math.PI * 0.5);
    skid.translate(sx, -1.52, -0.15);
    bodyParts.push(skid);

    const skidTip = new THREE.CylinderGeometry(0.055, 0.065, 0.72, 8);
    skidTip.rotateX(Math.PI * 0.5 - 0.58);
    skidTip.translate(sx, -1.32, -2.55);
    bodyParts.push(skidTip);

    // Front & rear angled skid struts
    [-1.1, 1.0].forEach((sz) => {
      const strut = new THREE.CylinderGeometry(0.05, 0.05, 0.95, 6);
      strut.rotateZ(sx > 0 ? 0.34 : -0.34);
      strut.translate(sx * 0.82, -1.08, sz);
      bodyParts.push(strut);
    });
  });

  // Nose-mounted stabilized 3-axis cinema camera gimbal pod (signature IMPOSSIBLE aerial film rig!)
  const camMount = new THREE.BoxGeometry(0.24, 0.34, 0.68);
  camMount.translate(0, -0.78, -2.65);
  bodyParts.push(camMount);

  const camSphere = new THREE.SphereGeometry(0.36, 12, 10);
  camSphere.translate(0, -1.05, -2.92);
  bodyParts.push(camSphere);

  const camLens = new THREE.CylinderGeometry(0.14, 0.16, 0.28, 10);
  camLens.rotateX(Math.PI * 0.5);
  camLens.translate(0, -1.05, -3.26);
  bodyParts.push(camLens);

  const bodyGeo = _mergeBufferGeometries(bodyParts, false);

  // 2. Reflective curved wrap-around cockpit canopy glass + IMPOSSIBLE® Navy/Royal-Blue fuselage accent trim
  const canopyParts = [];
  const canopy = new THREE.SphereGeometry(1.38, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  canopy.scale(0.84, 0.86, 1.65);
  canopy.rotateX(-0.22);
  canopy.translate(0, 0.24, -0.82);
  canopyParts.push(_tintGeometry(canopy, 0x0d2856));

  // Crisp Royal-Blue side accent stripe along upper cabin & boom
  [-1, 1].forEach((side) => {
    const stripe = new THREE.BoxGeometry(0.06, 0.14, 2.7);
    stripe.translate(side * 1.18, 0.32, 0.35);
    canopyParts.push(_tintGeometry(stripe, 0x2563eb));
  });
  const canopyGeo = _mergeBufferGeometries(canopyParts, true);

  // 3. Spinning 3-Blade Main Rotor Assembly (10.6m rotor span, matte carbon with crisp white tip bands!)
  const mainRotorParts = [];
  const hub = new THREE.CylinderGeometry(0.32, 0.36, 0.26, 10);
  mainRotorParts.push(_tintGeometry(hub, 0x1e293b));

  for (let b = 0; b < 3; b++) {
    const ang = (b / 3) * Math.PI * 2;
    const blade = new THREE.BoxGeometry(0.34, 0.045, 4.65);
    blade.translate(0, 0, 2.55);
    blade.rotateY(ang);
    mainRotorParts.push(_tintGeometry(blade, 0x111827));

    const tip = new THREE.BoxGeometry(0.35, 0.048, 0.52);
    tip.translate(0, 0, 5.05);
    tip.rotateY(ang);
    mainRotorParts.push(_tintGeometry(tip, 0xffffff));
  }
  const mainRotorGeo = _mergeBufferGeometries(mainRotorParts, true);

  // 4. Translucent Motion-Blur Swept Main Rotor Disc
  const blurDiscGeo = new THREE.CircleGeometry(5.35, 28);
  blurDiscGeo.rotateX(-Math.PI * 0.5);

  // 5. Spinning 2-Blade Tail Rotor (around local X axis!)
  const tailRotorParts = [];
  const tHub = new THREE.CylinderGeometry(0.12, 0.12, 0.22, 8);
  tHub.rotateZ(Math.PI * 0.5);
  tailRotorParts.push(_tintGeometry(tHub, 0x1e293b));

  for (let b = 0; b < 2; b++) {
    const blade = new THREE.BoxGeometry(0.035, 1.55, 0.16);
    blade.rotateX(b * Math.PI * 0.5);
    tailRotorParts.push(_tintGeometry(blade, b === 0 ? 0x111827 : 0xe2e8f0));
  }
  const tailRotorGeo = _mergeBufferGeometries(tailRotorParts, true);

  // 6. Aviation Strobe Beacon Sphere
  const strobeGeo = new THREE.SphereGeometry(0.28, 8, 6);

  return { bodyGeo, canopyGeo, mainRotorGeo, blurDiscGeo, tailRotorGeo, strobeGeo };
}

function _buildAnimatedHelicopters(wb, course, worldGroup, archBounds) {
  const { bodyGeo, canopyGeo, mainRotorGeo, blurDiscGeo, tailRotorGeo, strobeGeo } = _createHelicopterGeometries();

  // 4 Hovering Matte-Black AStar Cinema Helicopters — every one strictly >= 26m clear of all 8 rings!
  const choppers = [
    // 1. Launch Film Chopper: hovering above & left-front of rooftop deck — instantly visible on frame 1!
    {
      name: 'LAUNCH FILM CHOPPER',
      x: -26,
      y: 406,
      z: -42,
      baseYaw: -0.78, // angled toward the rooftop jumper so side profile & nose cinema gimbal shine!
      hoverAmp: 0.75,
      hoverSpeed: 1.15,
      phase: 0.0,
      scale: 1.38,
    },
    // 2. Mid-Canyon Action Chopper #1: hovering in the right skyline gap near Ring 2 (z = -335, offset +35m, y = 296)
    {
      name: 'ACTION CHOPPER #1',
      x: course.centerX(-335) + 35,
      y: 296,
      z: -335,
      baseYaw: 1.15, // facing slightly across the canyon toward the wingsuit flyer!
      hoverAmp: 0.80,
      hoverSpeed: 1.28,
      phase: 1.6,
      scale: 1.42,
    },
    // 3. Mid-Canyon Action Chopper #2: hovering near Ring 6 (z = -1120, offset -34m, y = 128) over Avenida Balboa
    {
      name: 'ACTION CHOPPER #2',
      x: course.centerX(-1120) - 34,
      y: 128,
      z: -1120,
      baseYaw: -1.25,
      hoverAmp: 0.80,
      hoverSpeed: 1.22,
      phase: 3.1,
      scale: 1.42,
    },
    // 4. Bayfront Camera Chopper: hovering out over Panama Bay near Cinta Costera landing promenade
    {
      name: 'BAYFRONT CAMERA CHOPPER',
      x: course.centerX(-1480) + 62,
      y: 82,
      z: -1480,
      baseYaw: 1.35,
      hoverAmp: 0.72,
      hoverSpeed: 1.10,
      phase: 4.5,
      scale: 1.40,
    },
  ];

  // Push exact helicopter AABB proximity bounds into archBounds (enables PROXIMITY 2.5x–2.8x! label: 'HELICOPTER')
  for (const ch of choppers) {
    archBounds.push({
      type: 'tower',
      label: 'HELICOPTER',
      x: ch.x,
      z: ch.z,
      halfW: 5.5,
      halfD: 7.5,
      baseY: ch.y - 3.2,
      topY: ch.y + 3.2,
    });
  }

  const count = choppers.length;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x161c24,
    roughness: 0.36,
    metalness: 0.58,
    envMapIntensity: 1.35,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.08,
    metalness: 0.90,
    envMapIntensity: 1.85,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.45,
  });
  const blurDiscMat = new THREE.MeshBasicMaterial({
    map: _createRotorBlurTexture(),
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const strobeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });

  const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
  const mainRotorInst = new THREE.InstancedMesh(mainRotorGeo, rotorMat, count);
  const blurDiscInst = new THREE.InstancedMesh(blurDiscGeo, blurDiscMat, count);
  const tailRotorInst = new THREE.InstancedMesh(tailRotorGeo, rotorMat, count);
  const strobeInst = new THREE.InstancedMesh(strobeGeo, strobeMat, count);

  bodyInst.castShadow = true;
  bodyInst.frustumCulled = false;
  canopyInst.frustumCulled = false;
  mainRotorInst.frustumCulled = false;
  blurDiscInst.frustumCulled = false;
  tailRotorInst.frustumCulled = false;
  strobeInst.frustumCulled = false;

  worldGroup.add(bodyInst, canopyInst, mainRotorInst, blurDiscInst, tailRotorInst, strobeInst);

  // Reusable math scratch objects (zero per-frame GC!)
  const parentObj = new THREE.Object3D();
  const childObj = new THREE.Object3D();
  const worldMat = new THREE.Matrix4();
  const strobeCol = new THREE.Color();

  const updateHelicopters = (_dt, timeSec) => {
    for (let i = 0; i < count; i++) {
      const ch = choppers[i];
      const bobY = Math.sin(timeSec * ch.hoverSpeed + ch.phase) * ch.hoverAmp;
      const pitch = Math.sin(timeSec * 0.85 + ch.phase * 1.3) * 0.038 - 0.04; // slight forward nose-down hover trim
      const roll = Math.cos(timeSec * 0.72 + ch.phase * 0.9) * 0.036;
      const yawDrift = Math.sin(timeSec * 0.42 + ch.phase) * 0.05;

      parentObj.position.set(ch.x, ch.y + bobY, ch.z);
      parentObj.rotation.set(pitch, ch.baseYaw + yawDrift, roll);
      parentObj.scale.setScalar(ch.scale);
      parentObj.updateMatrix();

      bodyInst.setMatrixAt(i, parentObj.matrix);
      canopyInst.setMatrixAt(i, parentObj.matrix);

      // Main 3-blade rotor spinning smoothly at 28 rad/s
      childObj.position.set(0, 2.18, -0.05);
      childObj.rotation.set(0, timeSec * 28.0 + ch.phase, 0);
      childObj.scale.setScalar(1.0);
      childObj.updateMatrix();
      worldMat.multiplyMatrices(parentObj.matrix, childObj.matrix);
      mainRotorInst.setMatrixAt(i, worldMat);

      // Motion-blur rotor swept disc aligned with main rotor plane
      childObj.position.set(0, 2.20, -0.05);
      childObj.rotation.set(0, -timeSec * 6.0, 0);
      childObj.scale.setScalar(1.0);
      childObj.updateMatrix();
      worldMat.multiplyMatrices(parentObj.matrix, childObj.matrix);
      blurDiscInst.setMatrixAt(i, worldMat);

      // Tail rotor spinning smoothly at 48 rad/s on left side of tail fin
      childObj.position.set(-0.24, 0.56, 7.62);
      childObj.rotation.set(timeSec * 48.0 + ch.phase * 2.0, 0, 0);
      childObj.scale.setScalar(1.0);
      childObj.updateMatrix();
      worldMat.multiplyMatrices(parentObj.matrix, childObj.matrix);
      tailRotorInst.setMatrixAt(i, worldMat);

      // Blinking white / IMPOSSIBLE® Royal-Blue aviation strobe atop vertical tail fin!
      const blinkPhase = (timeSec * 1.45 + ch.phase * 0.35) % 1.0;
      const isFlash = blinkPhase < 0.14 || (blinkPhase > 0.24 && blinkPhase < 0.34);
      const strobeScale = isFlash ? 1.55 : 0.42;
      childObj.position.set(0, 2.02, 7.95);
      childObj.rotation.set(0, 0, 0);
      childObj.scale.setScalar(strobeScale);
      childObj.updateMatrix();
      worldMat.multiplyMatrices(parentObj.matrix, childObj.matrix);
      strobeInst.setMatrixAt(i, worldMat);

      strobeCol.setHex(isFlash ? (blinkPhase < 0.14 ? 0xffffff : 0x2563eb) : 0x0d2856);
      strobeInst.setColorAt(i, strobeCol);
    }

    bodyInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    mainRotorInst.instanceMatrix.needsUpdate = true;
    blurDiscInst.instanceMatrix.needsUpdate = true;
    tailRotorInst.instanceMatrix.needsUpdate = true;
    strobeInst.instanceMatrix.needsUpdate = true;
    if (strobeInst.instanceColor) strobeInst.instanceColor.needsUpdate = true;
  };

  // Initialize frame-0 pose immediately so first render has crisp rotor & chopper placement!
  updateHelicopters(0, 0);

  if (wb && Array.isArray(wb.customUpdaters)) {
    wb.customUpdaters.push(updateHelicopters);
  }
}

// ============================================================================
// HERO #3: Iconic Panama City Skyline (Sail Tower + F&F Tower + 42 High-Rises)
// ============================================================================

function _buildPanamaSkyline(wb, course, coastalMat, emeraldMat, sailMat, whiteParts, worldGroup, archBounds, helipadPlacements) {
  const flightPts = _buildFlightPolyline(course);
  const padX = course.centerX(-course.courseLength);
  const padZ = -course.courseLength;

  // 1. HERO LANDMARK: Widened & Angled JW Marriott Sail Tower (~348m) on LEFT canyon flank near Ring 3!
  const sailX = -146;
  const sailZ = -548;
  const sailH = 348;
  const sailGeo = _buildSailTowerGeometries(sailX, sailZ, sailH, whiteParts, -0.94);
  const sailMesh = new THREE.Mesh(sailGeo, sailMat);
  sailMesh.castShadow = true;
  sailMesh.receiveShadow = true;
  worldGroup.add(sailMesh);

  const sailBound = {
    type: 'tower',
    label: 'SAIL TOWER',
    x: sailX,
    z: sailZ,
    halfW: 36,
    halfD: 32,
    baseY: GROUND_Y,
    topY: GROUND_Y + sailH,
  };
  archBounds.push(sailBound);

  // 2. HERO LANDMARK: Elevated & Shifted F&F Revolution Corkscrew Tower (El Tornillo, ~336m) right beside flight path!
  const ffX = 25;
  const ffZ = -685;
  const ffH = 336;
  const ffGeo = _buildFFRevolutionGeometries(ffX, ffZ, ffH, whiteParts);
  const ffMesh = new THREE.Mesh(ffGeo, emeraldMat);
  ffMesh.castShadow = true;
  ffMesh.receiveShadow = true;
  worldGroup.add(ffMesh);

  const ffBound = {
    type: 'tower',
    label: 'F&F TOWER',
    x: ffX,
    z: ffZ,
    halfW: 20,
    halfD: 20,
    baseY: GROUND_Y,
    topY: GROUND_Y + ffH,
  };
  archBounds.push(ffBound);

  // 3. 42 Coastal Panama City High-Rises (Financial District LEFT + Punta Pacífica Waterfront RIGHT)
  // + 6 distant Casco Viejo / Punta Paitilla bay-horizon skyline silhouettes sharing the SAME 3 InstancedMeshes!
  const arch0Geo = _createPanamaSkyscraperArchetype(0, 240);
  const arch1Geo = _createPanamaSkyscraperArchetype(1, 290);
  const arch2Geo = _createPanamaSkyscraperArchetype(2, 220);

  const cap0 = 20;
  const cap1 = 18;
  const cap2 = 16;
  const inst0 = new THREE.InstancedMesh(arch0Geo, coastalMat, cap0);
  const inst1 = new THREE.InstancedMesh(arch1Geo, emeraldMat, cap1);
  const inst2 = new THREE.InstancedMesh(arch2Geo, coastalMat, cap2);

  inst0.castShadow = true;
  inst1.castShadow = true;
  inst2.castShadow = false;
  inst0.receiveShadow = true;
  inst1.receiveShadow = true;
  inst2.receiveShadow = true;

  const placedTowers = [sailBound, ffBound];
  // Also protect helicopter zones from skyscraper overlap
  for (const b of archBounds) {
    if (b.label === 'HELICOPTER') placedTowers.push(b);
  }

  // Hand-crafted blueprint list of 42 Panama City skyscrapers + 6 distant bay-horizon backdrop towers
  // Guaranteed >= 27.5m horizontal AABB clearance from ALL 8 rings and >= 55m from the Landing Pad!
  const towerCandidates = [];

  // (A) 14 Inner-Left Financial District Hero Towers flanking the left canyon wall (x < centerX(z) - 48)
  for (let i = 0; i < 14; i++) {
    const z = -95 - i * 102 + (hash2(i, 1.7) - 0.5) * 20;
    if (Math.abs(z - sailZ) < 74) continue; // Keep clear sculptural spotlight around JW Marriott Sail Tower!
    const cx = course.centerX(z);
    const w = 24 + hash2(i, 3.1) * 14;
    const d = 24 + hash2(i, 4.9) * 14;
    const lat = 64 + hash2(i, 6.3) * 28;
    const zProg = clamp(-z / COURSE_LEN, 0, 1);
    const h = clamp((210 + hash2(i, 8.7) * 145) * (1 - zProg * 0.28), 135, 345);
    towerCandidates.push({
      x: cx - lat,
      z,
      w,
      d,
      h,
      side: -1,
      arch: i % 3,
      heli: i % 3 === 1 && h < 260,
      registerBound: true,
    });
  }

  // (B) 12 Outer-Left Deep Panama City Financial Skyline Backdrop Towers (rich layered urban depth!)
  for (let i = 0; i < 12; i++) {
    const z = -60 - i * 124 + (hash2(i, 11.3) - 0.5) * 32;
    const cx = course.centerX(z);
    const w = 28 + hash2(i, 12.7) * 18;
    const d = 28 + hash2(i, 14.1) * 18;
    const lat = 128 + hash2(i, 15.9) * 105;
    const zProg = clamp(-z / COURSE_LEN, 0, 1);
    const h = clamp((155 + hash2(i, 17.3) * 165) * (1 - zProg * 0.24), 110, 315);
    towerCandidates.push({
      x: cx - lat,
      z,
      w,
      d,
      h,
      side: -1,
      arch: (i + 1) % 3,
      heli: false,
      registerBound: true,
    });
  }

  // (C) 16 Right-Side Punta Pacífica & Avenida Balboa Waterfront Towers (opening up past z = -1320 for Cinta Costera sprint!)
  for (let i = 0; i < 16; i++) {
    const z = -88 - i * 79 + (hash2(i, 21.1) - 0.5) * 16;
    if (z < -1330) continue;
    if (Math.abs(z - ffZ) < 68) continue; // Keep clear spotlight sightline around F&F Corkscrew Tower!
    const cx = course.centerX(z);
    const coastX = _getPanamaCoastX(z);
    const w = 24 + hash2(i, 23.7) * 13;
    const d = 24 + hash2(i, 25.3) * 13;

    // Position cleanly between inner canyon & Avenida Balboa coastal highway (x + w/2 <= coastX - 42)
    const minRightX = cx + 62;
    const maxRightX = coastX - 42 - w * 0.5;
    if (maxRightX < minRightX - 4) continue;
    const x = THREE.MathUtils.lerp(minRightX, maxRightX, 0.25 + hash2(i, 27.9) * 0.65);

    const zProg = clamp(-z / COURSE_LEN, 0, 1);
    const h = clamp((170 + hash2(i, 29.5) * 145) * (1 - zProg * 0.30), 115, 310);
    // Iconic sleek emerald-glass tower right across from Sail Tower (like ref image right-center!)
    const isHeroEmerald = Math.abs(z + 485) < 58;
    towerCandidates.push({
      x,
      z,
      w,
      d,
      h: isHeroEmerald ? Math.max(h, 255) : h,
      side: 1,
      arch: isHeroEmerald ? 1 : (i % 3),
      heli: i % 2 === 0 && h < 240,
      registerBound: true,
    });
  }

  // (D) 6 Extra Mid-Rise Waterfront Podiums & Distant Casco Viejo / Bay Horizon Skyline Silhouettes
  const distantTowers = [
    { x: -165, z: -1450, w: 30, d: 30, h: 150, arch: 0, heli: true },
    { x: -92,  z: -1540, w: 28, d: 28, h: 135, arch: 2, heli: true },
    { x: -195, z: -1620, w: 34, d: 32, h: 165, arch: 1, heli: false },
    { x: -135, z: -1700, w: 30, d: 30, h: 120, arch: 0, heli: false },
    // Far Casco Viejo / Costa del Este coastal horizon towers across the curve of Panama Bay
    { x: -290, z: -1860, w: 42, d: 42, h: 190, arch: 0, heli: false },
    { x: -220, z: -1940, w: 38, d: 38, h: 165, arch: 1, heli: false },
  ];
  for (const dt of distantTowers) {
    towerCandidates.push({
      ...dt,
      side: -1,
      registerBound: true,
    });
  }

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const coastalTints = [0xffffff, 0xf6f9fc, 0xedf6fa, 0xfbf7f0, 0xe8f4f8];
  const emeraldTints = [0xffffff, 0xecf9f8, 0xdff5f5, 0xf4fcfc];

  let c0 = 0;
  let c1 = 0;
  let c2 = 0;

  for (let i = 0; i < towerCandidates.length; i++) {
    const t = towerCandidates[i];
    const halfW = t.w * 0.5;
    const halfD = t.d * 0.5;
    let x = t.x;
    const z = t.z;

    // Push outward if needed so EVERY tower satisfies ALL safety invariants:
    // 1. >= 27.5m horizontal AABB clearance from ALL 8 rings
    // 2. >= 19m from flight polyline center
    // 3. >= 55m from Bayfront Landing Pad
    // 4. Right-side towers stay strictly inland of Avenida Balboa (x + halfW <= coastX - 41)
    let guard = 0;
    while (
      (_minAabbDistToRings(course, x, z, halfW, halfD) < 27.5 ||
        _distToPolyline2D(flightPts, x, z) < Math.max(halfW, halfD) + 18) &&
      guard < 8
    ) {
      x += t.side * 9;
      guard++;
    }

    if (t.side > 0) {
      const coastX = _getPanamaCoastX(z);
      if (x + halfW > coastX - 40) continue; // Keep Avenida Balboa & Cinta Costera 100% unobstructed!
    }

    // Re-verify all hard constraints after adjustment
    if (_minAabbDistToRings(course, x, z, halfW, halfD) < 26.5) continue;
    if (_aabbHorizDist(padX, padZ, x, z, halfW, halfD) < 55.0) continue;

    // Prevent tower-to-tower / tower-to-hero / tower-to-chopper overlap
    let overlaps = false;
    for (let k = 0; k < placedTowers.length; k++) {
      const b = placedTowers[k];
      if (
        Math.abs(x - b.x) < halfW + b.halfW + 4.5 &&
        Math.abs(z - b.z) < halfD + b.halfD + 4.5
      ) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    let chosenInst;
    let chosenIdx;
    let baseH;
    let isEmerald = false;

    if (t.arch === 1 && c1 < cap1) {
      chosenInst = inst1; chosenIdx = c1++; baseH = 290; isEmerald = true;
    } else if (t.arch === 2 && c2 < cap2) {
      chosenInst = inst2; chosenIdx = c2++; baseH = 220;
    } else if (c0 < cap0) {
      chosenInst = inst0; chosenIdx = c0++; baseH = 240;
    } else if (c2 < cap2) {
      chosenInst = inst2; chosenIdx = c2++; baseH = 220;
    } else if (c1 < cap1) {
      chosenInst = inst1; chosenIdx = c1++; baseH = 290; isEmerald = true;
    } else {
      continue;
    }

    const rotY = Math.floor(hash2(i, 41.3) * 4) * (Math.PI * 0.5);
    dummy.position.set(x, GROUND_Y, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(t.w, t.h / baseH, t.d);
    dummy.updateMatrix();
    chosenInst.setMatrixAt(chosenIdx, dummy.matrix);

    const pal = isEmerald ? emeraldTints : coastalTints;
    col.setHex(pal[i % pal.length]);
    chosenInst.setColorAt(chosenIdx, col);

    // Optional rooftop 'H' concrete helipad atop select mid-rise waterfront & inner-canyon towers
    if (t.heli && helipadPlacements.length < 14) {
      helipadPlacements.push({
        x,
        y: GROUND_Y + t.h + 0.35,
        z,
        size: Math.min(t.w, t.d) * 0.66,
        rotY,
      });
    }

    if (t.registerBound) {
      const bound = {
        type: 'tower',
        label: 'SKYSCRAPER',
        x,
        z,
        halfW,
        halfD,
        baseY: GROUND_Y,
        topY: GROUND_Y + t.h,
      };
      archBounds.push(bound);
      placedTowers.push(bound);
    }
  }

  inst0.count = c0;
  inst1.count = c1;
  inst2.count = c2;
  [inst0, inst1, inst2].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  worldGroup.add(inst0, inst1, inst2);

  // 4. 52 Instanced Mid-Rise Panama Inland Skyline Buildings (1 draw call!)
  // Scattered behind the hero canyon (x = centerX(z) - 120 out to -460, heights 45–165m)
  // stretching realistically across Obarrio / Bella Vista / El Cangrejo toward Ancon Hill!
  const midBaseH = 100;
  const midParts = [];
  const midBody = new THREE.BoxGeometry(1.0, midBaseH * 0.78, 0.92);
  midBody.translate(0, midBaseH * 0.39, 0);
  _tileWallUVs(midBody, 1.8, 3.6);
  midParts.push(midBody);

  const midTop = new THREE.BoxGeometry(0.76, midBaseH * 0.22, 0.72);
  midTop.translate(0, midBaseH * 0.89, 0);
  _tileWallUVs(midTop, 1.4, 1.1);
  midParts.push(midTop);

  const midGeo = _mergeBufferGeometries(midParts, false);
  const midCap = 54;
  const midInst = new THREE.InstancedMesh(midGeo, coastalMat, midCap);
  midInst.castShadow = false;
  midInst.receiveShadow = true;

  const midTints = [0xffffff, 0xfaf5eb, 0xedf5f9, 0xf4eee3, 0xe8f3f7, 0xf2f4f7];
  const midPlaced = [];
  let mc = 0;

  // 26 longitudinal strips x 2–3 staggered inland depth bands -> ~52 densely layered Panama mid-rises!
  for (let i = 0; i < 72 && mc < midCap; i++) {
    const band = i % 3; // 0 = near inland (-125..-215), 1 = mid inland (-225..-335), 2 = foothill apron (-345..-455)
    const row = Math.floor(i / 3);
    const z = 120 - row * 94 + (hash2(i, 51.3) - 0.5) * 44;
    if (z < -2180 || z > 180) continue;

    const cx = course.centerX(z);
    const latMin = band === 0 ? 124 : band === 1 ? 228 : 342;
    const latSpan = band === 0 ? 88 : band === 1 ? 102 : 112;
    const lat = latMin + hash2(i, 53.7) * latSpan;
    const x = cx - lat;

    const w = 20 + hash2(i, 57.1) * 14;
    const d = 18 + hash2(i, 59.9) * 14;
    const halfW = w * 0.5;
    const halfD = d * 0.5;

    // Heights 45–165m, tapering gracefully from mid-city condo clusters toward Ancon Hill foothills
    const bandHMax = band === 0 ? 165 : band === 1 ? 132 : 98;
    const bandHMin = band === 0 ? 78 : band === 1 ? 58 : 45;
    const h = clamp(bandHMin + hash2(i, 61.7) * (bandHMax - bandHMin), 45, 165);

    // Guarantee >= 50m from all rings & >= 70m from Bayfront Landing Pad & zero tower overlap
    if (_minAabbDistToRings(course, x, z, halfW, halfD) < 50.0) continue;
    if (_aabbHorizDist(padX, padZ, x, z, halfW, halfD) < 70.0) continue;

    let clash = false;
    for (let k = 0; k < placedTowers.length; k++) {
      const b = placedTowers[k];
      if (Math.abs(x - b.x) < halfW + b.halfW + 6 && Math.abs(z - b.z) < halfD + b.halfD + 6) {
        clash = true;
        break;
      }
    }
    if (!clash) {
      for (let k = 0; k < midPlaced.length; k++) {
        const b = midPlaced[k];
        if (Math.abs(x - b.x) < halfW + b.halfW + 5 && Math.abs(z - b.z) < halfD + b.halfD + 5) {
          clash = true;
          break;
        }
      }
    }
    if (clash) continue;

    const rotY = Math.floor(hash2(i, 67.3) * 4) * (Math.PI * 0.5);
    dummy.position.set(x, GROUND_Y, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(w, h / midBaseH, d);
    dummy.updateMatrix();
    midInst.setMatrixAt(mc, dummy.matrix);

    col.setHex(midTints[mc % midTints.length]);
    midInst.setColorAt(mc, col);
    midPlaced.push({ x, z, halfW, halfD });
    mc++;
  }

  midInst.count = mc;
  midInst.instanceMatrix.needsUpdate = true;
  if (midInst.instanceColor) midInst.instanceColor.needsUpdate = true;
  worldGroup.add(midInst);
}

/**
 * Shared InstancedMesh for ALL concrete rooftop 'H' helipads (launch penthouse deck + 12 tower rooftops = 1 draw call!)
 */
function _buildRooftopHelipads(wb, worldGroup, helipadPlacements) {
  if (!helipadPlacements.length) return;
  const padGeo = new THREE.BoxGeometry(1, 0.08, 1);
  const padTex = _createHelipadTexture(wb);
  const padMat = new THREE.MeshStandardMaterial({
    map: padTex,
    roughness: 0.72,
    metalness: 0.08,
  });

  const inst = new THREE.InstancedMesh(padGeo, padMat, helipadPlacements.length);
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < helipadPlacements.length; i++) {
    const p = helipadPlacements[i];
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.rotY || 0, 0);
    dummy.scale.set(p.size, 1, p.size);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  worldGroup.add(inst);
}

// ============================================================================
// HERO #4: Cinta Costera Waterfront, Avenida Balboa, Palms, Ocean & Container Ships
// ============================================================================

/**
 * Rich Procedural Urban City-Block & Palm-Lined Avenue Ground spanning far inland (x = -2600)
 * right up to the Panama Bay / Cinta Costera coastline and extending z = +650 to -2900 so ocean
 * ONLY appears on the RIGHT/FRONT Panama Bay side — NEVER on the inland left! (1 draw call!)
 */
function _buildUrbanCityGround(wb, course, worldGroup) {
  const segZ = 104;
  const zStart = 650;
  const zEnd = -2900;
  const cols = 4;

  const positions = [];
  const uvs = [];
  const indices = [];

  const tileWorld = 170.0; // crisp ~42m Panama City urban blocks per 512x512 repeat

  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const z = zStart + (zEnd - zStart) * tz;
    const cx = course.centerX(z);
    const coastX = _getPanamaCoastX(z);

    // Dip far-southern horizon edge smoothly below waterline past z = -2840
    const southEdge = smoothstep(z, -2900, -2830);
    const yGround = THREE.MathUtils.lerp(SEA_LEVEL - 0.8, GROUND_Y, southEdge);

    const xBands = [
      -2600,
      cx - 560,
      cx - 80,
      coastX - 21,
    ];

    for (let ix = 0; ix < cols; ix++) {
      const wx = xBands[ix];
      positions.push(wx, yGround, z);
      uvs.push(wx / tileWorld, z / tileWorld);
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < cols - 1; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const urbanMat = new THREE.MeshStandardMaterial({
    map: _createUrbanCityBlockTexture(wb),
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.65,
  });

  const urbanMesh = new THREE.Mesh(geo, urbanMat);
  urbanMesh.receiveShadow = true;
  worldGroup.add(urbanMesh);
}

/**
 * Unified Vertex-Colored Tropical Landscape Mesh (1 draw call!):
 *   1. Cinta Costera lush green waterfront park strip + crisp white concrete seawall drop-skirt
 *   2. Clean architectural Bayfront Landing Plaza concrete apron
 *   3. Sculpted tropical Ancon Hill & Cerro Azul coastal foothills ridge along the far inland left
 *      (x = -560..-2550, rising gently to 140–220m with warm sunlit tropical jungle green shading!)
 */
function _buildCintaCosteraAndAnconHills(course, worldGroup) {
  const padX = course.centerX(-course.courseLength);
  const padZ = -course.courseLength;

  // --- PART 1: Cinta Costera Lush Tropical Park Strip & Crisp White Seawall ---
  const segZ = 140;
  const zStart = 640;
  const zEnd = -2890;
  const cols = 5;

  const cintaPos = [];
  const cintaCol = [];
  const cintaIdx = [];

  const cPark = new THREE.Color(0x41883d);
  const cParkLush = new THREE.Color(0x509a46);
  const cSeawall = new THREE.Color(0xf0f4f8);
  const cWetWall = new THREE.Color(0x909eab);
  const tmpCol = new THREE.Color();

  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const z = zStart + (zEnd - zStart) * tz;
    const coastX = _getPanamaCoastX(z);

    const southEdge = smoothstep(z, -2890, -2830);
    const yPark = THREE.MathUtils.lerp(SEA_LEVEL - 0.8, GROUND_Y + 0.06, southEdge);
    const yWall = THREE.MathUtils.lerp(SEA_LEVEL - 0.8, GROUND_Y + 0.14, southEdge);

    const xBands = [
      coastX - 24.5,
      coastX - 15.0,
      coastX - 5.5,
      coastX,
      coastX + 2.8,
    ];
    const yBands = [yPark, yPark + 0.03, yWall, yWall, SEA_LEVEL - 1.2];

    for (let ix = 0; ix < cols; ix++) {
      cintaPos.push(xBands[ix], yBands[ix], z);
      if (ix === 0) tmpCol.copy(iz % 2 === 0 ? cPark : cParkLush);
      else if (ix === 1) tmpCol.copy(cParkLush);
      else if (ix <= 3) tmpCol.copy(cSeawall);
      else tmpCol.copy(cWetWall);
      cintaCol.push(tmpCol.r, tmpCol.g, tmpCol.b);
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < cols - 1; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      cintaIdx.push(a, b, c, b, d, c);
    }
  }

  const cintaGeo = new THREE.BufferGeometry();
  cintaGeo.setAttribute('position', new THREE.Float32BufferAttribute(cintaPos, 3));
  cintaGeo.setAttribute('color', new THREE.Float32BufferAttribute(cintaCol, 3));
  cintaGeo.setIndex(cintaIdx);
  cintaGeo.computeVertexNormals();

  // --- PART 2: Clean Sunlit Architectural Bayfront Landing Plaza Apron ---
  const plazaGeo = new THREE.CylinderGeometry(58, 59, 0.24, 32);
  plazaGeo.translate(padX, GROUND_Y + 0.02, padZ);
  _tintGeometry(plazaGeo, 0xdce2e8);

  // --- PART 3: Sculpted Tropical Ancon Hill & Cerro Azul Coastal Foothills Ridge ---
  const hSegZ = 88;
  const hSegX = 30;
  const hzStart = 650;
  const hzEnd = -2950;
  const hPos = [];
  const hIdx = [];

  const calcHillHeight = (wx, wz) => {
    const inlandDist = -wx; // positive going inland left
    // Smooth gentle foothill rise starting around x = -560..-580, swelling across -680..-1450+
    const baseMask = smoothstep(inlandDist, 540, 860);
    if (baseMask <= 0.0001) return GROUND_Y - 0.5;

    // Iconic Ancon Hill closer coastal dome (~x = -760..-1120) + higher Cerro Azul ridge behind (-1150..-1950)
    const farRise = smoothstep(inlandDist, 980, 1520);
    const ridge1 = Math.sin(wz * 0.0021 + wx * 0.0014) * 0.5 + 0.5;
    const ridge2 = Math.cos(wz * 0.0044 - wx * 0.0031 + 1.2) * 0.5 + 0.5;
    const ridge3 = Math.sin(wz * 0.0085 + wx * 0.0068 + 0.6) * 0.5 + 0.5;
    const saddle = Math.sin(wz * 0.0012 + 0.8) * 0.18;

    // Soft dome envelope peaking 140–220m across Ancon Hill & Cerro Azul foothills
    const rawH =
      (124 + 52 * farRise) *
      (0.72 + 0.28 * ridge1 + 0.16 * ridge2 + 0.08 * ridge3 + saddle);

    // Gentle southern taper past z = -2650 so hills soften into coastal horizon haze
    const southSoft = 1.0 - smoothstep(-wz, 2550, 2950) * 0.45;
    return GROUND_Y + clamp(rawH * baseMask * southSoft, 0, 224);
  };

  for (let iz = 0; iz <= hSegZ; iz++) {
    const tz = iz / hSegZ;
    const wz = hzStart + (hzEnd - hzStart) * tz;
    const cx = course.centerX(wz);
    const xLeft = -2550;
    const xRight = Math.min(-530, cx - 500);

    for (let ix = 0; ix <= hSegX; ix++) {
      const tx = ix / hSegX;
      // Non-linear X spacing: denser near Ancon Hill foothills (-550..-1550) for crisp ridge detail!
      const u = 1.0 - Math.pow(1.0 - tx, 1.35);
      const wx = xLeft + (xRight - xLeft) * u;
      const wy = calcHillHeight(wx, wz);
      hPos.push(wx, wy, wz);
    }
  }

  const hCols = hSegX + 1;
  for (let iz = 0; iz < hSegZ; iz++) {
    for (let ix = 0; ix < hSegX; ix++) {
      const a = iz * hCols + ix;
      const b = a + 1;
      const c = a + hCols;
      const d = c + 1;
      hIdx.push(a, b, c, b, d, c);
    }
  }

  const hillsGeo = new THREE.BufferGeometry();
  hillsGeo.setAttribute('position', new THREE.Float32BufferAttribute(hPos, 3));
  hillsGeo.setIndex(hIdx);
  hillsGeo.computeVertexNormals();

  // Warm sunlit tropical jungle green vertex coloring driven by elevation, sun-facing eastern normal & canopy variation!
  const hNorm = hillsGeo.attributes.normal;
  const hVerts = hillsGeo.attributes.position;
  const hColors = new Float32Array(hVerts.count * 3);

  const cFoot = new THREE.Color(0x4b8740);     // tropical foothill grass/park green
  const cJungleDeep = new THREE.Color(0x2d6235); // lush shaded rainforest valley emerald
  const cJungleSun = new THREE.Color(0x5c9b46);  // warm sunlit tropical jungle canopy green
  const cRidgeGold = new THREE.Color(0x76a84e);  // golden-hour sunlit eastern ridge highlight
  const cPeakMist = new THREE.Color(0x558d52);   // soft atmospheric Cerro Azul crest green

  for (let i = 0; i < hVerts.count; i++) {
    const vx = hVerts.getX(i);
    const vy = hVerts.getY(i);
    const vz = hVerts.getZ(i);
    const nx = hNorm.getX(i); // eastern sun shines from +X!
    const elevT = clamp((vy - GROUND_Y) / 205, 0, 1);
    const sunFace = clamp(nx * 1.45 + 0.42, 0, 1);
    const canopyVar = Math.sin(vx * 0.017 + vz * 0.013) * 0.5 + 0.5;

    tmpCol.copy(cJungleDeep).lerp(cJungleSun, sunFace * 0.78 + canopyVar * 0.22);
    if (sunFace > 0.58) {
      tmpCol.lerp(cRidgeGold, (sunFace - 0.58) * 0.75);
    }
    tmpCol.lerp(cFoot, (1.0 - smoothstep(elevT, 0.0, 0.22)) * 0.65);
    tmpCol.lerp(cPeakMist, smoothstep(elevT, 0.68, 1.0) * 0.35);

    hColors[i * 3] = tmpCol.r;
    hColors[i * 3 + 1] = tmpCol.g;
    hColors[i * 3 + 2] = tmpCol.b;
  }
  hillsGeo.setAttribute('color', new THREE.BufferAttribute(hColors, 3));

  const mergedLandscapeGeo = _mergeBufferGeometries([cintaGeo, plazaGeo, hillsGeo], true);
  const landscapeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.04,
  });

  const landscapeMesh = new THREE.Mesh(mergedLandscapeGeo, landscapeMat);
  landscapeMesh.receiveShadow = true;
  worldGroup.add(landscapeMesh);
}

/**
 * Multi-Lane Coastal Avenida Balboa Boulevard (hugging Cinta Costera park)
 * + Inner Financial District Skyscraper Canyon Avenue (directly below the wingsuit flight path!)
 * Both merged into 1 single asphalt mesh = 1 draw call!
 */
function _buildAvenidaBalboa(wb, course, worldGroup) {
  const segZ = 115;
  const zStart = 120;
  const zEnd = -1725;

  const pos = [];
  const uv = [];
  const idx = [];
  let vOff = 0;

  const addRoadRibbon = (getRoadX, halfW, zA, zB) => {
    const startIdx = vOff;
    for (let iz = 0; iz <= segZ; iz++) {
      const t = iz / segZ;
      const z = zA + (zB - zA) * t;
      const rx = getRoadX(z);
      const y = GROUND_Y + 0.16;
      pos.push(rx - halfW, y, z, rx + halfW, y, z);
      uv.push(0, t, 1, t);
    }
    for (let iz = 0; iz < segZ; iz++) {
      const a = startIdx + iz * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
    vOff += (segZ + 1) * 2;
  };

  // 1. Sweeping 6-Lane Avenida Balboa Coastal Boulevard running alongside Cinta Costera park & seawall
  addRoadRibbon((z) => _getPanamaCoastX(z) - 30, 8.2, zStart, zEnd);

  // 2. Inner Urban Financial Canyon Avenue running directly under the skyscraper corridor (stops cleanly before Bayfront Plaza!)
  addRoadRibbon((z) => course.centerX(z), 7.6, -24, -1580);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    map: _createRoadAsphaltTexture(wb),
    roughness: 0.78,
    metalness: 0.08,
  });

  const roadMesh = new THREE.Mesh(geo, roadMat);
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);
}

/**
 * Animated Golden-Hour Daytime Coastal Traffic gliding smoothly in both directions along
 * Avenida Balboa & the Inner Financial Canyon Avenue (1 InstancedMesh draw call!).
 */
function _buildMovingCoastalTraffic(wb, course, worldGroup) {
  // Sleek low-poly vehicle silhouette with sunlit windshield roof cab
  const carParts = [];
  const lower = new THREE.BoxGeometry(1.9, 0.72, 4.4);
  lower.translate(0, 0.42, 0);
  carParts.push(lower);
  const cab = new THREE.BoxGeometry(1.62, 0.56, 2.2);
  cab.translate(0, 1.02, 0.15);
  carParts.push(cab);
  const carGeo = _mergeBufferGeometries(carParts, false);

  const carMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.65,
    envMapIntensity: 1.5,
  });

  const count = 48;
  const inst = new THREE.InstancedMesh(carGeo, carMat, count);
  inst.frustumCulled = false;

  // Strictly clean sunlit coastal & IMPOSSIBLE® palette vehicles (white, silver, navy, royal blue, warm gold — zero red!)
  const carPalette = [0xffffff, 0xe2e8f0, 0x0d2856, 0x2563eb, 0xf8e7c4, 0x94a3b8, 0x1e293b];
  const col = new THREE.Color();
  const vehicles = [];

  for (let i = 0; i < count; i++) {
    const isCoastalHwy = i < 28;
    const dir = i % 2 === 0 ? -1 : 1; // north/south bi-directional flow
    const laneOffset = dir * (2.6 + (i % 4 < 2 ? 0.0 : 2.3));
    const speed = 18 + hash2(i, 3.7) * 14;
    const zMin = isCoastalHwy ? -1705 : -1560;
    const zMax = isCoastalHwy ? 70 : -45;
    const startT = hash2(i, 7.1);

    vehicles.push({ isCoastalHwy, dir, laneOffset, speed, zMin, zMax, startT });
    col.setHex(carPalette[i % carPalette.length]);
    inst.setColorAt(i, col);
  }
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  worldGroup.add(inst);

  const dummy = new THREE.Object3D();
  const updateTraffic = (_dt, timeSec) => {
    for (let i = 0; i < count; i++) {
      const v = vehicles[i];
      const span = v.zMax - v.zMin;
      let raw = v.startT + (v.dir * v.speed * timeSec) / span;
      raw = raw - Math.floor(raw);
      const z = v.zMin + raw * span;
      const roadX = v.isCoastalHwy ? _getPanamaCoastX(z) - 30 : course.centerX(z);
      const nextZ = z + v.dir * 8;
      const nextRoadX = v.isCoastalHwy ? _getPanamaCoastX(nextZ) - 30 : course.centerX(nextZ);
      const yaw = Math.atan2(nextRoadX - roadX, nextZ - z);

      dummy.position.set(roadX + v.laneOffset, GROUND_Y + 0.18, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  };

  updateTraffic(0, 0);
  if (wb && Array.isArray(wb.customUpdaters)) {
    wb.customUpdaters.push(updateTraffic);
  }
}

/**
 * Instanced Tropical Royal Palm Trees lining the Cinta Costera waterfront promenade,
 * Avenida Balboa median, and Bayfront Landing Plaza perimeter (2 draw calls: trunks + frond crowns!).
 */
function _buildCintaCosteraPalms(course, worldGroup) {
  // Gently curved tall tropical royal palm trunk
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.44, 14.2, 7, 6);
  trunkGeo.translate(0, 7.1, 0);
  const tPos = trunkGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const ty = tPos.getY(i);
    tPos.setX(i, tPos.getX(i) + Math.pow(ty / 14.2, 1.75) * 1.35);
  }
  trunkGeo.computeVertexNormals();

  // Lush 9-frond arched tropical royal palm crown merged into 1 geometry
  const frondGeos = [];
  for (let f = 0; f < 9; f++) {
    const ang = (f / 9) * Math.PI * 2 + (f % 2) * 0.14;
    const pitch = f % 2 === 0 ? 0.36 : 0.64;
    const frond = new THREE.ConeGeometry(1.18, 5.6, 4, 2);
    frond.scale(1.0, 1.0, 0.22);
    frond.translate(0, 2.6, 0);
    const fp = frond.attributes.position;
    for (let k = 0; k < fp.count; k++) {
      const fy = fp.getY(k);
      fp.setZ(k, fp.getZ(k) - Math.pow(fy / 5.4, 2.0) * 1.55);
    }
    frond.rotateX(Math.PI * 0.5 - pitch);
    frond.rotateY(ang);
    frond.translate(1.35, 13.9, 0);
    frond.computeVertexNormals();
    frondGeos.push(frond);
  }
  const crownGeo = _mergeBufferGeometries(frondGeos, false);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x887662, roughness: 0.90 });
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });

  const maxPalms = 148;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, maxPalms);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, maxPalms);
  trunkInst.castShadow = true;
  crownInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palmShades = [0x2f7432, 0x3b8438, 0x26652c, 0x489140];
  const padX = course.centerX(-course.courseLength);
  const padZ = -course.courseLength;

  let placed = 0;
  const addPalm = (x, z, seed) => {
    if (placed >= maxPalms) return;
    // Keep 42m Bullseye Landing Pad + 10m safety apron 100% clear of palm trees!
    if (Math.hypot(x - padX, z - padZ) < 52) return;
    const s = 0.82 + hash2(seed, 5.3) * 0.44;
    dummy.position.set(x, GROUND_Y - 0.15, z);
    dummy.rotation.set(0, hash2(seed, 7.7) * Math.PI * 2, (hash2(seed, 9.1) - 0.5) * 0.08);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(placed, dummy.matrix);
    crownInst.setMatrixAt(placed, dummy.matrix);

    col.setHex(palmShades[placed % palmShades.length]);
    crownInst.setColorAt(placed, col);
    placed++;
  };

  // Row 1 & 2: Iconic double row of tropical palms along Cinta Costera bayfront seawall promenade!
  for (let i = 0; i < 62; i++) {
    const z = 40 - i * 28.2 + (hash2(i, 1.1) - 0.5) * 4;
    if (z < -1730) continue;
    const coastX = _getPanamaCoastX(z);
    addPalm(coastX - 9.5 + (hash2(i, 2.3) - 0.5) * 3.0, z, i * 2);
    if (i % 2 === 0) {
      addPalm(coastX - 18.5 + (hash2(i, 3.7) - 0.5) * 3.0, z - 8, i * 2 + 1);
    }
  }

  // Row 3: Palms along Avenida Balboa central median & inner canyon green boulevard strip
  for (let i = 0; i < 38; i++) {
    const z = -60 - i * 40 + (hash2(i, 13.7) - 0.5) * 5;
    if (z < -1560) continue;
    addPalm(course.centerX(z), z, 200 + i);
  }

  // Row 4: Festive tropical palm semicircle framing the outer Bayfront Landing Plaza (radius ~58m)
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const px = padX + Math.cos(ang) * 58;
    const pz = padZ + Math.sin(ang) * 58;
    if (px < _getPanamaCoastX(pz) - 6 && pz > -1742) {
      addPalm(px, pz, 400 + i);
    }
  }

  trunkInst.count = placed;
  crownInst.count = placed;
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  worldGroup.add(trunkInst, crownInst);
}

/**
 * Expansive Shimmering Pacific Ocean / Panama Bay (y = 3.2m) with Non-Periodic Domain-Warped FBM
 * Golden-Hour Wave Normals (ZERO periodic sine moiré!), Fresnel Azure Sky Reflection,
 * Blazing Warm Golden Sun-Glitter Path, and Subtle Seawall Bay-Edge Shimmer (1 draw call!).
 */
function _buildPanamaBayOcean(wb, course, worldGroup) {
  // Spans x = -520..+7080 and z = -6200..+3400: tucked safely beneath the inland city & Ancon foothills
  // so ocean ONLY appears seaward on the RIGHT/FRONT Panama Bay side (NEVER on the inland left!).
  const oceanGeo = new THREE.PlaneGeometry(7600, 9600, 1, 1);
  oceanGeo.rotateX(-Math.PI / 2);

  const sunDir = course.sunPos.clone().normalize();
  const fogColor = new THREE.Color(course.fogColor || 0x9ec4dc);
  const fogDensity = course.fogDensity || 0.00028;

  const oceanMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(0xffe1a8) },
      uDeepColor: { value: new THREE.Color(0x0d3d56) },
      uMidColor: { value: new THREE.Color(0x16647a) },
      uShallowColor: { value: new THREE.Color(0x288c96) },
      uSkyHorizon: { value: new THREE.Color(0x8bc2e6) },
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

      // Non-trigonometric hash (ZERO sine moire or precision striping across world coordinates!)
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

      // Multi-octave domain-warped non-periodic FBM Pacific tropical bay swell & chop (distance band-limited!)
      float panamaWaveFbm(vec2 p, float t, float midWeight, float fineWeight) {
        vec2 q = vec2(
          vnoise(p * 0.0056 + vec2(t * 0.038, -t * 0.026)),
          vnoise(p * 0.0056 + vec2(-t * 0.032 + 5.2, t * 0.034 + 1.3))
        );
        vec2 wp = p + (q - 0.5) * 42.0;

        float h = (vnoise(wp * 0.0066 + vec2(-t * 0.11, t * 0.07)) - 0.5) * 1.0;

        vec2 p2 = ROT2 * wp;
        h += (vnoise(p2 * 0.0155 + vec2(t * 0.17, -t * 0.12)) - 0.5) * 0.54 * (0.20 + 0.80 * midWeight);

        if (midWeight > 0.002) {
          vec2 p3 = ROT2 * p2;
          h += (vnoise(p3 * 0.036 + vec2(-t * 0.28, t * 0.21)) - 0.5) * 0.28 * midWeight;
        }

        if (fineWeight > 0.002) {
          vec2 p4 = ROT2 * (ROT2 * p2);
          h += (vnoise(p4 * 0.078 + vec2(t * 0.44, t * 0.30)) - 0.5) * 0.14 * fineWeight;
          vec2 p5 = ROT2 * p4;
          h += (vnoise(p5 * 0.155 + vec2(-t * 0.58, t * 0.46)) - 0.5) * 0.065 * fineWeight * fineWeight;
        }
        return h;
      }

      // Exact GLSL mirror of _getPanamaCoastX(z)
      float panamaCoastX(float z) {
        float cx = sin(z * 0.0027) * 58.0 - cos(z * 0.0014) * 18.0 + 18.0;
        float p = clamp(-z / 1680.0, 0.0, 1.0);
        float s = smoothstep(0.56, 0.94, p);
        float widthRight = mix(162.0, 88.0, s);
        float bayWave = (sin(z * 0.0038 + 0.6) * 14.0 + cos(z * 0.0082) * 5.0) * (1.0 - smoothstep(0.80, 1.0, p));
        float baySweep = smoothstep(1740.0, 2320.0, -z) * 290.0;
        return cx + widthRight + bayWave - baySweep;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float t = uTime;
        vec3 toCam = cameraPosition - vWorldPos;
        float camDist = length(toCam);
        vec3 V = toCam / max(camDist, 1e-4);

        float normalFade = 1.0 - smoothstep(120.0, 2200.0, camDist);
        float midWeight = 1.0 - smoothstep(160.0, 1650.0, camDist);
        float fineWeight = 1.0 - smoothstep(90.0, 760.0, camDist);

        float eps = mix(6.5, 1.35, normalFade);
        float hC = panamaWaveFbm(p, t, midWeight, fineWeight);
        float hX = panamaWaveFbm(p + vec2(eps, 0.0), t, midWeight, fineWeight);
        float hZ = panamaWaveFbm(p + vec2(0.0, eps), t, midWeight, fineWeight);

        float farSwell = 0.24 * (1.0 - smoothstep(1400.0, 3800.0, camDist));
        float slopeGain = 5.4 * normalFade + farSwell;
        vec3 N = normalize(vec3(((hC - hX) / eps) * slopeGain, 1.0, ((hC - hZ) / eps) * slopeGain));

        // Distance seaward from Cinta Costera seawall & southern Casco Viejo bayfront edge
        float shoreX = panamaCoastX(p.y);
        float dEast = p.x - shoreX;
        float dSouth = -2860.0 - p.y;
        float shoreProx = max(0.0, max(dEast, dSouth));

        // Tropical Pacific Panama Bay palette: deep oceanic teal -> bay emerald -> shallow coastal aqua
        float shallowMask = 1.0 - smoothstep(0.0, 140.0, shoreProx);
        float midMask = 1.0 - smoothstep(70.0, 560.0, shoreProx);
        vec3 waterBase = mix(uDeepColor, uMidColor, midMask * 0.72);
        waterBase = mix(waterBase, uShallowColor, shallowMask * 0.68);
        waterBase += vec3(0.014, 0.036, 0.044) * (hC + 0.5) * (0.25 + 0.75 * normalFade);

        // Schlick Fresnel tropical sky & warm golden-hour reflection
        float cosTheta = max(dot(N, V), 0.0);
        float fresnel = 0.035 + 0.68 * pow(1.0 - cosTheta, 4.2);
        float sunReflAlign = pow(max(dot(reflect(-V, N), uSunDir), 0.0), 3.8);
        vec3 reflCol = mix(uSkyHorizon, uSunColor * 1.04, sunReflAlign * 0.66);
        vec3 col = mix(waterBase, reflCol, clamp(fresnel, 0.0, 0.86));

        // Warm Golden-Hour Panama Bay Sun Glitter Path!
        vec3 H = normalize(uSunDir + V);
        float ndh = max(dot(N, H), 0.0);
        float specTight = pow(ndh, mix(32.0, 165.0, normalFade)) * mix(0.30, 1.55, normalFade);
        float specSheen = pow(ndh, 11.0) * 0.28;
        col += uSunColor * (specTight + specSheen);

        // Subtle organic gentle seawall water-lap foam hugging Cinta Costera stone embankment
        float wallZone = 1.0 - smoothstep(0.0, 20.0, shoreProx);
        if (wallZone > 0.01) {
          float foamNoise = fbm3(p * 0.085 + vec2(-t * 0.09, t * 0.07));
          float lap = (1.0 - smoothstep(0.0, 7.5 + foamNoise * 6.5, shoreProx)) * smoothstep(0.32, 0.75, foamNoise + wallZone * 0.32);
          col = mix(col, vec3(0.92, 0.96, 0.98), clamp(lap * 0.62, 0.0, 0.68));
        }

        // Exact FogExp2 atmospheric fade into golden-hour Panama Bay skybox horizon
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(3280, SEA_LEVEL, -1400);
  worldGroup.add(oceanMesh);

  if (wb && Array.isArray(wb.volumetricMaterials)) {
    wb.volumetricMaterials.push(oceanMat);
  }
}

/**
 * 4 Distant Panamax Container Ships anchored peacefully in Panama Bay waiting for the Panama Canal
 * (merged into 1 single vertex-colored mesh = 1 draw call!).
 * Uses strictly IMPOSSIBLE® Navy/Royal-Blue/White/Slate/Gold maritime containers (zero red!).
 */
function _buildPanamaBayContainerShips(worldGroup) {
  const shipSpecs = [
    { x: 480,  z: -620,  yaw: 0.42,  scale: 1.05 },
    { x: 760,  z: -1180, yaw: -0.28, scale: 1.25 },
    { x: 520,  z: -1760, yaw: 0.68,  scale: 1.15 },
    { x: 960,  z: -1980, yaw: -0.52, scale: 1.32 },
  ];

  const containerColors = [0x0d2856, 0x2563eb, 0xffffff, 0x475569, 0xd4a348, 0x1d6a7a];
  const parts = [];

  for (let s = 0; s < shipSpecs.length; s++) {
    const sh = shipSpecs[s];
    const sc = sh.scale;
    const shipLocal = [];

    // Sleek dark-navy steel hull + flared bow
    const hull = new THREE.BoxGeometry(16 * sc, 7.5 * sc, 86 * sc);
    hull.translate(0, 3.0 * sc, 0);
    shipLocal.push(_tintGeometry(hull, 0x0f1d33));

    const bow = new THREE.ConeGeometry(8.2 * sc, 18 * sc, 4);
    bow.rotateY(Math.PI * 0.25);
    bow.rotateX(-Math.PI * 0.5);
    bow.scale(1.0, 0.55, 1.0);
    bow.translate(0, 3.8 * sc, -49 * sc);
    shipLocal.push(_tintGeometry(bow, 0x132642));

    // Crisp white stern navigation bridge superstructure & funnel
    const bridge = new THREE.BoxGeometry(13.5 * sc, 15 * sc, 10.5 * sc);
    bridge.translate(0, 14.0 * sc, 27 * sc);
    shipLocal.push(_tintGeometry(bridge, 0xf8fafc));

    const bridgeWing = new THREE.BoxGeometry(18.5 * sc, 2.2 * sc, 4.2 * sc);
    bridgeWing.translate(0, 19.5 * sc, 25 * sc);
    shipLocal.push(_tintGeometry(bridgeWing, 0xffffff));

    const funnel = new THREE.BoxGeometry(3.8 * sc, 6.2 * sc, 4.8 * sc);
    funnel.translate(0, 23.5 * sc, 30 * sc);
    shipLocal.push(_tintGeometry(funnel, 0x2563eb));

    // Stacked maritime container bays forward of the bridge
    for (let row = 0; row < 4; row++) {
      const zRow = -30 * sc + row * 13.5 * sc;
      const stackH = (5.2 + hash2(s * 7 + row, 2.3) * 4.5) * sc;
      const stack = new THREE.BoxGeometry(13.2 * sc, stackH, 11.2 * sc);
      stack.translate(0, 6.8 * sc + stackH * 0.5, zRow);
      const colHex = containerColors[(s * 3 + row) % containerColors.length];
      shipLocal.push(_tintGeometry(stack, colHex));
    }

    // Transform local ship into Panama Bay world position
    for (const g of shipLocal) {
      g.rotateY(sh.yaw);
      g.translate(sh.x, SEA_LEVEL - 0.6, sh.z);
      parts.push(g);
    }
  }

  const shipsMesh = new THREE.Mesh(
    _mergeBufferGeometries(parts, true),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.18,
    })
  );
  worldGroup.add(shipsMesh);
}

// ============================================================================
// Main Landmark Builder Entry Point
// ============================================================================

/**
 * Build all Drop Zone #12 (Panama City · Punta Pacífica & Cinta Costera) landmarks,
 * rooftop launch deck, animated hovering AStar helicopters, iconic Sail & F&F skyline,
 * inland mid-rises, textured urban city-block ground, sculpted Ancon Hill & Cerro Azul foothills,
 * Cinta Costera waterfront promenade, Pacific Ocean shader, and exact AABB proximity bounds.
 * Lean 26 added draw calls (< 28 budget) -> locked 60 FPS!
 */
export function buildPanamaLandmarks(wb, course, archBounds = []) {
  if (!wb || !course || course.id !== 'panama') return;
  const worldGroup = wb.worldGroup || wb;

  // Align golden-hour Panama Bay skybox so warm sunset glow aligns with sunPos (520, 260, -1100)
  if (wb.skyDome) {
    wb.skyDome.rotation.y = -2.02;
    if ('skyOffsetY' in wb) wb.skyOffsetY = -60;
  }

  // Hide the flat base aBiome placeholder plane -> ZERO ocean Z-fighting & saves 67k tris/frame!
  if (Array.isArray(worldGroup.children)) {
    for (let i = worldGroup.children.length - 1; i >= 0; i--) {
      const obj = worldGroup.children[i];
      if (obj && obj.isMesh && obj.geometry?.attributes?.aBiome) {
        obj.visible = false;
      }
    }
  }

  // Shared high-craft golden-hour coastal architectural PBR materials (PMREM skybox reflections!)
  // Archetype A (White Balcony Coastal Condos): crisp sunlit warm-white slabs + reflective teal-blue glass doors
  const {
    map: coastalAlbedo,
    roughnessMap: coastalRough,
    metalnessMap: coastalMetal,
  } = _createCoastalTowerTextures(wb);
  const coastalMat = new THREE.MeshStandardMaterial({
    map: coastalAlbedo,
    roughnessMap: coastalRough,
    metalnessMap: coastalMetal,
    roughness: 1.0, // driven directly by roughnessMap (~0.78 concrete balconies, ~0.15 sliding glass)
    metalness: 1.0, // driven directly by metalnessMap (~0.04 concrete balconies, ~0.56 sliding glass)
    envMapIntensity: 1.55,
  });

  // Archetype B (Gleaming Blue-Green Glass Corporate Towers & F&F Revolution Corkscrew)
  const emeraldMat = new THREE.MeshStandardMaterial({
    map: _createEmeraldGlassTexture(wb),
    roughness: 0.16,
    metalness: 0.72,
    envMapIntensity: 1.55,
  });

  // JW Marriott Sail Tower: bright sunlit white curved horizontal balconies + coastal glass bays
  const {
    map: sailAlbedo,
    roughnessMap: sailRough,
    metalnessMap: sailMetal,
  } = _createSailFacadeTexture(wb);
  const sailMat = new THREE.MeshStandardMaterial({
    map: sailAlbedo,
    roughnessMap: sailRough,
    metalnessMap: sailMetal,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 1.55,
  });

  // Shared white architectural concrete/steel parts accumulator (Sail arch ribs/balconies + F&F edges/podium/spire + penthouse trim = 1 draw call!)
  const whiteParts = [];
  const helipadPlacements = [];

  // 1. HERO #1: Top-Floor Penthouse / Rooftop Balcony Launch Deck (4 dedicated draw calls + shared white/helipad)
  _buildPenthouseLaunchTower(wb, course, coastalMat, whiteParts, worldGroup, archBounds, helipadPlacements);

  // 2. HERO #2: 4 Hovering Animated Matte-Black AStar Cinema Helicopters (6 instanced draw calls, 1 updater)
  _buildAnimatedHelicopters(wb, course, worldGroup, archBounds);

  // 3. HERO #3: JW Marriott Sail Tower + F&F Revolution Corkscrew Tower + 42 Coastal High-Rises + 52 Inland Mid-Rises (6 draw calls)
  _buildPanamaSkyline(wb, course, coastalMat, emeraldMat, sailMat, whiteParts, worldGroup, archBounds, helipadPlacements);

  // 3b. Unified White Architectural Concrete/Steel Mesh (Sail Arch Ribs + F&F Chamfered Floor Edges/Podium/Spire + Penthouse Trim = 1 draw call!)
  const whiteArchMesh = new THREE.Mesh(
    _mergeBufferGeometries(whiteParts, true),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.48,
      metalness: 0.10,
      envMapIntensity: 1.15,
    })
  );
  whiteArchMesh.castShadow = true;
  whiteArchMesh.receiveShadow = true;
  worldGroup.add(whiteArchMesh);

  // 3c. Shared Rooftop Concrete 'H' Helipads (launch penthouse + mid-rise towers = 1 draw call!)
  _buildRooftopHelipads(wb, worldGroup, helipadPlacements);

  // 4. HERO #4: Textured Urban City-Block Ground, Cinta Costera + Ancon Hill/Cerro Azul Foothills, Avenida Balboa, Traffic, Royal Palms, Ocean & Ships (8 draw calls)
  _buildUrbanCityGround(wb, course, worldGroup);
  _buildCintaCosteraAndAnconHills(course, worldGroup);
  _buildAvenidaBalboa(wb, course, worldGroup);
  _buildMovingCoastalTraffic(wb, course, worldGroup);
  _buildCintaCosteraPalms(course, worldGroup);
  _buildPanamaBayOcean(wb, course, worldGroup);
  _buildPanamaBayContainerShips(worldGroup);
}
