import * as THREE from 'three';

/**
 * 8 AAA Holographic IMPOSSIBLE® Royal-Blue (#2563EB) & Blazing-White Aerial Rings:
 * - Volumetric GLSL radial energy corona, fine rotating HUD calibration ticks, orbital plasma shimmer & lens-flare glints
 * - True 3D glowing torus inner filament for oblique parallax depth
 * - Merged 4-arc 3D orbital bracket spinner (1 draw call per ring)
 * - Merged double-nested directional chevrons (`>>` / `<<`, matching Reference Bars!) on the next active gate
 * - Crisp expanding Royal-Blue + White pass-through energy shockwave bursts
 */

function mergeSimpleGeometries(geometries) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geometries) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  for (const g of geometries) {
    const pos = g.attributes.position;
    positions.set(pos.array, vOff * 3);
    if (g.index) {
      const idx = g.index.array;
      for (let k = 0; k < idx.length; k++) {
        indices[iOff + k] = idx[k] + vOff;
      }
      iOff += idx.length;
    } else {
      for (let k = 0; k < pos.count; k++) {
        indices[iOff + k] = vOff + k;
      }
      iOff += pos.count;
    }
    vOff += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

function createDoubleChevronGeometry(radius) {
  const parts = [];
  const makeChev = (offsetX, scale, flip) => {
    const s = new THREE.Shape();
    s.moveTo(0, 1.85 * scale);
    s.lineTo(1.38 * scale, 0);
    s.lineTo(0, -1.85 * scale);
    s.lineTo(0.58 * scale, -1.85 * scale);
    s.lineTo(1.96 * scale, 0);
    s.lineTo(0.58 * scale, 1.85 * scale);
    s.closePath();
    const g = new THREE.ShapeGeometry(s);
    if (flip) g.rotateZ(Math.PI);
    g.translate(offsetX, 0, 0);
    return g;
  };

  // Left double inward chevrons (`>>`)
  parts.push(makeChev(-radius - 4.4, 1.0, false));
  parts.push(makeChev(-radius - 6.3, 0.78, false));
  // Right double inward chevrons (`<<`)
  parts.push(makeChev(radius + 4.4, 1.0, true));
  parts.push(makeChev(radius + 6.3, 0.78, true));

  return mergeSimpleGeometries(parts);
}

function createSpinnerArcsGeometry(radius) {
  const parts = [];
  for (let k = 0; k < 4; k++) {
    const arc = new THREE.TorusGeometry(radius * 1.07, 0.16, 6, 14, Math.PI * 0.23);
    arc.rotateZ(k * (Math.PI * 0.5) + 0.14);
    parts.push(arc);
  }
  return mergeSimpleGeometries(parts);
}

function createHologramShaderMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uColorOuter: { value: new THREE.Color(0x2563eb) }, // Official IMPOSSIBLE® Royal Blue
      uColorMid: { value: new THREE.Color(0x38bdf8) },   // Electric sky-cyan holographic highlight
      uColorCore: { value: new THREE.Color(0xffffff) },  // Blazing white plasma core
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
      uniform float uIntensity;
      uniform vec3 uColorOuter;
      uniform vec3 uColorMid;
      uniform vec3 uColorCore;
      varying vec2 vUv;

      void main() {
        // Quad covers [-1.52*r .. +1.52*r], so nominal ring radius sits at r0 = 1.0 / 1.52 = 0.658
        vec2 p = vUv * 2.0 - 1.0;
        float dist = length(p);
        float r0 = 0.658;
        float d = abs(dist - r0);
        float angle = atan(p.y, p.x);

        // 1. Soft volumetric atmospheric Royal-Blue outer halo (zero hard polygon edge!)
        float wideGlow = exp(-d * 8.2) * 0.62;
        float midGlow  = exp(-d * 22.0) * 0.85;
        float coreRing = exp(-d * 68.0) * 1.25;

        // 2. Rotating technical holographic calibration ticks just inside & outside the ring
        float tickAngle = angle + uTime * 0.55;
        float ticks = smoothstep(0.65, 0.96, sin(tickAngle * 36.0))
                    * smoothstep(0.065, 0.015, abs(dist - (r0 - 0.055))) * 0.62;

        // Outer fine dashed telemetry ring rotating opposite direction
        float dashAngle = angle - uTime * 0.85;
        float dashes = smoothstep(0.25, 0.72, sin(dashAngle * 12.0))
                     * smoothstep(0.024, 0.004, abs(dist - (r0 + 0.075))) * 0.72;

        // 3. Flowing plasma energy shimmer around circumference
        float plasma = 0.82 + 0.18 * sin(angle * 6.0 - uTime * 3.8)
                             + 0.10 * sin(angle * 13.0 + uTime * 5.2);

        // 4. Subtle 4-point star lens-flare glints riding the ring (matching Moab & Tianmen Reference Bars!)
        float glintPhase = angle + uTime * 0.35;
        float glintAngular = pow(max(0.0, cos(glintPhase * 2.0)), 26.0);
        float glint = glintAngular * exp(-d * 24.0) * 1.1;

        // Soft circular boundary fade so quad corners are 100% invisible
        float edgeMask = 1.0 - smoothstep(0.84, 0.99, dist);

        vec3 col = uColorOuter * (wideGlow * 1.35)
                 + uColorMid * (midGlow * plasma + ticks + dashes)
                 + uColorCore * (coreRing + glint);

        float alpha = clamp((wideGlow + midGlow * 0.85 + coreRing + ticks * 0.7 + dashes * 0.7 + glint) * edgeMask * uIntensity, 0.0, 1.0);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col * uIntensity, alpha);
      }
    `,
  });
}

export class RingSystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.rings = [];
    this.bursts = [];
    this.nextIndex = 0;
    this.hits = 0;
    this._prevPos = new THREE.Vector3();
    this._hasPrev = false;
  }

  load(ringConfigs) {
    this.clear();
    this.nextIndex = 0;
    this.hits = 0;
    this._hasPrev = false;

    const coreMatTemplate = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spinnerMatTemplate = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const chevMatTemplate = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    ringConfigs.forEach((cfg, idx) => {
      const g = new THREE.Group();
      g.position.copy(cfg.position);
      // Orient ring normal along flight direction
      const target = cfg.position.clone().add(cfg.direction);
      g.lookAt(target);

      const r = cfg.radius;

      // 1. Volumetric GLSL Holographic Corona + Tech HUD Ticks Quad (1 draw call!)
      const holoMat = createHologramShaderMaterial();
      const holoQuad = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.04, r * 3.04), holoMat);
      g.add(holoQuad);

      // 2. Crisp 3D Luminous Inner Filament Torus for oblique 3D depth parallax (1 draw call!)
      const core = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.24, 10, 48),
        coreMatTemplate.clone()
      );
      g.add(core);

      // 3. Merged 4-Arc Rotating 3D Orbital Brackets (1 draw call instead of 4!)
      const spinner = new THREE.Mesh(
        createSpinnerArcsGeometry(r),
        spinnerMatTemplate.clone()
      );
      g.add(spinner);

      // 4. Merged Double-Nested Inward Directional Chevrons `>> <<` (1 draw call instead of 2!)
      const chevrons = new THREE.Mesh(
        createDoubleChevronGeometry(r),
        chevMatTemplate.clone()
      );
      g.add(chevrons);

      this.group.add(g);
      this.rings.push({
        cfg,
        group: g,
        holoQuad,
        holoMat,
        core,
        spinner,
        chevrons,
        passed: false,
        missed: false,
        index: idx,
      });
    });

    coreMatTemplate.dispose();
    spinnerMatTemplate.dispose();
    chevMatTemplate.dispose();
  }

  clear() {
    for (const r of this.rings) {
      r.holoQuad.geometry.dispose();
      r.holoMat.dispose();
      r.core.geometry.dispose();
      r.core.material.dispose();
      r.spinner.geometry.dispose();
      r.spinner.material.dispose();
      r.chevrons.geometry.dispose();
      r.chevrons.material.dispose();
    }
    for (const b of this.bursts) {
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
    }
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.rings.length = 0;
    this.bursts.length = 0;
  }

  reset(startPos) {
    this.nextIndex = 0;
    this.hits = 0;
    this._prevPos.copy(startPos);
    this._hasPrev = true;

    for (const r of this.rings) {
      r.passed = false;
      r.missed = false;
      r.group.visible = true;
      r.group.scale.setScalar(1);
      r.holoMat.uniforms.uIntensity.value = 1.0;
      r.holoMat.uniforms.uColorOuter.value.setHex(0x2563eb);
      r.core.material.color.setHex(0xe0f2fe);
      r.core.material.opacity = 0.95;
      r.spinner.material.opacity = 0.92;
      r.chevrons.visible = false;
    }
  }

  _spawnBurst(pos, dir, radius) {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uProgress: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          float ringR = mix(0.45, 0.92, uProgress);
          float wave = exp(-abs(r - ringR) * 26.0);
          float fade = pow(1.0 - uProgress, 1.5);
          vec3 col = mix(vec3(0.145, 0.388, 0.922), vec3(1.0), wave);
          float alpha = wave * fade * 0.95;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 4.2, radius * 4.2), mat);
    mesh.position.copy(pos);
    mesh.lookAt(pos.clone().add(dir));
    this.group.add(mesh);
    this.bursts.push({ mesh, mat, age: 0 });
  }

  update(dt, flyerPos, timeSec) {
    let event = null;

    if (!this._hasPrev) {
      this._prevPos.copy(flyerPos);
      this._hasPrev = true;
    }

    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const isNext = i === this.nextIndex;
      r.spinner.rotation.z = timeSec * (isNext ? 1.55 : 0.72) * (i % 2 === 0 ? 1 : -1);
      r.holoMat.uniforms.uTime.value = timeSec + i * 0.7;

      if (!r.passed && !r.missed) {
        const pulse = isNext ? 1.0 + Math.sin(timeSec * 6.2) * 0.04 : 1.0;
        r.group.scale.setScalar(pulse);
        r.holoMat.uniforms.uIntensity.value = isNext ? 1.18 : 0.62;
        r.core.material.opacity = isNext ? 1.0 : 0.56;
        r.spinner.material.opacity = isNext ? 0.95 : 0.42;
        r.chevrons.visible = isNext;
        if (isNext) {
          // Subtle inward breathing pulse on double chevrons!
          const chevBreath = 1.0 + Math.sin(timeSec * 7.5) * 0.035;
          r.chevrons.scale.set(chevBreath, 1.0, 1.0);
        }

        // Check plane crossing along -Z (or proximity sphere)
        const rz = r.cfg.position.z;
        const crossed = this._prevPos.z >= rz && flyerPos.z <= rz;
        const dist = flyerPos.distanceTo(r.cfg.position);

        // Generous arcade hit sphere (1.18x visual radius) so threading at 155 MPH feels crisp!
        if (dist <= r.cfg.radius * 1.18 || (crossed && Math.hypot(flyerPos.x - r.cfg.position.x, flyerPos.y - r.cfg.position.y) <= r.cfg.radius * 1.28)) {
          r.passed = true;
          this.hits++;
          if (i >= this.nextIndex) this.nextIndex = i + 1;
          r.holoMat.uniforms.uIntensity.value = 0.24;
          r.holoMat.uniforms.uColorOuter.value.setHex(0x93c5fd);
          r.core.material.color.setHex(0xffffff);
          r.core.material.opacity = 0.25;
          r.spinner.material.opacity = 0.18;
          r.chevrons.visible = false;
          this._spawnBurst(r.cfg.position, r.cfg.direction, r.cfg.radius);
          event = { type: 'HIT', index: i + 1, total: this.rings.length, isArch: r.cfg.isArch };
        } else if (flyerPos.z < rz - 18) {
          r.missed = true;
          if (i >= this.nextIndex) this.nextIndex = i + 1;
          r.holoMat.uniforms.uIntensity.value = 0.12;
          r.core.material.opacity = 0.12;
          r.spinner.material.opacity = 0.08;
          r.chevrons.visible = false;
          event = { type: 'MISS', index: i + 1, total: this.rings.length };
        }
      }
    }

    // Animate pass-through shockwave bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const t = b.age / 0.5;
      if (t >= 1) {
        this.group.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this.bursts.splice(i, 1);
      } else {
        b.mat.uniforms.uProgress.value = t;
      }
    }

    this._prevPos.copy(flyerPos);
    return event;
  }

  getNextCue(flyerPos, flyerYaw = 0) {
    if (this.nextIndex >= this.rings.length) {
      return { text: '→ LANDING ZONE AHEAD · PRESS SPACE TO FLARE CHUTE', dist: 0 };
    }
    const r = this.rings[this.nextIndex];
    const dx = r.cfg.position.x - flyerPos.x;
    const dy = r.cfg.position.y - flyerPos.y;
    const dz = r.cfg.position.z - flyerPos.z;
    const dist = Math.round(Math.hypot(dx, dy, dz));

    // Yaw-relative bearing (yaw=0 faces -Z; +yaw turns left toward -X)
    const cy = Math.cos(flyerYaw);
    const sy = Math.sin(flyerYaw);
    const relRight = dx * cy - dz * sy;
    const relFwd = -dx * sy - dz * cy;
    const bearing = Math.atan2(relRight, Math.max(12, relFwd));

    let latCue = '';
    if (Math.abs(relRight) > 15 && Math.abs(bearing) > 0.11) {
      latCue = relRight > 0 ? 'BANK RIGHT' : 'BANK LEFT';
    }

    let vertCue = '';
    if (dy > 18) {
      vertCue = 'PULL UP';
    } else if (dy < -18) {
      vertCue = 'DIVE';
    }

    let steer = r.cfg.bankHint || 'HOLD LINE';
    if (latCue && vertCue) {
      steer = `${latCue} · ${vertCue}`;
    } else if (latCue) {
      steer = latCue;
    } else if (vertCue) {
      steer = vertCue;
    }

    return {
      text: `→ RING ${this.nextIndex + 1} · ${dist}M · ${steer}`,
      dist,
    };
  }
}
