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

/**
 * Drop Zones 7 & 8 for IMPOSSIBLE®: WINGSUIT (Wave 2 AAA Visual Uplevel)
 * - Drop Zone 7: WADI RUM, JORDAN · BURDAH ROCK BRIDGE
 *   · World-Space Tri-Planar + Dune Sunset Fresnel Rim-Lit Sandstone Monoliths (24 sculpted jebels)
 *   · Specular Wind-Rippled Golden Sand Dunes with feathered edge blending
 *   · Sky-high natural Burdah Rock Bridge (z = -740) with massif shoulders & golden sunbeams
 *   · Warm Bedouin campfires & desert tents + drifting golden dust haze
 * - Drop Zone 8: BURJ KHALIFA, DUBAI MARINA · NEON SUPERTALL CANYON
 *   · 465m tiered Y-wing metallic/glass Burj Khalifa launch spire
 *   · 50 illuminated reflecting supertall glass skyscrapers (180m–430m, incl. 2 90°-twisted Cayan towers)
 *   · Vertical architectural cyan/Royal-Blue/gold neon LED strips + rooftop aviation strobe beacons
 *   · Live-scrolling bi-directional glowing highway traffic light trails along marina boulevards
 *   · Live-rippling Fresnel mirror Arabian Gulf marina water + feathered skyscraper light reflections
 *   · Exact 3D AABB proximity bounds (PROXIMITY 2.5x–3.0x when skimming glass facades!)
 *
 * Official IMPOSSIBLE® brand palette ONLY (#000000, #FFFFFF, #0D2856 Navy, #2563EB Royal Blue).
 * Zero Impossible Foods red/black branding. Lean batched/instanced rendering (<22 draw calls added).
 */

export const EXTRA_COURSE_ORDER = ['wadirum', 'dubai'];

export const EXTRA_COURSES = {
  wadirum: {
    id: 'wadirum',
    name: 'WADI RUM',
    country: 'JORDAN',
    subtitle: 'BURDAH ROCK BRIDGE',
    goldTime: 24.5,
    silverTime: 28.0,
    bronzeTime: 32.5,
    skybox: './skyboxes/wadirum.jpg',
    cliffTex: 'wadirum', // Feeds directly into WorldBuilder's Tri-Planar wadirum_albedo + sandstone_normal shader!
    cliffAlbedo: './textures/wadirum_albedo.jpg',
    floorTex: 'sandstone',
    fogColor: 0xc97d56,
    fogDensity: 0.00036,
    sunColor: 0xffb35c,
    sunIntensity: 3.55,
    sunPos: new THREE.Vector3(380, 200, -960),
    hemiSky: 0x9c72a8,
    hemiGround: 0x7d3b1e,
    hemiIntensity: 1.05,
    exposure: 1.13,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 400, 0),
    launchYaw: 0,
    launchPitch: -0.18,
    hasRiver: false,
    riverColor: 0xc97d56,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0,
    pineColor: 0x6b5835,
    skipMeadow: true,
    skipButtresses: true,
    waterfalls: [],
    arches: [
      {
        name: 'Burdah Rock Bridge',
        z: -740,
        dx: 0,
        centerY: 190,
        spanHalfWidth: 46,
        archHeight: 34,
        thickness: 15,
        rotY: 0.12,
      },
    ],
    godRays: false, // Bespoke feathered Dune golden god-rays + Burdah arch sunbeams built in buildExtraLandmarks
    godRayColor: 0xffb960,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0029) * 88 + Math.cos(z * 0.0015) * 26 - 26;
    },
    halfWidth(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      return 108 + progress * 92 + Math.sin(z * 0.0052) * 18;
    },
    floorY(z) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const baseSlope = 30 * (1 - progress) + 6;
      // Smoothly undulating wind-sculpted barchan golden sand dunes along the desert floor
      const duneWave = Math.sin(z * 0.022) * 5.2 + Math.sin(z * 0.051 + 1.1) * 2.4;
      const landingFlatten = 1 - THREE.MathUtils.smoothstep(-z, 1520, 1660);
      return baseSlope + duneWave * landingFlatten;
    },
    wallHeight(z, side) {
      const progress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const raw = 290 - progress * 65 + Math.sin(z * 0.0048 + side * 2.3) * 78 + Math.cos(z * 0.009 + side) * 35;
      return Math.max(120, Math.round(raw / 38) * 38 + 20);
    },
    ringSpecs: [
      { z: -175, dx: -20, y: 342, bankHint: 'DIVE MARTIAN DUNES' },
      { z: -365, dx: 24,  y: 288, bankHint: 'SKIM SANDSTONE JEBEL' },
      { z: -555, dx: 10,  y: 238, bankHint: 'LINE UP BURDAH BRIDGE' },
      { z: -740, dx: 0,   y: 190, bankHint: 'THREAD BURDAH ROCK BRIDGE!', isArch: true },
      { z: -945, dx: -26, y: 146, bankHint: 'CARVE MONOLITH CANYON' },
      { z: -1155, dx: 22, y: 106, bankHint: 'SKIM GOLDEN DUNES' },
      { z: -1365, dx: -12, y: 70, bankHint: 'BEDOUIN CAMP RUN' },
      { z: -1565, dx: 0,  y: 42,  bankHint: 'FLARE FOR LANDING' },
    ],
  },

  dubai: {
    id: 'dubai',
    name: 'BURJ KHALIFA',
    country: 'DUBAI, UAE',
    subtitle: 'DUBAI MARINA SUPERTALL CANYON',
    goldTime: 24.5,
    silverTime: 28.0,
    bronzeTime: 32.5,
    skybox: './skyboxes/dubai.jpg',
    cliffTex: 'granite',
    floorTex: 'granite',
    fogColor: 0x09152d,
    fogDensity: 0.00034,
    sunColor: 0x9ec4ff,
    sunIntensity: 2.1,
    sunPos: new THREE.Vector3(-420, 380, -780),
    hemiSky: 0x2d58a6,
    hemiGround: 0x0b162b,
    hemiIntensity: 1.24,
    exposure: 1.2,
    courseLength: 1680,
    launchPos: new THREE.Vector3(0, 465, 0),
    launchYaw: 0,
    launchPitch: -0.2,
    hasRiver: false, // Bespoke wide Fresnel-mirror Arabian Gulf marina canal built in buildExtraLandmarks
    riverColor: 0x08172e,
    hasChalets: false,
    hasSnowPeaks: false,
    pineDensity: 0,
    pineColor: 0x0d2856,
    skipMeadow: true,
    skipButtresses: true,
    skipLaunchShelf: true,
    flatOuterTerrain: true,
    waterfalls: [],
    arches: [],
    godRays: false,
    godRayColor: 0x2563eb,
    cloudSea: false,
    centerX(z) {
      return Math.sin(z * 0.0028) * 72 + Math.sin(z * 0.0013) * 24;
    },
    halfWidth() {
      return 640;
    },
    floorY() {
      return 4;
    },
    wallHeight() {
      return 0;
    },
    ringSpecs: [
      { z: -175, dx: -14, y: 396, bankHint: 'DROP OFF BURJ SPIRE' },
      { z: -365, dx: 22,  y: 334, bankHint: 'SKIM GLASS CANYON' },
      { z: -555, dx: -24, y: 274, bankHint: 'THREAD TWISTED TOWERS' },
      { z: -745, dx: 20,  y: 218, bankHint: 'SUPERTALL SLALOM!' },
      { z: -945, dx: -22, y: 166, bankHint: 'KNIFE-EDGE MARINA' },
      { z: -1155, dx: 18, y: 118, bankHint: 'SKIM NEON CANYON' },
      { z: -1360, dx: -10, y: 76, bankHint: 'MARINA WATER SPRINT' },
      { z: -1565, dx: 0,  y: 42,  bankHint: 'FLARE FOR HELIPAD' },
    ],
  },
};

/**
 * Evaluate exact 3D AABB proximity & collision against skyscraper / monolith obstacles
 * stored in archBounds (items with `type === 'tower' || type === 'monolith'`).
 */
export function evaluateExtraProximity(pos, bounds = []) {
  let minClearance = Infinity;
  let nearestSource = null;
  let crashed = false;

  for (let i = 0; i < bounds.length; i++) {
    const b = bounds[i];
    if (!b || (b.type !== 'tower' && b.type !== 'monolith')) continue;

    const dzBox = Math.abs(pos.z - b.z) - b.halfD;
    if (dzBox > 26) continue;
    const dxBox = Math.abs(pos.x - b.x) - b.halfW;
    if (dxBox > 26) continue;
    if (pos.y > b.topY + 22 || pos.y < b.baseY - 4) continue;

    const qx = Math.max(0, dxBox);
    const qy = Math.max(0, pos.y - b.topY);
    const qz = Math.max(0, dzBox);
    const dist = Math.sqrt(qx * qx + qy * qy + qz * qz);

    if (dist < 1.65) {
      crashed = true;
      nearestSource = b.label || (b.type === 'tower' ? 'SKYSCRAPER' : 'MONOLITH');
      minClearance = 0;
      break;
    }

    if (dist < minClearance) {
      minClearance = dist;
      nearestSource = b.label || (b.type === 'tower' ? 'SKYSCRAPER' : 'MONOLITH');
    }
  }

  return { clearance: minClearance, nearestSource, crashed };
}

/**
 * Build bespoke AAA landmarks, materials, skybox alignment, live scrolling animations,
 * and obstacle proximity bounds for Wadi Rum (`wadirum`) and Burj Khalifa / Dubai Marina (`dubai`).
 */
export function buildExtraLandmarks(worldBuilder, course, worldGroup, archBounds = []) {
  const towerBounds = [];
  if (!course || !worldGroup) return { towerBounds };

  if (course.id === 'wadirum') {
    _buildWadiRum(worldBuilder, course, worldGroup, archBounds, towerBounds);
  } else if (course.id === 'dubai') {
    _buildDubaiMarina(worldBuilder, course, worldGroup, archBounds, towerBounds);
  }

  return { towerBounds };
}

// ============================================================================
// Shared Internal Helpers
// ============================================================================

function _loadTexture(worldBuilder, url, isColor = true, repeat = null) {
  if (worldBuilder && typeof worldBuilder._loadTex === 'function') {
    return worldBuilder._loadTex(url, isColor, repeat);
  }
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  return tex;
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

function _minDistToRings2D(course, x, z) {
  let minD = Infinity;
  for (const spec of course.ringSpecs) {
    const rx = course.centerX(spec.z) + spec.dx;
    const d = Math.hypot(x - rx, z - spec.z);
    if (d < minD) minD = d;
  }
  return minD;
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

// ============================================================================
// DROP ZONE 7: WADI RUM, JORDAN · BURDAH ROCK BRIDGE (AAA DUNE DUSK)
// ============================================================================

function _createMonolithGeometry(variant = 0) {
  // Sculpted Martian Wadi Rum sandstone jebel with fluted columns, stratified ledges & flared sand apron
  const radialSegs = 18;
  const heightSegs = 16;
  const geo = new THREE.CylinderGeometry(0.45, 1.12, 1.0, radialSegs, heightSegs, false);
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
      const flutes = variant === 0
        ? 1.0 + 0.24 * Math.sin(ang * 5 + 0.7) + 0.14 * Math.cos(ang * 9 - 0.4)
        : 1.0 + 0.28 * Math.cos(ang * 4 + 1.2) + 0.13 * Math.sin(ang * 7 + 0.9);
      const strata = 1.0 + Math.sin(y * Math.PI * 11.0) * 0.068;
      const baseFlare = y < 0.24 ? 1.0 + Math.pow((0.24 - y) / 0.24, 1.55) * 0.54 : 1.0;
      const crownProfile = variant === 0
        ? (y > 0.82 ? 1.0 - Math.pow((y - 0.82) / 0.18, 1.5) * 0.28 : 1.0)
        : (y > 0.74 ? 1.06 - (y - 0.74) * 0.62 : 1.0);
      const organic = 1.0 + fbm2D(Math.cos(ang) * 2.2 + variant * 5.3, y * 4.5 + Math.sin(ang) * 2.2, 3) * 0.24;
      const mult = flutes * strata * baseFlare * crownProfile * organic;
      x *= mult;
      z *= mult;
    } else if (y > 0.9) {
      y += variant === 0 ? 0.045 : 0.015;
    }

    pos.setXYZ(i, x, y, z);
    uv.setXY(i, (ang / (Math.PI * 2) + 0.5) * 3.0, y * 2.4);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * World-Space Tri-Planar + Dune Golden-Hour Sunset Rim-Lit Sandstone Material
 * Supports InstancedMesh (#ifdef USE_INSTANCING) for razor-sharp close-up strata & golden rim glow!
 */
function _createWadiMonolithMaterial(worldBuilder, course) {
  const wadiAlbedo = _loadTexture(worldBuilder, './textures/wadirum_albedo.jpg', true);
  const sandNormal = _loadTexture(worldBuilder, './textures/sandstone_normal.jpg', false);
  const sandRough = _loadTexture(worldBuilder, './textures/sandstone_rough.jpg', false);

  const mat = new THREE.MeshStandardMaterial({
    map: wadiAlbedo,
    normalMap: sandNormal,
    roughnessMap: sandRough,
    roughness: 0.86,
    metalness: 0.04,
  });

  const sunDir = course.sunPos.clone().normalize();
  mat.customProgramCacheKey = () => 'wadirum_monolith_rim_triplanar_v2';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = { value: sunDir };
    shader.uniforms.uRimColor = { value: new THREE.Color(0xffb454) };
    shader.uniforms.uShadowViolet = { value: new THREE.Color(0x523659) };
    shader.uniforms.uSandApron = { value: new THREE.Color(0xd9904c) };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWadiWorldPos;
        varying vec3 vWadiWorldNorm;
        varying float vLocalY;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vLocalY = transformed.y;
        vec4 wLocalP = vec4( transformed, 1.0 );
        vec3 wLocalN = objectNormal;
        #ifdef USE_INSTANCING
          wLocalP = instanceMatrix * wLocalP;
          wLocalN = mat3( instanceMatrix ) * wLocalN;
        #endif
        vec4 wWP = modelMatrix * wLocalP;
        vWadiWorldPos = wWP.xyz;
        vWadiWorldNorm = normalize( mat3( modelMatrix ) * wLocalN );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uRimColor;
        uniform vec3 uShadowViolet;
        uniform vec3 uSandApron;
        varying vec3 vWadiWorldPos;
        varying vec3 vWadiWorldNorm;
        varying float vLocalY;`
      )
      .replace(
        '#include <map_fragment>',
        `
        vec3 wN = normalize( vWadiWorldNorm );
        vec3 wBlend = pow( abs( wN ), vec3( 4.0 ) );
        wBlend /= ( wBlend.x + wBlend.y + wBlend.z + 1e-5 );

        // World-space tri-planar sampling -> crisp horizontal sandstone strata at any proximity!
        vec3 cX = texture2D( map, vec2( vWadiWorldPos.z, vWadiWorldPos.y ) * 0.032 ).rgb;
        vec3 cY = texture2D( map, vec2( vWadiWorldPos.x, vWadiWorldPos.z ) * 0.032 ).rgb;
        vec3 cZ = texture2D( map, vec2( vWadiWorldPos.x, vWadiWorldPos.y ) * 0.032 ).rgb;
        vec3 triCol = cX * wBlend.x + cY * wBlend.y + cZ * wBlend.z;

        // Horizontal sedimentary erosion banding & rust ochre contrast
        float band = sin( vWadiWorldPos.y * 0.21 + sin( vWadiWorldPos.x * 0.025 ) * 2.5 ) * 0.5 + 0.5;
        vec3 strataTint = mix( vec3(0.76, 0.38, 0.22), vec3(1.16, 0.80, 0.54), band );
        vec3 rockFinal = clamp( (triCol - 0.35) * 1.22 + 0.35, 0.06, 1.2 ) * strataTint;

        // Smooth wind-blown golden sand apron blending at the base of each monolith!
        float apronMask = 1.0 - smoothstep( 0.04, 0.20, vLocalY );
        rockFinal = mix( rockFinal, uSandApron * (0.85 + 0.3 * triCol.r), apronMask * 0.78 );

        diffuseColor.rgb *= rockFinal;
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Dune Sunset Golden Grazing Rim-Light + Subtle Twilight Violet Shadow Fill
        vec3 wViewDir = normalize( cameraPosition - vWadiWorldPos );
        vec3 wNorm = normalize( vWadiWorldNorm );
        float fresnel = pow( 1.0 - max( dot( wNorm, wViewDir ), 0.0 ), 2.6 );
        float sunWrap = smoothstep( -0.25, 0.85, dot( wNorm, uSunDir ) );
        float backLitRim = smoothstep( -0.1, 0.9, dot( -wViewDir, uSunDir ) );
        float rimPower = fresnel * (0.35 + 0.65 * max( sunWrap, backLitRim )) * smoothstep( 0.08, 0.45, vLocalY );
        totalEmissiveRadiance += uRimColor * rimPower * 0.52;
        totalEmissiveRadiance += uShadowViolet * (1.0 - sunWrap) * 0.07;
        `
      );
  };

  return mat;
}

/**
 * Specular Wind-Rippled Golden Sand Dune Material with micro-ripple glints & feathered edge fade
 */
function _createSpecularDuneMaterial(worldBuilder, course) {
  const duneNormal = _loadTexture(worldBuilder, './textures/sandstone_normal.jpg', false, [16, 84]);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xd98f4d,
    normalMap: duneNormal,
    normalScale: new THREE.Vector2(0.42, 0.24),
    roughness: 0.62,
    metalness: 0.08,
    transparent: true,
  });

  const sunDir = course.sunPos.clone().normalize();
  mat.customProgramCacheKey = () => 'wadirum_specular_dunes_v2';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = { value: sunDir };
    shader.uniforms.uGoldGlint = { value: new THREE.Color(0xffc870) };
    shader.uniforms.uTroughTint = { value: new THREE.Color(0x9e512e) };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vDuneWorldPos;
        varying float vEdgeMask;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vDuneWorldPos = (modelMatrix * vec4( transformed, 1.0 )).xyz;
        // Edge feather encoded in uv.x (0..1 across valley floor width)
        vEdgeMask = smoothstep( 0.0, 0.16, uv.x ) * (1.0 - smoothstep( 0.84, 1.0, uv.x ));`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uGoldGlint;
        uniform vec3 uTroughTint;
        varying vec3 vDuneWorldPos;
        varying float vEdgeMask;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // Layered wind-sculpted asymmetric barchan sand ripples!
        float rip1 = sin( vDuneWorldPos.z * 0.55 + vDuneWorldPos.x * 0.14 + sin(vDuneWorldPos.x * 0.05) * 1.8 );
        float rip2 = sin( vDuneWorldPos.z * 1.85 - vDuneWorldPos.x * 0.35 ) * 0.45;
        float ridge = smoothstep( -0.5, 0.85, rip1 * 0.72 + rip2 * 0.28 );
        diffuseColor.rgb = mix( uTroughTint, diffuseColor.rgb * 1.18, ridge );
        diffuseColor.a *= vEdgeMask;
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Warm molten-gold low-angle grazing specular shimmer along sand ripple crests
        vec3 dView = normalize( cameraPosition - vDuneWorldPos );
        vec3 dHalf = normalize( uSunDir + dView );
        float microRip = sin( vDuneWorldPos.z * 1.85 + vDuneWorldPos.x * 0.25 ) * 0.5 + 0.5;
        float specGlint = pow( max( dot( vec3(0.0, 1.0, 0.0), dHalf ), 0.0 ), 18.0 );
        float quartzSpark = pow( max( sin( vDuneWorldPos.x * 3.7 ) * cos( vDuneWorldPos.z * 4.1 ), 0.0 ), 10.0 );
        totalEmissiveRadiance += uGoldGlint * (specGlint * (0.28 + 0.48 * microRip) + quartzSpark * 0.18) * vEdgeMask;
        `
      );
  };

  return mat;
}

function _buildWadiRum(worldBuilder, course, worldGroup, archBounds, towerBounds) {
  // Align skybox so the blazing Dune violet-gold sunset horizon sits dead ahead down -Z
  if (worldBuilder && worldBuilder.skyDome) {
    worldBuilder.skyDome.rotation.y = 0.82;
    if ('skyOffsetY' in worldBuilder) worldBuilder.skyOffsetY = -105;
  }

  // 1. Specular Wind-Rippled Golden Sand Dune Floor Ribbon (1 draw call, soft feathered edges!)
  const duneSegZ = 140;
  const duneCols = 14;
  const dunePositions = [];
  const duneUvs = [];
  const duneIndices = [];
  for (let iz = 0; iz <= duneSegZ; iz++) {
    const tz = iz / duneSegZ;
    const z = 40 + (-1920 - 40) * tz;
    const cx = course.centerX(z);
    const hw = course.halfWidth(z) * 0.78;
    const baseFl = course.floorY(z);
    for (let ix = 0; ix <= duneCols; ix++) {
      const tx = ix / duneCols;
      const x = cx + (tx * 2 - 1) * hw;
      const crossDune = Math.sin(x * 0.045 + z * 0.018) * 2.1 * (1 - Math.abs(tx * 2 - 1) * 0.55);
      const landingFlat = 1 - THREE.MathUtils.smoothstep(-z, 1520, 1660);
      const y = baseFl + crossDune * landingFlat + 0.65;
      dunePositions.push(x, y, z);
      // Keep uv.x in [0..1] for smooth edge feathering in shader
      duneUvs.push(tx, tz * 28);
    }
  }
  for (let iz = 0; iz < duneSegZ; iz++) {
    for (let ix = 0; ix < duneCols; ix++) {
      const a = iz * (duneCols + 1) + ix;
      const b = a + 1;
      const c = a + duneCols + 1;
      const d = c + 1;
      duneIndices.push(a, b, c, b, d, c); // Upward +Y normals!
    }
  }
  const duneGeo = new THREE.BufferGeometry();
  duneGeo.setAttribute('position', new THREE.Float32BufferAttribute(dunePositions, 3));
  duneGeo.setAttribute('uv', new THREE.Float32BufferAttribute(duneUvs, 2));
  duneGeo.setIndex(duneIndices);
  duneGeo.computeVertexNormals();

  const duneMesh = new THREE.Mesh(duneGeo, _createSpecularDuneMaterial(worldBuilder, course));
  duneMesh.receiveShadow = true;
  worldGroup.add(duneMesh);

  // 2. 24 Colossal Sculpted Dune Rim-Lit Martian Sandstone Jebels / Monoliths (2 InstancedMesh draw calls!)
  const monolithMat = _createWadiMonolithMaterial(worldBuilder, course);
  const spireGeo = _createMonolithGeometry(0);
  const mesaGeo = _createMonolithGeometry(1);

  const spireCount = 12;
  const mesaCount = 12;
  const spireInst = new THREE.InstancedMesh(spireGeo, monolithMat, spireCount);
  const mesaInst = new THREE.InstancedMesh(mesaGeo, monolithMat, mesaCount);
  spireInst.castShadow = true;
  spireInst.receiveShadow = true;
  mesaInst.castShadow = true;
  mesaInst.receiveShadow = true;

  const flightPts = _buildFlightPolyline(course);
  const dummy = new THREE.Object3D();
  const monoCol = new THREE.Color();
  const monoPalette = [0xf0a375, 0xe08d5e, 0xd47a4d, 0xf5b382, 0xc96c42];

  let spireIdx = 0;
  let mesaIdx = 0;

  // 4 Hero Slalom Proximity Monoliths placed cleanly 7.4–9.6m off the outer bank of Rings 2, 3, 5 & 6
  // so threading the Wadi Rum canyon naturally triggers PROXIMITY 2.2x–2.8x! while keeping ring centers 100% clear.
  const heroSlalomIndices = new Map([
    [3,  { ringIdx: 1, side:  1, gap: 9.2, h: 315, r: 24 }], // Ring 2 (z=-365, dx=+24)
    [6,  { ringIdx: 2, side: -1, gap: 7.4, h: 295, r: 23 }], // Ring 3 (z=-555, dx=+10)
    [13, { ringIdx: 4, side: -1, gap: 7.2, h: 275, r: 24 }], // Ring 5 (z=-945, dx=-26)
    [16, { ringIdx: 5, side:  1, gap: 8.4, h: 255, r: 22 }], // Ring 6 (z=-1155, dx=+22)
  ]);

  for (let i = 0; i < 24; i++) {
    let z = -125 - i * 62 + (hash2(i, 1.9) - 0.5) * 18;
    let side = i % 2 === 0 ? -1 : 1;
    let baseRadius;
    let x;
    let height;
    let depthScale;

    if (heroSlalomIndices.has(i)) {
      const hero = heroSlalomIndices.get(i);
      const spec = course.ringSpecs[hero.ringIdx];
      z = spec.z - 14; // slightly past ring plane so it frames the exit carve dramatically!
      side = hero.side;
      baseRadius = hero.r;
      depthScale = hero.r * 0.92;
      height = hero.h;
      const ringX = course.centerX(spec.z) + spec.dx;
      const boundHalfW = baseRadius * 0.72;
      x = ringX + side * (boundHalfW + hero.gap);
      // Ensure the polyline between consecutive rings always keeps >= 6.8m safe clearance
      let guard = 0;
      while (_distToPolyline2D(flightPts, x, z) < boundHalfW + 6.8 && guard < 6) {
        x += side * 2.0;
        guard++;
      }
    } else {
      const cx = course.centerX(z);
      const hw = course.halfWidth(z);
      const isInnerHero = i % 3 !== 2;
      baseRadius = isInnerHero ? 21 + hash2(i, 3.7) * 16 : 32 + hash2(i, 4.3) * 24;
      let lateral = isInnerHero
        ? 48 + hash2(i, 5.1) * 32
        : hw * 0.72 + hash2(i, 6.2) * 52;

      if (Math.abs(z + 740) < 88) {
        lateral = Math.max(lateral, 98);
      }

      x = cx + side * lateral;
      const safeMin = baseRadius + 18;
      let guard = 0;
      while ((_distToPolyline2D(flightPts, x, z) < safeMin || _minDistToRings2D(course, x, z) < baseRadius + 24) && guard < 8) {
        x += side * 12;
        guard++;
      }

      height = isInnerHero
        ? 172 + hash2(i, 8.4) * 158
        : 240 + hash2(i, 9.7) * 175;
      depthScale = baseRadius * (0.85 + hash2(i, 11.3) * 0.45);
    }

    const baseY = course.floorY(z) - 6;

    dummy.position.set(x, baseY, z);
    dummy.rotation.set(0, hash2(i, 13.1) * Math.PI * 2, side * (hash2(i, 14.5) - 0.5) * 0.05);
    dummy.scale.set(baseRadius, height, depthScale);
    dummy.updateMatrix();

    monoCol.setHex(monoPalette[i % monoPalette.length]).offsetHSL(0, 0, (hash2(i, 16.2) - 0.5) * 0.07);

    if (i % 2 === 0 && spireIdx < spireCount) {
      spireInst.setMatrixAt(spireIdx, dummy.matrix);
      spireInst.setColorAt(spireIdx, monoCol);
      spireIdx++;
    } else {
      mesaInst.setMatrixAt(mesaIdx, dummy.matrix);
      mesaInst.setColorAt(mesaIdx, monoCol);
      mesaIdx++;
    }

    const bound = {
      type: 'monolith',
      label: 'MONOLITH',
      x,
      z,
      halfW: baseRadius * 0.72,
      halfD: depthScale * 0.72,
      baseY,
      topY: baseY + height,
    };
    archBounds.push(bound);
    towerBounds.push(bound);
  }

  spireInst.count = spireIdx;
  mesaInst.count = mesaIdx;
  spireInst.instanceMatrix.needsUpdate = true;
  mesaInst.instanceMatrix.needsUpdate = true;
  if (spireInst.instanceColor) spireInst.instanceColor.needsUpdate = true;
  if (mesaInst.instanceColor) mesaInst.instanceColor.needsUpdate = true;
  worldGroup.add(spireInst, mesaInst);

  // 3. Burdah Rock Bridge Flanking Sandstone Massif Shoulders (1 InstancedMesh draw call)
  const shoulderInst = new THREE.InstancedMesh(mesaGeo, monolithMat, 2);
  shoulderInst.castShadow = true;
  shoulderInst.receiveShadow = true;
  const archZ = -740;
  const archCx = course.centerX(archZ);
  [-1, 1].forEach((side, idx) => {
    dummy.position.set(archCx + side * 74, course.floorY(archZ) - 10, archZ);
    dummy.rotation.set(0, side > 0 ? 0.4 : 2.5, 0);
    dummy.scale.set(36, 255, 34);
    dummy.updateMatrix();
    shoulderInst.setMatrixAt(idx, dummy.matrix);
  });
  shoulderInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(shoulderInst);

  // 4. Warm Glowing Golden Dune God-Rays + Focused Burdah Rock Bridge Sunbeams (1 InstancedMesh draw call!)
  const rayTex = _loadTexture(worldBuilder, './textures/godray_beam.png', true);
  const rayGeo = new THREE.PlaneGeometry(135, 640);
  const rayMat = new THREE.MeshBasicMaterial({
    map: rayTex,
    color: 0xffba63,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rayCount = 10;
  const rayInst = new THREE.InstancedMesh(rayGeo, rayMat, rayCount);
  for (let i = 0; i < 8; i++) {
    const z = -220 - i * 185;
    const cx = course.centerX(z);
    dummy.position.set(cx + (i % 2 === 0 ? -30 : 34), 245, z);
    dummy.rotation.set(0, 0.22 + (i % 3) * 0.08, 0.44);
    dummy.scale.set(1.0 + (i % 2) * 0.25, 1.0, 1.0);
    dummy.updateMatrix();
    rayInst.setMatrixAt(i, dummy.matrix);
  }
  // Two hero golden sunbeam shafts slanting dramatically through Burdah Rock Bridge!
  [-14, 16].forEach((offX, idx) => {
    dummy.position.set(archCx + offX, 205, archZ - 14 + idx * 10);
    dummy.rotation.set(0, 0.14, 0.36);
    dummy.scale.set(0.75, 0.85, 1.0);
    dummy.updateMatrix();
    rayInst.setMatrixAt(8 + idx, dummy.matrix);
  });
  rayInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(rayInst);

  // 5. Subtle Warm Bedouin Campfire Pinpoints + Desert Tents on the Sand Dunes (3 draw calls total!)
  const campCount = 10;
  const tentGeo = new THREE.ConeGeometry(4.2, 3.2, 4);
  tentGeo.rotateY(Math.PI * 0.25);
  tentGeo.scale(1.35, 1.0, 0.9);
  tentGeo.translate(0, 1.6, 0);
  const tentMat = new THREE.MeshStandardMaterial({ color: 0x261d1a, roughness: 0.94 });

  const emberGeo = new THREE.SphereGeometry(1.0, 8, 6);
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xffcc70 });

  const glowTex = _loadTexture(worldBuilder, './textures/mist_puff.png', true);
  const glowGeo = new THREE.PlaneGeometry(20, 20);
  const glowMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xff8c2b,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const tentInst = new THREE.InstancedMesh(tentGeo, tentMat, campCount);
  const emberInst = new THREE.InstancedMesh(emberGeo, emberMat, campCount);
  const glowInst = new THREE.InstancedMesh(glowGeo, glowMat, campCount);

  for (let i = 0; i < campCount; i++) {
    const z = -260 - i * 128 + (hash2(i, 21.3) - 0.5) * 28;
    const cx = course.centerX(z);
    const side = i % 2 === 0 ? 1 : -1;
    const x = cx + side * (22 + hash2(i, 23.7) * 34);
    const y = course.floorY(z) + 0.65;

    dummy.position.set(x + side * 6.5, y, z + 3.5);
    dummy.rotation.set(0, hash2(i, 25.1) * Math.PI * 2, 0);
    dummy.scale.setScalar(0.85 + hash2(i, 27.4) * 0.45);
    dummy.updateMatrix();
    tentInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 0.85, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    emberInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 4.4, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.95 + hash2(i, 29.8) * 0.55);
    dummy.updateMatrix();
    glowInst.setMatrixAt(i, dummy.matrix);
  }
  tentInst.instanceMatrix.needsUpdate = true;
  emberInst.instanceMatrix.needsUpdate = true;
  glowInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(tentInst, emberInst, glowInst);

  // 6. Low Golden Desert Dust Haze Veils drifting across the sand sea (1 InstancedMesh draw call!)
  const hazeGeo = new THREE.PlaneGeometry(180, 56);
  const hazeMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xe69b5c,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const hazeCount = 12;
  const hazeInst = new THREE.InstancedMesh(hazeGeo, hazeMat, hazeCount);
  for (let i = 0; i < hazeCount; i++) {
    const z = -190 - i * 125;
    const cx = course.centerX(z);
    dummy.position.set(cx + (hash2(i, 31.4) - 0.5) * 90, course.floorY(z) + 22, z);
    dummy.rotation.set(0, (hash2(i, 33.1) - 0.5) * 0.35, 0);
    dummy.scale.set(1.0 + hash2(i, 34.8) * 0.6, 1.0, 1.0);
    dummy.updateMatrix();
    hazeInst.setMatrixAt(i, dummy.matrix);
  }
  hazeInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(hazeInst);
}

// ============================================================================
// DROP ZONE 8: BURJ KHALIFA, DUBAI MARINA · NEON SUPERTALL CANYON (AAA)
// ============================================================================

function _createWaterRippleNormalTex() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const twoPi = Math.PI * 2;
  for (let y = 0; y < size; y++) {
    const v = (y / size) * twoPi;
    for (let x = 0; x < size; x++) {
      const u = (x / size) * twoPi;
      const dx =
        Math.cos(u * 3 + v * 2) * 0.28 +
        Math.cos(u * 7 - v * 5) * 0.16 +
        Math.cos(u * 13 + v * 9) * 0.08;
      const dy =
        Math.sin(u * 2 + v * 4) * 0.3 +
        Math.sin(-u * 6 + v * 8) * 0.18 +
        Math.sin(u * 11 - v * 12) * 0.08;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(156, 156);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural feathered skyscraper water-reflection streak texture:
 * Bright near the seawall, breaking into shimmering horizontal ripple bars across the dark marina!
 */
function _createWaterReflectionTex() {
  const w = 64;
  const h = 64;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const ty = y / (h - 1);
    const edgeZ = Math.sin(ty * Math.PI); // soft Z taper
    for (let x = 0; x < w; x++) {
      const tx = x / (w - 1);
      const edgeX = Math.sin(tx * Math.PI); // soft X taper
      const rippleBar = 0.55 + 0.45 * Math.sin(tx * Math.PI * 14 + Math.sin(ty * Math.PI * 6) * 1.4);
      const glow = Math.pow(edgeX, 1.35) * Math.pow(edgeZ, 1.2) * rippleBar;
      const v = Math.round(THREE.MathUtils.clamp(glow, 0, 1) * 255);
      const idx = (y * w + x) * 4;
      data[idx] = v;
      data[idx + 1] = v;
      data[idx + 2] = v;
      data[idx + 3] = v;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural scrolling highway traffic light-trail texture (white headlights & warm gold streaks, zero red!).
 */
function _createTrafficStreamTex(isGoldPrimary = true) {
  const w = 32;
  const h = 256;
  const data = new Uint8Array(w * h * 4);
  const streaks = [
    { lane: 0.28, y0: 0.04, len: 0.14, col: isGoldPrimary ? [255, 212, 96] : [248, 250, 252] },
    { lane: 0.72, y0: 0.18, len: 0.18, col: [255, 255, 255] },
    { lane: 0.28, y0: 0.36, len: 0.16, col: [56, 189, 248] }, // IMPOSSIBLE cyan accent
    { lane: 0.72, y0: 0.52, len: 0.20, col: [251, 191, 36] }, // Dubai gold trail
    { lane: 0.28, y0: 0.70, len: 0.15, col: [255, 255, 255] },
    { lane: 0.72, y0: 0.84, len: 0.13, col: isGoldPrimary ? [251, 191, 36] : [56, 189, 248] },
  ];

  for (let y = 0; y < h; y++) {
    const ty = y / h;
    for (let x = 0; x < w; x++) {
      const tx = x / w;
      let r = 12;
      let g = 24;
      let b = 46;
      let a = 55;
      for (const s of streaks) {
        const dx = Math.abs(tx - s.lane);
        if (dx < 0.16) {
          let dy = ty - s.y0;
          if (dy < 0) dy += 1.0;
          if (dy >= 0 && dy <= s.len) {
            const along = 1.0 - dy / s.len; // bright head fading to comet tail!
            const across = 1.0 - dx / 0.16;
            const p = Math.pow(along, 1.4) * Math.pow(across, 1.3);
            r = Math.min(255, r + s.col[0] * p);
            g = Math.min(255, g + s.col[1] * p);
            b = Math.min(255, b + s.col[2] * p);
            a = Math.min(255, a + 240 * p);
          }
        }
      }
      const idx = (y * w + x) * 4;
      data[idx] = Math.round(r);
      data[idx + 1] = Math.round(g);
      data[idx + 2] = Math.round(b);
      data[idx + 3] = Math.round(a);
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 18);
  tex.needsUpdate = true;
  return tex;
}

function _createSkyscraperArchetype(archetype, baseH, uvX, uvY) {
  const parts = [];
  if (archetype === 0) {
    const lower = new THREE.BoxGeometry(1.0, baseH * 0.68, 1.0);
    lower.translate(0, baseH * 0.34, 0);
    _tileWallUVs(lower, uvX, uvY * 0.68);
    parts.push(lower);

    const upper = new THREE.BoxGeometry(0.76, baseH * 0.32, 0.76);
    upper.translate(0, baseH * 0.84, 0);
    _tileWallUVs(upper, uvX * 0.8, uvY * 0.32);
    parts.push(upper);
  } else if (archetype === 1) {
    const shaft = new THREE.BoxGeometry(1.0, baseH * 0.78, 1.0);
    shaft.translate(0, baseH * 0.39, 0);
    _tileWallUVs(shaft, uvX, uvY * 0.78);
    parts.push(shaft);

    const crown = new THREE.BoxGeometry(0.7, baseH * 0.16, 0.7);
    crown.translate(0, baseH * 0.86, 0);
    _tileWallUVs(crown, uvX * 0.75, uvY * 0.16);
    parts.push(crown);

    const lantern = new THREE.CylinderGeometry(0.18, 0.34, baseH * 0.06, 8);
    lantern.translate(0, baseH * 0.97, 0);
    parts.push(lantern);
  } else {
    const main = new THREE.BoxGeometry(1.0, baseH, 0.82);
    main.translate(0, baseH * 0.5, 0);
    _tileWallUVs(main, uvX, uvY);
    parts.push(main);

    const wing = new THREE.BoxGeometry(0.54, baseH * 0.82, 1.04);
    wing.translate(0, baseH * 0.41, 0);
    _tileWallUVs(wing, uvX * 0.6, uvY * 0.82);
    parts.push(wing);
  }
  return _mergeBufferGeometries(parts);
}

function _tileWallUVs(boxGeo, repX, repY) {
  const uv = boxGeo.attributes.uv;
  const norm = boxGeo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(norm.getY(i)) > 0.5) {
      uv.setXY(i, 0.02, 0.02);
    } else {
      uv.setXY(i, uv.getX(i) * repX, uv.getY(i) * repY);
    }
  }
}

function _createCayanTwistedTowerGeo(width, height, depth) {
  const geo = new THREE.BoxGeometry(width, height, depth, 4, 28, 4);
  geo.translate(0, height * 0.5, 0);

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / height, 0, 1);

    const angle = t * Math.PI * 0.5;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    pos.setXYZ(i, x * ca - z * sa, y, x * sa + z * ca);

    if (Math.abs(norm.getY(i)) > 0.5) {
      uv.setXY(i, 0.02, 0.02);
    } else {
      uv.setXY(i, uv.getX(i) * 2.0, uv.getY(i) * 11.0);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function _tileCylUVs(cylGeo, repX, repY) {
  const uv = cylGeo.attributes.uv;
  const norm = cylGeo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(norm.getY(i)) > 0.5) {
      uv.setXY(i, 0.02, 0.02);
    } else {
      uv.setXY(i, uv.getX(i) * repX, uv.getY(i) * repY);
    }
  }
}

function _buildBurjKhalifaSpire(course, worldGroup, glassMat, archBounds, towerBounds) {
  const spireGroup = new THREE.Group();
  const launchY = course.launchPos.y; // 465m
  const coreZ = 24;

  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4f0,
    roughness: 0.2,
    metalness: 0.92,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0d2856,
    roughness: 0.3,
    metalness: 0.74,
  });
  const ledCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const ledBlueMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });

  const glassParts = [];
  const steelParts = [];
  const ledParts = [];

  const coreCyl = new THREE.CylinderGeometry(8.5, 18.5, launchY + 35, 12);
  coreCyl.translate(0, (launchY + 35) * 0.5, coreZ);
  _tileCylUVs(coreCyl, 3.0, 15.0);
  glassParts.push(coreCyl);

  const wingAngles = [Math.PI, Math.PI / 3, -Math.PI / 3];
  const tierHeights = [140, 225, 305, 385, 456];
  for (let w = 0; w < 3; w++) {
    const a = wingAngles[w];
    const dirX = Math.sin(a);
    const dirZ = Math.cos(a);

    for (let t = 0; t < tierHeights.length; t++) {
      const h = tierHeights[t] - (w === 0 ? 0 : t * 14);
      const distOut = 26 - t * 3.8;
      const rad = 11.5 - t * 1.45;
      const lobe = new THREE.CylinderGeometry(rad * 0.86, rad, h, 10);
      lobe.translate(dirX * distOut, h * 0.5, coreZ + dirZ * distOut);
      _tileCylUVs(lobe, 2.0, Math.max(4, Math.round(h / 32)));
      glassParts.push(lobe);

      const collar = new THREE.CylinderGeometry(rad * 0.98, rad * 0.98, 2.2, 10);
      collar.translate(dirX * distOut, h + 0.8, coreZ + dirZ * distOut);
      steelParts.push(collar);

      const ring = new THREE.CylinderGeometry(rad * 1.02, rad * 1.02, 0.95, 10, 1, true);
      ring.translate(dirX * distOut, h + 2.1, coreZ + dirZ * distOut);
      ledParts.push(ring);
    }

    // Gleaming vertical brushed-aluminum architectural spine rib running up each Y-wing nose!
    const spine = new THREE.BoxGeometry(1.4, launchY * 0.94, 1.4);
    spine.translate(dirX * 19.5, launchY * 0.47, coreZ + dirZ * 19.5);
    steelParts.push(spine);
  }

  // Cantilevered brushed-steel Sky Observation Launch Deck extending under the BASE exit platform (z = 0)
  const cantArm = new THREE.BoxGeometry(11.5, 3.6, 26);
  cantArm.translate(0, launchY - 4.8, 10);
  steelParts.push(cantArm);

  const cantSupport = new THREE.BoxGeometry(6.5, 18, 18);
  cantSupport.translate(0, launchY - 15, 14);
  steelParts.push(cantSupport);

  const deckGlow = new THREE.BoxGeometry(12.2, 0.55, 26.2);
  deckGlow.translate(0, launchY - 3.0, 10);
  ledParts.push(deckGlow);

  // Iconic tapering stainless-steel pinnacle needle soaring above the observation deck at z = +26
  const upperSpire = new THREE.CylinderGeometry(3.2, 8.2, 58, 10);
  upperSpire.translate(0, launchY + 26, coreZ + 2);
  steelParts.push(upperSpire);

  const needle = new THREE.CylinderGeometry(0.18, 2.6, 78, 8);
  needle.translate(0, launchY + 90, coreZ + 2);
  steelParts.push(needle);

  const needleBeacon = new THREE.SphereGeometry(1.4, 8, 8);
  needleBeacon.translate(0, launchY + 129, coreZ + 2);
  ledParts.push(needleBeacon);

  const burjGlassMesh = new THREE.Mesh(_mergeBufferGeometries(glassParts), glassMat);
  const burjSteelMesh = new THREE.Mesh(_mergeBufferGeometries(steelParts), brushedSteelMat);
  const burjLedMesh = new THREE.Mesh(_mergeBufferGeometries(ledParts), ledCyanMat);

  const trimDeck = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.8, 14), darkTrimMat);
  trimDeck.position.set(0, launchY - 2.95, 1.5);
  const blueRim = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.28, 14.4), ledBlueMat);
  blueRim.position.set(0, launchY - 2.58, 1.5);

  spireGroup.add(burjGlassMesh, burjSteelMesh, burjLedMesh, trimDeck, blueRim);
  worldGroup.add(spireGroup);

  const burjBound = {
    type: 'tower',
    label: 'SKYSCRAPER',
    x: 0,
    z: coreZ + 2,
    halfW: 16,
    halfD: 11,
    baseY: 0,
    topY: launchY + 120,
  };
  archBounds.push(burjBound);
  towerBounds.push(burjBound);
}

/**
 * Mirror Arabian Gulf Marina Water Material with grazing Fresnel sky sheen & twilight wave shimmer
 */
function _createDubaiWaterMaterial(waterNormal) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x051026,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 0.06,
    metalness: 0.92,
    emissive: 0x081b3d,
    emissiveIntensity: 0.25,
  });

  mat.customProgramCacheKey = () => 'dubai_marina_fresnel_water_v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHorizonGlow = { value: new THREE.Color(0x28559a) };
    shader.uniforms.uGoldHorizon = { value: new THREE.Color(0x7a5c44) };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWaterWP = (modelMatrix * vec4( transformed, 1.0 )).xyz;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uHorizonGlow;
        uniform vec3 uGoldHorizon;
        varying vec3 vWaterWP;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 wV = normalize( cameraPosition - vWaterWP );
        float wFresnel = pow( 1.0 - max( wV.y, 0.0 ), 3.2 );
        float shimmer = 0.72 + 0.28 * sin( vWaterWP.z * 0.22 + sin( vWaterWP.x * 0.12 ) * 2.0 );
        vec3 skySheen = mix( uHorizonGlow, uGoldHorizon, smoothstep( -1600.0, -400.0, vWaterWP.z ) * 0.28 );
        totalEmissiveRadiance += skySheen * wFresnel * shimmer * 0.65;
        `
      );
  };

  return mat;
}

function _buildDubaiMarina(worldBuilder, course, worldGroup, archBounds, towerBounds) {
  // Align Dubai twilight skybox so glowing Marina skyline & Gulf horizon face straight down -Z
  if (worldBuilder && worldBuilder.skyDome) {
    worldBuilder.skyDome.rotation.y = 1.22;
    if ('skyOffsetY' in worldBuilder) worldBuilder.skyOffsetY = -85;
  }

  // Hide the unused dirt heightfield mesh in Dubai -> ZERO water Z-fighting & saves 67k triangles/frame!
  for (let i = worldGroup.children.length - 1; i >= 0; i--) {
    const obj = worldGroup.children[i];
    if (obj.isMesh && obj.geometry?.attributes?.aBiome) {
      obj.visible = false;
    }
  }

  // Shared High-Reflectance Supertall Illuminated Glass Curtain Wall Material (albedo + emissive!)
  const glassAlbedo = _loadTexture(worldBuilder, './textures/dubai_glass_albedo.jpg', true, [1, 1]);
  const glassEmissive = _loadTexture(worldBuilder, './textures/dubai_glass_emissive.jpg', true, [1, 1]);
  const glassMat = new THREE.MeshStandardMaterial({
    map: glassAlbedo,
    emissiveMap: glassEmissive,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.85,
    roughness: 0.12,
    metalness: 0.84,
    envMapIntensity: 1.55,
  });

  // 1. Iconic Tiered Y-Wing Burj Khalifa Launch Spire behind/under launch pad (5 draw calls)
  _buildBurjKhalifaSpire(course, worldGroup, glassMat, archBounds, towerBounds);

  // 2. Live-Rippling Fresnel Mirror Arabian Gulf Marina Water Surface (1 draw call)
  const waterNormal = _createWaterRippleNormalTex();
  if (worldBuilder && Array.isArray(worldBuilder.animatedRivers)) {
    worldBuilder.animatedRivers.push({ tex: waterNormal, speed: 0.042 });
  }
  const waterGeo = new THREE.PlaneGeometry(7800, 7800);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, _createDubaiWaterMaterial(waterNormal));
  waterMesh.position.set(0, 4.0, -850);
  waterMesh.receiveShadow = true;
  worldGroup.add(waterMesh);

  // 3. Waterfront Marina Seawall Quays + Live-Scrolling Glowing Highway Traffic Light Trails (4 draw calls)
  _buildMarinaQuaysAndTraffic(worldBuilder, course, worldGroup);

  // 4. 48 Instanced Dubai Marina Supertall Skyscrapers + 2 Hero Twisting Cayan-Style Towers = 50 Towers!
  const arch0Geo = _createSkyscraperArchetype(0, 220, 2, 7);
  const arch1Geo = _createSkyscraperArchetype(1, 300, 2, 10);
  const arch2Geo = _createSkyscraperArchetype(2, 390, 2, 13);

  const tier0Cap = 18;
  const tier1Cap = 16;
  const tier2Cap = 14;
  const inst0 = new THREE.InstancedMesh(arch0Geo, glassMat, tier0Cap);
  const inst1 = new THREE.InstancedMesh(arch1Geo, glassMat, tier1Cap);
  const inst2 = new THREE.InstancedMesh(arch2Geo, glassMat, tier2Cap);
  inst0.castShadow = false;
  inst1.castShadow = true;
  inst2.castShadow = true;
  inst0.receiveShadow = true;
  inst1.receiveShadow = true;
  inst2.receiveShadow = true;

  const totalTowersMax = tier0Cap + tier1Cap + tier2Cap + 2;

  // Rooftop cyan / IMPOSSIBLE Royal-Blue / gold LED crown frames (1 draw call)
  const crownGeo = new THREE.BoxGeometry(1.04, 3.4, 1.04);
  const crownMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, totalTowersMax);

  // Vertical architectural neon LED edge strips on inner canyon skyscrapers (1 draw call!)
  const vertStripGeo = new THREE.BoxGeometry(0.95, 1.0, 0.95);
  vertStripGeo.translate(0, 0.5, 0);
  const vertStripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const vertStripCap = 64;
  const vertStripInst = new THREE.InstancedMesh(vertStripGeo, vertStripMat, vertStripCap);

  // Rooftop Aviation Strobe Beacons + Soft Starburst Halos (2 draw calls total, crisp cyan/white — zero red!)
  const strobeCoreGeo = new THREE.SphereGeometry(1.35, 8, 6);
  const strobeCoreMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const strobeCoreInst = new THREE.InstancedMesh(strobeCoreGeo, strobeCoreMat, totalTowersMax);

  const mistTex = _loadTexture(worldBuilder, './textures/mist_puff.png', true);
  const strobeHaloGeo = new THREE.PlaneGeometry(24, 24);
  const strobeHaloMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const strobeHaloInst = new THREE.InstancedMesh(strobeHaloGeo, strobeHaloMat, totalTowersMax);

  // Feathered shimmering skyscraper light reflection streaks across the dark Arabian Gulf water (1 draw call!)
  const reflTex = _createWaterReflectionTex();
  const reflGeo = new THREE.PlaneGeometry(1.0, 1.0);
  reflGeo.rotateX(-Math.PI / 2);
  const reflMat = new THREE.MeshBasicMaterial({
    map: reflTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const reflInst = new THREE.InstancedMesh(reflGeo, reflMat, totalTowersMax);

  const flightPts = _buildFlightPolyline(course);
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const reflCol = new THREE.Color();
  // Strictly IMPOSSIBLE® Royal Blue, Electric Cyan, White, & Dubai Gold — zero red!
  const crownPalette = [0x38bdf8, 0x2563eb, 0xfbbf24, 0x60a5fa, 0xf8fafc];

  // 2 Hero 90° Helical Twisting Cayan-Style Architectural Towers framing the mid-canyon slalom!
  const cayanGeo = _createCayanTwistedTowerGeo(36, 335, 36);
  const cayanInst = new THREE.InstancedMesh(cayanGeo, glassMat, 2);
  cayanInst.castShadow = true;
  cayanInst.receiveShadow = true;

  // 2 Hero 90° Helical Twisting Cayan-Style Architectural Towers framing Rings 3 & 4 at ~7.2m proximity clearance!
  const cayanSpecs = [
    { ringIdx: 2, z: -565, side: -1, gap: 7.2, height: 365 }, // Framing Ring 3 (z=-555, dx=-24)
    { ringIdx: 3, z: -755, side:  1, gap: 7.4, height: 380 }, // Framing Ring 4 (z=-745, dx=+20)
  ];

  let crownIdx = 0;
  let stripIdx = 0;
  let strobeIdx = 0;
  let reflIdx = 0;

  cayanSpecs.forEach((spec, idx) => {
    const rSpec = course.ringSpecs[spec.ringIdx];
    const cx = course.centerX(spec.z);
    const ringX = course.centerX(rSpec.z) + rSpec.dx;
    let x = ringX + spec.side * (19.5 + spec.gap);
    let guard = 0;
    while (_distToPolyline2D(flightPts, x, spec.z) < 19.5 + 6.5 && guard < 8) {
      x += spec.side * 2.0;
      guard++;
    }
    const yScale = spec.height / 335;
    dummy.position.set(x, 4.0, spec.z);
    dummy.rotation.set(0, idx === 0 ? 0.15 : -0.2, 0);
    dummy.scale.set(1.0, yScale, 1.0);
    dummy.updateMatrix();
    cayanInst.setMatrixAt(idx, dummy.matrix);

    const ledHex = idx === 0 ? 0x38bdf8 : 0x2563eb;
    tmpCol.setHex(ledHex);

    // Helical crown frame
    dummy.position.set(x, 4.0 + spec.height + 1.4, spec.z);
    dummy.rotation.set(0, (idx === 0 ? 0.15 : -0.2) + Math.PI * 0.5, 0);
    dummy.scale.set(36.5, 1.2, 36.5);
    dummy.updateMatrix();
    crownInst.setMatrixAt(crownIdx, dummy.matrix);
    crownInst.setColorAt(crownIdx, tmpCol);
    crownIdx++;

    // Aviation rooftop strobe + flare halo
    dummy.position.set(x, 4.0 + spec.height + 8.5, spec.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1.3);
    dummy.updateMatrix();
    strobeCoreInst.setMatrixAt(strobeIdx, dummy.matrix);
    strobeHaloInst.setMatrixAt(strobeIdx, dummy.matrix);
    strobeHaloInst.setColorAt(strobeIdx, tmpCol);
    strobeIdx++;

    // Feathered water reflection streak
    const reflX = THREE.MathUtils.lerp(x, cx, 0.44);
    dummy.position.set(reflX, 4.14, spec.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(Math.abs(x - cx) * 0.85, 1, 28);
    dummy.updateMatrix();
    reflInst.setMatrixAt(reflIdx, dummy.matrix);
    reflInst.setColorAt(reflIdx, tmpCol);
    reflIdx++;

    const bound = {
      type: 'tower',
      label: 'SKYSCRAPER',
      x,
      z: spec.z,
      halfW: 19.5,
      halfD: 19.5,
      baseY: 4.0,
      topY: 4.0 + spec.height,
    };
    archBounds.push(bound);
    towerBounds.push(bound);
  });
  cayanInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(cayanInst);

  // 48 Supertall Glass Skyscrapers (28 Inner Canyon Hero Towers + 20 Outer Skyline Backdrop Towers)
  // 3 Inner Hero Slalom Skyscrapers hug Rings 2, 5 & 6 at ~7.0-8.6m clearance so clean runs spark PROXIMITY 2.3x-2.8x!
  const heroSlalomTowers = new Map([
    [5,  { ringIdx: 1, side:  1, gap: 8.6, w: 34, d: 34, h: 410 }], // Ring 2 (z=-365, dx=+22)
    [15, { ringIdx: 4, side: -1, gap: 7.0, w: 32, d: 32, h: 310 }], // Ring 5 (z=-945, dx=-22)
    [19, { ringIdx: 5, side:  1, gap: 7.4, w: 32, d: 32, h: 270 }], // Ring 6 (z=-1155, dx=+18)
  ]);

  let c0 = 0;
  let c1 = 0;
  let c2 = 0;
  const totalInstTowers = tier0Cap + tier1Cap + tier2Cap;

  for (let i = 0; i < totalInstTowers; i++) {
    const isInner = i < 28;
    let z;
    let side;
    let width;
    let depth;
    let x;
    let height;
    let cx;

    if (heroSlalomTowers.has(i)) {
      const hero = heroSlalomTowers.get(i);
      const rSpec = course.ringSpecs[hero.ringIdx];
      z = rSpec.z - 12;
      cx = course.centerX(z);
      side = hero.side;
      width = hero.w;
      depth = hero.d;
      height = hero.h;
      const ringX = course.centerX(rSpec.z) + rSpec.dx;
      const halfSpan = width * 0.5;
      x = ringX + side * (halfSpan + hero.gap);
      let guard = 0;
      while (_distToPolyline2D(flightPts, x, z) < halfSpan + 6.5 && guard < 8) {
        x += side * 2.0;
        guard++;
      }
    } else {
      z = isInner
        ? -125 - i * 53 + (hash2(i, 2.3) - 0.5) * 14
        : -95 - (i - 28) * 78 + (hash2(i, 3.7) - 0.5) * 26;

      if (z < -1585) continue;

      side = i % 2 === 0 ? -1 : 1;
      cx = course.centerX(z);
      width = 26 + hash2(i, 5.4) * 18;
      depth = 26 + hash2(i, 6.9) * 18;

      const lateral = isInner
        ? 52 + hash2(i, 8.1) * 24
        : 108 + hash2(i, 9.5) * 96;

      x = cx + side * lateral;

      if (
        (Math.abs(z + 565) < 46 && side === -1 && isInner) ||
        (Math.abs(z + 755) < 46 && side === 1 && isInner)
      ) {
        x += side * 54;
      }

      const halfSpan = Math.max(width, depth) * 0.5;
      let guard = 0;
      while (
        (_distToPolyline2D(flightPts, x, z) < halfSpan + 16 || _minDistToRings2D(course, x, z) < halfSpan + 21) &&
        guard < 8
      ) {
        x += side * 10;
        guard++;
      }

      const zProgress = THREE.MathUtils.clamp(-z / 1680, 0, 1);
      const rawH = (185 + hash2(i, 11.7) * 245) * (1 - zProgress * 0.25);
      height = THREE.MathUtils.clamp(rawH, 180, 430);
    }

    let chosenInst;
    let chosenIdx;
    let baseH;
    let crownWidthMult;

    if (height < 255 && c0 < tier0Cap) {
      chosenInst = inst0; chosenIdx = c0++; baseH = 220; crownWidthMult = 0.78;
    } else if (height < 340 && c1 < tier1Cap) {
      chosenInst = inst1; chosenIdx = c1++; baseH = 300; crownWidthMult = 0.72;
    } else if (c2 < tier2Cap) {
      chosenInst = inst2; chosenIdx = c2++; baseH = 390; crownWidthMult = 0.96;
    } else if (c1 < tier1Cap) {
      chosenInst = inst1; chosenIdx = c1++; baseH = 300; crownWidthMult = 0.72;
    } else {
      chosenInst = inst0; chosenIdx = c0++; baseH = 220; crownWidthMult = 0.78;
    }

    const rotY = (Math.floor(hash2(i, 13.3) * 4) * Math.PI) * 0.5;
    dummy.position.set(x, 4.0, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(width, height / baseH, depth);
    dummy.updateMatrix();
    chosenInst.setMatrixAt(chosenIdx, dummy.matrix);

    const tintH = 0.57 + (hash2(i, 15.1) - 0.5) * 0.08;
    const tintL = 0.88 + hash2(i, 16.9) * 0.12;
    tmpCol.setHSL(tintH, 0.24, tintL);
    chosenInst.setColorAt(chosenIdx, tmpCol);

    // Rooftop cyan / IMPOSSIBLE Royal-Blue / gold LED crown strip
    const ledHex = crownPalette[i % crownPalette.length];
    tmpCol.setHex(ledHex);
    dummy.position.set(x, 4.0 + height * 0.995, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(width * crownWidthMult, 1.0, depth * crownWidthMult);
    dummy.updateMatrix();
    crownInst.setMatrixAt(crownIdx, dummy.matrix);
    crownInst.setColorAt(crownIdx, tmpCol);
    crownIdx++;

    // Crisp Vertical Neon LED Corner Accent Strips on the canyon-facing edges of inner hero skyscrapers!
    if (isInner && stripIdx + 1 < vertStripCap) {
      const innerFaceX = x - side * (width * 0.51);
      const stripH = height * 0.86;
      [-depth * 0.44, depth * 0.44].forEach((dzCorner) => {
        if (stripIdx >= vertStripCap) return;
        dummy.position.set(innerFaceX, 8.0, z + dzCorner);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.0, stripH, 1.0);
        dummy.updateMatrix();
        vertStripInst.setMatrixAt(stripIdx, dummy.matrix);
        vertStripInst.setColorAt(stripIdx, tmpCol);
        stripIdx++;
      });
    }

    // Aviation rooftop beacon strobe on tall towers (>245m)
    if (height > 245 && strobeIdx < totalTowersMax) {
      dummy.position.set(x, 4.0 + height + 6.0, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(height > 340 ? 1.35 : 0.95);
      dummy.updateMatrix();
      strobeCoreInst.setMatrixAt(strobeIdx, dummy.matrix);
      strobeHaloInst.setMatrixAt(strobeIdx, dummy.matrix);
      reflCol.setHex(i % 2 === 0 ? 0x38bdf8 : 0xe0f2fe);
      strobeHaloInst.setColorAt(strobeIdx, reflCol);
      strobeIdx++;
    }

    // Feathered shimmering reflection streak on the dark marina water for inner towers
    if (isInner) {
      const reflX = THREE.MathUtils.lerp(x, cx, 0.48);
      dummy.position.set(reflX, 4.12, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(Math.abs(x - cx) * 0.82, 1, width * 0.85);
      dummy.updateMatrix();
      reflInst.setMatrixAt(reflIdx, dummy.matrix);
      reflCol.setHex(i % 3 === 0 ? 0xfbbf24 : ledHex);
      reflInst.setColorAt(reflIdx, reflCol);
      reflIdx++;
    }

    const bound = {
      type: 'tower',
      label: 'SKYSCRAPER',
      x,
      z,
      halfW: width * 0.5,
      halfD: depth * 0.5,
      baseY: 4.0,
      topY: 4.0 + height,
    };
    archBounds.push(bound);
    towerBounds.push(bound);
  }

  inst0.count = c0;
  inst1.count = c1;
  inst2.count = c2;
  crownInst.count = crownIdx;
  vertStripInst.count = stripIdx;
  strobeCoreInst.count = strobeIdx;
  strobeHaloInst.count = strobeIdx;
  reflInst.count = reflIdx;

  [inst0, inst1, inst2, crownInst, vertStripInst, strobeCoreInst, strobeHaloInst, reflInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  worldGroup.add(inst0, inst1, inst2, crownInst, vertStripInst, strobeCoreInst, strobeHaloInst, reflInst);

  // 5. Illuminated Floating Dubai Marina Yacht-Club Helipad beneath Landing Zone (1 draw call)
  const lz = -course.courseLength;
  const lcx = course.centerX(lz);
  const pierParts = [];
  const pierBase = new THREE.CylinderGeometry(48, 52, 2.2, 16);
  pierBase.translate(lcx, 3.8, lz);
  pierParts.push(pierBase);
  const pierRim = new THREE.TorusGeometry(48.5, 0.78, 8, 32);
  pierRim.rotateX(Math.PI / 2);
  pierRim.translate(lcx, 4.95, lz);
  pierParts.push(pierRim);

  const pierMat = new THREE.MeshStandardMaterial({
    color: 0x0d2856,
    emissive: 0x2563eb,
    emissiveIntensity: 0.52,
    roughness: 0.32,
    metalness: 0.68,
  });
  const pierMesh = new THREE.Mesh(_mergeBufferGeometries(pierParts), pierMat);
  pierMesh.receiveShadow = true;
  worldGroup.add(pierMesh);
}

/**
 * Waterfront marina seawall promenades + LIVE-SCROLLING glowing bi-directional highway traffic light trails
 * (white headlights + warm gold expressway streaks + IMPOSSIBLE Royal-Blue / cyan seawall LEDs — zero red!).
 */
function _buildMarinaQuaysAndTraffic(worldBuilder, course, worldGroup) {
  const segZ = 100;
  const zStart = 40;
  const zEnd = -1720;

  const quayPos = [];
  const quayIdx = [];
  let vOff = 0;

  const bluePos = [];
  const blueIdx = [];
  let bOff = 0;

  // Separate left & right scrolling highway ribbons so traffic streams bi-directionally live at 60 FPS!
  const leftLanePos = [];
  const leftLaneUv = [];
  const leftLaneIdx = [];
  const rightLanePos = [];
  const rightLaneUv = [];
  const rightLaneIdx = [];

  [-1, 1].forEach((side) => {
    const innerEdge = 36;
    const outerEdge = 240;

    for (let iz = 0; iz <= segZ; iz++) {
      const tz = iz / segZ;
      const z = zStart + (zEnd - zStart) * tz;
      const cx = course.centerX(z);
      const xIn = cx + side * innerEdge;
      const xOut = cx + side * outerEdge;
      const yQuay = 6.2;

      quayPos.push(xIn, yQuay, z, xOut, yQuay, z);

      // Multi-lane marina highway traffic trail ribbon (6.4m wide)
      const xLane = cx + side * 44;
      if (side < 0) {
        leftLanePos.push(xLane - 3.2, yQuay + 0.52, z, xLane + 3.2, yQuay + 0.52, z);
        leftLaneUv.push(0, tz, 1, tz);
      } else {
        rightLanePos.push(xLane - 3.2, yQuay + 0.52, z, xLane + 3.2, yQuay + 0.52, z);
        rightLaneUv.push(0, tz, 1, tz);
      }

      // Crisp IMPOSSIBLE Royal-Blue / cyan waterfront seawall promenade LED rail
      const xRail = cx + side * (innerEdge + 1.1);
      bluePos.push(xRail - 0.85, yQuay + 0.45, z, xRail + 0.85, yQuay + 0.45, z);
    }

    // Inner & outer grounded concrete seawall drop-skirts (y = 6.2 -> 3.0) merged into quayGeo (0 extra draw calls!)
    const skirtBase = quayPos.length / 3;
    for (let iz = 0; iz <= segZ; iz++) {
      const tz = iz / segZ;
      const z = zStart + (zEnd - zStart) * tz;
      const cx = course.centerX(z);
      const xIn = cx + side * innerEdge;
      const xOut = cx + side * outerEdge;
      quayPos.push(xIn, 6.2, z, xIn, 3.0, z, xOut, 6.2, z, xOut, 3.0, z);
    }

    for (let iz = 0; iz < segZ; iz++) {
      const a = vOff + iz * 2;
      if (side > 0) {
        quayIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      } else {
        quayIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }

      // Seawall skirt quads (facing canal inward & Gulf outward)
      const s0 = skirtBase + iz * 4;
      const s1 = s0 + 4;
      if (side > 0) {
        // Inner face looks -X (into canal), outer face looks +X (into Gulf)
        quayIdx.push(s0, s1, s0 + 1, s0 + 1, s1, s1 + 1);
        quayIdx.push(s0 + 2, s0 + 3, s1 + 2, s0 + 3, s1 + 3, s1 + 2);
      } else {
        // Inner face looks +X (into canal), outer face looks -X (into Gulf)
        quayIdx.push(s0, s0 + 1, s1, s0 + 1, s1 + 1, s1);
        quayIdx.push(s0 + 2, s1 + 2, s0 + 3, s0 + 3, s1 + 2, s1 + 3);
      }

      const la = iz * 2;
      if (side < 0) {
        leftLaneIdx.push(la, la + 1, la + 2, la + 1, la + 3, la + 2);
      } else {
        rightLaneIdx.push(la, la + 1, la + 2, la + 1, la + 3, la + 2);
      }

      const ba = bOff + iz * 2;
      blueIdx.push(ba, ba + 2, ba + 1, ba + 1, ba + 2, ba + 3);
    }

    vOff = quayPos.length / 3;
    bOff += (segZ + 1) * 2;
  });

  const quayGeo = new THREE.BufferGeometry();
  quayGeo.setAttribute('position', new THREE.Float32BufferAttribute(quayPos, 3));
  quayGeo.setIndex(quayIdx);
  quayGeo.computeVertexNormals();
  const quayMesh = new THREE.Mesh(
    quayGeo,
    new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.7, metalness: 0.28 })
  );
  quayMesh.receiveShadow = true;
  worldGroup.add(quayMesh);

  // Live-scrolling highway traffic light-trail ribbons (2 draw calls, opposite flow directions!)
  const leftTrafficTex = _createTrafficStreamTex(true);
  const rightTrafficTex = _createTrafficStreamTex(false);
  if (worldBuilder && Array.isArray(worldBuilder.animatedWaterfalls)) {
    worldBuilder.animatedWaterfalls.push({ tex: leftTrafficTex, speed: 0.48 });
  }
  if (worldBuilder && Array.isArray(worldBuilder.animatedRivers)) {
    worldBuilder.animatedRivers.push({ tex: rightTrafficTex, speed: 0.52 });
  }

  const leftGeo = new THREE.BufferGeometry();
  leftGeo.setAttribute('position', new THREE.Float32BufferAttribute(leftLanePos, 3));
  leftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(leftLaneUv, 2));
  leftGeo.setIndex(leftLaneIdx);
  worldGroup.add(new THREE.Mesh(leftGeo, new THREE.MeshBasicMaterial({
    map: leftTrafficTex,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })));

  const rightGeo = new THREE.BufferGeometry();
  rightGeo.setAttribute('position', new THREE.Float32BufferAttribute(rightLanePos, 3));
  rightGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rightLaneUv, 2));
  rightGeo.setIndex(rightLaneIdx);
  worldGroup.add(new THREE.Mesh(rightGeo, new THREE.MeshBasicMaterial({
    map: rightTrafficTex,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })));

  const blueGeo = new THREE.BufferGeometry();
  blueGeo.setAttribute('position', new THREE.Float32BufferAttribute(bluePos, 3));
  blueGeo.setIndex(blueIdx);
  worldGroup.add(new THREE.Mesh(blueGeo, new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  })));
}
