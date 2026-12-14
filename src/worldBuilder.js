import * as THREE from 'three';
import { sampleTerrainHeight, hash2, fbm2D } from './courses.js';
import { buildExtraLandmarks } from './extraDropZones.js';
import { buildKjeragRioLandmarks } from './kjeragRioZones.js';
import { buildTableMountainLandmarks } from './tableMountainZone.js';
import { buildPanamaLandmarks } from './panamaZone.js';

/**
 * AAA 60 FPS Three.js World Builder for all 11 Drop Zones:
 * - 360° Equirectangular Photorealistic Skybox Dome + Universal PMREM IBL reflections
 * - Cinematic Radial-Gradient Additive Sun Disc & Atmospheric Mie Corona
 * - World-Space Tri-Planar + Dual-Scale Macro/Micro PBR Rock, Roughness, Crevice AO & Height-Layered Aerial Perspective Shader
 * - Non-Linear High-Resolution Gorge Terrain (3x vertex density on sheer cliff walls!)
 * - 3D Ridged-Multifractal Snow-Capped Alpine Peaks (Lauterbrunnen / Kjeragbolten)
 * - Sculpted Angular Cliff Buttresses, Moab Red-Rock Spires & Tianmen Karst Pillars
 * - Cliff-Anchored Multi-Layered Waterfalls + Wet Overhang + Plunge Creek + Sunlit Mist Plumes
 * - Sculpted Moab Navajo Sandstone Arch & Pierced Monolithic Tianmen Heaven's Gate + Cloud Sea
 * - Architectural Steel Lattice Truss Arch Bridges (New River Gorge WV & Perrine Bridge ID)
 * - 1,650+ Instanced 4-Tier Alpine Spruces + Appalachian Autumn Broadleaf Canopy
 * - Authentic Bernese Oberland Gable-Roof Swiss Chalets + Next-Gen Specular Fresnel Water
 * - Feathered Volumetric God-Rays + IMPOSSIBLE® Official Split-Logo Landing Pad & BASE Platform
 * - Bespoke Landmarks: Wadi Rum, Dubai Marina, Kjeragbolten, Rio de Janeiro & Table Mountain
 */

function signedPow(v, p) {
  return Math.sign(v) * Math.pow(Math.abs(v), p);
}

function hexToSRGBVec3(hex) {
  return new THREE.Vector3(
    ((hex >> 16) & 255) / 255,
    ((hex >> 8) & 255) / 255,
    (hex & 255) / 255
  );
}

function ridgedFbm(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.55;
  let freq = 1.0;
  let weight = 1.0;
  for (let i = 0; i < octaves; i++) {
    const n = fbm2D(x * freq, z * freq, 1);
    let signal = 1.0 - Math.min(1.0, Math.abs(n * 1.65));
    signal *= signal * weight;
    weight = Math.min(1.0, Math.max(0.25, signal * 1.8));
    sum += signal * amp;
    freq *= 2.08;
    amp *= 0.5;
  }
  return sum;
}

export class WorldBuilder {
  constructor(renderer, scene, logoImg) {
    this.renderer = renderer;
    this.scene = scene;
    this.logoImg = logoImg;
    this.loader = new THREE.TextureLoader();
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();

    this.texCache = new Map();
    this.skyTexCache = new Map();
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.animatedWaterfalls = [];
    this.animatedRivers = [];
    this.volumetricMaterials = [];
    this.customUpdaters = [];
    this.mistSprites = [];
    this.cloudSprites = [];
    this.windsock = null;
    this.exitFlags = [];
    this.archBounds = [];
    this.skyDome = null;
    this.skyOffsetY = -80;
    this.sunGroup = null;
    this.sunDir = new THREE.Vector3(0.45, 0.65, -0.55).normalize();
    this._sunDiscTex = null;
    this._sunHaloTex = null;
    this._treeAoTex = null;
    this._timberTex = null;
    this._trailEarthTex = null;
    this._grassTuftTex = null;
    this.envRT = null;
    this._buildGen = 0;
    this.logoCanvases = [];

    // Automatically refresh landing-pad & flag official split logo when image finishes loading
    if (this.logoImg && !this.logoImg.complete) {
      this.logoImg.addEventListener('load', () => this._redrawLogoCanvases());
    }
  }

  _loadTex(url, isColor = true, repeat = null, clampS = false, clampT = false) {
    const key = `${url}_${isColor}_${repeat ? repeat.join(',') : '1'}_${clampS}_${clampT}`;
    if (this.texCache.has(key)) return this.texCache.get(key);
    const tex = this.loader.load(url);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = clampT ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    if (repeat) tex.repeat.set(repeat[0], repeat[1]);
    this.texCache.set(key, tex);
    return tex;
  }

  _redrawLogoCanvases() {
    for (const item of this.logoCanvases) {
      item.draw();
      item.tex.needsUpdate = true;
    }
  }

  clear() {
    this._buildGen++;
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      child.traverse?.((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose?.());
        }
      });
    }
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    this.scene.environment = null;

    this.animatedWaterfalls.length = 0;
    this.animatedRivers.length = 0;
    this.volumetricMaterials.length = 0;
    this.customUpdaters.length = 0;
    this.mistSprites.length = 0;
    this.cloudSprites.length = 0;
    this.archBounds.length = 0;
    this.logoCanvases.length = 0;
    this.exitFlags.length = 0;
    this.windsock = null;
    this.skyDome = null;
    this.sunGroup = null;
  }

  build(course, sunLight, hemiLight) {
    this.clear();

    // 1. Lighting & Atmospheric Aerial Perspective Fog
    const tunedFogDensity =
      course.id === 'lauterbrunnen' ? 0.00031 :
      course.id === 'moab' ? 0.00036 :
      course.id === 'tianmen' ? 0.00046 :
      course.fogDensity;
    this.scene.fog = new THREE.FogExp2(course.fogColor, tunedFogDensity);
    this.renderer.toneMappingExposure = course.exposure;

    sunLight.color.setHex(course.sunColor);
    sunLight.intensity = course.sunIntensity;
    hemiLight.color.setHex(course.hemiSky);
    hemiLight.groundColor.setHex(course.hemiGround);
    hemiLight.intensity = course.hemiIntensity;

    // 2. 360° Equirectangular Photorealistic Skybox Dome + Universal PMREM IBL Environment
    this._buildSkybox(course);
    // 2b. Cinematic Sun Disc & Atmospheric Mie Corona Sprite (anchored at infinity along course.sunPos)
    this._buildSunDisc(course);

    // 3. World-Space Tri-Planar PBR Rock & Biome Materials (100% stretched-UV free!)
    const terrainMat = this._createTriplanarMaterial(course, { isTerrain: true });
    const rockPropMat = this._createTriplanarMaterial(course, { isTerrain: false });

    // 4. High-Resolution Non-Linear Gorge & Mountain Terrain Mesh (5.2km wide + grounded skirts!)
    this._buildTerrain(course, terrainMat);

    // 4b. Seamless 360° Distant Horizon Mountain Collar (eliminates seeing behind mountains on either side!)
    if (!course.flatOuterTerrain) {
      this._buildHorizonMountains(course, rockPropMat);
    }

    // 5. Towering 3D Snow-Capped Bernese Oberland Alpine Peaks (Lauterbrunnen / Kjerag hero backdrop!)
    if (course.hasSnowPeaks) {
      this._buildDistantSnowPeaks(course, rockPropMat);
    }

    // 6. Shimmering Next-Gen Specular Fresnel Glacial / Canyon River
    if (course.hasRiver) {
      this._buildRiver(course);
    }

    // 7. Sculpted Desert Spires & Karst Pillars (ONLY on Moab & Tianmen — alpine & canyon walls stay solid & seamless!)
    if ((course.id === 'moab' || course.id === 'tianmen') && !course.skipButtresses) {
      this._buildCliffButtresses(course, rockPropMat);
    }

    // 8. Cliff-Anchored Multi-Layered Waterfalls + Sunlit Mist Plumes + Plunge Creek
    for (const wf of course.waterfalls || []) {
      this._buildWaterfall(course, wf, rockPropMat);
    }

    // 9. Monumental Natural Stone Arches (Moab Navajo Arch, Tianmen Heaven's Gate & Wadi Rum Burdah)
    for (const arch of course.arches || []) {
      this._buildStoneArch(course, arch, rockPropMat);
    }

    // 10. Architectural Steel Lattice Truss Arch Bridges (New River Gorge WV & Perrine ID)
    if (course.bridge) {
      this._buildSteelArchBridge(course, course.bridge);
    }

    // 11. Photoreal Botanical 3-Plane Norway Spruce Forest (1 draw call + 1 AO shadow disc draw call!)
    this._buildTrees(course);

    // 11b. Scattered Alpine Granite/Sandstone Boulders & Valley Talus (1 draw call!)
    this._buildValleyBoulders(course);

    // 12. Authentic Bernese Oberland Swiss Chalets + Valley Road (Lauterbrunnen)
    if (course.hasChalets) {
      this._buildSwissChalets(course);
    }

    // 13. Feathered Volumetric Sunbeam God-Rays, Dense Tianmen Cloud Sea & High-Altitude Sunlit Cumulus Deck
    if (course.godRays) {
      this._buildGodRays(course);
    }
    if (course.cloudSea) {
      this._buildCloudSea(course);
    }
    this._buildSkyClouds(course);

    // 14. Cliff-Edge BASE Running Exit Ramp & Ledge + IMPOSSIBLE® Official Split-Logo Valley Landing Zone
    if (course.id !== 'panama') {
      this._buildBasePlatform(course, rockPropMat);
    }
    this._buildLandingZone(course);

    // 15. Bespoke Drop Zone Landmarks (Wadi Rum, Dubai Marina, Kjeragbolten, Rio, Table Mountain, Panama City)
    if (course.id === 'wadirum' || course.id === 'dubai') {
      buildExtraLandmarks(this, course, this.worldGroup, this.archBounds);
    }
    if (course.id === 'kjerag' || course.id === 'rio') {
      buildKjeragRioLandmarks(this, course, this.archBounds);
    }
    if (course.id === 'tablemountain') {
      buildTableMountainLandmarks(this, course, this.archBounds);
    }
    if (course.id === 'panama') {
      buildPanamaLandmarks(this, course, this.archBounds);
    }

    return this.archBounds;
  }

  /**
   * World-Space Tri-Planar + Dual-Scale Macro/Micro + Crevice AO + Height-Layered Aerial Perspective PBR Material.
   * Eliminates cliff UV stretching and tiling repetition while delivering crisp 150 MPH micro-grit,
   * sculptural strata/gully ambient occlusion, and atmospheric sun-Mie depth across all 11 drop zones.
   */
  _createTriplanarMaterial(course, { isTerrain = false } = {}) {
    const texBase = course.cliffTex || 'limestone';
    const pbrBase =
      texBase === 'wadirum' ? 'sandstone' :
      ['limestone', 'sandstone', 'granite', 'karst', 'meadow', 'cape'].includes(texBase) ? texBase : 'granite';
    const rockAlbedo = this._loadTex(`./textures/${texBase}_albedo.jpg`, true);
    const rockNormal = this._loadTex(`./textures/${pbrBase}_normal.jpg`, false);
    const rockRough = this._loadTex(`./textures/${pbrBase}_rough.jpg`, false);
    const meadowAlbedo = this._loadTex('./textures/meadow_albedo.jpg', true);

    const rockTintHex =
      course.id === 'moab' ? 0xe58e62 :
      course.id === 'wadirum' ? 0xe69f6e :
      course.id === 'dubai' ? 0x263142 :
      course.id === 'yosemite' ? 0xd9d3c7 :
      course.id === 'tianmen' ? 0x99a9a6 :
      course.id === 'twinfalls' ? 0x9e9284 :
      course.id === 'newriver' ? 0xa9a49c :
      course.id === 'kjerag' ? 0xc2cbd4 :
      course.id === 'rio' ? 0xa39990 :
      course.id === 'tablemountain' ? 0xdccdb8 : 0xd6d4cf;

    const strataTintHex =
      course.id === 'moab' ? 0xb54b28 :
      course.id === 'wadirum' ? 0xb85e36 :
      course.id === 'dubai' ? 0x1a2434 :
      course.id === 'tianmen' ? 0x5c6d6a :
      course.id === 'twinfalls' ? 0x61564a :
      course.id === 'kjerag' ? 0x6c7a88 :
      course.id === 'rio' ? 0x584f48 :
      course.id === 'tablemountain' ? 0x967654 : 0xb89668; // warm ochre alpine limestone veins!

    const ledgeColorHex =
      course.id === 'moab' ? 0xc26c42 :
      course.id === 'wadirum' ? 0xd48e58 :
      course.id === 'dubai' ? 0x1b2738 :
      course.id === 'tianmen' ? 0x2d6636 :
      course.autumnTint ? 0x964c22 :
      course.id === 'twinfalls' ? 0x5d6e3a :
      course.id === 'kjerag' ? 0x2c4e32 :
      course.id === 'rio' ? 0x215a2a :
      course.id === 'tablemountain' ? 0x465e32 : 0x2c5c28;

    const meadowTintHex =
      course.id === 'lauterbrunnen' ? 0xc8ee8c :
      course.id === 'yosemite' ? 0xa3c978 :
      course.id === 'newriver' ? 0x8ea858 :
      course.id === 'twinfalls' ? 0x8ea35a :
      course.id === 'kjerag' ? 0x84aa68 :
      course.id === 'rio' ? 0x5e9444 :
      course.id === 'tablemountain' ? 0x7c8e54 : 0xb8764a;

    const mat = new THREE.MeshStandardMaterial({
      map: rockAlbedo,
      normalMap: rockNormal,
      roughness: course.id === 'moab' || course.id === 'wadirum' ? 0.88 : course.id === 'tablemountain' ? 0.86 : 0.90,
      metalness: course.id === 'dubai' ? 0.18 : 0.03,
    });

    const hasMeadow = isTerrain && !course.skipMeadow && course.id !== 'moab' && course.id !== 'wadirum' && course.id !== 'dubai' && !course.cloudSea ? 1.0 : 0.0;
    const hasSnow = course.hasSnowPeaks ? 1.0 : 0.0;
    const isMoab = course.id === 'moab' || course.id === 'wadirum' ? 1.0 : 0.0;
    const isTianmen = course.id === 'tianmen' ? 1.0 : 0.0;
    const isAutumn = course.autumnTint ? 1.0 : 0.0;
    const sunDirVec = (course.sunPos ? course.sunPos.clone() : new THREE.Vector3(480, 560, -320)).normalize();
    const valleyBaseY = typeof course.floorY === 'function' ? course.floorY(-800) : 16.0;
    const atmoStrength =
      course.id === 'dubai' ? 0.55 :
      course.id === 'tianmen' ? 1.15 :
      course.id === 'kjerag' || course.id === 'lauterbrunnen' ? 1.08 : 1.0;

    mat.customProgramCacheKey = () =>
      `triplanar_v3_${isTerrain ? 't' : 'p'}`;

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uMeadowMap = { value: meadowAlbedo };
      shader.uniforms.uRoughMap = { value: rockRough };
      shader.uniforms.uRockScale = { value: course.id === 'moab' || course.id === 'tablemountain' ? 1.0 / 32.0 : 1.0 / 28.0 };
      shader.uniforms.uMacroScale = { value: 1.0 / 138.0 };
      shader.uniforms.uRockTint = { value: new THREE.Color(rockTintHex) };
      shader.uniforms.uStrataTint = { value: new THREE.Color(strataTintHex) };
      shader.uniforms.uLedgeColor = { value: new THREE.Color(ledgeColorHex) };
      shader.uniforms.uMeadowTint = { value: new THREE.Color(meadowTintHex) };
      shader.uniforms.uSnowColor = { value: new THREE.Color(0xf4f9ff) };
      shader.uniforms.uHasMeadow = { value: hasMeadow };
      shader.uniforms.uHasSnow = { value: hasSnow };
      shader.uniforms.uIsMoab = { value: isMoab };
      shader.uniforms.uIsTianmen = { value: isTianmen };
      shader.uniforms.uIsAutumn = { value: isAutumn };
      shader.uniforms.uNormalStrength = { value: course.id === 'moab' || course.id === 'tablemountain' ? 1.85 : 1.72 };
      shader.uniforms.uSunDir = { value: sunDirVec };
      shader.uniforms.uSunScatColor = { value: hexToSRGBVec3(course.sunColor || 0xffe4b8) };
      shader.uniforms.uSkyZenithHaze = { value: hexToSRGBVec3(course.hemiSky || course.fogColor || 0x8cc0f8) };
      shader.uniforms.uValleyBaseY = { value: valleyBaseY };
      shader.uniforms.uAtmoStrength = { value: atmoStrength };

      // Vertex shader: pass world position, world normal, and optional biome mask
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vTriWorldPos;
          varying vec3 vTriWorldNorm;
          ${isTerrain ? 'attribute vec3 aBiome; varying vec3 vBiome;' : ''}`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vec4 triLocalP = vec4( transformed, 1.0 );
          vec3 triLocalN = objectNormal;
          #ifdef USE_INSTANCING
            triLocalP = instanceMatrix * triLocalP;
            triLocalN = mat3( instanceMatrix ) * triLocalN;
          #endif
          vec4 triWP = modelMatrix * triLocalP;
          vTriWorldPos = triWP.xyz;
          vTriWorldNorm = normalize( mat3( modelMatrix ) * triLocalN );
          ${isTerrain ? 'vBiome = aBiome;' : ''}`
        );

      // Fragment shader: tri-planar dual-scale macro/micro rock + crevice AO + roughness + height-layered aerial perspective & sun Mie scattering
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uMeadowMap;
          uniform sampler2D uRoughMap;
          uniform float uRockScale;
          uniform float uMacroScale;
          uniform vec3 uRockTint;
          uniform vec3 uStrataTint;
          uniform vec3 uLedgeColor;
          uniform vec3 uMeadowTint;
          uniform vec3 uSnowColor;
          uniform float uHasMeadow;
          uniform float uHasSnow;
          uniform float uIsMoab;
          uniform float uIsTianmen;
          uniform float uIsAutumn;
          uniform float uNormalStrength;
          uniform vec3 uSunDir;
          uniform vec3 uSunScatColor;
          uniform vec3 uSkyZenithHaze;
          uniform float uValleyBaseY;
          uniform float uAtmoStrength;
          varying vec3 vTriWorldPos;
          varying vec3 vTriWorldNorm;
          ${isTerrain ? 'varying vec3 vBiome;' : ''}

          float triHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }
          float triNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(triHash(i), triHash(i + vec2(1.0, 0.0)), f.x),
              mix(triHash(i + vec2(0.0, 1.0)), triHash(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }
          float triFbm(vec2 p) {
            float v = 0.0;
            v += 0.55 * triNoise(p);
            v += 0.30 * triNoise(p * 2.07 + vec2(13.4, 7.1));
            v += 0.15 * triNoise(p * 4.19 + vec2(27.8, 19.3));
            return v;
          }`
        )
        .replace(
          '#include <map_fragment>',
          `
          vec3 triNW = normalize( vTriWorldNorm );
          vec3 triBlend = pow( abs( triNW ), vec3( 4.0 ) );
          triBlend /= ( triBlend.x + triBlend.y + triBlend.z + 1e-5 );

          // Horizontal strata always aligned horizontally along X/Z and stacked vertically along Y!
          vec2 uvX = vec2( vTriWorldPos.z, vTriWorldPos.y ) * uRockScale;
          vec2 uvY = vec2( vTriWorldPos.x, vTriWorldPos.z ) * uRockScale;
          vec2 uvZ = vec2( vTriWorldPos.x, vTriWorldPos.y ) * uRockScale;

          vec3 colDetX = texture2D( map, uvX ).rgb;
          vec3 colDetY = texture2D( map, uvY ).rgb;
          vec3 colDetZ = texture2D( map, uvZ ).rgb;
          vec3 rockDetail = colDetX * triBlend.x + colDetY * triBlend.y + colDetZ * triBlend.z;

          // Rotated macro geological scale completely eliminates repeating cliff tiles at medium/far range
          mat2 mRot = mat2( 0.80, -0.60, 0.60, 0.80 );
          vec2 mUvX = mRot * ( vec2( vTriWorldPos.z, vTriWorldPos.y ) * uMacroScale );
          vec2 mUvZ = mRot * ( vec2( vTriWorldPos.x, vTriWorldPos.y ) * uMacroScale );
          vec3 rockMacro = texture2D( map, mUvX ).rgb * (triBlend.x + triBlend.y * 0.5)
                         + texture2D( map, mUvZ ).rgb * (triBlend.z + triBlend.y * 0.5);

          // High-frequency close-range micro-grit detail (only sampled within 220m — saves 2 fetches on far pixels!)
          float triCamDist = length( cameraPosition - vTriWorldPos );
          float triNearWeight = 1.0 - smoothstep( 40.0, 220.0, triCamDist );
          vec3 rockCol = mix( rockDetail, rockMacro, 0.36 );
          if ( triNearWeight > 0.02 ) {
            vec3 microTex = texture2D( map, uvX * 4.6 ).rgb * (triBlend.x + triBlend.y * 0.5)
                          + texture2D( map, uvZ * 4.6 ).rgb * (triBlend.z + triBlend.y * 0.5);
            rockCol = mix( rockCol, rockCol * ( 0.72 + 0.58 * microTex ), triNearWeight * 0.42 );
          }

          // Shared macro geological fBM + detail noise (computed once & reused for mineral tint, strata warp, meadows & snow!)
          float macroPatch = triFbm( vTriWorldPos.xz * 0.0072 );
          float detailPatch = triNoise( vTriWorldPos.xz * 0.032 );
          vec3 mineralTone = mix( vec3( 0.91, 0.94, 0.98 ), vec3( 1.08, 1.02, 0.93 ), macroPatch );

          rockCol *= uRockTint * mineralTone;
          // Boost micro crevice contrast for photographic rock definition
          rockCol = clamp( (rockCol - 0.35) * 1.18 + 0.35, 0.04, 1.28 );

          // Sedimentary strata bands + warm ochre/rust mineral veins + vertical weathering streaks
          float warpN = (macroPatch - 0.5) * 24.0;
          float strataWave = sin( (vTriWorldPos.y + warpN) * (uIsMoab > 0.5 ? 0.19 : 0.13) );
          float fineStrata = sin( (vTriWorldPos.y + warpN * 0.4) * (uIsMoab > 0.5 ? 0.65 : 0.48) );
          float strataMask = smoothstep( -0.35, 0.78, strataWave * 0.7 + fineStrata * 0.3 );
          float streakN = triNoise( vec2( (vTriWorldPos.x + vTriWorldPos.z) * 0.032, vTriWorldPos.y * 0.005 ) );
          float mineralVeins = smoothstep( 0.46, 0.84, streakN ) * (1.0 - smoothstep(0.55, 0.85, triNW.y));

          rockCol = mix( rockCol, rockCol * (uStrataTint * 1.38), strataMask * (uIsMoab > 0.5 ? 0.58 : 0.28) );
          rockCol = mix( rockCol, rockCol * uStrataTint * 1.25, mineralVeins * (uIsMoab > 0.5 ? 0.35 : 0.42) );

          // Vertical dark alpine water-seepage staining on tall sheer cliffs
          float seep = smoothstep( 0.62, 0.92, detailPatch * 0.65 + streakN * 0.35 );
          rockCol *= (1.0 - seep * 0.22 * (1.0 - triNW.y));

          float valleyMask = ${isTerrain ? 'vBiome.r' : '0.0'};
          float creviceAO = ${isTerrain ? 'vBiome.g' : '1.0'};
          float snowBias = ${isTerrain ? 'vBiome.b' : '0.0'};

          // Geological Crevice Ambient Occlusion (gully concavity + strata undercuts + micro-fracture cavities)
          float strataCavity = 1.0 - smoothstep( -0.10, -0.82, strataWave ) * (1.0 - triNW.y) * (uIsMoab > 0.5 ? 0.25 : 0.17);
          float rockLum = dot( rockDetail, vec3( 0.299, 0.587, 0.114 ) );
          float microCavity = mix( 0.82, 1.06, smoothstep( 0.16, 0.62, rockLum ) );
          float geoCreviceAO = clamp( creviceAO * strataCavity * mix( 1.0, microCavity, 0.72 * (1.0 - valleyMask * 0.65) ), 0.56, 1.12 );

          // Ledge & slope vegetation (alpine spruce-moss, Tianmen jungle, WV fiery autumn, Cape fynbos)
          vec3 ledgeCol = uLedgeColor * (0.72 + 0.52 * detailPatch);
          if ( uIsAutumn > 0.5 ) {
            vec3 autCrimson = vec3(0.54, 0.14, 0.07);
            vec3 autGold = vec3(0.74, 0.44, 0.10);
            vec3 autGreen = vec3(0.16, 0.30, 0.12);
            vec3 autMix = mix( autGreen, autGold, smoothstep(0.32, 0.68, macroPatch) );
            autMix = mix( autMix, autCrimson, smoothstep(0.58, 0.86, detailPatch) );
            ledgeCol = autMix * (0.78 + 0.42 * rockDetail.g);
          } else if ( uIsTianmen > 0.5 ) {
            // Vibrant emerald jungle moss capping every karst ledge & upper ridge
            ledgeCol = mix( vec3(0.10, 0.28, 0.12), vec3(0.24, 0.48, 0.16), detailPatch );
          }

          float ledgeSlope = smoothstep( uIsTianmen > 0.5 ? 0.52 : 0.72, uIsTianmen > 0.5 ? 0.80 : 0.90, triNW.y );
          float ledgeWeight = ledgeSlope * (uIsMoab > 0.5 ? 0.24 : (uIsTianmen > 0.5 ? 0.86 : 0.88));
          vec3 surfaceCol = mix( rockCol, ledgeCol, ledgeWeight );

          // Lush sunlit valley pasture meadow (Lauterbrunnen / Yosemite / WV / Twin Falls / Kjerag / Rio / Cape)
          if ( uHasMeadow > 0.5 && valleyMask > 0.01 ) {
            vec3 mDet = texture2D( uMeadowMap, vTriWorldPos.xz / 44.0 ).rgb;
            vec3 mMac = texture2D( uMeadowMap, vTriWorldPos.xz / 180.0 ).rgb;
            vec3 meadowCol = mix( mDet, mMac, 0.35 ) * uMeadowTint;
            // Subtle sunlit emerald-to-golden-green pasture patchwork
            vec3 sunnyPasture = meadowCol * vec3(1.16, 1.18, 0.78);
            meadowCol = mix( meadowCol * 0.84, sunnyPasture, smoothstep(0.28, 0.76, macroPatch) );
            float floorFlat = smoothstep( 0.52, 0.84, triNW.y );
            surfaceCol = mix( surfaceCol, meadowCol, valleyMask * floorFlat );
          }

          // High-altitude glacier snowfields & snow-capped ridges (Lauterbrunnen / Kjerag!)
          float snowAmt = 0.0;
          if ( uHasSnow > 0.5 ) {
            float snowLine = 408.0 + (macroPatch - 0.5) * 95.0 + snowBias * 45.0;
            float altSnow = smoothstep( snowLine, snowLine + 95.0, vTriWorldPos.y );
            float slopeSnow = smoothstep( 0.32, 0.68, triNW.y + (detailPatch - 0.5) * 0.24 );
            snowAmt = clamp( altSnow * slopeSnow, 0.0, 1.0 );
            // Crisp snow with subtle cool glacial tint on shaded facets
            vec3 glacierCol = mix( vec3(0.76, 0.86, 0.98), uSnowColor, smoothstep(0.38, 0.82, triNW.y) );
            surfaceCol = mix( surfaceCol, glacierCol, snowAmt );
          }

          // Subtle direct crevice depth contrast (primary indirect occlusion applied in aomap_fragment!)
          float triAoNorm = clamp( (geoCreviceAO - 0.56) / 0.56, 0.0, 1.0 );
          surfaceCol *= mix( 0.86, 1.04, triAoNorm );

          // Sun-grazing cliff-crest warm golden rim + cool atmospheric Fresnel separates cliff & arch silhouettes!
          vec3 triViewDir = normalize( cameraPosition - vTriWorldPos );
          float triViewGraz = 1.0 - max( dot( triNW, triViewDir ), 0.0 );
          float triFres = pow( triViewGraz, 3.2 );
          float triSunDotN = dot( triNW, uSunDir );
          float triWallMask = ( 1.0 - smoothstep( 0.56, 0.90, triNW.y ) ) * ( 1.0 - valleyMask * 0.72 );
          float triSunRim = smoothstep( 0.04, 0.72, triSunDotN ) * pow( triViewGraz, 2.2 ) * triWallMask;
          vec3 rimTint = uIsMoab > 0.5
            ? vec3( 1.0, 0.64, 0.34 )
            : ( uIsTianmen > 0.5 ? vec3( 0.76, 0.88, 0.94 ) : vec3( 0.68, 0.85, 1.0 ) );
          vec3 warmSunRimTint = uIsMoab > 0.5
            ? vec3( 1.0, 0.72, 0.36 )
            : mix( vec3( 1.0, 0.86, 0.58 ), uSunScatColor, 0.55 );
          float rimStrength = ( uIsMoab > 0.5 ? 0.22 : 0.14 ) * ( 1.0 - valleyMask * 0.7 );
          surfaceCol += rimTint * triFres * rimStrength;
          surfaceCol += warmSunRimTint * triSunRim * ( uIsMoab > 0.5 ? 0.24 : 0.18 ) * mix( 0.65, 1.12, triAoNorm );
          diffuseColor.rgb *= surfaceCol;
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          // Fast Physically Calibrated Rock Roughness (zero extra tri-planar texture fetches!)
          float triRough = clamp( 0.96 - rockLum * 0.36 + (1.0 - microCavity) * 0.30, 0.42, 0.98 );
          float roughnessFactor = clamp( roughness * triRough, 0.36, 0.98 );
          // Wet seepage streaks catch subtle glossy sky sheen; snow is crisper/glossier
          roughnessFactor = mix( roughnessFactor, 0.44, seep * 0.45 * (1.0 - triNW.y) );
          roughnessFactor = mix( roughnessFactor, 0.48, snowAmt * 0.78 );
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          // True World-Space Tri-Planar Normal Mapping (zero UV seam distortion on sheer cliffs!)
          vec3 nDetX = texture2D( normalMap, uvX ).xyz * 2.0 - 1.0;
          vec3 nDetY = texture2D( normalMap, uvY ).xyz * 2.0 - 1.0;
          vec3 nDetZ = texture2D( normalMap, uvZ ).xyz * 2.0 - 1.0;

          float nScale = uNormalStrength * (1.0 - valleyMask * smoothstep(0.6, 0.9, triNW.y) * 0.65) * (1.0 - snowAmt * 0.62);
          nDetX.xy *= nScale;
          nDetY.xy *= nScale;
          nDetZ.xy *= nScale;

          // Swizzle tangent normals into world axes (whiteout blend, safe non-zero sign)
          float sxN = triNW.x >= 0.0 ? 1.0 : -1.0;
          float syN = triNW.y >= 0.0 ? 1.0 : -1.0;
          float szN = triNW.z >= 0.0 ? 1.0 : -1.0;
          vec3 wnX = vec3( triNW.x, nDetX.y + triNW.y, nDetX.x * sxN + triNW.z );
          vec3 wnY = vec3( nDetY.x + triNW.x, triNW.y, nDetY.y * syN + triNW.z );
          vec3 wnZ = vec3( nDetZ.x * szN + triNW.x, nDetZ.y + triNW.y, triNW.z );

          vec3 perturbedWorldN = normalize( wnX * triBlend.x + wnY * triBlend.y + wnZ * triBlend.z );
          normal = normalize( ( viewMatrix * vec4( perturbedWorldN, 0.0 ) ).xyz );
          `
        )
        .replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
          // Geological Crevice Ambient Occlusion on indirect sky/IBL bounce
          reflectedLight.indirectDiffuse *= geoCreviceAO;
          reflectedLight.indirectSpecular *= mix( 1.0, geoCreviceAO, 0.80 );
          // Subtle cool alpine sky ambient bounce in deep shadow troughs + warm golden cliff-crest grazing lift
          float triShadowTrough = smoothstep( 0.18, -0.58, triSunDotN ) * ( 1.0 - valleyMask * 0.55 );
          vec3 triShadowBounce = uIsMoab > 0.5
            ? vec3( 0.13, 0.09, 0.15 )
            : mix( vec3( 0.08, 0.15, 0.27 ), uSkyZenithHaze * uSkyZenithHaze * 0.30, 0.45 );
          reflectedLight.indirectDiffuse += triShadowBounce * triShadowTrough * ( 0.12 + 0.14 * ( 1.0 - triAoNorm ) ) * ( 1.0 - snowAmt * 0.55 ) * diffuseColor.rgb;
          reflectedLight.directDiffuse += ( warmSunRimTint * warmSunRimTint ) * triSunRim * ( uIsMoab > 0.5 ? 0.22 : 0.16 ) * diffuseColor.rgb;
          `
        )
        .replace(
          '#include <fog_fragment>',
          `#ifdef USE_FOG
            vec3 atmoToFrag = vTriWorldPos - cameraPosition;
            float atmoDist = length( atmoToFrag );
            vec3 atmoRay = atmoToFrag / max( atmoDist, 1e-4 );

            // Height-layered optical density: luminous valley air mist below, crisp peaks above
            float atmoHCam = max( 0.0, cameraPosition.y - uValleyBaseY );
            float atmoHFrag = max( 0.0, vTriWorldPos.y - uValleyBaseY );
            float atmoAvgH = 0.5 * ( atmoHCam + atmoHFrag );
            float atmoHeightScale = exp( -atmoAvgH * 0.0022 );
            float atmoValleyMist = exp( -atmoHFrag * 0.0056 ) * ( 1.0 - exp( -atmoDist * 0.00052 ) ) * 0.22 * uAtmoStrength;

            #ifdef FOG_EXP2
              float atmoEffDensity = fogDensity * mix( 0.64, 1.24, atmoHeightScale );
              float atmoFogFactor = 1.0 - exp( -atmoEffDensity * atmoEffDensity * vFogDepth * vFogDepth );
            #else
              float atmoFogFactor = smoothstep( fogNear, fogFar, vFogDepth );
            #endif
            atmoFogFactor = clamp( atmoFogFactor + atmoValleyMist, 0.0, 0.96 );

            // Altitude-graded aerial perspective tint + warm Sun-Direction Mie Forward Scattering!
            float atmoRidgeElev = smoothstep( 120.0, 560.0, atmoHFrag );
            vec3 atmoAerialCol = mix( fogColor, mix( fogColor, uSkyZenithHaze, 0.38 ), atmoRidgeElev );

            float atmoSunDot = max( dot( atmoRay, uSunDir ), 0.0 );
            float atmoMieWide = pow( atmoSunDot, 3.0 ) * 0.22;
            float atmoMieTight = pow( atmoSunDot, 11.0 ) * 0.36;
            float atmoMieMask = smoothstep( 110.0, 1450.0, atmoDist );
            atmoAerialCol = min( vec3( 1.0 ), atmoAerialCol + uSunScatColor * ( atmoMieWide + atmoMieTight ) * atmoMieMask * uAtmoStrength );

            gl_FragColor.rgb = mix( gl_FragColor.rgb, atmoAerialCol, atmoFogFactor );
          #endif`
        );
    };

    return mat;
  }

  /**
   * Universal 360° Equirectangular Skybox Dome + PMREM Image-Based Lighting (IBL) for ALL 11 Drop Zones.
   * Race-safe generation guard + cached skybox textures + clean envRT disposal prevent GPU leaks on switches.
   */
  _buildSkybox(course) {
    const gen = this._buildGen;
    const envIntensity =
      course.id === 'dubai' ? 0.78 :
      course.id === 'rio' || course.id === 'tablemountain' ? 0.70 :
      course.id === 'kjerag' ? 0.66 : 0.62;

    const applyPMREM = (tex) => {
      if (gen !== this._buildGen) return;
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      if (this.envRT) {
        this.envRT.dispose();
        this.envRT = null;
      }
      this.envRT = this.pmrem.fromEquirectangular(tex);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = envIntensity;
    };

    let entry = this.skyTexCache.get(course.skybox);
    if (!entry) {
      entry = { tex: null, loaded: false, waiters: [] };
      entry.tex = this.loader.load(course.skybox, (tex) => {
        entry.loaded = true;
        for (const fn of entry.waiters) fn(tex);
        entry.waiters.length = 0;
      });
      entry.tex.colorSpace = THREE.SRGBColorSpace;
      entry.tex.wrapS = THREE.RepeatWrapping;
      entry.tex.wrapT = THREE.ClampToEdgeWrapping;
      this.skyTexCache.set(course.skybox, entry);
    }

    if (entry.loaded) {
      applyPMREM(entry.tex);
    } else {
      entry.waiters.push(applyPMREM);
    }

    const skyGeo = new THREE.SphereGeometry(4300, 48, 32);
    const skyMat = new THREE.MeshBasicMaterial({
      map: entry.tex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.renderOrder = -10;
    // Align hero horizon features directly down -Z and hide panorama seam behind camera (+Z)
    this.skyDome.rotation.y =
      course.id === 'lauterbrunnen' ? Math.PI * 0.50 :
      course.id === 'moab' ? Math.PI * 0.42 :
      course.id === 'tianmen' ? Math.PI * 0.48 :
      course.id === 'kjerag' ? Math.PI * 0.48 :
      course.id === 'rio' ? Math.PI * 0.45 :
      course.id === 'tablemountain' ? Math.PI * 0.48 : Math.PI * 0.46;
    this.skyOffsetY = course.id === 'lauterbrunnen' ? -130 : -70;
    this.worldGroup.add(this.skyDome);
  }

  /**
   * Lazily creates crisp radial-gradient additive textures (strictly 0 alpha before quad edge!)
   * for the Cinematic Sun Disc & Atmospheric Mie Halo Corona.
   */
  _getSunTextures() {
    if (this._sunDiscTex && this._sunHaloTex) {
      return { discTex: this._sunDiscTex, haloTex: this._sunHaloTex };
    }

    // 1. Blazing Sun Core + Inner Photosphere Bloom (256x256, zero hard quad edge)
    const c1 = document.createElement('canvas');
    c1.width = 256;
    c1.height = 256;
    const g1 = c1.getContext('2d');
    const grad1 = g1.createRadialGradient(128, 128, 0, 128, 128, 124);
    grad1.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad1.addColorStop(0.11, 'rgba(255, 254, 245, 0.98)');
    grad1.addColorStop(0.20, 'rgba(255, 244, 212, 0.68)');
    grad1.addColorStop(0.38, 'rgba(255, 224, 170, 0.22)');
    grad1.addColorStop(0.68, 'rgba(255, 200, 136, 0.04)');
    grad1.addColorStop(0.95, 'rgba(255, 190, 120, 0.0)');
    grad1.addColorStop(1.0, 'rgba(255, 190, 120, 0.0)');
    g1.fillStyle = grad1;
    g1.fillRect(0, 0, 256, 256);
    this._sunDiscTex = new THREE.CanvasTexture(c1);
    this._sunDiscTex.colorSpace = THREE.SRGBColorSpace;

    // 2. Wide Soft Atmospheric Corona + Ultra-Delicate Optical Diffraction Whisper
    const c2 = document.createElement('canvas');
    c2.width = 256;
    c2.height = 256;
    const g2 = c2.getContext('2d');
    const grad2 = g2.createRadialGradient(128, 128, 0, 128, 128, 124);
    grad2.addColorStop(0.0, 'rgba(255, 248, 228, 0.54)');
    grad2.addColorStop(0.18, 'rgba(255, 232, 188, 0.30)');
    grad2.addColorStop(0.42, 'rgba(255, 210, 152, 0.11)');
    grad2.addColorStop(0.72, 'rgba(255, 190, 126, 0.025)');
    grad2.addColorStop(0.96, 'rgba(255, 180, 115, 0.0)');
    grad2.addColorStop(1.0, 'rgba(255, 180, 115, 0.0)');
    g2.fillStyle = grad2;
    g2.fillRect(0, 0, 256, 256);

    // Subtle 6-spoke soft lens flare whisper fading cleanly well inside the circular mask
    g2.save();
    g2.translate(128, 128);
    g2.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      g2.save();
      g2.rotate((i * Math.PI) / 3 + 0.28);
      const rayGrad = g2.createLinearGradient(-102, 0, 102, 0);
      rayGrad.addColorStop(0.0, 'rgba(255, 235, 196, 0.0)');
      rayGrad.addColorStop(0.28, 'rgba(255, 235, 196, 0.05)');
      rayGrad.addColorStop(0.5, 'rgba(255, 246, 224, 0.14)');
      rayGrad.addColorStop(0.72, 'rgba(255, 235, 196, 0.05)');
      rayGrad.addColorStop(1.0, 'rgba(255, 235, 196, 0.0)');
      g2.fillStyle = rayGrad;
      g2.beginPath();
      g2.ellipse(0, 0, 102, 4.5, 0, 0, Math.PI * 2);
      g2.fill();
      g2.restore();
    }
    g2.restore();

    this._sunHaloTex = new THREE.CanvasTexture(c2);
    this._sunHaloTex.colorSpace = THREE.SRGBColorSpace;

    return { discTex: this._sunDiscTex, haloTex: this._sunHaloTex };
  }

  /**
   * Cinematic Sun Disc & Atmospheric Mie Corona positioned far along course.sunPos
   * (fog: false, depthTest: true so cliffs & skyscrapers naturally occlude the sun!).
   */
  _buildSunDisc(course) {
    const { discTex, haloTex } = this._getSunTextures();
    this.sunDir.copy(course.sunPos || new THREE.Vector3(480, 560, -320)).normalize();

    const isDubai = course.id === 'dubai';
    const isGoldenSunset = course.id === 'moab' || course.id === 'wadirum' || course.id === 'rio' || course.id === 'tablemountain';

    const sunGroup = new THREE.Group();
    sunGroup.position.copy(this.sunDir).multiplyScalar(3750);

    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: course.sunColor || 0xffe4b8,
      transparent: true,
      opacity: isDubai ? 0.34 : isGoldenSunset ? 0.84 : 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    const haloScale = isDubai ? 1150 : isGoldenSunset ? 2150 : 1850;
    haloSprite.scale.set(haloScale, haloScale, 1);
    haloSprite.renderOrder = -2;
    sunGroup.add(haloSprite);

    const coreMat = new THREE.SpriteMaterial({
      map: discTex,
      color: isDubai ? 0xd4e6ff : 0xffffff,
      transparent: true,
      opacity: isDubai ? 0.56 : 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
    const coreSprite = new THREE.Sprite(coreMat);
    const coreScale = isDubai ? 420 : isGoldenSunset ? 700 : 600;
    coreSprite.scale.set(coreScale, coreScale, 1);
    coreSprite.renderOrder = -1;
    sunGroup.add(coreSprite);

    this.sunGroup = sunGroup;
    this.worldGroup.add(sunGroup);
  }

  _buildTerrain(course, terrainMat) {
    const segX = 144;
    const segZ = 180;
    const innerSpanX = 440;
    const outerSpanX = 2600; // 5.2 KM wide continuous mountain range left & right!
    const zStart = 720;
    const zEnd = -3400;      // 4.1 KM deep down-valley so terrain never cuts off ahead!
    const lengthZ = zStart - zEnd;

    const geo = new THREE.PlaneGeometry(2, lengthZ, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const biome = new Float32Array(pos.count * 3);

    // Piecewise X packing:
    // - Inner 68% of grid packs razor-sharp ~3.2m resolution onto active canyon walls (0..440m)
    // - Outer 28% sweeps seamlessly out across vast multi-ridge mountain ranges (440m..2600m)
    // - Outermost boundary drops smoothly to a solid grounded skirt (-220m) so ZERO undersides ever show!
    for (let i = 0; i < pos.count; i++) {
      const normX = pos.getX(i); // -1 .. +1
      const ax = Math.abs(normX);
      const sx = Math.sign(normX);
      let localX;
      if (ax <= 0.68) {
        const u = ax / 0.68;
        localX = sx * Math.pow(u, 1.55) * innerSpanX;
      } else {
        const u = (ax - 0.68) / 0.32;
        localX = sx * (innerSpanX + Math.pow(u, 1.45) * (outerSpanX - innerSpanX));
      }

      const localZ = pos.getZ(i);
      // CRITICAL: +localZ preserves PlaneGeometry +Y upward front-face winding (never negate Z!)
      const worldZ = zEnd + (localZ + lengthZ * 0.5);
      const cx = course.centerX(worldZ);
      const worldX = cx + localX;
      let y = sampleTerrainHeight(course, worldX, worldZ);

      // Rolling secondary mountain massifs beyond the canyon rim (440m..2450m)
      if (!course.flatOuterTerrain && Math.abs(localX) > innerSpanX) {
        const farT = THREE.MathUtils.clamp((Math.abs(localX) - innerSpanX) / (outerSpanX - innerSpanX), 0, 1);
        const massif = ridgedFbm(worldX * 0.0018, worldZ * 0.0018, 4) * 320 * Math.sin(farT * Math.PI * 0.85);
        y += massif * (course.id === 'moab' || course.id === 'wadirum' ? 0.55 : 0.95);
      }

      // Grounded solid outer perimeter skirt so you NEVER see behind or underneath any mountain edge!
      const isOuterEdge = ax > 0.985 || worldZ > zStart - 35 || worldZ < zEnd + 35;
      if (!course.flatOuterTerrain && isOuterEdge) {
        y = -240;
      }

      pos.setXYZ(i, worldX, y, worldZ);
    }

    geo.computeVertexNormals();
    const norm = geo.attributes.normal;

    // Second pass: compute clean per-vertex biome masks (r=valleyMeadow, g=creviceAO, b=snowBias)
    const gridStride = segX + 1;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i);
      const fl = course.floorY(z);
      const cx = course.centerX(z);
      const adx = Math.abs(x - cx);
      const hw = course.halfWidth(z);

      // Valley meadow floor factor (1 on valley floor, fades smoothly at cliff talus base)
      const widthMask = 1.0 - THREE.MathUtils.smoothstep(adx, hw * 0.58, hw * 0.94);
      const heightMask = 1.0 - THREE.MathUtils.smoothstep(y, fl + 12, fl + 42);
      const valleyMeadow = widthMask * heightMask;

      // Local Laplacian concavity AO: darkens glacial gullies & cliff creases, subtly lifts sunlit ribs
      const ix = i % gridStride;
      const iz = (i - ix) / gridStride;
      let concavityAO = 1.0;
      if (ix > 0 && ix < segX && iz > 0 && iz < segZ) {
        const yAvg = 0.25 * (
          pos.getY(i - 1) + pos.getY(i + 1) +
          pos.getY(i - gridStride) + pos.getY(i + gridStride)
        );
        const lap = y - yAvg;
        concavityAO = THREE.MathUtils.clamp(1.0 + lap * 0.016, 0.76, 1.08);
      }

      // Subtle gorge ambient occlusion (deep cliff base shadowed slightly, sunlit rims bright)
      const wallH = Math.max(120, course.wallHeight(z, x >= cx ? 1 : -1));
      const heightFrac = THREE.MathUtils.clamp((y - fl) / wallH, 0, 1.4);
      const creviceAO = (0.79 + 0.23 * THREE.MathUtils.smoothstep(heightFrac, 0.0, 0.75) + (ny > 0.7 ? 0.04 : 0)) * concavityAO;

      // Organic snowline variation
      const snowBias = fbm2D(x * 0.008, z * 0.008, 2);

      biome[i * 3] = valleyMeadow;
      biome[i * 3 + 1] = THREE.MathUtils.clamp(creviceAO, 0.64, 1.08);
      biome[i * 3 + 2] = snowBias;
    }

    geo.setAttribute('aBiome', new THREE.BufferAttribute(biome, 3));
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    terrain.castShadow = true;
    this.worldGroup.add(terrain);
  }

  /**
   * Solid 360° Distant Horizon Mountain Collar (1 draw call!):
   * Wraps completely around the world from 2.1km to 4.0km so banking 90° in wide 106° FPV
   * NEVER reveals empty skybox void behind or under the side mountains!
   */
  _buildHorizonMountains(course, rockPropMat) {
    const radialSegs = 6;
    const angularSegs = 72;
    const innerR = 2050;
    const outerR = 4050;
    const centerZ = -900;

    const positions = [];
    const uvs = [];
    const indices = [];

    const isDesert = course.id === 'moab' || course.id === 'wadirum';
    const baseHeight = isDesert ? 210 : course.id === 'tianmen' ? 380 : 440;
    const peakAmp = isDesert ? 220 : course.hasSnowPeaks ? 520 : 340;

    for (let ir = 0; ir <= radialSegs; ir++) {
      const tr = ir / radialSegs; // 0 inner grounded -> 1 outer grounded skirt
      const radius = THREE.MathUtils.lerp(innerR, outerR, tr);
      // Bell-shaped ridge profile grounded cleanly at both inner & outer rings!
      const ridgeEnv = Math.sin(tr * Math.PI);
      for (let ia = 0; ia <= angularSegs; ia++) {
        const ang = (ia / angularSegs) * Math.PI * 2;
        const wx = Math.cos(ang) * radius;
        const wz = centerZ + Math.sin(ang) * radius;

        let y;
        if (ir === 0 || ir === radialSegs) {
          y = -240; // Solid underground skirt preventing any gap under the horizon!
        } else {
          const macroRidge = ridgedFbm(wx * 0.0012, wz * 0.0012, 4);
          const detail = fbm2D(wx * 0.0038, wz * 0.0038, 3) * 75;
          // Stepped flat mesas for Moab/Wadi Rum, sharp alpine arêtes for Swiss Alps/Yosemite/Tianmen
          let h = baseHeight + macroRidge * peakAmp + detail;
          if (isDesert) {
            h = Math.round(h / 55) * 55;
          }
          y = -60 + h * Math.pow(ridgeEnv, 0.72);
        }

        positions.push(wx, y, wz);
        uvs.push(ia / 6, tr * 2);
      }
    }

    const stride = angularSegs + 1;
    for (let ir = 0; ir < radialSegs; ir++) {
      for (let ia = 0; ia < angularSegs; ia++) {
        const a = ir * stride + ia;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, rockPropMat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    this.worldGroup.add(mesh);
  }

  /**
   * Monumental 3D Snow-Capped Bernese Oberland Alpine Peaks (Jungfrau/Eiger/Mönch)
   * rising dramatically behind the Lauterbrunnen valley — 1 single draw call!
   */
  _buildDistantSnowPeaks(course, rockPropMat) {
    const segX = 72;
    const segZ = 34;
    const widthX = 2850;
    const depthZ = 1080;
    const centerZ = -2460;
    const endCx = course.centerX(-1950);

    const geo = new THREE.PlaneGeometry(widthX, depthZ, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;

    // 5 iconic towering alpine peaks framing the down-valley vista
    const heroPeaks = [
      { x: endCx - 660, z: -2360, h: 760, rx: 410, rz: 360 }, // Left Breithorn/Jungfrau shoulder
      { x: endCx - 210, z: -2520, h: 890, rx: 370, rz: 340 }, // Center-left snow giant
      { x: endCx + 240, z: -2600, h: 830, rx: 390, rz: 350 }, // Center-right glacier massif
      { x: endCx + 720, z: -2380, h: 740, rx: 420, rz: 340 }, // Right Eiger/Mönch flank
      { x: endCx + 20,  z: -2220, h: 520, rx: 280, rz: 240 }, // Mid-valley saddle glacier
    ];

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = endCx + lx;
      const wz = centerZ + lz;

      // Smoothly taper front edge (near z = -1920) down below valley floor so zero floating seam
      const frontFade = THREE.MathUtils.smoothstep(-wz, 1940, 2180);
      const sideFade = 1.0 - THREE.MathUtils.smoothstep(Math.abs(lx), 980, 1420);

      let peakH = 0;
      for (const pk of heroPeaks) {
        const dx = (wx - pk.x) / pk.rx;
        const dz = (wz - pk.z) / pk.rz;
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d < 1.35) {
          // Sharp pyramidal alpine peak profile (concave glacial cirques!)
          const cone = Math.pow(Math.max(0, 1.0 - d / 1.35), 1.45) * pk.h;
          peakH = Math.max(peakH, cone);
        }
      }

      // Sharp ridged-multifractal alpine arêtes and snow couloirs
      const ridge = ridgedFbm(wx * 0.0028, wz * 0.0028, 4) * 265;
      const crag = fbm2D(wx * 0.009, wz * 0.009, 3) * 44;
      const y = -20 + (peakH + ridge * (0.35 + peakH / 900) + crag) * frontFade * sideFade;

      pos.setXYZ(i, wx, y, wz);
    }

    geo.computeVertexNormals();
    const peaksMesh = new THREE.Mesh(geo, rockPropMat);
    peaksMesh.receiveShadow = false;
    peaksMesh.castShadow = false;
    this.worldGroup.add(peaksMesh);
  }

  /**
   * Next-Gen Specular Water Realism (Glacial Rivers & Norwegian Fjord):
   * - Dual-layer scrolling normal wave perturbation
   * - Schlick Fresnel sky reflection + PMREM skybox reflections
   * - Crisp sunlit specular glitter highlights aligned with course.sunPos
   * - Feathered animated shoreline foam (zero hard polygon bank edges!)
   */
  _buildRiver(course) {
    const segZ = 150;
    const zStart = 20;
    const zEnd = -1960;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iz = 0; iz <= segZ; iz++) {
      const tz = iz / segZ;
      const z = zStart + (zEnd - zStart) * tz;
      const riverCenter = course.centerX(z) + Math.sin(z * 0.0085) * 15;
      const riverHalfW = (course.id === 'twinfalls' ? 16 : course.id === 'kjerag' ? 19 : 12.5) + tz * 10.5;
      const yL = sampleTerrainHeight(course, riverCenter - riverHalfW * 0.5, z);
      const yC = sampleTerrainHeight(course, riverCenter, z);
      const yR = sampleTerrainHeight(course, riverCenter + riverHalfW * 0.5, z);
      const y = Math.max(yL, yC, yR, course.floorY(z)) + 0.55;

      positions.push(riverCenter - riverHalfW, y, z);
      positions.push(riverCenter + riverHalfW, y, z);
      uvs.push(0, tz * 26, 1, tz * 26);
    }
    for (let iz = 0; iz < segZ; iz++) {
      const a = iz * 2;
      // +X cross -Z = +Y upward front-face winding!
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    // RepeatWrapping in both S & T so dual-layer scrolling wave UVs never clamp/streak
    const riverTex = this._loadTex('./textures/river_water.png', true, [1, 1], false);
    const tint =
      course.id === 'lauterbrunnen' ? 0x4e868c :
      course.id === 'kjerag' ? 0x2e6472 :
      course.id === 'newriver' ? 0x3d6d68 :
      course.id === 'twinfalls' ? 0x3e747a : 0x467a84;

    const sunDirVec = (course.sunPos ? course.sunPos.clone() : new THREE.Vector3(480, 560, -320)).normalize();
    const valleyBaseY = typeof course.floorY === 'function' ? course.floorY(-800) : 16.0;
    const riverUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: sunDirVec },
      uSunColorLin: { value: new THREE.Color(course.sunColor || 0xffe4b8) },
      uSkyReflectLin: { value: new THREE.Color(course.hemiSky || 0x8cc0f8) },
      uDeepColorLin: { value: new THREE.Color(course.riverColor || 0x1b6b7a).multiplyScalar(0.32) },
      uShallowColorLin: { value: new THREE.Color(tint) },
      uFoamColorLin: { value: new THREE.Color(0xdbe7ee) },
      uSunScatColor: { value: hexToSRGBVec3(course.sunColor || 0xffe4b8) },
      uSkyZenithHaze: { value: hexToSRGBVec3(course.hemiSky || course.fogColor || 0x8cc0f8) },
      uValleyBaseY: { value: valleyBaseY },
    };

    const riverMat = new THREE.MeshStandardMaterial({
      map: riverTex,
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });

    riverMat.customProgramCacheKey = () => `nextgen_river_v2_${course.id}`;

    riverMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, riverUniforms);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vWaterWorldPos;
          varying vec2 vWaterUv;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vWaterWorldPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
          vWaterUv = uv;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform vec3 uSunColorLin;
          uniform vec3 uSkyReflectLin;
          uniform vec3 uDeepColorLin;
          uniform vec3 uShallowColorLin;
          uniform vec3 uFoamColorLin;
          uniform vec3 uSunScatColor;
          uniform vec3 uSkyZenithHaze;
          uniform float uValleyBaseY;
          varying vec3 vWaterWorldPos;
          varying vec2 vWaterUv;

          float wHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }
          float wNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x),
              mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }
          float waterWaveHeight(vec2 xz, float t) {
            // Dual-layer scrolling wave swells + fine opposing capillary ripples
            vec2 p1 = vec2(xz.x * 0.22 + sin(xz.y * 0.05) * 0.6, xz.y * 0.16 + t * 2.15);
            vec2 p2 = vec2(xz.x * 0.36 - t * 0.72, xz.y * 0.28 + t * 1.48);
            vec2 p3 = vec2(xz.x * 0.88 + t * 1.25, xz.y * 0.74 + t * 3.10);
            float layerA = wNoise(p1) * 0.55 + sin(p1.y * 2.4 + p1.x * 1.3) * 0.14;
            float layerB = wNoise(p2) * 0.38 + cos(p2.x * 2.1 - p2.y * 1.8) * 0.10;
            float capillary = wNoise(p3) * 0.22;
            return layerA + layerB + capillary;
          }`
        )
        .replace(
          '#include <map_fragment>',
          `
          // Dual-layer scrolling river current texture lookup
          vec2 uvA = vWaterUv + vec2( 0.0, -uTime * 0.54 );
          vec2 uvB = vWaterUv * vec2( 1.35, 1.25 ) + vec2( uTime * 0.07, -uTime * 0.36 );
          vec3 texA = texture2D( map, uvA ).rgb;
          vec3 texB = texture2D( map, uvB ).rgb;
          vec3 flowTex = mix( texA, texB, 0.45 );

          // Soft feathered organic shoreline mask & subtle natural whitewater wisps (never stark white rails!)
          float edgeDist = min( vWaterUv.x, 1.0 - vWaterUv.x );
          float shoreWave = ( wNoise( vec2( vWaterWorldPos.z * 0.095 + uTime * 1.1, vWaterWorldPos.x * 0.12 ) ) - 0.5 ) * 0.068;
          float bankDist = edgeDist + shoreWave;
          float bankAlpha = smoothstep( 0.0, 0.095, bankDist );

          float foamN1 = wNoise( vec2( vWaterWorldPos.x * 0.34, vWaterWorldPos.z * 0.28 + uTime * 2.5 ) );
          float foamN2 = wNoise( vec2( vWaterWorldPos.x * 0.72 - uTime * 0.6, vWaterWorldPos.z * 0.64 + uTime * 3.4 ) );
          float shoreFoam = ( 1.0 - smoothstep( 0.015, 0.115, bankDist ) ) * smoothstep( 0.44, 0.82, foamN1 * 0.65 + foamN2 * 0.35 + flowTex.g * 0.16 ) * 0.48;
          float rapidFoam = smoothstep( 0.78, 0.96, ( texA.r + texB.g ) * 0.55 ) * 0.22;
          float waterFoam = clamp( shoreFoam + rapidFoam, 0.0, 0.75 );

          // Deep natural glacial alpine teal-blue absorption (photographic from 200m up, never neon cyan!)
          float centerDepth = smoothstep( 0.05, 0.32, edgeDist );
          vec3 waterBody = mix( uShallowColorLin, uDeepColorLin, centerDepth );
          waterBody *= ( 0.70 + 0.32 * flowTex );
          waterBody = mix( waterBody, uFoamColorLin, waterFoam * 0.56 );

          diffuseColor.rgb = waterBody;
          diffuseColor.a = opacity * bankAlpha * mix( 0.92, 1.0, waterFoam );
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          float roughnessFactor = mix( 0.11, 0.82, waterFoam );
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          // Dual-layer scrolling wave normal perturbation via analytical finite differences
          float wEps = 0.38;
          float wH0 = waterWaveHeight( vWaterWorldPos.xz, uTime );
          float wHx = waterWaveHeight( vWaterWorldPos.xz + vec2( wEps, 0.0 ), uTime );
          float wHz = waterWaveHeight( vWaterWorldPos.xz + vec2( 0.0, wEps ), uTime );
          float texSlopeX = ( texA.r - texB.g ) * 0.16;
          float texSlopeZ = ( texB.r - texA.g ) * 0.16;
          vec3 wNormal = normalize( vec3( ( wH0 - wHx ) * 1.42 + texSlopeX, 1.0, ( wH0 - wHz ) * 1.42 + texSlopeZ ) );
          wNormal = normalize( mix( wNormal, vec3( 0.0, 1.0, 0.0 ), waterFoam * 0.68 ) );
          normal = normalize( ( viewMatrix * vec4( wNormal, 0.0 ) ).xyz );
          `
        )
        .replace(
          '#include <opaque_fragment>',
          `#include <opaque_fragment>
          // Natural Schlick Fresnel sky reflection + subtle sunlit specular shimmer aligned with course.sunPos!
          vec3 wViewDir = normalize( cameraPosition - vWaterWorldPos );
          float wNdotV = max( dot( wNormal, wViewDir ), 0.0 );
          float wFresnel = 0.025 + ( 1.0 - 0.025 ) * pow( 1.0 - wNdotV, 5.0 );

          vec3 wRefl = reflect( -wViewDir, wNormal );
          float wSkyGrad = smoothstep( -0.04, 0.52, wRefl.y );
          vec3 wSkyCol = mix( uSkyReflectLin * 0.86, uSkyReflectLin * 0.50, wSkyGrad );
          gl_FragColor.rgb = mix( gl_FragColor.rgb, wSkyCol, wFresnel * 0.66 * ( 1.0 - waterFoam ) );

          vec3 wHalf = normalize( uSunDir + wViewDir );
          float wNdotH = max( dot( wNormal, wHalf ), 0.0 );
          float wGlitterBroad = pow( wNdotH, 64.0 ) * 0.26;
          float wGlitterSpark = pow( wNdotH, 360.0 ) * 1.35;
          float wSparkMask = 0.62 + 0.38 * wNoise( vWaterWorldPos.xz * 1.4 + vec2( uTime * 1.9, uTime * 2.8 ) );
          gl_FragColor.rgb += uSunColorLin * ( wGlitterBroad + wGlitterSpark * wSparkMask ) * ( 1.0 - waterFoam * 0.85 );
          `
        )
        .replace(
          '#include <fog_fragment>',
          `#ifdef USE_FOG
            vec3 wToFrag = vWaterWorldPos - cameraPosition;
            float wDist = length( wToFrag );
            vec3 wRay = wToFrag / max( wDist, 1e-4 );
            float wHCam = max( 0.0, cameraPosition.y - uValleyBaseY );
            float wHFrag = max( 0.0, vWaterWorldPos.y - uValleyBaseY );
            float wHeightScale = exp( -0.5 * ( wHCam + wHFrag ) * 0.0022 );
            float wValleyMist = exp( -wHFrag * 0.0056 ) * ( 1.0 - exp( -wDist * 0.00052 ) ) * 0.20;
            #ifdef FOG_EXP2
              float wEffD = fogDensity * mix( 0.64, 1.24, wHeightScale );
              float wFogF = 1.0 - exp( -wEffD * wEffD * vFogDepth * vFogDepth );
            #else
              float wFogF = smoothstep( fogNear, fogFar, vFogDepth );
            #endif
            wFogF = clamp( wFogF + wValleyMist, 0.0, 0.96 );
            float wSunDot = max( dot( wRay, uSunDir ), 0.0 );
            vec3 wAtmoCol = min( vec3( 1.0 ), fogColor + uSunScatColor * ( pow( wSunDot, 3.0 ) * 0.22 + pow( wSunDot, 11.0 ) * 0.34 ) * smoothstep( 110.0, 1450.0, wDist ) );
            gl_FragColor.rgb = mix( gl_FragColor.rgb, wAtmoCol, wFogF );
          #endif`
        );
    };

    const river = new THREE.Mesh(geo, riverMat);
    river.receiveShadow = true;
    river.renderOrder = 2;
    this.worldGroup.add(river);
    this.volumetricMaterials.push({ uniforms: riverUniforms });
  }

  /**
   * Sculpted Angular Stratified Cliff Buttresses, Moab Red-Rock Spires & Tianmen Karst Pillars!
   * Replaces smooth spheres with sharp fractured cliff crags sharing our Tri-Planar Rock Shader.
   */
  _buildCliffButtresses(course, rockPropMat) {
    const isTianmen = course.id === 'tianmen';
    const isMoab = course.id === 'moab';
    const count = isTianmen ? 48 : isMoab ? 40 : 34;

    // Build an angular, stepped, horizontally stratified rock buttress/pillar geometry
    const radialSegs = isTianmen ? 8 : 9;
    const heightSegs = 10;
    const baseGeo = new THREE.CylinderGeometry(
      isTianmen ? 0.58 : isMoab ? 0.72 : 0.65,
      1.18,
      2.0,
      radialSegs,
      heightSegs
    );
    const pos = baseGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i); // -1 .. +1
      const vz = pos.getZ(i);
      const ang = Math.atan2(vz, vx);
      // Angular blocky fracture faces + horizontal stepped geological strata shelves
      const angularFacet = 1.0 + 0.22 * Math.cos(ang * 3.0 + 0.5) + 0.14 * Math.sin(ang * 5.0 - 0.8);
      const strataStep = Math.floor((vy + 1.0) * 4.5) / 4.5;
      const shelfScale = 1.0 + (isMoab ? 0.20 : 0.12) * Math.sin(strataStep * Math.PI * 5.0);
      const crag = 1.0 + fbm2D(vx * 2.2 + vy * 1.4, vz * 2.2 - vy * 0.9, 3) * 0.24;
      // Flatten top mesa cap slightly on Moab, jagged crown on Tianmen/Alps
      const capY = vy > 0.85
        ? vy + (isMoab ? 0.0 : fbm2D(vx * 3.5, vz * 3.5, 2) * 0.18)
        : vy;
      pos.setXYZ(i, vx * angularFacet * shelfScale * crag, capY, vz * angularFacet * shelfScale * crag);
    }
    baseGeo.computeVertexNormals();

    const inst = new THREE.InstancedMesh(baseGeo, rockPropMat, count);
    inst.castShadow = true;
    inst.receiveShadow = true;
    const dummy = new THREE.Object3D();

    // Optional emerald jungle foliage caps for Tianmen karst spires (1 extra draw call!)
    let spireCaps = null;
    const capDummy = new THREE.Object3D();
    const capColor = new THREE.Color();
    if (isTianmen) {
      const capGeo = new THREE.IcosahedronGeometry(1, 1);
      capGeo.scale(1.18, 0.42, 1.18);
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        flatShading: true,
      });
      spireCaps = new THREE.InstancedMesh(capGeo, capMat, count);
    }

    let placed = 0;
    for (let i = 0; i < count; i++) {
      const z = -85 - (i / count) * 1680;
      // Keep Tianmen / Moab hero arch zones unobstructed so arch silhouette reads cleanly!
      let nearArch = false;
      for (const a of course.arches) {
        if (Math.abs(z - a.z) < 88) nearArch = true;
      }
      if (nearArch && i % 3 === 0) continue;

      const side = i % 2 === 0 ? -1 : 1;
      const cx = course.centerX(z);
      const hw = course.halfWidth(z);
      const distOut = isTianmen
        ? hw * (1.06 + hash2(i, 3.1) * 0.85)
        : hw * (1.08 + hash2(i, 3.1) * 0.55);
      const x = cx + side * distOut;
      const wallH = course.wallHeight(z, side);
      const sx = (isTianmen ? 22 : isMoab ? 26 : 30) + hash2(i, 7.4) * 28;
      const sy = wallH * (isTianmen ? 0.52 + hash2(i, 9.2) * 0.34 : 0.40 + hash2(i, 9.2) * 0.28);
      const sz = (isTianmen ? 22 : 28) + hash2(i, 11.7) * 32;
      const baseFloor = course.floorY(z);
      const y = baseFloor + sy * 0.76;

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, hash2(i, 5.5) * Math.PI * 2, side * (isTianmen ? 0.03 : 0.07));
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);

      if (spireCaps) {
        capDummy.position.set(x, y + sy * 0.94, z);
        capDummy.rotation.set(0, hash2(i, 8.8) * Math.PI * 2, 0);
        capDummy.scale.set(sx * 0.85, sx * 0.55, sz * 0.85);
        capDummy.updateMatrix();
        spireCaps.setMatrixAt(placed, capDummy.matrix);
        capColor.setHex(0x285a2c).offsetHSL((hash2(i, 12.2) - 0.5) * 0.05, 0.04, (hash2(i, 13.7) - 0.5) * 0.08);
        spireCaps.setColorAt(placed, capColor);
      }

      placed++;
    }
    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(inst);

    if (spireCaps) {
      spireCaps.count = placed;
      spireCaps.instanceMatrix.needsUpdate = true;
      if (spireCaps.instanceColor) spireCaps.instanceColor.needsUpdate = true;
      this.worldGroup.add(spireCaps);
    }
  }

  /**
   * Dramatic Cliff-Anchored Waterfall (Staubbach Falls / Bridalveil / Shoshone):
   * Probes exact cliff rim X so water pours cleanly out of a wet rocky overhang lip,
   * fans downward in 3 animated lacy foam layers, explodes into a sunlit billowing
   * mist cloud, and feeds a rocky whitewater creek into the valley river!
   */
  _buildWaterfall(course, wf, rockPropMat) {
    const cx = course.centerX(wf.z);
    const hw = course.halfWidth(wf.z);

    // Probe actual terrain height outward from valley floor to find exact cliff lip X!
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
    const height = Math.max(80, lipY - baseY);

    // 1. Sculpted dark wet cliff overhang rock chute right behind the waterfall crown
    const lipGeo = new THREE.BoxGeometry(24, 22, wf.width * 1.9, 5, 3, 5);
    const lPos = lipGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const lx = lPos.getX(i), ly = lPos.getY(i), lz = lPos.getZ(i);
      const n = fbm2D(lx * 0.14 + ly * 0.1, lz * 0.14, 2) * 3.8;
      // Carve a slight V-notch in the middle where water pours through
      const notch = ly > 2 ? -Math.exp(-(lz * lz) / (wf.width * wf.width * 0.22)) * 6.5 : 0;
      lPos.setXYZ(i, lx + n, ly + notch + n * 0.5, lz + n * 0.5);
    }
    lipGeo.computeVertexNormals();
    const lipMesh = new THREE.Mesh(lipGeo, rockPropMat);
    lipMesh.position.set(lipX + wf.side * 8, lipY - 6, wf.z);
    lipMesh.castShadow = true;
    lipMesh.receiveShadow = true;
    this.worldGroup.add(lipMesh);

    // 2. Curved Parabolic Multi-Layer Cascading Water Ribbons
    const foamTexCore = this._loadTex('./textures/waterfall_foam.png', true, [1, 2.8], true);
    const foamTexVeil = this._loadTex('./textures/waterfall_foam.png', true, [1, 2.1], true);
    const mistTex = this._loadTex('./textures/mist_puff.png', true);

    const makeRibbonGeo = (widthMul, outReach, flareMul) => {
      const geo = new THREE.PlaneGeometry(wf.width * widthMul, height, 8, 32);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i); // -height/2 .. +height/2
        const t = THREE.MathUtils.clamp(1.0 - (py + height * 0.5) / height, 0, 1); // 0 top lip -> 1 plunge pool
        // Realistic free-fall parabolic arc out from cliff lip + widening frothy plume
        const archOut = Math.pow(t, 0.62) * outReach;
        const flareW = 0.52 + Math.pow(t, 0.85) * flareMul;
        const curveWrap = Math.cos((px / (wf.width * widthMul * 0.5)) * Math.PI * 0.5) * 3.8;
        pos.setX(i, px * flareW);
        pos.setZ(i, archOut + curveWrap);

        // Soft sunlit brightness (bright frothy top/core, soft airy fade at plunge pool)
        const topFade = THREE.MathUtils.smoothstep(t, 0.0, 0.04);
        const botFade = 1.0 - THREE.MathUtils.smoothstep(t, 0.88, 1.0) * 0.5;
        const shade = (0.85 + 0.15 * (1.0 - t)) * topFade * botFade;
        colors[i * 3] = shade;
        colors[i * 3 + 1] = shade;
        colors[i * 3 + 2] = Math.min(1.0, shade * 1.04);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      return geo;
    };

    const wfGroup = new THREE.Group();
    wfGroup.position.set(lipX, baseY + height * 0.5, wf.z);
    wfGroup.rotation.y = wf.side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

    const coreMat = new THREE.MeshBasicMaterial({
      map: foamTexCore,
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(makeRibbonGeo(0.92, 22, 1.05), coreMat);
    wfGroup.add(coreMesh);

    const veilMat = new THREE.MeshBasicMaterial({
      map: foamTexVeil,
      color: 0xf4fbff,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const veilMesh = new THREE.Mesh(makeRibbonGeo(1.38, 28, 1.45), veilMat);
    veilMesh.position.z = 2.8;
    wfGroup.add(veilMesh);

    // Sunlit airy outer mist-curtain catching warm sunlight
    const sprayMat = new THREE.MeshBasicMaterial({
      map: foamTexVeil,
      color: 0xfffaf0,
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sprayMesh = new THREE.Mesh(makeRibbonGeo(1.72, 33, 1.75), sprayMat);
    sprayMesh.position.z = 5.5;
    wfGroup.add(sprayMesh);

    this.worldGroup.add(wfGroup);
    this.animatedWaterfalls.push(
      { tex: foamTexCore, speed: 1.65 },
      { tex: foamTexVeil, speed: 1.18 }
    );

    // 3. Whitewater Plunge Creek draining from waterfall pool across the valley to the river!
    const poolX = lipX - wf.side * 25;
    const riverX = course.centerX(wf.z) + Math.sin(wf.z * 0.0085) * 15;
    const creekSegs = 14;
    const cPos = [];
    const cUv = [];
    const cIdx = [];
    for (let i = 0; i <= creekSegs; i++) {
      const t = i / creekSegs;
      const x = THREE.MathUtils.lerp(poolX, riverX, t);
      const z = wf.z - t * 48 + Math.sin(t * Math.PI * 2) * 8;
      const w = (1.0 - t * 0.45) * 8.5;
      const y = sampleTerrainHeight(course, x, z) + 0.65;
      cPos.push(x, y, z - w, x, y, z + w);
      cUv.push(0, t * 5, 1, t * 5);
    }
    for (let i = 0; i < creekSegs; i++) {
      const a = i * 2;
      if (riverX < poolX) {
        cIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      } else {
        cIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const creekGeo = new THREE.BufferGeometry();
    creekGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    creekGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    creekGeo.setIndex(cIdx);
    creekGeo.computeVertexNormals();
    const creekMat = new THREE.MeshBasicMaterial({
      map: foamTexCore,
      color: 0xe6f8ff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const creek = new THREE.Mesh(creekGeo, creekMat);
    creek.renderOrder = 3;
    this.worldGroup.add(creek);

    // 4. Crisp Localized Sunlit Mist Plume at Plunge Base & Subtle Mid-Fall Spray (1 draw call!)
    const mistCount = 44;
    const puffs = [];
    for (let i = 0; i < mistCount; i++) {
      const isUpper = i >= 30;
      const spreadX = (hash2(i, 4.1) - 0.5) * (isUpper ? 18 : 38) * wf.mistScale - wf.side * (isUpper ? 2 : 8);
      const spreadZ = (hash2(i, 8.7) - 0.5) * (isUpper ? 22 : 44) * wf.mistScale;
      const mY = isUpper
        ? baseY + height * (0.20 + hash2(i, 6.2) * 0.58)
        : baseY + 8 + hash2(i, 1.7) * 38 * wf.mistScale;
      const size = (isUpper ? 20 + hash2(i, 9.4) * 16 : 28 + hash2(i, 9.4) * 32) * wf.mistScale;
      const alpha = isUpper ? 0.14 + hash2(i, 2.3) * 0.12 : 0.24 + hash2(i, 2.3) * 0.20;
      const warm = i % 3 === 0;
      puffs.push({
        x: poolX + spreadX,
        y: mY,
        z: wf.z + spreadZ,
        size,
        alpha,
        phase: hash2(i, 12.1) * Math.PI * 2,
        driftX: (hash2(i, 14.3) - 0.5) * 6,
        driftY: isUpper ? 9 : 16,
        speed: 0.42 + hash2(i, 15.3) * 0.52,
        r: warm ? 1.0 : 0.94,
        g: warm ? 0.985 : 0.975,
        b: warm ? 0.955 : 1.0,
      });
    }
    this._addVolumetricPoints(puffs, mistTex, course, 240);
  }

  /**
   * 1-Draw-Call GPU-Animated Volumetric Mist / Cloud Sea Points System.
   * Replaces 76-108 individual THREE.Sprite draw calls with 1 single draw call & 0 CPU loop cost!
   */
  _addVolumetricPoints(puffs, mapTex, course, maxPointPx = 320) {
    const n = puffs.length;
    if (n === 0) return;

    const positions = new Float32Array(n * 3);
    const colors = new Float32Array(n * 3);
    const sizes = new Float32Array(n);
    const alphas = new Float32Array(n);
    const anim = new Float32Array(n * 4); // phase, driftX, driftY, speed

    for (let i = 0; i < n; i++) {
      const p = puffs[i];
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
      colors[i * 3] = p.r;
      colors[i * 3 + 1] = p.g;
      colors[i * 3 + 2] = p.b;
      sizes[i] = p.size;
      alphas[i] = p.alpha;
      anim[i * 4] = p.phase;
      anim[i * 4 + 1] = p.driftX;
      anim[i * 4 + 2] = p.driftY;
      anim[i * 4 + 3] = p.speed;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aAnim', new THREE.BufferAttribute(anim, 4));

    const fogColor = new THREE.Color(course.fogColor || 0x9ec4e8);
    const fogDensity = this.scene.fog?.density ?? course.fogDensity ?? 0.00035;

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: mapTex },
        uTime: { value: 0 },
        uPixelScale: { value: 620.0 },
        uMaxPx: { value: maxPointPx },
        uFogColor: { value: fogColor },
        uFogDensity: { value: fogDensity },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        attribute vec4 aAnim;
        uniform float uTime;
        uniform float uPixelScale;
        uniform float uMaxPx;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRot;
        varying float vFogDepth;
        void main() {
          vec3 pos = position;
          float t = uTime * aAnim.w + aAnim.x;
          pos.x += sin(t * 0.45) * aAnim.y;
          pos.y += sin(t) * aAnim.z * 0.45;
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          vFogDepth = -mvPosition.z;
          float dist = max(8.0, -mvPosition.z);
          gl_PointSize = clamp(aSize * uPixelScale / dist, 4.0, uMaxPx);
          vColor = aColor;
          vAlpha = aAlpha * smoothstep(4.0, 26.0, dist);
          vRot = aAnim.x + sin(uTime * 0.28 + aAnim.x) * 0.35;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vRot;
        varying float vFogDepth;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float rad = length(uv);
          if (rad > 0.49) discard;
          float softEdge = 1.0 - smoothstep(0.22, 0.49, rad);
          float c = cos(vRot);
          float s = sin(vRot);
          vec2 ruv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c) + 0.5;
          vec4 tex = texture2D(uMap, clamp(ruv, 0.0, 1.0));
          float a = tex.a * vAlpha * softEdge;
          if (a < 0.012) discard;
          vec3 col = tex.rgb * vColor;
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
          col = mix(col, uFogColor, clamp(fogFactor * 0.85, 0.0, 1.0));
          gl_FragColor = vec4(col, a);
        }
      `,
      transparent: true,
      depthWrite: false,
    });

    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 4;
    this.worldGroup.add(pts);
    this.volumetricMaterials.push(mat);
  }

  /**
   * Monumental Natural Stone Arches:
   * - Moab: Organic weathered Navajo sandstone bridge slab with stepped horizontal strata
   *   and rugged flanking sandstone canyon buttresses (matching ref_moab_arch!)
   * - Tianmen Heaven's Gate: Watertight monolithic sheer mountain wall pierced by a tall
   *   sculpted keyhole cavern arch + jagged twin peaks + mossy emerald jungle ridge!
   */
  _buildStoneArch(course, arch, rockPropMat) {
    const cx = course.centerX(arch.z) + arch.dx;
    const archGroup = new THREE.Group();
    archGroup.position.set(cx, arch.centerY, arch.z);
    archGroup.rotation.y = arch.rotY || 0;

    const rx = arch.spanHalfWidth;
    const ry = arch.archHeight;
    const thick = arch.thickness;

    if (arch.isHeavensGate) {
      // === TIANMEN HEAVEN'S GATE MONOLITHIC PIERCED MOUNTAIN WALL ===
      // Polar-radial watertight mountain ridge surrounding the exact keyhole cavern opening!
      const angSteps = 44;
      const radSteps = 8;
      const halfDepth = thick * 0.95; // ~21m half-depth => ~42m monumental stone thickness

      const positions = [];
      const uvs = [];
      const indices = [];

      // Ring helper: compute (x, y) on the mountain wall for angle index ai & radial step ri
      const wallPoint = (ai, ri) => {
        const theta = (ai / angSteps) * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        // Inner boundary (ri = 0): iconic Tianmen Gothic-keyhole cavern opening!
        // Slightly taller pointed crown at top, straighter vertical sheer cavern sides
        const crownBoost = sinT > 0 ? 1.0 + 0.14 * Math.pow(sinT, 3) : 1.0;
        const innerX = cosT * (rx * (sinT < -0.2 ? 0.92 : 1.0));
        const innerY = sinT * ry * crownBoost;

        // Outer boundary (ri = radSteps): towering twin karst mountain peaks flanking a saddle above the arch!
        const outerW = rx * 3.55;
        const topProfile =
          sinT > -0.15
            ? ry * (1.85 + 0.95 * Math.pow(Math.abs(cosT), 1.25) - 0.32 * Math.exp(-cosT * cosT * 9.0))
            : -ry * 3.8; // plunges deeply into the cloud sea below!
        const outerX = Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.72) * outerW;
        const outerY = sinT >= 0
          ? Math.max(innerY + 34, topProfile * (0.45 + 0.55 * sinT))
          : Math.min(innerY - 35, sinT * ry * 3.85);

        const s = ri / radSteps;
        const ease = Math.pow(s, 1.15);
        let x = THREE.MathUtils.lerp(innerX, outerX, ease);
        let y = THREE.MathUtils.lerp(innerY, outerY, ease);

        // Organic karst crag displacement (keep inner clearance ring crisp & safe)
        const cragAmp = ri === 0 ? 2.4 : 4.0 + s * 14.0;
        const crag = fbm2D(x * 0.028 + 3.1, y * 0.028 + 7.4, 3) * cragAmp;
        x += cosT * crag * 0.65;
        y += sinT * crag * 0.85;
        return { x, y, s };
      };

      // Build Front Face (+Z), Back Face (-Z), and Deep Cavern Tunnel Interior Lining!
      const ringStride = angSteps + 1;
      // 1. Front face vertices: [0 .. (radSteps+1)*ringStride - 1]
      for (let ri = 0; ri <= radSteps; ri++) {
        for (let ai = 0; ai <= angSteps; ai++) {
          const p = wallPoint(ai, ri);
          const zBulge = halfDepth * (1.0 - p.s * 0.25) + fbm2D(p.x * 0.03, p.y * 0.03, 3) * 6.5;
          positions.push(p.x, p.y, zBulge);
          uvs.push(p.x / 40, p.y / 40);
        }
      }
      const frontOffset = 0;
      for (let ri = 0; ri < radSteps; ri++) {
        for (let ai = 0; ai < angSteps; ai++) {
          const a = frontOffset + ri * ringStride + ai;
          const b = a + 1;
          const c = a + ringStride;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }

      // 2. Back face vertices
      const backOffset = positions.length / 3;
      for (let ri = 0; ri <= radSteps; ri++) {
        for (let ai = 0; ai <= angSteps; ai++) {
          const p = wallPoint(ai, ri);
          const zBulge = -halfDepth * (1.0 - p.s * 0.25) - fbm2D(p.x * 0.03 + 9.2, p.y * 0.03, 3) * 6.5;
          positions.push(p.x, p.y, zBulge);
          uvs.push(p.x / 40, p.y / 40);
        }
      }
      for (let ri = 0; ri < radSteps; ri++) {
        for (let ai = 0; ai < angSteps; ai++) {
          const a = backOffset + ri * ringStride + ai;
          const b = a + 1;
          const c = a + ringStride;
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }

      // 3. Inner cavern tunnel wall (connects front inner ring to back inner ring across depth)
      const tunnelSteps = 6;
      const tunnelOffset = positions.length / 3;
      for (let ti = 0; ti <= tunnelSteps; ti++) {
        const tz = ti / tunnelSteps;
        for (let ai = 0; ai <= angSteps; ai++) {
          const p = wallPoint(ai, 0);
          const zFront = halfDepth + fbm2D(p.x * 0.03, p.y * 0.03, 3) * 6.5;
          const zBack = -halfDepth - fbm2D(p.x * 0.03 + 9.2, p.y * 0.03, 3) * 6.5;
          const z = THREE.MathUtils.lerp(zFront, zBack, tz);
          const tunnelNoise = Math.sin(tz * Math.PI) * fbm2D(ai * 0.45, tz * 3.0, 2) * 3.2;
          const len = Math.hypot(p.x, p.y) + 1e-4;
          positions.push(p.x + (p.x / len) * tunnelNoise, p.y + (p.y / len) * tunnelNoise, z);
          uvs.push(ai / 4, tz * 2);
        }
      }
      for (let ti = 0; ti < tunnelSteps; ti++) {
        for (let ai = 0; ai < angSteps; ai++) {
          const a = tunnelOffset + ti * ringStride + ai;
          const b = a + 1;
          const c = a + ringStride;
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }

      // 4. Outer ridge crest cap (connects front outer ring to back outer ring cleanly!)
      const crestOffset = positions.length / 3;
      for (let ti = 0; ti <= 2; ti++) {
        const tz = ti / 2;
        for (let ai = 0; ai <= angSteps; ai++) {
          const p = wallPoint(ai, radSteps);
          const zFront = halfDepth * 0.75 + fbm2D(p.x * 0.03, p.y * 0.03, 3) * 6.5;
          const zBack = -halfDepth * 0.75 - fbm2D(p.x * 0.03 + 9.2, p.y * 0.03, 3) * 6.5;
          const z = THREE.MathUtils.lerp(zFront, zBack, tz);
          const ridgePeak = ti === 1 ? 8.0 + fbm2D(p.x * 0.04, p.y * 0.04, 2) * 10.0 : 0;
          positions.push(p.x, p.y + ridgePeak, z);
          uvs.push(ai / 4, tz);
        }
      }
      for (let ti = 0; ti < 2; ti++) {
        for (let ai = 0; ai < angSteps; ai++) {
          const a = crestOffset + ti * ringStride + ai;
          const b = a + 1;
          const c = a + ringStride;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }

      const gateGeo = new THREE.BufferGeometry();
      gateGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      gateGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      gateGeo.setIndex(indices);
      gateGeo.computeVertexNormals();

      const gateMesh = new THREE.Mesh(gateGeo, rockPropMat);
      gateMesh.castShadow = true;
      gateMesh.receiveShadow = true;
      archGroup.add(gateMesh);

      // Emerald jungle foliage clusters crowning Heaven's Gate ridge & flanks (1 draw call!)
      const bushCount = 46;
      const bushGeo = new THREE.IcosahedronGeometry(1, 1);
      bushGeo.scale(1.25, 0.72, 1.25);
      const bushMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        flatShading: true,
      });
      const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
      const bDummy = new THREE.Object3D();
      const bCol = new THREE.Color();
      for (let i = 0; i < bushCount; i++) {
        const ai = Math.round((0.06 + (i / (bushCount - 1)) * 0.38) * angSteps); // top half ridge!
        const p = wallPoint(ai, radSteps);
        const s = 9 + hash2(i, 4.3) * 14;
        bDummy.position.set(
          p.x + (hash2(i, 6.1) - 0.5) * 14,
          p.y + 4 + hash2(i, 7.2) * 8,
          (hash2(i, 8.9) - 0.5) * halfDepth * 1.1
        );
        bDummy.rotation.set(0, hash2(i, 2.7) * Math.PI * 2, 0);
        bDummy.scale.set(s, s * 0.72, s);
        bDummy.updateMatrix();
        bushes.setMatrixAt(i, bDummy.matrix);
        bCol.setHex(0x285d2c).offsetHSL((hash2(i, 9.5) - 0.5) * 0.05, 0.05, (hash2(i, 10.1) - 0.5) * 0.09);
        bushes.setColorAt(i, bCol);
      }
      bushes.instanceMatrix.needsUpdate = true;
      if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
      archGroup.add(bushes);
    } else {
      // === MOAB DELICATE CRIMSON NAVAJO SANDSTONE NATURAL ARCH ===
      // Custom sculpted asymmetric sandstone bridge with stepped slab cross-section,
      // thicker rocky haunches, weathered keystone, and stepped canyon-wall abutments!
      const spanSteps = 44;
      const profileSteps = 16;
      const positions = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= spanSteps; i++) {
        const t = i / spanSteps; // 0 left cliff -> 1 right cliff
        const ang = Math.PI * (1.10 - t * 1.20);
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        // Slight natural sandstone asymmetry (like Landscape/Delicate Arch in Moab!)
        const asym = Math.sin(t * Math.PI * 2.0) * 3.5;
        const centerX = cosA * (rx * 1.08);
        const centerY = sinA * (ry * 1.04) + asym * 0.45;
        const centerZ = Math.sin(t * Math.PI * 2.4) * 4.5;

        // Tangent along arch curve to orient cross-section cleanly
        const tanX = sinA * rx;
        const tanY = -cosA * ry;
        const tanLen = Math.hypot(tanX, tanY) + 1e-4;
        const normX = -tanY / tanLen;
        const normY = tanX / tanLen; // points outward/upward from arch opening

        // Thicker weathered haunches at shoulders, naturally eroded narrower keystone at top!
        const shoulderFactor = 1.0 + 0.62 * Math.pow(Math.abs(t - 0.5) * 2.0, 1.8);
        const radHeight = thick * 0.58 * shoulderFactor;
        const radDepth = thick * 0.78 * (1.0 + 0.48 * Math.pow(Math.abs(t - 0.5) * 2.0, 1.6));

        for (let j = 0; j <= profileSteps; j++) {
          const phi = (j / profileSteps) * Math.PI * 2;
          const cp = Math.cos(phi); // radial out/in
          const sp = Math.sin(phi); // depth Z

          // Squarish stepped Navajo sandstone slab cross-section (flat weathered top, eroded underside!)
          const slabOut = Math.sign(cp) * Math.pow(Math.abs(cp), 0.68) * radHeight;
          const slabZ = Math.sign(sp) * Math.pow(Math.abs(sp), 0.72) * radDepth;

          let vx = centerX + normX * slabOut;
          let vy = centerY + normY * slabOut;
          let vz = centerZ + slabZ;

          // Stepped sandstone rock erosion & crags (keep underside clearance cleanly intact)
          const crag = fbm2D(vx * 0.065 + vy * 0.03, vz * 0.075, 3) * (cp < 0 ? 2.4 : 4.8);
          const strataLedge = Math.sin(vy * 0.42) * 1.15;
          vx += normX * (crag + strataLedge * 0.4);
          vy += normY * crag;
          vz += crag * 0.7 + strataLedge * 0.8;

          positions.push(vx, vy, vz);
          uvs.push(t * 6.0, j / profileSteps * 2.0);
        }
      }

      const pStride = profileSteps + 1;
      for (let i = 0; i < spanSteps; i++) {
        for (let j = 0; j < profileSteps; j++) {
          const a = i * pStride + j;
          const b = a + 1;
          const c = a + pStride;
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }

      const archGeo = new THREE.BufferGeometry();
      archGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      archGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      archGeo.setIndex(indices);
      archGeo.computeVertexNormals();

      const archMesh = new THREE.Mesh(archGeo, rockPropMat);
      archMesh.castShadow = true;
      archMesh.receiveShadow = true;
      archGroup.add(archMesh);

      // Massive stepped sandstone canyon abutments anchoring both sides seamlessly into the cliffs!
      const abutGeo = new THREE.CylinderGeometry(thick * 1.35, thick * 2.45, 290, 9, 10);
      const aPos = abutGeo.attributes.position;
      for (let i = 0; i < aPos.count; i++) {
        const vx = aPos.getX(i), vy = aPos.getY(i), vz = aPos.getZ(i);
        const step = 1.0 + 0.18 * Math.sin(Math.floor((vy + 145) / 22) * 1.7);
        const crag = 1.0 + fbm2D(vx * 0.045 + vy * 0.02, vz * 0.045, 3) * 0.34;
        aPos.setXYZ(i, vx * step * crag, vy, vz * step * crag);
      }
      abutGeo.computeVertexNormals();

      [-1, 1].forEach((side) => {
        const abut = new THREE.Mesh(abutGeo, rockPropMat);
        abut.position.set(side * (rx + thick * 1.12), -82, side * 4);
        abut.scale.set(1.25, 1.0, 1.15);
        abut.castShadow = true;
        abut.receiveShadow = true;
        archGroup.add(abut);
      });
    }

    this.worldGroup.add(archGroup);

    // Register exact arch clearance bounding record for physics proximity & crash checks
    this.archBounds.push({
      x: cx,
      z: arch.z,
      centerY: arch.centerY,
      spanHalfWidth: rx,
      archHeight: ry,
      thickness: thick,
    });
  }

  /**
   * Architectural Steel Lattice Truss Arch Bridge (New River Gorge WV & Twin Falls Perrine ID)!
   * Full Warren criss-cross diagonal steel truss webbing inside deep parabolic arch ribs,
   * under-deck truss girder, battered concrete abutments, highway striping & railings —
   * packed into just 5 draw calls via InstancedMesh!
   */
  _buildSteelArchBridge(course, bridge) {
    const cx = course.centerX(bridge.z);
    const g = new THREE.Group();
    g.position.set(cx, 0, bridge.z);

    const isWV = course.id === 'newriver';
    const steelMat = new THREE.MeshStandardMaterial({
      color: isWV ? 0x6d3b26 : 0x5c7587, // Corten rust-steel (WV) vs Galvanized blue-grey (Perrine ID)
      roughness: isWV ? 0.68 : 0.50,
      metalness: isWV ? 0.52 : 0.64,
    });
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0x383d45,
      roughness: 0.86,
      metalness: 0.12,
    });
    const concreteMat = new THREE.MeshStandardMaterial({
      color: 0x9fa3a6,
      roughness: 0.92,
      metalness: 0.04,
    });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 }); // crisp highway double-yellow

    const halfSpan = bridge.spanWidth * 0.5;
    const deckY = bridge.deckY;
    const archDrop = bridge.archDrop;
    const deckWidth = 21;
    const archDepth = 11.5; // deep structural steel arch truss depth

    // 1. Roadway Asphalt Slab + Center Yellow Stripe (1 + 1 meshes)
    const totalDeckLen = bridge.spanWidth * 1.55;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(totalDeckLen, 3.2, deckWidth), deckMat);
    deck.position.set(0, deckY, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    const yellowLine = new THREE.Mesh(new THREE.BoxGeometry(totalDeckLen * 0.98, 0.12, 0.45), lineMat);
    yellowLine.position.set(0, deckY + 1.66, 0);
    g.add(yellowLine);

    // 2. Twin Parabolic Double-Chord Steel Arch Ribs (4 crisp TubeGeometries -> merged/grouped cleanly)
    const archCurveY = (u) => deckY - 7.5 - u * u * archDrop;
    [-deckWidth * 0.43, deckWidth * 0.43].forEach((rz) => {
      const upperPts = [];
      const lowerPts = [];
      for (let i = 0; i <= 28; i++) {
        const u = (i / 28) * 2 - 1;
        const x = u * halfSpan;
        const yTop = archCurveY(u);
        const depthHere = archDepth * (1.0 + 0.25 * u * u); // deeper near canyon abutments
        upperPts.push(new THREE.Vector3(x, yTop, rz));
        lowerPts.push(new THREE.Vector3(x, yTop - depthHere, rz));
      }
      const ribTop = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 36, 1.35, 6, false), steelMat);
      const ribBot = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 36, 1.35, 6, false), steelMat);
      ribTop.castShadow = true;
      ribBot.castShadow = true;
      g.add(ribTop, ribBot);
    });

    // 3. ALL Structural Steel Truss Struts, Warren Diagonals, Spandrel Bents, Deck Girders & Guardrails
    //    instanced in ONE single InstancedMesh (1 draw call for ~220 steel members!!)
    const strutMatrices = [];
    const mDummy = new THREE.Object3D();
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    const upAxis = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();

    const addStrut = (ax, ay, az, bx, by, bz, thickness = 1.05) => {
      pA.set(ax, ay, az);
      pB.set(bx, by, bz);
      dir.subVectors(pB, pA);
      const len = dir.length();
      if (len < 0.2) return;
      mDummy.position.addVectors(pA, pB).multiplyScalar(0.5);
      mDummy.quaternion.setFromUnitVectors(upAxis, dir.normalize());
      mDummy.scale.set(thickness, len, thickness);
      mDummy.updateMatrix();
      strutMatrices.push(mDummy.matrix.clone());
    };

    const trussBays = 22;
    [-deckWidth * 0.43, deckWidth * 0.43].forEach((rz) => {
      // Side guardrails + under-deck longitudinal chord girder
      addStrut(-totalDeckLen * 0.5, deckY + 2.1, rz * 1.12, totalDeckLen * 0.5, deckY + 2.1, rz * 1.12, 0.85);
      addStrut(-totalDeckLen * 0.5, deckY - 5.2, rz, totalDeckLen * 0.5, deckY - 5.2, rz, 1.1);

      for (let i = 0; i < trussBays; i++) {
        const u0 = (i / trussBays) * 2 - 1;
        const u1 = ((i + 1) / trussBays) * 2 - 1;
        const x0 = u0 * halfSpan;
        const x1 = u1 * halfSpan;
        const yT0 = archCurveY(u0);
        const yT1 = archCurveY(u1);
        const yB0 = yT0 - archDepth * (1.0 + 0.25 * u0 * u0);
        const yB1 = yT1 - archDepth * (1.0 + 0.25 * u1 * u1);

        // Warren criss-cross diagonal steel lattice inside the parabolic arch!
        addStrut(x0, yT0, rz, x1, yB1, rz, 0.88);
        addStrut(x0, yB0, rz, x1, yT1, rz, 0.88);
        // Vertical web post inside arch
        addStrut(x0, yB0, rz, x0, yT0, rz, 0.92);

        // Vertical spandrel steel column from arch up to highway deck + subtle sway brace
        if (i > 0 && i < trussBays && i % 2 === 0) {
          if (deckY - yT0 > 4) {
            addStrut(x0, yT0, rz, x0, deckY - 1.5, rz, 1.35);
          }
        }
      }
    });

    // Lateral cross-bracing & X-braces tying the twin arch ribs and tall spandrel columns together
    for (let i = 2; i < trussBays; i += 2) {
      const u = (i / trussBays) * 2 - 1;
      const x = u * halfSpan;
      const yT = archCurveY(u);
      const yB = yT - archDepth * (1.0 + 0.25 * u * u);
      const rzL = -deckWidth * 0.43;
      const rzR = deckWidth * 0.43;
      addStrut(x, yT, rzL, x, yT, rzR, 1.0);
      addStrut(x, yB, rzL, x, yB, rzR, 1.0);
      // X-brace on tall spandrel bents
      if (deckY - yT > 22) {
        const yMid = (yT + deckY) * 0.5;
        addStrut(x, yT + 4, rzL, x, yMid, rzR, 0.72);
        addStrut(x, yT + 4, rzR, x, yMid, rzL, 0.72);
        addStrut(x, yMid, rzL, x, deckY - 4, rzR, 0.72);
        addStrut(x, yMid, rzR, x, deckY - 4, rzL, 0.72);
      }
    }

    const strutGeo = new THREE.BoxGeometry(1, 1, 1);
    const strutInst = new THREE.InstancedMesh(strutGeo, steelMat, strutMatrices.length);
    strutInst.castShadow = true;
    strutInst.receiveShadow = true;
    for (let i = 0; i < strutMatrices.length; i++) {
      strutInst.setMatrixAt(i, strutMatrices[i]);
    }
    strutInst.instanceMatrix.needsUpdate = true;
    g.add(strutInst);

    // 4. Battered Concrete Canyon Abutment Piers anchoring the arch thrust into both gorge walls!
    [-1, 1].forEach((side) => {
      const abut = new THREE.Mesh(new THREE.BoxGeometry(26, 175, deckWidth * 1.24), concreteMat);
      abut.position.set(side * (halfSpan + 10), deckY - archDrop - 72, 0);
      abut.castShadow = true;
      abut.receiveShadow = true;
      g.add(abut);

      // Approach viaduct concrete support pier on the cliff rim
      const rimPier = new THREE.Mesh(new THREE.BoxGeometry(12, 95, deckWidth * 0.92), concreteMat);
      rimPier.position.set(side * (halfSpan + 48), deckY - 48, 0);
      g.add(rimPier);
    });

    // 5. Crisp IMPOSSIBLE® Navy/Royal-Blue BASE Jump Banner on center bridge rail (brand-compliant!)
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0x0d2856, roughness: 0.45 });
    const accentMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(28, 3.4, 0.45), bannerMat);
    banner.position.set(0, deckY + 1.4, deckWidth * 0.52);
    g.add(banner);
    const bannerStripe = new THREE.Mesh(new THREE.BoxGeometry(28, 0.48, 0.52), accentMat);
    bannerStripe.position.set(0, deckY - 0.1, deckWidth * 0.52);
    g.add(bannerStripe);

    this.worldGroup.add(g);

    // Register bridge arch under-span as a thrilling proximity arch (tagged isBridge so lower open air never crashes!)
    this.archBounds.push({
      x: cx,
      z: bridge.z,
      centerY: deckY - archDrop * 0.52,
      spanHalfWidth: halfSpan * 0.72,
      archHeight: archDrop * 0.44,
      thickness: deckWidth * 0.85,
      isBridge: true,
      deckY,
      archDrop,
      label: bridge.name || 'STEEL BRIDGE',
    });
  }

  /**
   * Lazily creates a soft dark olive-charcoal radial AO contact shadow texture
   * for grounding up to 2,400 instanced Norway Spruces on alpine meadows & ledges
   * with zero shadow-map rendering cost.
   */
  _getTreeAoTex() {
    if (this._treeAoTex) return this._treeAoTex;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0.0, 'rgba(12, 22, 12, 0.58)');
    grad.addColorStop(0.45, 'rgba(14, 24, 14, 0.34)');
    grad.addColorStop(0.78, 'rgba(16, 26, 16, 0.10)');
    grad.addColorStop(1.0, 'rgba(16, 26, 16, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this._treeAoTex = new THREE.CanvasTexture(c);
    this._treeAoTex.colorSpace = THREE.SRGBColorSpace;
    return this._treeAoTex;
  }

  /**
   * Photoreal Botanical Norway Spruce Forest (up to 2,400 instances in 1 InstancedMesh draw call
   * + 1 lightweight InstancedMesh draw call for terrain-aligned dark AO ground contact shadows).
   * Uses a 3-plane star-crossed botanical card geometry (0°, 60°, 120°, y = 0..1, width = 0.72, height = 1.0)
   * with outward/upward spherical-conical vertex normals (never inverted on backfaces!) so directional
   * sunlight authentically illuminates one side of every pine and shades the other!
   */
  _buildTrees(course) {
    const count = Math.min(2400, Math.round(2250 * (course.pineDensity || 0)));
    if (count <= 0) return;

    const spruceTex = this._loadTex('./textures/spruce_card.png', true, null, true, true);

    // 3-plane star-crossed botanical spruce geometry (0°, 60°, 120°), centered at base y = 0..1, width = 0.72, height = 1.0
    // Subdivided 2x2 per plane (27 verts, 24 tris total) so outward/upward spherical canopy normals wrap smoothly
    const width = 0.72;
    const halfW = width * 0.5;
    const height = 1.0;
    const segX = 2;
    const segY = 2;
    const planeAngles = [0, Math.PI / 3, (2 * Math.PI) / 3];

    const positions = [];
    const normals = [];
    const uvs = [];
    const colors = [];
    const indices = [];
    const tmpN = new THREE.Vector3();

    // Tightly frame the spruce alpha silhouette (x: 133..379, y: 10..503 of 512px) with generous margin
    const uMin = 0.18;
    const uMax = 0.82;
    const vMin = 0.01;
    const vMax = 0.99;

    for (let p = 0; p < planeAngles.length; p++) {
      const ang = planeAngles[p];
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const vBase = p * (segX + 1) * (segY + 1);

      for (let iy = 0; iy <= segY; iy++) {
        const ty = iy / segY; // 0 = trunk base, 0.5 = mid boughs, 1.0 = sunlit spire tip
        const py = ty * height;
        const v = vMin + ty * (vMax - vMin);
        const nyBase = 0.38 + ty * 0.72;
        const radWeight = 1.0 - ty * 0.45;
        const vertAo = 0.62 + ty * 0.50; // subtle shaded lower boughs -> sunlit crown tip

        for (let ix = 0; ix <= segX; ix++) {
          const tx = (ix / segX) * 2 - 1; // -1, 0, +1
          const px = tx * halfW * cosA;
          const pz = tx * halfW * sinA;
          const u = uMin + (ix / segX) * (uMax - uMin);

          // Outward radial + upward spherical-conical normal so sunlight lights one side & shades the other
          tmpN.set(tx * cosA * radWeight, nyBase, tx * sinA * radWeight).normalize();

          // Subtle inner-trunk depth shading vs outer bough highlight
          const ao = vertAo * (ix === 1 ? 0.91 : 1.04);

          positions.push(px, py, pz);
          normals.push(tmpN.x, tmpN.y, tmpN.z);
          uvs.push(u, v);
          colors.push(ao, ao, ao);
        }
      }

      for (let iy = 0; iy < segY; iy++) {
        for (let ix = 0; ix < segX; ix++) {
          const a = vBase + iy * (segX + 1) + ix;
          const b = a + 1;
          const c = a + (segX + 1);
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
    }

    const treeGeo = new THREE.BufferGeometry();
    treeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    treeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    treeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    treeGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    treeGeo.setIndex(indices);

    const isAutumn = Boolean(course.autumnTint);
    const treeMat = new THREE.MeshStandardMaterial({
      map: spruceTex,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.0,
      vertexColors: true,
    });

    treeMat.customProgramCacheKey = () =>
      isAutumn ? 'spruce_botanical_autumn_v1' : 'spruce_botanical_alpine_v1';

    treeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uIsAutumn = { value: isAutumn ? 1.0 : 0.0 };
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uIsAutumn;`
        )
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
            if ( uIsAutumn > 0.5 ) {
              float needleLuma = dot( sampledDiffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) );
              float isGreenNeedle = smoothstep( -0.02, 0.04, sampledDiffuseColor.g - sampledDiffuseColor.r );
              sampledDiffuseColor.rgb = mix( sampledDiffuseColor.rgb, vec3( needleLuma * 1.62 ), isGreenNeedle * 0.86 );
            }
            diffuseColor *= sampledDiffuseColor;
          #endif`
        );
    };

    const trees = new THREE.InstancedMesh(treeGeo, treeMat, count);
    trees.castShadow = false;
    trees.receiveShadow = true;

    // Lightweight 1-draw-call dark AO ground shadow discs tucked right beneath valley & rim trees
    const aoGeo = new THREE.PlaneGeometry(1, 1);
    aoGeo.rotateX(-Math.PI * 0.5);
    const aoMat = new THREE.MeshBasicMaterial({
      map: this._getTreeAoTex(),
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const aoDiscs = new THREE.InstancedMesh(aoGeo, aoMat, count);
    aoDiscs.castShadow = false;
    aoDiscs.receiveShadow = false;

    const dummy = new THREE.Object3D();
    const aoDummy = new THREE.Object3D();
    const upVec = new THREE.Vector3(0, 1, 0);
    const tNorm = new THREE.Vector3();
    const sunHoriz = new THREE.Vector2(this.sunDir.x, this.sunDir.z).normalize();
    const col = new THREE.Color();

    // Luminous tint multipliers preserving the natural spruce needle detail & brown trunk
    const alpinePalette =
      course.id === 'moab'
        ? [0xbfa87a, 0xa89b6e, 0x9ab07c, 0xc9b482, 0x8ea070]
        : course.id === 'tianmen'
          ? [0x92b898, 0xa4c89e, 0x84aa8c, 0xb8d4a6, 0x9ec094]
          : course.id === 'kjerag'
            ? [0x92b29e, 0xa6c4a8, 0xc2d6b4, 0xd8e2ba, 0x8aa896, 0xb6ccaa]
            : [0x98b694, 0xaec69c, 0xc8daaa, 0xdfe8b6, 0xf2eba8, 0x8ea88e, 0xd0dfae];

    // Fiery Appalachian autumn crimson, burnt orange, golden maple, russet & deep hemlock
    const autumnPalette = [0xe83c20, 0xf2761e, 0xf6bc2c, 0xc6381e, 0xd8581c, 0xf09b24, 0x7ca258, 0x628c4a];

    let placed = 0;
    let aoPlaced = 0;
    let attempts = 0;
    const maxAttempts = count * 7;

    while (placed < count && attempts < maxAttempts) {
      attempts++;
      const z = 45 - hash2(attempts, 1.37) * 1940;
      const cx = course.centerX(z);
      const hw = course.halfWidth(z);
      const side = hash2(attempts, 2.91) > 0.5 ? 1 : -1;

      // Ecological clustering: (1) lush valley groves, (2) talus scree & cliff ledges, (3) dense cliff rims!
      const band = hash2(attempts, 4.73);
      let offset;
      if (band < 0.36) {
        offset = 24 + hash2(attempts, 5.19) * (hw * 0.54);
      } else if (band < 0.64) {
        offset = hw * 0.58 + hash2(attempts, 6.13) * (hw * 0.48);
      } else {
        offset = hw * 1.08 + hash2(attempts, 7.81) * 185;
      }

      const x = cx + side * offset;

      // Keep launch exit terrace, landing pad bullseye & central river channel clear
      if (z > -36 && Math.abs(x - course.launchPos.x) < 28) continue;
      if (z < -1570 && Math.abs(x - cx) < 64) continue;
      if (course.hasRiver) {
        const riverX = cx + Math.sin(z * 0.0085) * 15;
        if (Math.abs(x - riverX) < 22) continue;
      }

      const y = sampleTerrainHeight(course, x, z);
      const probeStep = 4.5;
      const yProbeX = sampleTerrainHeight(course, x + probeStep, z);
      const yProbeZ = sampleTerrainHeight(course, x, z + probeStep);
      const dxH = yProbeX - y;
      const dzH = yProbeZ - y;
      const slope = Math.max(Math.abs(dxH), Math.abs(dzH));
      if (slope > 7.4) continue;
      if (course.hasSnowPeaks && y > 418) continue;

      // Natural per-instance scale: 15m–34m height with organic horizontal crown width variance
      const hScale = 15.0 + hash2(attempts, 9.17) * 19.0;
      const wScale = hScale * (0.88 + hash2(attempts, 13.4) * 0.28);

      // Subtle terrain-slope tilt (never leans excessively on steep talus)
      const tiltX = THREE.MathUtils.clamp((dzH / probeStep) * 0.14, -0.13, 0.13);
      const tiltZ = THREE.MathUtils.clamp((-dxH / probeStep) * 0.14, -0.13, 0.13);
      const yaw = hash2(attempts, 11.2) * Math.PI * 2;
      const sinkY = 1.0 + slope * 0.22;

      dummy.position.set(x, y - sinkY, z);
      dummy.rotation.set(tiltX, yaw, tiltZ);
      dummy.scale.set(wScale, hScale, wScale);
      dummy.updateMatrix();
      trees.setMatrixAt(placed, dummy.matrix);

      // Sunlit-to-deep-alpine per-instance tinting (sun-facing hillsides catch warmer golden highlights)
      tNorm.set(-dxH, probeStep, -dzH).normalize();
      const sunFace = THREE.MathUtils.clamp(tNorm.x * sunHoriz.x + tNorm.z * sunHoriz.y, -1, 1);

      if (isAutumn) {
        const idx = Math.floor(hash2(attempts, 17.7) * autumnPalette.length);
        col.setHex(autumnPalette[idx]).offsetHSL(
          (hash2(attempts, 15.1) - 0.5) * 0.025,
          (hash2(attempts, 16.3) - 0.5) * 0.06,
          (hash2(attempts, 19.3) - 0.5) * 0.08 + sunFace * 0.04
        );
      } else {
        const idx = Math.floor(hash2(attempts, 17.7) * alpinePalette.length);
        col.setHex(alpinePalette[idx]).offsetHSL(
          (hash2(attempts, 15.1) - 0.5) * 0.03,
          (hash2(attempts, 16.3) - 0.5) * 0.08,
          (hash2(attempts, 17.9) - 0.5) * 0.08 + sunFace * 0.06
        );
      }
      trees.setColorAt(placed, col);
      placed++;

      // Place grounded AO shadow disc on gentle-to-moderate terrain slopes (prevents floating edges on cliffs)
      if (slope < 4.0) {
        const discSize = wScale * 0.56;
        aoDummy.position.set(x + tNorm.x * 0.28, y + tNorm.y * 0.28, z + tNorm.z * 0.28);
        aoDummy.quaternion.setFromUnitVectors(upVec, tNorm);
        aoDummy.scale.set(discSize, 1, discSize);
        aoDummy.updateMatrix();
        aoDiscs.setMatrixAt(aoPlaced, aoDummy.matrix);
        aoPlaced++;
      }
    }

    trees.count = placed;
    trees.instanceMatrix.needsUpdate = true;
    if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
    this.worldGroup.add(trees);

    if (aoPlaced > 0) {
      aoDiscs.count = aoPlaced;
      aoDiscs.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(aoDiscs);
    } else {
      aoGeo.dispose();
      aoMat.dispose();
    }
  }

  /**
   * Scattered Alpine Granite / Sandstone Boulders & Valley Talus (1 single InstancedMesh draw call!).
   * Sculpted angular deformed DodecahedronGeometry nestled along cliff bases, scree slopes,
   * and riverbanks so sheer gorge walls blend organically into the valley floor.
   */
  _buildValleyBoulders(course) {
    if (course.flatOuterTerrain) return;

    const count = 260;
    const boulderGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const pos = boulderGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      // Deterministic angular granite/sandstone fracture displacement (keeps non-indexed edges watertight!)
      const n1 = Math.sin(vx * 3.7 + vz * 2.3) * Math.cos(vy * 4.1 - vx * 1.9);
      const n2 = Math.sin(vz * 5.9 - vy * 3.3) * Math.cos(vx * 5.1 + vy * 2.7);
      const disp = 0.86 + n1 * 0.20 + n2 * 0.11;
      vx *= disp * 1.24;
      vy *= disp * (vy < -0.25 ? 0.58 : 0.78);
      vz *= disp * 1.08;
      pos.setXYZ(i, vx, vy, vz);
    }
    boulderGeo.computeVertexNormals();

    const texBase = course.cliffTex || 'limestone';
    const pbrBase =
      texBase === 'wadirum' ? 'sandstone' :
      ['limestone', 'sandstone', 'granite', 'karst', 'meadow', 'cape'].includes(texBase) ? texBase : 'granite';
    const rockAlbedo = this._loadTex(`./textures/${texBase}_albedo.jpg`, true, [2, 2]);
    const rockNormal = this._loadTex(`./textures/${pbrBase}_normal.jpg`, false, [2, 2]);

    const baseTintHex =
      course.id === 'moab' ? 0xd98358 :
      course.id === 'wadirum' ? 0xdc9364 :
      course.id === 'yosemite' ? 0xcac5ba :
      course.id === 'tianmen' ? 0x8ea09c :
      course.id === 'twinfalls' ? 0x908578 :
      course.id === 'newriver' ? 0x9c988e :
      course.id === 'kjerag' ? 0xb4bec8 :
      course.id === 'rio' ? 0x988f86 : 0xc8c5be;

    const boulderMat = new THREE.MeshStandardMaterial({
      map: rockAlbedo,
      normalMap: rockNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughness: 0.90,
      metalness: 0.03,
    });

    const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, count);
    boulders.castShadow = false;
    boulders.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const baseCol = new THREE.Color(baseTintHex);
    const col = new THREE.Color();

    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 8) {
      attempts++;
      const z = 25 - hash2(attempts, 81.3) * 1840;
      const cx = course.centerX(z);
      const hw = course.halfWidth(z);
      const side = hash2(attempts, 83.7) > 0.5 ? 1 : -1;
      const band = hash2(attempts, 85.1);

      let x;
      let isRiverBoulder = false;
      if (band < 0.56) {
        // Cliff-base scree aprons & talus fans (blends sheer cliff wall into valley floor!)
        const talusT = hash2(attempts, 87.9);
        const offset = hw * (0.54 + talusT * 0.44);
        x = cx + side * offset;
      } else if (band < 0.86) {
        // Riverbanks / canyon wash floor boulders
        isRiverBoulder = Boolean(course.hasRiver);
        if (course.hasRiver) {
          const riverX = cx + Math.sin(z * 0.0085) * 15;
          x = riverX + side * (16 + hash2(attempts, 89.3) * 20);
        } else {
          x = cx + side * (18 + hash2(attempts, 89.3) * (hw * 0.50));
        }
      } else {
        // Upper cliff-rim crags & glacial erratics
        x = cx + side * (hw * 1.06 + hash2(attempts, 91.7) * 58);
      }

      // Keep launch exit, landing pad, center river & Rio Guanabara Bay / Copacabana clear
      if (z > -38 && Math.abs(x - course.launchPos.x) < 30) continue;
      if (z < -1565 && Math.abs(x - cx) < 62) continue;
      if (course.id === 'rio' && z < -980) continue;

      const y = sampleTerrainHeight(course, x, z);
      const yProbeX = sampleTerrainHeight(course, x + 4.0, z);
      const yProbeZ = sampleTerrainHeight(course, x, z + 4.0);
      const slope = Math.max(Math.abs(yProbeX - y), Math.abs(yProbeZ - y));
      if (slope > 9.5) continue;

      // Larger angular talus blocks at cliff bases, smaller weathered stones along riverbanks
      const sizeBase = isRiverBoulder
        ? 1.8 + hash2(attempts, 93.1) * 3.4
        : 3.2 + Math.pow(hash2(attempts, 93.1), 1.35) * 8.2;
      const sx = sizeBase * (0.85 + hash2(attempts, 95.3) * 0.45);
      const sy = sizeBase * (0.55 + hash2(attempts, 97.1) * 0.42);
      const sz = sizeBase * (0.82 + hash2(attempts, 99.7) * 0.46);

      // Embed 30% of boulder height into scree/meadow so zero boulders ever float
      dummy.position.set(x, y - sy * 0.30, z);
      dummy.rotation.set(
        (hash2(attempts, 101.3) - 0.5) * 0.55,
        hash2(attempts, 103.9) * Math.PI * 2,
        (hash2(attempts, 105.7) - 0.5) * 0.55
      );
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      boulders.setMatrixAt(placed, dummy.matrix);

      // Subtle geological mineral & mossy-riverbank tint variation per boulder
      col.copy(baseCol).offsetHSL(
        (hash2(attempts, 107.1) - 0.5) * 0.04,
        (hash2(attempts, 109.3) - 0.5) * 0.08,
        (hash2(attempts, 111.7) - 0.5) * 0.14 - (isRiverBoulder ? 0.06 : 0.0)
      );
      boulders.setColorAt(placed, col);
      placed++;
    }

    boulders.count = placed;
    boulders.instanceMatrix.needsUpdate = true;
    if (boulders.instanceColor) boulders.instanceColor.needsUpdate = true;
    this.worldGroup.add(boulders);
  }

  /**
   * Drifting 3D Sunlit High-Altitude Cumulus Cloud Deck (1 single GPU-animated draw call!).
   * 42 soft feathered backlit cumulus puffs organized into cohesive multi-puff alpine cloud banks
   * at y = 540..820m (completely above every launch platform & flight corridor), catching warm
   * golden sun-rim Mie forward scattering as they drift slowly across the upper gorge sky.
   */
  _buildSkyClouds(course) {
    const mistTex = this._loadTex('./textures/mist_puff.png', true, null, true, true);
    const puffCount = 42;
    const bankCount = 14; // 14 cohesive 3-puff cumulus banks = 42 puffs

    const centers = new Float32Array(puffCount * 3);
    const scales = new Float32Array(puffCount * 4); // width, height, opacity, rimStrength
    const anims = new Float32Array(puffCount * 4);  // phase, driftSpeed, driftAmpX, driftAmpZ

    const isDubai = course.id === 'dubai';
    const isDesert = course.id === 'moab' || course.id === 'wadirum';
    const baseOpacity = isDubai ? 0.34 : isDesert ? 0.44 : 0.56;

    let idx = 0;
    for (let b = 0; b < bankCount; b++) {
      // Spread cumulus banks along & ahead of the entire gorge corridor so the forward sky feels massively 3D
      const tz = b / (bankCount - 1);
      const bankZ = 180 - tz * 2550 + (hash2(b, 211.3) - 0.5) * 220;
      const cx = course.centerX(THREE.MathUtils.clamp(bankZ, -1680, 0));
      const bankX = cx + (hash2(b, 213.7) - 0.5) * 1950;
      const bankY = 565 + hash2(b, 217.9) * 215; // base bank center strictly inside 540..820m
      const bankDriftSpeed = 0.045 + hash2(b, 221.1) * 0.045;
      const bankPhase = hash2(b, 223.9) * Math.PI * 2;
      const bankAmpX = 75 + hash2(b, 227.3) * 95;
      const bankAmpZ = 22 + hash2(b, 229.7) * 34;

      // 3 overlapping puffs per cumulus bank: wide base + 2 billowing sunlit domes
      const subOffsets = [
        { dx: 0,    dy: -16, dz: 0,   wMul: 1.25, hMul: 0.78, opMul: 0.92 },
        { dx: -72,  dy: 18,  dz: -24, wMul: 0.96, hMul: 0.98, opMul: 1.00 },
        { dx: 68,   dy: 26,  dz: 22,  wMul: 0.90, hMul: 1.04, opMul: 0.96 },
      ];

      for (let s = 0; s < 3 && idx < puffCount; s++) {
        const sub = subOffsets[s];
        const px = bankX + sub.dx * (0.8 + hash2(idx, 231.1) * 0.45);
        const py = THREE.MathUtils.clamp(bankY + sub.dy + (hash2(idx, 233.3) - 0.5) * 24, 540, 820);
        const pz = bankZ + sub.dz * (0.8 + hash2(idx, 237.7) * 0.45);

        const w = (240 + hash2(idx, 241.3) * 210) * sub.wMul;
        const h = (105 + hash2(idx, 243.9) * 85) * sub.hMul;
        const op = baseOpacity * sub.opMul * (0.82 + hash2(idx, 247.1) * 0.30);
        const rim = 0.85 + hash2(idx, 251.3) * 0.45;

        centers[idx * 3] = px;
        centers[idx * 3 + 1] = py;
        centers[idx * 3 + 2] = pz;

        scales[idx * 4] = w;
        scales[idx * 4 + 1] = h;
        scales[idx * 4 + 2] = op;
        scales[idx * 4 + 3] = rim;

        anims[idx * 4] = bankPhase + s * 0.35;
        anims[idx * 4 + 1] = bankDriftSpeed;
        anims[idx * 4 + 2] = bankAmpX;
        anims[idx * 4 + 3] = bankAmpZ;
        idx++;
      }
    }

    const basePlane = new THREE.PlaneGeometry(1, 1);
    const cloudGeo = new THREE.InstancedBufferGeometry();
    cloudGeo.setIndex(basePlane.index);
    cloudGeo.setAttribute('position', basePlane.attributes.position);
    cloudGeo.setAttribute('uv', basePlane.attributes.uv);
    cloudGeo.setAttribute('aCloudCenter', new THREE.InstancedBufferAttribute(centers, 3));
    cloudGeo.setAttribute('aCloudScale', new THREE.InstancedBufferAttribute(scales, 4));
    cloudGeo.setAttribute('aCloudAnim', new THREE.InstancedBufferAttribute(anims, 4));
    cloudGeo.instanceCount = puffCount;

    const topCol = isDubai
      ? new THREE.Color(0x9fb0d0)
      : isDesert
        ? new THREE.Color(0xfff1dc)
        : new THREE.Color(0xfffdf8);
    const baseCol = isDubai
      ? new THREE.Color(0x4b5878)
      : isDesert
        ? new THREE.Color(0xc88d74)
        : new THREE.Color(0xa6bdd6);
    const rimCol = new THREE.Color(course.sunColor || 0xffe4b8);
    const fogColor = new THREE.Color(course.fogColor || 0x9ec4e8);
    const fogDensity = this.scene.fog?.density ?? course.fogDensity ?? 0.00035;

    const cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: mistTex },
        uTime: { value: 0 },
        uSunDir: { value: this.sunDir.clone() },
        uTopColor: { value: topCol },
        uBaseColor: { value: baseCol },
        uRimColor: { value: rimCol },
        uFogColor: { value: fogColor },
        uFogDensity: { value: fogDensity },
      },
      vertexShader: `
        attribute vec3 aCloudCenter;
        attribute vec4 aCloudScale;
        attribute vec4 aCloudAnim;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vAlpha;
        varying float vRimStrength;
        varying float vFogDepth;

        void main() {
          vUv = uv;
          float t = uTime * aCloudAnim.y + aCloudAnim.x;
          vec3 center = aCloudCenter;
          // Slow continuous alpine wind drift across the upper gorge sky
          center.x += sin( t ) * aCloudAnim.z;
          center.z += cos( t * 0.65 ) * aCloudAnim.w;
          center.y += sin( t * 0.8 + aCloudAnim.x ) * 8.0;

          // Horizon-locked 3D camera billboard so clouds never spin awkwardly during wingsuit banks
          vec3 camFwd = normalize( -vec3( viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2] ) );
          vec3 worldUp = vec3( 0.0, 1.0, 0.0 );
          vec3 horizRight = cross( camFwd, worldUp );
          float hrLen = length( horizRight );
          vec3 billRight = hrLen > 0.05
            ? horizRight / hrLen
            : vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] );
          vec3 billUp = normalize( cross( billRight, camFwd ) );

          vec3 worldPos = center
            + billRight * ( position.x * aCloudScale.x )
            + billUp * ( position.y * aCloudScale.y );

          vec4 mvPosition = viewMatrix * vec4( worldPos, 1.0 );
          vWorldPos = worldPos;
          vFogDepth = max( 1.0, -mvPosition.z );
          vAlpha = aCloudScale.z;
          vRimStrength = aCloudScale.w;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uSunDir;
        uniform vec3 uTopColor;
        uniform vec3 uBaseColor;
        uniform vec3 uRimColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vAlpha;
        varying float vRimStrength;
        varying float vFogDepth;

        void main() {
          vec4 tex = texture2D( uMap, vUv );
          vec2 centered = ( vUv - 0.5 ) * 2.0;
          float edgeFade = 1.0 - smoothstep( 0.52, 0.98, length( centered ) );
          float density = tex.a * edgeFade;
          if ( density < 0.015 ) discard;

          // 3D volumetric vertical cumulus shading: luminous sunlit dome -> cool shaded underside
          float heightShade = smoothstep( 0.14, 0.86, vUv.y );
          vec3 cloudCol = mix( uBaseColor, uTopColor, heightShade );

          // Backlit golden sun-rim Mie forward scattering along cloud fringes
          vec3 viewRay = normalize( vWorldPos - cameraPosition );
          float sunDot = max( dot( viewRay, uSunDir ), 0.0 );
          float mieGlow = pow( sunDot, 3.2 ) * 0.44 + pow( sunDot, 11.0 ) * 0.68;
          float silverLining = ( 1.0 - density * 0.60 ) * ( 0.45 + 0.55 * heightShade );
          cloudCol += uRimColor * mieGlow * silverLining * vRimStrength;

          // Smooth high-altitude aerial fade into the sky dome at extreme distance
          float nearFade = smoothstep( 65.0, 210.0, vFogDepth );
          float farFade = 1.0 - smoothstep( 1850.0, 3450.0, vFogDepth );
          float fogFactor = 1.0 - exp( -uFogDensity * uFogDensity * vFogDepth * vFogDepth * 0.28 );
          cloudCol = mix( cloudCol, uFogColor, clamp( fogFactor * 0.40, 0.0, 0.50 ) );

          float finalAlpha = clamp( density * vAlpha * nearFade * farFade, 0.0, 0.86 );
          if ( finalAlpha < 0.01 ) discard;
          gl_FragColor = vec4( cloudCol, finalAlpha );
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });

    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    cloudMesh.frustumCulled = false;
    cloudMesh.renderOrder = -1;
    this.worldGroup.add(cloudMesh);
    this.volumetricMaterials.push(cloudMat);
  }

  /**
   * Authentic Bernese Oberland Swiss Chalets (proper pitched overhanging timber gable roofs,
   * cream stone lower base + warm aged timber upper floor!) + Winding Valley Road!
   */
  _buildSwissChalets(course) {
    const count = 58;

    // Cream plaster lower story
    const baseGeo = new THREE.BoxGeometry(9.6, 3.2, 12.6);
    baseGeo.translate(0, 1.6, 0);

    // Aged dark timber upper story
    const upperGeo = new THREE.BoxGeometry(10.0, 2.8, 13.0);
    upperGeo.translate(0, 4.6, 0);

    // Proper overhanging pitched gable triangular-prism roof (NOT a cone!)
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-6.8, 0);
    roofShape.lineTo(6.8, 0);
    roofShape.lineTo(0, 4.0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 15.2,
      bevelEnabled: false,
    });
    roofGeo.translate(0, 5.8, -7.6);

    const baseMat = new THREE.MeshStandardMaterial({ color: 0xeee6d5, roughness: 0.84 });
    const upperMat = new THREE.MeshStandardMaterial({ color: 0x6b472e, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3f2419, roughness: 0.90 });

    const bases = new THREE.InstancedMesh(baseGeo, baseMat, count);
    const uppers = new THREE.InstancedMesh(upperGeo, upperMat, count);
    const roofs = new THREE.InstancedMesh(roofGeo, roofMat, count);
    const dummy = new THREE.Object3D();

    // Cluster chalets into authentic village knots along the emerald Lauterbrunnen valley!
    const clusterZs = [-380, -560, -780, -1040, -1320];
    let placed = 0;
    for (let i = 0; i < count; i++) {
      const clusterZ = clusterZs[i % clusterZs.length];
      const z = clusterZ + (hash2(i, 31.1) - 0.5) * 230;
      const cx = course.centerX(z);
      const riverX = cx + Math.sin(z * 0.0085) * 15;
      const side = i % 2 === 0 ? -1 : 1;
      const hw = course.halfWidth(z);
      const x = riverX + side * (22 + hash2(i, 37.3) * Math.min(48, hw * 0.44));
      const y = sampleTerrainHeight(course, x, z);
      // Skip steep slopes
      if (Math.abs(sampleTerrainHeight(course, x + 5, z) - y) > 3.2) continue;

      const s = 0.72 + hash2(i, 41.7) * 0.48;
      dummy.position.set(x, y - 0.6, z);
      dummy.rotation.set(0, (hash2(i, 43.9) - 0.5) * 0.65, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      bases.setMatrixAt(placed, dummy.matrix);
      uppers.setMatrixAt(placed, dummy.matrix);
      roofs.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    bases.count = placed;
    uppers.count = placed;
    roofs.count = placed;
    bases.instanceMatrix.needsUpdate = true;
    uppers.instanceMatrix.needsUpdate = true;
    roofs.instanceMatrix.needsUpdate = true;
    this.worldGroup.add(bases, uppers, roofs);

    // Winding Swiss alpine valley road ribbon beside the river (1 draw call!)
    const segZ = 110;
    const rPos = [];
    const rIdx = [];
    for (let iz = 0; iz <= segZ; iz++) {
      const tz = iz / segZ;
      const z = -120 - tz * 1680;
      const roadX = course.centerX(z) + Math.sin(z * 0.0085) * 15 - 24;
      const y = sampleTerrainHeight(course, roadX, z) + 0.35;
      rPos.push(roadX - 2.4, y, z, roadX + 2.4, y, z);
    }
    for (let iz = 0; iz < segZ; iz++) {
      const a = iz * 2;
      rIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    roadGeo.setIndex(rIdx);
    roadGeo.computeVertexNormals();
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.92 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.receiveShadow = true;
    this.worldGroup.add(road);
  }

  /**
   * Soft Feathered Volumetric Sunbeam God-Rays (1 single InstancedMesh draw call!)
   * Positioned to slice dramatically through Moab Natural Arches & Tianmen Heaven's Gate!
   */
  _buildGodRays(course) {
    const beamTex = this._loadTex('./textures/godray_beam.png', true, [1, 1], true);
    const rayMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: course.godRayColor || 0xffe4b0,
      transparent: true,
      opacity: course.id === 'moab' ? 0.36 : course.id === 'tianmen' ? 0.30 : 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const transforms = [];
    const dummy = new THREE.Object3D();

    // Hero sunbeams slicing directly through every natural arch (Moab & Tianmen signature shot!)
    for (const arch of course.arches || []) {
      const cx = course.centerX(arch.z) + arch.dx;
      for (let k = -1; k <= 1; k++) {
        dummy.position.set(cx + k * 24, arch.centerY + 42, arch.z + k * 14);
        dummy.rotation.set(0, course.id === 'moab' ? 0.32 + k * 0.14 : -0.25 + k * 0.14, course.id === 'moab' ? 0.52 : -0.44);
        dummy.scale.set(arch.spanHalfWidth * 1.48, 430, 1);
        dummy.updateMatrix();
        transforms.push(dummy.matrix.clone());
      }
    }

    // Additional soft canyon sunbeam shafts along the flight line
    const rayCount = 6;
    for (let i = 0; i < rayCount; i++) {
      const z = -220 - i * 245;
      const cx = course.centerX(z);
      dummy.position.set(cx + (i % 2 === 0 ? -36 : 36), 255, z);
      dummy.rotation.set(0, 0.22, course.id === 'moab' ? 0.48 : -0.40);
      dummy.scale.set(140, 620, 1);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
    }

    if (transforms.length > 0) {
      const unitPlane = new THREE.PlaneGeometry(1, 1);
      const rayInst = new THREE.InstancedMesh(unitPlane, rayMat, transforms.length);
      for (let i = 0; i < transforms.length; i++) {
        rayInst.setMatrixAt(i, transforms[i]);
      }
      rayInst.instanceMatrix.needsUpdate = true;
      rayInst.frustumCulled = false;
      this.worldGroup.add(rayInst);
    }
  }

  /**
   * Lush Multi-Layered Sea of Clouds for Tianmen Mountain China (matching ref_tianmen_arch!)
   * Undulating cloud-carpet floor + 175 GPU-animated billowing cloud puffs in ONLY 2 draw calls!
   */
  _buildCloudSea(course) {
    const mistTex = this._loadTex('./textures/mist_puff.png', true);

    // 1. Luminous billowing cloud-sea floor blanket filling the lower abyss (1 draw call!)
    const segX = 24, segZ = 48;
    const floorGeo = new THREE.PlaneGeometry(980, 2100, segX, segZ);
    floorGeo.rotateX(-Math.PI / 2);
    const fPos = floorGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const lx = fPos.getX(i);
      const lz = fPos.getZ(i);
      const wz = -920 + lz;
      const wx = course.centerX(wz) + lx;
      const billow = fbm2D(wx * 0.006, wz * 0.006, 3) * 28;
      const y = course.floorY(wz) + 42 + billow;
      fPos.setXYZ(i, wx, y, wz);
    }
    floorGeo.computeVertexNormals();
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0xeef5fc,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const cloudFloor = new THREE.Mesh(floorGeo, floorMat);
    this.worldGroup.add(cloudFloor);

    // 2. 175 Billowing Volumetric Cloud Puffs swirling through the chasm & curling through Heaven's Gate (1 draw call!)
    const count = 175;
    const puffs = [];
    for (let i = 0; i < count; i++) {
      const isArchMist = i < 38;
      const z = isArchMist
        ? -740 + (hash2(i, 51.3) - 0.5) * 280
        : -90 - hash2(i, 51.3) * 1780;
      const cx = course.centerX(z);
      const x = cx + (hash2(i, 53.7) - 0.5) * (isArchMist ? 280 : 580);
      const y = isArchMist
        ? 105 + hash2(i, 59.1) * 155
        : course.floorY(z) + 26 + hash2(i, 59.1) * 92;
      const size = (isArchMist ? 115 : 175) + hash2(i, 67.1) * 185;
      const alpha = isArchMist ? 0.28 + hash2(i, 61.3) * 0.22 : 0.44 + hash2(i, 61.3) * 0.28;
      const bright = i % 3 === 0;
      puffs.push({
        x,
        y,
        z,
        size,
        alpha,
        phase: hash2(i, 71.9) * Math.PI * 2,
        driftX: 24,
        driftY: 8,
        speed: 0.16 + hash2(i, 74.1) * 0.14,
        r: bright ? 1.0 : 0.92,
        g: bright ? 1.0 : 0.95,
        b: bright ? 1.0 : 0.99,
      });
    }
    this._addVolumetricPoints(puffs, mistTex, course, 360);
  }

  _makeLogoCanvasTex(width, height, bgHex, drawExtra = null) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const draw = () => {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, width, height);
      if (drawExtra) drawExtra(ctx, width, height);
      if (this.logoImg && this.logoImg.complete && this.logoImg.naturalWidth > 0) {
        const aspect = this.logoImg.naturalWidth / this.logoImg.naturalHeight;
        const logoW = width * 0.76;
        const logoH = logoW / aspect;
        ctx.drawImage(this.logoImg, (width - logoW) * 0.5, (height - logoH) * 0.5, logoW, logoH);
      }
    };
    draw();
    this.logoCanvases.push({ draw, tex });
    return tex;
  }

  _getTimberTexture() {
    if (this._timberTex) return this._timberTex;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Warm weathered alpine larch/cedar timber base
    ctx.fillStyle = '#6c5641';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle organic wood grain fibers + weathered grey-brown streaks
    for (let i = 0; i < 160; i++) {
      const y = (i / 160) * 256;
      const tone = hash2(i, 13.7);
      ctx.fillStyle = tone > 0.62
        ? 'rgba(138, 114, 88, 0.24)'
        : tone < 0.34
          ? 'rgba(48, 36, 26, 0.28)'
          : 'rgba(105, 96, 84, 0.18)';
      ctx.fillRect(0, y, 512, 1.5 + hash2(i, 31.1) * 2.5);
    }

    // Subtle alpine knots & nail/bolt weathering
    for (let k = 0; k < 5; k++) {
      const kx = 55 + hash2(k, 4.1) * 400;
      const ky = 36 + hash2(k, 9.7) * 184;
      const grad = ctx.createRadialGradient(kx, ky, 2, kx, ky, 22);
      grad.addColorStop(0, 'rgba(38, 28, 20, 0.55)');
      grad.addColorStop(0.5, 'rgba(72, 54, 38, 0.25)');
      grad.addColorStop(1, 'rgba(72, 54, 38, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle plank bevel edge darkening for crisp plank separation
    ctx.fillStyle = 'rgba(28, 22, 16, 0.42)';
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 246, 512, 10);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this._timberTex = tex;
    return tex;
  }

  _getTrailEarthTexture() {
    if (this._trailEarthTex) return this._trailEarthTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#5c4d3c';
    ctx.fillRect(0, 0, 256, 512);

    // Compacted alpine trail earth, pebbles & moss-edged shoulders
    for (let i = 0; i < 650; i++) {
      const x = hash2(i, 2.3) * 256;
      const y = hash2(i, 7.9) * 512;
      const r = 1.5 + hash2(i, 15.1) * 5.2;
      const edgeDist = Math.abs(x - 128) / 128;
      if (edgeDist > 0.62 && hash2(i, 21.4) > 0.42) {
        ctx.fillStyle = 'rgba(78, 102, 46, 0.45)';
      } else {
        const v = hash2(i, 29.7);
        ctx.fillStyle = v > 0.65
          ? 'rgba(138, 126, 108, 0.36)'
          : v < 0.35
            ? 'rgba(54, 42, 32, 0.40)'
            : 'rgba(104, 86, 66, 0.32)';
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this._trailEarthTex = tex;
    return tex;
  }

  _getGrassTuftTexture() {
    if (this._grassTuftTex) return this._grassTuftTex;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    // Botanical alpine grass & moss clump (olive-green base fanning into sunlit blades)
    for (let i = 0; i < 58; i++) {
      const u = i / 57;
      const baseX = 36 + u * 184 + (hash2(i, 3.1) - 0.5) * 18;
      const lean = (u - 0.5) * 95 + (hash2(i, 8.7) - 0.5) * 44;
      const bladeH = 105 + hash2(i, 12.3) * 120;
      const tipX = baseX + lean;
      const tipY = 252 - bladeH;
      const ctrlX = baseX + lean * 0.42;
      const ctrlY = 252 - bladeH * 0.62;
      const w = 3.2 + hash2(i, 19.5) * 3.8;

      const grad = ctx.createLinearGradient(baseX, 254, tipX, tipY);
      grad.addColorStop(0.0, '#2e3f1d');
      grad.addColorStop(0.55, '#5f7734');
      grad.addColorStop(1.0, hash2(i, 24.1) > 0.68 ? '#9ba356' : '#7c9442');

      ctx.strokeStyle = grad;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, 254);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this._grassTuftTex = tex;
    return tex;
  }

  _buildLaunchPlatform(course, rockPropMat = null) {
    return this._buildBasePlatform(course, rockPropMat);
  }

  /**
   * Authentic Lauterbrunnen High Ultimate Running BASE Exit Ramp & Natural Cliff Ledge
   * (extending cleanly from z = +18 to z = +0.5 right up to the sheer cliff drop-off,
   * with deck surface aligned cleanly at launchPos.y - 0.92 so jumper boots plant solidly!).
   */
  _buildBasePlatform(course, rockPropMat = null) {
    const g = new THREE.Group();
    g.position.set(course.launchPos.x, course.launchPos.y, course.launchPos.z);

    // Boot soles stand/sprint cleanly at launchPos.y - 0.88..-0.95 -> align ramp walking deck at -0.92!
    const deckTopY = -0.92;
    const isDubai = course.id === 'dubai';
    const isDesert = course.id === 'moab' || course.id === 'wadirum';

    // Official IMPOSSIBLE® palette ONLY for branded exit props (#000000, #FFFFFF, #0D2856, #2563EB, #999999)
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x141922, roughness: 0.42, metalness: 0.72 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x0d2856, roughness: 0.46, metalness: 0.25 });
    const royalBlueMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    const crispWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.05 });

    // Official IMPOSSIBLE® Split-Logo Exit Wind Flag texture (auto-refreshes via logoCanvases)
    const flagTex = this._makeLogoCanvasTex(256, 512, '#0D2856', (ctx, w, h) => {
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(0, 0, w, 34);
      ctx.fillRect(0, h - 34, w, 34);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 34, w, 6);
      ctx.fillRect(0, h - 40, w, 6);
      // Subtle matte-black vertical hoist sleeve edge
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 14, h);
    });
    const flagMat = new THREE.MeshStandardMaterial({
      map: flagTex,
      roughness: 0.52,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });

    const flagPoles = [];
    const addExitFlag = (px, py, pz, sideSign, poleHeight, phase) => {
      flagPoles.push({ px, py, pz, poleHeight });

      // Pivot flag cleanly from its hoist edge so it flutters naturally in the alpine updraft!
      const fw = 1.16;
      const fh = 2.28;
      const fGeo = new THREE.PlaneGeometry(fw, fh, 4, 1);
      fGeo.translate(sideSign * fw * 0.5, 0, 0);
      const flagMesh = new THREE.Mesh(fGeo, flagMat);
      const baseRotY = sideSign > 0 ? -0.18 : 0.18;
      flagMesh.position.set(px, py + poleHeight - fh * 0.5 - 0.16, pz);
      flagMesh.rotation.y = baseRotY;
      g.add(flagMesh);
      this.exitFlags.push({ mesh: flagMesh, baseRotY, phase });
    };

    const flushFlagPoles = () => {
      if (flagPoles.length === 0) return;
      const poleGeo = new THREE.CylinderGeometry(0.055, 0.082, 1.0, 8);
      const poleInst = new THREE.InstancedMesh(poleGeo, steelMat, flagPoles.length);
      const d = new THREE.Object3D();
      for (let i = 0; i < flagPoles.length; i++) {
        const p = flagPoles[i];
        d.position.set(p.px, p.py + p.poleHeight * 0.5, p.pz);
        d.rotation.set(0, 0, 0);
        d.scale.set(1, p.poleHeight, 1);
        d.updateMatrix();
        poleInst.setMatrixAt(i, d.matrix);
      }
      poleInst.instanceMatrix.needsUpdate = true;
      g.add(poleInst);
    };

    if (isDubai) {
      // Sleek Burj Khalifa Architectural Cantilevered Sky-Ramp (z = +18.0 -> +0.5, seated onto cantArm)
      const skyDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.36, 17.5), navyMat);
      skyDeck.position.set(0, deckTopY - 0.18, 9.25);
      skyDeck.receiveShadow = true;
      g.add(skyDeck);

      const supportPedestal = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.0, 16.2), steelMat);
      supportPedestal.position.set(0, deckTopY - 1.32, 9.8);
      g.add(supportPedestal);

      // Crisp Royal-Blue & White takeoff edge threshold + side runner strips
      const lipTrim = new THREE.Mesh(new THREE.BoxGeometry(5.26, 0.10, 0.24), royalBlueMat);
      lipTrim.position.set(0, deckTopY - 0.02, 0.58);
      g.add(lipTrim);

      const whiteEdge = new THREE.Mesh(new THREE.BoxGeometry(5.26, 0.03, 0.10), crispWhiteMat);
      whiteEdge.position.set(0, deckTopY + 0.015, 0.78);
      g.add(whiteEdge);

      [-2.52, 2.52].forEach((sx, idx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 16.4), steelMat);
        rail.position.set(sx, deckTopY + 0.52, 9.4);
        g.add(rail);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 17.4), royalBlueMat);
        strip.position.set(sx * 0.92, deckTopY + 0.03, 9.25);
        g.add(strip);

        addExitFlag(sx, deckTopY, 1.05, Math.sign(sx), 3.6, idx * 1.9);
        addExitFlag(sx * 1.02, deckTopY, 15.2, Math.sign(sx), 3.1, idx * 2.3 + 0.9);
      });

      flushFlagPoles();
      this.worldGroup.add(g);
      return;
    }

    // -------------------------------------------------------------------------
    // NATURAL CLIFF ZONES (Lauterbrunnen High Ultimate & all alpine/canyon cliffs):
    // 1. Sculpted Mossy Rocky Alpine Running-Trail Ledge + Sheer Overhang Cliff Promontory
    // -------------------------------------------------------------------------
    const cliffRockMat = rockPropMat || new THREE.MeshStandardMaterial({
      color: isDesert ? 0x9b5438 : 0x6f7378,
      roughness: 0.94,
    });

    // Helper for organic sculpted ledge elevation around the z = +18..+0.5 running corridor
    const sampleLedgeY = (lx, lz) => {
      const absX = Math.abs(lx);
      const jaggedLipZ = 0.42 + Math.sin(lx * 0.62) * 0.24 + fbm2D(lx * 0.34, 2.1, 2) * 0.38;
      // Sheer cliff drop-off immediately past the jagged alpine lip!
      if (lz < jaggedLipZ) {
        const drop = (jaggedLipZ - lz) * 7.2;
        return deckTopY - 0.18 - drop;
      }
      const lipBlend = THREE.MathUtils.smoothstep(lz, jaggedLipZ, jaggedLipZ + 0.85);
      // Central flat running-trail bed (|x| < 2.2) sits cleanly below timber planks
      const corridorMask = THREE.MathUtils.smoothstep(absX, 1.95, 3.85);
      const outerDrop = THREE.MathUtils.smoothstep(absX, 7.6, 11.8);
      const backDrop = THREE.MathUtils.smoothstep(lz, 19.2, 22.8);
      const cragRise = (0.35 + fbm2D(lx * 0.22 + 5.1, lz * 0.19 + 3.4, 3) * 1.15) * corridorMask;
      const rockyTop = deckTopY - 0.14 + cragRise * (1 - outerDrop * 0.85);
      return THREE.MathUtils.lerp(deckTopY - 8.5, rockyTop, lipBlend) - outerDrop * 10.5 - backDrop * 7.5;
    };

    const ledgeGeo = new THREE.PlaneGeometry(24, 23, 28, 28);
    ledgeGeo.rotateX(-Math.PI * 0.5);
    ledgeGeo.translate(0, 0, 11.4); // covers z ∈ [-0.1, +22.9], x ∈ [-12, +12]
    const lPos = ledgeGeo.attributes.position;
    for (let i = 0; i < lPos.count; i++) {
      const lx = lPos.getX(i);
      const lz = lPos.getZ(i);
      lPos.setY(i, sampleLedgeY(lx, lz));
    }
    ledgeGeo.computeVertexNormals();
    const ledgeMesh = new THREE.Mesh(ledgeGeo, cliffRockMat);
    ledgeMesh.receiveShadow = true;
    g.add(ledgeMesh);

    // Deep sheer cliff promontory pier anchoring the ledge 370m down into the massif (biased back +Z so cliff drops sheer!)
    const pierGeo = new THREE.CylinderGeometry(7.8, 32, 370, 9, 6);
    const pPos = pierGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const px = pPos.getX(i);
      const py = pPos.getY(i);
      const pz = pPos.getZ(i);
      const depthT = THREE.MathUtils.clamp((185 - py) / 370, 0, 1);
      const crag = 1 + fbm2D(px * 0.075 + py * 0.025, pz * 0.075, 2) * 0.26;
      const sx = px * crag * 1.32;
      // Keep upper front cliff face strictly behind z = +0.7 while broadening massively into the mountain behind!
      const sz = pz * crag * (0.90 + depthT * 0.35) + depthT * 18.0;
      pPos.setXYZ(i, sx, py, sz);
    }
    pierGeo.computeVertexNormals();
    const pierMesh = new THREE.Mesh(pierGeo, cliffRockMat);
    pierMesh.position.set(0, deckTopY - 186.4, 9.8);
    g.add(pierMesh);

    // -------------------------------------------------------------------------
    // 2. Compacted Alpine Dirt/Stone Trail Apron + Weathered Timber-Plank BASE Race Ramp (z = +18 -> +0.5)
    // -------------------------------------------------------------------------
    const trailEarthMat = new THREE.MeshStandardMaterial({
      map: this._getTrailEarthTexture(),
      color: isDesert ? 0xc27b52 : 0xb5a795,
      roughness: 0.95,
    });
    const trailGeo = new THREE.PlaneGeometry(4.9, 17.8, 10, 18);
    trailGeo.rotateX(-Math.PI * 0.5);
    trailGeo.translate(0, deckTopY - 0.11, 9.6);
    const tPos = trailGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const tx = tPos.getX(i);
      const tz = tPos.getZ(i);
      const edgeFade = THREE.MathUtils.smoothstep(Math.abs(tx), 1.7, 2.45);
      const frontFade = 1 - THREE.MathUtils.smoothstep(tz, 0.7, 1.5);
      const bump = (fbm2D(tx * 0.7, tz * 0.45, 2) - 0.5) * 0.08;
      tPos.setY(i, deckTopY - 0.11 + bump - edgeFade * 0.24 - frontFade * 0.18);
    }
    trailGeo.computeVertexNormals();
    const trailApron = new THREE.Mesh(trailGeo, trailEarthMat);
    trailApron.receiveShadow = true;
    g.add(trailApron);

    // Twin heavy weathered longitudinal timber stringers supporting the race planks
    const timberTex = this._getTimberTexture();
    const stringerMat = new THREE.MeshStandardMaterial({
      map: timberTex,
      color: 0x6e5b49,
      roughness: 0.90,
    });
    const stringerGeo = new THREE.BoxGeometry(0.24, 0.22, 17.1);
    [-1.18, 1.18].forEach((sx) => {
      const beam = new THREE.Mesh(stringerGeo, stringerMat);
      beam.position.set(sx, deckTopY - 0.18, 9.2);
      g.add(beam);
    });

    // 32 individual weathered alpine timber planks (1 InstancedMesh draw call! z = +17.65 down to +0.76)
    const plankCount = 32;
    const plankGeo = new THREE.BoxGeometry(1.0, 0.11, 0.46);
    const plankMat = new THREE.MeshStandardMaterial({
      map: timberTex,
      roughness: 0.88,
      metalness: 0.02,
    });
    const plankInst = new THREE.InstancedMesh(plankGeo, plankMat, plankCount);
    plankInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < plankCount; i++) {
      const u = i / (plankCount - 1); // 0 = rear trailhead (z=+17.65), 1 = cliff lip (z=+0.76)
      const pz = THREE.MathUtils.lerp(17.65, 0.76, u);
      const isTakeoffZone = pz < 4.5;
      // Trail ramp widens smoothly into a steady 3.55m BASE competition takeoff deck at the cliff lip
      const width = THREE.MathUtils.lerp(2.92, 3.56, THREE.MathUtils.smoothstep(u, 0.35, 0.85))
        + (isTakeoffZone ? 0 : (hash2(i, 4.7) - 0.5) * 0.24);
      const jitterY = isTakeoffZone ? 0 : (hash2(i, 9.3) - 0.5) * 0.018;
      const jitterYaw = isTakeoffZone ? 0 : (hash2(i, 15.1) - 0.5) * 0.028;

      dummy.position.set(0, deckTopY - 0.055 + jitterY, pz);
      dummy.rotation.set(0, jitterYaw, 0);
      dummy.scale.set(width, 1, 1);
      dummy.updateMatrix();
      plankInst.setMatrixAt(i, dummy.matrix);

      // Subtle weathered grey-silver to warm alpine cedar tone per sleeper plank
      const shade = 0.84 + hash2(i, 22.9) * 0.28;
      const warm = hash2(i, 37.3);
      tmpCol.setRGB(shade * (0.94 + warm * 0.12), shade * (0.91 + warm * 0.08), shade * (0.86 + (1 - warm) * 0.10));
      plankInst.setColorAt(i, tmpCol);
    }
    plankInst.instanceMatrix.needsUpdate = true;
    if (plankInst.instanceColor) plankInst.instanceColor.needsUpdate = true;
    g.add(plankInst);

    // Crisp Official IMPOSSIBLE® Takeoff Edge Beam right at the sheer cliff lip (z = +0.50..+0.68)
    const lipBeam = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.14, 0.22), steelMat);
    lipBeam.position.set(0, deckTopY - 0.07, 0.58);
    g.add(lipBeam);

    const lipBlueStrip = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.024, 0.12), royalBlueMat);
    lipBlueStrip.position.set(0, deckTopY + 0.008, 0.56);
    g.add(lipBlueStrip);

    const lipWhiteLine = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.022, 0.045), crispWhiteMat);
    lipWhiteLine.position.set(0, deckTopY + 0.009, 0.68);
    g.add(lipWhiteLine);

    // Matte-steel rock-anchor tie-down plates along the timber ramp margins (1 InstancedMesh draw call!)
    const boltGeo = new THREE.BoxGeometry(0.18, 0.06, 0.24);
    const boltInst = new THREE.InstancedMesh(boltGeo, steelMat, 16);
    let bIdx = 0;
    for (let i = 0; i < 8; i++) {
      const bz = THREE.MathUtils.lerp(16.6, 1.4, i / 7);
      const bx = THREE.MathUtils.lerp(1.42, 1.72, i / 7);
      for (const side of [-1, 1]) {
        dummy.position.set(side * bx, deckTopY - 0.01, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        boltInst.setMatrixAt(bIdx++, dummy.matrix);
      }
    }
    boltInst.instanceMatrix.needsUpdate = true;
    g.add(boltInst);

    // -------------------------------------------------------------------------
    // 3. Sculpted Cliff-Edge Outcrop Crag Stones (1 InstancedMesh draw call using triplanar rockPropMat!)
    // -------------------------------------------------------------------------
    const cragGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const cPos = cragGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const cx = cPos.getX(i), cy = cPos.getY(i), cz = cPos.getZ(i);
      const n = 0.78 + hash2(cx * 17.3 + cy * 9.1, cz * 13.7 + cy * 5.3) * 0.44;
      cPos.setXYZ(i, cx * n * 1.15, cy * n * 0.62, cz * n * 1.05);
    }
    cragGeo.computeVertexNormals();

    const cragCount = 18;
    const cragInst = new THREE.InstancedMesh(cragGeo, cliffRockMat, cragCount);
    for (let i = 0; i < cragCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const u = Math.floor(i / 2) / 8;
      const cz = THREE.MathUtils.lerp(0.85, 17.2, u) + (hash2(i, 6.2) - 0.5) * 1.1;
      const cx = side * (2.55 + hash2(i, 11.4) * 2.85);
      const cy = sampleLedgeY(cx, cz) + 0.18;
      const sx = 0.65 + hash2(i, 16.9) * 1.15;
      const sy = 0.45 + hash2(i, 21.7) * 0.75;
      const sz = 0.72 + hash2(i, 27.3) * 1.25;

      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(
        (hash2(i, 31.1) - 0.5) * 0.4,
        hash2(i, 35.8) * Math.PI * 2,
        (hash2(i, 41.2) - 0.5) * 0.35
      );
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      cragInst.setMatrixAt(i, dummy.matrix);
    }
    cragInst.instanceMatrix.needsUpdate = true;
    g.add(cragInst);

    // -------------------------------------------------------------------------
    // 4. Mossy Alpine Grass & Cliff-Edge Vegetation Tufts (1 InstancedMesh draw call!)
    // -------------------------------------------------------------------------
    const tuftCount = isDesert ? 34 : 76;
    const tuftPlaneA = new THREE.PlaneGeometry(0.76, 0.46);
    tuftPlaneA.translate(0, 0.21, 0);
    const tuftPlaneB = tuftPlaneA.clone();
    tuftPlaneB.rotateY(Math.PI * 0.5);

    // Merge the 2 crossed planes cleanly into one 8-vertex botanical tuft geometry
    const tuftGeo = new THREE.BufferGeometry();
    const posA = tuftPlaneA.attributes.position.array;
    const posB = tuftPlaneB.attributes.position.array;
    const normA = tuftPlaneA.attributes.normal.array;
    const normB = tuftPlaneB.attributes.normal.array;
    const uvA = tuftPlaneA.attributes.uv.array;
    const uvB = tuftPlaneB.attributes.uv.array;
    const idxA = tuftPlaneA.index.array;
    const idxB = tuftPlaneB.index.array;

    const mergedPos = new Float32Array(posA.length + posB.length);
    mergedPos.set(posA, 0);
    mergedPos.set(posB, posA.length);
    const mergedNorm = new Float32Array(normA.length + normB.length);
    mergedNorm.set(normA, 0);
    mergedNorm.set(normB, normA.length);
    const mergedUv = new Float32Array(uvA.length + uvB.length);
    mergedUv.set(uvA, 0);
    mergedUv.set(uvB, uvA.length);
    const mergedIdx = new Uint16Array(idxA.length + idxB.length);
    mergedIdx.set(idxA, 0);
    const vertOffset = posA.length / 3;
    for (let k = 0; k < idxB.length; k++) mergedIdx[idxA.length + k] = idxB[k] + vertOffset;

    tuftGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    tuftGeo.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
    tuftGeo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
    tuftGeo.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
    tuftPlaneA.dispose();
    tuftPlaneB.dispose();

    const tuftTintHex =
      isDesert ? 0xa69d6e :
      course.autumnTint ? 0xb88446 :
      course.id === 'tianmen' || course.id === 'rio' ? 0x6ea858 :
      course.id === 'lauterbrunnen' ? 0x9bb866 : 0x84a05c;
    const tuftMat = new THREE.MeshStandardMaterial({
      map: this._getGrassTuftTexture(),
      color: tuftTintHex,
      alphaTest: 0.32,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    for (let i = 0; i < tuftCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tz = 0.72 + hash2(i, 51.7) * 17.2;
      const tx = side * (1.88 + hash2(i, 57.3) * 4.65);
      const ty = sampleLedgeY(tx, tz) - 0.04;
      const sc = (isDesert ? 0.68 : 0.85) + hash2(i, 61.9) * 0.85;

      dummy.position.set(tx, ty, tz);
      dummy.rotation.set(
        (hash2(i, 66.1) - 0.5) * 0.16,
        hash2(i, 71.3) * Math.PI * 2,
        (hash2(i, 75.7) - 0.5) * 0.16
      );
      dummy.scale.set(sc, sc * (0.8 + hash2(i, 81.2) * 0.55), sc);
      dummy.updateMatrix();
      tuftInst.setMatrixAt(i, dummy.matrix);

      const gShade = 0.82 + hash2(i, 88.4) * 0.34;
      tmpCol.setRGB(gShade, gShade * (0.98 + hash2(i, 92.1) * 0.08), gShade * 0.88);
      tuftInst.setColorAt(i, tmpCol);
    }
    tuftInst.instanceMatrix.needsUpdate = true;
    if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
    g.add(tuftInst);

    // -------------------------------------------------------------------------
    // 5. Crisp Official IMPOSSIBLE® Split-Logo Exit Wind Flags framing cliff lip & sprint trailhead!
    // -------------------------------------------------------------------------
    [-2.42, 2.42].forEach((sx, idx) => {
      const sideSign = Math.sign(sx);
      const lipY = Math.max(deckTopY - 0.12, sampleLedgeY(sx, 1.05));
      addExitFlag(sx, lipY, 1.05, sideSign, 3.65, idx * 1.85);

      const startX = sideSign * 2.72;
      const startY = Math.max(deckTopY - 0.10, sampleLedgeY(startX, 15.2));
      addExitFlag(startX, startY, 15.2, sideSign, 3.05, idx * 2.4 + 0.9);
    });

    flushFlagPoles();
    this.worldGroup.add(g);
  }

  _buildLandingZone(course) {
    const z = -course.courseLength;
    const cx = course.centerX(z);
    const y = sampleTerrainHeight(course, cx, z) + 0.8;

    const g = new THREE.Group();
    g.position.set(cx, y, z);

    // Giant crisp 42m IMPOSSIBLE® Navy/White/Royal-Blue Bullseye Target Pad with Official Split Logo!
    // Concentric rings match exact scoring radii: 12.5m BULLSEYE (-0.75s), 26m INNER (-0.35s), 42m PAD (+500)
    const padTex = this._makeLogoCanvasTex(1024, 1024, '#0D2856', (ctx, w, h) => {
      const cx0 = w * 0.5;
      const cy0 = h * 0.5;
      const maxR = w * 0.48; // maps to 42m radius

      // Outer 42m crisp white border ring
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(cx0, cy0, maxR, 0, Math.PI * 2);
      ctx.stroke();

      // Inner 26m Royal Blue ring (26 / 42 = 0.619)
      ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
      ctx.beginPath();
      ctx.arc(cx0, cy0, maxR * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 18;
      ctx.stroke();

      // Dead-center 12.5m BULLSEYE core (12.5 / 42 = 0.298)
      ctx.fillStyle = 'rgba(37, 99, 235, 0.52)';
      ctx.beginPath();
      ctx.arc(cx0, cy0, maxR * 0.30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 14;
      ctx.stroke();

      // Cardinal precision target crosshair ticks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 10;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx0 + Math.cos(a) * maxR * 0.33, cy0 + Math.sin(a) * maxR * 0.33);
        ctx.lineTo(cx0 + Math.cos(a) * maxR * 0.94, cy0 + Math.sin(a) * maxR * 0.94);
        ctx.stroke();
      }
    });

    const outerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 43.5, 0.9, 48),
      [
        new THREE.MeshStandardMaterial({ color: 0x0d2856, roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.44 }),
        new THREE.MeshStandardMaterial({ color: 0x0d2856, roughness: 0.55 }),
      ]
    );
    outerPad.receiveShadow = true;
    g.add(outerPad);

    // Glowing raised Royal Blue Bullseye rim (12.5m radius) so player spots dead-center target from 200m up!
    const bullseyeRim = new THREE.Mesh(
      new THREE.RingGeometry(11.6, 12.9, 48),
      new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    bullseyeRim.rotation.x = -Math.PI * 0.5;
    bullseyeRim.position.y = 0.56;
    g.add(bullseyeRim);

    // Tall vertical finish beacon pillars so landing zone reads from 500m away
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x2563eb,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.8, 92, 8, 1, true), beaconMat);
      beam.position.set(Math.cos(a) * 40, 46, Math.sin(a) * 40);
      g.add(beam);
    }

    // Animated Windsock beside landing pad
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 14, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    pole.position.set(42, 7, 6);
    g.add(pole);

    const sock = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 6.2, 10, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, side: THREE.DoubleSide, roughness: 0.6 })
    );
    sock.rotation.z = -Math.PI * 0.5;
    sock.position.set(45.2, 13.2, 6);
    g.add(sock);
    this.windsock = sock;

    this.worldGroup.add(g);
  }

  update(dt, timeSec, cameraPos) {
    // Keep skybox centered horizontally on camera so horizon is at infinity
    if (this.skyDome) {
      this.skyDome.position.set(cameraPos.x, cameraPos.y + this.skyOffsetY, cameraPos.z);
    }

    // Keep cinematic Sun Disc & Corona anchored at optical infinity along course.sunPos
    if (this.sunGroup) {
      this.sunGroup.position.set(
        cameraPos.x + this.sunDir.x * 3750,
        cameraPos.y + this.sunDir.y * 3750,
        cameraPos.z + this.sunDir.z * 3750
      );
    }

    // Scroll waterfall foam textures continuously!
    for (const wf of this.animatedWaterfalls) {
      wf.tex.offset.y += dt * wf.speed;
    }

    // Flow glacial river currents / Dubai highway light trails smoothly!
    for (const rv of this.animatedRivers) {
      rv.tex.offset.y -= dt * rv.speed;
    }

    // GPU-animated volumetric mist plumes, specular water shaders & cloud seas (0 CPU vertex work!)
    for (const vm of this.volumetricMaterials) {
      vm.uniforms.uTime.value = timeSec;
    }

    // Legacy sprite hooks (preserved for extraDropZones compatibility)
    for (const m of this.mistSprites) {
      m.sprite.position.y = m.originY + Math.sin(timeSec * m.speed + m.phase) * m.driftH * 0.35;
      m.sprite.material.rotation = Math.sin(timeSec * 0.35 + m.phase) * 0.4;
    }

    for (const c of this.cloudSprites) {
      c.sprite.position.x = c.originX + Math.sin(timeSec * 0.14 + c.phase) * 22;
    }

    // Lightweight per-frame landmark updaters (e.g. Rio Sugarloaf Cable Car Bondinho!)
    for (let i = 0; i < this.customUpdaters.length; i++) {
      this.customUpdaters[i](dt, timeSec, cameraPos);
    }

    // Windsock & cliff-edge IMPOSSIBLE® exit wind flags flutter
    if (this.windsock) {
      this.windsock.rotation.y = Math.sin(timeSec * 4.2) * 0.22;
    }
    for (let i = 0; i < this.exitFlags.length; i++) {
      const f = this.exitFlags[i];
      f.mesh.rotation.y = f.baseRotY + Math.sin(timeSec * 5.2 + f.phase) * 0.16 + Math.sin(timeSec * 11.4 + f.phase * 1.7) * 0.05;
    }
  }
}
