import * as THREE from 'three';
import { COURSES, sampleTerrainHeight } from './courses.js';

/**
 * IMPOSSIBLE®: WINGSUIT — Atmospheric & Cinema Camera Optical FX Module (`src/fxOverlay.js`)
 *
 * Strictly adheres to Official IMPOSSIBLE® Brand Guidelines:
 *   UI / Speed / Proximity FX Palette ONLY: #000000, #FFFFFF, #0D2856 Navy, #2563EB Royal Blue, #60A5FA Light Blue
 *   (+ natural golden-hour atmospheric sunlight warmth for photoreal optical halation).
 *   Zero red/black Impossible Foods styling.
 *
 * Architecture (budget: <0.6ms/frame for locked 60 FPS, ZERO per-frame heap allocations):
 *   1. 3D High-Speed Biome Speed-Motes & Atmosphere (`THREE.Points`, 1 draw call, ~650 GPU-wrapped particles
 *      in a 140m camera-centered volume — zero per-frame CPU buffer uploads!) tuned for ALL 11 drop zones.
 *      - Biome-aware palettes (incl. Kjerag glacier mist, Rio golden sea-spray, Table Mountain Tablecloth cloud wisps),
 *        drift physics, waterfall mist sparkles, and depth-accurate velocity stretching.
 *   2. 2D Cinema Camera Lens & Wind-Shear Canvas Layer (`render2D(ctx, w, h, state)`):
 *      - Natural GoPro Wide-Angle Optical Lens Vignette anchoring filmic contrast (central 65% crystal clear).
 *      - Dynamic 3D-Projected Sun-Direction Optical Halation, Veiling Glare & Subtle Anamorphic Streak (`_drawSunHalation`).
 *      - Waterfall Mist Lens Droplets near Staubbach, Trümmelbach, Bridalveil, Shoshone, Kjeragfossen & Lysefjord falls.
 *      - Dynamic 160 MPH Peripheral Motion-Shear Ribbons + Tapered Radial Wind-Shear Speed Lines (>125 MPH & streakCount).
 *      - Subtle IMPOSSIBLE® Proximity Edge Shimmer & Serene Canopy Sky Dust Motes.
 */

const MAX_WATERFALLS = 3;
const DEFAULT_PARTICLE_COUNT = 650;
const DEFAULT_BOX_SIZE = 140.0;

// Deterministic PRNG (Mulberry32) so particle fields & streak distributions stay crisp and repeatable
function createRng(seed = 0x1a2b3c4d) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Per-drop-zone biome atmospheric & cinema lens optical presets (all 11 drop zones).
 * - shapeMode: 0 = crisp sunlit mote/sand/mist, 1 = soft alpine/Tablecloth cloud wisp, 2 = cinema twilight bokeh disc
 * - additive: true uses THREE.AdditiveBlending (luminous Dubai twilight bokeh), false uses clean NormalBlending
 * - goldenHour: true intensifies warm golden atmospheric veiling glare & optical halation when facing within ~75° of sun
 */
const BIOME_PRESETS = {
  lauterbrunnen: {
    colorA: new THREE.Color('#fff9ec'), // crisp sunlit alpine dust/pollen
    colorB: new THREE.Color('#e6f4ff'), // glacial alpine air mote
    colorC: new THREE.Color('#ffefc8'), // warm sunlight pollen glint
    mistColor: new THREE.Color('#f0fbff'),
    baseSize: 4.4,
    sizeJitter: 3.4,
    opacity: 0.72,
    drift: new THREE.Vector3(1.1, 0.55, 0.65),
    swirlAmp: 2.2,
    streakScale: 1.15,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 244, 214],
    halationTint: [255, 212, 142], // warm sunlit Swiss alpine ridge halation
    flareAccent: [37, 99, 235], // IMPOSSIBLE® Royal Blue anamorphic glint
    flareStrength: 1.04,
    halationStrength: 1.16,
    goldenHour: true,
  },
  yosemite: {
    colorA: new THREE.Color('#fff5dc'), // Sierra sunlit alpine pollen
    colorB: new THREE.Color('#ffffff'), // crisp granite air sparkle
    colorC: new THREE.Color('#e2f0ff'), // sunlit valley mist mote
    mistColor: new THREE.Color('#eefaff'),
    baseSize: 4.5,
    sizeJitter: 3.5,
    opacity: 0.72,
    drift: new THREE.Vector3(1.0, 0.45, 0.6),
    swirlAmp: 2.0,
    streakScale: 1.15,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 240, 212],
    halationTint: [255, 218, 160],
    flareAccent: [37, 99, 235],
    flareStrength: 0.96,
    halationStrength: 0.88,
    goldenHour: false,
  },
  moab: {
    colorA: new THREE.Color('#ffd07b'), // golden-amber sunlit desert sand
    colorB: new THREE.Color('#f5a54a'), // warm canyon ochre mote
    colorC: new THREE.Color('#ffe8bc'), // sunlit silica glint
    mistColor: new THREE.Color('#ffe8bc'),
    baseSize: 4.6,
    sizeJitter: 3.8,
    opacity: 0.76,
    drift: new THREE.Vector3(4.6, 0.35, 1.8), // desert canyon crosswind
    swirlAmp: 2.8,
    streakScale: 1.32,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 218, 150],
    halationTint: [255, 182, 102], // lush golden-amber canyon sun bloom
    flareAccent: [37, 99, 235],
    flareStrength: 1.12,
    halationStrength: 1.22,
    goldenHour: true,
  },
  wadirum: {
    colorA: new THREE.Color('#ffc266'), // Dune golden-amber sand mote
    colorB: new THREE.Color('#ee9644'), // sunset desert dust
    colorC: new THREE.Color('#ffe4b5'), // bright sunlit silica
    mistColor: new THREE.Color('#ffe4b5'),
    baseSize: 4.8,
    sizeJitter: 4.0,
    opacity: 0.78,
    drift: new THREE.Vector3(5.2, 0.25, 2.2),
    swirlAmp: 3.1,
    streakScale: 1.35,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 204, 130],
    halationTint: [255, 168, 92], // deep golden-hour desert veiling glare
    flareAccent: [37, 99, 235],
    flareStrength: 1.16,
    halationStrength: 1.26,
    goldenHour: true,
  },
  tianmen: {
    colorA: new THREE.Color('#ffffff'), // silver-white mountain cloud wisp
    colorB: new THREE.Color('#e4eef8'), // cool mist silver
    colorC: new THREE.Color('#d2e1ee'), // soft karst cloud veil
    mistColor: new THREE.Color('#ffffff'),
    baseSize: 9.2,
    sizeJitter: 11.5,
    opacity: 0.44,
    drift: new THREE.Vector3(1.6, 0.85, 1.1),
    swirlAmp: 3.4,
    streakScale: 0.78,
    shapeMode: 1,
    additive: false,
    sunTint: [255, 244, 224],
    halationTint: [246, 226, 192],
    flareAccent: [37, 99, 235],
    flareStrength: 0.90,
    halationStrength: 0.86,
    goldenHour: false,
  },
  newriver: {
    colorA: new THREE.Color('#ffe4b0'), // warm sunlit autumn dust
    colorB: new THREE.Color('#f0be74'), // golden Appalachian leaf-pollen dust
    colorC: new THREE.Color('#fff7e6'), // bright gorge sun mote
    mistColor: new THREE.Color('#e8f7ff'),
    baseSize: 4.6,
    sizeJitter: 3.6,
    opacity: 0.72,
    drift: new THREE.Vector3(1.8, 0.45, 0.9),
    swirlAmp: 2.5,
    streakScale: 1.18,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 234, 196],
    halationTint: [255, 206, 144],
    flareAccent: [37, 99, 235],
    flareStrength: 0.94,
    halationStrength: 0.86,
    goldenHour: false,
  },
  twinfalls: {
    colorA: new THREE.Color('#fff0d2'), // warm canyon sunlit dust
    colorB: new THREE.Color('#dff5ff'), // Snake River canyon spray
    colorC: new THREE.Color('#c8ecff'), // sparkling river mist
    mistColor: new THREE.Color('#ebfbff'),
    baseSize: 4.5,
    sizeJitter: 3.7,
    opacity: 0.74,
    drift: new THREE.Vector3(2.1, 0.5, 1.0),
    swirlAmp: 2.4,
    streakScale: 1.22,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 232, 192],
    halationTint: [255, 202, 140],
    flareAccent: [37, 99, 235],
    flareStrength: 0.96,
    halationStrength: 0.88,
    goldenHour: false,
  },
  dubai: {
    colorA: new THREE.Color('#38d9ff'), // luminous electric-cyan twilight bokeh
    colorB: new THREE.Color('#ffd166'), // warm gold marina bokeh
    colorC: new THREE.Color('#ffffff'), // crisp white supertall bokeh
    mistColor: new THREE.Color('#2563eb'),
    baseSize: 6.4,
    sizeJitter: 6.2,
    opacity: 0.82,
    drift: new THREE.Vector3(1.2, 0.65, 0.8),
    swirlAmp: 2.0,
    streakScale: 1.28,
    shapeMode: 2,
    additive: true,
    sunTint: [208, 228, 255],
    halationTint: [96, 165, 250], // cool twilight blue-hour shimmer (no warm sun wash)
    flareAccent: [37, 99, 235], // IMPOSSIBLE® Royal Blue twilight streak
    flareStrength: 0.72,
    halationStrength: 0.42,
    goldenHour: false,
  },
  kjerag: {
    colorA: new THREE.Color('#f4f9ff'), // crisp silver-white Nordic glacier mist mote
    colorB: new THREE.Color('#d6ebfc'), // glacial Lysefjord air crystal
    colorC: new THREE.Color('#fff1d4'), // cool-gold Nordic sunlit ice glint
    mistColor: new THREE.Color('#f2fbff'), // sparkling Kjeragfossen waterfall mist
    baseSize: 4.5,
    sizeJitter: 3.8,
    opacity: 0.76,
    drift: new THREE.Vector3(1.5, 0.48, 0.85), // brisk Nordic fjord chasm air
    swirlAmp: 2.3,
    streakScale: 1.22,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 240, 206], // crisp cool-gold Nordic sun
    halationTint: [255, 218, 154], // cool-gold fjord ridge flare
    flareAccent: [96, 165, 250], // crisp glacial IMPOSSIBLE® light blue tint
    flareStrength: 1.06,
    halationStrength: 1.10,
    goldenHour: true,
  },
  rio: {
    colorA: new THREE.Color('#fff2d0'), // warm golden tropical sea-spray mote
    colorB: new THREE.Color('#d4f5f7'), // Guanabara Bay turquoise-white coastal spray
    colorC: new THREE.Color('#ffd488'), // sunlit Copacabana golden coastal shimmer
    mistColor: new THREE.Color('#e8fbff'),
    baseSize: 4.7,
    sizeJitter: 3.9,
    opacity: 0.76,
    drift: new THREE.Vector3(2.4, 0.58, 1.15), // warm ocean breeze rising off Guanabara Bay
    swirlAmp: 2.6,
    streakScale: 1.20,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 224, 168], // warm golden tropical sun
    halationTint: [255, 194, 114], // lush golden coastal veiling glare
    flareAccent: [37, 99, 235], // IMPOSSIBLE® Royal Blue anamorphic streak
    flareStrength: 1.12,
    halationStrength: 1.18,
    goldenHour: true,
  },
  tablemountain: {
    colorA: new THREE.Color('#ffffff'), // crisp Atlantic white Tablecloth cloud-wisp mote
    colorB: new THREE.Color('#e8f4ff'), // bright Cape coastal air mist
    colorC: new THREE.Color('#fff4dc'), // sunlit Cape cloud-edge glint
    mistColor: new THREE.Color('#ffffff'),
    baseSize: 8.0,
    sizeJitter: 9.8,
    opacity: 0.52,
    drift: new THREE.Vector3(2.8, -0.35, 1.4), // Southeaster spilling the Tablecloth over plateau lip
    swirlAmp: 3.0,
    streakScale: 0.96,
    shapeMode: 1, // soft Atlantic Tablecloth cloud wisps mixed with crisp fine mist motes
    additive: false,
    sunTint: [255, 240, 204], // bright Cape sun glare
    halationTint: [255, 214, 144], // luminous Cape coastal golden halation
    flareAccent: [37, 99, 235],
    flareStrength: 1.14,
    halationStrength: 1.16,
    goldenHour: true,
  },
  panama: {
    colorA: new THREE.Color('#fff1ce'), // golden tropical coastal air sparkle
    colorB: new THREE.Color('#ccf2ff'), // Panama Bay turquoise sea-mist glint
    colorC: new THREE.Color('#ffcf84'), // sunset glass reflection shimmer
    mistColor: new THREE.Color('#e8faff'),
    baseSize: 4.8,
    sizeJitter: 4.0,
    opacity: 0.74,
    drift: new THREE.Vector3(2.2, 0.55, 1.05), // tropical Pacific coastal updraft
    swirlAmp: 2.5,
    streakScale: 1.24,
    shapeMode: 0,
    additive: false,
    sunTint: [255, 226, 166], // warm tropical golden-hour sun
    halationTint: [255, 198, 118], // warm sunset skyline veiling glare
    flareAccent: [37, 99, 235], // IMPOSSIBLE® Royal Blue anamorphic glint
    flareStrength: 1.12,
    halationStrength: 1.18,
    goldenHour: true,
  },
};

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 aSeed; // x: phase [0..1], y: sizeRand [0..1], z: colorSlot [0..1], w: driftMul [0.5..1.5]

  uniform float uTime;
  uniform float uBoxSize;
  uniform float uPixelRatio;
  uniform float uAspect;
  uniform float uSpeedNorm;
  uniform float uProxHeat;
  uniform float uChuteBlend;
  uniform float uBaseSize;
  uniform float uSizeJitter;
  uniform float uOpacity;
  uniform float uSwirlAmp;
  uniform float uStreakScale;
  uniform float uShapeMode;
  uniform vec3 uCameraPos;
  uniform vec3 uVelocity;
  uniform vec3 uDrift;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform vec3 uMistColor;
  uniform vec4 uWaterfalls[${MAX_WATERFALLS}]; // xyz: plume center, w: influence radius (0 = inactive)

  varying vec3 vColor;
  varying float vAlpha;
  varying vec2 vStreakDir;
  varying float vStretch;
  varying float vPhase;
  varying float vVariant;
  varying float vMistBoost;

  void main() {
    float halfBox = uBoxSize * 0.5;
    float phase = aSeed.x;
    float sizeRand = aSeed.y;
    float colorSlot = aSeed.z;
    float driftMul = aSeed.w;

    // Gentle biome ambient drift + sinusoidal air swirl (calms into serene thermal float under canopy)
    float t = uTime * driftMul * mix(1.0, 0.58, uChuteBlend);
    vec3 driftOffset = uDrift * uTime * (0.65 + 0.7 * phase) * mix(1.0, 0.42, uChuteBlend);
    float swirlScale = uSwirlAmp * mix(1.0, 0.75, uChuteBlend);
    driftOffset.x += sin(t * 0.62 + phase * 19.3) * swirlScale;
    driftOffset.y += cos(t * 0.51 + phase * 27.1) * (swirlScale * 0.65) + uChuteBlend * sin(uTime * 0.55 + phase * 15.7) * 1.65;
    driftOffset.z += sin(t * 0.43 + phase * 13.7) * (swirlScale * 0.5);

    // Seamless GPU toroidal wrapping inside [uCameraPos - halfBox, uCameraPos + halfBox]^3
    vec3 rel = mod(position + driftOffset - uCameraPos + halfBox, uBoxSize) - halfBox;
    vec3 worldPos = uCameraPos + rel;

    // Waterfall mist proximity boost (sparkling sunlit droplets near waterfalls)
    float mistBoost = 0.0;
    for (int i = 0; i < ${MAX_WATERFALLS}; i++) {
      vec4 wf = uWaterfalls[i];
      if (wf.w > 1.0) {
        // Measure distance to vertical waterfall mist plume (stretched vertically)
        vec3 dWf = worldPos - wf.xyz;
        dWf.y *= 0.42;
        float distWf = length(dWf);
        float influence = 1.0 - smoothstep(wf.w * 0.25, wf.w, distWf);
        mistBoost = max(mistBoost, influence);
      }
    }

    // Add gentle turbulent lift inside waterfall mist plumes
    worldPos.y += mistBoost * sin(uTime * 2.4 + phase * 25.0) * 3.2;

    vec4 mvPos = viewMatrix * vec4(worldPos, 1.0);
    float camDist = -mvPos.z;
    vec4 clipNow = projectionMatrix * mvPos;
    gl_Position = clipNow;

    // Smooth boundary & near-lens fade so particles never pop
    float maxAxis = max(abs(rel.x), max(abs(rel.y), abs(rel.z)));
    float boxFade = 1.0 - smoothstep(halfBox * 0.62, halfBox * 0.98, maxAxis);
    float nearFade = smoothstep(1.8, 6.2, camDist);
    float farFade = 1.0 - smoothstep(halfBox * 0.75, halfBox * 1.15, camDist);

    // Screen-space velocity projection for authentic 3D perspective streaking at 150 MPH!
    // Under canopy (uChuteBlend -> 1), streaks relax smoothly into calm floating sky dust/pollen motes.
    float chuteDamp = 1.0 - uChuteBlend;
    float streakDt = (0.011 + 0.022 * uSpeedNorm + 0.010 * uProxHeat) * uStreakScale * chuteDamp;
    vec3 prevWorldPos = worldPos + uVelocity * streakDt;
    vec4 mvPrev = viewMatrix * vec4(prevWorldPos, 1.0);
    vec2 streakDir = vec2(1.0, 0.0);
    float stretch = 1.0;

    if (chuteDamp > 0.02 && camDist > 0.6 && -mvPrev.z > 0.35 && clipNow.w > 0.1) {
      vec4 clipPrev = projectionMatrix * mvPrev;
      if (clipPrev.w > 0.1) {
        vec2 ndcNow = clipNow.xy / clipNow.w;
        vec2 ndcPrev = clipPrev.xy / clipPrev.w;
        vec2 delta = (ndcNow - ndcPrev) * vec2(uAspect, 1.0);
        float rawLen = length(delta);
        if (rawLen > 0.0004) {
          // Flip Y because gl_PointCoord.y grows downward while NDC Y grows upward
          streakDir = vec2(delta.x, -delta.y) / rawLen;
          float speedGate = smoothstep(0.06, 0.38, uSpeedNorm + uProxHeat * 0.35) * chuteDamp;
          float maxStretch = uShapeMode > 0.5 && uShapeMode < 1.5 ? 2.6 : 5.0;
          stretch = mix(1.0, clamp(1.0 + rawLen * 44.0 * uStreakScale, 1.0, maxStretch), speedGate);
        }
      }
    }

    // Biome 3-slot palette + waterfall mist sparkle blend
    vec3 baseCol = colorSlot < 0.42
      ? mix(uColorA, uColorB, colorSlot / 0.42)
      : mix(uColorB, uColorC, (colorSlot - 0.42) / 0.58);

    // Subtle proximity Royal Blue / white energy hint on fastest edge motes; serene sunlit sky tint under canopy
    vec3 proxTint = mix(baseCol, vec3(0.86, 0.94, 1.0), uProxHeat * 0.28);
    vec3 canopyTint = mix(proxTint, vec3(0.94, 0.97, 1.0), uChuteBlend * 0.48);
    vColor = mix(canopyTint, uMistColor, mistBoost * 0.85);

    // Perspective point size scaled for crisp visibility & elongated streaks
    float worldScale = (uBaseSize + sizeRand * uSizeJitter) * (1.0 + mistBoost * 0.55) * mix(1.0, 0.86, uChuteBlend);
    // For Tianmen cloud wisps, mix larger soft puffs (30%) with crisp mist motes (70%)
    if (uShapeMode > 0.5 && uShapeMode < 1.5 && sizeRand < 0.68) {
      worldScale *= 0.42;
    }
    float stretchSizeBoost = mix(1.0, 1.0 + (stretch - 1.0) * 0.55, 0.85);
    float pxSize = (worldScale * 48.0 / max(4.0, camDist)) * uPixelRatio * stretchSizeBoost;
    gl_PointSize = clamp(pxSize, 1.6 * uPixelRatio, (uShapeMode > 0.5 && uShapeMode < 1.5 ? 54.0 : 38.0) * uPixelRatio);

    // Subtle shimmer & speed brightening
    float twinkle = 0.82 + 0.18 * sin(uTime * (3.5 + driftMul * 3.0) + phase * 41.0);
    float speedBright = 1.0 + uSpeedNorm * 0.32 + uProxHeat * 0.38 + mistBoost * 0.48;
    vAlpha = clamp(uOpacity * boxFade * nearFade * farFade * twinkle * speedBright * mix(1.0, 0.82, uChuteBlend), 0.0, 0.96);

    vStreakDir = streakDir;
    vStretch = stretch;
    vPhase = phase;
    vVariant = sizeRand;
    vMistBoost = mistBoost;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uShapeMode;
  uniform float uTime;

  varying vec3 vColor;
  varying float vAlpha;
  varying vec2 vStreakDir;
  varying float vStretch;
  varying float vPhase;
  varying float vVariant;
  varying float vMistBoost;

  void main() {
    if (vAlpha <= 0.01) discard;

    vec2 p = gl_PointCoord - 0.5;
    vec2 dir = vStreakDir;
    vec2 perpDir = vec2(-dir.y, dir.x);

    float along = dot(p, dir);
    float perp = dot(p, perpDir);

    // Anisotropic distance: major axis stays safely inside 0.46 radius, minor axis squeezes by vStretch
    float d = length(vec2(along * 2.18, perp * 2.18 * vStretch));
    if (d > 1.0) discard;

    float alphaMask = 0.0;
    vec3 col = vColor;

    if (uShapeMode > 1.5) {
      // DUBAI TWILIGHT BOKEH: crisp cinema aperture disc with luminous rim + hot core
      float disc = smoothstep(1.0, 0.72, d);
      float rim = smoothstep(0.42, 0.76, d) * smoothstep(1.0, 0.78, d) * 0.55;
      float core = exp(-d * d * 4.5) * 0.62;
      alphaMask = clamp(disc * 0.58 + rim + core, 0.0, 1.0);
      // Slight hot white core on brightest bokeh motes
      col = mix(col, vec3(1.0), core * 0.45);
    } else if (uShapeMode > 0.5) {
      // TIANMEN MOUNTAIN CLOUD WISPS: soft organic multi-lobe cloud puff + fine mist motes
      float lobeA = exp(-d * d * 2.8);
      vec2 q = p + vec2(sin(vPhase * 17.0) * 0.12, cos(vPhase * 23.0) * 0.1);
      float d2 = length(q) * 2.3;
      float lobeB = exp(-d2 * d2 * 2.6) * 0.55;
      float softEdge = smoothstep(1.0, 0.18, d);
      alphaMask = clamp((lobeA * 0.72 + lobeB * 0.45) * softEdge, 0.0, 1.0);
    } else {
      // ALPINE / DESERT / CANYON SPEED-MOTES + WATERFALL MIST SPARKLES
      float halo = exp(-d * d * 3.4) * smoothstep(1.0, 0.12, d);
      float core = exp(-d * d * 11.5);
      // Extra sunlit sparkle glint when inside waterfall mist plume
      float sparkle = vMistBoost > 0.05
        ? (0.75 + 0.35 * sin(uTime * 12.0 + vPhase * 53.0)) * vMistBoost
        : 0.0;
      alphaMask = clamp(halo * 0.78 + core * 0.55 + sparkle * core * 0.35, 0.0, 1.0);
      col = mix(col, vec3(1.0), core * (0.35 + vMistBoost * 0.45));
    }

    float finalAlpha = vAlpha * alphaMask;
    if (finalAlpha <= 0.008) discard;
    gl_FragColor = vec4(col, finalAlpha);
  }
`;

export class CinematicFX {
  /**
   * @param {THREE.Scene} scene Three.js scene to attach the 1-draw-call 3D atmosphere Points mesh to
   * @param {object} [options]
   * @param {number} [options.particleCount=650] Number of GPU-recycled 3D atmospheric speed-motes
   * @param {number} [options.boxSize=140] Camera-centered recycling cube size in meters
   * @param {number} [options.pixelRatio] Optional renderer pixel ratio cap (defaults to min(DPR, 1.35))
   */
  constructor(scene, options = {}) {
    this.scene = scene || null;
    this.particleCount = options.particleCount || DEFAULT_PARTICLE_COUNT;
    this.boxSize = options.boxSize || DEFAULT_BOX_SIZE;
    this.pixelRatio = options.pixelRatio || Math.min((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1, 1.35);

    this.course = null;
    this.biomeId = 'lauterbrunnen';
    this.preset = BIOME_PRESETS.lauterbrunnen;
    this.time = 0;

    // Pre-allocated reusable math vectors (ZERO per-frame GC allocations)
    this._sunDir = new THREE.Vector3(0.55, 0.65, -0.52).normalize();
    this._tmpCamFwd = new THREE.Vector3();
    this._tmpSunWorld = new THREE.Vector3();
    this._tmpSunProj = new THREE.Vector3();
    this._tmpVel = new THREE.Vector3();
    this._tmpPos = new THREE.Vector3();
    this._waterfalls = []; // resolved 3D waterfall segments for active course

    // Projected 2D sun optical halation & veiling glare state (computed in update, consumed in render2D)
    this._sunScreen = {
      visible: false,
      nx: 0.5, // normalized 0..1 screen X
      ny: 0.5, // normalized 0..1 screen Y
      dotSun: 0,         // cos(angle) between camera forward and sun direction
      intensity: 0,      // direct on-screen / near-screen multi-ring halation + anamorphic streak
      veilIntensity: 0,  // broad golden-hour atmospheric veiling glare pouring from sun side
      grazeIntensity: 0, // oblique bezel spill kiss when sun sits just outside upper frame
    };

    // Dynamic flight FX state smoothed cleanly (ZERO per-frame heap allocations)
    this._speedMph = 0;
    this._speedNorm = 0;
    this._highSpeedShear = 0; // smoothed 0..1 peripheral velocity motion-shear (>125 MPH & streakCount)
    this._vignetteAlpha = 0.62; // smoothed natural cinema wide-angle optical corner darkening
    this._tuck = 0;
    this._roll = 0;
    this._pitch = 0;
    this._proxHeat = 0;
    this._proxMult = 1.0;
    this._ringBoost = 0;
    this._chuteOpen = false;
    this._isFirstPerson = false;
    this._isFlying = false;
    this._gameState = 'FLYING';
    this._prevGameState = 'TITLE';
    this._waterfallMist = 0;
    this._waterfallSideBias = 0; // -1 left, +1 right
    this._streakIntensity = 0;
    this._streakCount = 0;
    this._prevStreakCount = 0;
    this._streakLevel = 0; // smoothed 0..1 corresponding to streakCount x1..x10
    this._streakPopPulse = 0;
    this._adrenaline = 0;
    this._canopyBlend = 0;
    this._finishBurstT = 0; // 0 = idle, (0..1) = active Royal Blue/White finish halo burst, >=1 = completed
    this._dropletSpawnAcc = 0;

    // Cached Canvas2D unit gradients (rebuilt ONLY on ctx or biome switch -> ZERO per-frame allocations!)
    this._gradCache = {
      ctx: null,
      biomeId: null,
      lensVignette: null,
      sunVeil: null,
      sunGraze: null,
      sunBloom: null,
      sunCorona: null,
      sunHaloRing: null,
      sunGoldStreak: null,
      sunAnam: null,
      edgeL: null,
      edgeR: null,
      edgeT: null,
      edgeB: null,
      finishHalo: null,
    };

    // Pre-allocated 2D Wind-Shear Speed Lines (56 tapered radial streaks strictly in official IMPOSSIBLE® palette)
    // colorSlot: 0 = #FFFFFF (White), 1 = #60A5FA (Light Royal Blue tint), 2 = #2563EB (Royal Blue)
    const rng = createRng(0x501d57ee);
    this._rng = rng;
    this._speedStreaks = Array.from({ length: 56 }, (_, i) => {
      const angle = (i / 56) * Math.PI * 2 + (rng() - 0.5) * 0.095;
      const colorSlot = i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
      return {
        angle,
        cos: Math.cos(angle),
        sin: Math.sin(angle),
        len: 0.14 + rng() * 0.24,
        phase: rng(),
        speed: 1.95 + rng() * 1.7,
        colorSlot,
        isBold: i % 3 === 0,
        // Progressive activation threshold so >125 MPH & x1..x10 streaks visibly escalate density
        minAct: (i % 7) * 0.11,
      };
    });

    // Pre-allocated 2D Translucent Peripheral Motion-Blur / Air-Shear Ribbons (28 soft wide radial blurs at 125–168 MPH)
    // Strictly confined to outer 33% lens periphery so the central 65% remains razor-sharp!
    this._shearRibbons = Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * Math.PI * 2 + (rng() - 0.5) * 0.14;
      const colorSlot = i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0; // 0: #FFFFFF, 1: #60A5FA, 2: #2563EB
      return {
        cos: Math.cos(angle),
        sin: Math.sin(angle),
        len: 0.20 + rng() * 0.26,
        phase: rng(),
        speed: 1.45 + rng() * 1.25,
        colorSlot,
        minAct: (i % 5) * 0.14,
      };
    });

    // Pre-allocated 2D Waterfall Mist Lens Droplet pool (34 sunlit droplets)
    this._droplets = Array.from({ length: 34 }, () => ({
      active: false,
      nx: 0, // normalized screen position 0..1
      ny: 0,
      r: 4,
      age: 0,
      life: 1.8,
      peakAlpha: 0.45,
      vx: 0,
      vy: 0,
      shimmerPhase: 0,
    }));
    this._activeDroplets = 0;

    // Pre-allocated Adrenaline Edge Shimmer filaments (20 sleek peripheral streams: #2563EB / #60A5FA / #FFFFFF)
    this._proxFilaments = Array.from({ length: 20 }, (_, i) => ({
      edge: i % 4, // 0: left, 1: right, 2: top, 3: bottom
      t: rng(),
      span: 0.11 + rng() * 0.17,
      speed: 1.45 + rng() * 1.45,
      phase: rng() * Math.PI * 2,
      colorSlot: i % 3, // 0: #2563EB, 1: #60A5FA, 2: #FFFFFF
      minStreak: i >= 12 ? 0.18 + ((i - 12) / 8) * 0.52 : 0,
    }));

    // Pre-allocated 2D Serene Canopy Sky Dust / Pollen Motes (36 calm floating motes when chuteOpen)
    // Kept outside central landing sightline so canopy steering stays razor-clear and serene
    this._canopyMotes = Array.from({ length: 36 }, (_, i) => {
      let nx = 0.04 + rng() * 0.92;
      let ny = 0.04 + rng() * 0.92;
      const dx = nx - 0.5;
      const dy = ny - 0.5;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.25) {
        const ang = dist > 0.001 ? Math.atan2(dy, dx) : rng() * Math.PI * 2;
        const rad = 0.27 + rng() * 0.22;
        nx = clamp(0.5 + Math.cos(ang) * rad, 0.03, 0.97);
        ny = clamp(0.5 + Math.sin(ang) * rad, 0.04, 0.96);
      }
      return {
        nx,
        ny,
        r: 1.35 + rng() * 2.45,
        vx: (rng() - 0.5) * 0.012,
        vy: -(0.008 + rng() * 0.016), // gentle upward sky-thermal float
        swayAmp: 0.004 + rng() * 0.008,
        swayFreq: 0.55 + rng() * 0.85,
        phase: rng() * Math.PI * 2,
        colorSlot: i % 5 === 0 ? 2 : i % 2 === 0 ? 1 : 0, // 0: #FFFFFF, 1: #60A5FA, 2: #2563EB subtle halo
        baseAlpha: 0.22 + rng() * 0.34,
      };
    });

    // Pre-allocated 2D Finish Halo Burst radial shimmer ticks (24 crisp ticks in #FFFFFF / #60A5FA)
    this._haloRays = Array.from({ length: 24 }, (_, i) => {
      const ang = (i / 24) * Math.PI * 2 + (rng() - 0.5) * 0.06;
      return {
        cos: Math.cos(ang),
        sin: Math.sin(ang),
        innerMul: 0.90 + (i % 3) * 0.025,
        outerMul: 1.06 + (i % 2) * 0.055,
        isLightBlue: i % 2 === 0,
      };
    });

    // Build 1-draw-call 3D THREE.Points atmosphere system
    this._initParticles();
    this.setCourse('lauterbrunnen');
  }

  _initParticles() {
    const count = this.particleCount;
    const box = this.boxSize;
    const rng = createRng(0x77b10ae1);

    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = rng() * box;
      positions[i * 3 + 1] = rng() * box;
      positions[i * 3 + 2] = rng() * box;

      seeds[i * 4 + 0] = rng();                // phase
      seeds[i * 4 + 1] = rng();                // sizeRand
      seeds[i * 4 + 2] = rng();                // colorSlot
      seeds[i * 4 + 3] = 0.55 + rng() * 0.95;  // driftMul
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));

    const waterfallUniforms = Array.from({ length: MAX_WATERFALLS }, () => new THREE.Vector4(0, 0, 0, 0));

    this._uniforms = {
      uTime: { value: 0 },
      uBoxSize: { value: box },
      uPixelRatio: { value: this.pixelRatio },
      uAspect: { value: 16 / 9 },
      uSpeedNorm: { value: 0 },
      uProxHeat: { value: 0 },
      uChuteBlend: { value: 0 },
      uBaseSize: { value: 4.4 },
      uSizeJitter: { value: 3.4 },
      uOpacity: { value: 0.72 },
      uSwirlAmp: { value: 2.2 },
      uStreakScale: { value: 1.15 },
      uShapeMode: { value: 0 },
      uCameraPos: { value: new THREE.Vector3() },
      uVelocity: { value: new THREE.Vector3() },
      uDrift: { value: new THREE.Vector3(1.1, 0.55, 0.65) },
      uColorA: { value: new THREE.Color('#fff9ec') },
      uColorB: { value: new THREE.Color('#e6f4ff') },
      uColorC: { value: new THREE.Color('#ffefc8') },
      uMistColor: { value: new THREE.Color('#f0fbff') },
      uWaterfalls: { value: waterfallUniforms },
    };

    const material = new THREE.ShaderMaterial({
      uniforms: this._uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
    });

    this.geometry = geometry;
    this.material = material;
    this.points = new THREE.Points(geometry, material);
    this.points.name = 'CinematicFX_BiomeMotes';
    // Never frustum-cull since particles dynamically wrap around camera in vertex shader
    this.points.frustumCulled = false;
    this.points.renderOrder = 12;

    if (this.scene) {
      this.scene.add(this.points);
    }
  }

  /**
   * Configure biome particles, sun direction, and waterfall mist plumes for the active course.
   * Accepts either a course object from `COURSES` or a course ID string (e.g. `'lauterbrunnen'`).
   */
  setCourse(courseOrId) {
    const course = typeof courseOrId === 'string' ? COURSES[courseOrId] : courseOrId;
    if (!course) return;

    this.course = course;
    this.biomeId = course.id || 'lauterbrunnen';
    const preset = BIOME_PRESETS[this.biomeId] || BIOME_PRESETS.lauterbrunnen;
    this.preset = preset;

    // Update biome shader uniforms
    const u = this._uniforms;
    u.uColorA.value.copy(preset.colorA);
    u.uColorB.value.copy(preset.colorB);
    u.uColorC.value.copy(preset.colorC);
    u.uMistColor.value.copy(preset.mistColor);
    u.uBaseSize.value = preset.baseSize;
    u.uSizeJitter.value = preset.sizeJitter;
    u.uOpacity.value = preset.opacity;
    u.uDrift.value.copy(preset.drift);
    u.uSwirlAmp.value = preset.swirlAmp;
    u.uStreakScale.value = preset.streakScale;
    u.uShapeMode.value = preset.shapeMode;

    const desiredBlend = preset.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    if (this.material.blending !== desiredBlend) {
      this.material.blending = desiredBlend;
      this.material.needsUpdate = true;
    }

    // Cache normalized 3D sun direction from course.sunPos
    if (course.sunPos) {
      this._sunDir.copy(course.sunPos).normalize();
    }

    // Resolve exact 3D waterfall world coordinates matching worldBuilder.js placement
    this._waterfalls.length = 0;
    const wfList = course.waterfalls || [];
    for (let i = 0; i < MAX_WATERFALLS; i++) {
      u.uWaterfalls.value[i].set(0, 0, 0, 0);
    }

    for (let i = 0; i < wfList.length && i < MAX_WATERFALLS; i++) {
      const wf = wfList[i];
      const cx = course.centerX(wf.z);
      const hw = course.halfWidth(wf.z);

      let lipX = cx + wf.side * (hw * 1.15);
      let lipY = wf.topY;
      for (let frac = 0.72; frac <= 1.38; frac += 0.04) {
        const testX = cx + wf.side * (hw * frac);
        const h = sampleTerrainHeight(course, testX, wf.z);
        if (h >= wf.topY - 22) {
          lipX = testX - wf.side * 4;
          lipY = Math.min(wf.topY, h + 4);
          break;
        }
      }
      const baseY = sampleTerrainHeight(course, lipX - wf.side * 24, wf.z) - 2;
      const mistScale = wf.mistScale || 1.0;
      // Mist blows valley-ward from tall cliff waterfalls proportionally across widened U-valleys
      const plumeX = lipX - wf.side * Math.max(24, hw * 0.28);
      const midY = (baseY + lipY) * 0.5;
      const radius3D = Math.max(105 * mistScale, hw * 0.95);
      const lensRadius = Math.max(125 * mistScale, hw * 1.22);

      this._waterfalls.push({
        name: wf.name || 'Waterfall',
        side: wf.side,
        x: plumeX,
        lipX,
        z: wf.z,
        baseY,
        topY: lipY,
        mistScale,
        lensRadius,
      });

      u.uWaterfalls.value[i].set(plumeX, midY, wf.z, radius3D);
    }

    this.reset();
  }

  /**
   * Clear transient lens droplets and reset smoothed intensity on instant restart or course change.
   */
  reset() {
    for (let i = 0; i < this._droplets.length; i++) {
      this._droplets[i].active = false;
    }
    this._activeDroplets = 0;
    this._waterfallMist = 0;
    this._dropletSpawnAcc = 0;
    this._streakIntensity = 0;
    this._highSpeedShear = 0;
    this._streakCount = 0;
    this._prevStreakCount = 0;
    this._streakLevel = 0;
    this._streakPopPulse = 0;
    this._adrenaline = 0;
    this._canopyBlend = 0;
    this._finishBurstT = 0;
    this._prevGameState = 'TITLE';
    if (this._uniforms && this._uniforms.uChuteBlend) {
      this._uniforms.uChuteBlend.value = 0;
    }
  }

  /**
   * Update 3D atmospheric particle shader uniforms, sun projection, waterfall mist proximity,
   * and 2D lens optical halation/vignette/droplet/wind-shear/canopy-mote/finish-halo simulation.
   * Call once per frame after camera update and BEFORE `renderer.render(scene, camera)`.
   *
   * @param {number} dt Frame delta time in seconds
   * @param {THREE.PerspectiveCamera} camera Active Three.js camera
   * @param {object} [state] Flight state (accepts `{ physics, isFirstPerson, gameState, ringBoost, ... }`)
   */
  update(dt, camera, state) {
    const safeDt = clamp(dt || 0.016, 0.001, 0.05);
    this.time += safeDt;

    const phys = state ? state.physics || null : null;
    const gameState = (state && state.gameState) || 'FLYING';
    const isFlying = gameState === 'FLYING';
    this._isFlying = isFlying;
    this._gameState = gameState;

    // Detect clean transition into FINISH state to trigger a brief crisp Royal Blue/White halo burst
    if (gameState === 'FINISH') {
      if (this._prevGameState !== 'FINISH') {
        this._finishBurstT = 0.0001;
      }
    } else if (this._finishBurstT !== 0) {
      this._finishBurstT = 0;
    }
    this._prevGameState = gameState;

    // Extract flight kinematics cleanly (flat overrides beat physics object)
    const speedMph =
      state && state.speedMph !== undefined
        ? state.speedMph
        : phys
          ? (typeof phys.getSpeedMph === 'function' ? phys.getSpeedMph() : phys.speed * 2.23694)
          : 0;
    const tuck = state && state.tuck !== undefined ? state.tuck : phys ? phys.tuck || 0 : 0;
    const roll = state && state.roll !== undefined ? state.roll : phys ? phys.roll || 0 : 0;
    const pitch = state && state.pitch !== undefined ? state.pitch : phys ? phys.pitch || 0 : 0;
    const proxHeat = state && state.proximityHeat !== undefined ? state.proximityHeat : phys ? phys.proximityHeat || 0 : 0;
    const proxMult = state && state.proximityMult !== undefined ? state.proximityMult : phys ? phys.proximityMult || 1.0 : 1.0;
    const chuteOpen = state && state.chuteOpen !== undefined ? state.chuteOpen : phys ? Boolean(phys.chuteOpen) : false;
    const streakCountRaw = state && state.streakCount !== undefined ? state.streakCount : phys ? phys.streakCount || 0 : 0;
    const streakPoppedRaw = state && state.streakPopped !== undefined ? state.streakPopped : phys ? phys.streakPopped || 0 : 0;
    const isFirstPerson = Boolean(state && state.isFirstPerson);
    const ringBoost = clamp((state && state.ringBoost) || 0, 0, 1);

    this._speedMph = speedMph;
    this._speedNorm = isFlying && !chuteOpen ? clamp((speedMph - 88) / 78, 0, 1) : 0;
    this._tuck = isFlying && !chuteOpen ? clamp(tuck, 0, 1) : 0;
    this._roll = roll;
    this._pitch = pitch;
    this._proxHeat = isFlying && !chuteOpen ? clamp(proxHeat, 0, 1) : 0;
    this._proxMult = proxMult;
    this._ringBoost = isFlying && !chuteOpen ? ringBoost : 0;
    this._chuteOpen = chuteOpen;
    this._isFirstPerson = isFirstPerson;

    // Track Proximity Combo Streak x1..x10 & tier-up adrenaline pulse
    const activeStreak = isFlying && !chuteOpen ? clamp(streakCountRaw | 0, 0, 10) : 0;
    if (isFlying && !chuteOpen && (streakPoppedRaw > 0 || activeStreak > this._prevStreakCount)) {
      this._streakPopPulse = clamp(0.5 + activeStreak * 0.05, 0.5, 1.0);
    }
    this._prevStreakCount = activeStreak;
    this._streakCount = activeStreak;
    const targetStreakLevel = activeStreak > 0 ? activeStreak / 10 : 0;
    this._streakLevel += (targetStreakLevel - this._streakLevel) * Math.min(1, safeDt * 7.5);
    if (this._streakPopPulse > 0) {
      this._streakPopPulse = Math.max(0, this._streakPopPulse - safeDt * 2.6);
    }

    // Smooth canopy serenity blend (1 when canopy open in flight or finish orbit; relaxes 3D streaks into floating motes)
    const targetCanopy = chuteOpen && (isFlying || gameState === 'FINISH') ? 1 : 0;
    this._canopyBlend += (targetCanopy - this._canopyBlend) * Math.min(1, safeDt * 3.8);

    if (state && state.position) {
      this._tmpPos.copy(state.position);
    } else if (phys && phys.position) {
      this._tmpPos.copy(phys.position);
    } else if (camera) {
      this._tmpPos.copy(camera.position);
    }

    if (state && state.velocity) {
      this._tmpVel.copy(state.velocity);
    } else if (phys && phys.velocity && isFlying) {
      this._tmpVel.copy(phys.velocity);
    } else {
      this._tmpVel.set(0, 0, 0);
    }

    if (state && state.sunPos) {
      this._sunDir.copy(state.sunPos).normalize();
    } else if (this.course && this.course.sunPos) {
      this._sunDir.copy(this.course.sunPos).normalize();
    }

    // 1. Update 3D GPU Particle Shader Uniforms
    const u = this._uniforms;
    u.uTime.value = this.time;
    u.uSpeedNorm.value = this._speedNorm;
    u.uProxHeat.value = clamp(this._proxHeat + this._streakLevel * 0.35, 0, 1);
    u.uChuteBlend.value = this._canopyBlend;
    u.uVelocity.value.copy(this._tmpVel);

    if (camera) {
      camera.updateMatrixWorld();
      u.uCameraPos.value.copy(camera.position);
      u.uAspect.value = camera.aspect || 16 / 9;

      // 2. Project 3D Sun Direction (course.sunPos) into 2D screen space every frame.
      //    Activates smoothly when facing within ~75° of the sun (cos(75°) ≈ 0.259, soft feather from ~83°),
      //    intensifying golden-hour atmospheric veiling glare & optical halation on golden-hour drop zones
      //    and staying calm/clean when looking away!
      camera.getWorldDirection(this._tmpCamFwd);
      const dotSun = this._sunDir.dot(this._tmpCamFwd);
      this._sunScreen.dotSun = dotSun;

      if (dotSun > 0.12) {
        this._tmpSunWorld.copy(camera.position).addScaledVector(this._sunDir, 1000);
        this._tmpSunProj.copy(this._tmpSunWorld).project(camera);

        const nx = this._tmpSunProj.x * 0.5 + 0.5;
        const ny = -this._tmpSunProj.y * 0.5 + 0.5;

        // Smooth angular & viewport-edge falloff
        const edgeDist = Math.max(Math.abs(nx - 0.5) * 2, Math.abs(ny - 0.5) * 2);
        const directFade = 1 - smoothstep(0.95, 1.56, edgeDist);
        const directFacing = smoothstep(0.18, 0.56, dotSun);
        const intensity = directFacing * directFade * this.preset.flareStrength;

        // Lush golden atmospheric veiling glare pouring softly from the sun side within ~75° (even over backlit ridges near frame edge)
        const halationStr = this.preset.halationStrength !== undefined ? this.preset.halationStrength : this.preset.flareStrength;
        const goldenMul = this.preset.goldenHour ? 1.0 : 0.72;
        const veilFacing = smoothstep(0.14, 0.48, dotSun);
        const veilIntensity = veilFacing * halationStr * goldenMul;

        // Oblique corner sun spill when high alpine sun sits just past the upper lens bezel (within ~75°)
        const grazeFade = smoothstep(0.16, 0.48, dotSun);
        const grazeIntensity = grazeFade * (1 - directFade * 0.72) * halationStr * 0.54;

        this._sunScreen.visible = intensity > 0.015 || veilIntensity > 0.015 || grazeIntensity > 0.015;
        this._sunScreen.nx = nx;
        this._sunScreen.ny = ny;
        this._sunScreen.intensity = intensity;
        this._sunScreen.veilIntensity = veilIntensity;
        this._sunScreen.grazeIntensity = grazeIntensity;
      } else {
        this._sunScreen.visible = false;
        this._sunScreen.intensity = 0;
        this._sunScreen.veilIntensity = 0;
        this._sunScreen.grazeIntensity = 0;
      }
    }

    // 3. Evaluate Waterfall Mist Proximity (Staubbach, Trümmelbach, Bridalveil, Shoshone, Kjeragfossen, Lysefjord)
    let targetMist = 0;
    let sideBias = 0;
    if (state && state.waterfallMist !== undefined) {
      targetMist = clamp(state.waterfallMist, 0, 1);
    } else if (isFlying && this._waterfalls.length > 0) {
      const px = this._tmpPos.x;
      const py = this._tmpPos.y;
      const pz = this._tmpPos.z;
      for (let i = 0; i < this._waterfalls.length; i++) {
        const wf = this._waterfalls[i];
        const dz = pz - wf.z;
        if (Math.abs(dz) > wf.lensRadius) continue;

        const clampedY = clamp(py, wf.baseY - 12, wf.topY + 26);
        const dy = py - clampedY;
        const dx = px - wf.x;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < wf.lensRadius) {
          const m = 1 - smoothstep(wf.lensRadius * 0.28, wf.lensRadius, dist);
          if (m > targetMist) {
            targetMist = m;
            sideBias = wf.side;
          }
        }
      }
    }
    this._waterfallMist += (targetMist - this._waterfallMist) * Math.min(1, safeDt * 7.5);
    this._waterfallSideBias = sideBias;

    // Advance Waterfall Mist Lens Droplets
    this._updateDroplets(safeDt);

    // 4. Advance Dynamic 160 MPH Peripheral Motion-Shear & Radial Wind-Shear Streaks (scales cleanly >125 MPH & streakCount)
    const speedOver125 = isFlying && !chuteOpen ? clamp((speedMph - 125) / 43, 0, 1) : 0;
    let rawStreak = 0;
    let rawShear = 0;
    if (isFlying && !chuteOpen) {
      const speedPart = smoothstep(120, 166, speedMph) * 0.74;
      const tuckPart = this._tuck * 0.44;
      const streakPart = this._streakCount > 0 ? 0.20 + this._streakLevel * 0.58 : 0;
      const proxPart = this._proxHeat * 0.24;
      const boostPart = this._ringBoost * 0.34 + this._streakPopPulse * 0.24;
      rawStreak = clamp(speedPart + tuckPart + streakPart + proxPart + boostPart, 0, 1);

      rawShear = clamp(
        speedOver125 * 0.78 +
        this._tuck * 0.32 +
        (this._streakCount > 0 ? 0.16 + this._streakLevel * 0.52 : 0) +
        this._ringBoost * 0.24 +
        this._streakPopPulse * 0.20,
        0,
        1
      );
    }
    this._streakIntensity += (rawStreak - this._streakIntensity) * Math.min(1, safeDt * (chuteOpen ? 8.5 : 10.5));
    this._highSpeedShear += (rawShear - this._highSpeedShear) * Math.min(1, safeDt * 9.0);

    // Smooth cinema wide-angle lens vignette (deepens gently at 125–168 MPH & tuck/prox; eases in 1P helmet visor)
    const baseVig = 0.62 * (1 - this._canopyBlend * 0.20);
    const dynamicVig = isFlying && !chuteOpen
      ? speedOver125 * 0.16 + this._tuck * 0.08 + this._proxHeat * 0.08
      : 0;
    const targetVig = clamp(baseVig + dynamicVig, 0.44, 0.86) * (isFirstPerson ? 0.42 : 1.0);
    this._vignetteAlpha += (targetVig - this._vignetteAlpha) * Math.min(1, safeDt * 6.5);

    if (this._streakIntensity > 0.015) {
      const rateScale = 0.80 + this._streakIntensity * 1.32 + this._tuck * 0.45 + this._streakLevel * 0.55;
      for (let i = 0; i < this._speedStreaks.length; i++) {
        const s = this._speedStreaks[i];
        s.phase = (s.phase + safeDt * s.speed * rateScale) % 1;
      }
    }

    if (this._highSpeedShear > 0.02) {
      const ribbonRate = 0.85 + this._highSpeedShear * 1.35 + this._tuck * 0.40;
      for (let i = 0; i < this._shearRibbons.length; i++) {
        const rb = this._shearRibbons[i];
        rb.phase = (rb.phase + safeDt * rb.speed * ribbonRate) % 1;
      }
    }

    // 5. Advance Subtle Edge Adrenaline Shimmer (high-speed tuck + proximity + escalating x1..x10 streak)
    let rawAdrenaline = 0;
    if (isFlying && !chuteOpen) {
      const tuckAdren = this._tuck * clamp((speedMph - 102) / 54, 0.24, 1) * 0.54;
      const streakAdren = this._streakCount > 0 ? 0.20 + this._streakLevel * 0.68 : 0;
      const proxAdren = this._proxHeat * 0.84;
      rawAdrenaline = clamp(
        Math.max(proxAdren, tuckAdren) + streakAdren * 0.62 + this._streakPopPulse * 0.36,
        0,
        1
      );
    }
    this._adrenaline += (rawAdrenaline - this._adrenaline) * Math.min(1, safeDt * 9.0);

    if (this._adrenaline > 0.025) {
      const filRate = 0.85 + this._adrenaline * 0.95 + this._streakLevel * 0.45;
      for (let i = 0; i < this._proxFilaments.length; i++) {
        const f = this._proxFilaments[i];
        f.t = (f.t + safeDt * f.speed * filRate) % 1;
      }
    }

    // 6. Advance Serene Floating Canopy Sky Dust / Pollen Motes when chuteOpen
    if (this._canopyBlend > 0.01) {
      const rollDrift = -clamp(this._roll, -1.0, 1.0) * 0.032;
      for (let i = 0; i < this._canopyMotes.length; i++) {
        const m = this._canopyMotes[i];
        const swayX = Math.sin(this.time * m.swayFreq + m.phase) * m.swayAmp;
        m.nx += (m.vx + swayX + rollDrift) * safeDt;
        m.ny += m.vy * safeDt;
        if (m.nx < 0.02) m.nx += 0.96;
        else if (m.nx > 0.98) m.nx -= 0.96;
        if (m.ny < 0.02) m.ny += 0.96;
        else if (m.ny > 0.98) m.ny -= 0.96;
      }
    }

    // 7. Advance Brief Crisp FINISH Royal Blue / White Halo Burst (~1.15s)
    if (this._finishBurstT > 0 && this._finishBurstT < 1) {
      this._finishBurstT = Math.min(1, this._finishBurstT + safeDt / 1.15);
    }
  }

  _updateDroplets(dt) {
    // Spawn delicate sunlit mist droplets near screen edges when flying near a waterfall
    if (this._waterfallMist > 0.05) {
      const povMult = this._isFirstPerson ? 1.45 : 1.0;
      const spawnRate = this._waterfallMist * 26.0 * povMult;
      this._dropletSpawnAcc += spawnRate * dt;

      while (this._dropletSpawnAcc >= 1.0) {
        this._dropletSpawnAcc -= 1.0;
        this._spawnDroplet();
      }
    } else {
      this._dropletSpawnAcc = 0;
    }

    // Advance active droplets & clean evaporation (faster airflow evaporates quicker)
    const evapSpeed = 1.0 + this._speedNorm * 0.65;
    let activeCount = 0;
    for (let i = 0; i < this._droplets.length; i++) {
      const d = this._droplets[i];
      if (!d.active) continue;

      d.age += dt * evapSpeed;
      if (d.age >= d.life) {
        d.active = false;
        continue;
      }

      // Subtle radial wind shear pushes droplets gently outward toward lens bezel
      const windPush = 0.25 + this._speedNorm * 0.95;
      d.nx += d.vx * dt * windPush;
      d.ny += d.vy * dt * windPush;
      activeCount++;
    }
    this._activeDroplets = activeCount;
  }

  _spawnDroplet() {
    let slot = null;
    for (let i = 0; i < this._droplets.length; i++) {
      if (!this._droplets[i].active) {
        slot = this._droplets[i];
        break;
      }
    }
    if (!slot) return;

    const rng = this._rng;
    // Place strictly in the outer screen frame ring so center sightline stays razor clean
    let angle = rng() * Math.PI * 2;
    if (this._waterfallSideBias !== 0 && rng() < 0.55) {
      // Bias slightly toward the side of the screen facing the waterfall
      const baseAngle = this._waterfallSideBias > 0 ? 0 : Math.PI;
      angle = baseAngle + (rng() - 0.5) * 1.9;
    }
    const rad = 0.34 + rng() * 0.21; // 0.34..0.55 from center (edges & corners)
    const nx = clamp(0.5 + Math.cos(angle) * rad * 1.08, 0.03, 0.97);
    const ny = clamp(0.5 + Math.sin(angle) * rad * 0.98, 0.04, 0.96);

    const outX = nx - 0.5;
    const outY = ny - 0.5;
    const outLen = Math.hypot(outX, outY) || 1;

    slot.active = true;
    slot.nx = nx;
    slot.ny = ny;
    slot.r = 2.4 + rng() * 5.6;
    slot.age = 0;
    slot.life = 1.35 + rng() * 1.35;
    slot.peakAlpha = (0.28 + rng() * 0.36) * (0.55 + this._waterfallMist * 0.45);
    slot.vx = (outX / outLen) * (0.018 + rng() * 0.028);
    slot.vy = (outY / outLen) * (0.018 + rng() * 0.028) + 0.008; // slight gravity + wind
    slot.shimmerPhase = rng() * Math.PI * 2;
  }

  /**
   * Lazily build and cache unit-space Canvas2D gradients once per context / biome switch.
   * All dynamic opacity/sizing is driven via ctx.scale + ctx.globalAlpha -> ZERO per-frame heap allocations!
   */
  _ensureGradients(ctx) {
    const c = this._gradCache;
    if (c.ctx === ctx && c.biomeId === this.biomeId) return c;

    const sunTint = this.preset.sunTint;
    const sr = sunTint[0];
    const sg = sunTint[1];
    const sb = sunTint[2];

    const halTint = this.preset.halationTint || sunTint;
    const hr = halTint[0];
    const hg = halTint[1];
    const hb = halTint[2];

    // Natural GoPro wide-angle optical lens vignette (central 65% strictly 0.00 alpha, soft dark filmic corners)
    const lensVignette = ctx.createRadialGradient(0, 0, 0.56, 0, 0, 1.0);
    lensVignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    lensVignette.addColorStop(0.32, 'rgba(4, 8, 16, 0.04)');
    lensVignette.addColorStop(0.64, 'rgba(5, 9, 18, 0.17)');
    lensVignette.addColorStop(0.86, 'rgba(3, 6, 12, 0.36)');
    lensVignette.addColorStop(1, 'rgba(0, 0, 0, 0.56)');

    // Broad atmospheric golden-hour veiling glare pouring softly across backlit ridges
    const sunVeil = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    sunVeil.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0.24)`);
    sunVeil.addColorStop(0.24, `rgba(${hr}, ${hg}, ${hb}, 0.16)`);
    sunVeil.addColorStop(0.54, `rgba(${hr}, ${hg}, ${hb}, 0.065)`);
    sunVeil.addColorStop(0.82, `rgba(${hr}, ${hg}, ${hb}, 0.018)`);
    sunVeil.addColorStop(1, `rgba(${hr}, ${hg}, ${hb}, 0)`);

    // Oblique bezel spill when sun sits slightly past upper viewport rim
    const sunGraze = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    sunGraze.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0.26)`);
    sunGraze.addColorStop(0.36, `rgba(${hr}, ${hg}, ${hb}, 0.13)`);
    sunGraze.addColorStop(0.72, 'rgba(96, 165, 250, 0.035)');
    sunGraze.addColorStop(1, 'rgba(255, 255, 255, 0)');

    // Ring 1: Soft sunlit solar core + warm golden inner optical halation (smooth atmospheric falloff, never a harsh dot on rock)
    const sunBloom = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    sunBloom.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0.22)`);
    sunBloom.addColorStop(0.22, `rgba(${sr}, ${sg}, ${sb}, 0.16)`);
    sunBloom.addColorStop(0.54, `rgba(${hr}, ${hg}, ${hb}, 0.085)`);
    sunBloom.addColorStop(0.82, `rgba(${hr}, ${hg}, ${hb}, 0.025)`);
    sunBloom.addColorStop(1, `rgba(${hr}, ${hg}, ${hb}, 0)`);

    // Ring 2: Broad golden mid-corona atmospheric scatter halo pouring softly over sunlit ridges
    const sunCorona = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    sunCorona.addColorStop(0, `rgba(${sr}, ${sg}, ${sb}, 0.15)`);
    sunCorona.addColorStop(0.36, `rgba(${hr}, ${hg}, ${hb}, 0.095)`);
    sunCorona.addColorStop(0.72, `rgba(${hr}, ${hg}, ${hb}, 0.030)`);
    sunCorona.addColorStop(1, `rgba(${hr}, ${hg}, ${hb}, 0)`);

    // Ring 3: Delicate concentric optical diffraction ring (warm gold inner + subtle #60A5FA lens-coating rim)
    const sunHaloRing = ctx.createRadialGradient(0, 0, 0.62, 0, 0, 1);
    sunHaloRing.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sunHaloRing.addColorStop(0.38, `rgba(${hr}, ${hg}, ${hb}, 0.045)`);
    sunHaloRing.addColorStop(0.62, `rgba(${sr}, ${sg}, ${sb}, 0.075)`);
    sunHaloRing.addColorStop(0.80, 'rgba(96, 165, 250, 0.048)');
    sunHaloRing.addColorStop(1, 'rgba(96, 165, 250, 0)');

    // Whisper-soft warm golden horizontal optical spill ribbon (strictly gated to open upper sky)
    const sunGoldStreak = ctx.createLinearGradient(-1, 0, 1, 0);
    sunGoldStreak.addColorStop(0, `rgba(${hr}, ${hg}, ${hb}, 0)`);
    sunGoldStreak.addColorStop(0.28, `rgba(${hr}, ${hg}, ${hb}, 0.07)`);
    sunGoldStreak.addColorStop(0.46, `rgba(${sr}, ${sg}, ${sb}, 0.14)`);
    sunGoldStreak.addColorStop(0.5, 'rgba(255, 255, 255, 0.18)');
    sunGoldStreak.addColorStop(0.54, `rgba(${sr}, ${sg}, ${sb}, 0.14)`);
    sunGoldStreak.addColorStop(0.72, `rgba(${hr}, ${hg}, ${hb}, 0.07)`);
    sunGoldStreak.addColorStop(1, `rgba(${hr}, ${hg}, ${hb}, 0)`);

    // Subtle IMPOSSIBLE® #60A5FA / #2563EB cinema anamorphic lens tint (80% attenuated, open upper sky only)
    const sunAnam = ctx.createLinearGradient(-1, 0, 1, 0);
    sunAnam.addColorStop(0, 'rgba(37, 99, 235, 0)');
    sunAnam.addColorStop(0.28, 'rgba(37, 99, 235, 0.09)');
    sunAnam.addColorStop(0.45, 'rgba(96, 165, 250, 0.16)');
    sunAnam.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
    sunAnam.addColorStop(0.55, 'rgba(96, 165, 250, 0.16)');
    sunAnam.addColorStop(0.72, 'rgba(37, 99, 235, 0.09)');
    sunAnam.addColorStop(1, 'rgba(37, 99, 235, 0)');

    // IMPOSSIBLE® Official Brand Adrenaline Edge Shimmer gradients (#2563EB, #60A5FA, #0D2856)
    const edgeL = ctx.createLinearGradient(0, 0, 1, 0);
    edgeL.addColorStop(0, 'rgba(37, 99, 235, 0.26)');
    edgeL.addColorStop(0.28, 'rgba(96, 165, 250, 0.13)');
    edgeL.addColorStop(0.58, 'rgba(13, 40, 86, 0.09)');
    edgeL.addColorStop(1, 'rgba(37, 99, 235, 0)');

    const edgeR = ctx.createLinearGradient(1, 0, 0, 0);
    edgeR.addColorStop(0, 'rgba(37, 99, 235, 0.26)');
    edgeR.addColorStop(0.28, 'rgba(96, 165, 250, 0.13)');
    edgeR.addColorStop(0.58, 'rgba(13, 40, 86, 0.09)');
    edgeR.addColorStop(1, 'rgba(37, 99, 235, 0)');

    const edgeT = ctx.createLinearGradient(0, 0, 0, 1);
    edgeT.addColorStop(0, 'rgba(37, 99, 235, 0.18)');
    edgeT.addColorStop(0.42, 'rgba(13, 40, 86, 0.07)');
    edgeT.addColorStop(1, 'rgba(37, 99, 235, 0)');

    const edgeB = ctx.createLinearGradient(0, 1, 0, 0);
    edgeB.addColorStop(0, 'rgba(37, 99, 235, 0.18)');
    edgeB.addColorStop(0.42, 'rgba(13, 40, 86, 0.07)');
    edgeB.addColorStop(1, 'rgba(37, 99, 235, 0)');

    // Crisp Royal Blue / White FINISH Halo Burst ring aura (center 0..0.55 strictly transparent!)
    const finishHalo = ctx.createRadialGradient(0, 0, 0.54, 0, 0, 1.0);
    finishHalo.addColorStop(0, 'rgba(37, 99, 235, 0)');
    finishHalo.addColorStop(0.45, 'rgba(96, 165, 250, 0.18)');
    finishHalo.addColorStop(0.72, 'rgba(255, 255, 255, 0.28)');
    finishHalo.addColorStop(0.88, 'rgba(37, 99, 235, 0.30)');
    finishHalo.addColorStop(1, 'rgba(37, 99, 235, 0)');

    c.ctx = ctx;
    c.biomeId = this.biomeId;
    c.lensVignette = lensVignette;
    c.sunVeil = sunVeil;
    c.sunGraze = sunGraze;
    c.sunBloom = sunBloom;
    c.sunCorona = sunCorona;
    c.sunHaloRing = sunHaloRing;
    c.sunGoldStreak = sunGoldStreak;
    c.sunAnam = sunAnam;
    c.edgeL = edgeL;
    c.edgeR = edgeR;
    c.edgeT = edgeT;
    c.edgeB = edgeB;
    c.finishHalo = finishHalo;
    return c;
  }

  /**
   * Render the 2D Cinema Camera Lens & High-Speed Motion-Shear Canvas Layer onto `#fx-canvas` (`fxCtx`).
   * Overhead: <0.25ms/frame (zero per-frame heap allocations, cached unit gradients + batched strokes).
   *
   * @param {CanvasRenderingContext2D} ctx 2D rendering context of `#fx-canvas`
   * @param {number} w Canvas pixel width
   * @param {number} h Canvas pixel height
   * @param {object} [state] Optional per-call state overrides (`{ camera, dt, ... }`)
   */
  render2D(ctx, w, h, state) {
    if (!ctx || w <= 0 || h <= 0) return;

    // Allow callers that invoke render2D directly with `{ camera, dt }` without separate update()
    if (state && state.camera && state.dt !== undefined) {
      this.update(state.dt, state.camera, state);
    }

    ctx.clearRect(0, 0, w, h);

    // 1. Subtle Natural GoPro Wide-Angle Optical Vignette (anchors dark corner contrast; center 65% untouched!)
    if (this._vignetteAlpha > 0.01) {
      this._drawOpticalVignette(ctx, w, h);
    }

    // 2. Dynamic 3D-Projected Sun-Direction Optical Halation, Veiling Glare & Subtle Anamorphic Streak
    if (this._sunScreen.visible) {
      this._drawSunHalation(ctx, w, h);
    }

    // 3. Waterfall Mist Lens Droplets (near screen edges, sparkling & evaporating cleanly)
    if (this._activeDroplets > 0) {
      this._drawWaterfallDroplets(ctx, w, h);
    }

    // 4. Serene Floating Canopy Sky Dust / Pollen Motes when chuteOpen
    if (this._canopyBlend > 0.015) {
      this._drawCanopyMotes(ctx, w, h);
    }

    // 5. Dynamic 160 MPH Peripheral Motion-Shear Ribbons + Radial Wind-Shear Streaks (>125 MPH & streakCount; center 65% clear)
    if (this._streakIntensity > 0.02 || this._highSpeedShear > 0.02) {
      this._drawWindShearLines(ctx, w, h);
    }

    // 6. Subtle Edge Adrenaline Shimmer (high-speed tuck + proximity + escalating x1..x10 streak; #2563EB/#60A5FA/#0D2856/#FFFFFF)
    if (this._adrenaline > 0.03 && !this._chuteOpen && this._isFlying) {
      this._drawProximityShimmer(ctx, w, h);
    }

    // 7. Brief Crisp Royal Blue / White Heroic Halo Burst on gameState === 'FINISH'
    if (this._finishBurstT > 0 && this._finishBurstT < 1) {
      this._drawFinishHalo(ctx, w, h);
    }
  }

  /**
   * Subtle natural GoPro wide-angle lens corner darkening that anchors filmic dynamic range
   * while leaving the central 65% of the frame 100% razor sharp and untouched.
   */
  _drawOpticalVignette(ctx, w, h) {
    const cache = this._ensureGradients(ctx);
    const rx = w * 0.72;
    const ry = h * 0.72;

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(rx, ry);
    ctx.globalAlpha = clamp(this._vignetteAlpha, 0, 0.9);
    ctx.fillStyle = cache.lensVignette;
    ctx.fillRect(-0.72, -0.72, 1.44, 1.44);
    ctx.restore();
  }

  /**
   * Photoreal Sun-Direction Optical Halation & Golden Atmospheric Veiling Glare.
   * Dynamically intensifies on golden-hour drop zones (Lauterbrunnen, Moab, Wadi Rum, Kjerag, Rio, Table Mountain)
   * when facing within ~75° of the sun and stays calm/clean when looking away.
   * Any anamorphic streak / lens ghost is strictly gated to the open upper sky corridor (sy < 0.34*h & central open sky)
   * at 80% attenuated alpha so it NEVER slices across dark foreground rock cliffs.
   */
  _drawSunHalation(ctx, w, h) {
    const cache = this._ensureGradients(ctx);
    const nx = this._sunScreen.nx;
    const ny = this._sunScreen.ny;
    const sx = nx * w;
    const sy = ny * h;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const povScale = this._isFirstPerson ? 0.92 : 1.0;
    const intensity = this._sunScreen.intensity * povScale;
    const veil = this._sunScreen.veilIntensity * povScale;
    const graze = this._sunScreen.grazeIntensity * povScale;
    const minDim = Math.min(w, h);

    // Strictly gate directional anamorphic streak & lens artifacts to the open upper sky corridor
    // (sunY < 0.34*h AND central open valley sky corridor nx ~0.34..0.66) -> ZERO hard laser lines over flanking cliffs!
    const skyYGate = 1 - smoothstep(0.18, 0.34, ny);
    const skyXGate = 1 - smoothstep(0.08, 0.17, Math.abs(nx - 0.5));
    const openSkyGate = skyYGate * skyXGate;

    ctx.save();

    // Ray-clamp off-screen sun direction onto the viewport rim so golden veiling glare preserves exact 3D sun azimuth
    const ox = nx - 0.5;
    const oy = ny - 0.5;
    const maxAbs = Math.max(Math.abs(ox), Math.abs(oy), 0.0001);
    const veilRim = maxAbs > 0.56 ? 0.56 / maxAbs : 1.0;
    const grazeRim = maxAbs > 0.53 ? 0.53 / maxAbs : 1.0;

    // 1. Broad Golden Atmospheric Veiling Glare ('screen' keeps sunlit cliff ridges creamy without harsh RGB clipping)
    if (veil > 0.015) {
      const vx = (0.5 + ox * veilRim) * w;
      const vy = (0.5 + oy * veilRim) * h;
      const vr = minDim * (0.72 + 0.18 * clamp(veil, 0, 1.2));
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.translate(vx, vy);
      ctx.scale(vr, vr);
      ctx.globalAlpha = clamp(veil * 0.90, 0, 0.95);
      ctx.fillStyle = cache.sunVeil;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.globalCompositeOperation = 'lighter';

    // 2. Oblique Bezel Sun Spill when sun sits slightly past upper frame rim (e.g. backlit alpine cliff ridge)
    if (graze > 0.015) {
      const gx = (0.5 + ox * grazeRim) * w;
      const gy = (0.5 + oy * grazeRim) * h;
      const gr = minDim * 0.44;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.scale(gr, gr);
      ctx.globalAlpha = clamp(graze, 0, 0.92);
      ctx.fillStyle = cache.sunGraze;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (intensity > 0.015) {
      const bloomR = minDim * (0.31 + 0.05 * intensity);
      const coronaR = minDim * (0.52 + 0.08 * intensity);
      const ringR = minDim * 0.30;

      // A. Broad Warm Golden Upper-Sky Mid-Corona Atmospheric Scatter Halo (pours softly over sunlit ridges!)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(coronaR, coronaR);
      ctx.globalAlpha = clamp(intensity * (this.preset.goldenHour ? 0.98 : 0.74), 0, 0.96);
      ctx.fillStyle = cache.sunCorona;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // B. Soft Warm Golden Solar Bloom (gently softened when sun sits over flanking cliff rim so it reads as backlit mist)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(bloomR, bloomR);
      ctx.globalAlpha = clamp(intensity * (0.58 + 0.42 * openSkyGate), 0, 0.95);
      ctx.fillStyle = cache.sunBloom;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // C. Open-Sky-Only Subtle Optical Diffraction Ring, Whisper Anamorphic Sheen (80% attenuated) & Restrained Ghosts
      // Strictly active ONLY when sunY < 0.34*h inside the open central sky corridor (never slicing across opaque rock!)
      if (openSkyGate > 0.02 && intensity > 0.12) {
        const skyOptical = intensity * openSkyGate;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(ringR, ringR);
        ctx.globalAlpha = clamp(skyOptical * 0.42, 0, 0.42);
        ctx.fillStyle = cache.sunHaloRing;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Heavily attenuated (80% cut) whisper-soft horizontal anamorphic sheen — zero hard white laser line!
        const streakHalfW = w * (0.20 + 0.06 * intensity);
        const streakH = Math.max(2.6, minDim * 0.011);

        if (this.preset.goldenHour) {
          ctx.save();
          ctx.translate(sx, sy);
          ctx.scale(streakHalfW * 1.08, streakH * 2.2);
          ctx.globalAlpha = clamp(skyOptical * 0.12, 0, 0.14);
          ctx.fillStyle = cache.sunGoldStreak;
          ctx.fillRect(-1, -0.5, 2, 1);
          ctx.restore();
        }

        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(streakHalfW, streakH);
        ctx.globalAlpha = clamp(skyOptical * 0.18, 0, 0.20);
        ctx.fillStyle = cache.sunAnam;
        ctx.fillRect(-1, -0.5, 2, 1);
        ctx.restore();

        // Ultra-delicate multi-coated optical lens ghost bokeh along the sun -> center -> opposite axis
        const dx = cx - sx;
        const dy = cy - sy;

        ctx.fillStyle = '#2563eb';
        ctx.globalAlpha = clamp(0.040 * skyOptical, 0, 0.06);
        ctx.beginPath();
        ctx.arc(sx + dx * 0.58, sy + dy * 0.58, minDim * 0.024, 0, Math.PI * 2);
        ctx.fill();

        const g2x = sx + dx * 1.38;
        const g2y = sy + dy * 1.38;
        const g2r = minDim * 0.036;
        ctx.fillStyle = '#60a5fa';
        ctx.globalAlpha = clamp(0.030 * skyOptical, 0, 0.05);
        ctx.beginPath();
        ctx.arc(g2x, g2y, g2r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = clamp(0.040 * skyOptical, 0, 0.06);
        ctx.beginPath();
        ctx.arc(sx + dx * 1.72, sy + dy * 1.72, minDim * 0.015, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawSunFlare(ctx, w, h) {
    this._drawSunHalation(ctx, w, h);
  }

  _drawWaterfallDroplets(ctx, w, h) {
    // Direction toward projected sun (or upper-center default) for realistic sunlit bead specular highlights
    const sunX = this._sunScreen.visible ? this._sunScreen.nx * w : w * 0.65;
    const sunY = this._sunScreen.visible ? this._sunScreen.ny * h : h * 0.15;
    const scaleR = Math.min(w, h) / 720;

    ctx.save();
    for (let i = 0; i < this._droplets.length; i++) {
      const d = this._droplets[i];
      if (!d.active) continue;

      const lifeT = d.age / d.life;
      // Fast crisp splash-on (0..0.12), slow clean evaporation (0.32..1.0)
      const fadeIn = smoothstep(0.0, 0.12, lifeT);
      const fadeOut = 1.0 - smoothstep(0.32, 1.0, lifeT);
      const sparkle = 0.86 + 0.14 * Math.sin(this.time * 9.5 + d.shimmerPhase);
      const alpha = d.peakAlpha * fadeIn * fadeOut * sparkle;
      if (alpha <= 0.012) continue;

      const x = d.nx * w;
      const y = d.ny * h;
      // Shrink slightly as the droplet evaporates cleanly
      const r = d.r * scaleR * (1.0 - lifeT * 0.24);
      if (r < 0.8) continue;

      const sdx = sunX - x;
      const sdy = sunY - y;
      const invLen = 1 / (Math.hypot(sdx, sdy) || 1);
      const angToSun = Math.atan2(sdy, sdx);

      // 1. Translucent sunlit glass bead body
      ctx.fillStyle = '#60a5fa';
      ctx.globalAlpha = alpha * 0.20;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // 2. Delicate sunlit refraction crescent on the rim facing the sun
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = alpha * 0.72;
      ctx.lineWidth = Math.max(0.85, r * 0.22);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.86, angToSun - 0.85, angToSun + 0.85);
      ctx.stroke();

      // 3. Opposite subtle cool refraction rim (gives physical water-lens depth)
      ctx.strokeStyle = '#60a5fa';
      ctx.globalAlpha = alpha * 0.35;
      ctx.lineWidth = Math.max(0.7, r * 0.16);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.88, angToSun + Math.PI - 0.6, angToSun + Math.PI + 0.6);
      ctx.stroke();

      // 4. Crisp pinpoint sun sparkle inside droplet
      const specX = x + sdx * invLen * r * 0.42;
      const specY = y + sdy * invLen * r * 0.42;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = alpha * 0.94;
      ctx.beginPath();
      ctx.arc(specX, specY, Math.max(0.75, r * 0.24), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawCanopyMotes(ctx, w, h) {
    const blend = this._canopyBlend;
    const scaleR = Math.min(w, h) / 720;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 3 batched official IMPOSSIBLE® sky-dust passes (#FFFFFF, #60A5FA, soft #2563EB shimmer)
    for (let slot = 0; slot < 3; slot++) {
      ctx.fillStyle = slot === 0 ? '#ffffff' : slot === 1 ? '#60a5fa' : '#2563eb';
      for (let i = 0; i < this._canopyMotes.length; i++) {
        const m = this._canopyMotes[i];
        if (m.colorSlot !== slot) continue;

        const dx = m.nx - 0.5;
        const dy = m.ny - 0.5;
        const centerDist = Math.hypot(dx, dy);
        // Keep central bullseye aim corridor serene and crystal clear
        const centerMask = smoothstep(0.14, 0.30, centerDist);
        const twinkle = 0.62 + 0.38 * Math.sin(this.time * 2.2 + m.phase);
        const alpha = m.baseAlpha * blend * twinkle * (0.18 + 0.82 * centerMask);
        if (alpha <= 0.015) continue;

        const x = m.nx * w;
        const y = m.ny * h;
        const r = m.r * scaleR * (slot === 2 ? 1.55 : 1.0);

        ctx.globalAlpha = clamp(slot === 2 ? alpha * 0.48 : alpha, 0, 0.65);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();

        // Crisp pinpoint sunlit pollen core on light-blue / royal-blue glints
        if (slot !== 0 && r > 1.3) {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = clamp(alpha * 0.82, 0, 0.72);
          ctx.beginPath();
          ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = slot === 1 ? '#60a5fa' : '#2563eb';
        }
      }
    }

    ctx.restore();
  }

  _drawWindShearLines(ctx, w, h) {
    const intensity = this._streakIntensity;
    const shear = this._highSpeedShear;
    const streakLvl = this._streakLevel;
    const tuck = this._tuck;
    const pop = this._streakPopPulse;

    // Elliptical radial projection keeps the central 65%+ viewport 100% razor-sharp across all aspect ratios!
    const halfW = w * 0.5;
    const halfH = h * 0.5;
    const cx = halfW - clamp(this._roll, -1.2, 1.2) * w * 0.028;
    const cy = halfH + clamp(this._pitch + 0.18, -0.7, 0.7) * h * 0.024;
    const povBoost = this._isFirstPerson ? 1.18 : 1.0;
    const minDim = Math.min(w, h);

    // Strictly keep central 65%+ crystal clear (0.65 in 1P POV, 0.68 in FPV drone / 3P chase)
    const innerEllip = this._isFirstPerson ? 0.65 : 0.68;
    const spanRange = 1.14 - innerEllip;

    ctx.save();
    ctx.lineCap = 'round';

    // PASS A: Subtle Translucent GoPro 125–168 MPH Peripheral Velocity Motion-Blur / Air-Shear Ribbons
    // 3 batched strokes in official IMPOSSIBLE® accents (#FFFFFF, #60A5FA, #2563EB) -> ZERO heap allocations!
    if (shear > 0.02) {
      const ribbonAct = clamp(shear + streakLvl * 0.35 + tuck * 0.22 + pop * 0.20, 0, 1);
      const ribbonInner = innerEllip + 0.02;
      const ribbonSpan = 1.18 - ribbonInner;
      const baseRibbonW = Math.max(4.0, minDim * 0.0095) * (0.85 + shear * 0.55);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let slot = 0; slot < 3; slot++) {
        if (slot === 2) {
          ctx.strokeStyle = '#2563eb';
          ctx.globalAlpha = clamp((0.055 + streakLvl * 0.045 + this._proxHeat * 0.03) * shear * povBoost, 0, 0.13);
        } else if (slot === 1) {
          ctx.strokeStyle = '#60a5fa';
          ctx.globalAlpha = clamp((0.050 + streakLvl * 0.040 + tuck * 0.025) * shear * povBoost, 0, 0.12);
        } else {
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = clamp((0.062 + tuck * 0.032 + streakLvl * 0.025) * shear * povBoost, 0, 0.13);
        }
        ctx.lineWidth = slot === 0 ? baseRibbonW * 1.12 : baseRibbonW * 0.92;

        ctx.beginPath();
        let hasRib = false;
        for (let i = 0; i < this._shearRibbons.length; i++) {
          const rb = this._shearRibbons[i];
          if (rb.colorSlot !== slot) continue;
          if (ribbonAct < rb.minAct) continue;

          const env = Math.sin(rb.phase * Math.PI);
          if (env < 0.10) continue;

          const u0 = ribbonInner + rb.phase * ribbonSpan * 0.62;
          const segU = rb.len * (0.55 + shear * 0.72 + streakLvl * 0.25) * env;
          const u1 = u0 + segU;

          ctx.moveTo(cx + rb.cos * halfW * u0, cy + rb.sin * halfH * u0);
          ctx.lineTo(cx + rb.cos * halfW * u1, cy + rb.sin * halfH * u1);
          hasRib = true;
        }
        if (hasRib) ctx.stroke();
      }
      ctx.restore();
    }

    // PASS B: Crisp Translucent Tapered Radial Wind-Shear Streaks (>125 MPH & x1..x10 streakCount)
    if (intensity > 0.02) {
      const activation = clamp(intensity + streakLvl * 0.40 + tuck * 0.24 + pop * 0.25, 0, 1);

      const whiteBase = (0.20 + tuck * 0.12 + streakLvl * 0.12) * intensity * povBoost;
      const lightBlueBase = (0.17 + tuck * 0.12 + streakLvl * 0.24 + pop * 0.14) * intensity * povBoost;
      const royalBlueBase = (0.20 + this._proxHeat * 0.20 + tuck * 0.14 + streakLvl * 0.30 + pop * 0.20) * intensity * povBoost;

      // 6 batched style buckets (3 IMPOSSIBLE® colors: #FFFFFF, #60A5FA, #2563EB × fine/bold) -> ZERO allocations!
      for (let bucket = 0; bucket < 6; bucket++) {
        const colorSlot = bucket >> 1; // 0: #FFFFFF, 1: #60A5FA, 2: #2563EB
        const wantBold = (bucket & 1) === 1;

        if (colorSlot === 2) {
          ctx.strokeStyle = '#2563eb';
          ctx.globalAlpha = clamp(royalBlueBase * (wantBold ? 1.12 : 0.76), 0, 0.56);
        } else if (colorSlot === 1) {
          ctx.strokeStyle = '#60a5fa';
          ctx.globalAlpha = clamp(lightBlueBase * (wantBold ? 1.10 : 0.72), 0, 0.52);
        } else {
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = clamp(whiteBase * (wantBold ? 1.12 : 0.70), 0, 0.48);
        }
        ctx.lineWidth = (wantBold ? 2.0 + streakLvl * 0.50 : 1.1 + streakLvl * 0.22) * (this._isFirstPerson ? 1.12 : 1.0);

        ctx.beginPath();
        let hasSeg = false;
        for (let i = 0; i < this._speedStreaks.length; i++) {
          const s = this._speedStreaks[i];
          if (s.colorSlot !== colorSlot || s.isBold !== wantBold) continue;
          if (activation < s.minAct) continue;

          const env = Math.sin(s.phase * Math.PI);
          if (env < 0.12) continue;

          const u0 = innerEllip + s.phase * spanRange;
          const segU = s.len * (0.42 + intensity * 0.78 + streakLvl * 0.28) * env;
          const u1 = u0 + segU;

          ctx.moveTo(cx + s.cos * halfW * u0, cy + s.sin * halfH * u0);
          ctx.lineTo(cx + s.cos * halfW * u1, cy + s.sin * halfH * u1);
          hasSeg = true;
        }
        if (hasSeg) ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawProximityShimmer(ctx, w, h) {
    const cache = this._ensureGradients(ctx);
    const adren = this._adrenaline;
    const streakLvl = this._streakLevel;
    const pop = this._streakPopPulse;
    const pulse = 0.84 + 0.16 * Math.sin(this.time * (14.0 + streakLvl * 6.0));
    const strength = clamp(adren * pulse + pop * 0.35, 0, 1);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Subtle luminous IMPOSSIBLE® Royal Blue (#2563EB) / Light Blue (#60A5FA) / Navy (#0D2856) peripheral edge glow
    // Strictly confined to outer 4.5%..8.5% screen bezel so center viewport stays 100% razor-sharp!
    const minDim = Math.min(w, h);
    const edgeDepth = minDim * (0.046 + adren * 0.038 + pop * 0.012);
    const edgeAlpha = clamp(strength * (0.58 + streakLvl * 0.38), 0, 0.92);

    // Left edge shimmer (unit gradient scaled -> ZERO per-frame allocations)
    ctx.save();
    ctx.scale(edgeDepth, h);
    ctx.globalAlpha = edgeAlpha;
    ctx.fillStyle = cache.edgeL;
    ctx.fillRect(0, 0, 1, 1);
    ctx.restore();

    // Right edge shimmer
    ctx.save();
    ctx.translate(w - edgeDepth, 0);
    ctx.scale(edgeDepth, h);
    ctx.globalAlpha = edgeAlpha;
    ctx.fillStyle = cache.edgeR;
    ctx.fillRect(0, 0, 1, 1);
    ctx.restore();

    // Subtle top/bottom bezel adrenaline sheen during high-speed tuck or escalating streak tiers
    const tbBoost = clamp(streakLvl * 0.85 + this._tuck * 0.55 + pop * 0.5, 0, 1);
    if (tbBoost > 0.12) {
      const tbDepth = minDim * (0.034 + tbBoost * 0.026);
      const tbAlpha = clamp(edgeAlpha * tbBoost * 0.72, 0, 0.65);

      ctx.save();
      ctx.scale(w, tbDepth);
      ctx.globalAlpha = tbAlpha;
      ctx.fillStyle = cache.edgeT;
      ctx.fillRect(0, 0, 1, 1);
      ctx.restore();

      ctx.save();
      ctx.translate(0, h - tbDepth);
      ctx.scale(w, tbDepth);
      ctx.globalAlpha = tbAlpha;
      ctx.fillStyle = cache.edgeB;
      ctx.fillRect(0, 0, 1, 1);
      ctx.restore();
    }

    // 2. Crisp aerodynamic bezel shimmer filaments in IMPOSSIBLE® #2563EB, #60A5FA & #FFFFFF
    ctx.lineCap = 'round';
    const filGate = clamp(streakLvl + this._tuck * 0.35 + this._proxHeat * 0.45, 0, 1);
    for (let slot = 0; slot < 3; slot++) {
      ctx.strokeStyle = slot === 0 ? '#2563eb' : slot === 1 ? '#60a5fa' : '#ffffff';
      ctx.globalAlpha = clamp((slot === 0 ? 0.44 : slot === 1 ? 0.36 : 0.34) * strength, 0, 0.72);
      ctx.lineWidth = slot === 0 ? 2.2 : slot === 1 ? 1.65 : 1.2;
      ctx.beginPath();
      let hasSeg = false;

      for (let i = 0; i < this._proxFilaments.length; i++) {
        const f = this._proxFilaments[i];
        if (f.colorSlot !== slot) continue;
        if (filGate < f.minStreak) continue;

        const inset = 5 + (i % 3) * 4.5 + Math.sin(this.time * 12 + f.phase) * 2.2;
        if (f.edge === 0 || f.edge === 1) {
          const x = f.edge === 0 ? inset : w - inset;
          const y0 = f.t * h;
          const y1 = y0 + f.span * h * (0.62 + adren * 0.48);
          ctx.moveTo(x, y0);
          ctx.lineTo(x, Math.min(h - 4, y1));
          hasSeg = true;
        } else {
          const y = f.edge === 2 ? inset : h - inset;
          const x0 = f.t * w;
          const x1 = x0 + f.span * w * (0.52 + adren * 0.42);
          ctx.moveTo(x0, y);
          ctx.lineTo(Math.min(w - 4, x1), y);
          hasSeg = true;
        }
      }
      if (hasSeg) ctx.stroke();
    }

    ctx.restore();
  }

  _drawFinishHalo(ctx, w, h) {
    const cache = this._ensureGradients(ctx);
    const t = this._finishBurstT;
    // Fast crisp onset, smooth heroic fade-out well before modal lingers
    const fade = smoothstep(0.0, 0.14, t) * (1.0 - smoothstep(0.36, 1.0, t));
    if (fade <= 0.008) return;

    const easeOut = 1.0 - (1.0 - t) * (1.0 - t) * (1.0 - t);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const minDim = Math.min(w, h);
    const maxR = Math.hypot(cx, cy);
    const ringR = minDim * 0.18 + easeOut * (maxR * 0.58);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Soft expanding Royal Blue / White ring aura (cached unit radial gradient -> ZERO allocations)
    const auraR = ringR * 1.18;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(auraR, auraR);
    ctx.globalAlpha = clamp(fade * 0.58, 0, 0.72);
    ctx.fillStyle = cache.finishHalo;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Primary crisp IMPOSSIBLE® Royal Blue (#2563EB) halo ring
    ctx.strokeStyle = '#2563eb';
    ctx.globalAlpha = clamp(fade * 0.82, 0, 0.85);
    ctx.lineWidth = Math.max(1.4, (3.6 - t * 1.8) * (minDim / 720));
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Secondary Light Royal Blue (#60A5FA) inner echo ring
    ctx.strokeStyle = '#60a5fa';
    ctx.globalAlpha = clamp(fade * 0.58, 0, 0.65);
    ctx.lineWidth = Math.max(1.0, (2.0 - t * 0.9) * (minDim / 720));
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 0.86, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Razor-crisp White (#FFFFFF) crest ring
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = clamp(fade * 0.78, 0, 0.82);
    ctx.lineWidth = Math.max(1.0, (1.7 - t * 0.7) * (minDim / 720));
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 0.97, 0, Math.PI * 2);
    ctx.stroke();

    // 5. 24 crisp radial starburst light ticks along the expanding halo perimeter (#FFFFFF & #60A5FA)
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      const wantLightBlue = pass === 1;
      ctx.strokeStyle = wantLightBlue ? '#60a5fa' : '#ffffff';
      ctx.globalAlpha = clamp(fade * (wantLightBlue ? 0.52 : 0.68), 0, 0.72);
      ctx.lineWidth = wantLightBlue ? 1.5 : 1.25;
      ctx.beginPath();
      for (let i = 0; i < this._haloRays.length; i++) {
        const ray = this._haloRays[i];
        if (ray.isLightBlue !== wantLightBlue) continue;
        const r0 = ringR * ray.innerMul;
        const r1 = ringR * (ray.outerMul + easeOut * 0.04);
        ctx.moveTo(cx + ray.cos * r0, cy + ray.sin * r0);
        ctx.lineTo(cx + ray.cos * r1, cy + ray.sin * r1);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Read-only telemetry snapshot for profiling & Playwright verification.
   */
  getDebugInfo() {
    return {
      biome: this.biomeId,
      goldenHour: Boolean(this.preset && this.preset.goldenHour),
      particleCount: this.particleCount,
      drawCalls: 1,
      sunVisible: this._sunScreen.visible,
      sunDot: Number(this._sunScreen.dotSun.toFixed(3)),
      sunIntensity: Number(this._sunScreen.intensity.toFixed(3)),
      sunVeil: Number(this._sunScreen.veilIntensity.toFixed(3)),
      sunGraze: Number(this._sunScreen.grazeIntensity.toFixed(3)),
      vignetteAlpha: Number(this._vignetteAlpha.toFixed(3)),
      waterfallMist: Number(this._waterfallMist.toFixed(3)),
      activeDroplets: this._activeDroplets,
      streakIntensity: Number(this._streakIntensity.toFixed(3)),
      highSpeedShear: Number(this._highSpeedShear.toFixed(3)),
      streakCount: this._streakCount,
      adrenaline: Number(this._adrenaline.toFixed(3)),
      canopyBlend: Number(this._canopyBlend.toFixed(3)),
      finishBurstActive: this._finishBurstT > 0 && this._finishBurstT < 1,
      proxHeat: Number(this._proxHeat.toFixed(3)),
    };
  }

  dispose() {
    if (this.scene && this.points) {
      this.scene.remove(this.points);
    }
    if (this.geometry) this.geometry.dispose();
    if (this.material) this.material.dispose();
  }
}
