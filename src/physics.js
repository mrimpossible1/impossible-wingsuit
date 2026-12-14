import * as THREE from 'three';
import { evaluateProximity, sampleTerrainHeight } from './courses.js';

/**
 * Silky, real-world 6-DOF wingsuit aerodynamics + ram-air parachute flare model.
 * - True energy transfer: steep dive (W/Up) + SHIFT Tuck-Dive Boost builds kinetic
 *   energy up to 168 MPH; pulling back (S/Down) or tapping SPACE flare converts
 *   stored speed into buoyant upward glide lift to swoop naturally over ridges.
 * - Responsive coordinated bank-and-carve (keyboard + optional mouse-drag analog).
 * - Dramatic 0.8s cliff-edge leap-drop acceleration off the exit ledge as cells inflate.
 * - Generous <6m cliff/arch/skyscraper proximity air-cushion (2.5x–3.0x!) + forgiving
 *   ground-effect terrain-grazing glide between 2.2m–4.5m.
 */
export class WingsuitPhysics {
  constructor() {
    this.position = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.yaw = 0;       // radians, 0 faces -Z
    this.pitch = -0.18; // radians, negative pitches nose down
    this.roll = 0;      // radians, positive banks right
    this.speed = 54;    // m/s (~121 MPH)
    this.tuck = 0;      // 0..1 smooth tuck-dive blend
    this.flare = 0;     // 0..1 smooth wingsuit flare blend
    this.flareActive = 0; // 0..1 active flare intensity (wingsuit + canopy) for visuals & audio
    this.flareInput = 0;  // 0..1 flare control mirror for flyer toggle animation
    this.bankInput = 0;   // -1..1 smooth lateral bank/toggle steering input
    this.diveActive = 0;  // 0..1 canopy front-riser swoop dive intensity
    this.chuteOpen = false;
    this.chuteDeployT = 0;

    // Flight dynamics telemetry for FPV Chase Drone camera & FX
    this.rollRate = 0;
    this.yawRate = 0;
    this.pitchRate = 0;
    this.gLoad = 1.0;
    this.energyRatio = 0.35; // 0..1 stored kinetic energy available for flare/swoop lift
    this.airCushion = 0;     // 0..1 proximity/ground-effect air-cushion intensity
    this.isGrazing = false;  // true while riding forgiving 2.2m–4.5m terrain cushion
    this.launchExitT = 1.0;  // 0..0.8s dramatic cliff-edge leap-drop timer
    // Authentic Cliff-Edge Sprint -> Leap -> Freefall -> Open Wings stabilization sequence
    this.launchPhase = 'FLYING'; // 'READY' | 'SPRINT' | 'FREEFALL' | 'FLYING'
    this.sprintT = 0;            // 0..0.55s running strides off BASE exit lip
    this.freefallT = 0;          // 0..1.45s headfirst cliff plunge before opening wings
    this.wingOpenT = 1.0;        // 0..1 pressurized arm-wing inflation snap
    this.exitRating = '';        // 'PERFECT' | 'GOOD' | 'AUTO'
    this.exitEvent = '';         // single-frame event: 'LEAP' | 'OPEN_PERFECT' | 'OPEN_GOOD' | 'OPEN_AUTO'

    // Proximity & telemetry
    this.clearance = 60;
    this.groundClearance = 60;
    this.nearestSource = 'CLIFF';
    this.proximityMult = 1.0;
    this.proximityHeat = 0;   // 0..1 visual intensity
    this.proximityScore = 0;
    this.maxProximity = 1.0;
    this.streakCount = 0;
    this.bestStreak = 0;
    this.streakTimer = 0;
    this.streakCharge = 0;
    this.streakPopped = 0;
    this.topSpeedMph = 0;
    this.crashed = false;
    this.landed = false;
    this.crashReason = '';

    // Smooth input filters
    this._inPitch = 0;
    this._inBank = 0;
    this._proxHoldTimer = 0;
  }

  reset(course, options = {}) {
    const quickRestart = Boolean(options.quickRestart);
    // Authentic BASE exit stance: standing poised 3.2m back from the sheer cliff lip (feet square, knees loaded!)
    this.position.set(
      course.launchPos.x,
      course.launchPos.y + 1.05,
      course.launchPos.z + (quickRestart ? 1.8 : 3.2)
    );
    this.yaw = course.launchYaw;
    this.pitch = 0;
    this.roll = 0;
    this.speed = quickRestart ? 10 : 0;
    this.launchExitT = 0;
    this.launchPhase = quickRestart ? 'SPRINT' : 'READY';
    this.sprintT = quickRestart ? 0.18 : 0;
    this.freefallT = 0;
    this.wingOpenT = 0;
    this.exitRating = '';
    this.exitEvent = '';

    this.velocity.set(0, 0, quickRestart ? -10 : 0);

    this.tuck = 0;
    this.flare = 0;
    this.flareActive = 0;
    this.flareInput = 0;
    this.bankInput = 0;
    this.diveActive = 0;
    this.chuteOpen = false;
    this.chuteDeployT = 0;

    this.rollRate = 0;
    this.yawRate = 0;
    this.pitchRate = 0;
    this.gLoad = 1.0;
    this.energyRatio = quickRestart ? 0.24 : 0.10;
    this.airCushion = 0;
    this.isGrazing = false;

    this.clearance = 60;
    this.groundClearance = 60;
    this.nearestSource = 'CLIFF';
    this.proximityMult = 1.0;
    this.proximityHeat = 0;
    this.proximityScore = 0;
    this.maxProximity = 1.0;
    this.streakCount = 0;
    this.bestStreak = 0;
    this.streakTimer = 0;
    this.streakCharge = 0;
    this.streakPopped = 0;
    this.topSpeedMph = 0;
    this.crashed = false;
    this.landed = false;
    this.crashReason = '';
    this._inPitch = 0;
    this._inBank = 0;
    this._proxHoldTimer = 0;
  }

  startLaunchSprint() {
    if (this.launchPhase === 'READY') {
      this.launchPhase = 'SPRINT';
      this.sprintT = 0;
      this.freefallT = 0;
      this.wingOpenT = 0;
      this.exitEvent = '';
    }
  }

  /**
   * Snaps the wingsuit open during the 45-degree cliff-edge shallow-pool dive!
   * Hitting [SPACE] inside the 0.35s..0.98s sweet spot awards a PERFECT EXIT +12 MPH airspeed surge!
   */
  openWings(isAuto = false) {
    if (this.launchPhase !== 'FREEFALL') return null;
    const perfect = !isAuto && this.freefallT >= 0.35 && this.freefallT <= 0.98;
    this.launchPhase = 'FLYING';
    this.launchExitT = 0.25;
    this.wingOpenT = 0.14;
    this.pitch = perfect ? -0.14 : -0.20;
    this.speed = perfect ? 56.5 : (isAuto ? 47.0 : 51.0);
    this.energyRatio = perfect ? 0.48 : 0.26;
    const cp = Math.cos(this.pitch);
    this.velocity.set(
      -Math.sin(this.yaw) * cp * this.speed,
      Math.sin(this.pitch) * this.speed - 2.2,
      -Math.cos(this.yaw) * cp * this.speed
    );
    this.exitRating = perfect ? 'PERFECT' : (isAuto ? 'AUTO' : 'GOOD');
    this.exitEvent = perfect ? 'OPEN_PERFECT' : (isAuto ? 'OPEN_AUTO' : 'OPEN_GOOD');
    return this.exitRating;
  }

  deployChute() {
    if (!this.chuteOpen) {
      this.chuteOpen = true;
      this.chuteDeployT = 0;
      return true;
    }
    return false;
  }

  step(dt, input, course, archBounds, ringBonusBoost = 0) {
    const safeDt = Math.min(dt, 0.05);
    if (safeDt <= 0) return;
    this.exitEvent = '';
    if (this.launchPhase === 'READY') return;

    // Combine keyboard controls + optional analog mouse-drag steering cleanly
    const kbPitch = (input.pitchDown ? -1 : 0) + (input.pitchUp ? 1 : 0);
    const kbBank = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    const targetPitchIn = THREE.MathUtils.clamp(kbPitch !== 0 ? kbPitch : (input.analogPitch || 0), -1, 1);
    const targetBankIn = THREE.MathUtils.clamp(kbBank !== 0 ? kbBank : (input.analogBank || 0), -1, 1);

    // Extra crisp counter-steer response when reversing an S-turn carve
    const bankFilterRate = (targetBankIn * this._inBank < 0) ? 14.5 : 11.2;
    this._inPitch += (targetPitchIn - this._inPitch) * Math.min(1, safeDt * 12.0);
    this._inBank += (targetBankIn - this._inBank) * Math.min(1, safeDt * bankFilterRate);
    this.bankInput = this._inBank;

    // PHASE 1: Authentic Squirrel Wingsuits 2-Step Power Push-Off & Forward Lean (0.38s off cliff edge!)
    if (this.launchPhase === 'SPRINT') {
      const SPRINT_DUR = 0.38;
      this.sprintT += safeDt;
      const u = THREE.MathUtils.clamp(this.sprintT / SPRINT_DUR, 0, 1);
      // Controlled knee-load + 2 tight zipped-leg bounding steps -> explosive horizontal push-off!
      const pushSpeed = THREE.MathUtils.lerp(4.5, 16.5, u * u);
      this.speed = pushSpeed;
      this.pitch = -0.18 * u; // Lean forward past point of commitment toward 45° reference point
      this.roll = this._inBank * 0.08;
      this.yaw = THREE.MathUtils.clamp(this.yaw - this._inBank * safeDt * 0.28, -0.30, 0.30);
      this.velocity.set(-Math.sin(this.yaw) * pushSpeed, 0, -Math.cos(this.yaw) * pushSpeed);
      this.position.z = course.launchPos.z + 3.2 * (1 - u * u);
      this.position.x += this.velocity.x * safeDt;
      // Subtle knee-dip crouch at start, springing up into push-off at u -> 1
      const crouch = Math.sin(u * Math.PI) * -0.18 + u * u * 0.22;
      this.position.y = course.launchPos.y + 1.05 + crouch;
      this.clearance = 60;
      this.groundClearance = 60;

      if (this.sprintT >= SPRINT_DUR) {
        // AUTHENTIC "SHALLOW-POOL DIVE" HORIZONTAL PUSH-OFF (max horizontal separation, clean 45° dive!)
        this.launchPhase = 'FREEFALL';
        this.freefallT = 0;
        this.exitEvent = 'LEAP';
        const leapFwd = 24.5;
        this.velocity.set(
          -Math.sin(this.yaw) * leapFwd,
          1.8, // Flat, horizontal shallow-pool dive trajectory out clear of the cliff face!
          -Math.cos(this.yaw) * leapFwd
        );
        this.speed = this.velocity.length();
      }
      return;
    }

    // PHASE 2: Clean 45° Shallow-Pool Dive Freefall — Arms Tucked Flush at Sides -> Press [SPACE] to Open Wings!
    if (this.launchPhase === 'FREEFALL') {
      this.freefallT += safeDt;
      // Smooth gravity acceleration building real airspeed so suit inflates cleanly on [SPACE]
      this.velocity.y -= 16.8 * safeDt;
      const fwdPush = 14.5 * safeDt;
      this.velocity.x += -Math.sin(this.yaw) * fwdPush;
      this.velocity.z += -Math.cos(this.yaw) * fwdPush;
      this.yaw = THREE.MathUtils.clamp(this.yaw - this._inBank * safeDt * 0.50, -0.60, 0.60);
      this.roll += (this._inBank * 0.34 - this.roll) * Math.min(1, safeDt * 7.0);
      this.position.addScaledVector(this.velocity, safeDt);
      this.speed = this.velocity.length();
      this.pitch = THREE.MathUtils.clamp(Math.atan2(this.velocity.y, Math.hypot(this.velocity.x, this.velocity.z)), -0.78, 0.14);
      this.clearance = 48;
      this.groundClearance = Math.max(20, this.position.y - sampleTerrainHeight(course, this.position.x, this.position.z));

      // Casual safety net: auto-inflate wings smoothly at 1.38s if player hasn't pressed SPACE!
      if (this.freefallT >= 1.38) {
        this.openWings(true);
      }
      return;
    }

    // Smooth wing inflation snap (0 -> 1 in 0.26s) once flying
    if (this.wingOpenT < 1.0) {
      this.wingOpenT = Math.min(1.0, this.wingOpenT + safeDt * 3.8);
    }

    const wantTuck = input.boost && !this.chuteOpen ? 1 : 0;
    const wantFlare = input.flare && !this.chuteOpen ? 1 : 0;
    this.tuck += (wantTuck - this.tuck) * Math.min(1, safeDt * 7.5);
    this.flare += (wantFlare - this.flare) * Math.min(1, safeDt * 9.0);

    // Parachute Canopy Flight Mode — Authentic Steerable Ram-Air Canopy for Bullseye Precision Landings!
    this.streakPopped = 0;
    if (this.chuteOpen) {
      // Smooth 1.2s ram-air opening inflation & deceleration curve
      this.chuteDeployT = Math.min(1, this.chuteDeployT + safeDt / 1.2);
      const prevRoll = this.roll;
      const prevYaw = this.yaw;
      const prevPitch = this.pitch;

      // W / Up = Front-Riser Swoop (27.5 m/s, -10.2 m/s); S / Down / SPACE = Toggle Flare Brakes (5.5 m/s, -1.7 m/s)
      const rawCanopyFlare = THREE.MathUtils.clamp((input.flare ? 1 : 0) + Math.max(0, this._inPitch), 0, 1);
      const rawCanopyDive = THREE.MathUtils.clamp(Math.max(0, -this._inPitch) * (1 - rawCanopyFlare * 0.75), 0, 1);
      this.flareActive += (rawCanopyFlare - this.flareActive) * Math.min(1, safeDt * 7.5);
      this.flareInput = this.flareActive;
      this.diveActive += (rawCanopyDive - this.diveActive) * Math.min(1, safeDt * 6.8);

      // Agile 360-degree sport ram-air canopy toggle carving (tight ~11m turning radius, zero invisible yaw wall!)
      const targetRoll = this._inBank * 0.50;
      const chuteRollRate = (targetRoll * this.roll < 0) ? 12.5 : 9.2;
      this.roll += (targetRoll - this.roll) * Math.min(1, safeDt * chuteRollRate);
      // Responsive toggle yaw: immediate turn authority + even tighter pivot radius when flaring slow onto Bullseye!
      const toggleTurnRate = (this.roll * 2.15 + this._inBank * 0.48) * (1.0 + this.flareActive * 0.35);
      this.yaw -= toggleTurnRate * safeDt;
      // Keep yaw wrapped cleanly in [-PI, PI] for smooth unrestricted 360° S-turns & 180° approach hooks
      if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
      else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
      this.rollRate = (this.roll - prevRoll) / safeDt;
      this.yawRate = -toggleTurnRate;

      // Smooth canopy pitch: slight nose-up on flare, nose-down on W front-riser swoop
      const targetPitch = -0.05 + this.flareActive * 0.16 - this.diveActive * 0.14;
      this.pitch += (targetPitch - this.pitch) * Math.min(1, safeDt * 6.0);
      this.pitchRate = (this.pitch - prevPitch) / safeDt;

      // Staged 3-phase ram-air opening decel so pilot-chute extraction stays fluid, slider snivel slows smoothly,
      // and full canopy bloom settles into 16.5 m/s cruise / 25.5 m/s W swoop / 4.8 m/s S/SPACE flare
      const targetChuteSpeed = 16.5 + this.diveActive * 9.0 - this.flareActive * 11.7;
      let speedResp;
      if (this.chuteDeployT < 0.34) {
        speedResp = 0.65; // Stage 1: pilot chute + bridle extraction (minimal drag)
      } else if (this.chuteDeployT < 0.68) {
        speedResp = 2.6;  // Stage 2: line stretch & slider snivel decel
      } else {
        speedResp = this.flareActive > 0.15 ? 4.8 : 3.8; // Stage 3: pressurized canopy flight
      }
      this.speed += (targetChuteSpeed - this.speed) * Math.min(1, safeDt * speedResp);
      this.airCushion += (0 - this.airCushion) * Math.min(1, safeDt * 5);
      this.isGrazing = false;
      this.gLoad += (1.0 - this.gLoad) * Math.min(1, safeDt * 4);

      if (this.streakTimer > 0) {
        this.streakTimer = Math.max(0, this.streakTimer - safeDt);
        if (this.streakTimer === 0) {
          this.streakCount = 0;
          this.streakCharge = 0;
        }
      }

      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);

      // Gentle ram-air sink: -5.2 m/s cruise, -9.8 m/s W front-riser swoop, -1.6 m/s S/SPACE flare touchdown!
      const targetSinkY = -5.2 - this.diveActive * 4.6 + this.flareActive * 3.6;
      const sinkResp = this.chuteDeployT < 0.34 ? 1.4 : (this.chuteDeployT < 0.68 ? 3.4 : 6.4);
      const sinkY = THREE.MathUtils.lerp(this.velocity.y, targetSinkY, Math.min(1, safeDt * sinkResp));

      this.velocity.set(
        fwdX * this.speed,
        sinkY,
        fwdZ * this.speed
      );
      const prevCanopyX = this.position.x;
      const prevCanopyZ = this.position.z;
      this.position.addScaledVector(this.velocity, safeDt);

      // Solid skyscraper/monolith/bridge deflection under canopy so pilot never passes through a glass tower!
      if (archBounds && archBounds.length > 0) {
        const cProx = evaluateProximity(course, this.position, archBounds);
        if (cProx.crashed && cProx.nearestSource !== 'GROUND' && cProx.nearestSource !== 'CLIFF') {
          this.position.x = prevCanopyX;
          this.position.z = prevCanopyZ;
          this.speed = Math.max(4.5, this.speed * 0.6);
        }
      }

      // Exact landing surface check: respect BOTH valley terrain AND the raised 42m Bullseye Landing Pad top deck!
      let surfaceY = sampleTerrainHeight(course, this.position.x, this.position.z);
      const padZ = -course.courseLength;
      const padX = course.centerX(padZ);
      const distToPadCenter = Math.hypot(this.position.x - padX, this.position.z - padZ);
      if (distToPadCenter <= 44.0) {
        // WorldBuilder places pad center at terrain(padX, padZ) + 0.8 with cylinder height 0.9 -> top deck at +1.25m
        const padTopY = sampleTerrainHeight(course, padX, padZ) + 1.32;
        if (padTopY > surfaceY) surfaceY = padTopY;
      }

      // When hanging upright under canopy, boot soles sit ~2.25m below physics.position.y -> kiss top of pad with ZERO clipping!
      const BOOT_SOLE_OFFSET = 2.30;
      this.groundClearance = Math.max(0, this.position.y - (surfaceY + BOOT_SOLE_OFFSET));
      this.clearance = this.groundClearance;
      if (this.position.y <= surfaceY + BOOT_SOLE_OFFSET) {
        this.position.y = surfaceY + BOOT_SOLE_OFFSET;
        this.velocity.set(0, 0, 0);
        this.landed = true;
      }
      return;
    }

    // Wingsuit flight mode: sync flareActive / flareInput for visuals & audio
    this.flareActive = this.flare;
    this.flareInput = this.flare;
    this.diveActive = 0;

    // Dramatic 0.8s cliff-edge jump exit: gravity plunge while ram-air wings pressurize!
    this.launchExitT += safeDt;
    const exitFrac = THREE.MathUtils.clamp(this.launchExitT / 0.8, 0, 1);
    const inflation = exitFrac * exitFrac * (3 - 2 * exitFrac); // smoothstep 0..1

    // Coordinated bank-and-carve turn mechanics
    const maxRoll = 1.08; // ~62 degrees heroic wingsuit carve bank
    const targetRoll = this._inBank * maxRoll;
    const counterSteerBoost = (targetRoll * this.roll < 0) ? 1.32 : 1.0;
    const prevRoll = this.roll;
    this.roll += (targetRoll - this.roll) * Math.min(1, safeDt * 8.6 * counterSteerBoost);
    this.rollRate = (this.roll - prevRoll) / safeDt;

    const prevYaw = this.yaw;
    const speedTurnScale = 0.84 + 0.28 * THREE.MathUtils.clamp(this.speed / 65, 0.55, 1.25);
    const yawDelta = -Math.sin(this.roll) * (1.06 + this.tuck * 0.16) * speedTurnScale * safeDt;
    // Clamp yaw so flyer doesn't accidentally loop 180 backwards out of the canyon
    this.yaw = THREE.MathUtils.clamp(this.yaw + yawDelta, -1.22, 1.22);
    this.yawRate = (this.yaw - prevYaw) / safeDt;

    // Stored kinetic energy ratio (0 at 94 MPH .. 1.0 at 168 MPH)
    this.energyRatio = THREE.MathUtils.clamp((this.speed - 42) / 33, 0, 1);

    // Pitch control with true energy-dependent climb authority & responsive SPACE flare
    const prevPitch = this.pitch;
    // Dynamic max pitch: +21 deg at 168 MPH, tapering naturally to -3 deg at low speed (prevents infinite climb!)
    const lowSpeedPitchCap = THREE.MathUtils.lerp(-0.06, 0.10, THREE.MathUtils.clamp((this.speed - 38) / 8, 0, 1));
    const maxPitch = lowSpeedPitchCap + this.energyRatio * 0.27;
    const exitDiveBias = (1 - inflation) * -0.09;
    const basePitch = -0.20 + exitDiveBias - this.tuck * 0.25 + this.flare * (0.30 + this.energyRatio * 0.18);
    const pitchRateCmd = 1.52 + (this.flare > 0.1 && this._inPitch > 0 ? this.flare * 0.48 : 0);

    if (Math.abs(this._inPitch) > 0.02) {
      this.pitch += this._inPitch * pitchRateCmd * safeDt;
      // Layer snappy SPACE flare lift cleanly when player holds SPACE alongside pitch input
      if (this.flare > 0.12 && this._inPitch >= 0 && this.pitch < basePitch) {
        this.pitch += (basePitch - this.pitch) * Math.min(1, safeDt * 3.2);
      }
    } else {
      // Crisp, immediate SPACE solo flare swoop (6.2/s); silky auto-trim back to natural glide otherwise
      const trimSpeed = this.flare > 0.12 ? 6.2 : 1.55;
      this.pitch += (basePitch - this.pitch) * Math.min(1, safeDt * trimSpeed);
    }

    // Realistic aerodynamic stall nose-over when airspeed bleeds low during a climb
    if (this.speed < 44.5 && this.pitch > -0.14) {
      const stallFactor = THREE.MathUtils.clamp((44.5 - this.speed) / 6.0, 0, 1);
      this.pitch -= stallFactor * 1.15 * safeDt;
    }

    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.80, maxPitch);
    this.pitchRate = (this.pitch - prevPitch) / safeDt;

    // True Aerodynamic Energy Transfer:
    // - Steep dives + SHIFT tuck accelerate up to 168 MPH (75.1 m/s)
    // - Chaining ring boosts + <6m proximity draft unlocks a brief pro overboost for Gold Medal runs!
    // - Pulling up / flaring trades stored kinetic energy authentically into a ~2s swoop arc (no infinite hover!)
    const diveFactor = -Math.sin(this.pitch); // positive when diving, negative when climbing
    const gravityAccel = diveFactor >= 0 ? diveFactor * 41.0 : diveFactor * 48.0;
    const climbThrustTaper = THREE.MathUtils.clamp(1 - Math.max(0, this.pitch + 0.04) * 3.8, 0.05, 1.0);
    const tuckThrust = this.tuck * 21.0 + ringBonusBoost * 26.0;
    const proxDraftBoost = this.airCushion * 5.2; // exhilarating Venturi speed rush near rock/glass!
    const exitSurge = (1 - inflation) * 28.0;     // punchy cliff-exit drop acceleration
    const flareDrag = this.flare * (8.5 + this.energyRatio * 6.2);
    const bankDrag = Math.abs(Math.sin(this.roll)) * 3.2;
    const dragCoeff = 0.00405 - this.tuck * 0.00058; // tucked silhouette cuts parasitic drag
    const airDrag = dragCoeff * this.speed * this.speed;

    const maxSpeed = 75.5 + ringBonusBoost * 4.5 + this.airCushion * 2.5;
    this.speed += (gravityAccel + tuckThrust + proxDraftBoost + exitSurge - flareDrag - bankDrag - airDrag + 12.2 * climbThrustTaper) * safeDt;
    this.speed = THREE.MathUtils.clamp(this.speed, 38, maxSpeed); // 85..169 MPH standard, up to ~179 MPH on ring+prox chain!

    // Forward vector + Energy-to-Lift Swoop Conversion
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const fwdX = -Math.sin(this.yaw) * cp;
    const fwdY = sp;
    const fwdZ = -Math.cos(this.yaw) * cp;

    const liftLossFromBank = Math.abs(Math.sin(this.roll)) * 3.4;
    const pullUpIntent = THREE.MathUtils.clamp((this.pitch + 0.10) / 0.36, 0, 1);
    // Energy swoop lift scales tightly with stored excess energy so low-speed stalls sink authentically
    const energySwoopLift = (this.flare * 7.2 + pullUpIntent * 7.6) * (0.12 + this.energyRatio * 1.15);
    const exitPlungeDrop = (1 - inflation) * 13.5;
    const baseSink = 4.4 + this.tuck * 3.1 + liftLossFromBank + exitPlungeDrop;

    const vy = fwdY * this.speed + energySwoopLift - baseSink;

    this.velocity.set(
      fwdX * this.speed,
      vy,
      fwdZ * this.speed
    );
    this.position.addScaledVector(this.velocity, safeDt);

    // Track perceived aerodynamic G-load for camera & flight feel
    const centripetalG = (Math.abs(this.yawRate) * this.speed) / 9.81 * 0.45;
    const pullG = Math.max(-0.5, (this.pitchRate * this.speed) / 9.81 * 0.22);
    const targetG = THREE.MathUtils.clamp(1.0 + centripetalG + pullG, 0.55, 2.8);
    this.gLoad += (targetG - this.gLoad) * Math.min(1, safeDt * 8.0);

    // Keep within outer world corridor softly
    const cx = course.centerX(this.position.z);
    if (Math.abs(this.position.x - cx) > 360) {
      this.position.x = cx + Math.sign(this.position.x - cx) * 360;
    }

    // Track true low-altitude grazing state for FX/HUD only (NO auto-leveling or trampoline bounce!)
    const postGroundY = sampleTerrainHeight(course, this.position.x, this.position.z);
    const postGroundClear = this.position.y - postGroundY;
    this.isGrazing = postGroundClear >= 1.8 && postGroundClear <= 5.0;

    // Track top speed (m/s -> MPH = * 2.23694)
    const mph = this.speed * 2.23694;
    if (mph > this.topSpeedMph) this.topSpeedMph = mph;

    // Real-time proximity evaluation against cliffs, arches, skyscrapers, monoliths & valley floor
    const prox = evaluateProximity(course, this.position, archBounds);
    let effectiveClearance = prox.clearance;
    let effectiveSource = prox.nearestSource;

    // Automatic thrilling ARCH / BRIDGE PROXIMITY SURGE (2.6x–2.9x!) when threading through a stone arch or steel bridge!
    if (!prox.crashed && archBounds && archBounds.length > 0) {
      for (let i = 0; i < archBounds.length; i++) {
        const a = archBounds[i];
        if (!a || a.type === 'tower' || a.type === 'monolith') continue;
        const dz = Math.abs(this.position.z - a.z);
        if (dz < (a.thickness || 14) * 0.9 + 20) {
          const dx = this.position.x - a.x;
          const dy = this.position.y - a.centerY;
          const rx = Math.max(10, (a.spanHalfWidth || 40) - (a.thickness || 14) * 0.4);
          const ry = Math.max(10, (a.archHeight || 34) - (a.thickness || 14) * 0.4);
          const normDist = Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
          if (normDist < 1.04 && dy > -ry * 1.1) {
            const zProximity = THREE.MathUtils.clamp(dz / ((a.thickness || 14) * 0.9 + 20), 0, 1);
            const archSurgeClear = 3.8 + zProximity * 3.0; // 3.8m at exact arch/bridge plane -> 2.7x–2.9x!
            if (archSurgeClear < effectiveClearance) {
              effectiveClearance = archSurgeClear;
              effectiveSource = a.isBridge ? 'BRIDGE' : 'ARCH';
            }
          }
        }
      }
    }

    // Subtle horizontal cliff air-cushion nudge (2.2m–4.5m) so tight wall carves feel heroic
    if (!prox.crashed && prox.nearestSource === 'CLIFF' && prox.clearance >= 2.1 && prox.clearance <= 4.5) {
      const hLeft = sampleTerrainHeight(course, this.position.x - 4.0, this.position.z);
      const hRight = sampleTerrainHeight(course, this.position.x + 4.0, this.position.z);
      const pushDir = hLeft > hRight ? 1 : (hRight > hLeft ? -1 : 0);
      if (pushDir !== 0) {
        const wallCushion = THREE.MathUtils.clamp((4.5 - prox.clearance) / 2.4, 0, 1);
        this.position.x += pushDir * wallCushion * 2.6 * safeDt;
      }
    }

    this.clearance = effectiveClearance;
    this.groundClearance = prox.groundClearance;
    this.nearestSource = effectiveSource;

    if (prox.crashed) {
      this.crashed = true;
      const src = prox.nearestSource || '';
      if (src === 'BRIDGE') {
        this.crashReason = 'CLIPPED THE STEEL BRIDGE';
      } else if (src === 'ARCH') {
        this.crashReason = 'CLIPPED THE STONE ARCH';
      } else if (src === 'SKYSCRAPER' || src === 'CAYAN TOWER' || src === 'BURJ KHALIFA') {
        this.crashReason = 'CLIPPED THE SKYSCRAPER';
      } else if (src === 'MONOLITH') {
        this.crashReason = 'CLIPPED DESERT MONOLITH';
      } else if (prox.groundClearance < 2.2) {
        this.crashReason = 'GROUND IMPACT';
      } else {
        this.crashReason = 'TOO CLOSE TO THE CLIFF WALL';
      }
      return;
    }

    // Generous, thrilling <6m proximity air-cushion sensation (PROXIMITY 2.5x–3.0x!)
    const cushionTarget = this.clearance < 6.5
      ? THREE.MathUtils.clamp((6.5 - this.clearance) / 4.2, 0, 1)
      : 0;
    this.airCushion += (cushionTarget - this.airCushion) * Math.min(1, safeDt * 10);

    if (this.clearance < 16.0) {
      const closeness = THREE.MathUtils.clamp((16.0 - this.clearance) / 12.2, 0, 1);
      const targetMult = this.clearance <= 6.5
        ? 2.45 + THREE.MathUtils.clamp((6.5 - this.clearance) / 4.1, 0, 1) * 0.55
        : 1.0 + closeness * 1.45;
      if (this.clearance <= 6.5) {
        this._proxHoldTimer = 0.65;
      }
      this.proximityMult += (targetMult - this.proximityMult) * Math.min(1, safeDt * 10);
      this.proximityHeat += (closeness - this.proximityHeat) * Math.min(1, safeDt * 11);
      const streakBonusMul = 1 + this.streakCount * 0.25;
      this.proximityScore += this.proximityMult * 185 * streakBonusMul * safeDt;
      if (this.proximityMult > this.maxProximity) {
        this.maxProximity = this.proximityMult;
      }

    } else {
      if (this._proxHoldTimer > 0) {
        this._proxHoldTimer = Math.max(0, this._proxHoldTimer - safeDt);
      } else {
        this.proximityMult += (1.0 - this.proximityMult) * Math.min(1, safeDt * 3.8);
      }
      this.proximityHeat += (0 - this.proximityHeat) * Math.min(1, safeDt * 4.8);
    }

    // Proximity Combo Streak engine: skimming <=13.5m of cliffs/arches/bridges/towers builds a tier
    // every ~0.85s (x1 up to x10), refreshes the 3.6s streak timer cleanly, and awards +500 * streak points!
    if (this.clearance <= 13.5) {
      this.streakTimer = 3.6;
      const closeNorm = THREE.MathUtils.clamp((13.5 - this.clearance) / 7.5, 0, 1);
      const chargeRate = 1.06 + closeNorm * 0.28; // ~0.85s/tier average (0.75s close .. 0.94s outer edge)
      this.streakCharge += safeDt * chargeRate;
      if (this.streakCharge >= 1.0) {
        this.streakCharge -= 1.0;
        this.streakCount = Math.min(10, this.streakCount + 1);
        if (this.streakCount > this.bestStreak) this.bestStreak = this.streakCount;
        this.proximityScore += this.streakCount * 500;
        this.streakPopped = this.streakCount;
      }
    } else if (this.streakTimer > 0) {
      this.streakTimer = Math.max(0, this.streakTimer - safeDt);
      if (this.streakTimer === 0) {
        this.streakCount = 0;
        this.streakCharge = 0;
      }
    }
  }

  getSpeedMph() {
    return this.speed * 2.23694;
  }
}

