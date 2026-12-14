import * as THREE from 'three';
import { HumanAthlete } from './humanAthlete.js';

/**
 * Photorealistic Red-Bull-Grade Hero IMPOSSIBLE® Wingsuit Flyer, 9-Cell Ram-Air Parachute & Dual-POV FX:
 * - Procedural tangent-space Normal + Roughness maps (ripstop nylon weave, quilted airfoil cell seams,
 *   2x2 woven carbon-fiber helmet twill, pebbled stitched neoprene/leather gloves & BASE boots)
 * - MeshPhysicalMaterial with fabric sheen, helmet clearcoat, and iridium-tinted reflective visor
 *   catching live PMREM skybox reflections + top-mounted GoPro action cam
 * - Sculpted harness webbing + machined brushed-aluminum quick-release buckles & 3-ring risers
 * - Official IMPOSSIBLE® white horizontal split logo (ONLY official split asset, zero plain text!) on:
 *     1. BACK (dorsal BASE container plate — tilted & oversized for razor-crisp 3P chase drone readability)
 *     2. CHEST (front sternum harness panel — crisp & readable in rolls, orbits & under canopy)
 *     3. DEPLOYED PARACHUTE CANOPY (huge, unmistakable right-side-up official white split logo
 *        on BOTH upper & lower skins of the 9-cell Navy #0D2856 & Royal Blue #2563EB ram-air chute!)
 * - Dual-core volumetric swirling vortex wingtip contrails (1 draw call per wingtip)
 * - Photoreal 1st-Person GoPro peripheral stitched gloves + carbon knuckles + zippered ripstop sleeves
 * - Fresnel holographic IMPOSSIBLE® Royal-Blue Ghost Flyer
 */

// ---------------------------------------------------------------------------
// Procedural Normal, Roughness, Carbon-Fiber, Leather, Boot Sole & Brand Texture Generators
// ---------------------------------------------------------------------------

/**
 * Fast deterministic 2D smooth value noise & fBm for organic aerodynamic fabric tension creases.
 */
function fabricHash(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function fabricNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);
  const a = fabricHash(ix, iy);
  const b = fabricHash(ix + 1, iy);
  const c = fabricHash(ix, iy + 1);
  const d = fabricHash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fabricFbm(x, y) {
  return (
    fabricNoise(x, y) * 0.55 +
    fabricNoise(x * 2.03 + 17.1, y * 2.01 + 31.7) * 0.30 +
    fabricNoise(x * 4.07 + 9.4, y * 4.03 + 13.2) * 0.15
  );
}

/**
 * Converts a scalar height buffer (w x h, Float32Array in 0..1) into a crisp
 * tangent-space RGB Normal Map CanvasTexture.
 */
function heightFieldToNormalTexture(heights, w, h, strength = 2.4, repeat = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  const sample = (x, y) => {
    const cx = repeat ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x));
    const cy = repeat ? ((y % h) + h) % h : Math.max(0, Math.min(h - 1, y));
    return heights[cy * w + cx];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const idx = (y * w + x) * 4;
      d[idx + 0] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates high-resolution (512x512) paired quilted ram-air ripstop Normal Map, Roughness Map,
 * plus exact pixel-locked height/crease/seam buffers so albedo shading aligns 1:1 with the
 * pressurized cell pillows, diagonal aerodynamic tension wrinkles, and stitched baffle seam troughs.
 */
function createRipstopNormalAndRoughnessMaps(cells = 7, style = 'arm') {
  const w = 512;
  const h = 512;
  const heights = new Float32Array(w * h);
  const creases = new Float32Array(w * h);
  const seams = new Float32Array(w * h);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');
  const rimg = rctx.createImageData(w, h);
  const rd = rimg.data;

  for (let y = 0; y < h; y++) {
    const v = y / h; // 0 = leading edge, 1 = trailing edge
    const chordEnv = Math.sin(Math.pow(Math.max(0.002, v), 0.62) * Math.PI);

    for (let x = 0; x < w; x++) {
      const u = x / w;

      // 1. Inflated ram-air cell pillow profile
      const cellPhase = (u * cells) % 1.0;
      const pillow = Math.pow(Math.sin(cellPhase * Math.PI), 0.56);
      const cellHeight = pillow * (0.36 + 0.64 * chordEnv);

      // 2. Sharp recessed double-stitched baffle seam trough + raised twin-needle seam tape beads
      const seamDist = Math.min(cellPhase, 1.0 - cellPhase);
      const seamCut = seamDist < 0.056 ? Math.pow(1.0 - seamDist / 0.056, 1.65) * 0.50 : 0.0;
      const stitchWave = 0.68 + 0.32 * Math.sin(v * 290.0);
      const stitchBead =
        seamDist >= 0.054 && seamDist < 0.092
          ? Math.sin(((seamDist - 0.054) / 0.038) * Math.PI) * 0.055 * stitchWave
          : 0.0;

      // 3. Pronounced diagonal aerodynamic fabric tension creases & baffle-edge gather puckers
      let creaseVal = 0.0;
      if (style === 'arm') {
        const warp1 = (fabricFbm(u * 3.8 + 1.1, v * 3.4 + 2.3) - 0.5) * 1.45;
        const warp2 = (fabricFbm(u * 7.6 + 4.9, v * 6.8 + 0.7) - 0.5) * 0.85;
        // Primary long diagonal wind-tension folds sweeping from shoulder/leading-edge toward trailing-edge/wrist
        const p1 = Math.sin((u * 9.5 - v * 7.2 + warp1) * Math.PI);
        const ridge1 = Math.sign(p1) * Math.pow(Math.abs(p1), 0.72);
        // Secondary cross-fan tension ripples radiating across pressurized cells
        const p2 = Math.sin((u * 15.5 + v * 11.8 + warp2) * Math.PI);
        const ridge2 = Math.sign(p2) * Math.pow(Math.abs(p2), 0.80);
        // High-frequency seam-gather pucker folds where taut nylon pulls into stitched baffles
        const sideSign = cellPhase < 0.5 ? 1.0 : -1.0;
        const puckerEnv = seamDist < 0.24 ? Math.pow(1.0 - seamDist / 0.24, 1.35) : 0.0;
        const pucker = Math.sin(v * 64.0 + sideSign * u * 32.0 + warp1 * 2.8) * puckerEnv;
        // Local organic fold intensity variation so folds cluster realistically rather than looking uniform
        const cluster = 0.58 + 0.42 * fabricNoise(u * 3.2 + 7.4, v * 2.8 + 1.9);
        const edgeFade = Math.min(1.0, v * 5.2) * Math.min(1.0, (1.0 - v) * 8.0 + 0.25);
        creaseVal = (ridge1 * 0.145 + ridge2 * 0.068 + pucker * 0.075) * cluster * (0.42 + 0.58 * pillow) * edgeFade;
      } else if (style === 'tail') {
        // Symmetric V-chevron aerodynamic tension folds + crisp transverse pressurized pleats between legs
        const su = Math.abs(u - 0.5) * 2.0;
        const warp1 = (fabricFbm(su * 4.2 + 2.1, v * 4.6 + 1.4) - 0.5) * 1.25;
        const p1 = Math.sin((su * 9.2 - v * 10.5 + warp1) * Math.PI);
        const ridge1 = Math.sign(p1) * Math.pow(Math.abs(p1), 0.72);
        const pleat = Math.sin((v * 18.0 + warp1 * 1.15) * Math.PI) * 0.085;
        const puckerEnv = seamDist < 0.22 ? Math.pow(1.0 - seamDist / 0.22, 1.35) : 0.0;
        const pucker = Math.sin(v * 58.0 + su * 24.0 + warp1 * 2.2) * puckerEnv * 0.065;
        const edgeFade = Math.min(1.0, v * 5.0) * Math.min(1.0, (1.0 - v) * 7.5 + 0.25);
        creaseVal = (ridge1 * 0.135 + pleat + pucker) * (0.45 + 0.55 * pillow) * edgeFade;
      } else {
        // 9-cell ram-air parachute canopy: taut bias-tension billows + chordwise load-tape gathers
        const warp = (fabricFbm(u * 5.0 + 0.8, v * 4.0 + 3.1) - 0.5) * 0.95;
        const bias = Math.sin((u * 14.0 + v * 9.5 + warp) * Math.PI) * 0.062;
        const tapeDist = Math.abs(((v * 6.0) % 1.0) - 0.5);
        const tapeRidge = tapeDist > 0.46 ? (tapeDist - 0.46) * 1.4 : 0.0;
        creaseVal = (bias + tapeRidge) * (0.5 + 0.5 * pillow);
      }

      // 4. Crisp micro ripstop nylon cross-hatch grid (reinforced threads every 8px)
      const ripX = x % 8 === 0 ? 0.032 : 0.0;
      const ripY = y % 8 === 0 ? 0.032 : 0.0;

      const hVal = Math.max(
        0.0,
        Math.min(1.0, 0.28 + cellHeight * 0.56 - seamCut + stitchBead + creaseVal + ripX + ripY)
      );
      const idxPix = y * w + x;
      heights[idxPix] = hVal;
      creases[idxPix] = creaseVal;
      seams[idxPix] = seamCut;

      // Calibrated roughnessMap designed for material.roughness = 0.50:
      // Taut sunlit cell crowns & tension ridge crests -> ~0.58 (effective ~0.29 satin specular pop!)
      // Mid-slope nylon -> ~0.78 (effective ~0.39)
      // Recessed crease valleys & stitched baffle seam troughs -> 0.96..1.00 (effective ~0.48..0.50 matte recess)
      const rough = Math.max(
        0.54,
        Math.min(1.0, 0.86 - cellHeight * 0.26 - creaseVal * 0.65 + seamCut * 0.52 - (ripX + ripY) * 0.45)
      );
      const rv = Math.round(rough * 255);
      const idx = idxPix * 4;
      rd[idx + 0] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }
  rctx.putImageData(rimg, 0, 0);

  const normalStrength = style === 'chute' ? 3.6 : 4.6;
  const normalMap = heightFieldToNormalTexture(heights, w, h, normalStrength, false);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = 4;

  return { normalMap, roughnessMap, heights, creases, seams, width: w, height: h };
}

/**
 * Generates authentic 256x256 2x2 diagonal twill Carbon-Fiber albedo + normal maps
 * in pure matte/satin graphite-black tones (#000000 - #999999) for the aero helmet shell,
 * top-mounted GoPro housing, and tactical glove knuckle armor.
 */
function createCarbonFiberTextures() {
  const s = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = s;
  colorCanvas.height = s;
  const ctx = colorCanvas.getContext('2d');
  const img = ctx.createImageData(s, s);
  const d = img.data;
  const heights = new Float32Array(s * s);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      // Crisp 2x2 diagonal carbon-fiber twill weave (4px tow width)
      const tx = Math.floor(x / 4);
      const ty = Math.floor(y / 4);
      const diag = (tx + ty) % 4;
      const isWarp = diag < 2;
      const localU = (x % 4) / 4;
      const localV = (y % 4) / 4;
      const towCrown = isWarp
        ? Math.sin(((localU + (tx % 2)) * 0.5) * Math.PI)
        : Math.sin(((localV + (ty % 2)) * 0.5) * Math.PI);
      const fiberStrands = isWarp
        ? 0.92 + 0.08 * Math.sin(y * 3.14159)
        : 0.92 + 0.08 * Math.sin(x * 3.14159);

      const base = (isWarp ? 24 + towCrown * 34 : 11 + towCrown * 20) * fiberStrands;
      const g = Math.round(Math.max(6, Math.min(82, base)));
      const idx = (y * s + x) * 4;
      d[idx + 0] = g;
      d[idx + 1] = g;
      d[idx + 2] = Math.min(92, g + 3); // Clean neutral charcoal-graphite carbon tone
      d[idx + 3] = 255;

      heights[y * s + x] = isWarp ? 0.62 + towCrown * 0.34 : 0.22 + towCrown * 0.24;
    }
  }
  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.anisotropy = 4;

  const normalMap = heightFieldToNormalTexture(heights, s, s, 2.2, true);
  normalMap.repeat.set(5, 5);

  return { map, normalMap };
}

/**
 * Generates pebbled stitched neoprene / leather normal map for tactical gloves & BASE boot uppers.
 */
function createLeatherNormalTexture() {
  const s = 128;
  const heights = new Float32Array(s * s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      // Deterministic pebbled micro-grain
      const n1 = Math.sin(x * 1.37 + y * 0.71) * Math.cos(x * 0.63 - y * 1.49);
      const n2 = Math.sin(x * 2.91 - y * 2.13) * 0.5;
      // Subtle stitched seam line every 32px
      const seam = y % 32 === 0 && (x % 8) < 5 ? -0.35 : 0.0;
      heights[y * s + x] = 0.5 + (n1 * 0.24 + n2 * 0.14) + seam;
    }
  }
  const normalMap = heightFieldToNormalTexture(heights, s, s, 2.3, true);
  normalMap.repeat.set(3, 3);
  return normalMap;
}

/**
 * Generates high-contrast lugged Vibram-style BASE approach boot outsole albedo + normal maps
 * (strictly #000000 charcoal rubber & #999999 grey midfoot shank plate — clearly visible in 3P chase!).
 */
function createBootSoleTextures() {
  const w = 256;
  const h = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const heights = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const du = Math.abs(u - 0.5) * 2.0;

      // Perimeter grip lugs + angled chevron forefoot cleats + recessed midfoot arch shank
      const inArch = v > 0.34 && v < 0.54 && du < 0.62;
      const chevronPhase = ((v * 11.0 + du * 1.8) % 1.0 + 1.0) % 1.0;
      const ribGap = Math.abs(u - 0.5) < 0.045 || (du > 0.42 && du < 0.49);
      const isLug = !inArch && !ribGap && chevronPhase > 0.24 && chevronPhase < 0.82;
      const isRimLug = du > 0.72 && ((v * 14.0) % 1.0) > 0.28;

      const raised = isLug || isRimLug ? 1.0 : 0.0;
      const microGrip = (fabricNoise(x * 0.45, y * 0.45) - 0.5) * 0.12;
      const hVal = Math.max(0.0, Math.min(1.0, (inArch ? 0.15 : 0.26) + raised * 0.64 + microGrip));
      heights[y * w + x] = hVal;

      // Charcoal rubber lugs vs deep recessed treads & subtle #999999 arch badge bar
      const archBadge = inArch && v > 0.40 && v < 0.48 && du < 0.34;
      const shade = archBadge ? 128 : raised ? 46 : 22;
      const grain = Math.round(microGrip * 36);
      const c = Math.max(12, Math.min(165, shade + grain));
      const idx = (y * w + x) * 4;
      d[idx + 0] = c;
      d[idx + 1] = c;
      d[idx + 2] = Math.min(172, c + 2);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const normalMap = heightFieldToNormalTexture(heights, w, h, 4.2, false);
  return { map, normalMap };
}

/**
 * Generates pressurized wrinkled IMPOSSIBLE® Navy (#0D2856) wingsuit torso/leg/sleeve ripstop
 * fabric textures (512x512 albedo + normal + roughness) with realistic diagonal & circumferential
 * compression folds matching real wingsuit footage.
 */
function createSuitFabricTextures(withSleeveStripe = false) {
  const w = 512;
  const h = 512;
  const heights = new Float32Array(w * h);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');
  const rimg = rctx.createImageData(w, h);
  const rd = rimg.data;

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;

      // Multi-scale diagonal & circumferential aerodynamic compression creases
      const warp1 = (fabricFbm(u * 4.5 + 3.1, v * 5.2 + 1.7) - 0.5) * 1.4;
      const warp2 = (fabricFbm(u * 9.0 + 0.9, v * 9.5 + 6.3) - 0.5) * 0.7;

      const f1 = Math.sin((v * 14.0 + u * 5.5 + warp1) * Math.PI);
      const fold1 = Math.sign(f1) * Math.pow(Math.abs(f1), 0.74);
      const f2 = Math.sin((v * 24.0 - u * 8.0 + warp2) * Math.PI);
      const fold2 = Math.sign(f2) * Math.pow(Math.abs(f2), 0.82);

      // Tailored vertical panel seams with subtle seam trough & stitching
      const seamDist = Math.min(Math.abs(u - 0.25), Math.abs(u - 0.75));
      const seamCut = seamDist < 0.014 ? (1.0 - seamDist / 0.014) * 0.36 : 0.0;
      const rip = (x % 8 === 0 ? 0.03 : 0.0) + (y % 8 === 0 ? 0.03 : 0.0);

      const crease = fold1 * 0.165 + fold2 * 0.075;
      const hVal = Math.max(0.0, Math.min(1.0, 0.52 + crease - seamCut + rip));
      heights[y * w + x] = hVal;

      // Base IMPOSSIBLE® Navy (#0D2856) with optional crisp white/royal-blue sleeve racing seam
      let r = 13;
      let g = 40;
      let b = 86;
      if (withSleeveStripe) {
        const stripeDist = Math.abs(u - 0.5);
        if (stripeDist < 0.055) {
          r = 255; g = 255; b = 255;
        } else if (stripeDist < 0.088) {
          r = 37; g = 99; b = 235;
        } else {
          // Deep athletic charcoal-navy leading-edge ballistic nylon
          r = 11; g = 31; b = 68;
        }
      }

      // Pixel-locked crease shading (dark AO in fold valleys, crisp highlight lift on taut ridges)
      const lightMod = 1.0 + crease * 1.45 - seamCut * 0.75 + rip * 1.4;
      const idx = (y * w + x) * 4;
      d[idx + 0] = Math.max(0, Math.min(255, Math.round(r * lightMod + Math.max(0, crease) * 28)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(g * lightMod + Math.max(0, crease) * 34)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(b * lightMod + Math.max(0, crease) * 42)));
      d[idx + 3] = 255;

      // Calibrated roughnessMap for material.roughness = 0.50
      const rough = Math.max(0.56, Math.min(1.0, 0.80 - crease * 0.95 + seamCut * 0.45));
      const rv = Math.round(rough * 255);
      rd[idx + 0] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  rctx.putImageData(rimg, 0, 0);

  // Subtle twin-needle seam stitching lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([5, 5]);
  for (const sx of [125, 131, 381, 387]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, h);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const normalMap = heightFieldToNormalTexture(heights, w, h, 3.8, true);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;

  return { map, normalMap, roughnessMap };
}

/**
 * Generates high-contrast white/navy IMPOSSIBLE® wingsuit arm-wing & tail-wing albedo textures
 * pixel-locked to the pressurized ripstop fabric height/crease/seam buffers so diagonal tension
 * folds, stitched baffle troughs, and inflated cell crowns pop realistically in directional sunlight!
 */
function createRibbedWingTexture(includeLeadingTrim = true, cells = 7, fabricMaps = null) {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (includeLeadingTrim) {
    // ARM-WING LIVERY (matching real white/navy wingsuit silhouette in official IMPOSSIBLE® palette!):
    // Crisp pressurized WHITE (#FFFFFF) main inflated cells framed by IMPOSSIBLE® Navy (#0D2856)
    // leading-edge cuff, swept wingtip cuff, trailing binding & Royal Blue (#2563EB) racing accents!
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    // Leading-edge IMPOSSIBLE® Navy (#0D2856) reinforcement cuff (v=0 -> top of canvas)
    ctx.fillStyle = '#0d2856';
    ctx.fillRect(0, 0, w, 52);

    // Swept outer wrist/wingtip Navy (#0D2856) aero panel
    ctx.beginPath();
    ctx.moveTo(458, 52);
    ctx.lineTo(w, 52);
    ctx.lineTo(w, h);
    ctx.lineTo(418, h);
    ctx.closePath();
    ctx.fill();

    // Inner torso root Navy gusset blend
    ctx.beginPath();
    ctx.moveTo(0, 52);
    ctx.lineTo(40, 52);
    ctx.lineTo(22, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Crisp IMPOSSIBLE® Royal Blue (#2563EB) aerodynamic leading stripe & wingtip slash
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 52, w, 16);
    ctx.beginPath();
    ctx.moveTo(444, 68);
    ctx.lineTo(460, 68);
    ctx.lineTo(422, h - 22);
    ctx.lineTo(406, h - 22);
    ctx.closePath();
    ctx.fill();

    // Trailing-edge IMPOSSIBLE® Navy + Royal Blue binding strip
    ctx.fillStyle = '#0d2856';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, h - 28, w, 6);
  } else {
    // TAIL-WING LIVERY (matching real navy/white geometric chevron leg-wing in official IMPOSSIBLE® palette!):
    ctx.fillStyle = '#0d2856';
    ctx.fillRect(0, 0, w, h);

    // Bold crisp WHITE (#FFFFFF) symmetric side geometric wedges & upper hip chevron
    ctx.fillStyle = '#ffffff';
    // Left white flank wedge
    ctx.beginPath();
    ctx.moveTo(0, 48);
    ctx.lineTo(138, 170);
    ctx.lineTo(116, h - 26);
    ctx.lineTo(0, h - 26);
    ctx.closePath();
    ctx.fill();
    // Right white flank wedge
    ctx.beginPath();
    ctx.moveTo(w, 48);
    ctx.lineTo(w - 138, 170);
    ctx.lineTo(w - 116, h - 26);
    ctx.lineTo(w, h - 26);
    ctx.closePath();
    ctx.fill();
    // Upper crisp white aerodynamic V-chevron
    ctx.beginPath();
    ctx.moveTo(86, 0);
    ctx.lineTo(256, 118);
    ctx.lineTo(426, 0);
    ctx.lineTo(368, 0);
    ctx.lineTo(256, 78);
    ctx.lineTo(144, 0);
    ctx.closePath();
    ctx.fill();

    // Crisp IMPOSSIBLE® Royal Blue (#2563EB) geometric trim bordering the white panels
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(140, 170);
    ctx.lineTo(118, h - 24);
    ctx.moveTo(w - 140, 170);
    ctx.lineTo(w - 118, h - 24);
    ctx.stroke();

    // Trailing-edge crisp Royal Blue + White binding strip
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, h - 20, w, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, h - 8, w, 8);
  }

  // Pixel-locked fabric tension-crease AO, baffle seam troughs & sunlit crown relief!
  if (fabricMaps && fabricMaps.heights && fabricMaps.creases && fabricMaps.seams) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const heights = fabricMaps.heights;
    const creases = fabricMaps.creases;
    const seams = fabricMaps.seams;

    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      const r0 = d[idx + 0];
      const g0 = d[idx + 1];
      const b0 = d[idx + 2];

      const hVal = heights[i];
      const cr = creases[i];
      const sm = seams[i];
      const isLight = (r0 + g0 + b0) > 420;

      // Pressurized cell pillow + tension ridge vs valley AO shading (cool #0D2856 navy shadow tint!)
      const valleyShadow = Math.max(0.0, -cr) * (isLight ? 1.85 : 1.35);
      const ridgeLift = Math.max(0.0, cr) * (isLight ? 0.35 : 1.15);
      const pillowShade = (hVal - 0.58) * (isLight ? 0.24 : 0.42);
      const seamAO = sm * (isLight ? 0.72 : 0.92);

      // Blend cool IMPOSSIBLE® Navy shadow (#0D2856) into recessed creases & baffle troughs
      const shadowMix = Math.max(0.0, Math.min(0.68, valleyShadow + seamAO + Math.max(0.0, -pillowShade)));
      let r = r0 * (1.0 - shadowMix) + 13 * shadowMix;
      let g = g0 * (1.0 - shadowMix) + 40 * shadowMix;
      let b = b0 * (1.0 - shadowMix) + 86 * shadowMix;

      // Crisp sunlit highlight lift on inflated cell crowns & tension ridges
      const lift = Math.max(0.0, ridgeLift + Math.max(0.0, pillowShade));
      r = r + (255 - r) * Math.min(0.32, lift);
      g = g + (255 - g) * Math.min(0.32, lift);
      b = b + (255 - b) * Math.min(0.32, lift);

      d[idx + 0] = Math.max(0, Math.min(255, Math.round(r)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
    }
    ctx.putImageData(img, 0, 0);
  }

  // Crisp double-stitched baffle seam lines flanking each cell rib
  const cw = w / cells;
  for (let i = 0; i < cells; i++) {
    const x = i * cw;
    ctx.strokeStyle = includeLeadingTrim ? 'rgba(13, 40, 86, 0.36)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x + 3.0, 0);
    ctx.lineTo(x + 3.0, h);
    ctx.moveTo(x + cw - 3.0, 0);
    ctx.lineTo(x + cw - 3.0, h);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Subtle chordwise trailing-edge aerodynamic shadow
  const chordGrad = ctx.createLinearGradient(0, 0, 0, h);
  chordGrad.addColorStop(0.0, 'rgba(255,255,255,0.06)');
  chordGrad.addColorStop(0.78, 'rgba(13,40,86,0.04)');
  chordGrad.addColorStop(1.0, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = chordGrad;
  ctx.fillRect(0, 0, w, h);

  // Fine ripstop nylon micro cross-grid (matching 8px thread spacing in normalMap)
  ctx.strokeStyle = includeLeadingTrim ? 'rgba(13, 40, 86, 0.055)' : 'rgba(255, 255, 255, 0.055)';
  ctx.lineWidth = 1;
  for (let p = 0; p < w; p += 8) {
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(w, p);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

function createGoProSleeveTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Deep IMPOSSIBLE® Navy (#0D2856) ballistic ripstop nylon base
  const baseGrad = ctx.createLinearGradient(0, 0, 512, 0);
  baseGrad.addColorStop(0.0, '#071734');
  baseGrad.addColorStop(0.3, '#0d2856');
  baseGrad.addColorStop(0.55, '#123674');
  baseGrad.addColorStop(0.8, '#0c244f');
  baseGrad.addColorStop(1.0, '#06142d');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Pronounced organic diagonal wind-pressurized fabric folds (highlight crest + dark AO valley pairs!)
  for (let i = 0; i < 12; i++) {
    const y0 = 18 + i * 42 + Math.sin(i * 2.3) * 12;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.lineWidth = 11 + (i % 3) * 4;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(160, y0 + 24, 340, y0 - 20, 512, y0 + 14);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = 5 + (i % 2) * 3;
    ctx.beginPath();
    ctx.moveTo(0, y0 - 7);
    ctx.bezierCurveTo(160, y0 + 17, 340, y0 - 27, 512, y0 + 7);
    ctx.stroke();
  }

  // Fine ripstop nylon micro-grid weave
  ctx.strokeStyle = 'rgba(255,255,255,0.052)';
  ctx.lineWidth = 1;
  for (let p = 0; p < 512; p += 8) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  // Subtle double-needle stitch lines along forearm panels
  ctx.strokeStyle = 'rgba(255,255,255,0.26)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([6, 5]);
  for (const sx of [130, 382]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 512);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates high-contrast official IMPOSSIBLE® white horizontal split logo badge
 * plus a matching logo-only emissive map so the white split logo stays razor-crisp
 * in every sun angle without turning muddy in shadow.
 */
function createBrandBadgeTextures(logoImg, w = 1024, h = 440, padX = 44) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const emitCanvas = document.createElement('canvas');
  emitCanvas.width = w;
  emitCanvas.height = h;
  const ectx = emitCanvas.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // Deep IMPOSSIBLE® Navy ballistic Cordura nylon base
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0.0, '#102f66');
  bgGrad.addColorStop(0.5, '#0d2856');
  bgGrad.addColorStop(1.0, '#07193a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Ballistic nylon cross-weave grain
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Clean IMPOSSIBLE® Royal Blue top & bottom racing stripes + crisp white hairline + stitched border
  const barH = Math.round(h * 0.088);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, w, barH);
  ctx.fillRect(0, h - barH, w, barH);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, barH, w, 5);
  ctx.fillRect(0, h - barH - 5, w, 5);

  // Dark recessed Cordura brand panel behind logo for maximum crisp contrast
  ctx.fillStyle = 'rgba(2, 9, 24, 0.48)';
  ctx.fillRect(padX * 0.4, barH + 14, w - padX * 0.8, h - (barH + 14) * 2);

  // Subtle stitched perimeter around the brand panel
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(padX * 0.4 + 6, barH + 20, w - padX * 0.8 - 12, h - (barH + 20) * 2);
  ctx.setLineDash([]);

  // Official IMPOSSIBLE® white horizontal split logo centered & maximized (NEVER plain text!)
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    const availW = w - padX * 2;
    const availH = h - (barH + 26) * 2;
    const aspect = logoImg.naturalWidth / logoImg.naturalHeight;
    let drawW = availW;
    let drawH = drawW / aspect;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * aspect;
    }
    const dx = (w - drawW) * 0.5;
    const dy = (h - drawH) * 0.5;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
    ctx.drawImage(logoImg, dx, dy, drawW, drawH);
    ctx.restore();

    // Emissive map keeps the official white split logo razor-bright in all sun angles
    ectx.fillStyle = '#12347a';
    ectx.fillRect(0, 0, w, barH);
    ectx.fillRect(0, h - barH, w, barH);
    ectx.drawImage(logoImg, dx, dy, drawW, drawH);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emitCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;

  return { map, emissiveMap };
}

/**
 * Generates huge 2048x768 9-cell IMPOSSIBLE® Ram-Air Parachute Canopy texture.
 * Center 5 cells: rich IMPOSSIBLE® Navy (#0D2856) with MASSIVE official white horizontal split logo!
 * Outer 2 cells per side: vibrant IMPOSSIBLE® Royal Blue (#2563EB) separated by crisp White (#FFFFFF) stripes!
 * Supports flipV=true so the underside skin ALSO reads 100% right-side-up from below/behind!
 */
function createChuteCanopyTextures(logoImg, flipV = false) {
  const w = 1024;
  const h = 384;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const emitCanvas = document.createElement('canvas');
  emitCanvas.width = w;
  emitCanvas.height = h;
  const ectx = emitCanvas.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  const cells = 9;
  const cellW = w / cells;

  // Color-blocked 9-cell official IMPOSSIBLE® livery
  for (let i = 0; i < cells; i++) {
    const x = i * cellW;
    const isOuter = i < 2 || i > 6;
    ctx.fillStyle = isOuter ? '#2563eb' : '#0d2856';
    ctx.fillRect(x, 0, cellW + 1, h);

    // Puffed pressurized airfoil cell crown shading + seam troughs
    const grad = ctx.createLinearGradient(x, 0, x + cellW, 0);
    grad.addColorStop(0.0, 'rgba(0,0,0,0.38)');
    grad.addColorStop(0.11, 'rgba(255,255,255,0.09)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    grad.addColorStop(0.89, 'rgba(255,255,255,0.07)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, cellW + 1, h);
  }

  // Crisp White vertical racing stripes framing the center 5-cell Navy brand panel
  const stripeW = 18;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cellW * 2 - stripeW * 0.5, 0, stripeW, h);
  ctx.fillRect(cellW * 7 - stripeW * 0.5, 0, stripeW, h);

  // Leading-edge & trailing-edge crisp White + Royal Blue trim bars
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, 15);
  ctx.fillRect(0, h - 15, w, 15);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(cellW * 2, 15, cellW * 5, 11);
  ctx.fillRect(cellW * 2, h - 26, cellW * 5, 11);

  // Stitched ripstop cross-rib load tapes
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  for (let y = 64; y < h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Composite HUGE Official IMPOSSIBLE® white horizontal split logo across center!
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    const availW = w * 0.74;
    const availH = h * 0.58;
    const aspect = logoImg.naturalWidth / logoImg.naturalHeight;
    let drawW = availW;
    let drawH = drawW / aspect;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * aspect;
    }
    const dx = (w - drawW) * 0.5;
    const dy = (h - drawH) * 0.5;

    const drawLogoOn = (targetCtx, withShadow) => {
      targetCtx.save();
      if (flipV) {
        targetCtx.translate(0, h);
        targetCtx.scale(1, -1);
      }
      if (withShadow) {
        targetCtx.shadowColor = 'rgba(2, 8, 24, 0.72)';
        targetCtx.shadowBlur = 10;
        targetCtx.shadowOffsetY = 2;
      }
      targetCtx.drawImage(logoImg, dx, dy, drawW, drawH);
      targetCtx.restore();
    };

    drawLogoOn(ctx, true);

    // Subtle sunlit nylon backlight + bright white split logo on emissive map
    ectx.fillStyle = '#091a3a';
    ectx.fillRect(0, 0, w, h);
    ectx.fillStyle = '#184299';
    ectx.fillRect(0, 0, cellW * 2, h);
    ectx.fillRect(cellW * 7, 0, cellW * 2, h);
    drawLogoOn(ectx, false);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emitCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;

  return { map, emissiveMap };
}

/**
 * Generates crisp 512x512 octagonal 8-panel 42" BASE Pilot Chute canopy texture
 * strictly in official IMPOSSIBLE® palette (#FFFFFF White, #2563EB Royal Blue, #0D2856 Navy).
 */
function createPilotChuteTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const panels = 8;
  const pw = w / panels;

  for (let i = 0; i < panels; i++) {
    const x = i * pw;
    const isBlue = i % 2 === 1;
    ctx.fillStyle = isBlue ? '#2563eb' : '#ffffff';
    ctx.fillRect(x, 0, pw + 1, h);

    // Subtle pressurized gore crown shading + radial seam depth
    const grad = ctx.createLinearGradient(x, 0, x + pw, 0);
    grad.addColorStop(0.0, 'rgba(13, 40, 86, 0.34)');
    grad.addColorStop(0.14, 'rgba(255, 255, 255, 0.08)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.16)');
    grad.addColorStop(0.86, 'rgba(255, 255, 255, 0.06)');
    grad.addColorStop(1.0, 'rgba(13, 40, 86, 0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, pw + 1, h);

    // Radial IMPOSSIBLE® Navy load-tape rib along gore seam
    ctx.fillStyle = '#0d2856';
    ctx.fillRect(x - 2.5, 0, 5, h);
  }

  // Reinforced apex vent collar (top, v=1 -> y=0) & lower skirt hem binding (bottom, v=0 -> y=h)
  ctx.fillStyle = '#0d2856';
  ctx.fillRect(0, 0, w, 46);
  ctx.fillRect(0, h - 38, w, 38);

  // Crisp white accent piping along collar & lower skirt rim
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 46, w, 8);
  ctx.fillRect(0, h - 46, w, 8);

  // Ripstop nylon micro cross-grid & twin-needle gore stitching
  ctx.strokeStyle = 'rgba(13, 40, 86, 0.065)';
  ctx.lineWidth = 1;
  for (let p = 0; p < w; p += 8) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(w, p);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1.25;
  ctx.setLineDash([5, 5]);
  for (let i = 0; i < panels; i++) {
    const x = i * pw;
    ctx.beginPath();
    ctx.moveTo(x + 4, 0);
    ctx.lineTo(x + 4, h);
    ctx.moveTo(x + pw - 4, 0);
    ctx.lineTo(x + pw - 4, h);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates repeating braided White (#FFFFFF) & Royal Blue (#2563EB) tubular nylon
 * 9-ft BASE bridle weave texture with subtle IMPOSSIBLE® Navy (#0D2856) braid shadow.
 */
function createBridleWeaveTexture() {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Crisscrossing diagonal Royal-Blue & Navy braided chevron strands
  ctx.lineWidth = 15;
  for (let y = -w; y < h + w; y += 32) {
    ctx.strokeStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + w);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(13, 40, 86, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y + 8);
    ctx.lineTo(w, y + w + 8);
    ctx.stroke();

    ctx.lineWidth = 11;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(w, y);
    ctx.lineTo(0, y + w);
    ctx.stroke();

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(w, y + 14);
    ctx.lineTo(0, y + w + 14);
    ctx.stroke();
    ctx.lineWidth = 15;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 20);
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------------
// Parametric 3D Sculpted Airfoil & Ram-Air Canopy Geometry Builders
// ---------------------------------------------------------------------------

/**
 * Builds a true 3D sculpted, puffed multi-cell airfoil arm-wing with normalized [0..1] UVs
 * and subtle geometric diagonal aerodynamic tension folds aligned with the 512x512 fabric maps.
 */
function buildSculptedArmWingGeometry(side) {
  const spanSegs = 35;
  const chordSegs = 14;
  const cells = 7;

  const leInner = new THREE.Vector3(0.0, 0.02, -0.02);
  const leOuter = new THREE.Vector3(side * 1.15, 0.0, 0.28);
  const teInner = new THREE.Vector3(side * 0.04, -0.02, 0.88);
  const teOuter = new THREE.Vector3(side * 0.96, -0.015, 0.66);

  const positions = [];
  const uvs = [];
  const indices = [];

  const sampleSurface = (u, v, isTop) => {
    const lx = THREE.MathUtils.lerp(leInner.x, leOuter.x, u);
    const ly = THREE.MathUtils.lerp(leInner.y, leOuter.y, u) + Math.sin(u * Math.PI) * 0.026;
    const lz = THREE.MathUtils.lerp(leInner.z, leOuter.z, u) - Math.sin(u * Math.PI) * 0.06;

    const tx = THREE.MathUtils.lerp(teInner.x, teOuter.x, u) - side * Math.sin(u * Math.PI) * 0.06;
    const ty = THREE.MathUtils.lerp(teInner.y, teOuter.y, u);
    const tz = THREE.MathUtils.lerp(teInner.z, teOuter.z, u) - Math.sin(u * Math.PI) * 0.07;

    const x = THREE.MathUtils.lerp(lx, tx, v);
    const baseY = THREE.MathUtils.lerp(ly, ty, v);
    const z = THREE.MathUtils.lerp(lz, tz, v);

    const naca = Math.sin(Math.pow(v, 0.68) * Math.PI);
    const spanTaper = 1.0 - u * 0.42;
    const baseThick = (0.014 + naca * 0.062) * spanTaper;

    // 7 deeply quilted ram-air cells matching the 7-cell normal/roughness map!
    const cellSin = Math.abs(Math.sin(u * cells * Math.PI));
    const cellPuff = Math.pow(cellSin, 0.64) * 0.031 * Math.sin(v * Math.PI) * spanTaper;
    // Subtle real 3D diagonal aerodynamic tension undulation so silhouette & shadows catch creases!
    const diagRipple = Math.sin((u * 9.5 - v * 7.2) * Math.PI) * 0.0055 * cellSin * Math.sin(v * Math.PI) * spanTaper;
    const camber = Math.sin(v * Math.PI) * 0.032 * spanTaper;

    const y = baseY + camber + (isTop ? (baseThick + cellPuff + diagRipple) : -(baseThick * 0.65 + cellPuff * 0.5 - diagRipple * 0.4));
    return [x, y, z];
  };

  const stride = chordSegs + 1;
  const halfVerts = (spanSegs + 1) * stride;

  for (let s = 0; s <= spanSegs; s++) {
    const u = s / spanSegs;
    for (let c = 0; c <= chordSegs; c++) {
      const v = c / chordSegs;
      const p = sampleSurface(u, v, true);
      positions.push(p[0], p[1], p[2]);
      uvs.push(u, 1.0 - v);
    }
  }
  for (let s = 0; s <= spanSegs; s++) {
    const u = s / spanSegs;
    for (let c = 0; c <= chordSegs; c++) {
      const v = c / chordSegs;
      const p = sampleSurface(u, v, false);
      positions.push(p[0], p[1], p[2]);
      uvs.push(u, 1.0 - v);
    }
  }

  for (let s = 0; s < spanSegs; s++) {
    for (let c = 0; c < chordSegs; c++) {
      const a = s * stride + c;
      const b = (s + 1) * stride + c;
      const d = s * stride + (c + 1);
      const e = (s + 1) * stride + (c + 1);

      if (side > 0) {
        indices.push(a, d, b, b, d, e);
      } else {
        indices.push(a, b, d, b, e, d);
      }

      const ba = halfVerts + a;
      const bb = halfVerts + b;
      const bd = halfVerts + d;
      const be = halfVerts + e;
      if (side > 0) {
        indices.push(ba, bb, bd, bb, be, bd);
      } else {
        indices.push(ba, bd, bb, bb, bd, be);
      }
    }
  }

  for (let c = 0; c < chordSegs; c++) {
    const t0 = spanSegs * stride + c;
    const t1 = t0 + 1;
    const b0 = halfVerts + t0;
    const b1 = halfVerts + t1;
    if (side > 0) {
      indices.push(t0, t1, b0, b0, t1, b1);
    } else {
      indices.push(t0, b0, t1, b0, b1, t1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a true 3D sculpted 5-cell puffed leg-wing tail airfoil spanning between the flyer's legs.
 */
function buildSculptedTailWingGeometry() {
  const spanSegs = 25;
  const chordSegs = 14;
  const cells = 5;

  const positions = [];
  const uvs = [];
  const indices = [];
  const stride = chordSegs + 1;
  const halfVerts = (spanSegs + 1) * stride;

  const sampleTail = (u, v, isTop) => {
    const halfW = THREE.MathUtils.lerp(0.18, 0.34, v);
    const x = (u * 2 - 1) * halfW;
    const z = THREE.MathUtils.lerp(0.32, 1.42, v);

    const naca = Math.sin(Math.pow(v, 0.72) * Math.PI);
    const baseThick = 0.012 + naca * 0.040;
    const cellSin = Math.abs(Math.sin(u * cells * Math.PI));
    const cellPuff = Math.pow(cellSin, 0.64) * 0.028 * Math.sin(v * Math.PI);
    const su = Math.abs(u - 0.5) * 2.0;
    const pleat = Math.sin((su * 9.2 - v * 10.5) * Math.PI) * 0.0045 * cellSin * Math.sin(v * Math.PI);
    const camber = Math.sin(v * Math.PI) * 0.022;

    const y = -0.01 + camber + (isTop ? (baseThick + cellPuff + pleat) : -(baseThick * 0.65 + cellPuff * 0.5 - pleat * 0.4));
    return [x, y, z];
  };

  for (let s = 0; s <= spanSegs; s++) {
    const u = s / spanSegs;
    for (let c = 0; c <= chordSegs; c++) {
      const v = c / chordSegs;
      const p = sampleTail(u, v, true);
      positions.push(p[0], p[1], p[2]);
      uvs.push(u, 1.0 - v);
    }
  }
  for (let s = 0; s <= spanSegs; s++) {
    const u = s / spanSegs;
    for (let c = 0; c <= chordSegs; c++) {
      const v = c / chordSegs;
      const p = sampleTail(u, v, false);
      positions.push(p[0], p[1], p[2]);
      uvs.push(u, 1.0 - v);
    }
  }

  for (let s = 0; s < spanSegs; s++) {
    for (let c = 0; c < chordSegs; c++) {
      const a = s * stride + c;
      const b = (s + 1) * stride + c;
      const d = s * stride + (c + 1);
      const e = (s + 1) * stride + (c + 1);
      indices.push(a, d, b, b, d, e);
      const ba = halfVerts + a;
      const bb = halfVerts + b;
      const bd = halfVerts + d;
      const be = halfVerts + e;
      indices.push(ba, bb, bd, bb, be, bd);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a real 3D 9-Cell Ram-Air Parachute Canopy (Top Skin, Bottom Skin,
 * recessed dark Front Ram-Air Intake Mouths + internal vertical cell baffles).
 */
function buildRamAirCanopyGeometries(width = 8.4, chord = 3.15, archH = 1.12, cells = 9) {
  const spanSegs = cells * 4;
  const chordSegs = 8;
  const stride = chordSegs + 1;

  const evalPoint = (u01, v01, isTop) => {
    const u = u01 * 2 - 1;
    const x = u * (width * 0.5);
    const tipTaper = 1.0 - 0.14 * u * u;
    const z = (v01 - 0.5) * chord * tipTaper;

    const arch = (1 - u * u) * archH;
    const thickEnv = (1 - v01) * (0.28 + 0.72 * Math.sin(Math.pow(v01, 0.55) * Math.PI));
    const cellPuff = Math.pow(Math.abs(Math.sin(u01 * cells * Math.PI)), 0.75) * 0.14 * (1 - v01 * 0.55);
    const camber = Math.sin(v01 * Math.PI) * 0.24;

    const halfThick = 0.03 + thickEnv * 0.34 * tipTaper;
    const y = arch + camber + (isTop ? (halfThick + cellPuff) : (-halfThick - cellPuff * 0.45));
    return [x, y, z];
  };

  const makeSkin = (isTop) => {
    const positions = [];
    const uvs = [];
    const indices = [];
    const teWeights = [];
    const leftWeights = [];
    const rightWeights = [];
    const centerWeights = [];

    for (let s = 0; s <= spanSegs; s++) {
      const u01 = s / spanSegs;
      const lw = THREE.MathUtils.smoothstep(0.58 - u01, 0, 0.45);
      const rw = THREE.MathUtils.smoothstep(u01 - 0.42, 0, 0.45);
      const cw = Math.max(0, 1.0 - lw - rw);
      for (let c = 0; c <= chordSegs; c++) {
        const v01 = c / chordSegs;
        const p = evalPoint(u01, v01, isTop);
        positions.push(p[0], p[1], p[2]);
        uvs.push(u01, 1.0 - v01);
        const te = v01 > 0.52 ? Math.pow((v01 - 0.52) / 0.48, 1.75) : 0;
        teWeights.push(te);
        leftWeights.push(lw);
        rightWeights.push(rw);
        centerWeights.push(cw);
      }
    }

    for (let s = 0; s < spanSegs; s++) {
      for (let c = 0; c < chordSegs; c++) {
        const a = s * stride + c;
        const b = (s + 1) * stride + c;
        const d = s * stride + (c + 1);
        const e = (s + 1) * stride + (c + 1);
        if (isTop) {
          indices.push(a, d, b, b, d, e);
        } else {
          indices.push(a, b, d, b, e, d);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return {
      geo,
      meta: {
        restPos: new Float32Array(positions),
        teWeights: new Float32Array(teWeights),
        leftWeights: new Float32Array(leftWeights),
        rightWeights: new Float32Array(rightWeights),
        centerWeights: new Float32Array(centerWeights),
      },
    };
  };

  const mouthPositions = [];
  const mouthIndices = [];
  for (let s = 0; s <= spanSegs; s++) {
    const u01 = s / spanSegs;
    const ptTop = evalPoint(u01, 0.04, true);
    const ptBot = evalPoint(u01, 0.04, false);
    mouthPositions.push(ptTop[0], ptTop[1], ptTop[2] + 0.14);
    mouthPositions.push(ptBot[0], ptBot[1], ptBot[2] + 0.14);
  }
  for (let s = 0; s < spanSegs; s++) {
    const a = s * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    mouthIndices.push(a, c, b, b, c, d);
  }
  const mouthGeo = new THREE.BufferGeometry();
  mouthGeo.setAttribute('position', new THREE.Float32BufferAttribute(mouthPositions, 3));
  mouthGeo.setIndex(mouthIndices);
  mouthGeo.computeVertexNormals();

  const ribPositions = [];
  const ribIndices = [];
  let rv = 0;
  for (let k = 1; k < cells; k++) {
    const u01 = k / cells;
    const t0 = evalPoint(u01, 0.0, true);
    const b0 = evalPoint(u01, 0.0, false);
    const t1 = evalPoint(u01, 0.18, true);
    const b1 = evalPoint(u01, 0.18, false);
    ribPositions.push(...t0, ...b0, ...t1, ...b1);
    ribIndices.push(rv, rv + 1, rv + 2, rv + 1, rv + 3, rv + 2);
    rv += 4;
  }
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribPositions, 3));
  ribGeo.setIndex(ribIndices);
  ribGeo.computeVertexNormals();

  const topBuilt = makeSkin(true);
  const bottomBuilt = makeSkin(false);

  return {
    topGeo: topBuilt.geo,
    topMeta: topBuilt.meta,
    bottomGeo: bottomBuilt.geo,
    bottomMeta: bottomBuilt.meta,
    mouthGeo,
    ribGeo,
    evalPoint,
  };
}

/**
 * Builds a sculpted 3D 42" (1.07m diameter) octagonal vented BASE Pilot Chute:
 * - 8-panel puffed octagonal dome with top center apex vent opening & scalloped skirt rim
 * - 4 short solid-profile shroud lines converging from skirt down to swivel at origin (0,0,0)
 */
function buildPilotChuteGeometries(radius = 0.535, domeH = 0.34, shroudH = 0.56) {
  const sides = 8;
  const subPerSide = 2; // 16 angular steps so each octagonal gore puffs crisply between radial seams
  const angSteps = sides * subPerSide;
  const rings = 7;

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r <= rings; r++) {
    const t = r / rings; // 0 = lower skirt rim, 1 = upper apex vent collar
    const phi = t * Math.PI * 0.47;
    const baseR = 0.115 + (radius - 0.115) * Math.cos(phi);
    const baseY = shroudH + domeH * Math.sin(phi);

    for (let a = 0; a <= angSteps; a++) {
      const u = a / angSteps;
      const theta = u * Math.PI * 2.0;
      const isMidGore = a % subPerSide === 1;
      // Crisp octagonal flat-chord faceting + pressurized pillow puff on each gore center
      const octScale = isMidGore ? 0.945 : 1.0;
      const gorePuff = isMidGore ? 0.026 * Math.sin(t * Math.PI) : 0.0;
      const scallopY = isMidGore && r === 0 ? 0.026 : 0.0;

      const rad = baseR * octScale + gorePuff;
      const px = Math.cos(theta) * rad;
      const pz = Math.sin(theta) * rad;
      const py = baseY + scallopY;

      positions.push(px, py, pz);
      uvs.push(u, t);
    }
  }

  const stride = angSteps + 1;
  for (let r = 0; r < rings; r++) {
    for (let a = 0; a < angSteps; a++) {
      const i0 = r * stride + a;
      const i1 = i0 + 1;
      const i2 = (r + 1) * stride + a;
      const i3 = i2 + 1;
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  }

  const domeGeo = new THREE.BufferGeometry();
  domeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  domeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  domeGeo.setIndex(indices);
  domeGeo.computeVertexNormals();

  // 4 short solid-profile shroud lines converging from 4 cardinal octagonal corners down to swivel (0,0,0)
  const shroudPos = [];
  const shroudIdx = [];
  const radialSegs = 4;
  const lineRad = 0.0055;
  const upVec = new THREE.Vector3(0, 1, 0);
  const sDir = new THREE.Vector3();
  const sPerpA = new THREE.Vector3();
  const sPerpB = new THREE.Vector3();
  let vOff = 0;

  for (let k = 0; k < 4; k++) {
    const ang = (k / 4) * Math.PI * 2.0 + Math.PI * 0.25;
    const x0 = 0;
    const y0 = 0.012;
    const z0 = 0;
    const x1 = Math.cos(ang) * (radius * 0.96);
    const y1 = shroudH;
    const z1 = Math.sin(ang) * (radius * 0.96);

    sDir.set(x1 - x0, y1 - y0, z1 - z0).normalize();
    sPerpA.crossVectors(sDir, upVec);
    if (sPerpA.lengthSq() < 1e-5) sPerpA.set(1, 0, 0);
    sPerpA.normalize();
    sPerpB.crossVectors(sDir, sPerpA).normalize();

    for (let end = 0; end < 2; end++) {
      const cx = end === 0 ? x0 : x1;
      const cy = end === 0 ? y0 : y1;
      const cz = end === 0 ? z0 : z1;
      for (let j = 0; j < radialSegs; j++) {
        const a = (j / radialSegs) * Math.PI * 2.0;
        const ca = Math.cos(a) * lineRad;
        const sa = Math.sin(a) * lineRad;
        shroudPos.push(
          cx + sPerpA.x * ca + sPerpB.x * sa,
          cy + sPerpA.y * ca + sPerpB.y * sa,
          cz + sPerpA.z * ca + sPerpB.z * sa
        );
      }
    }
    for (let j = 0; j < radialSegs; j++) {
      const jNext = (j + 1) % radialSegs;
      const a0 = vOff + j;
      const a1 = vOff + jNext;
      const b0 = vOff + radialSegs + j;
      const b1 = vOff + radialSegs + jNext;
      shroudIdx.push(a0, b0, a1, a1, b0, b1);
    }
    vOff += radialSegs * 2;
  }

  const shroudGeo = new THREE.BufferGeometry();
  shroudGeo.setAttribute('position', new THREE.Float32BufferAttribute(shroudPos, 3));
  shroudGeo.setIndex(shroudIdx);
  shroudGeo.computeVertexNormals();

  return { domeGeo, shroudGeo };
}

/**
 * Allocates a reusable low-poly curved tubular bridle geometry updated in-place every frame
 * with zero heap allocations (segs=12, radial=6 -> 91 verts).
 */
function buildDynamicBridleGeometry(segs = 12, radial = 6) {
  const ringVerts = radial + 1;
  const vertCount = (segs + 1) * ringVerts;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const v = i / segs;
    for (let j = 0; j <= radial; j++) {
      const u = j / radial;
      const idx = i * ringVerts + j;
      uvs[idx * 2 + 0] = u;
      uvs[idx * 2 + 1] = v;
      normals[idx * 3 + 1] = 1;
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c, c, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return { geo, segs, radial };
}

// ---------------------------------------------------------------------------
// Hero WingsuitFlyer Class
// ---------------------------------------------------------------------------

export class WingsuitFlyer {
  constructor(logoImg) {
    this.logoImg = logoImg;
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    // Photoreal Procedural Normal, Roughness, Albedo & Material Maps
    const armMaps = createRipstopNormalAndRoughnessMaps(7, 'arm');
    const tailMaps = createRipstopNormalAndRoughnessMaps(5, 'tail');
    const chuteMaps = createRipstopNormalAndRoughnessMaps(9, 'chute');
    const suitMaps = createSuitFabricTextures(false);
    const carbonMaps = createCarbonFiberTextures();
    const leatherNormal = createLeatherNormalTexture();
    const bootSoleMaps = createBootSoleTextures();

    const armWingTex = createRibbedWingTexture(true, 7, armMaps);
    const tailWingTex = createRibbedWingTexture(false, 5, tailMaps);
    const sleeveTex = createGoProSleeveTexture();

    // Quilted Pressurized Ripstop Nylon Arm-Wings (white/navy livery, tension creases, sunlit sheen!)
    this.wingMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: armWingTex,
      normalMap: armMaps.normalMap,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: armMaps.roughnessMap,
      roughness: 0.50,
      metalness: 0.04,
      sheen: 0.65,
      sheenRoughness: 0.38,
      sheenColor: new THREE.Color(0xffffff),
      envMapIntensity: 0.85,
    });

    // Quilted Pressurized Ripstop Nylon Tail Leg-Wing
    this.tailWingMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: tailWingTex,
      normalMap: tailMaps.normalMap,
      normalScale: new THREE.Vector2(1.45, 1.45),
      roughnessMap: tailMaps.roughnessMap,
      roughness: 0.50,
      metalness: 0.04,
      sheen: 0.62,
      sheenRoughness: 0.40,
      sheenColor: new THREE.Color(0xffffff),
      envMapIntensity: 0.85,
    });

    // Pressurized Wrinkled IMPOSSIBLE® Navy (#0D2856) Ripstop Suit Body & Legs
    this.navySuitMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: suitMaps.map,
      normalMap: suitMaps.normalMap,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: suitMaps.roughnessMap,
      roughness: 0.50,
      metalness: 0.04,
      sheen: 0.56,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0xffffff),
      envMapIntensity: 0.85,
    });

    // Leading-Edge Wrinkled Dark Navy Ballistic Arm Sleeve (frames the crisp white pressurized arm-wings!)
    this.armSleeveMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9e2f2,
      map: suitMaps.map,
      normalMap: suitMaps.normalMap,
      normalScale: new THREE.Vector2(1.30, 1.30),
      roughnessMap: suitMaps.roughnessMap,
      roughness: 0.50,
      metalness: 0.05,
      sheen: 0.58,
      sheenRoughness: 0.40,
      sheenColor: new THREE.Color(0xffffff),
      envMapIntensity: 0.85,
    });

    // Matte Ballistic Nylon BASE Container & Heavy Harness Webbing
    this.darkNavyMat = new THREE.MeshStandardMaterial({
      color: 0x091c3e,
      normalMap: leatherNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.68,
      metalness: 0.05,
      envMapIntensity: 0.72,
    });
    this.webbingMat = new THREE.MeshStandardMaterial({
      color: 0x111418,
      normalMap: leatherNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.82,
      metalness: 0.04,
      envMapIntensity: 0.65,
    });

    // Photoreal 1P GoPro Zippered Sleeve
    this.goproSleeveMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: sleeveTex,
      normalMap: suitMaps.normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: suitMaps.roughnessMap,
      roughness: 0.50,
      metalness: 0.06,
      sheen: 0.52,
      sheenRoughness: 0.44,
      sheenColor: new THREE.Color(0xffffff),
      envMapIntensity: 0.85,
    });

    this.whiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.46,
      metalness: 0.04,
      sheen: 0.45,
      sheenRoughness: 0.38,
      sheenColor: new THREE.Color(0xffffff),
      envMapIntensity: 0.85,
    });

    this.blueMat = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      roughness: 0.36,
      metalness: 0.10,
      emissive: 0x0d2856,
      emissiveIntensity: 0.28,
      clearcoat: 0.25,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.95,
    });

    // Sleek Matte/Satin 2x2 Woven Carbon-Fiber Full-Face Aero Helmet Shell (contrasts with mirror visor!)
    this.helmetMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: carbonMaps.map,
      normalMap: carbonMaps.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.42,
      metalness: 0.22,
      clearcoat: 0.28,
      clearcoatRoughness: 0.34,
      envMapIntensity: 1.05,
    });

    // Curved Tinted Mirror Reflective Skydiving Visor catching live universal skybox PMREM IBL!
    this.visorMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d2856,
      roughness: 0.08,
      metalness: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.32,
      iridescenceIOR: 1.48,
      iridescenceThicknessRange: [240, 420],
      envMapIntensity: 1.65,
    });

    // Matte Rubber Helmet Visor Gasket & GoPro Mount Polymer
    this.rubberMat = new THREE.MeshStandardMaterial({
      color: 0x0c0e12,
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.55,
    });

    // Stitched Neoprene / Pebbled Leather Gloves & Treaded Dark Hiking / BASE Approach Boots
    this.gloveMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      normalMap: leatherNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.60,
      metalness: 0.10,
      envMapIntensity: 0.80,
    });
    this.knuckleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: carbonMaps.map,
      normalMap: carbonMaps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.34,
      metalness: 0.32,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.15,
    });
    this.bootMat = new THREE.MeshStandardMaterial({
      color: 0x16181c,
      normalMap: leatherNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughness: 0.68,
      metalness: 0.08,
      envMapIntensity: 0.72,
    });
    this.midsoleMat = new THREE.MeshStandardMaterial({
      color: 0x52565e,
      roughness: 0.80,
      metalness: 0.04,
      envMapIntensity: 0.60,
    });
    this.soleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bootSoleMaps.map,
      normalMap: bootSoleMaps.normalMap,
      normalScale: new THREE.Vector2(1.55, 1.55),
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.55,
    });

    // Machined Brushed Aluminum Quick-Release Buckles, 3-Ring Risers, Visor Pivots & GoPro Thumbscrew
    this.metalMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4d8de,
      roughness: 0.24,
      metalness: 0.90,
      clearcoat: 0.25,
      envMapIntensity: 1.55,
    });

    // Subtle Official IMPOSSIBLE® Royal Blue (#2563EB) GoPro status glint — ZERO red!
    this.goproLedMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });

    // Official IMPOSSIBLE® brand badge & canopy textures (updated again on logoImg.onload!)
    this.backBadgeMaps = createBrandBadgeTextures(logoImg, 1024, 440, 42);
    this.chestBadgeMaps = createBrandBadgeTextures(logoImg, 1024, 440, 48);
    this.chuteTopMaps = createChuteCanopyTextures(logoImg, false);
    this.chuteBottomMaps = createChuteCanopyTextures(logoImg, true);

    this.backLogoMat = new THREE.MeshStandardMaterial({
      map: this.backBadgeMaps.map,
      emissive: 0xffffff,
      emissiveMap: this.backBadgeMaps.emissiveMap,
      emissiveIntensity: 0.28,
      roughness: 0.42,
      metalness: 0.05,
      envMapIntensity: 0.80,
    });
    this.chestLogoMat = new THREE.MeshStandardMaterial({
      map: this.chestBadgeMaps.map,
      emissive: 0xffffff,
      emissiveMap: this.chestBadgeMaps.emissiveMap,
      emissiveIntensity: 0.26,
      roughness: 0.42,
      metalness: 0.05,
      envMapIntensity: 0.80,
    });
    this.chuteTopMat = new THREE.MeshPhysicalMaterial({
      map: this.chuteTopMaps.map,
      normalMap: chuteMaps.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: chuteMaps.roughnessMap,
      roughness: 0.50,
      metalness: 0.04,
      sheen: 0.52,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(0xffffff),
      emissive: 0xffffff,
      emissiveMap: this.chuteTopMaps.emissiveMap,
      emissiveIntensity: 0.24,
      envMapIntensity: 0.85,
      side: THREE.DoubleSide,
    });
    this.chuteBottomMat = new THREE.MeshPhysicalMaterial({
      map: this.chuteBottomMaps.map,
      normalMap: chuteMaps.normalMap,
      normalScale: new THREE.Vector2(0.90, 0.90),
      roughness: 0.52,
      metalness: 0.04,
      emissive: 0xffffff,
      emissiveMap: this.chuteBottomMaps.emissiveMap,
      emissiveIntensity: 0.28,
      envMapIntensity: 0.80,
      side: THREE.DoubleSide,
    });

    this._buildBody();
    this._buildParachute();
    this._buildContrails();
    this.goproRig = this._buildGoProRig();
  }

  refreshLogoTextures(logoImg) {
    this.logoImg = logoImg;
    const oldBack = this.backBadgeMaps;
    const oldChest = this.chestBadgeMaps;
    const oldChuteTop = this.chuteTopMaps;
    const oldChuteBot = this.chuteBottomMaps;

    this.backBadgeMaps = createBrandBadgeTextures(logoImg, 1024, 440, 42);
    this.chestBadgeMaps = createBrandBadgeTextures(logoImg, 1024, 440, 48);
    this.chuteTopMaps = createChuteCanopyTextures(logoImg, false);
    this.chuteBottomMaps = createChuteCanopyTextures(logoImg, true);

    this.backLogoMat.map = this.backBadgeMaps.map;
    this.backLogoMat.emissiveMap = this.backBadgeMaps.emissiveMap;

    this.chestLogoMat.map = this.chestBadgeMaps.map;
    this.chestLogoMat.emissiveMap = this.chestBadgeMaps.emissiveMap;

    this.chuteTopMat.map = this.chuteTopMaps.map;
    this.chuteTopMat.emissiveMap = this.chuteTopMaps.emissiveMap;

    this.chuteBottomMat.map = this.chuteBottomMaps.map;
    this.chuteBottomMat.emissiveMap = this.chuteBottomMaps.emissiveMap;

    oldBack?.map?.dispose();
    oldBack?.emissiveMap?.dispose();
    oldChest?.map?.dispose();
    oldChest?.emissiveMap?.dispose();
    oldChuteTop?.map?.dispose();
    oldChuteTop?.emissiveMap?.dispose();
    oldChuteBot?.map?.dispose();
    oldChuteBot?.emissiveMap?.dispose();
  }

  _buildBody() {
    // Flyer faces -Z (head at -Z, boots at +Z, dorsal back faces +Y, chest faces -Y)
    const g = this.bodyGroup;

    // Athletic tapered aerodynamic torso core
    const torsoGeo = new THREE.CapsuleGeometry(0.24, 0.74, 12, 20);
    torsoGeo.rotateX(Math.PI / 2);
    torsoGeo.scale(1.24, 0.74, 1.04);
    const torso = new THREE.Mesh(torsoGeo, this.navySuitMat);
    torso.castShadow = true;
    g.add(torso);
    this._legacyTorso = torso;

    // Sculpted upper-back / shoulder aero yoke (white athletic chevron framing the BASE rig!)
    const yokeGeo = new THREE.CapsuleGeometry(0.14, 0.44, 8, 14);
    yokeGeo.rotateZ(Math.PI / 2);
    yokeGeo.scale(1.0, 0.62, 1.0);
    const yoke = new THREE.Mesh(yokeGeo, this.whiteMat);
    yoke.position.set(0, 0.14, -0.34);
    g.add(yoke);
    this._legacyYoke = yoke;

    // Sculpted Ergonomic Dorsal BASE Container Pack + Harness Webbing + Aluminum 3-Ring Hardware
    const rigGroup = new THREE.Group();
    rigGroup.position.set(0, 0.175, 0.04);

    const rigShape = new THREE.Shape();
    rigShape.moveTo(-0.35, -0.21);
    rigShape.quadraticCurveTo(-0.37, 0.18, -0.27, 0.29);
    rigShape.lineTo(0.27, 0.29);
    rigShape.quadraticCurveTo(0.37, 0.18, 0.35, -0.21);
    rigShape.quadraticCurveTo(0.31, -0.35, 0.0, -0.37);
    rigShape.quadraticCurveTo(-0.31, -0.35, -0.35, -0.21);
    const rigGeo = new THREE.ExtrudeGeometry(rigShape, {
      depth: 0.135,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.036,
      bevelSegments: 3,
    });
    rigGeo.rotateX(-Math.PI / 2);
    rigGeo.translate(0, -0.05, 0);
    const rigMesh = new THREE.Mesh(rigGeo, this.darkNavyMat);
    rigMesh.castShadow = true;
    rigGroup.add(rigMesh);

    // Sculpted harness shoulder webbing + machined aluminum 3-ring release buckles!
    const strapGeo = new THREE.BoxGeometry(0.068, 0.038, 0.46);
    const ringGeo = new THREE.TorusGeometry(0.028, 0.008, 6, 14);
    ringGeo.rotateX(Math.PI / 2);
    const buckleGeo = new THREE.BoxGeometry(0.078, 0.022, 0.048);

    this._legacyRigStraps = new THREE.Group();
    for (const s of [-1, 1]) {
      const strap = new THREE.Mesh(strapGeo, this.webbingMat);
      strap.position.set(s * 0.23, 0.055, -0.24);
      strap.rotation.y = s * 0.16;
      strap.rotation.x = 0.20;
      this._legacyRigStraps.add(strap);

      // Crisp white harness edge piping
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.042, 0.44), this.whiteMat);
      trim.position.set(s * 0.262, 0.058, -0.24);
      trim.rotation.y = s * 0.16;
      trim.rotation.x = 0.20;
      this._legacyRigStraps.add(trim);

      // Brushed aluminum 3-ring harness release ring on each shoulder!
      const ring = new THREE.Mesh(ringGeo, this.metalMat);
      ring.position.set(s * 0.24, 0.088, -0.34);
      this._legacyRigStraps.add(ring);

      // Lower hip quick-release aluminum buckle
      const hipBuckle = new THREE.Mesh(buckleGeo, this.metalMat);
      hipBuckle.position.set(s * 0.25, -0.035, 0.26);
      hipBuckle.rotation.y = -s * 0.2;
      this._legacyRigStraps.add(hipBuckle);
    }
    rigGroup.add(this._legacyRigStraps);

    // Pilot-chute deployment handle pouch tucked at lower-right corner of BASE rig
    const pcPouch = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 6, 8), this.blueMat);
    pcPouch.rotation.z = Math.PI / 2;
    pcPouch.position.set(0.24, 0.02, 0.34);
    rigGroup.add(pcPouch);
    this.pcPouch = pcPouch;

    // Dorsal BASE pack bridle-exit anchor for Stage 1 pilot-chute pitch & 9-ft bridle extraction
    this.rigBridleAnchor = new THREE.Object3D();
    this.rigBridleAnchor.position.set(0, 0.14, 0.24);
    rigGroup.add(this.rigBridleAnchor);

    // CRITICAL USER REQUIREMENT #1:
    // Oversized, razor-crisp Official IMPOSSIBLE® white horizontal split logo on the BACK BASE container!
    // Contoured & tilted (+0.22 rad) toward the 3P chase drone so it reads unmistakably at 150 MPH!
    const backPlateGeo = new THREE.PlaneGeometry(0.72, 0.32, 10, 2);
    const bpPos = backPlateGeo.attributes.position;
    for (let i = 0; i < bpPos.count; i++) {
      const px = bpPos.getX(i);
      bpPos.setZ(i, -Math.pow(px / 0.38, 2) * 0.038);
    }
    backPlateGeo.computeVertexNormals();
    backPlateGeo.rotateX(-Math.PI / 2 + 0.22);
    const backBadge = new THREE.Mesh(backPlateGeo, this.backLogoMat);
    backBadge.position.set(0, 0.156, 0.01);
    rigGroup.add(backBadge);

    this.rigGroup = rigGroup;
    g.add(rigGroup);

    // CRITICAL USER REQUIREMENT #2:
    // Crisp, contoured Official IMPOSSIBLE® white horizontal split logo on the CHEST panel + sternum buckle!
    const chestGroup = new THREE.Group();
    const chestBacker = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.052, 0.36), this.darkNavyMat);
    chestBacker.position.set(0, -0.175, -0.06);
    chestGroup.add(chestBacker);

    // Chest harness sternum strap + machined aluminum quick-release chest buckle
    const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.025, 0.055), this.webbingMat);
    chestStrap.position.set(0, -0.195, -0.26);
    chestGroup.add(chestStrap);
    const chestBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.032, 0.068), this.metalMat);
    chestBuckle.position.set(0, -0.20, -0.26);
    chestGroup.add(chestBuckle);

    const chestPlateGeo = new THREE.PlaneGeometry(0.64, 0.28, 10, 2);
    const cpPos = chestPlateGeo.attributes.position;
    for (let i = 0; i < cpPos.count; i++) {
      const px = cpPos.getX(i);
      cpPos.setZ(i, -Math.pow(px / 0.35, 2) * 0.026);
    }
    chestPlateGeo.computeVertexNormals();
    chestPlateGeo.rotateX(Math.PI / 2);
    const chestBadge = new THREE.Mesh(chestPlateGeo, this.chestLogoMat);
    chestBadge.position.set(0, -0.208, -0.05);
    chestGroup.add(chestBadge);
    this.chestGroup = chestGroup;
    g.add(chestGroup);

    // Sleek Matte Carbon-Fiber Full-Face Aero Helmet + Reflective Mirror Visor + Sculpted Top-Mounted GoPro!
    const headGroup = new THREE.Group();
    this._legacyHead = headGroup;
    headGroup.position.set(0, 0.088, -0.68);
    const helmetGeo = new THREE.SphereGeometry(0.215, 24, 20);
    helmetGeo.scale(0.92, 0.94, 1.16);
    const helmet = new THREE.Mesh(helmetGeo, this.helmetMat);
    helmet.castShadow = true;
    headGroup.add(helmet);

    // Sculpted lower full-face neck collar skirt & aero chinbar fairing
    const neckSkirtGeo = new THREE.TorusGeometry(0.165, 0.032, 8, 20);
    neckSkirtGeo.rotateX(Math.PI / 2);
    const neckSkirt = new THREE.Mesh(neckSkirtGeo, this.rubberMat);
    neckSkirt.position.set(0, -0.145, 0.03);
    neckSkirt.scale.set(0.96, 1.0, 1.12);
    headGroup.add(neckSkirt);

    // Subtle crisp white center aero ridge stripe following helmet crown
    const stripeGeo = new THREE.TorusGeometry(0.204, 0.018, 8, 22, Math.PI * 0.85);
    stripeGeo.rotateY(Math.PI / 2);
    stripeGeo.rotateX(-Math.PI * 0.42);
    const stripe = new THREE.Mesh(stripeGeo, this.whiteMat);
    stripe.position.set(0, 0.016, 0.0);
    stripe.scale.set(1.0, 0.98, 1.14);
    headGroup.add(stripe);

    // Matte rubber visor eyeport gasket + Royal-Blue side aero intake vents + machined aluminum visor pivot caps
    const visorSealGeo = new THREE.SphereGeometry(0.204, 20, 14, -Math.PI * 0.44, Math.PI * 0.88, Math.PI * 0.25, Math.PI * 0.47);
    const visorSeal = new THREE.Mesh(visorSealGeo, this.rubberMat);
    visorSeal.rotation.y = Math.PI;
    visorSeal.position.set(0, -0.015, -0.041);
    headGroup.add(visorSeal);

    const ventGeo = new THREE.BoxGeometry(0.020, 0.036, 0.16);
    const pivotGeo = new THREE.CylinderGeometry(0.024, 0.026, 0.016, 14);
    pivotGeo.rotateZ(Math.PI / 2);
    for (const s of [-1, 1]) {
      const vent = new THREE.Mesh(ventGeo, this.blueMat);
      vent.position.set(s * 0.194, 0.012, 0.025);
      headGroup.add(vent);

      // Machined brushed-aluminum full-face helmet visor hinge disc
      const pivot = new THREE.Mesh(pivotGeo, this.metalMat);
      pivot.position.set(s * 0.196, -0.018, -0.042);
      headGroup.add(pivot);
    }

    // Curved tinted mirror reflective skydiving visor catching universal skybox PMREM IBL!
    const visorGeo = new THREE.SphereGeometry(0.208, 24, 16, -Math.PI * 0.41, Math.PI * 0.82, Math.PI * 0.27, Math.PI * 0.43);
    const visor = new THREE.Mesh(visorGeo, this.visorMat);
    visor.rotation.y = Math.PI;
    visor.position.set(0, -0.015, -0.047);
    headGroup.add(visor);

    // Sculpted Top-Mounted GoPro Action Camera (curved helmet mount, J-hook buckle, knurled thumbscrew,
    // beveled matte-carbon housing, square lens shroud + reflective glass, rear LCD & subtle #2563EB LED!)
    const goproCam = new THREE.Group();
    goproCam.position.set(0, 0.214, -0.068);
    goproCam.rotation.x = 0.06;

    // Curved matte-black adhesive helmet base plate hugging the crown
    const gpBase = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.010, 0.064), this.rubberMat);
    gpBase.position.set(0, -0.030, 0.004);
    goproCam.add(gpBase);

    // Quick-release J-hook buckle + twin mounting fingers
    const gpBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.016, 0.042), this.rubberMat);
    gpBuckle.position.set(0, -0.020, 0.0);
    goproCam.add(gpBuckle);

    for (const fx of [-0.010, 0.010]) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.020, 0.018), this.rubberMat);
      prong.position.set(fx, -0.012, 0.0);
      goproCam.add(prong);
    }

    // Knurled brushed-aluminum horizontal mounting thumbscrew + round grip knob
    const gpThumbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.048, 8), this.metalMat);
    gpThumbShaft.rotation.z = Math.PI / 2;
    gpThumbShaft.position.set(0.012, -0.016, 0.0);
    goproCam.add(gpThumbShaft);
    const gpThumbKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.010, 12), this.rubberMat);
    gpThumbKnob.rotation.z = Math.PI / 2;
    gpThumbKnob.position.set(0.036, -0.016, 0.0);
    goproCam.add(gpThumbKnob);

    // Beveled matte-carbon GoPro HERO body
    const gpShape = new THREE.Shape();
    const gbw = 0.034;
    const gbh = 0.024;
    gpShape.moveTo(-gbw + 0.006, -gbh);
    gpShape.lineTo(gbw - 0.006, -gbh);
    gpShape.quadraticCurveTo(gbw, -gbh, gbw, -gbh + 0.006);
    gpShape.lineTo(gbw, gbh - 0.006);
    gpShape.quadraticCurveTo(gbw, gbh, gbw - 0.006, gbh);
    gpShape.lineTo(-gbw + 0.006, gbh);
    gpShape.quadraticCurveTo(-gbw, gbh, -gbw, gbh - 0.006);
    gpShape.lineTo(-gbw, -gbh + 0.006);
    gpShape.quadraticCurveTo(-gbw, -gbh, -gbw + 0.006, -gbh);
    const gpBodyGeo = new THREE.ExtrudeGeometry(gpShape, {
      depth: 0.030,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    gpBodyGeo.translate(0, 0.014, -0.015);
    const gpBody = new THREE.Mesh(gpBodyGeo, this.knuckleMat);
    gpBody.castShadow = true;
    goproCam.add(gpBody);

    // Raised square protective lens shroud + chamfered aluminum ring + deep reflective optical glass
    const gpLensShroud = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.012), this.rubberMat);
    gpLensShroud.position.set(0.015, 0.018, -0.022);
    goproCam.add(gpLensShroud);
    const gpLensBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.012, 14), this.metalMat);
    gpLensBezel.rotation.x = Math.PI / 2;
    gpLensBezel.position.set(0.015, 0.018, -0.025);
    goproCam.add(gpLensBezel);
    const gpLensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.013, 14), this.visorMat);
    gpLensGlass.rotation.x = Math.PI / 2;
    gpLensGlass.position.set(0.015, 0.018, -0.026);
    goproCam.add(gpLensGlass);

    // Glossy dark rear LCD viewfinder screen inlay (visible from 3P chase drone!)
    const gpRearLcd = new THREE.Mesh(new THREE.PlaneGeometry(0.054, 0.034), this.visorMat);
    gpRearLcd.position.set(0.0, 0.014, 0.020);
    goproCam.add(gpRearLcd);

    // Top shutter button + tiny subtle IMPOSSIBLE® Royal Blue (#2563EB) status glint — ZERO red!
    const gpShutter = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.005, 10), this.metalMat);
    gpShutter.position.set(-0.016, 0.043, -0.002);
    goproCam.add(gpShutter);
    const gpLed = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), this.goproLedMat);
    gpLed.position.set(-0.023, 0.031, 0.0205);
    goproCam.add(gpLed);
    headGroup.add(goproCam);

    g.add(headGroup);

    // Sculpted 3D 7-Cell Quilted Ripstop Arm-Wings (Left & Right, articulated for tuck-dive!)
    const makeArmWing = (side) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.24, 0.04, -0.34);

      const wingFabric = new THREE.Group();
      const wingGeo = buildSculptedArmWingGeometry(side);
      const wingMesh = new THREE.Mesh(wingGeo, this.wingMat);
      wingMesh.castShadow = true;
      wingFabric.add(wingMesh);

      // Sleek Royal-Blue aerodynamic outer leading-edge fin strip (collapses with wing fabric!)
      const tipRibGeo = new THREE.CapsuleGeometry(0.030, 0.36, 6, 8);
      tipRibGeo.rotateX(Math.PI / 2);
      const tipRib = new THREE.Mesh(tipRibGeo, this.blueMat);
      tipRib.position.set(side * 1.03, 0.012, 0.46);
      tipRib.rotation.y = side * 0.36;
      wingFabric.add(tipRib);
      armGroup.add(wingFabric);
      armGroup.wingFabric = wingFabric;

      // Sculpted Wrinkled Dark Navy Ballistic Leading-Edge Arm Sleeve + Crisp White & Royal Blue Seam Piping
      const armTubeGeo = new THREE.CapsuleGeometry(0.090, 0.98, 10, 16);
      armTubeGeo.rotateZ(side * (Math.PI / 2 - 0.25));
      armTubeGeo.rotateY(-side * 0.25);
      const armSleeve = new THREE.Mesh(armTubeGeo, this.armSleeveMat);
      armSleeve.position.set(side * 0.56, 0.025, 0.14);
      armSleeve.castShadow = true;
      armGroup.add(armSleeve);

      // Crisp White + Royal Blue dorsal sleeve seam stripe framing the leading edge (matches real wingsuit!)
      const sleevePipeGeo = new THREE.CapsuleGeometry(0.016, 0.92, 6, 8);
      sleevePipeGeo.rotateZ(side * (Math.PI / 2 - 0.25));
      sleevePipeGeo.rotateY(-side * 0.25);
      const sleevePipe = new THREE.Mesh(sleevePipeGeo, this.whiteMat);
      sleevePipe.position.set(side * 0.56, 0.105, 0.13);
      armGroup.add(sleevePipe);

      // Stitched Neoprene/Leather Tactical Glove + Carbon Knuckle Guard + Aluminum Wrist Clasp
      const gloveGroup = new THREE.Group();
      gloveGroup.position.set(side * 1.15, 0.0, 0.30);
      gloveGroup.rotation.y = -side * 0.22;

      const palmGeo = new THREE.SphereGeometry(0.088, 12, 10);
      palmGeo.scale(1.25, 0.62, 1.38);
      const palm = new THREE.Mesh(palmGeo, this.gloveMat);
      gloveGroup.add(palm);

      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.075), this.knuckleMat);
      knuckle.position.set(side * 0.02, 0.032, 0.02);
      gloveGroup.add(knuckle);

      const wristClasp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.04), this.metalMat);
      wristClasp.position.set(-side * 0.09, 0.02, -0.02);
      gloveGroup.add(wristClasp);

      armGroup.add(gloveGroup);
      armGroup.legacyLimbs = [armSleeve, sleevePipe, gloveGroup];

      return armGroup;
    };

    this.leftArmWing = makeArmWing(-1);
    this.rightArmWing = makeArmWing(1);
    g.add(this.leftArmWing);
    g.add(this.rightArmWing);

    // Anatomical boot sole last shape shared by left/right treaded hiking / BASE approach boots
    const soleShape = new THREE.Shape();
    soleShape.moveTo(0.0, -0.155); // Rounded heel rear
    soleShape.bezierCurveTo(0.068, -0.155, 0.074, -0.09, 0.064, -0.02); // Outer heel -> arch waist
    soleShape.bezierCurveTo(0.056, 0.02, 0.082, 0.075, 0.076, 0.135); // Arch -> forefoot ball
    soleShape.bezierCurveTo(0.068, 0.185, 0.030, 0.205, 0.0, 0.205); // Toe box apex
    soleShape.bezierCurveTo(-0.030, 0.205, -0.068, 0.185, -0.076, 0.135);
    soleShape.bezierCurveTo(-0.082, 0.075, -0.056, 0.02, -0.064, -0.02);
    soleShape.bezierCurveTo(-0.074, -0.09, -0.068, -0.155, 0.0, -0.155);

    const soleOutGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    soleOutGeo.rotateX(Math.PI / 2);
    // Normalize sole UVs to [0..1] so the Vibram tread texture maps cleanly across the contoured footprint!
    const soleUv = soleOutGeo.attributes.uv;
    const solePos = soleOutGeo.attributes.position;
    for (let i = 0; i < solePos.count; i++) {
      const px = solePos.getX(i);
      const pz = solePos.getZ(i);
      soleUv.setXY(i, (px + 0.085) / 0.17, (pz + 0.165) / 0.375);
    }

    const midsoleGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 1,
    });
    midsoleGeo.rotateX(Math.PI / 2);

    // Sculpted Athletic Legs + Thigh Harness Straps + Tailored Seam Panel + Articulated Knee + Treaded BASE Boots!
    const makeLeg = (side) => {
      const hipZ = 0.36;
      const legGroup = new THREE.Group();
      legGroup.position.set(0, 0, hipZ);

      const thighGeo = new THREE.CapsuleGeometry(0.126, 0.48, 10, 16);
      thighGeo.rotateX(Math.PI / 2);
      const thigh = new THREE.Mesh(thighGeo, this.navySuitMat);
      thigh.position.set(side * 0.21, 0.01, 0.62 - hipZ);
      thigh.rotation.y = side * 0.14;
      thigh.castShadow = true;
      legGroup.add(thigh);

      // Thigh harness webbing loop + brushed aluminum leg-strap buckle
      const legLoop = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.018, 6, 14), this.webbingMat);
      legLoop.position.set(side * 0.19, 0.01, 0.48 - hipZ);
      legLoop.rotation.y = side * 0.14;
      legGroup.add(legLoop);

      // Upper thigh white outer seam panel + Royal-Blue piping (tracks thigh rotation)
      const thighStripeGeo = new THREE.CapsuleGeometry(0.032, 0.44, 6, 10);
      thighStripeGeo.rotateX(Math.PI / 2);
      const thighStripe = new THREE.Mesh(thighStripeGeo, this.whiteMat);
      thighStripe.position.set(side * 0.296, 0.016, 0.63 - hipZ);
      thighStripe.rotation.y = side * 0.14;
      legGroup.add(thighStripe);

      const thighBlueTrim = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.044, 0.40), this.blueMat);
      thighBlueTrim.position.set(side * 0.322, 0.024, 0.63 - hipZ);
      thighBlueTrim.rotation.y = side * 0.14;
      legGroup.add(thighBlueTrim);

      // Articulated Knee Joint (0,0,0 in regular Wingsuit mode -> 100% identical silhouette!)
      const kneeX = side * 0.245;
      const kneeY = 0.0;
      const kneeZ = 0.85;
      const kneeGroup = new THREE.Group();
      kneeGroup.position.set(kneeX, kneeY, kneeZ - hipZ);

      const calfGeo = new THREE.CapsuleGeometry(0.099, 0.48, 10, 16);
      calfGeo.rotateX(Math.PI / 2);
      const calf = new THREE.Mesh(calfGeo, this.navySuitMat);
      calf.position.set(side * 0.28 - kneeX, -0.01 - kneeY, 1.08 - kneeZ);
      calf.rotation.y = side * 0.14;
      calf.castShadow = true;
      kneeGroup.add(calf);

      // Lower shin white outer seam panel + Royal-Blue piping (tracks bent knee cleanly!)
      const calfStripeGeo = new THREE.CapsuleGeometry(0.030, 0.44, 6, 10);
      calfStripeGeo.rotateX(Math.PI / 2);
      const calfStripe = new THREE.Mesh(calfStripeGeo, this.whiteMat);
      calfStripe.position.set(side * 0.360 - kneeX, 0.016 - kneeY, 1.09 - kneeZ);
      calfStripe.rotation.y = side * 0.14;
      kneeGroup.add(calfStripe);

      const calfBlueTrim = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.044, 0.40), this.blueMat);
      calfBlueTrim.position.set(side * 0.386 - kneeX, 0.024 - kneeY, 1.09 - kneeZ);
      calfBlueTrim.rotation.y = side * 0.14;
      kneeGroup.add(calfBlueTrim);

      // Sculpted Treaded Dark Hiking / BASE Approach Boot (clearly visible in 3P chase!)
      const bootGroup = new THREE.Group();
      bootGroup.position.set(side * 0.34 - kneeX, -0.035 - kneeY, 1.44 - kneeZ);
      bootGroup.rotation.set(0.56, side * 0.14, side * 0.06);

      // Rounded stitched leather/Cordura boot upper + padded ankle cuff
      const upperGeo = new THREE.CapsuleGeometry(0.072, 0.16, 8, 14);
      upperGeo.rotateX(Math.PI / 2);
      upperGeo.scale(1.04, 0.96, 1.08);
      const upperBoot = new THREE.Mesh(upperGeo, this.bootMat);
      upperBoot.position.set(0, 0.008, 0.015);
      upperBoot.castShadow = true;
      bootGroup.add(upperBoot);

      // Padded ankle collar cuff & Achilles heel counter + rear pull-loop tab
      const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.082, 0.095, 14), this.gloveMat);
      ankleCollar.rotation.x = Math.PI / 2;
      ankleCollar.position.set(0, 0.034, -0.098);
      bootGroup.add(ankleCollar);

      const heelCounter = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), this.rubberMat);
      heelCounter.scale.set(1.02, 0.82, 0.86);
      heelCounter.position.set(0, -0.012, -0.108);
      bootGroup.add(heelCounter);

      const pullLoop = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 10), this.webbingMat);
      pullLoop.position.set(0, 0.056, -0.142);
      bootGroup.add(pullLoop);

      // Heavy webbing ankle lock strap + brushed aluminum lace hook D-ring
      const ankleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 6, 14), this.webbingMat);
      ankleStrap.position.set(0, 0.026, -0.078);
      bootGroup.add(ankleStrap);

      const bootRing = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 10), this.metalMat);
      bootRing.position.set(side * 0.076, 0.032, -0.055);
      bootRing.rotation.y = Math.PI / 2;
      bootGroup.add(bootRing);

      // Molded rubber climbing toe bumper cap
      const toeRand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), this.rubberMat);
      toeRand.scale.set(1.0, 0.72, 1.15);
      toeRand.position.set(0, -0.018, 0.132);
      bootGroup.add(toeRand);

      // Crossed dark boot laces across dorsal vamp
      for (let l = 0; l < 3; l++) {
        const lace = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.010, 0.014), this.webbingMat);
        lace.position.set(0, 0.068 - l * 0.008, -0.02 + l * 0.038);
        bootGroup.add(lace);
      }

      // Cushioned dark-grey EVA midsole + contoured Vibram-style treaded rubber outsole
      const midsole = new THREE.Mesh(midsoleGeo, this.midsoleMat);
      midsole.position.set(0, -0.044, -0.015);
      bootGroup.add(midsole);

      const outsole = new THREE.Mesh(soleOutGeo, this.soleMat);
      outsole.position.set(0, -0.064, -0.015);
      outsole.castShadow = true;
      bootGroup.add(outsole);

      // Physical 3D Vibram heel braking horseshoe block + deep perimeter & chevron forefoot tread cleats!
      const heelRear = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.020, 0.032), this.rubberMat);
      heelRear.position.set(0, -0.098, -0.138);
      bootGroup.add(heelRear);
      for (const hs of [-1, 1]) {
        const heelSide = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.068), this.rubberMat);
        heelSide.position.set(hs * 0.048, -0.097, -0.102);
        bootGroup.add(heelSide);
      }

      // Angled 3D forefoot chevron cleats + perimeter grip lugs
      for (let t = 0; t < 4; t++) {
        const zLug = 0.020 + t * 0.042;
        const wLug = t === 3 ? 0.095 : 0.132;
        const lugL = new THREE.Mesh(new THREE.BoxGeometry(wLug * 0.46, 0.015, 0.022), this.rubberMat);
        lugL.position.set(-wLug * 0.25, -0.095, zLug);
        lugL.rotation.y = 0.22;
        bootGroup.add(lugL);

        const lugR = new THREE.Mesh(new THREE.BoxGeometry(wLug * 0.46, 0.015, 0.022), this.rubberMat);
        lugR.position.set(wLug * 0.25, -0.095, zLug);
        lugR.rotation.y = -0.22;
        bootGroup.add(lugR);
      }

      kneeGroup.add(bootGroup);
      legGroup.add(kneeGroup);
      legGroup.kneeGroup = kneeGroup;
      return legGroup;
    };
    this.leftLeg = makeLeg(-1);
    this.rightLeg = makeLeg(1);
    g.add(this.leftLeg);
    g.add(this.rightLeg);
    this._freefallAge = 0;

    // True 3D Sculpted 5-Cell Quilted Leg-Wing Tail Airfoil between the legs!
    const tailGeo = buildSculptedTailWingGeometry();
    this.tailWing = new THREE.Mesh(tailGeo, this.tailWingMat);
    this.tailWing.castShadow = true;
    g.add(this.tailWing);

    // Wingtip anchor empties for dual-core volumetric vapor contrails
    this.leftTipAnchor = new THREE.Object3D();
    this.leftTipAnchor.position.set(-1.16, 0.0, 0.32);
    this.leftArmWing.add(this.leftTipAnchor);

    this.rightTipAnchor = new THREE.Object3D();
    this.rightTipAnchor.position.set(1.16, 0.0, 0.32);
    this.rightArmWing.add(this.rightTipAnchor);

    // Live Bone-Driven Pressurized 3D Wingsuit Membranes (zero-gap span between real human wrists, ribs & ankles!)
    this._buildDynamicWingsuitMembranes(g);

    // Real 67-Bone Anatomically Sculpted & Rigged Human Athlete (replaces rigid capsules & rigid wings seamlessly!)
    this.humanAthlete = new HumanAthlete({
      parent: g,
      helmetMat: this.helmetMat,
      visorMat: this.visorMat,
      darkMat: this.darkNavyMat,
      blueMat: this.blueMat,
      whiteMat: this.whiteMat,
      onLoaded: () => {
        // Hide ALL legacy rigid capsule parts AND rigid unskinned wings (replaced by live bone-driven membranes!)
        if (this._legacyTorso) this._legacyTorso.visible = false;
        if (this._legacyYoke) this._legacyYoke.visible = false;
        if (this._legacyHead) this._legacyHead.visible = false;
        if (this.leftLeg) this.leftLeg.visible = false;
        if (this.rightLeg) this.rightLeg.visible = false;
        if (this.leftArmWing) this.leftArmWing.visible = false;
        if (this.rightArmWing) this.rightArmWing.visible = false;
        if (this.tailWing) this.tailWing.visible = false;
        if (this._legacyRigStraps) this._legacyRigStraps.visible = false;

        // Sleek, athletic, high-riding BASE container seated cleanly between the shoulder blades (never hides helmet!)
        if (this.rigGroup) {
          this.rigGroup.scale.set(0.58, 0.62, 0.60);
          this.rigGroup.position.set(0, 0.118, -0.16);
        }
        if (this.chestGroup) {
          this.chestGroup.scale.set(0.56, 0.60, 0.60);
          this.chestGroup.position.set(0, 0.042, -0.14);
        }
      },
    });

    // Slight heroic scale so silhouette & IMPOSSIBLE® back logo pop crisply in 3P chase drone cam!
    g.scale.setScalar(1.24);
  }

  /**
   * Builds 3 zero-allocation dynamic quilted 3D airfoil meshes (`dynLeftWing`, `dynRightWing`, `dynTailWing`)
   * whose vertices stretch every frame directly between the real HumanAthlete skeleton bones:
   *  - Arm wings enclose Shoulder -> ForeArm -> Hand (+0.09m wrist gripper cuff so hands NEVER dangle limp!)
   *    down to Spine1 -> Hips -> Outer Thigh.
   *  - Leg/tail wing stretches 100% wall-to-wall between Left & Right inner thigh/knee/ankle (stopping strictly
   *    at the ankles — NEVER stabbing through launch planks or hanging past boot heels!).
   *  - All 3 hide cleanly during READY, SPRINT, CHUTE, and BASE Trick Mode (zero fairy wings or surfboard keel!).
   */
  _buildDynamicWingsuitMembranes(parentGroup) {
    const makeDynamicAirfoilMesh = (uSegs, vSegs, mat) => {
      const cols = uSegs + 1;
      const rows = vSegs + 1;
      const surfVerts = cols * rows;
      // Top surface + bottom surface = 2 * surfVerts for true pressurized 3D airfoil volume
      const totalVerts = surfVerts * 2;
      const positions = new Float32Array(totalVerts * 3);
      const uvs = new Float32Array(totalVerts * 2);
      const indices = [];

      for (let side = 0; side < 2; side++) {
        const base = side * surfVerts;
        for (let r = 0; r < rows; r++) {
          const v = r / vSegs;
          for (let c = 0; c < cols; c++) {
            const u = c / uSegs;
            const vi = base + r * cols + c;
            uvs[vi * 2 + 0] = u;
            uvs[vi * 2 + 1] = v;
          }
        }
        for (let r = 0; r < vSegs; r++) {
          for (let c = 0; c < uSegs; c++) {
            const a = base + r * cols + c;
            const b = a + 1;
            const d = a + cols;
            const e = d + 1;
            if (side === 0) {
              indices.push(a, d, b, b, d, e);
            } else {
              indices.push(a, b, d, b, e, d);
            }
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.userData = { uSegs, vSegs, surfVerts };
      parentGroup.add(mesh);
      return mesh;
    };

    this.dynLeftWing = makeDynamicAirfoilMesh(10, 5, this.wingMat);
    this.dynRightWing = makeDynamicAirfoilMesh(10, 5, this.wingMat);
    this.dynTailWing = makeDynamicAirfoilMesh(8, 6, this.tailWingMat);

    // Pre-allocated scratch vectors for zero-GC per-frame bone skinning
    this._b = {
      lSh: new THREE.Vector3(), lEl: new THREE.Vector3(), lHa: new THREE.Vector3(),
      rSh: new THREE.Vector3(), rEl: new THREE.Vector3(), rHa: new THREE.Vector3(),
      sp1: new THREE.Vector3(), hips: new THREE.Vector3(),
      lHip: new THREE.Vector3(), lKnee: new THREE.Vector3(), lFoot: new THREE.Vector3(),
      rHip: new THREE.Vector3(), rKnee: new THREE.Vector3(), rFoot: new THREE.Vector3(),
      lead: new THREE.Vector3(), trail: new THREE.Vector3(), tipExt: new THREE.Vector3(),
      rootMid: new THREE.Vector3(), rootHip: new THREE.Vector3(),
      leftEdge: new THREE.Vector3(), rightEdge: new THREE.Vector3(),
    };
  }

  _updateDynamicWingsuitMembranes(physics, timeSec, isBaseMode, uprightT) {
    if (!this.humanAthlete?.ready || !this.dynLeftWing || !this.dynRightWing || !this.dynTailWing) return;

    const launchPhase = physics.launchPhase || 'FLYING';
    const wOpen = THREE.MathUtils.clamp(physics.wingOpenT ?? 1, 0, 1);

    // Hide completely on ground launch (READY/SPRINT), under open canopy (chuteOpen), and in BASE Trick Mode!
    const showArmWings = !isBaseMode && !physics.chuteOpen && uprightT < 0.08 && (launchPhase === 'FLYING' || (launchPhase === 'FREEFALL' && wOpen > 0.02));
    const showTailWing = !isBaseMode && !physics.chuteOpen && uprightT < 0.08 && launchPhase === 'FLYING' && wOpen > 0.10;

    this.dynLeftWing.visible = showArmWings;
    this.dynRightWing.visible = showArmWings;
    this.dynTailWing.visible = showTailWing;

    if (!showArmWings && !showTailWing) return;

    // Update bodyGroup world matrix ONCE and read all live bones in bodyGroup space (zero allocations!)
    this.bodyGroup.updateMatrixWorld(true);
    const ha = this.humanAthlete;
    const b = this._b;
    ha.getBoneInBodySpace('Spine1', b.sp1, true);
    ha.getBoneInBodySpace('Hips', b.hips, true);
    ha.getBoneInBodySpace('LeftUpLeg', b.lHip, true);
    ha.getBoneInBodySpace('RightUpLeg', b.rHip, true);

    const flutterAmp = (0.004 + THREE.MathUtils.clamp((physics.speed || 55) / 75, 0, 1) * 0.011) * wOpen;

    if (showArmWings) {
      ha.getBoneInBodySpace('LeftArm', b.lSh, true);
      ha.getBoneInBodySpace('LeftForeArm', b.lEl, true);
      ha.getBoneInBodySpace('LeftHand', b.lHa, true);
      ha.getBoneInBodySpace('RightArm', b.rSh, true);
      ha.getBoneInBodySpace('RightForeArm', b.rEl, true);
      ha.getBoneInBodySpace('RightHand', b.rHa, true);

      const updateArmMesh = (mesh, sh, el, hand, hip, sideSign) => {
        const { uSegs, vSegs, surfVerts } = mesh.userData;
        const cols = uSegs + 1;
        const rows = vSegs + 1;
        const pos = mesh.geometry.attributes.position;

        // Extend wrist anchor ~0.18m past hand bone along forearm->hand direction to enclose gloved fingers cleanly!
        b.tipExt.subVectors(hand, el);
        const len = b.tipExt.length();
        if (len > 0.01) b.tipExt.multiplyScalar(0.18 / len);
        else b.tipExt.set(sideSign * 0.18, 0, 0.02);
        const tipX = hand.x + b.tipExt.x;
        const tipY = hand.y + b.tipExt.y;
        const tipZ = hand.z + b.tipExt.z;

        // Root torso anchor along side of ribs -> outer mid-thigh for sleek real wingsuit planform
        const rootFrontX = sh.x * 0.84;
        const rootFrontY = sh.y - 0.02;
        const rootFrontZ = sh.z + 0.02;
        const rootRearX = hip.x + sideSign * 0.09;
        const rootRearY = hip.y - 0.02;
        const rootRearZ = hip.z + 0.34;

        const inflate = THREE.MathUtils.smoothstep(wOpen, 0.0, 1.0);
        const maxThick = 0.056 * inflate;

        for (let c = 0; c < cols; c++) {
          const u = c / uSegs; // 0 = torso root, 1 = enclosed wrist tip
          // Leading edge follows real human Shoulder -> Elbow -> Wrist-Tip smoothly!
          if (u < 0.5) {
            const t = u * 2.0;
            b.lead.set(
              THREE.MathUtils.lerp(rootFrontX, el.x, t),
              THREE.MathUtils.lerp(rootFrontY, el.y, t),
              THREE.MathUtils.lerp(rootFrontZ, el.z, t)
            );
          } else {
            const t = (u - 0.5) * 2.0;
            b.lead.set(
              THREE.MathUtils.lerp(el.x, tipX, t),
              THREE.MathUtils.lerp(el.y, tipY, t),
              THREE.MathUtils.lerp(el.z, tipZ, t)
            );
          }

          // Trailing edge sweeps smoothly from outer hip/thigh to wrist gripper (curved airfoil planform!)
          const trailCurve = Math.pow(u, 0.85);
          const sweepSag = Math.sin(u * Math.PI) * 0.14 * inflate;
          b.trail.set(
            THREE.MathUtils.lerp(rootRearX, tipX, trailCurve),
            THREE.MathUtils.lerp(rootRearY, tipY - 0.015, trailCurve),
            THREE.MathUtils.lerp(rootRearZ, tipZ + 0.11, trailCurve) + sweepSag
          );

          // Pressurized 7-cell ram-air rib pillow modulation across span
          const cellWave = Math.abs(Math.sin(u * Math.PI * 7.0));
          const spanEnv = Math.sin(Math.pow(u, 0.72) * Math.PI * 0.94 + 0.08);
          const cellThick = maxThick * (0.45 + 0.55 * cellWave) * spanEnv;

          for (let r = 0; r < rows; r++) {
            const v = r / vSegs; // 0 = leading edge, 1 = trailing edge
            const px = THREE.MathUtils.lerp(b.lead.x, b.trail.x, v);
            const pyBase = THREE.MathUtils.lerp(b.lead.y, b.trail.y, v);
            const pz = THREE.MathUtils.lerp(b.lead.z, b.trail.z, v);

            // Airfoil camber + high-frequency trailing-edge flutter
            const chordEnv = Math.sin(Math.pow(v, 0.68) * Math.PI);
            const camber = chordEnv * 0.028 * inflate;
            const halfH = chordEnv * cellThick + 0.005;
            const flutter = v * v * Math.sin(timeSec * 38.0 + u * 18.0 + sideSign) * flutterAmp;

            const viTop = r * cols + c;
            const viBot = surfVerts + viTop;
            pos.setXYZ(viTop, px, pyBase + camber + halfH + flutter, pz);
            pos.setXYZ(viBot, px, pyBase + camber - halfH * 0.65 + flutter, pz);
          }
        }
        pos.needsUpdate = true;
        mesh.geometry.computeVertexNormals();
      };

      updateArmMesh(this.dynLeftWing, b.lSh, b.lEl, b.lHa, b.lHip, -1);
      updateArmMesh(this.dynRightWing, b.rSh, b.rEl, b.rHa, b.rHip, 1);
    }

    if (showTailWing) {
      ha.getBoneInBodySpace('LeftLeg', b.lKnee, true);
      ha.getBoneInBodySpace('LeftFoot', b.lFoot, true);
      ha.getBoneInBodySpace('RightLeg', b.rKnee, true);
      ha.getBoneInBodySpace('RightFoot', b.rFoot, true);

      const { uSegs, vSegs, surfVerts } = this.dynTailWing.userData;
      const cols = uSegs + 1;
      const rows = vSegs + 1;
      const pos = this.dynTailWing.geometry.attributes.position;
      const inflate = THREE.MathUtils.smoothstep(wOpen, 0.1, 1.0);

      for (let r = 0; r < rows; r++) {
        const v = r / vSegs; // 0 = pelvis/upper-thigh -> 1 = ankles (0.88 of shin, NEVER past boots!)
        const legT = v * 0.88;
        if (legT < 0.5) {
          const t = legT * 2.0;
          b.leftEdge.lerpVectors(b.lHip, b.lKnee, t);
          b.rightEdge.lerpVectors(b.rHip, b.rKnee, t);
        } else {
          const t = (legT - 0.5) * 2.0;
          b.leftEdge.lerpVectors(b.lKnee, b.lFoot, t);
          b.rightEdge.lerpVectors(b.rKnee, b.rFoot, t);
        }
        // Tuck wing edges slightly INSIDE the leg centerline so fabric merges seamlessly into the pants (ZERO air gap!)
        const spanEnv = Math.sin(v * Math.PI);
        for (let c = 0; c < cols; c++) {
          const u = c / uSegs; // 0 = left leg seam -> 1 = right leg seam
          const px = THREE.MathUtils.lerp(b.leftEdge.x, b.rightEdge.x, u);
          const py = THREE.MathUtils.lerp(b.leftEdge.y, b.rightEdge.y, u) - 0.01;
          const pz = THREE.MathUtils.lerp(b.leftEdge.z, b.rightEdge.z, u);

          const cellPuff = Math.abs(Math.sin(u * Math.PI * 5.0));
          const halfH = (0.008 + 0.030 * inflate * (0.4 + 0.6 * cellPuff) * (0.3 + 0.7 * spanEnv));
          const flutter = v * v * Math.sin(timeSec * 34.0 + u * 14.0) * flutterAmp * 0.8;

          const viTop = r * cols + c;
          const viBot = surfVerts + viTop;
          pos.setXYZ(viTop, px, py + halfH + flutter, pz);
          pos.setXYZ(viBot, px, py - halfH * 0.75 + flutter, pz);
        }
      }
      pos.needsUpdate = true;
      this.dynTailWing.geometry.computeVertexNormals();
    }
  }

  /**
   * Returns all chute / pilot-chute / bridle textures so renderer.initTexture() pre-uploads
   * them at boot & logo-load, completely eliminating the 1-second cold chute-deploy GPU freeze!
   */
  getWarmupTextures() {
    const out = [];
    const mats = [
      this.chuteTopMat,
      this.chuteBottomMat,
      this.pilotChuteMat,
      this.bridleMat,
      this.wingMat,
      this.tailWingMat,
    ];
    for (const m of mats) {
      if (!m) continue;
      if (m.map) out.push(m.map);
      if (m.emissiveMap) out.push(m.emissiveMap);
      if (m.normalMap) out.push(m.normalMap);
      if (m.roughnessMap) out.push(m.roughnessMap);
    }
    return out;
  }

  _buildParachute() {
    // CRITICAL USER REQUIREMENT #3:
    // True 3D 9-Cell Quilted IMPOSSIBLE® Ram-Air Parachute Canopy with HUGE, unmistakable, right-side-up
    // official IMPOSSIBLE® white horizontal split logo across the Navy #0D2856 & Royal Blue #2563EB canopy!
    this.chuteGroup = new THREE.Group();
    this.chuteGroup.visible = false;
    this.chuteGroup.position.set(0, 0.35, 0.1);

    const width = 8.4;
    const chord = 3.15;
    const archH = 1.12;
    const canopyY = 4.35;
    const canopyTilt = 0.28;

    const { topGeo, topMeta, bottomGeo, bottomMeta, mouthGeo, ribGeo, evalPoint } =
      buildRamAirCanopyGeometries(width, chord, archH, 9);

    this._canopyTopGeo = topGeo;
    this._canopyTopMeta = topMeta;
    this._canopyBottomGeo = bottomGeo;
    this._canopyBottomMeta = bottomMeta;
    this._canopyY = canopyY;
    this._canopyCosTilt = Math.cos(canopyTilt);
    this._canopySinTilt = Math.sin(canopyTilt);

    // Smooth canopy steering & flare animation state (zero per-frame allocations)
    this._chuteBankSmooth = 0;
    this._chuteFlareSmooth = 0;
    this._chuteDiveSmooth = 0;
    this._leftPullSmooth = 0;
    this._rightPullSmooth = 0;
    this._lastLeftBrake = -1;
    this._lastRightBrake = -1;
    this._tmpToggleL = new THREE.Vector3();
    this._tmpToggleR = new THREE.Vector3();

    const canopyPivot = new THREE.Group();
    canopyPivot.position.set(0, canopyY, 0);
    // Natural ~16 deg ram-air glide/flare pitch so the branded arched canopy faces the chase drone cleanly!
    canopyPivot.rotation.x = canopyTilt;

    const topSkin = new THREE.Mesh(topGeo, this.chuteTopMat);
    topSkin.castShadow = true;
    canopyPivot.add(topSkin);

    const bottomSkin = new THREE.Mesh(bottomGeo, this.chuteBottomMat);
    canopyPivot.add(bottomSkin);

    const mouthMat = new THREE.MeshStandardMaterial({
      color: 0x050d1f,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    canopyPivot.add(new THREE.Mesh(mouthGeo, mouthMat));

    const baffleMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    canopyPivot.add(new THREE.Mesh(ribGeo, baffleMat));

    // Sculpted White Wingtip Stabilizers
    const stabShape = new THREE.Shape();
    stabShape.moveTo(-chord * 0.42, 0.12);
    stabShape.lineTo(chord * 0.44, 0.08);
    stabShape.lineTo(chord * 0.30, -0.78);
    stabShape.lineTo(-chord * 0.32, -0.74);
    stabShape.closePath();
    const stabGeo = new THREE.ExtrudeGeometry(stabShape, { depth: 0.05, bevelEnabled: false });
    stabGeo.rotateY(Math.PI / 2);

    const leftStab = new THREE.Mesh(stabGeo, this.whiteMat);
    leftStab.position.set(-width * 0.5 - 0.02, -0.02, 0);
    leftStab.rotation.z = 0.22;
    canopyPivot.add(leftStab);

    const rightStab = new THREE.Mesh(stabGeo, this.whiteMat);
    rightStab.position.set(width * 0.5 - 0.03, -0.02, 0);
    rightStab.rotation.z = -0.22;
    canopyPivot.add(rightStab);

    // Top center cell bridle attachment loop & anchor (real BASE bridle attaches right here!)
    const apexPt = evalPoint(0.5, 0.48, true);
    this.canopyApexAnchor = new THREE.Object3D();
    this.canopyApexAnchor.position.set(apexPt[0], apexPt[1] + 0.02, apexPt[2]);
    const apexLoop = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12), this.metalMat);
    apexLoop.rotation.x = Math.PI * 0.5;
    this.canopyApexAnchor.add(apexLoop);
    canopyPivot.add(this.canopyApexAnchor);

    this.chuteGroup.add(canopyPivot);
    this.canopyPivot = canopyPivot;

    // 3D Split Front & Rear Nylon Harness Risers + Machined Brushed-Aluminum Rapid Links & Brake Guide Rings
    // Anchored cleanly to the human athlete's shoulder harness 3-rings (~x=±0.20, y=0.05) -> rapid links (x=±0.34, y=1.07)
    const riserGeo = new THREE.BoxGeometry(0.038, 1.06, 0.026);
    const linkGeo = new THREE.TorusGeometry(0.032, 0.009, 6, 12);
    const guideRingGeo = new THREE.TorusGeometry(0.024, 0.007, 6, 12);
    for (const s of [-1, 1]) {
      // Front riser (A/B lines + W front-riser swoop)
      const frontRiser = new THREE.Mesh(riserGeo, this.webbingMat);
      frontRiser.position.set(s * 0.27, 0.56, -0.07);
      frontRiser.rotation.z = -s * 0.14;
      frontRiser.rotation.x = -0.06;
      this.chuteGroup.add(frontRiser);

      const frontLink = new THREE.Mesh(linkGeo, this.metalMat);
      frontLink.position.set(s * 0.34, 1.07, -0.11);
      this.chuteGroup.add(frontLink);

      // Rear riser (C/D lines + steering brake guide ring)
      const rearRiser = new THREE.Mesh(riserGeo, this.webbingMat);
      rearRiser.position.set(s * 0.27, 0.56, 0.08);
      rearRiser.rotation.z = -s * 0.14;
      rearRiser.rotation.x = 0.06;
      this.chuteGroup.add(rearRiser);

      const rearLink = new THREE.Mesh(linkGeo, this.metalMat);
      rearLink.position.set(s * 0.34, 1.07, 0.12);
      this.chuteGroup.add(rearLink);

      // Rear-riser aluminum brake-line guide ring
      const guideRing = new THREE.Mesh(guideRingGeo, this.metalMat);
      guideRing.position.set(s * 0.35, 0.96, 0.15);
      guideRing.rotation.y = Math.PI * 0.5;
      this.chuteGroup.add(guideRing);
    }

    // Photoreal 3D IMPOSSIBLE® Steering Toggle Handles (Royal Blue #2563EB + Crisp White #FFFFFF grip tabs)
    const makeToggleHandle = () => {
      const tg = new THREE.Group();
      const loopMesh = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.017, 8, 16), this.blueMat);
      loopMesh.scale.set(0.82, 1.25, 0.85);
      tg.add(loopMesh);

      const gripBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.092, 6, 10), this.whiteMat);
      gripBar.rotation.z = Math.PI * 0.5;
      gripBar.position.set(0, -0.055, 0);
      tg.add(gripBar);

      const keepers = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.045, 0.036), this.webbingMat);
      keepers.position.set(0, 0.078, 0);
      tg.add(keepers);

      return tg;
    };
    this.leftToggle = makeToggleHandle();
    this.rightToggle = makeToggleHandle();
    this.leftToggle.position.set(-0.52, 0.68, 0.16);
    this.rightToggle.position.set(0.52, 0.68, 0.16);
    this.chuteGroup.add(this.leftToggle);
    this.chuteGroup.add(this.rightToggle);

    // Sleek tensioned suspension lines cascading from front/rear rapid links up to all 9 canopy cell seams
    const linePts = [];
    const anchorXs = [-3.9, -2.9, -1.9, -0.95, 0.95, 1.9, 2.9, 3.9];
    const anchorZs = [-0.98, -0.05, 0.88];
    const cosTilt = this._canopyCosTilt;
    const sinTilt = this._canopySinTilt;

    for (const ax of anchorXs) {
      const u = ax / (width * 0.5);
      const localY = (1 - u * u) * archH - 0.12;
      const riserX = ax < 0 ? -0.35 : 0.35;
      for (let zi = 0; zi < anchorZs.length; zi++) {
        const az = anchorZs[zi];
        const linkZ = zi === 0 ? -0.13 : 0.14;
        const wy = canopyY + (localY * cosTilt - az * sinTilt);
        const wz = localY * sinTilt + az * cosTilt;
        linePts.push(new THREE.Vector3(riserX, 1.08, linkZ));
        linePts.push(new THREE.Vector3(ax, wy, wz));
      }
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xe0ecff, transparent: true, opacity: 0.78 });
    this.chuteGroup.add(new THREE.LineSegments(lineGeo, lineMat));

    // Dynamic Steering Brake Cascade Lines (toggle handle -> rear-riser guide ring -> split -> 4 trailing-edge anchors per side!)
    this._brakeAnchorsL = [0.06, 0.17, 0.29, 0.42].map((u01) => {
      const p = evalPoint(u01, 0.96, false);
      const lw = THREE.MathUtils.smoothstep(0.58 - u01, 0, 0.45);
      const rw = THREE.MathUtils.smoothstep(u01 - 0.42, 0, 0.45);
      return { x: p[0], y: p[1], z: p[2], lw, rw, cw: Math.max(0, 1.0 - lw - rw) };
    });
    this._brakeAnchorsR = [0.58, 0.71, 0.83, 0.94].map((u01) => {
      const p = evalPoint(u01, 0.96, false);
      const lw = THREE.MathUtils.smoothstep(0.58 - u01, 0, 0.45);
      const rw = THREE.MathUtils.smoothstep(u01 - 0.42, 0, 0.45);
      return { x: p[0], y: p[1], z: p[2], lw, rw, cw: Math.max(0, 1.0 - lw - rw) };
    });

    // 2 sides * (1 lower toggle->ring + 1 ring->cascade + 4 cascade->trailing-edge) = 12 segments = 24 vertices
    const brakePositions = new Float32Array(24 * 3);
    this.brakeLineGeo = new THREE.BufferGeometry();
    this.brakeLineGeo.setAttribute('position', new THREE.BufferAttribute(brakePositions, 3));
    const brakeLineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 });
    this.brakeLines = new THREE.LineSegments(this.brakeLineGeo, brakeLineMat);
    this.brakeLines.frustumCulled = false;
    this.chuteGroup.add(this.brakeLines);
    this._updateBrakeCascadeLines(0, 0);

    this.root.add(this.chuteGroup);

    // AUTHENTIC 3-STAGE BASE PARACHUTE DEPLOYMENT:
    // 42" Octagonal Vented BASE Pilot Chute + 4 Shroud Lines + Taut 9-ft (2.75m) Braided White/Royal-Blue Bridle!
    this._buildPilotChuteSystem();
  }

  _buildPilotChuteSystem() {
    this.pilotChuteRig = new THREE.Group();
    this.pilotChuteRig.visible = false;

    // 1. Dynamic 9-ft (2.75m) braided White (#FFFFFF) / Royal Blue (#2563EB) tubular bridle mesh
    const bridleBuilt = buildDynamicBridleGeometry(12, 6);
    this._bridleGeo = bridleBuilt.geo;
    this._bridleSegs = bridleBuilt.segs;
    this._bridleRadial = bridleBuilt.radial;

    const bridleTex = createBridleWeaveTexture();
    this.bridleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bridleTex,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.78,
    });
    this.bridleMesh = new THREE.Mesh(this._bridleGeo, this.bridleMat);
    this.bridleMesh.frustumCulled = false;
    this.pilotChuteRig.add(this.bridleMesh);

    // 2. Sculpted 42" (1.07m) Octagonal White/Royal-Blue Vented BASE Pilot Chute + 4 Short Shroud Lines
    this.pilotChuteGroup = new THREE.Group();
    const { domeGeo, shroudGeo } = buildPilotChuteGeometries(0.535, 0.34, 0.56);

    const pcTex = createPilotChuteTexture();
    this.pilotChuteMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: pcTex,
      roughness: 0.44,
      metalness: 0.03,
      sheen: 0.58,
      sheenRoughness: 0.38,
      sheenColor: new THREE.Color(0xffffff),
      emissive: 0x0d2856,
      emissiveIntensity: 0.10,
      side: THREE.DoubleSide,
      envMapIntensity: 0.85,
    });

    const pcDome = new THREE.Mesh(domeGeo, this.pilotChuteMat);
    pcDome.castShadow = true;
    this.pilotChuteGroup.add(pcDome);

    // Authentic porous dark-grey lower vented mesh skirt band beneath the octagonal canopy
    const pcVentMeshMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e24,
      roughness: 0.88,
      metalness: 0.04,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    });
    const pcSkirtMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.515, 0.455, 0.115, 8, 1, true),
      pcVentMeshMat
    );
    pcSkirtMesh.position.set(0, 0.51, 0);
    this.pilotChuteGroup.add(pcSkirtMesh);

    // Top apex vent mesh screen + crossed white load tapes + ergonomic Navy/Royal-Blue throw handle
    const apexMeshDisc = new THREE.Mesh(new THREE.CircleGeometry(0.118, 8), pcVentMeshMat);
    apexMeshDisc.rotation.x = -Math.PI * 0.5;
    apexMeshDisc.position.set(0, 0.896, 0);
    this.pilotChuteGroup.add(apexMeshDisc);

    for (let k = 0; k < 2; k++) {
      const ventTape = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.022), this.whiteMat);
      ventTape.position.set(0, 0.902, 0);
      ventTape.rotation.y = k * (Math.PI * 0.5);
      this.pilotChuteGroup.add(ventTape);
    }

    const pcHandle = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.088, 6, 8), this.blueMat);
    pcHandle.rotation.z = Math.PI * 0.5;
    pcHandle.position.set(0, 0.935, 0);
    this.pilotChuteGroup.add(pcHandle);

    // 4 short taut shroud lines converging to brushed-aluminum swivel attachment ring at local (0,0,0)
    const shroudMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7ff,
      roughness: 0.48,
      metalness: 0.08,
    });
    const pcShrouds = new THREE.Mesh(shroudGeo, shroudMat);
    this.pilotChuteGroup.add(pcShrouds);

    const pcSwivel = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 6, 12), this.metalMat);
    pcSwivel.rotation.y = Math.PI * 0.5;
    this.pilotChuteGroup.add(pcSwivel);

    this.pilotChuteRig.add(this.pilotChuteGroup);
    this.root.add(this.pilotChuteRig);

    // Zero-allocation scratch vectors for live 9-ft bridle + 42" pilot chute kinematics
    this._pcUp = new THREE.Vector3(0, 1, 0);
    this._tmpRigAnchor = new THREE.Vector3();
    this._tmpCanopyApex = new THREE.Vector3();
    this._bridleStart = new THREE.Vector3();
    this._bridleEnd = new THREE.Vector3();
    this._bridleDir = new THREE.Vector3();
    this._bridlePerpA = new THREE.Vector3();
    this._bridlePerpB = new THREE.Vector3();
    this._bridlePt = new THREE.Vector3();
    this._bridlePullDir = new THREE.Vector3();

    // Smooth BASE Trick Mode limb & posture interpolation state
    this._basePoseInit = false;
    this._basePitchSmooth = 0;
    this._baseArmLY = 0;
    this._baseArmRY = 0;
    this._baseArmLZ = 0;
    this._baseArmRZ = 0;
    this._baseLegLX = 0;
    this._baseLegRX = 0;
    this._baseKneeLX = 0;
    this._baseKneeRX = 0;
    this._baseLegClose = 0;
  }

  /**
   * Updates the 9-ft (2.75m) braided White/Royal-Blue bridle mesh and 42" octagonal vented
   * BASE pilot chute across the 3 real-world deployment stages (zero per-frame heap allocations).
   */
  _updatePilotChuteAndBridle(deployT, timeSec) {
    const t = THREE.MathUtils.clamp(deployT, 0, 1);

    // Resolve live dorsal pack anchor & canopy top-center cell apex in this.root local space
    this.rigBridleAnchor.getWorldPosition(this._tmpRigAnchor);
    this.root.worldToLocal(this._tmpRigAnchor);
    this.canopyApexAnchor.getWorldPosition(this._tmpCanopyApex);
    this.root.worldToLocal(this._tmpCanopyApex);

    // Bridle starts attached inside the back BASE rig during Stage 1, then locks cleanly to
    // the top center cell of the extracting canopy during Stage 2 & Stage 3!
    const apexBlend = THREE.MathUtils.smoothstep(t, 0.22, 0.42);
    this._bridleStart.lerpVectors(this._tmpRigAnchor, this._tmpCanopyApex, apexBlend);

    let bridleLen = 2.75; // Real 9-ft BASE bridle (2.75m)
    let dirX = 0;
    let dirY = 0.78;
    let dirZ = 0.62;
    let sagAmt = 0.02;
    let waveAmt = 0.015;
    let pcRadialScale = 1.0;
    let pcAxialScale = 1.0;

    if (t < 0.34) {
      // STAGE 1 (0.00..0.34): Pilot Chute Pitch & 9-ft Bridle Extraction
      const s1 = t / 0.34;
      const extEase = THREE.MathUtils.smoothstep(s1, 0, 0.94);
      bridleLen = THREE.MathUtils.lerp(0.10, 2.75, extEase);
      // Launches slightly right-aft from hip pouch, then snaps cleanly behind/above the back rig
      dirX = 0.20 * (1.0 - s1);
      dirY = THREE.MathUtils.lerp(0.50, 0.78, s1);
      dirZ = THREE.MathUtils.lerp(0.84, 0.62, s1);
      sagAmt = 0.015;
      waveAmt = 0.025 * (1.0 - s1 * 0.5);

      const inflate = THREE.MathUtils.smoothstep(s1, 0.03, 0.42);
      const pop = s1 > 0.12 && s1 < 0.62 ? Math.sin(((s1 - 0.12) / 0.50) * Math.PI) * 0.12 : 0;
      pcRadialScale = THREE.MathUtils.lerp(0.28, 1.0, inflate) + pop;
      pcAxialScale = THREE.MathUtils.lerp(0.45, 1.0, inflate);
    } else if (t < 0.68) {
      // STAGE 2 (0.34..0.68): Line Stretch & Snatch — Pilot chute trails tautly above canopy center cell
      const s2 = (t - 0.34) / 0.34;
      const s2Ease = THREE.MathUtils.smoothstep(s2, 0, 1);
      bridleLen = 2.75;
      dirX = Math.sin(timeSec * 6.5) * 0.03 * (1.0 - s2Ease * 0.4);
      dirY = THREE.MathUtils.lerp(0.78, 0.88, s2Ease);
      dirZ = THREE.MathUtils.lerp(0.62, 0.47, s2Ease);
      sagAmt = 0.02;
      waveAmt = 0.018;
      pcRadialScale = 1.02 + Math.sin(s2 * Math.PI) * 0.04;
      pcAxialScale = 1.0;
    } else {
      // STAGE 3 (0.68..1.00): 9-Cell Ram-Air Pressurization Bloom -> Pilot chute trails deflated behind trailing edge
      const s3 = (t - 0.68) / 0.32;
      const s3Ease = THREE.MathUtils.smoothstep(s3, 0, 1);
      bridleLen = 2.75;
      const floatSwayX = Math.sin(timeSec * 2.35) * 0.15 * s3Ease;
      const floatSwayY = Math.sin(timeSec * 3.25 + 1.1) * 0.08 * s3Ease;
      dirX = floatSwayX;
      dirY = THREE.MathUtils.lerp(0.88, 0.15, s3Ease) + floatSwayY;
      dirZ = THREE.MathUtils.lerp(0.47, 0.99, s3Ease);
      sagAmt = THREE.MathUtils.lerp(0.02, 0.24, s3Ease);
      waveAmt = THREE.MathUtils.lerp(0.018, 0.055, s3Ease);
      // Calmly deflated / softly breathing trailing cup behind canopy trailing edge
      pcRadialScale = THREE.MathUtils.lerp(1.0, 0.68, s3Ease) + Math.sin(timeSec * 5.2) * 0.028 * s3Ease;
      pcAxialScale = THREE.MathUtils.lerp(1.0, 1.18, s3Ease);
    }

    this._bridleDir.set(dirX, dirY, dirZ).normalize();
    this._bridleEnd.copy(this._bridleStart).addScaledVector(this._bridleDir, bridleLen);

    // Build orthonormal basis around bridle axis to skin the 12-segment braided tubular bridle in-place
    if (Math.abs(this._bridleDir.y) < 0.94) {
      this._bridlePerpA.crossVectors(this._bridleDir, this._pcUp).normalize();
    } else {
      this._bridlePerpA.set(1, 0, 0);
    }
    this._bridlePerpB.crossVectors(this._bridleDir, this._bridlePerpA).normalize();

    const posAttr = this._bridleGeo.attributes.position;
    const normAttr = this._bridleGeo.attributes.normal;
    const posArr = posAttr.array;
    const normArr = normAttr.array;
    const segs = this._bridleSegs;
    const radial = this._bridleRadial;
    const ringVerts = radial + 1;
    const tubeRadius = 0.0155;

    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const archEnv = Math.sin(f * Math.PI);
      const waveX = Math.sin(f * 7.5 - timeSec * 12.0) * waveAmt * archEnv;
      const waveY = -sagAmt * archEnv + Math.cos(f * 6.0 - timeSec * 9.5) * waveAmt * 0.5 * archEnv;

      this._bridlePt.lerpVectors(this._bridleStart, this._bridleEnd, f);
      this._bridlePt.x += this._bridlePerpA.x * waveX;
      this._bridlePt.y += waveY;
      this._bridlePt.z += this._bridlePerpA.z * waveX;

      for (let j = 0; j <= radial; j++) {
        const ang = (j / radial) * Math.PI * 2.0;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const nx = this._bridlePerpA.x * ca + this._bridlePerpB.x * sa;
        const ny = this._bridlePerpA.y * ca + this._bridlePerpB.y * sa;
        const nz = this._bridlePerpA.z * ca + this._bridlePerpB.z * sa;
        const v3 = (i * ringVerts + j) * 3;
        posArr[v3 + 0] = this._bridlePt.x + nx * tubeRadius;
        posArr[v3 + 1] = this._bridlePt.y + ny * tubeRadius;
        posArr[v3 + 2] = this._bridlePt.z + nz * tubeRadius;
        normArr[v3 + 0] = nx;
        normArr[v3 + 1] = ny;
        normArr[v3 + 2] = nz;
      }
    }
    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;

    // Position & align 42" Pilot Chute swivel right on bridleEnd, pointing cleanly into the wake
    this.pilotChuteGroup.position.copy(this._bridleEnd);
    this._bridlePullDir.copy(this._bridleDir);
    if (t >= 0.68) {
      const s3 = (t - 0.68) / 0.32;
      this._bridlePullDir.y += Math.sin(timeSec * 4.4) * 0.08 * s3;
      this._bridlePullDir.x += Math.cos(timeSec * 3.6) * 0.06 * s3;
      this._bridlePullDir.normalize();
    }
    this.pilotChuteGroup.quaternion.setFromUnitVectors(this._pcUp, this._bridlePullDir);
    this.pilotChuteGroup.scale.set(pcRadialScale, pcAxialScale, pcRadialScale);
  }

  /**
   * Dynamically cups the 9-cell canopy trailing edge downward on asymmetric A/D toggle turns
   * and full symmetrical S/SPACE landing flares (zero per-frame heap allocations).
   */
  _updateCanopyTrailingEdge(leftBrake, rightBrake) {
    if (
      Math.abs(leftBrake - this._lastLeftBrake) < 0.004 &&
      Math.abs(rightBrake - this._lastRightBrake) < 0.004
    ) {
      return;
    }
    this._lastLeftBrake = leftBrake;
    this._lastRightBrake = rightBrake;

    const symBrake = Math.min(leftBrake, rightBrake);
    const applyToSkin = (geo, meta) => {
      const posAttr = geo.attributes.position;
      const arr = posAttr.array;
      const rest = meta.restPos;
      const teW = meta.teWeights;
      const lW = meta.leftWeights;
      const rW = meta.rightWeights;
      const cW = meta.centerWeights;
      const count = teW.length;

      for (let i = 0; i < count; i++) {
        const te = teW[i];
        const i3 = i * 3;
        if (te <= 0) continue;
        const defl = te * (leftBrake * lW[i] + rightBrake * rW[i] + symBrake * cW[i]);
        arr[i3 + 1] = rest[i3 + 1] - defl * 0.56;
        arr[i3 + 2] = rest[i3 + 2] - defl * 0.24;
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    };

    applyToSkin(this._canopyTopGeo, this._canopyTopMeta);
    applyToSkin(this._canopyBottomGeo, this._canopyBottomMeta);
  }

  /**
   * Updates the 12 live steering brake cascade line segments from left/right toggle handles
   * through the rear-riser guide rings up to the live-deforming canopy trailing edge.
   */
  _updateBrakeCascadeLines(leftBrake, rightBrake) {
    const posAttr = this.brakeLineGeo.attributes.position;
    const arr = posAttr.array;
    const cosTilt = this._canopyCosTilt;
    const sinTilt = this._canopySinTilt;
    const canopyY = this._canopyY;
    const symBrake = Math.min(leftBrake, rightBrake);
    const teFactor = Math.pow((0.96 - 0.52) / 0.48, 1.75);

    let ptr = 0;
    const pushSeg = (ax, ay, az, bx, by, bz) => {
      arr[ptr++] = ax; arr[ptr++] = ay; arr[ptr++] = az;
      arr[ptr++] = bx; arr[ptr++] = by; arr[ptr++] = bz;
    };

    const writeSide = (side, togglePos, anchors, brakeAmt) => {
      const ringX = side * 0.37;
      const ringY = 0.96;
      const ringZ = 0.17;
      const splitX = side * 1.42;
      const splitY = 2.72 - brakeAmt * 0.28;
      const splitZ = 0.86 + brakeAmt * 0.08;

      // 1. Hand toggle handle -> rear-riser guide ring
      pushSeg(togglePos.x, togglePos.y + 0.08, togglePos.z, ringX, ringY, ringZ);
      // 2. Guide ring -> upper brake cascade split
      pushSeg(ringX, ringY, ringZ, splitX, splitY, splitZ);
      // 3. Cascade split -> 4 trailing-edge anchors on the 9-cell canopy
      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i];
        const defl = teFactor * (leftBrake * a.lw + rightBrake * a.rw + symBrake * a.cw);
        const ly = a.y - defl * 0.56;
        const lz = a.z - defl * 0.24;
        const wy = canopyY + (ly * cosTilt - lz * sinTilt);
        const wz = ly * sinTilt + lz * cosTilt;
        pushSeg(splitX, splitY, splitZ, a.x, wy, wz);
      }
    };

    writeSide(-1, this.leftToggle.position, this._brakeAnchorsL, leftBrake);
    writeSide(1, this.rightToggle.position, this._brakeAnchorsR, rightBrake);
    posAttr.needsUpdate = true;
  }

  _buildContrails() {
    // Dual-core volumetric swirling vortex vapor ribbons (horizontal + vertical crossed planes in 1 draw call!)
    this.trailLength = 40;
    const makeTrail = () => {
      const vertCount = this.trailLength * 4;
      const positions = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const indices = [];

      for (let i = 0; i < this.trailLength; i++) {
        const u = i / (this.trailLength - 1);
        const base = i * 4;
        uvs[(base + 0) * 2] = u;
        uvs[(base + 0) * 2 + 1] = 0;
        uvs[(base + 1) * 2] = u;
        uvs[(base + 1) * 2 + 1] = 1;
        uvs[(base + 2) * 2] = u;
        uvs[(base + 2) * 2 + 1] = 0;
        uvs[(base + 3) * 2] = u;
        uvs[(base + 3) * 2 + 1] = 1;
      }

      for (let i = 0; i < this.trailLength - 1; i++) {
        const b0 = i * 4;
        const b1 = (i + 1) * 4;
        indices.push(b0, b0 + 1, b1, b0 + 1, b1 + 1, b1);
        indices.push(b0 + 2, b0 + 3, b1 + 2, b0 + 3, b1 + 3, b1 + 2);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.18 },
          uCoreColor: { value: new THREE.Color(0xffffff) },
          uEdgeColor: { value: new THREE.Color(0xdbeafe) },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uOpacity;
          uniform vec3 uCoreColor;
          uniform vec3 uEdgeColor;
          varying vec2 vUv;

          void main() {
            // Delicate gossamer wingtip condensation vapor with soft feathered cross-section (zero sharp X-fins!)
            float dist = abs(vUv.y * 2.0 - 1.0);
            float edgeFeather = pow(max(0.0, sin(clamp(vUv.y, 0.0, 1.0) * 3.14159)), 2.2);
            float tightCore = exp(-dist * dist * 10.5) * (1.0 - smoothstep(0.10, 0.72, vUv.x));
            float midCore   = exp(-dist * dist * 4.2);
            float outerMist = exp(-dist * dist * 1.8);

            // Soft multi-octave aerodynamic vortex wisps downstream
            float flow = vUv.x * 16.0 - uTime * 11.0;
            float swirl1 = sin(flow + vUv.y * 8.0) * 0.5 + 0.5;
            float swirl2 = sin(flow * 1.87 - vUv.y * 12.0 + 2.1) * 0.5 + 0.5;
            float swirl3 = cos(flow * 2.7 + vUv.y * 6.0) * 0.5 + 0.5;
            float wisps = mix(0.85, 0.42 + 0.58 * (swirl1 * 0.5 + swirl2 * 0.32 + swirl3 * 0.18), smoothstep(0.06, 0.55, vUv.x));

            float headFade = smoothstep(0.0, 0.16, vUv.x);
            float tailFade = pow(1.0 - vUv.x, 2.2);

            float density = (tightCore * 0.48 + midCore * 0.34 + outerMist * 0.18) * wisps * edgeFeather;
            float alpha = density * headFade * tailFade * uOpacity;
            vec3 col = mix(uEdgeColor, uCoreColor, clamp(tightCore + midCore * 0.65, 0.0, 1.0));
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.26));
          }
        `,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      return { mesh, history: [], mat };
    };

    this.leftTrail = makeTrail();
    this.rightTrail = makeTrail();
    this._tmpTipL = new THREE.Vector3();
    this._tmpTipR = new THREE.Vector3();
    this._tmpRight = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3();
  }

  _buildGoProRig() {
    // Photoreal 1st-Person GoPro Helmet POV Peripheral Rig (modeled directly on ref_lauterbrunnen_1p!):
    // Organic wind-creased Navy ripstop sleeves, crisp 3D white leading-edge zipper strip + silver teeth
    // + metallic slider/pull tab, pressurized quilted arm-wing flaps, and sculpted rounded tactical gloves!
    const rig = new THREE.Group();

    const makeSide = (side) => {
      const g = new THREE.Group();

      // Local forearm coordinate frame: origin at wrist, +Y runs outward-downward along forearm toward bottom corner
      const armFrame = new THREE.Group();
      armFrame.position.set(side * 0.56, -0.38, -0.82);
      // Angle forearm cleanly from lower-left / lower-right frame corners inward-upward like ref_lauterbrunnen_1p!
      armFrame.rotation.set(-0.24, -side * 0.22, -side * 1.82);

      // 1. Open-ended tapered ripstop forearm sleeve with subtle organic wind-pressurized folds (ZERO flat end-cap!)
      const sleeveGeo = new THREE.CylinderGeometry(0.132, 0.068, 0.76, 22, 16, true);
      const sp = sleeveGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const vx = sp.getX(i);
        const vy = sp.getY(i);
        const vz = sp.getZ(i);
        const theta = Math.atan2(vz, vx);
        const fold = (Math.sin(vy * 22.0 + theta * 2.0) * 0.0045 + Math.cos(vy * 37.0 - theta * 3.0) * 0.0025);
        const r = Math.hypot(vx, vz) || 1;
        sp.setX(i, vx + (vx / r) * fold);
        sp.setZ(i, vz + (vz / r) * fold);
      }
      sleeveGeo.computeVertexNormals();
      const sleeve = new THREE.Mesh(sleeveGeo, this.goproSleeveMat);
      sleeve.position.set(0, 0.36, 0);
      armFrame.add(sleeve);

      // 2. Crisp 3D White Leading-Edge Zipper Panel + Metallic Silver Zipper Track facing GoPro lens!
      const stripLen = 0.72;
      const whiteTrack = new THREE.Mesh(new THREE.BoxGeometry(0.044, stripLen, 0.012), this.whiteMat);
      whiteTrack.position.set(0, 0.36, 0.102);
      whiteTrack.rotation.x = 0.082; // Follows sleeve taper cleanly!
      armFrame.add(whiteTrack);

      const blueEdge = new THREE.Mesh(new THREE.BoxGeometry(0.052, stripLen, 0.007), this.blueMat);
      blueEdge.position.set(0, 0.36, 0.098);
      blueEdge.rotation.x = 0.082;
      armFrame.add(blueEdge);

      const zipTrack = new THREE.Mesh(new THREE.BoxGeometry(0.012, stripLen - 0.02, 0.015), this.metalMat);
      zipTrack.position.set(0, 0.36, 0.104);
      zipTrack.rotation.x = 0.082;
      armFrame.add(zipTrack);

      // Brushed-aluminum zipper slider + pull tab right at the wrist cuff
      const zipSlider = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.036, 0.022), this.metalMat);
      zipSlider.position.set(0, 0.022, 0.078);
      armFrame.add(zipSlider);

      // 3. Pressurized Navy quilted arm-wing fabric hanging cleanly downward (+side*X) beneath forearm
      const flapShape = new THREE.Shape();
      if (side > 0) {
        flapShape.moveTo(0.0, 0.04);
        flapShape.lineTo(0.24, 0.08);
        flapShape.lineTo(0.38, 0.70);
        flapShape.lineTo(0.0, 0.74);
      } else {
        flapShape.moveTo(0.0, 0.04);
        flapShape.lineTo(0.0, 0.74);
        flapShape.lineTo(-0.38, 0.70);
        flapShape.lineTo(-0.24, 0.08);
      }
      flapShape.closePath();
      const flapGeo = new THREE.ExtrudeGeometry(flapShape, { depth: 0.016, bevelEnabled: false });
      const flap = new THREE.Mesh(flapGeo, this.wingMat);
      flap.position.set(0, 0.0, -0.008);
      armFrame.add(flap);
      g.wingFlap = flap;

      // 4. Flush Tapered Wrist Cuff & Velcro Strap (smooth transition from sleeve into glove!)
      const cuffMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.075, 16), this.gloveMat);
      cuffMesh.position.set(0, -0.015, 0);
      armFrame.add(cuffMesh);

      const cuffTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.072, 0.014, 16), this.blueMat);
      cuffTrim.position.set(0, 0.018, 0);
      armFrame.add(cuffTrim);

      const cuffBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.016), this.metalMat);
      cuffBuckle.position.set(0, -0.012, 0.068);
      armFrame.add(cuffBuckle);

      // 5. Organically Sculpted Rounded Tactical Glove (ZERO boxy corners!)
      const gloveGroup = new THREE.Group();
      gloveGroup.position.set(0, -0.085, -0.005);
      gloveGroup.rotation.set(0.18, 0, side * 0.12);

      // Rounded ergonomic metacarpal hand/fist body
      const handGeo = new THREE.SphereGeometry(0.074, 16, 14);
      handGeo.scale(0.95, 1.18, 0.72);
      const handMesh = new THREE.Mesh(handGeo, this.gloveMat);
      gloveGroup.add(handMesh);

      // Beveled woven carbon-fiber molded knuckle armor shell across dorsal knuckles
      const knuckleGeo = new THREE.CapsuleGeometry(0.022, 0.078, 6, 12);
      knuckleGeo.rotateZ(Math.PI / 2);
      const knuckle = new THREE.Mesh(knuckleGeo, this.knuckleMat);
      knuckle.position.set(0, -0.042, 0.038);
      gloveGroup.add(knuckle);

      // 4 articulated curled fingers (proximal + curved distal tip) gripping the wingtip handle
      const fingerProxGeo = new THREE.CapsuleGeometry(0.016, 0.042, 6, 8);
      const fingerTipGeo = new THREE.CapsuleGeometry(0.014, 0.034, 6, 8);
      for (let f = 0; f < 4; f++) {
        const fx = -0.042 + f * 0.028;
        const fz = 0.012 + (f === 1 || f === 2 ? 0.008 : 0.0);
        const prox = new THREE.Mesh(fingerProxGeo, this.gloveMat);
        prox.position.set(fx, -0.076, fz);
        prox.rotation.x = 0.55;
        gloveGroup.add(prox);

        const tip = new THREE.Mesh(fingerTipGeo, this.gloveMat);
        tip.position.set(fx, -0.098, fz - 0.026);
        tip.rotation.x = 1.45;
        gloveGroup.add(tip);
      }

      // Sculpted anatomical thumb curled across inner top edge
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.056, 6, 8), this.gloveMat);
      thumb.position.set(-side * 0.052, -0.048, 0.028);
      thumb.rotation.set(0.45, 0, -side * 0.65);
      gloveGroup.add(thumb);

      // Subtle wingtip gripper fabric thumb-loop beneath wrist
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.006, 6, 12), this.webbingMat);
      loop.position.set(side * 0.03, 0.025, -0.055);
      loop.rotation.x = Math.PI * 0.4;
      gloveGroup.add(loop);

      armFrame.add(gloveGroup);
      g.add(armFrame);
      return g;
    };

    rig.left = makeSide(-1);
    rig.right = makeSide(1);
    rig.add(rig.left);
    rig.add(rig.right);
    rig.visible = false;
    return rig;
  }

  resetTrails(pos) {
    this.leftTrail.history.length = 0;
    this.rightTrail.history.length = 0;
    const zero = (trail) => {
      const posAttr = trail.mesh.geometry.attributes.position;
      for (let i = 0; i < this.trailLength * 4; i++) {
        posAttr.setXYZ(i, pos.x, pos.y, pos.z);
      }
      posAttr.needsUpdate = true;
    };
    zero(this.leftTrail);
    zero(this.rightTrail);
  }

  update(dt, physics, timeSec, isFirstPerson) {
    const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
    this.root.position.copy(physics.position);

    // Smooth orientation: Euler YXZ (yaw, pitch, roll)
    this.root.rotation.order = 'YXZ';
    this.root.rotation.y = physics.yaw;
    this.root.rotation.x = physics.pitch;
    this.root.rotation.z = -physics.roll;

    // Optional BASE Trick Mode & Rope-Swing fields (default 0 / false so regular Wingsuit mode is 100% untouched!)
    const isBaseMode = Boolean(physics.isBaseMode);
    const trickRotX = physics.trickRotX || 0;
    const trickRotY = physics.trickRotY || 0;
    const trickRotZ = physics.trickRotZ || 0;
    const runExitStride = physics.runExitStride || 0;
    const hasRunStride = runExitStride > 0.001;
    let trickPose = physics.trickPose || '';
    if (!trickPose && isBaseMode) {
      if (physics.ropeSwingPose) trickPose = 'rope';
      else if (hasRunStride) trickPose = 'run';
    }

    // BASE Jumpsuit toggle: hide legacy rigid wingsuit meshes permanently once rigged humanAthlete is loaded!
    const hasHuman = Boolean(this.humanAthlete?.ready);
    if (this.leftArmWing) this.leftArmWing.visible = !hasHuman;
    if (this.rightArmWing) this.rightArmWing.visible = !hasHuman;
    if (this.leftArmWing.wingFabric) this.leftArmWing.wingFabric.visible = !hasHuman && !isBaseMode;
    if (this.rightArmWing.wingFabric) this.rightArmWing.wingFabric.visible = !hasHuman && !isBaseMode;
    this.tailWing.visible = !hasHuman && !isBaseMode;
    if (this.goproRig.left.wingFlap) this.goproRig.left.wingFlap.visible = !isBaseMode;
    if (this.goproRig.right.wingFlap) this.goproRig.right.wingFlap.visible = !isBaseMode;
    if (this.pcPouch) this.pcPouch.visible = !physics.chuteOpen;

    // Authentic 3-stage deployment timing:
    //   0.00..0.34: Pilot chute pitch & 9-ft bridle extraction
    //   0.34..0.68: Line stretch & snatch (jumper swings cleanly RIGHT-SIDE-UP!)
    //   0.68..1.00: 9-cell ram-air pressurization bloom
    const deployT = physics.chuteOpen ? THREE.MathUtils.clamp(physics.chuteDeployT || 0, 0, 1) : 0;
    const uprightT = physics.chuteOpen ? THREE.MathUtils.smoothstep(deployT, 0.22, 0.72) : 0;
    const snatchPhase = physics.chuteOpen ? THREE.MathUtils.clamp((deployT - 0.24) / 0.76, 0, 1) : 0;
    const snatchSwing = physics.chuteOpen ? Math.sin(snatchPhase * Math.PI) * 0.25 : 0;

    // Smooth canopy steering, flare & front-riser dive inputs (works live + in Replay / setPose!)
    let targetBank = 0;
    let targetFlare = 0;
    let targetDive = 0;
    if (physics.chuteOpen) {
      targetBank = Math.abs(physics.bankInput || 0) > 0.01
        ? THREE.MathUtils.clamp(physics.bankInput, -1, 1)
        : THREE.MathUtils.clamp((physics.roll || 0) / 0.44, -1, 1);
      const explicitFlare = Math.max(physics.flareActive || 0, physics.flareInput || 0);
      const speedFlare = deployT > 0.65
        ? THREE.MathUtils.clamp((15.0 - (physics.speed || 18.5)) / 9.5, 0, 1)
        : 0;
      const pitchFlare = THREE.MathUtils.clamp(((physics.pitch || 0) - 0.0) / 0.11, 0, 1);
      targetFlare = THREE.MathUtils.clamp(Math.max(explicitFlare, speedFlare * 0.85, pitchFlare * 0.85), 0, 1);

      const explicitDive = physics.diveActive || 0;
      const pitchDive = THREE.MathUtils.clamp((-(physics.pitch || 0) - 0.09) / 0.11, 0, 1);
      const speedDive = deployT > 0.75
        ? THREE.MathUtils.clamp(((physics.speed || 18.5) - 20.5) / 7.0, 0, 1)
        : 0;
      targetDive = THREE.MathUtils.clamp(Math.max(explicitDive, pitchDive * 0.85, speedDive * 0.85), 0, 1) * (1 - targetFlare * 0.8);
    }

    const ctrlLerp = Math.min(1, safeDt * 10.0);
    this._chuteBankSmooth += (targetBank - this._chuteBankSmooth) * ctrlLerp;
    this._chuteFlareSmooth += (targetFlare - this._chuteFlareSmooth) * ctrlLerp;
    this._chuteDiveSmooth += (targetDive - this._chuteDiveSmooth) * ctrlLerp;

    const targetLeftPull = physics.chuteOpen
      ? THREE.MathUtils.clamp(Math.max(0, -this._chuteBankSmooth) * 0.88 + this._chuteFlareSmooth, 0, 1)
      : 0;
    const targetRightPull = physics.chuteOpen
      ? THREE.MathUtils.clamp(Math.max(0, this._chuteBankSmooth) * 0.88 + this._chuteFlareSmooth, 0, 1)
      : 0;
    this._leftPullSmooth += (targetLeftPull - this._leftPullSmooth) * Math.min(1, safeDt * 12.0);
    this._rightPullSmooth += (targetRightPull - this._rightPullSmooth) * Math.min(1, safeDt * 12.0);

    // Cliff-Edge Sprint + Leap + [SPACE] Wing-Open launch sequence (defaults to 'FLYING' / wingOpenT=1!)
    const launchPhase = physics.launchPhase || 'FLYING';
    const wingOpenT = physics.wingOpenT !== undefined ? THREE.MathUtils.clamp(physics.wingOpenT, 0, 1) : 1;
    const isGroundLaunch = !physics.chuteOpen && (launchPhase === 'READY' || launchPhase === 'SPRINT');
    const isFreefall = !physics.chuteOpen && launchPhase === 'FREEFALL';

    if (this._sprintAge === undefined) this._sprintAge = 0;
    if (launchPhase === 'READY') {
      this._sprintAge = 0;
      this._freefallAge = 0;
    } else if (launchPhase === 'SPRINT') {
      this._sprintAge += safeDt;
      this._freefallAge = 0;
    } else if (isFreefall) {
      this._freefallAge += safeDt;
    } else if (launchPhase === 'FLYING' && wingOpenT >= 0.99) {
      this._sprintAge = 0;
      this._freefallAge = 0;
    }

    // Wingsuit arm-wing tuck/flare vs live canopy toggle steering (A/D individual toggle pull, S/SPACE double-arm flare!)
    const speedRatio = Math.max(0.4, (physics.speed || 45) / 60);
    const flutter = Math.sin(timeSec * 40) * 0.022 * speedRatio * (1 - uprightT * 0.85);
    const tuckSweep = (physics.tuck || 0) * 0.38 * (1 - uprightT);
    const flareSpread = (physics.flare || 0) * 0.16 * (1 - uprightT);

    const wsLeftY = -tuckSweep + flareSpread;
    const wsRightY = tuckSweep - flareSpread;
    const wsLeftZ = flutter + (physics.roll || 0) * 0.08;
    const wsRightZ = -flutter + (physics.roll || 0) * 0.08;

    const canopyNeutralY = -0.84 - this._chuteDiveSmooth * 0.12;
    const canopyPullY = 0.08 + this._chuteFlareSmooth * 0.10;
    const canopyNeutralZ = -0.10 + this._chuteDiveSmooth * 0.16;
    const canopyPullZ = 0.18;

    const chLeftY = THREE.MathUtils.lerp(canopyNeutralY, canopyPullY, this._leftPullSmooth);
    const chRightY = -THREE.MathUtils.lerp(canopyNeutralY, canopyPullY, this._rightPullSmooth);
    const chLeftZ = THREE.MathUtils.lerp(canopyNeutralZ, canopyPullZ, this._leftPullSmooth) + flutter;
    const chRightZ = -THREE.MathUtils.lerp(canopyNeutralZ, canopyPullZ, this._rightPullSmooth) - flutter;

    // Default: Flyer hangs RIGHT-SIDE-UP under canopy with subtle natural outward pendulum swing in banked turns!
    this.bodyGroup.rotation.order = 'XYZ';
    this.bodyGroup.rotation.x = uprightT * 1.24 + snatchSwing;
    this.bodyGroup.rotation.y = 0;
    this.bodyGroup.rotation.z = uprightT * this._chuteBankSmooth * 0.14;
    this.bodyGroup.position.x = -uprightT * this._chuteBankSmooth * 0.12;
    this.bodyGroup.position.y = -uprightT * 0.42;

    const useBaseKinematics = !physics.chuteOpen && (isBaseMode || Boolean(trickPose) || hasRunStride);

    if (useBaseKinematics) {
      // BASE TRICK MODE & ROPE-SWING ACROBATIC BODY KINEMATICS:
      // Expressive running exit stride, rope-swing pendulum stoke, tucked/layout flips, corkscrews & superman track!
      let targetBasePitch = 0.06;
      let targetArmLY = 0.20;
      let targetArmRY = -0.20;
      let targetArmLZ = -0.20;
      let targetArmRZ = 0.20;
      let targetLegLX = -0.10;
      let targetLegRX = -0.10;
      let targetKneeLX = -0.58;
      let targetKneeRX = -0.58;
      let targetLegClose = 0.03;
      let extraBodyY = 0;
      let extraBodyYaw = 0;
      let extraBodyRoll = 0;
      let poseSpeed = 14.0;

      if (trickPose === 'run' || hasRunStride) {
        // Athletic Lauterbrunnen High Ultimate running BASE exit (pumping arms + cycling legs!)
        const strideRad = runExitStride * Math.PI * 2.0;
        const swing = Math.sin(strideRad);
        targetBasePitch = 1.24;
        targetArmLY = 0.92 - swing * 0.14;
        targetArmRY = -0.92 - swing * 0.14;
        targetArmLZ = -swing * 0.60 + 0.08;
        targetArmRZ = -swing * 0.60 - 0.08;
        targetLegLX = swing * 0.64 + 0.06;
        targetLegRX = -swing * 0.64 + 0.06;
        targetKneeLX = -0.48 - Math.cos(strideRad - 0.55) * 0.38;
        targetKneeRX = -0.48 - Math.cos(strideRad + Math.PI - 0.55) * 0.38;
        targetLegClose = 0.065;
        extraBodyY = Math.abs(Math.sin(strideRad)) * 0.12;
        extraBodyYaw = swing * 0.11;
        extraBodyRoll = swing * 0.045;
        poseSpeed = 24.0;
      } else if (trickPose === 'rope') {
        // Moab Corona Arch / Perrine Bridge dynamic rope-swing pendulum pose!
        const ropePulse = Math.sin(timeSec * 5.2);
        targetBasePitch = 0.44;
        targetArmLY = -0.22 + ropePulse * 0.06;
        targetArmRY = 0.22 - ropePulse * 0.06;
        targetArmLZ = -0.28 + flutter * 1.4;
        targetArmRZ = 0.28 - flutter * 1.4;
        targetLegLX = 0.24 + ropePulse * 0.10;
        targetLegRX = -0.14 - ropePulse * 0.10;
        targetKneeLX = -0.92 + ropePulse * 0.12;
        targetKneeRX = -1.12 - ropePulse * 0.12;
        targetLegClose = 0.025;
      } else if (trickPose === 'tuck') {
        // Tight acrobatic somersault / double-gainer / front-flip ball tuck
        targetBasePitch = 0.04;
        targetArmLY = 0.64;
        targetArmRY = -0.64;
        targetArmLZ = 0.88;
        targetArmRZ = -0.88;
        targetLegLX = 1.12;
        targetLegRX = 1.12;
        targetKneeLX = -1.52;
        targetKneeRX = -1.52;
        targetLegClose = 0.055;
        poseSpeed = 16.0;
      } else if (trickPose === 'layout') {
        // Eagle-spread gainer / barrel-roll / corkscrew aerial arch (matching ref_bridge_base_gainer!)
        targetBasePitch = 0.05;
        targetArmLY = -0.06;
        targetArmRY = 0.06;
        targetArmLZ = -0.24 + flutter;
        targetArmRZ = 0.24 - flutter;
        targetLegLX = -0.18;
        targetLegRX = -0.18;
        targetKneeLX = -0.82;
        targetKneeRX = -0.74;
        targetLegClose = 0.02;
      } else if (trickPose === 'superman') {
        // Outstretched horizontal Superman track gaining max forward projection!
        targetBasePitch = 0.0;
        targetArmLY = -1.08;
        targetArmRY = 1.08;
        targetArmLZ = 0.05 + flutter * 0.6;
        targetArmRZ = -0.05 - flutter * 0.6;
        targetLegLX = -0.08;
        targetLegRX = -0.08;
        targetKneeLX = -0.08;
        targetKneeRX = -0.08;
        targetLegClose = 0.075;
      } else if (launchPhase === 'READY') {
        // Poised upright on cliff edge / bridge rail before BASE exit
        targetBasePitch = 1.48;
        targetArmLY = 1.08;
        targetArmRY = -1.08;
        targetArmLZ = -0.04;
        targetArmRZ = 0.04;
        targetLegLX = 0.06;
        targetLegRX = -0.04;
        targetKneeLX = -0.18;
        targetKneeRX = -0.18;
        targetLegClose = 0.055;
      }

      const pLerp = this._basePoseInit ? Math.min(1, safeDt * poseSpeed) : 1.0;
      this._basePoseInit = true;
      this._basePitchSmooth += (targetBasePitch - this._basePitchSmooth) * pLerp;
      this._baseArmLY += (targetArmLY - this._baseArmLY) * pLerp;
      this._baseArmRY += (targetArmRY - this._baseArmRY) * pLerp;
      this._baseArmLZ += (targetArmLZ - this._baseArmLZ) * pLerp;
      this._baseArmRZ += (targetArmRZ - this._baseArmRZ) * pLerp;
      this._baseLegLX += (targetLegLX - this._baseLegLX) * pLerp;
      this._baseLegRX += (targetLegRX - this._baseLegRX) * pLerp;
      this._baseKneeLX += (targetKneeLX - this._baseKneeLX) * pLerp;
      this._baseKneeRX += (targetKneeRX - this._baseKneeRX) * pLerp;
      this._baseLegClose += (targetLegClose - this._baseLegClose) * pLerp;

      this.bodyGroup.rotation.order = 'YXZ';
      this.bodyGroup.rotation.x = this._basePitchSmooth + trickRotX;
      this.bodyGroup.rotation.y = extraBodyYaw + trickRotY;
      this.bodyGroup.rotation.z = extraBodyRoll + trickRotZ;
      this.bodyGroup.position.x = 0;
      this.bodyGroup.position.y = extraBodyY;

      this.leftArmWing.position.x = -0.23;
      this.rightArmWing.position.x = 0.23;
      this.leftArmWing.rotation.y = this._baseArmLY;
      this.rightArmWing.rotation.y = this._baseArmRY;
      this.leftArmWing.rotation.z = this._baseArmLZ;
      this.rightArmWing.rotation.z = this._baseArmRZ;
      this.leftArmWing.scale.set(1.0, 1.0, 1.0);
      this.rightArmWing.scale.set(1.0, 1.0, 1.0);

      if (this.leftLeg && this.rightLeg) {
        this.leftLeg.position.x = this._baseLegClose;
        this.rightLeg.position.x = -this._baseLegClose;
        this.leftLeg.rotation.y = -this._baseLegClose * 0.9;
        this.rightLeg.rotation.y = this._baseLegClose * 0.9;
        this.leftLeg.rotation.x = this._baseLegLX;
        this.rightLeg.rotation.x = this._baseLegRX;
        if (this.leftLeg.kneeGroup) this.leftLeg.kneeGroup.rotation.x = this._baseKneeLX;
        if (this.rightLeg.kneeGroup) this.rightLeg.kneeGroup.rotation.x = this._baseKneeRX;
      }
    } else if (isGroundLaunch) {
      this._basePoseInit = false;
      // Authentic BASE exit: READY upright poised over lip (1.48) -> SPRINT forward power-push (1.48 -> 0.85)
      // with arms pinned flush straight back along the hips & deflated wings collapsed sleekly!
      const isSprinting = launchPhase === 'SPRINT';
      const sprintT = physics.sprintT !== undefined
        ? THREE.MathUtils.clamp(physics.sprintT, 0, 1)
        : THREE.MathUtils.clamp(this._sprintAge / 0.38, 0, 1);
      const sprintEase = THREE.MathUtils.smoothstep(sprintT, 0, 1);
      const stepPhase = Math.sin(sprintT * Math.PI * 2.5);
      const microPump = isSprinting ? stepPhase * 0.05 : 0;

      this.bodyGroup.rotation.x = isSprinting ? THREE.MathUtils.lerp(1.48, 0.85, sprintEase) : 1.48;
      this.bodyGroup.rotation.z = isSprinting ? stepPhase * 0.035 : 0;
      this.bodyGroup.position.x = 0;
      this.bodyGroup.position.y = isSprinting
        ? (Math.abs(Math.sin(sprintT * Math.PI * 2.0)) * 0.10 + Math.sin(sprintT * Math.PI) * 0.14)
        : 0;

      // Positive +Y rotation sweeps left (-X) arm BACK toward +Z hips; negative -Y sweeps right (+X) arm BACK!
      this.leftArmWing.position.x = -0.21;
      this.rightArmWing.position.x = 0.21;
      this.leftArmWing.rotation.y = 1.28 + microPump;
      this.rightArmWing.rotation.y = -1.28 + microPump;
      this.leftArmWing.rotation.z = -0.05;
      this.rightArmWing.rotation.z = 0.05;
      this.leftArmWing.scale.set(0.86, 0.85, 1.0);
      this.rightArmWing.scale.set(0.86, 0.85, 1.0);
      if (this.leftArmWing.wingFabric) this.leftArmWing.wingFabric.scale.set(0.84, 0.34, 0.14);
      if (this.rightArmWing.wingFabric) this.rightArmWing.wingFabric.scale.set(0.84, 0.34, 0.14);

      // Deflated tail-wing collapsed neatly between poised/sprinting legs
      this.tailWing.scale.set(0.46, 0.48, 1.0);
      if (this.leftLeg && this.rightLeg) {
        const legClose = isSprinting ? THREE.MathUtils.lerp(0.06, 0.095, sprintEase) : 0.06;
        this.leftLeg.position.x = legClose;
        this.rightLeg.position.x = -legClose;
        this.leftLeg.rotation.y = -legClose * 0.9;
        this.rightLeg.rotation.y = legClose * 0.9;
        this.leftLeg.rotation.x = isSprinting ? stepPhase * 0.24 * (1 - sprintT * 0.45) : -0.10;
        this.rightLeg.rotation.x = isSprinting ? -stepPhase * 0.24 * (1 - sprintT * 0.45) : -0.10;
        if (this.leftLeg.kneeGroup) this.leftLeg.kneeGroup.rotation.x = 0;
        if (this.rightLeg.kneeGroup) this.rightLeg.kneeGroup.rotation.x = 0;
      }
    } else {
      this._basePoseInit = false;
      // Explosive ram-air inflation snap as wingOpenT transitions 0 -> 1 (100% identity at wingOpenT === 1!)
      const openEase = wingOpenT >= 1 ? 1 : THREE.MathUtils.smoothstep(wingOpenT, 0, 1);
      const popWave = wingOpenT >= 1 ? 0 : Math.sin(wingOpenT * Math.PI);
      const closedAmt = 1 - openEase;

      if (isFreefall) {
        // Sleek horizontal headfirst dart (0.65 -> 0.06) matching ref_base_exit_real!
        const ffBlend = physics.freefallT !== undefined
          ? THREE.MathUtils.clamp(physics.freefallT, 0, 1)
          : THREE.MathUtils.clamp(this._freefallAge / 0.55, 0, 1);
        const dartPitch = THREE.MathUtils.lerp(0.65, 0.06, THREE.MathUtils.smoothstep(ffBlend, 0, 1));
        this.bodyGroup.rotation.x = dartPitch * closedAmt;
      } else if (physics.chuteOpen && (trickRotX || trickRotY || trickRotZ)) {
        // Blend out any mid-flip BASE trick rotation smoothly during line stretch & support optional line-twist yaw
        this.bodyGroup.rotation.x = uprightT * 1.24 + snatchSwing + trickRotX * (1 - uprightT);
        this.bodyGroup.rotation.y = trickRotY;
        this.bodyGroup.rotation.z = uprightT * this._chuteBankSmooth * 0.14 + trickRotZ * (1 - uprightT);
      }

      // Smoothly unfold pinned hip arms (+1.28 / -1.28) wide open into flying wingspan with crisp overshoot!
      const shoulderX = THREE.MathUtils.lerp(0.21, 0.24, openEase);
      this.leftArmWing.position.x = -shoulderX;
      this.rightArmWing.position.x = shoulderX;

      const activeLeftY = THREE.MathUtils.lerp(1.28, wsLeftY, openEase) - popWave * 0.14;
      const activeRightY = THREE.MathUtils.lerp(-1.28, wsRightY, openEase) + popWave * 0.14;
      const activeLeftZ = THREE.MathUtils.lerp(-0.05, wsLeftZ, openEase) + popWave * 0.10;
      const activeRightZ = THREE.MathUtils.lerp(0.05, wsRightZ, openEase) - popWave * 0.10;

      this.leftArmWing.rotation.y = THREE.MathUtils.lerp(activeLeftY, chLeftY, uprightT);
      this.rightArmWing.rotation.y = THREE.MathUtils.lerp(activeRightY, chRightY, uprightT);
      this.leftArmWing.rotation.z = THREE.MathUtils.lerp(activeLeftZ, chLeftZ, uprightT);
      this.rightArmWing.rotation.z = THREE.MathUtils.lerp(activeRightZ, chRightZ, uprightT);

      const armSx = wingOpenT >= 1 ? 1 : (THREE.MathUtils.lerp(0.86, 1.0, openEase) + popWave * 0.06);
      const armSy = wingOpenT >= 1 ? 1 : (THREE.MathUtils.lerp(0.85, 1.0, openEase) + popWave * 0.06);
      this.leftArmWing.scale.set(armSx, armSy, 1.0);
      this.rightArmWing.scale.set(armSx, armSy, 1.0);

      const fabSx = wingOpenT >= 1 ? 1 : (THREE.MathUtils.lerp(0.84, 1.0, openEase) + popWave * 0.06);
      const fabSy = wingOpenT >= 1 ? 1 : (THREE.MathUtils.lerp(0.34, 1.0, openEase) + popWave * 0.18);
      const fabSz = wingOpenT >= 1 ? 1 : (THREE.MathUtils.lerp(0.14, 1.0, openEase) + popWave * 0.08);
      if (this.leftArmWing.wingFabric) this.leftArmWing.wingFabric.scale.set(fabSx, fabSy, fabSz);
      if (this.rightArmWing.wingFabric) this.rightArmWing.wingFabric.scale.set(fabSx, fabSy, fabSz);

      const tailSx = wingOpenT >= 1 ? 1 : (THREE.MathUtils.lerp(0.46, 1.0, openEase) + popWave * 0.06);
      const tailSy = wingOpenT >= 1 ? 1 : (THREE.MathUtils.lerp(0.48, 1.0, openEase) + popWave * 0.16);
      this.tailWing.scale.set(tailSx, tailSy, 1.0);

      // Legs pressed sleekly together during FREEFALL dart, snapping smoothly wide as wings open!
      if (this.leftLeg && this.rightLeg) {
        const legClose = 0.095 * closedAmt;
        this.leftLeg.position.x = legClose;
        this.rightLeg.position.x = -legClose;
        this.leftLeg.rotation.y = -0.09 * closedAmt;
        this.rightLeg.rotation.y = 0.09 * closedAmt;
        this.leftLeg.rotation.x = 0;
        this.rightLeg.rotation.x = 0;
        const chuteKneeBend = isBaseMode && physics.chuteOpen ? -0.22 * uprightT : 0;
        if (this.leftLeg.kneeGroup) this.leftLeg.kneeGroup.rotation.x = chuteKneeBend;
        if (this.rightLeg.kneeGroup) this.rightLeg.kneeGroup.rotation.x = chuteKneeBend;
      }
    }

    // Drive real 67-bone anatomically sculpted HumanAthlete skeleton, cloth flutter & live bone-skinned wings!
    if (this.humanAthlete && this.humanAthlete.ready) {
      this.humanAthlete.update(dt, physics, timeSec, { isFirstPerson });
      this._updateDynamicWingsuitMembranes(physics, timeSec, isBaseMode, uprightT);
    }

    // AUTHENTIC 3-STAGE BASE PARACHUTE DEPLOYMENT (Pilot Chute -> 9-ft Bridle -> 9-Cell Ram-Air Bloom!)
    this.chuteGroup.visible = physics.chuteOpen;
    this.pilotChuteRig.visible = physics.chuteOpen;
    if (physics.chuteOpen) {
      let sx = 1.0;
      let sy = 1.0;
      let sz = 1.0;
      if (deployT < 0.34) {
        // Stage 1 (0.00..0.34): Pilot chute pitches out & 9-ft bridle extracts narrow vertical canopy pack
        const s1 = deployT / 0.34;
        const packEase = THREE.MathUtils.smoothstep(s1, 0.45, 1.0);
        sx = THREE.MathUtils.lerp(0.08, 0.14, packEase);
        sy = THREE.MathUtils.lerp(0.14, 0.36, packEase);
        sz = THREE.MathUtils.lerp(0.10, 0.22, packEase);
      } else if (deployT < 0.66) {
        // Stage 2 (0.34..0.66): Line Stretch & Narrow Bundle Snatch — vertical lines pull taut BEFORE horizontal bloom!
        const s2 = (deployT - 0.34) / 0.32;
        const s2Ease = THREE.MathUtils.smoothstep(s2, 0, 1);
        sx = THREE.MathUtils.lerp(0.14, 0.19, s2Ease);
        sy = THREE.MathUtils.lerp(0.36, 1.0, s2Ease);
        sz = THREE.MathUtils.lerp(0.22, 0.46, s2Ease);
      } else {
        // Stage 3 (0.66..1.00): 9-Cell Ram-Air Pressurization Bloom (scale.x: 0.19 -> 1.06 -> 1.0 crisp inflation pop!)
        const s3 = (deployT - 0.66) / 0.34;
        const bloomEase = THREE.MathUtils.smoothstep(s3, 0, 0.76);
        const popBump = s3 > 0.42 ? Math.sin(((s3 - 0.42) / 0.58) * Math.PI) * 0.068 : 0;
        sx = THREE.MathUtils.lerp(0.19, 1.0, bloomEase) + popBump;
        sy = 1.0 + popBump * 0.12;
        sz = THREE.MathUtils.lerp(0.46, 1.0, THREE.MathUtils.smoothstep(s3, 0, 0.68)) + popBump * 0.34;
      }
      this.chuteGroup.scale.set(sx, sy, sz);

      const breathe = Math.sin(timeSec * 3.1) * 0.012;
      // Canopy pitches nose-up crisply on flare, nose-down on W front-riser swoop, and leads INTO turns cleanly!
      this.chuteGroup.rotation.x = -physics.pitch * 0.35 - snatchSwing * 0.35 + this._chuteFlareSmooth * 0.22 - this._chuteDiveSmooth * 0.15 + breathe;
      this.chuteGroup.rotation.z = -this._chuteBankSmooth * 0.14 + Math.sin(timeSec * 2.3) * 0.010;
      this._updateCanopyTrailingEdge(this._leftPullSmooth * uprightT, this._rightPullSmooth * uprightT);
    } else if (this._lastLeftBrake !== 0 || this._lastRightBrake !== 0) {
      this._updateCanopyTrailingEdge(0, 0);
    }

    // Visibility toggle for 1P vs 3P (hide prone wingsuit gloves under canopy; hide contrails in BASE mode or before wings open!)
    const showContrails = !isBaseMode && !isFirstPerson && !physics.chuteOpen && !isGroundLaunch && wingOpenT > 0.45;
    this.bodyGroup.visible = !isFirstPerson;
    this.leftTrail.mesh.visible = showContrails;
    this.rightTrail.mesh.visible = showContrails;
    this.goproRig.visible = isFirstPerson && !physics.chuteOpen;

    if (this.goproRig.visible) {
      const launchFold = isGroundLaunch ? 1.0 : (1.0 - wingOpenT);
      const tuckOffset = (physics.tuck || 0) * 0.13 + launchFold * 0.18;
      const shake = Math.sin(timeSec * 46) * 0.007 * speedRatio * (1.0 - launchFold * 0.7);
      this.goproRig.left.position.set(tuckOffset, -tuckOffset * 0.35 - launchFold * 0.14 + shake - (physics.roll || 0) * 0.075, tuckOffset * 0.45);
      this.goproRig.right.position.set(-tuckOffset, -tuckOffset * 0.35 - launchFold * 0.14 - shake + (physics.roll || 0) * 0.075, tuckOffset * 0.45);
      this.goproRig.left.rotation.z = -(physics.roll || 0) * 0.16;
      this.goproRig.right.rotation.z = -(physics.roll || 0) * 0.16;
    }

    // Update world matrices once, then sync 42" Pilot Chute + 9-ft Bridle, canopy steering toggles/lines, AND wingtip contrails
    // Directly anchored to the real HumanAthlete LeftHand & RightHand bones (ZERO floating toggles or detached contrails!)
    this.root.updateMatrixWorld(true);
    if (this.humanAthlete?.ready && this.humanAthlete.bones.LeftHand && this.humanAthlete.bones.RightHand) {
      this.humanAthlete.bones.LeftHand.getWorldPosition(this._tmpTipL);
      this.humanAthlete.bones.RightHand.getWorldPosition(this._tmpTipR);
    } else {
      this.leftTipAnchor.getWorldPosition(this._tmpTipL);
      this.rightTipAnchor.getWorldPosition(this._tmpTipR);
    }
    this._tmpRight.set(1, 0, 0).applyQuaternion(this.root.quaternion).normalize();
    this._tmpUp.set(0, 1, 0).applyQuaternion(this.root.quaternion).normalize();

    if (physics.chuteOpen) {
      this._updatePilotChuteAndBridle(deployT, timeSec);
      this.pilotChuteRig.updateMatrixWorld(true);

      const showToggles = deployT > 0.36;
      this.leftToggle.visible = showToggles;
      this.rightToggle.visible = showToggles;
      this.brakeLines.visible = showToggles;
      if (showToggles) {
        this._tmpToggleL.copy(this._tmpTipL);
        this._tmpToggleR.copy(this._tmpTipR);
        this.chuteGroup.worldToLocal(this._tmpToggleL);
        this.chuteGroup.worldToLocal(this._tmpToggleR);
        this.leftToggle.position.copy(this._tmpToggleL);
        this.rightToggle.position.copy(this._tmpToggleR);
        this.leftToggle.rotation.z = this._leftPullSmooth * 0.25;
        this.rightToggle.rotation.z = -this._rightPullSmooth * 0.25;
        this._updateBrakeCascadeLines(this._leftPullSmooth * uprightT, this._rightPullSmooth * uprightT);
        this.leftToggle.updateMatrixWorld(true);
        this.rightToggle.updateMatrixWorld(true);
      }
    }

    const updateRibbon = (trail, tipPos, sideSign) => {
      if (trail.history.length > 0 && trail.history[0].pos.distanceToSquared(tipPos) > 1225) {
        trail.history.length = 0;
      }
      trail.history.unshift({
        pos: tipPos.clone(),
        right: this._tmpRight.clone(),
        up: this._tmpUp.clone(),
      });
      if (trail.history.length > this.trailLength) trail.history.pop();

      const posAttr = trail.mesh.geometry.attributes.position;
      const baseHalfW = 0.022 + (physics.tuck || 0) * 0.016 + (physics.proximityHeat || 0) * 0.014;
      const histLen = trail.history.length;
      const fullDenom = Math.max(1, this.trailLength - 1);

      for (let i = 0; i < this.trailLength; i++) {
        const clampedIdx = Math.min(i, histLen - 1);
        const node = trail.history[clampedIdx];
        const frac = clampedIdx / fullDenom;
        const activeScale = i < histLen ? 1.0 : 0.0;
        const tailPinch = i < histLen ? Math.min(1.0, (histLen - 1 - i) / 4.0) : 0.0;
        const w = baseHalfW * (0.35 + Math.pow(frac, 0.85) * 1.15) * activeScale * tailPinch;

        const curlAmp = frac * frac * 0.07 * activeScale;
        const curlAngle = frac * 7.8 - timeSec * 9.5;
        const ox = Math.cos(curlAngle) * curlAmp * sideSign;
        const oy = Math.sin(curlAngle) * curlAmp;

        const px = node.pos.x + node.right.x * ox + node.up.x * oy;
        const py = node.pos.y + node.right.y * ox + node.up.y * oy;
        const pz = node.pos.z + node.right.z * ox + node.up.z * oy;

        const baseIdx = i * 4;
        posAttr.setXYZ(baseIdx + 0, px - node.right.x * w, py - node.right.y * w, pz - node.right.z * w);
        posAttr.setXYZ(baseIdx + 1, px + node.right.x * w, py + node.right.y * w, pz + node.right.z * w);
        posAttr.setXYZ(baseIdx + 2, px - node.up.x * w, py - node.up.y * w, pz - node.up.z * w);
        posAttr.setXYZ(baseIdx + 3, px + node.up.x * w, py + node.up.y * w, pz + node.up.z * w);
      }
      posAttr.needsUpdate = true;
      trail.mat.uniforms.uTime.value = timeSec;
      trail.mat.uniforms.uOpacity.value = Math.min(0.26, 0.13 + (physics.tuck || 0) * 0.10 + (physics.proximityHeat || 0) * 0.08);
    };

    if (!isBaseMode && !physics.chuteOpen && !isGroundLaunch && wingOpenT > 0.45) {
      updateRibbon(this.leftTrail, this._tmpTipL, -1);
      updateRibbon(this.rightTrail, this._tmpTipR, 1);
    } else if (!physics.chuteOpen && (isBaseMode || isGroundLaunch || wingOpenT <= 0.45)) {
      if (this.leftTrail.history.length > 0 || this.rightTrail.history.length > 0) {
        this.resetTrails(physics.position);
      }
    }
  }
}

/**
 * Translucent Fresnel Holographic IMPOSSIBLE® Royal-Blue Ghost Flyer for live replay racing.
 */
export function createGhostFlyer() {
  const group = new THREE.Group();

  const ghostMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0x2563eb) },
      uRimColor: { value: new THREE.Color(0x93c5fd) },
    },
    vertexShader: `
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uRimColor;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.1);
        vec3 col = mix(uColor, uRimColor, fresnel);
        float alpha = 0.22 + fresnel * 0.68;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.45,
    wireframe: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -0.88);
  wingShape.lineTo(1.58, 0.14);
  wingShape.lineTo(1.26, 0.64);
  wingShape.lineTo(0.42, 1.48);
  wingShape.lineTo(-0.42, 1.48);
  wingShape.lineTo(-1.26, 0.64);
  wingShape.lineTo(-1.58, 0.14);
  wingShape.closePath();

  const geo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.07, 0);

  group.add(new THREE.Mesh(geo, ghostMat));
  group.add(new THREE.Mesh(geo, wireMat));

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), ghostMat);
  head.position.set(0, 0.08, -0.88);
  group.add(head);

  group.scale.setScalar(1.26);
  group.visible = false;
  return group;
}
