/**
 * IMPOSSIBLE®: WINGSUIT — 10x Global World Map Mission Control
 *
 * Zero-dependency, 100% offline photoreal 3D satellite topographic relief Earth map
 * paired 1:1 with an interactive tactical SVG overlay showcasing all 11 iconic
 * real-world BASE & proximity wingsuit drop zones.
 *
 * STRICT IMPOSSIBLE® BRAND PALETTE ONLY:
 *   - Pure Black: #000000 (deep tactical ocean #040a17)
 *   - Pure White: #FFFFFF
 *   - IMPOSSIBLE Navy Blue: #0D2856
 *   - IMPOSSIBLE Royal Blue: #2563EB (hover #1D4ED8, crisp highlights #3B82F6 / #60A5FA / #93C5FD)
 *   - Official Grey: #999999
 *   - Display: League Gothic (ALL CAPS) · UI: Inter
 *   - Official horizontal split logo: ./brand/impossible-logo-white.png
 *   - Photoreal satellite relief base: ./brand/earth_tactical_map.jpg
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const PB_STORAGE_PREFIX = 'impossible_wingsuit_pb_v1_';

/**
 * Calibrated equirectangular projection aligned 1:1 to ./brand/earth_tactical_map.jpg (1400×700)
 * inside the interactive viewBox="0 0 1000 500" SVG overlay.
 */
function project(lat, lon) {
  return {
    x: 499.27 + lon * 2.7701,
    y: 267.67 - lat * 2.6624,
  };
}

// Exact GPS, non-overlapping callout offsets, feature tags, difficulty & offline fallbacks for all 11 Drop Zones
const DROP_ZONE_GEO = {
  lauterbrunnen: {
    lat: 46.59,
    lon: 7.91,
    shortLabel: 'LAUTERBRUNNEN',
    dx: -24,
    dy: 10,
    anchor: 'end',
    region: 'euaf',
    difficulty: 'PRO',
    tags: ['STAUBBACH FALLS', 'ALPINE GORGE'],
    fallbackName: 'LAUTERBRUNNEN',
    fallbackCountry: 'SWITZERLAND',
    fallbackSubtitle: 'STAUBBACH LIMESTONE GORGE',
    fallbackSkybox: './skyboxes/lauterbrunnen.jpg',
    fallbackElev: 405,
    fallbackGold: 24.0,
    fallbackSilver: 27.5,
    fallbackBronze: 32.0,
  },
  moab: {
    lat: 38.57,
    lon: -109.55,
    shortLabel: 'MOAB',
    dx: 18,
    dy: 26,
    anchor: 'start',
    region: 'na',
    difficulty: 'PRO',
    tags: ['CRIMSON ARCHES', 'RED FIN PORTAL'],
    fallbackName: 'MOAB',
    fallbackCountry: 'UTAH, USA',
    fallbackSubtitle: 'CRIMSON ARCH CANYON',
    fallbackSkybox: './skyboxes/moab.jpg',
    fallbackElev: 395,
    fallbackGold: 24.0,
    fallbackSilver: 27.5,
    fallbackBronze: 32.0,
  },
  yosemite: {
    lat: 37.74,
    lon: -119.59,
    shortLabel: 'YOSEMITE',
    dx: -34,
    dy: 22,
    anchor: 'end',
    region: 'na',
    difficulty: 'PRO',
    tags: ['EL CAPITAN WALL', 'BRIDALVEIL MIST'],
    fallbackName: 'YOSEMITE',
    fallbackCountry: 'CALIFORNIA, USA',
    fallbackSubtitle: 'EL CAPITAN GRANITE WALL',
    fallbackSkybox: './skyboxes/yosemite.jpg',
    fallbackElev: 420,
    fallbackGold: 24.0,
    fallbackSilver: 27.5,
    fallbackBronze: 32.0,
  },
  tianmen: {
    lat: 29.05,
    lon: 110.48,
    shortLabel: 'TIANMEN',
    dx: 18,
    dy: -10,
    anchor: 'start',
    region: 'meas',
    difficulty: 'EXTREME',
    tags: ["HEAVEN'S GATE ARCH", 'CLOUD SEA SPIRES'],
    fallbackName: 'TIANMEN',
    fallbackCountry: 'HUNAN, CHINA',
    fallbackSubtitle: "HEAVEN'S GATE KARST ARCH",
    fallbackSkybox: './skyboxes/tianmen.jpg',
    fallbackElev: 425,
    fallbackGold: 25.0,
    fallbackSilver: 28.5,
    fallbackBronze: 33.0,
  },
  newriver: {
    lat: 38.07,
    lon: -81.08,
    shortLabel: 'NEW RIVER',
    dx: 18,
    dy: -14,
    anchor: 'start',
    region: 'na',
    difficulty: 'PRO',
    tags: ['BRIDGE DAY ARCH', 'APPALACHIAN GORGE'],
    fallbackName: 'NEW RIVER GORGE',
    fallbackCountry: 'WEST VIRGINIA, USA',
    fallbackSubtitle: 'BRIDGE DAY STEEL ARCH',
    fallbackSkybox: './skyboxes/yosemite.jpg',
    fallbackElev: 395,
    fallbackGold: 24.0,
    fallbackSilver: 27.5,
    fallbackBronze: 32.0,
  },
  twinfalls: {
    lat: 42.60,
    lon: -114.45,
    shortLabel: 'TWIN FALLS',
    dx: -28,
    dy: -24,
    anchor: 'end',
    region: 'na',
    difficulty: 'PRO',
    tags: ['PERRINE BRIDGE', 'SNAKE RIVER RIM'],
    fallbackName: 'TWIN FALLS',
    fallbackCountry: 'IDAHO, USA',
    fallbackSubtitle: 'PERRINE BRIDGE & SNAKE RIVER',
    fallbackSkybox: './skyboxes/moab.jpg',
    fallbackElev: 390,
    fallbackGold: 24.0,
    fallbackSilver: 27.5,
    fallbackBronze: 32.0,
  },
  wadirum: {
    lat: 29.58,
    lon: 35.42,
    shortLabel: 'WADI RUM',
    dx: -20,
    dy: 26,
    anchor: 'end',
    region: 'meas',
    difficulty: 'EXTREME',
    tags: ['BURDAH BRIDGE', 'SANDSTONE MONOLITHS'],
    fallbackName: 'WADI RUM',
    fallbackCountry: 'JORDAN',
    fallbackSubtitle: 'BURDAH ROCK BRIDGE',
    fallbackSkybox: './skyboxes/wadirum.jpg',
    fallbackElev: 400,
    fallbackGold: 24.5,
    fallbackSilver: 28.0,
    fallbackBronze: 32.5,
  },
  dubai: {
    lat: 25.20,
    lon: 55.27,
    shortLabel: 'BURJ KHALIFA',
    dx: 18,
    dy: 18,
    anchor: 'start',
    region: 'meas',
    difficulty: 'INSANE',
    tags: ['SUPERTALL SLALOM', 'MARINA TWILIGHT'],
    fallbackName: 'BURJ KHALIFA',
    fallbackCountry: 'DUBAI, UAE',
    fallbackSubtitle: 'DUBAI MARINA SUPERTALL CANYON',
    fallbackSkybox: './skyboxes/dubai.jpg',
    fallbackElev: 465,
    fallbackGold: 24.5,
    fallbackSilver: 28.0,
    fallbackBronze: 32.5,
  },
  kjerag: {
    lat: 59.03,
    lon: 6.59,
    shortLabel: 'KJERAGBOLTEN',
    dx: -22,
    dy: -16,
    anchor: 'end',
    region: 'euaf',
    difficulty: 'INSANE',
    tags: ['WEDGED BOULDER', 'LYSEFJORD CHASM'],
    fallbackName: 'KJERAGBOLTEN',
    fallbackCountry: 'NORWAY',
    fallbackSubtitle: 'LYSEFJORD GLACIER CHASM',
    fallbackSkybox: './skyboxes/kjerag.jpg',
    fallbackElev: 430,
    fallbackGold: 24.5,
    fallbackSilver: 28.0,
    fallbackBronze: 32.5,
  },
  rio: {
    lat: -22.95,
    lon: -43.21,
    shortLabel: 'RIO DE JANEIRO',
    dx: 18,
    dy: 4,
    anchor: 'start',
    region: 'sa',
    difficulty: 'EXTREME',
    tags: ['SUGARLOAF CABLE CAR', 'GUANABARA BAY'],
    fallbackName: 'RIO DE JANEIRO',
    fallbackCountry: 'BRAZIL',
    fallbackSubtitle: 'SUGARLOAF & GUANABARA BAY',
    fallbackSkybox: './skyboxes/rio.jpg',
    fallbackElev: 410,
    fallbackGold: 24.5,
    fallbackSilver: 28.0,
    fallbackBronze: 32.5,
  },
  tablemountain: {
    lat: -33.96,
    lon: 18.41,
    shortLabel: 'TABLE MOUNTAIN',
    dx: 18,
    dy: 4,
    anchor: 'start',
    region: 'euaf',
    difficulty: 'INSANE',
    tags: ['TWELVE APOSTLES', 'TABLECLOTH CLOUD'],
    fallbackName: 'TABLE MOUNTAIN',
    fallbackCountry: 'SOUTH AFRICA',
    fallbackSubtitle: 'TWELVE APOSTLES & CAMPS BAY',
    fallbackSkybox: './skyboxes/tablemountain.jpg',
    fallbackElev: 415,
    fallbackGold: 24.5,
    fallbackSilver: 28.0,
    fallbackBronze: 32.5,
  },
  panama: {
    lat: 8.98,
    lon: -79.52,
    shortLabel: 'PANAMA CITY',
    dx: -18,
    dy: 16,
    anchor: 'end',
    region: 'sa',
    difficulty: 'INSANE',
    tags: ['HELICOPTERS', 'SAIL & CORKSCREW TOWERS'],
    fallbackName: 'PANAMA CITY',
    fallbackCountry: 'PANAMA',
    fallbackSubtitle: 'AVENIDA BALBOA SKYSCRAPER CANYON',
    fallbackSkybox: './skyboxes/panama.jpg',
    fallbackElev: 395,
    fallbackGold: 24.5,
    fallbackSilver: 28.0,
    fallbackBronze: 32.5,
  },
};

// Interactive Region Zoom Presets (smooth GPU-composited scale + pan into each continent)
const REGIONS = [
  {
    id: 'global',
    label: 'GLOBAL',
    zones: null, // all zones
    scale: 1.0,
    cx: 500,
    cy: 250,
  },
  {
    id: 'na',
    label: 'N. AMERICA',
    zones: ['yosemite', 'twinfalls', 'moab', 'newriver'],
    scale: 2.45,
    cx: 218,
    cy: 162,
  },
  {
    id: 'euaf',
    label: 'EUROPE & AFRICA',
    zones: ['lauterbrunnen', 'kjerag', 'tablemountain'],
    scale: 1.46,
    cx: 535,
    cy: 228,
  },
  {
    id: 'meas',
    label: 'MID-EAST & ASIA',
    zones: ['wadirum', 'dubai', 'tianmen'],
    scale: 2.15,
    cx: 698,
    cy: 198,
  },
  {
    id: 'sa',
    label: 'LATIN AMERICA',
    zones: ['panama', 'rio'],
    scale: 1.92,
    cx: 342,
    cy: 292,
  },
];

// Curved Royal Blue great-circle flight corridors connecting global drop zones
const FLIGHT_ROUTES = [
  ['yosemite', 'twinfalls', -10],
  ['twinfalls', 'moab', -8],
  ['moab', 'newriver', -18],
  ['newriver', 'kjerag', -44],
  ['newriver', 'panama', -12],
  ['moab', 'panama', 14],
  ['panama', 'rio', -18],
  ['kjerag', 'lauterbrunnen', 10],
  ['lauterbrunnen', 'wadirum', -16],
  ['wadirum', 'dubai', -12],
  ['dubai', 'tianmen', -30],
  ['lauterbrunnen', 'tablemountain', -28],
  ['rio', 'tablemountain', 28],
  ['dubai', 'tablemountain', 24],
];

function formatGps(lat, lon) {
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
  return `${latStr} · ${lonStr}`;
}

function formatClock(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const whole = Math.floor(rem);
  const hundredths = Math.round((rem - whole) * 100);
  const adjWhole = hundredths === 100 ? whole + 1 : whole;
  const adjHund = hundredths === 100 ? 0 : hundredths;
  return `${mins}:${String(adjWhole).padStart(2, '0')}.${String(adjHund).padStart(2, '0')}`;
}

function readStoredPB(courseId) {
  try {
    const raw = localStorage.getItem(`${PB_STORAGE_PREFIX}${courseId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.timeSec === 'number' && Number.isFinite(parsed.timeSec) && parsed.timeSec > 0) {
      return parsed;
    }
  } catch {
    // Ignore restricted storage / malformed JSON
  }
  return null;
}

function evaluatePbStatus(pb, goldTime, silverTime, bronzeTime) {
  if (!pb) {
    return {
      hasPb: false,
      tier: 'target',
      badge: 'GOLD TARGET',
      timeText: formatClock(goldTime),
      label: `GOLD TARGET ${formatClock(goldTime)}`,
    };
  }
  const timeText = formatClock(pb.timeSec);
  const ringsOk = typeof pb.ringsHit !== 'number' || pb.ringsHit >= 6;
  if (pb.timeSec <= goldTime && ringsOk) {
    return { hasPb: true, tier: 'gold', badge: 'GOLD', timeText, label: `GOLD · ${timeText}` };
  }
  if (pb.timeSec <= silverTime) {
    return { hasPb: true, tier: 'silver', badge: 'SILVER', timeText, label: `SILVER · ${timeText}` };
  }
  if (pb.timeSec <= bronzeTime) {
    return { hasPb: true, tier: 'bronze', badge: 'BRONZE', timeText, label: `BRONZE · ${timeText}` };
  }
  return { hasPb: true, tier: 'pb', badge: 'PB', timeText, label: `PB · ${timeText}` };
}

function computeCameraTransform(region) {
  const S = region.scale || 1;
  if (S <= 1.001) {
    return 'scale(1) translate(0%, 0%)';
  }
  const u = region.cx / 1000;
  const v = region.cy / 500;
  const minT = 1 / S - 1;
  const tx = Math.max(minT, Math.min(0, 0.5 / S - u));
  const ty = Math.max(minT, Math.min(0, 0.5 / S - v));
  return `scale(${S.toFixed(3)}) translate(${(tx * 100).toFixed(2)}%, ${(ty * 100).toFixed(2)}%)`;
}

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function createGlobeIconSvg(size = 14) {
  const svg = svgEl('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  });
  svg.appendChild(svgEl('circle', { cx: 12, cy: 12, r: 9.5 }));
  svg.appendChild(svgEl('ellipse', { cx: 12, cy: 12, rx: 4.5, ry: 9.5 }));
  svg.appendChild(svgEl('line', { x1: 2.5, y1: 12, x2: 21.5, y2: 12 }));
  svg.appendChild(svgEl('path', { d: 'M4.5 7.2 Q12 9.4 19.5 7.2' }));
  svg.appendChild(svgEl('path', { d: 'M4.5 16.8 Q12 14.6 19.5 16.8' }));
  return svg;
}

function injectStyles() {
  if (document.getElementById('world-map-styles')) return;
  const style = document.createElement('style');
  style.id = 'world-map-styles';
  style.textContent = `
/* ==========================================================================
   IMPOSSIBLE®: WINGSUIT — 10x Global World Map Mission Control
   Official IMPOSSIBLE® Palette ONLY: #000000, #FFFFFF, #0D2856, #2563EB, #999999
   ========================================================================== */

.wm-hud-btn {
  border-color: rgba(37, 99, 235, 0.72) !important;
  background: linear-gradient(180deg, rgba(13, 40, 86, 0.84), rgba(4, 10, 23, 0.88)) !important;
}
.wm-hud-btn:hover {
  background: linear-gradient(180deg, #1d4ed8, #0d2856) !important;
  border-color: #ffffff !important;
  box-shadow: 0 0 16px rgba(37, 99, 235, 0.55);
}
.wm-hud-btn svg {
  flex-shrink: 0;
  color: #60a5fa;
}
.wm-hud-btn:hover svg {
  color: #ffffff;
}

/* Title Overlay Inline Global Map Trigger Pill */
.wm-title-trigger-row {
  display: flex;
  justify-content: center;
  margin: 0 0 10px 0;
}
.wm-title-pill {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 7px 16px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(13, 40, 86, 0.94), rgba(37, 99, 235, 0.34), rgba(13, 40, 86, 0.94));
  border: 1px solid rgba(59, 130, 246, 0.8);
  color: #ffffff;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow: 0 4px 18px rgba(37, 99, 235, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.16);
  transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}
.wm-title-pill:hover {
  background: linear-gradient(90deg, #0d2856, #2563eb, #0d2856);
  border-color: #ffffff;
  transform: translateY(-1px);
  box-shadow: 0 6px 24px rgba(37, 99, 235, 0.62);
}
.wm-title-pill:active {
  transform: translateY(0);
}
.wm-pill-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #60a5fa;
  box-shadow: 0 0 10px #2563eb, 0 0 4px #ffffff;
  animation: wmDotPulse 1.6s ease-in-out infinite;
}
@keyframes wmDotPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.8); }
}

/* Fullscreen Tactical Modal Overlay */
.world-map-overlay,
.world-map-overlay *,
.world-map-overlay *::before,
.world-map-overlay *::after {
  box-sizing: border-box;
}
.world-map-overlay {
  position: fixed;
  inset: 0;
  z-index: 65;
  display: flex;
  align-items: center;
  justify-content: center;
  padding:
    max(10px, env(safe-area-inset-top))
    max(10px, env(safe-area-inset-right))
    max(10px, env(safe-area-inset-bottom))
    max(10px, env(safe-area-inset-left));
  background: radial-gradient(circle at 50% 42%, rgba(13, 40, 86, 0.58), rgba(0, 0, 0, 0.9));
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  color: #ffffff;
  animation: wmFadeIn 0.18s ease-out;
}
.world-map-overlay.hidden {
  display: none !important;
}
@keyframes wmFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.wm-modal {
  width: min(1180px, 95vw);
  height: min(688px, 95dvh);
  max-height: 95dvh;
  display: flex;
  flex-direction: column;
  background: #040a17;
  border: 1px solid rgba(59, 130, 246, 0.52);
  border-top: 3px solid #2563eb;
  border-radius: 10px;
  box-shadow:
    0 32px 92px rgba(0, 0, 0, 0.88),
    0 0 48px rgba(37, 99, 235, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  overflow: hidden;
  position: relative;
}

/* Modal Top Header + Interactive Region Zoom Pills */
.wm-header {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 16px;
  background: linear-gradient(180deg, rgba(13, 40, 86, 0.74), rgba(4, 10, 23, 0.96));
  border-bottom: 1px solid rgba(37, 99, 235, 0.36);
}
.wm-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex-shrink: 0;
}
.wm-brand-logo {
  height: 19px;
  width: auto;
  display: block;
  flex-shrink: 0;
}
.wm-header-sep {
  width: 1px;
  height: 18px;
  background: rgba(255, 255, 255, 0.24);
  flex-shrink: 0;
}
.wm-header-title {
  margin: 0;
  font-family: 'League Gothic', 'Arial Narrow', Impact, sans-serif;
  font-size: 24px;
  letter-spacing: 0.08em;
  line-height: 1;
  color: #ffffff;
  text-transform: uppercase;
  white-space: nowrap;
}

/* Region Zoom Filter Pills Bar */
.wm-region-bar {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 5px;
  min-width: 0;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  padding: 2px 3px;
}
.wm-region-bar::-webkit-scrollbar {
  display: none;
}
.wm-region-pill {
  appearance: none;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(4, 10, 23, 0.68);
  color: #999999;
  font-family: 'Inter', sans-serif;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease, transform 0.12s ease;
}
.wm-region-pill:hover {
  background: rgba(13, 40, 86, 0.9);
  border-color: rgba(59, 130, 246, 0.78);
  color: #ffffff;
}
.wm-region-pill.active {
  background: #2563eb;
  border-color: #ffffff;
  color: #ffffff;
  box-shadow: 0 0 16px rgba(37, 99, 235, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.25);
}
.wm-region-count {
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
  font-weight: 700;
}
.wm-region-pill.active .wm-region-count {
  opacity: 1;
}

.wm-header-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.wm-kbd-hint {
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #999999;
  white-space: nowrap;
}
.wm-kbd-hint b {
  color: #ffffff;
  font-weight: 800;
}
.wm-close-btn {
  appearance: none;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(0, 0, 0, 0.55);
  color: #ffffff;
  font-size: 19px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.wm-close-btn:hover {
  background: #0d2856;
  border-color: #2563eb;
}

/* Interactive Photoreal Satellite + Tactical SVG Map Stage */
.wm-stage {
  flex: 1 1 auto;
  min-height: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse 84% 78% at 50% 48%, #071329 0%, #040a17 72%, #000000 100%);
  overflow: hidden;
  padding: 6px 8px;
}

/* Exact 2:1 Locked Map Frame (matches 1400x700 earth_tactical_map.jpg & 1000x500 SVG viewBox 1:1) */
.wm-map-frame {
  position: relative;
  width: 100%;
  max-width: 100%;
  max-height: 100%;
  aspect-ratio: 2 / 1;
  overflow: hidden;
  border-radius: 5px;
  border: 1px solid rgba(37, 99, 235, 0.3);
  background: #040a17;
  box-shadow: inset 0 0 36px rgba(0, 0, 0, 0.72), 0 0 28px rgba(0, 0, 0, 0.55);
}

/* Smooth GPU-composited Region Zoom & Pan Camera */
.wm-map-camera {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform-origin: 0 0;
  transform: scale(1) translate(0%, 0%);
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
}

.wm-earth-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  object-fit: fill;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  filter: contrast(1.06) saturate(1.08);
}

/* Subtle tactical vignette frame over the satellite relief */
.wm-stage-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse 92% 88% at 50% 50%, transparent 62%, rgba(0, 0, 0, 0.54) 100%),
    linear-gradient(180deg, rgba(4, 10, 23, 0.24) 0%, transparent 12%, transparent 88%, rgba(4, 10, 23, 0.34) 100%);
  z-index: 3;
}

/* Fixed Sector Telemetry Pill (top-left of stage, unaffected by zoom) */
.wm-sector-hud {
  position: absolute;
  top: 10px;
  left: 12px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 9px;
  border-radius: 4px;
  background: rgba(4, 10, 23, 0.78);
  border: 1px solid rgba(37, 99, 235, 0.44);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #ffffff;
  text-transform: uppercase;
  pointer-events: none;
}
.wm-sector-hud .wm-sector-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #2563eb;
  box-shadow: 0 0 8px #60a5fa;
}
.wm-sector-hud span {
  color: #93c5fd;
}

/* Reset Zoom Chip (appears cleanly when zoomed into a continent) */
.wm-reset-zoom-btn {
  appearance: none;
  position: absolute;
  top: 10px;
  right: 12px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 4px;
  border: 1px solid rgba(59, 130, 246, 0.72);
  background: rgba(13, 40, 86, 0.88);
  color: #ffffff;
  font-family: 'Inter', sans-serif;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transform: translateY(-4px);
  transition: opacity 0.2s ease, transform 0.2s ease, background 0.14s ease, border-color 0.14s ease;
}
.wm-reset-zoom-btn.visible {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}
.wm-reset-zoom-btn:hover {
  background: #2563eb;
  border-color: #ffffff;
}

.wm-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 2;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
}

/* Subtle 30-degree Tactical Graticule over Photoreal Earth */
.wm-grid-line {
  stroke: rgba(59, 130, 246, 0.15);
  stroke-width: 0.55;
  fill: none;
}
.wm-grid-equator {
  stroke: rgba(96, 165, 250, 0.34);
  stroke-width: 0.85;
  stroke-dasharray: 5 4;
  fill: none;
}
.wm-grid-tropic {
  stroke: rgba(37, 99, 235, 0.2);
  stroke-width: 0.55;
  stroke-dasharray: 2.5 5;
  fill: none;
}
.wm-grid-label {
  fill: rgba(255, 255, 255, 0.44);
  font-family: 'Inter', sans-serif;
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 0.1em;
  pointer-events: none;
}

/* Subtle Animated Tactical Radar Sweep */
.wm-radar-sweep {
  pointer-events: none;
  animation: wmRadarSweepX 11s linear infinite;
}
@keyframes wmRadarSweepX {
  0% { transform: translateX(-140px); opacity: 0; }
  6% { opacity: 1; }
  92% { opacity: 1; }
  100% { transform: translateX(1040px); opacity: 0; }
}

/* Glowing Curved Great-Circle Flight Arcs */
.wm-route {
  fill: none;
  stroke: rgba(59, 130, 246, 0.38);
  stroke-width: 1.05;
  stroke-dasharray: 4 4;
  stroke-linecap: round;
  transition: stroke 0.2s ease, stroke-width 0.2s ease, opacity 0.2s ease;
  pointer-events: none;
}
.wm-route.linked {
  stroke: #60a5fa;
  stroke-width: 1.55;
  stroke-dasharray: 6 4;
  filter: url(#wm-blue-glow);
  animation: wmArcFlow 1.4s linear infinite;
}
@keyframes wmArcFlow {
  from { stroke-dashoffset: 20; }
  to { stroke-dashoffset: 0; }
}

/* Interactive Drop Zone Pins */
.wm-pin {
  cursor: pointer;
  outline: none;
  transition: opacity 0.28s ease;
}
.wm-pin.region-dimmed {
  opacity: 0.14;
}
.wm-pin.region-dimmed:hover,
.wm-pin.region-dimmed.active,
.wm-pin.region-dimmed.focused {
  opacity: 1;
}
.wm-pin-hit {
  fill: transparent;
  stroke: none;
}
.wm-pin-leader {
  stroke: rgba(96, 165, 250, 0.68);
  stroke-width: 0.9;
  fill: none;
  transition: stroke 0.15s ease, stroke-width 0.15s ease;
}
.wm-pin:hover .wm-pin-leader,
.wm-pin.active .wm-pin-leader,
.wm-pin.focused .wm-pin-leader {
  stroke: #ffffff;
  stroke-width: 1.2;
}

.wm-pin-radar {
  fill: none;
  stroke: #2563eb;
  stroke-width: 1.65;
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  pointer-events: none;
}
.wm-pin-radar-inner {
  fill: rgba(37, 99, 235, 0.28);
  stroke: #ffffff;
  stroke-width: 1.1;
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  pointer-events: none;
}
.wm-pin-crosshair {
  stroke: rgba(255, 255, 255, 0.85);
  stroke-width: 0.9;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.16s ease;
}
.wm-pin.active .wm-pin-radar,
.wm-pin.focused .wm-pin-radar {
  animation: wmRadarPulse 1.75s cubic-bezier(0.2, 0.65, 0.35, 1) infinite;
}
.wm-pin.active .wm-pin-radar-inner,
.wm-pin.focused .wm-pin-radar-inner {
  opacity: 0.94;
  animation: wmRadarBreath 1.75s ease-in-out infinite;
}
.wm-pin.active .wm-pin-crosshair,
.wm-pin.focused .wm-pin-crosshair {
  opacity: 0.95;
}

@keyframes wmRadarPulse {
  0% { opacity: 0.96; transform: scale(0.62); stroke: #ffffff; }
  45% { opacity: 0.74; stroke: #2563eb; }
  100% { opacity: 0; transform: scale(2.8); stroke: #2563eb; }
}
@keyframes wmRadarBreath {
  0%, 100% { transform: scale(1); opacity: 0.94; }
  50% { transform: scale(1.24); opacity: 0.55; }
}

.wm-pin-ring {
  fill: rgba(4, 10, 23, 0.92);
  stroke: #2563eb;
  stroke-width: 1.7;
  transition: fill 0.15s ease, stroke 0.15s ease;
}
.wm-pin.has-pb .wm-pin-ring {
  stroke: #60a5fa;
  fill: rgba(13, 40, 86, 0.95);
}
.wm-pin-core {
  fill: #ffffff;
  transition: fill 0.15s ease;
}
.wm-pin:hover .wm-pin-ring,
.wm-pin.focused .wm-pin-ring {
  fill: #2563eb;
  stroke: #ffffff;
}
.wm-pin.active .wm-pin-ring {
  fill: #2563eb;
  stroke: #ffffff;
  stroke-width: 2.1;
  filter: url(#wm-blue-glow);
}

.wm-label-bg {
  fill: rgba(4, 10, 23, 0.88);
  stroke: rgba(37, 99, 235, 0.72);
  stroke-width: 0.9;
  rx: 3;
  ry: 3;
  transition: fill 0.15s ease, stroke 0.15s ease;
}
.wm-pin:hover .wm-label-bg,
.wm-pin.focused .wm-label-bg {
  fill: rgba(13, 40, 86, 0.97);
  stroke: #ffffff;
}
.wm-pin.active .wm-label-bg {
  fill: #0d2856;
  stroke: #ffffff;
  stroke-width: 1.15;
}
.wm-label-num {
  fill: #60a5fa;
  font-family: 'Inter', sans-serif;
  font-size: 7.4px;
  font-weight: 800;
  letter-spacing: 0.04em;
}
.wm-pin.active .wm-label-num,
.wm-pin:hover .wm-label-num,
.wm-pin.focused .wm-label-num {
  fill: #ffffff;
}
.wm-label-text {
  fill: rgba(255, 255, 255, 0.96);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 8.1px;
  font-weight: 800;
  letter-spacing: 0.06em;
}

/* Mobile Quick-Select Strip (hidden on desktop, compact touch rail on portrait phones) */
.wm-quick-strip {
  display: none;
  flex: 0 0 auto;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  gap: 6px;
  padding: 5px 10px;
  background: rgba(4, 10, 23, 0.96);
  border-top: 1px solid rgba(37, 99, 235, 0.24);
  scrollbar-width: none;
}
.wm-quick-strip::-webkit-scrollbar {
  display: none;
}
.wm-quick-chip {
  appearance: none;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 9px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(13, 40, 86, 0.52);
  color: rgba(255, 255, 255, 0.84);
  font-family: 'Inter', sans-serif;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  white-space: nowrap;
  cursor: pointer;
}
.wm-quick-chip.active {
  background: #2563eb;
  border-color: #ffffff;
  color: #ffffff;
  box-shadow: 0 0 12px rgba(37, 99, 235, 0.45);
}
.wm-quick-chip.region-hidden {
  display: none;
}
.wm-quick-chip span {
  color: #93c5fd;
  font-weight: 800;
}
.wm-quick-chip.active span {
  color: #ffffff;
}

/* ==========================================================================
   Rich Bottom Tactical Mission Intel Bar (16:9 Skybox Thumb + Tags + Live PB)
   ========================================================================== */
.wm-intel {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: 156px minmax(0, 1.45fr) auto auto;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  background: linear-gradient(180deg, rgba(13, 40, 86, 0.56), rgba(0, 0, 0, 0.96));
  border-top: 1px solid rgba(37, 99, 235, 0.48);
}

/* 16:9 Drop Zone Skybox Thumbnail Card */
.wm-thumb-card {
  position: relative;
  width: 156px;
  aspect-ratio: 16 / 9;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid rgba(59, 130, 246, 0.62);
  background: #0d2856;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.62), 0 0 18px rgba(37, 99, 235, 0.22);
  flex-shrink: 0;
}
.wm-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
.wm-thumb-card:hover .wm-thumb-img {
  transform: scale(1.06);
}
.wm-thumb-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(4, 10, 23, 0.58) 0%, rgba(4, 10, 23, 0.08) 48%, rgba(0, 0, 0, 0.78) 100%);
}
.wm-zone-badge {
  position: absolute;
  top: 6px;
  left: 6px;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: 3px;
  background: #2563eb;
  border: 1px solid rgba(255, 255, 255, 0.34);
  color: #ffffff;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.11em;
  line-height: 1.15;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
}
.wm-thumb-live-tag {
  position: absolute;
  bottom: 5px;
  right: 6px;
  z-index: 2;
  font-size: 8px;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 1px 4px #000000;
  text-transform: uppercase;
  pointer-events: none;
}

/* Identity + Feature Tags + Live PB/Medal + Difficulty */
.wm-intel-id {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.wm-intel-toprow {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: nowrap;
  min-width: 0;
}
.wm-zone-country {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.13em;
  color: #93c5fd;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
.wm-step-group {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
}
.wm-step-btn {
  appearance: none;
  width: 20px;
  height: 19px;
  border-radius: 3px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(0, 0, 0, 0.52);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 0.12s ease, border-color 0.12s ease;
}
.wm-step-btn:hover {
  background: #0d2856;
  border-color: #2563eb;
}

/* Live PB / Medal Pill + Difficulty Badge (Strict IMPOSSIBLE® Palette) */
.wm-pb-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
}
.wm-pb-pill.target {
  background: rgba(4, 10, 23, 0.85);
  border: 1px solid rgba(37, 99, 235, 0.65);
  color: #93c5fd;
}
.wm-pb-pill.medal-gold {
  background: linear-gradient(90deg, #2563eb, #0d2856);
  border: 1px solid #ffffff;
  color: #ffffff;
  box-shadow: 0 0 12px rgba(37, 99, 235, 0.65);
}
.wm-pb-pill.medal-silver {
  background: rgba(13, 40, 86, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.62);
  color: #ffffff;
}
.wm-pb-pill.medal-bronze,
.wm-pb-pill.medal-pb {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(153, 153, 153, 0.65);
  color: #ffffff;
}

.wm-diff-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 3px;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
}
.wm-diff-badge.diff-pro {
  background: rgba(13, 40, 86, 0.88);
  border: 1px solid rgba(153, 153, 153, 0.55);
  color: #ffffff;
}
.wm-diff-badge.diff-extreme {
  background: rgba(37, 99, 235, 0.24);
  border: 1px solid #2563eb;
  color: #93c5fd;
}
.wm-diff-badge.diff-insane {
  background: #ffffff;
  border: 1px solid #ffffff;
  color: #0d2856;
  box-shadow: 0 0 12px rgba(255, 255, 255, 0.25);
}

.wm-zone-name-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}
.wm-zone-name {
  font-family: 'League Gothic', 'Arial Narrow', Impact, sans-serif;
  font-size: 27px;
  font-weight: 700;
  letter-spacing: 0.05em;
  line-height: 0.95;
  color: #ffffff;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
}
.wm-zone-sub {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #999999;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}

.wm-tags-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  overflow: hidden;
}
.wm-feature-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border-radius: 3px;
  background: rgba(13, 40, 86, 0.72);
  border: 1px solid rgba(59, 130, 246, 0.42);
  color: #ffffff;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  white-space: nowrap;
}
.wm-feature-tag::before {
  content: '';
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #2563eb;
  box-shadow: 0 0 6px #60a5fa;
  flex-shrink: 0;
}

/* Compact Telemetry Cells (GPS + Launch Alt) */
.wm-intel-stats {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 8px 12px;
  border-radius: 6px;
  background: rgba(4, 10, 23, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.12);
  flex-shrink: 0;
}
.wm-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.wm-stat-lbl {
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #999999;
  text-transform: uppercase;
  white-space: nowrap;
}
.wm-stat-val {
  font-family: 'Inter', sans-serif;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  color: #ffffff;
  white-space: nowrap;
}
.wm-stat-val.accent {
  color: #60a5fa;
}
.wm-stat-sep {
  width: 1px;
  height: 26px;
  background: rgba(255, 255, 255, 0.14);
  flex-shrink: 0;
}

/* Intel Action Buttons */
.wm-intel-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.wm-btn-preview {
  appearance: none;
  padding: 10px 13px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(13, 40, 86, 0.78);
  color: #ffffff;
  font-family: 'Inter', sans-serif;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.14s ease, border-color 0.14s ease, transform 0.12s ease;
}
.wm-btn-preview:hover {
  background: #0d2856;
  border-color: #ffffff;
}
.wm-btn-preview.confirmed {
  border-color: #60a5fa;
  background: rgba(37, 99, 235, 0.4);
}

.wm-btn-drop {
  appearance: none;
  padding: 10px 16px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.34);
  background: linear-gradient(180deg, #2563eb, #1d4ed8);
  color: #ffffff;
  font-family: 'League Gothic', 'Arial Narrow', Impact, sans-serif;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.07em;
  line-height: 1;
  text-transform: uppercase;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 6px 24px rgba(37, 99, 235, 0.62), 0 0 18px rgba(37, 99, 235, 0.38);
  transition: background 0.14s ease, transform 0.12s ease, box-shadow 0.14s ease;
}
.wm-btn-drop:hover {
  background: linear-gradient(180deg, #3b82f6, #2563eb);
  transform: translateY(-1px);
  box-shadow: 0 8px 28px rgba(37, 99, 235, 0.82), 0 0 24px rgba(96, 165, 250, 0.45);
}

/* Hide keyboard hint cleanly below 1340px so region zoom pills have generous room */
@media (max-width: 1340px) {
  .wm-kbd-hint {
    display: none;
  }
}

/* ==========================================================================
   Responsive: Narrow Tablet / Mid-Width Desktop (721px–1020px)
   ========================================================================== */
@media (min-width: 721px) and (max-width: 1020px) and (min-height: 501px) {
  .wm-header {
    flex-wrap: wrap;
    row-gap: 7px;
    padding: 8px 14px;
  }
  .wm-region-bar {
    order: 3;
    flex-basis: 100%;
    justify-content: flex-start;
  }
  .wm-intel {
    grid-template-columns: 128px minmax(0, 1fr) auto;
    gap: 10px;
    padding: 9px 14px;
  }
  .wm-thumb-card {
    width: 128px;
  }
  .wm-intel-actions {
    grid-column: 1 / -1;
    justify-content: flex-end;
  }
}

/* ==========================================================================
   Responsive: Mobile Landscape (e.g. 844×390) — Zero Clipping
   ========================================================================== */
@media (max-height: 500px) {
  .wm-title-trigger-row {
    margin-bottom: 6px;
  }
  .wm-title-pill {
    padding: 4px 12px;
    font-size: 9.5px;
    letter-spacing: 0.11em;
    gap: 6px;
  }
  .world-map-overlay {
    padding: 4px 6px;
  }
  .wm-modal {
    width: min(960px, 98vw);
    height: 97dvh;
    max-height: 97dvh;
    border-radius: 8px;
  }
  .wm-header {
    padding: 4px 10px;
    gap: 8px;
  }
  .wm-brand-logo {
    height: 13px;
  }
  .wm-header-sep {
    height: 13px;
  }
  .wm-header-title {
    font-size: 16px;
    letter-spacing: 0.06em;
  }
  .wm-region-bar {
    gap: 4px;
  }
  .wm-region-pill {
    padding: 3px 7px;
    font-size: 8.5px;
    letter-spacing: 0.05em;
  }
  .wm-kbd-hint {
    display: none;
  }
  .wm-close-btn {
    width: 24px;
    height: 24px;
    font-size: 15px;
  }
  .wm-stage {
    padding: 3px 6px;
  }
  .wm-sector-hud {
    top: 6px;
    left: 8px;
    padding: 2px 6px;
    font-size: 8px;
  }
  .wm-reset-zoom-btn {
    top: 6px;
    right: 8px;
    padding: 2px 7px;
    font-size: 8px;
  }
  .wm-intel {
    grid-template-columns: 94px minmax(0, 1.3fr) auto auto;
    gap: 8px;
    padding: 5px 10px;
  }
  .wm-thumb-card {
    width: 94px;
    border-radius: 4px;
  }
  .wm-zone-badge {
    top: 3px;
    left: 3px;
    padding: 1px 4px;
    font-size: 7.5px;
  }
  .wm-thumb-live-tag {
    display: none;
  }
  .wm-intel-id {
    gap: 2px;
  }
  .wm-intel-toprow {
    gap: 5px;
  }
  .wm-zone-country {
    font-size: 9px;
  }
  .wm-step-btn {
    width: 17px;
    height: 16px;
    font-size: 10px;
  }
  .wm-pb-pill {
    padding: 1px 6px;
    font-size: 8px;
  }
  .wm-diff-badge {
    padding: 1px 5px;
    font-size: 7.5px;
  }
  .wm-zone-name {
    font-size: 18px;
  }
  .wm-zone-sub {
    display: none;
  }
  .wm-tags-row {
    gap: 4px;
  }
  .wm-feature-tag {
    padding: 1px 5px;
    font-size: 7.5px;
  }
  .wm-intel-stats {
    gap: 7px;
    padding: 4px 8px;
  }
  .wm-stat-lbl {
    font-size: 7px;
  }
  .wm-stat-val {
    font-size: 10px;
  }
  .wm-stat-sep {
    height: 18px;
  }
  .wm-intel-actions {
    gap: 6px;
  }
  .wm-btn-preview {
    padding: 6px 8px;
    font-size: 8.5px;
  }
  .wm-btn-drop {
    padding: 6px 10px;
    font-size: 14px;
  }
}

/* ==========================================================================
   Responsive: Mobile Portrait & Narrow Viewports (e.g. 390×844)
   ========================================================================== */
@media (max-width: 720px) and (min-height: 501px) {
  .world-map-overlay {
    padding:
      max(8px, env(safe-area-inset-top))
      max(8px, env(safe-area-inset-right))
      max(8px, env(safe-area-inset-bottom))
      max(8px, env(safe-area-inset-left));
  }
  .wm-modal {
    width: 96vw;
    height: auto;
    max-height: 94dvh;
    overflow-y: auto;
  }
  .wm-header {
    flex-wrap: wrap;
    row-gap: 7px;
    padding: 8px 10px;
  }
  .wm-brand-logo {
    height: 14px;
  }
  .wm-header-sep {
    height: 14px;
  }
  .wm-header-title {
    font-size: 17px;
    letter-spacing: 0.05em;
  }
  .wm-region-bar {
    order: 3;
    flex-basis: 100%;
    justify-content: flex-start;
    gap: 5px;
  }
  .wm-region-pill {
    padding: 4px 8px;
    font-size: 9px;
  }
  .wm-kbd-hint {
    display: none;
  }
  .wm-close-btn {
    width: 26px;
    height: 26px;
    font-size: 17px;
  }
  .wm-stage {
    flex: 0 0 auto;
    aspect-ratio: 2 / 1;
    width: 100%;
    min-height: 180px;
    padding: 4px;
  }
  .wm-sector-hud {
    top: 7px;
    left: 7px;
    padding: 2px 6px;
    font-size: 8px;
  }
  .wm-reset-zoom-btn {
    top: 7px;
    right: 7px;
    padding: 2px 7px;
    font-size: 8px;
  }
  .wm-quick-strip {
    display: flex;
  }
  .wm-intel {
    grid-template-columns: 112px minmax(0, 1fr);
    gap: 8px 10px;
    padding: 10px 11px;
  }
  .wm-thumb-card {
    width: 112px;
    align-self: start;
  }
  .wm-zone-badge {
    top: 4px;
    left: 4px;
    padding: 1px 5px;
    font-size: 8px;
  }
  .wm-thumb-live-tag {
    display: none;
  }
  .wm-intel-id {
    gap: 3px;
  }
  .wm-intel-toprow {
    flex-wrap: wrap;
    gap: 4px 5px;
  }
  .wm-zone-name-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 1px;
  }
  .wm-zone-name {
    font-size: 21px;
  }
  .wm-zone-sub {
    font-size: 9px;
    max-width: 100%;
  }
  .wm-tags-row {
    flex-wrap: wrap;
    gap: 4px;
  }
  .wm-feature-tag {
    font-size: 8px;
    padding: 1px 5px;
  }
  .wm-pb-pill {
    font-size: 8.5px;
    padding: 1px 6px;
  }
  .wm-diff-badge {
    font-size: 8px;
    padding: 1px 5px;
  }
  .wm-intel-stats {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: 1.35fr 0.85fr;
    gap: 6px;
    padding: 6px 9px;
    width: 100%;
  }
  .wm-stat-sep {
    display: none;
  }
  .wm-stat:nth-of-type(2) {
    border-left: 1px solid rgba(255, 255, 255, 0.14);
    padding-left: 9px;
  }
  .wm-stat-lbl {
    font-size: 7.5px;
    letter-spacing: 0.08em;
  }
  .wm-stat-val {
    font-size: 11px;
  }
  .wm-intel-actions {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: 1fr 1.25fr;
    gap: 8px;
    width: 100%;
  }
  .wm-btn-preview {
    width: 100%;
    padding: 9px 8px;
    font-size: 10px;
    letter-spacing: 0.06em;
    text-align: center;
  }
  .wm-btn-drop {
    width: 100%;
    padding: 9px 8px;
    font-size: 15px;
    letter-spacing: 0.05em;
    text-align: center;
  }
}
`;
  document.head.appendChild(style);
}

/**
 * Initialize the self-contained IMPOSSIBLE® 10x Global World Map Mission Control.
 *
 * @param {object} opts
 * @param {Record<string, object>} opts.courses
 * @param {string[]} opts.courseOrder
 * @param {() => string} opts.getCurrentCourseId
 * @param {(courseId: string) => void} opts.onSelectCourse
 * @param {(courseId: string) => void} opts.onDropIn
 * @returns {{ open: () => void, close: () => void, toggle: () => void, setActive: (courseId: string) => void, isOpen: () => boolean }}
 */
export function initWorldMap({
  courses = {},
  courseOrder = [],
  getCurrentCourseId,
  onSelectCourse,
  onDropIn,
} = {}) {
  injectStyles();

  // Resolve full ordered drop-zone list cleanly
  const order = Array.isArray(courseOrder) && courseOrder.length > 0
    ? courseOrder.slice()
    : Object.keys(courses).length > 0
      ? Object.keys(courses)
      : Object.keys(DROP_ZONE_GEO);

  const initialId = (typeof getCurrentCourseId === 'function' && getCurrentCourseId()) || order[0] || 'lauterbrunnen';
  let selectedId = order.includes(initialId) ? initialId : order[0];
  let hoveredId = null;
  let activeRegionId = 'global';
  let opened = false;
  let lastTapId = null;
  let lastTapTime = 0;
  let previewConfirmTimer = null;
  let lastThumbSrc = '';

  // Compute live zone sets per region from `order`
  function getRegionZones(region) {
    if (!region || !region.zones) return order;
    return region.zones.filter((id) => order.includes(id));
  }

  function getActiveRegion() {
    return REGIONS.find((r) => r.id === activeRegionId) || REGIONS[0];
  }

  // Helper to resolve live metadata + localStorage PB status for any drop zone
  function getZoneMeta(id) {
    const geo = DROP_ZONE_GEO[id] || {
      lat: 0,
      lon: 0,
      shortLabel: id.toUpperCase(),
      dx: 18,
      dy: 0,
      anchor: 'start',
      region: 'global',
      difficulty: 'PRO',
      tags: ['PROXIMITY LINE', 'CLIFF EXIT'],
      fallbackName: id.toUpperCase(),
      fallbackCountry: 'WORLD',
      fallbackSubtitle: 'PROXIMITY DROP ZONE',
      fallbackSkybox: './skyboxes/lauterbrunnen.jpg',
      fallbackElev: 400,
      fallbackGold: 24.5,
      fallbackSilver: 28.0,
      fallbackBronze: 32.5,
    };
    const c = courses[id] || {};
    const index = Math.max(0, order.indexOf(id));
    const elev = c.launchPos && typeof c.launchPos.y === 'number'
      ? Math.round(c.launchPos.y)
      : geo.fallbackElev;
    const goldTime = typeof c.goldTime === 'number' ? c.goldTime : geo.fallbackGold;
    const silverTime = typeof c.silverTime === 'number' ? c.silverTime : (geo.fallbackSilver || goldTime + 3.5);
    const bronzeTime = typeof c.bronzeTime === 'number' ? c.bronzeTime : (geo.fallbackBronze || goldTime + 8.0);
    const pb = readStoredPB(id);
    const pbStatus = evaluatePbStatus(pb, goldTime, silverTime, bronzeTime);
    return {
      id,
      index,
      numLabel: String(index + 1).padStart(2, '0'),
      name: c.name || geo.fallbackName,
      shortLabel: geo.shortLabel || c.name || id.toUpperCase(),
      country: c.country || geo.fallbackCountry,
      subtitle: c.subtitle || geo.fallbackSubtitle,
      skybox: c.skybox || geo.fallbackSkybox,
      tags: Array.isArray(c.tags) && c.tags.length >= 2 ? c.tags.slice(0, 2) : geo.tags,
      difficulty: (c.difficulty || geo.difficulty || 'PRO').toUpperCase(),
      region: geo.region || 'global',
      lat: geo.lat,
      lon: geo.lon,
      gps: formatGps(geo.lat, geo.lon),
      elev: `${elev}M`,
      goldTime,
      pbStatus,
      dx: geo.dx,
      dy: geo.dy,
      anchor: geo.anchor,
      pos: project(geo.lat, geo.lon),
    };
  }

  // Clean up any prior instance if hot-reloaded
  document.getElementById('world-map-overlay')?.remove();
  document.getElementById('btn-world-map')?.remove();
  document.getElementById('wm-title-trigger-row')?.remove();

  // ---------------------------------------------------------------------------
  // 1. Build Fullscreen Modal Overlay DOM
  // ---------------------------------------------------------------------------
  const overlay = document.createElement('div');
  overlay.id = 'world-map-overlay';
  overlay.className = 'world-map-overlay hidden';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'IMPOSSIBLE® Global Drop Zone Map');

  const modal = document.createElement('div');
  modal.className = 'wm-modal';

  // Header
  const header = document.createElement('div');
  header.className = 'wm-header';

  const headerLeft = document.createElement('div');
  headerLeft.className = 'wm-header-left';

  // Set img.src via DOM property so pack_playable_html.py inline-asset interceptor resolves it 100% offline!
  const logoImgEl = document.createElement('img');
  logoImgEl.className = 'wm-brand-logo';
  logoImgEl.alt = 'IMPOSSIBLE®';
  const existingBrandLogo = document.querySelector('.brand-logo');
  logoImgEl.src = (existingBrandLogo && existingBrandLogo.getAttribute('src')) || './brand/impossible-logo-white.png';

  const headerSep = document.createElement('span');
  headerSep.className = 'wm-header-sep';

  const headerTitle = document.createElement('h2');
  headerTitle.className = 'wm-header-title';
  headerTitle.textContent = 'GLOBAL DROP MAP';

  headerLeft.append(logoImgEl, headerSep, headerTitle);

  // Interactive Region Zoom Tabs inside Header
  const regionBar = document.createElement('div');
  regionBar.id = 'wm-region-tabs';
  regionBar.className = 'wm-region-bar';
  regionBar.setAttribute('role', 'tablist');
  regionBar.setAttribute('aria-label', 'Filter & Zoom Map by Region');

  const regionBtnEls = new Map();
  for (const reg of REGIONS) {
    const regZones = getRegionZones(reg);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wm-region-pill';
    btn.dataset.region = reg.id;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', reg.id === activeRegionId ? 'true' : 'false');

    const lblSpan = document.createElement('span');
    lblSpan.textContent = reg.label;
    const cntSpan = document.createElement('span');
    cntSpan.className = 'wm-region-count';
    cntSpan.textContent = `(${regZones.length})`;
    btn.append(lblSpan, cntSpan);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setRegion(reg.id, true);
    });

    regionBar.appendChild(btn);
    regionBtnEls.set(reg.id, btn);
  }

  const headerRight = document.createElement('div');
  headerRight.className = 'wm-header-right';

  const kbdHint = document.createElement('span');
  kbdHint.className = 'wm-kbd-hint';
  kbdHint.innerHTML = '<b>←/→</b> CYCLE · <b>ENTER</b> DROP · <b>ESC</b> CLOSE';

  const btnClose = document.createElement('button');
  btnClose.id = 'wm-btn-close';
  btnClose.type = 'button';
  btnClose.className = 'wm-close-btn';
  btnClose.setAttribute('aria-label', 'Close World Map');
  btnClose.textContent = '×';

  headerRight.append(kbdHint, btnClose);
  header.append(headerLeft, regionBar, headerRight);

  // ---------------------------------------------------------------------------
  // 2. Photoreal Satellite Earth + 1:1 Aligned Interactive Tactical SVG Stage
  // ---------------------------------------------------------------------------
  const stage = document.createElement('div');
  stage.className = 'wm-stage';

  const mapFrame = document.createElement('div');
  mapFrame.className = 'wm-map-frame';

  const mapCamera = document.createElement('div');
  mapCamera.className = 'wm-map-camera';

  // Real DOM <img> with .src set directly so pack_playable_html.py resolves it 100% offline!
  const earthImg = document.createElement('img');
  earthImg.id = 'wm-earth-img';
  earthImg.className = 'wm-earth-img';
  earthImg.alt = 'Photoreal 3D Satellite Topographic Relief Earth Map';
  earthImg.decoding = 'async';
  earthImg.src = './brand/earth_tactical_map.jpg';

  const svg = svgEl('svg', {
    class: 'wm-svg',
    viewBox: '0 0 1000 500',
    preserveAspectRatio: 'none',
    role: 'img',
    'aria-label': 'Interactive tactical world map of all 11 IMPOSSIBLE Wingsuit drop zones',
  });

  // Defs: luminous Royal Blue glow filter + sweeping tactical radar scan gradient
  const defs = svgEl('defs');

  const glowFilter = svgEl('filter', {
    id: 'wm-blue-glow',
    x: '-30%',
    y: '-30%',
    width: '160%',
    height: '160%',
  });
  const blur = svgEl('feGaussianBlur', { stdDeviation: '2.1', result: 'coloredBlur' });
  const merge = svgEl('feMerge');
  merge.appendChild(svgEl('feMergeNode', { in: 'coloredBlur' }));
  merge.appendChild(svgEl('feMergeNode', { in: 'SourceGraphic' }));
  glowFilter.append(blur, merge);
  defs.appendChild(glowFilter);

  const sweepGrad = svgEl('linearGradient', {
    id: 'wm-radar-sweep-grad',
    x1: '0%',
    y1: '0%',
    x2: '100%',
    y2: '0%',
  });
  sweepGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#2563eb', 'stop-opacity': '0' }));
  sweepGrad.appendChild(svgEl('stop', { offset: '78%', 'stop-color': '#2563eb', 'stop-opacity': '0.07' }));
  sweepGrad.appendChild(svgEl('stop', { offset: '97%', 'stop-color': '#60a5fa', 'stop-opacity': '0.18' }));
  sweepGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0.32' }));
  defs.appendChild(sweepGrad);

  svg.appendChild(defs);

  // Layer 1: Calibrated Subtle 30-degree Tactical Graticule
  const gridGroup = svgEl('g', { class: 'wm-grid-layer' });

  for (let lon = -150; lon <= 150; lon += 30) {
    const x = project(0, lon).x;
    gridGroup.appendChild(svgEl('line', {
      x1: x.toFixed(1),
      y1: 0,
      x2: x.toFixed(1),
      y2: 500,
      class: 'wm-grid-line',
    }));
    if (lon % 60 === 0) {
      const lbl = svgEl('text', {
        x: (x + 3).toFixed(1),
        y: 492,
        class: 'wm-grid-label',
      });
      lbl.textContent = lon === 0 ? '0°' : `${Math.abs(lon)}°${lon > 0 ? 'E' : 'W'}`;
      gridGroup.appendChild(lbl);
    }
  }

  for (let lat = -60; lat <= 60; lat += 30) {
    const y = project(lat, 0).y;
    gridGroup.appendChild(svgEl('line', {
      x1: 0,
      y1: y.toFixed(1),
      x2: 1000,
      y2: y.toFixed(1),
      class: lat === 0 ? 'wm-grid-equator' : 'wm-grid-line',
    }));
    const lbl = svgEl('text', {
      x: 7,
      y: (y - 3.5).toFixed(1),
      class: 'wm-grid-label',
    });
    lbl.textContent = lat === 0 ? 'EQ 0°' : `${Math.abs(lat)}°${lat > 0 ? 'N' : 'S'}`;
    gridGroup.appendChild(lbl);
  }

  const specialLatitudes = [
    { lat: 23.44, tag: '23.4°N' },
    { lat: -23.44, tag: '23.4°S' },
    { lat: 66.56, tag: '' },
    { lat: -66.56, tag: '' },
  ];
  for (const sp of specialLatitudes) {
    const y = project(sp.lat, 0).y;
    gridGroup.appendChild(svgEl('line', {
      x1: 0,
      y1: y.toFixed(1),
      x2: 1000,
      y2: y.toFixed(1),
      class: 'wm-grid-tropic',
    }));
    if (sp.tag) {
      const lbl = svgEl('text', {
        x: 993,
        y: (y - 3).toFixed(1),
        'text-anchor': 'end',
        class: 'wm-grid-label',
      });
      lbl.textContent = sp.tag;
      gridGroup.appendChild(lbl);
    }
  }
  svg.appendChild(gridGroup);

  // Layer 2: Subtle Animated Tactical Radar Sweep Pulse
  const sweepGroup = svgEl('g', { class: 'wm-radar-sweep' });
  sweepGroup.appendChild(svgEl('rect', {
    x: 0,
    y: 0,
    width: 110,
    height: 500,
    fill: 'url(#wm-radar-sweep-grad)',
  }));
  svg.appendChild(sweepGroup);

  // Layer 3: Glowing Curved Great-Circle Flight Arcs
  const routeGroup = svgEl('g', { class: 'wm-routes-layer' });
  const routeEls = [];
  for (const [fromId, toId, curveOffset] of FLIGHT_ROUTES) {
    if (!order.includes(fromId) || !order.includes(toId)) continue;
    const gA = DROP_ZONE_GEO[fromId];
    const gB = DROP_ZONE_GEO[toId];
    if (!gA || !gB) continue;
    const pA = project(gA.lat, gA.lon);
    const pB = project(gB.lat, gB.lon);
    const mx = (pA.x + pB.x) * 0.5;
    const my = (pA.y + pB.y) * 0.5 + curveOffset;
    const path = svgEl('path', {
      d: `M${pA.x.toFixed(1)},${pA.y.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${pB.x.toFixed(1)},${pB.y.toFixed(1)}`,
      class: 'wm-route',
      'data-from': fromId,
      'data-to': toId,
    });
    routeGroup.appendChild(path);
    routeEls.push(path);
  }
  svg.appendChild(routeGroup);

  // Layer 4: Interactive Drop Zone GPS Pins + Non-Overlapping Callout Badges
  const pinGroup = svgEl('g', { class: 'wm-pins-layer' });
  const pinEls = new Map();
  const quickChipEls = new Map();

  // Mobile Quick-Select Strip
  const quickStrip = document.createElement('div');
  quickStrip.className = 'wm-quick-strip';
  quickStrip.setAttribute('aria-label', 'Quick Drop Zone Selector');

  for (const id of order) {
    const meta = getZoneMeta(id);
    const { x, y } = meta.pos;
    const lx = x + meta.dx;
    const ly = y + meta.dy;

    const g = svgEl('g', {
      class: 'wm-pin',
      'data-course': id,
      tabindex: '0',
      role: 'button',
      'aria-label': `Zone ${meta.numLabel}: ${meta.name}, ${meta.country}`,
    });

    // Leader line (+ wide transparent hit bridge so pointer hover/tap never drops)
    g.appendChild(svgEl('line', {
      x1: x.toFixed(1),
      y1: y.toFixed(1),
      x2: lx.toFixed(1),
      y2: ly.toFixed(1),
      stroke: 'transparent',
      'stroke-width': 14,
      'stroke-linecap': 'round',
    }));
    g.appendChild(svgEl('line', {
      x1: x.toFixed(1),
      y1: y.toFixed(1),
      x2: lx.toFixed(1),
      y2: ly.toFixed(1),
      class: 'wm-pin-leader',
    }));

    // Pulsing radar rings & tactical crosshair ticks centered on exact GPS dot
    g.appendChild(svgEl('circle', {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: 8.5,
      class: 'wm-pin-radar',
    }));
    g.appendChild(svgEl('circle', {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: 6.5,
      class: 'wm-pin-radar-inner',
    }));
    g.appendChild(svgEl('path', {
      d: `M${(x - 11).toFixed(1)},${y.toFixed(1)} h4 M${(x + 7).toFixed(1)},${y.toFixed(1)} h4 M${x.toFixed(1)},${(y - 11).toFixed(1)} v4 M${x.toFixed(1)},${(y + 7).toFixed(1)} v4`,
      class: 'wm-pin-crosshair',
    }));

    // Crisp GPS pin visual marker
    g.appendChild(svgEl('circle', {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: 4.5,
      class: 'wm-pin-ring',
    }));
    g.appendChild(svgEl('circle', {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: 1.9,
      class: 'wm-pin-core',
    }));

    // Non-overlapping tactical callout pill
    const pillText = meta.shortLabel;
    const pillW = Math.max(58, Math.round(pillText.length * 6.05 + 26));
    const pillH = 16;
    const pillX = meta.anchor === 'end' ? lx - pillW : lx;
    const pillY = ly - pillH * 0.5;

    g.appendChild(svgEl('rect', {
      x: pillX.toFixed(1),
      y: pillY.toFixed(1),
      width: pillW,
      height: pillH,
      class: 'wm-label-bg',
    }));

    const numText = svgEl('text', {
      x: (pillX + 5).toFixed(1),
      y: (ly + 2.8).toFixed(1),
      class: 'wm-label-num',
    });
    numText.textContent = meta.numLabel;
    g.appendChild(numText);

    const nameText = svgEl('text', {
      x: (pillX + 18.5).toFixed(1),
      y: (ly + 3.0).toFixed(1),
      class: 'wm-label-text',
    });
    nameText.textContent = pillText;
    g.appendChild(nameText);

    // Generous 24px diameter invisible hit target on the pin dot itself
    g.appendChild(svgEl('circle', {
      cx: x.toFixed(1),
      cy: y.toFixed(1),
      r: 12,
      class: 'wm-pin-hit',
    }));

    // Desktop hover updates Mission Intel Bar + pulsing radar + skybox preview immediately
    g.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      hoveredId = id;
      syncVisuals();
    });
    g.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      if (hoveredId === id) {
        hoveredId = null;
        syncVisuals();
      }
    });

    // Click / tap selects & previews; double-tap or dblclick drops in immediately
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      const now = performance.now();
      const isDoubleTap = lastTapId === id && (now - lastTapTime) < 340;
      lastTapId = id;
      lastTapTime = now;

      selectAndPreview(id);
      if (isDoubleTap) {
        triggerDropIn(id);
      }
    });

    g.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      e.preventDefault();
      triggerDropIn(id);
    });

    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedId === id) {
          triggerDropIn(id);
        } else {
          selectAndPreview(id);
        }
      }
    });

    pinGroup.appendChild(g);
    pinEls.set(id, g);

    // Build matching mobile quick-select chip
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'wm-quick-chip';
    chip.dataset.course = id;
    chip.innerHTML = `<span>${meta.numLabel}</span>${meta.shortLabel}`;
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      selectAndPreview(id);
    });
    quickStrip.appendChild(chip);
    quickChipEls.set(id, chip);
  }
  svg.appendChild(pinGroup);

  // Clicking empty ocean while zoomed in smoothly resets to GLOBAL (11)
  svg.addEventListener('click', (e) => {
    if (e.target === svg && activeRegionId !== 'global') {
      setRegion('global', false);
    }
  });

  const stageVignette = document.createElement('div');
  stageVignette.className = 'wm-stage-vignette';

  const sectorHud = document.createElement('div');
  sectorHud.className = 'wm-sector-hud';
  const sectorDot = document.createElement('i');
  sectorDot.className = 'wm-sector-dot';
  const sectorLabel = document.createElement('span');
  sectorLabel.id = 'wm-sector-label';
  sectorHud.append(sectorDot, document.createTextNode('SECTOR: '), sectorLabel);

  const btnResetZoom = document.createElement('button');
  btnResetZoom.type = 'button';
  btnResetZoom.className = 'wm-reset-zoom-btn';
  btnResetZoom.textContent = '↺ GLOBAL VIEW';
  btnResetZoom.addEventListener('click', (e) => {
    e.stopPropagation();
    setRegion('global', false);
  });

  mapCamera.append(earthImg, svg);
  mapFrame.append(mapCamera, stageVignette, sectorHud, btnResetZoom);
  stage.appendChild(mapFrame);

  // Keep mapFrame locked to exact 2:1 inside stage on every resize / orientation flip
  function fitMapFrame() {
    if (!opened) return;
    const rect = stage.getBoundingClientRect();
    const cs = window.getComputedStyle(stage);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const availW = Math.max(160, rect.width - padX);
    const availH = Math.max(80, rect.height - padY);
    const w = Math.min(availW, availH * 2);
    const h = w * 0.5;
    mapFrame.style.width = `${Math.floor(w)}px`;
    mapFrame.style.height = `${Math.floor(h)}px`;
  }

  let stageResizeObserver = null;
  if (typeof ResizeObserver === 'function') {
    stageResizeObserver = new ResizeObserver(() => fitMapFrame());
    stageResizeObserver.observe(stage);
  }
  window.addEventListener('resize', fitMapFrame);

  // ---------------------------------------------------------------------------
  // 3. Build Rich Tactical Mission Intel Bar (16:9 Skybox Thumb + PB/Medal + Tags)
  // ---------------------------------------------------------------------------
  const intel = document.createElement('div');
  intel.className = 'wm-intel';

  // Col 1: Crisp 16:9 Drop Zone Skybox Thumbnail Card
  const thumbCard = document.createElement('div');
  thumbCard.className = 'wm-thumb-card';

  const thumbImg = document.createElement('img');
  thumbImg.id = 'wm-thumb-img';
  thumbImg.className = 'wm-thumb-img';
  thumbImg.alt = 'Drop Zone Skybox Preview';
  thumbImg.decoding = 'async';

  const thumbScrim = document.createElement('div');
  thumbScrim.className = 'wm-thumb-scrim';

  const elZoneBadge = document.createElement('span');
  elZoneBadge.className = 'wm-zone-badge';
  elZoneBadge.id = 'wm-intel-badge';

  const thumbLiveTag = document.createElement('span');
  thumbLiveTag.className = 'wm-thumb-live-tag';
  thumbLiveTag.textContent = 'RECON FEED';

  thumbCard.append(thumbImg, thumbScrim, elZoneBadge, thumbLiveTag);

  // Col 2: Drop Zone Identity + Live PB/Medal + Difficulty + 2 Feature Tags
  const intelIdCol = document.createElement('div');
  intelIdCol.className = 'wm-intel-id';

  const intelTopRow = document.createElement('div');
  intelTopRow.className = 'wm-intel-toprow';

  const elZoneCountry = document.createElement('span');
  elZoneCountry.className = 'wm-zone-country';
  elZoneCountry.id = 'wm-intel-country';

  const stepGroup = document.createElement('div');
  stepGroup.className = 'wm-step-group';

  const btnPrev = document.createElement('button');
  btnPrev.type = 'button';
  btnPrev.className = 'wm-step-btn';
  btnPrev.title = 'Previous Drop Zone [←]';
  btnPrev.setAttribute('aria-label', 'Previous Drop Zone');
  btnPrev.textContent = '‹';

  const btnNext = document.createElement('button');
  btnNext.type = 'button';
  btnNext.className = 'wm-step-btn';
  btnNext.title = 'Next Drop Zone [→]';
  btnNext.setAttribute('aria-label', 'Next Drop Zone');
  btnNext.textContent = '›';

  stepGroup.append(btnPrev, btnNext);

  const elPbPill = document.createElement('span');
  elPbPill.id = 'wm-intel-pb';
  elPbPill.className = 'wm-pb-pill target';

  const elDiffBadge = document.createElement('span');
  elDiffBadge.id = 'wm-intel-diff';
  elDiffBadge.className = 'wm-diff-badge diff-pro';

  intelTopRow.append(elZoneCountry, stepGroup, elPbPill, elDiffBadge);

  const intelNameRow = document.createElement('div');
  intelNameRow.className = 'wm-zone-name-row';

  const elZoneName = document.createElement('div');
  elZoneName.className = 'wm-zone-name';
  elZoneName.id = 'wm-intel-name';

  const elZoneSub = document.createElement('div');
  elZoneSub.className = 'wm-zone-sub';
  elZoneSub.id = 'wm-intel-sub';

  intelNameRow.append(elZoneName, elZoneSub);

  const elTagsRow = document.createElement('div');
  elTagsRow.id = 'wm-intel-tags';
  elTagsRow.className = 'wm-tags-row';

  const elTag1 = document.createElement('span');
  elTag1.className = 'wm-feature-tag';
  const elTag2 = document.createElement('span');
  elTag2.className = 'wm-feature-tag';
  elTagsRow.append(elTag1, elTag2);

  intelIdCol.append(intelTopRow, intelNameRow, elTagsRow);

  // Col 3: Exact GPS Coordinates & Launch Altitude Telemetry
  const intelStats = document.createElement('div');
  intelStats.className = 'wm-intel-stats';

  function createStatCell(labelText, idAttr, accent = false) {
    const cell = document.createElement('div');
    cell.className = 'wm-stat';
    const lbl = document.createElement('span');
    lbl.className = 'wm-stat-lbl';
    lbl.textContent = labelText;
    const val = document.createElement('span');
    val.className = accent ? 'wm-stat-val accent' : 'wm-stat-val';
    val.id = idAttr;
    cell.append(lbl, val);
    return { cell, val };
  }

  const statGps = createStatCell('GPS COORDINATES', 'wm-intel-gps', false);
  const sep1 = document.createElement('span');
  sep1.className = 'wm-stat-sep';
  const statElev = createStatCell('LAUNCH ALT', 'wm-intel-elev', true);

  intelStats.append(statGps.cell, sep1, statElev.cell);

  // Col 4: CTA Buttons
  const intelActions = document.createElement('div');
  intelActions.className = 'wm-intel-actions';

  const btnPreview = document.createElement('button');
  btnPreview.id = 'wm-btn-preview';
  btnPreview.type = 'button';
  btnPreview.className = 'wm-btn-preview';
  btnPreview.textContent = 'PREVIEW 3D';

  const btnDrop = document.createElement('button');
  btnDrop.id = 'wm-btn-drop';
  btnDrop.type = 'button';
  btnDrop.className = 'wm-btn-drop';
  btnDrop.textContent = 'DROP IN NOW →';

  intelActions.append(btnPreview, btnDrop);
  intel.append(thumbCard, intelIdCol, intelStats, intelActions);

  modal.append(header, stage, quickStrip, intel);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  // ---------------------------------------------------------------------------
  // 4. Inject Entry Buttons into Top-Right HUD & Title Overlay
  // ---------------------------------------------------------------------------
  const hudRight =
    document.getElementById('hud-top-right') ||
    document.querySelector('#hud-top .hud-right') ||
    document.querySelector('.hud-right');

  if (hudRight) {
    const hudBtn = document.createElement('button');
    hudBtn.id = 'btn-world-map';
    hudBtn.type = 'button';
    hudBtn.className = 'hud-btn fpv-btn wm-hud-btn';
    hudBtn.title = 'Open Global Drop Zone Map [G]';
    hudBtn.appendChild(createGlobeIconSvg(13));
    const keyChip = document.createElement('span');
    keyChip.className = 'btn-key';
    keyChip.textContent = 'G';
    const lbl = document.createElement('span');
    lbl.textContent = 'WORLD MAP';
    hudBtn.append(keyChip, lbl);
    hudBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggle();
    });
    hudRight.prepend(hudBtn);
  }

  const titleGrid =
    document.getElementById('title-dz-grid') ||
    document.getElementById('title-courses') ||
    document.querySelector('#title-overlay .dropzone-grid');

  if (titleGrid && titleGrid.parentNode) {
    const triggerRow = document.createElement('div');
    triggerRow.id = 'wm-title-trigger-row';
    triggerRow.className = 'wm-title-trigger-row';

    const titlePill = document.createElement('button');
    titlePill.id = 'btn-title-world-map';
    titlePill.type = 'button';
    titlePill.className = 'wm-title-pill';

    const pulseDot = document.createElement('span');
    pulseDot.className = 'wm-pill-dot';

    const labelSpan = document.createElement('span');
    labelSpan.textContent = `VIEW GLOBAL DROP MAP (${order.length} ZONES)`;

    const arrowSpan = document.createElement('span');
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.textContent = '↗';

    titlePill.append(pulseDot, createGlobeIconSvg(14), labelSpan, arrowSpan);
    titlePill.addEventListener('click', (e) => {
      e.stopPropagation();
      open();
    });

    triggerRow.appendChild(titlePill);
    titleGrid.parentNode.insertBefore(triggerRow, titleGrid);
  }

  // ---------------------------------------------------------------------------
  // 5. State Sync, Region Zoom Camera & Actions
  // ---------------------------------------------------------------------------
  function getFocusedId() {
    return hoveredId || selectedId || order[0];
  }

  function setRegion(regionId, autoSelectFirst = false) {
    const targetRegion = REGIONS.find((r) => r.id === regionId) || REGIONS[0];
    const changed = activeRegionId !== targetRegion.id;
    activeRegionId = targetRegion.id;
    hoveredId = null;

    // Smooth GPU-composited scale + pan straight into the chosen continent
    mapCamera.style.transform = computeCameraTransform(targetRegion);

    const regZones = getRegionZones(targetRegion);
    if (autoSelectFirst && targetRegion.id !== 'global' && regZones.length > 0) {
      // Auto-select the first zone in that region and preview it immediately
      if (changed || !regZones.includes(selectedId)) {
        selectAndPreview(regZones[0]);
        return;
      }
    }
    syncVisuals();
  }

  function syncVisuals() {
    const activeId = selectedId;
    const focusId = getFocusedId();
    const meta = getZoneMeta(focusId);
    const activeRegion = getActiveRegion();
    const activeRegionZones = getRegionZones(activeRegion);
    const isRegionFiltered = activeRegion.id !== 'global';

    // Update Region Zoom Pill states + Sector HUD
    for (const [rid, btn] of regionBtnEls.entries()) {
      const isCur = rid === activeRegion.id;
      btn.classList.toggle('active', isCur);
      btn.setAttribute('aria-selected', isCur ? 'true' : 'false');
    }
    sectorLabel.textContent = `${activeRegion.label} · ${activeRegion.scale.toFixed(1)}×`;
    btnResetZoom.classList.toggle('visible', isRegionFiltered);

    // Update pin active/focused/region/PB states (never reparent SVG nodes on hover so clicks never drop!)
    for (const [id, el] of pinEls.entries()) {
      const isActive = id === activeId;
      const isFocused = id === focusId;
      const inRegion = !isRegionFiltered || activeRegionZones.includes(id);
      const hasPb = Boolean(readStoredPB(id));
      el.classList.toggle('active', isActive);
      el.classList.toggle('focused', isFocused);
      el.classList.toggle('region-dimmed', !inRegion);
      el.classList.toggle('has-pb', hasPb);
    }

    // Highlight flight-path arcs linked to focused drop zone
    for (const r of routeEls) {
      const linked = r.dataset.from === focusId || r.dataset.to === focusId;
      r.classList.toggle('linked', linked);
    }

    // Update mobile quick chips
    for (const [id, chip] of quickChipEls.entries()) {
      const inRegion = !isRegionFiltered || activeRegionZones.includes(id);
      chip.classList.toggle('active', id === focusId);
      chip.classList.toggle('region-hidden', !inRegion);
    }

    // Update 16:9 Skybox Thumbnail (set via .src property for 100% offline asset resolution!)
    if (meta.skybox && lastThumbSrc !== meta.skybox) {
      lastThumbSrc = meta.skybox;
      thumbImg.src = meta.skybox;
    }
    thumbImg.alt = `${meta.name}, ${meta.country} skybox preview`;

    // Update Rich Mission Intel Bar
    elZoneBadge.textContent = `ZONE ${meta.numLabel}/${String(order.length).padStart(2, '0')}`;
    elZoneCountry.textContent = meta.country;
    elZoneName.textContent = meta.name;
    elZoneSub.textContent = meta.subtitle;

    // 2 crisp Feature Tags
    elTag1.textContent = meta.tags[0] || 'PROXIMITY LINE';
    elTag2.textContent = meta.tags[1] || 'CLIFF EXIT';

    // Live Personal Best / Medal Pill from localStorage
    const pb = meta.pbStatus;
    elPbPill.className = `wm-pb-pill ${pb.hasPb ? `medal-${pb.tier}` : 'target'}`;
    elPbPill.textContent = pb.hasPb ? `★ ${pb.label}` : pb.label;

    // Difficulty Badge (PRO / EXTREME / INSANE)
    const diffKey = meta.difficulty.toLowerCase();
    elDiffBadge.className = `wm-diff-badge diff-${diffKey === 'insane' || diffKey === 'extreme' ? diffKey : 'pro'}`;
    elDiffBadge.textContent = meta.difficulty;

    // Exact GPS Coordinates & Launch Altitude
    statGps.val.textContent = meta.gps;
    statElev.val.textContent = meta.elev;
  }

  function selectAndPreview(id) {
    if (!order.includes(id)) return;
    selectedId = id;
    hoveredId = null;
    syncVisuals();
    if (typeof onSelectCourse === 'function') {
      onSelectCourse(id);
    }
    // Scroll active chip into view on mobile portrait
    const chip = quickChipEls.get(id);
    if (chip && typeof chip.scrollIntoView === 'function') {
      try {
        chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } catch {
        // ignore
      }
    }
  }

  function triggerDropIn(id) {
    const targetId = order.includes(id) ? id : selectedId;
    selectedId = targetId;
    hoveredId = null;
    close();
    if (typeof onDropIn === 'function') {
      onDropIn(targetId);
    } else if (typeof onSelectCourse === 'function') {
      onSelectCourse(targetId);
    }
  }

  function stepZone(delta) {
    const activeRegion = getActiveRegion();
    const list = activeRegion.id !== 'global' ? getRegionZones(activeRegion) : order;
    if (!list.length) return;
    const curIdx = Math.max(0, list.indexOf(selectedId));
    const nextIdx = (curIdx + delta + list.length) % list.length;
    selectAndPreview(list[nextIdx]);
  }

  function open() {
    const cur = typeof getCurrentCourseId === 'function' ? getCurrentCourseId() : null;
    if (cur && order.includes(cur)) {
      selectedId = cur;
    }
    hoveredId = null;
    activeRegionId = 'global';
    mapCamera.style.transform = computeCameraTransform(REGIONS[0]);
    opened = true;
    overlay.classList.remove('hidden');
    syncVisuals();
    requestAnimationFrame(() => fitMapFrame());
  }

  function close() {
    if (!opened && overlay.classList.contains('hidden')) return;
    opened = false;
    hoveredId = null;
    overlay.classList.add('hidden');
  }

  function toggle() {
    if (opened) close();
    else open();
  }

  function setActive(courseId) {
    if (!courseId || !order.includes(courseId)) return;
    selectedId = courseId;
    if (opened) syncVisuals();
  }

  function isOpen() {
    return opened;
  }

  // ---------------------------------------------------------------------------
  // 6. Event Listeners (Buttons, Backdrop, Keyboard Capture)
  // ---------------------------------------------------------------------------
  btnClose.addEventListener('click', (e) => {
    e.stopPropagation();
    close();
  });

  btnPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    stepZone(-1);
  });

  btnNext.addEventListener('click', (e) => {
    e.stopPropagation();
    stepZone(1);
  });

  btnPreview.addEventListener('click', (e) => {
    e.stopPropagation();
    const id = getFocusedId();
    selectAndPreview(id);
    btnPreview.classList.add('confirmed');
    btnPreview.textContent = '3D LOADED ✓';
    clearTimeout(previewConfirmTimer);
    previewConfirmTimer = setTimeout(() => {
      btnPreview.classList.remove('confirmed');
      btnPreview.textContent = 'PREVIEW 3D';
    }, 1100);
  });

  btnDrop.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerDropIn(getFocusedId());
  });

  // Backdrop click closes cleanly; clicks inside modal don't leak to WebGL canvas
  overlay.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
  });
  overlay.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === overlay) {
      close();
    }
  });

  // Keyboard navigation (capture phase so map keys never trigger flight controls behind modal)
  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'KeyG' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      toggle();
      return;
    }

    if (!opened) return;

    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      e.stopImmediatePropagation();
      stepZone(1);
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      e.stopImmediatePropagation();
      stepZone(-1);
    } else if (e.code === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      triggerDropIn(getFocusedId());
    } else if (e.code === 'Space') {
      // Prevent Space from starting countdown underneath the open map
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  // Initial state paint
  syncVisuals();

  return {
    open,
    close,
    toggle,
    setActive,
    isOpen,
  };
}
