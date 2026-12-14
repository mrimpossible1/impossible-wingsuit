/**
 * Compact Ghost Replay Recorder, Interpolator, LocalStorage PB Store,
 * and 1-Click `?challenge=` URL-safe Base64 Codec!
 * Records at 10Hz (~250 samples for a 25s run), quantized to compact integers
 * so a complete Ghost Run fits neatly inside a shareable X / browser URL!
 */
const SAMPLE_HZ = 10;
const SAMPLE_DT = 1 / SAMPLE_HZ;
const STORAGE_PREFIX = 'impossible_wingsuit_pb_v1_';

export class GhostRecorder {
  constructor() {
    this.samples = [];
    this._acc = 0;
  }

  reset() {
    this.samples = [];
    this._acc = 0;
  }

  record(dt, pos, yaw, pitch, roll) {
    this._acc += dt;
    if (this.samples.length === 0 || this._acc >= SAMPLE_DT) {
      if (this.samples.length > 0) this._acc -= SAMPLE_DT;
      this.samples.push([
        Math.round(pos.x * 2),      // 0.5m precision
        Math.round(pos.y * 2),
        Math.round(pos.z * 2),
        Math.round(yaw * 50),
        Math.round(pitch * 50),
        Math.round(roll * 50),
      ]);
    }
  }
}

export function encodeChallenge(courseId, timeSec, ringsHit, maxProx, samples) {
  // Downsample if > 140 samples (5Hz = crisp interpolated 30s replay in ~500 chars!)
  const step = samples.length > 140 ? 2 : 1;
  const compact = [];
  for (let i = 0; i < samples.length; i += step) {
    compact.push(samples[i]);
  }
  const payload = {
    c: courseId,
    t: Math.round(timeSec * 100),
    r: ringsHit,
    p: Math.round(maxProx * 10),
    dt: step * SAMPLE_DT,
    s: compact,
  };
  const json = JSON.stringify(payload);
  const b64 = btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64;
}

export function decodeChallenge(code) {
  try {
    const padded = code.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((code.length + 3) % 4);
    const json = atob(padded);
    const data = JSON.parse(json);
    if (!data || !data.c || !Array.isArray(data.s) || data.s.length < 2) return null;
    return {
      courseId: data.c,
      timeSec: (data.t || 2400) / 100,
      ringsHit: data.r || 8,
      maxProx: (data.p || 20) / 10,
      dt: data.dt || SAMPLE_DT,
      samples: data.s,
    };
  } catch {
    return null;
  }
}

export function savePersonalBest(courseId, run) {
  try {
    const existing = loadPersonalBest(courseId);
    if (!existing || run.timeSec < existing.timeSec) {
      localStorage.setItem(STORAGE_PREFIX + courseId, JSON.stringify(run));
      return true;
    }
  } catch {
    // Ignore storage quota / privacy mode
  }
  return false;
}

export function loadPersonalBest(courseId) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + courseId);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.samples) && parsed.samples.length >= 2) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Generates a synthetic gold-pace ghost from the course's ring line when no PB or URL ghost exists,
 * so the player ALWAYS has a thrilling translucent Ghost Flyer to race against!
 */
export function buildSyntheticGhost(course, rings) {
  const totalTime = course.goldTime + 0.6;
  const dt = 0.2;
  const count = Math.floor(totalTime / dt);
  const waypoints = [course.launchPos.clone(), ...rings.map((r) => r.position.clone())];
  waypoints.push(new THREE.Vector3(course.centerX(-course.courseLength), course.floorY(-course.courseLength) + 18, -course.courseLength));

  const samples = [];
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const segF = u * (waypoints.length - 1);
    const idx = Math.min(waypoints.length - 2, Math.floor(segF));
    const t = segF - idx;
    const a = waypoints[idx];
    const b = waypoints[idx + 1];
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const z = a.z + (b.z - a.z) * t;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const yaw = Math.atan2(-dx, -dz);
    samples.push([Math.round(x * 2), Math.round(y * 2), Math.round(z * 2), Math.round(yaw * 50), -10, Math.round(dx * 0.35)]);
  }
  return {
    courseId: course.id,
    timeSec: totalTime,
    ringsHit: rings.length,
    maxProx: 2.2,
    dt,
    samples,
    isPaceGhost: true,
  };
}

import * as THREE from 'three';

export function sampleGhostAt(ghost, timeSec, outPos, outRot) {
  if (!ghost || !ghost.samples || ghost.samples.length < 2) return false;
  const dt = ghost.dt || SAMPLE_DT;
  const fIdx = timeSec / dt;
  const i0 = Math.min(ghost.samples.length - 2, Math.max(0, Math.floor(fIdx)));
  const i1 = i0 + 1;
  const alpha = Math.max(0, Math.min(1, fIdx - i0));
  const a = ghost.samples[i0];
  const b = ghost.samples[i1];

  outPos.set(
    (a[0] + (b[0] - a[0]) * alpha) * 0.5,
    (a[1] + (b[1] - a[1]) * alpha) * 0.5,
    (a[2] + (b[2] - a[2]) * alpha) * 0.5
  );
  outRot.set(
    (a[4] + (b[4] - a[4]) * alpha) / 50,
    (a[3] + (b[3] - a[3]) * alpha) / 50,
    -((a[5] + (b[5] - a[5]) * alpha) / 50),
    'YXZ'
  );
  return true;
}
