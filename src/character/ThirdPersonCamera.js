import * as THREE from 'three';
import gsap from 'gsap';

export class ThirdPersonCamera {
  constructor(camera, terrainSampler) {
    this.camera = camera;
    this.sampler = terrainSampler;

    this.mode = 'hero'; // 'hero' | 'gameplay' | 'transition' | 'focus'
    this.focusState = null;
    this.manualLookCooldown = 0;
    this.yaw = 0; // 0 looks down -Z
    this.pitch = 0.24;
    this.distance = 6.2;

    this.currentLookAt = new THREE.Vector3(0, 1.45, -14);
    this.currentPos = new THREE.Vector3(-0.7, 2.15, 6.2);

    // Initialize in Hero composition matching Image 2
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }

  enterGameplay(playerPos, onComplete, introOptions = {}) {
    if (this.mode === 'gameplay') {
      if (onComplete) onComplete();
      return;
    }
    if (this.activeTl) {
      this.activeTl.kill();
      this.activeTl = null;
    }
    gsap.killTweensOf([this.currentPos, this.currentLookAt]);
    this.mode = 'transition';

    // Sync starting camera position from the active hero camera frame
    this.currentPos.copy(this.camera.position);

    const groundY = this.sampler.getHeightAt(playerPos.x, playerPos.z);
    const targetLook = new THREE.Vector3(playerPos.x, groundY + 1.35, playerPos.z);
    const desired = this.computeOrbitPosition(targetLook);
    const { charYaw = Math.PI, onWakeStart, wakeDuration = 0, onWaveStart, waveDuration = 0 } = introOptions;

    if ((onWakeStart && wakeDuration > 0.2) || (onWaveStart && waveDuration > 0.2)) {
      // Character local forward is +Z rotated by charYaw
      const frontX = Math.sin(charYaw);
      const frontZ = Math.cos(charYaw);
      const rightX = Math.cos(charYaw);
      const rightZ = -Math.sin(charYaw);

      const closeLook = new THREE.Vector3(playerPos.x, groundY + 0.92, playerPos.z + (onWakeStart ? 0.35 : 0));
      const closePos = new THREE.Vector3(
        playerPos.x + frontX * (onWakeStart ? 3.25 : 2.65) + rightX * (onWakeStart ? 1.15 : 0.28),
        groundY + (onWakeStart ? 1.28 : 1.38),
        playerPos.z + frontZ * (onWakeStart ? 3.25 : 2.65) + rightZ * (onWakeStart ? 1.15 : 0.28)
      );
      const closeGround = this.sampler.getHeightAt(closePos.x, closePos.z);
      closePos.y = Math.max(closePos.y, closeGround + 0.65);

      const wavePos = new THREE.Vector3(
        playerPos.x + frontX * 2.65 + rightX * 0.28,
        groundY + 1.38,
        playerPos.z + frontZ * 2.65 + rightZ * 0.28
      );
      wavePos.y = Math.max(wavePos.y, this.sampler.getHeightAt(wavePos.x, wavePos.z) + 0.65);

      const tl = gsap.timeline({
        onUpdate: () => {
          this.camera.position.copy(this.currentPos);
          this.camera.lookAt(this.currentLookAt);
        },
        onComplete: () => {
          this.activeTl = null;
          this.mode = 'gameplay';
          if (onComplete) onComplete();
        }
      });
      this.activeTl = tl;

      // 1. Glide in toward bed / front of character
      tl.to(this.currentPos, { x: closePos.x, y: closePos.y, z: closePos.z, duration: 1.0, ease: 'power3.inOut' }, 0);
      tl.to(this.currentLookAt, { x: closeLook.x, y: closeLook.y, z: closeLook.z, duration: 1.0, ease: 'power3.inOut' }, 0);

      let cursor = 1.0;

      // 2. Get up from bed (StandUp)
      if (onWakeStart && wakeDuration > 0.2) {
        tl.call(() => onWakeStart(), null, 0.72);
        tl.to(this.currentPos, { x: wavePos.x, y: wavePos.y, z: wavePos.z, duration: Math.min(wakeDuration, 3.6), ease: 'sine.inOut' }, cursor);
        tl.to(this.currentLookAt, { x: playerPos.x, y: groundY + 1.24, z: playerPos.z, duration: Math.min(wakeDuration, 3.6), ease: 'sine.inOut' }, cursor);
        cursor += Math.min(wakeDuration, 3.6);
      }

      // 3. Wave / Beckoning greeting
      if (onWaveStart && waveDuration > 0.2) {
        const holdTime = THREE.MathUtils.clamp(waveDuration * 0.8, 1.4, 2.2);
        tl.call(() => onWaveStart(), null, Math.max(0.7, cursor - 0.12));
        tl.to(this.currentPos, {
          x: wavePos.x - rightX * 0.28,
          y: wavePos.y + 0.04,
          z: wavePos.z - rightZ * 0.28,
          duration: holdTime,
          ease: 'sine.inOut'
        }, cursor);
        cursor += holdTime;
      }

      // 4. Sweep back out behind the character into third-person gameplay
      tl.to(this.currentPos, { x: desired.x, y: desired.y, z: desired.z, duration: 1.3, ease: 'power3.inOut' }, cursor);
      tl.to(this.currentLookAt, { x: targetLook.x, y: targetLook.y, z: targetLook.z, duration: 1.3, ease: 'power3.inOut' }, cursor);
      return;
    }

    gsap.to(this.currentPos, {
      x: desired.x,
      y: desired.y,
      z: desired.z,
      duration: 1.35,
      ease: 'power3.inOut'
    });

    gsap.to(this.currentLookAt, {
      x: targetLook.x,
      y: targetLook.y,
      z: targetLook.z,
      duration: 1.35,
      ease: 'power3.inOut',
      onUpdate: () => {
        this.camera.position.copy(this.currentPos);
        this.camera.lookAt(this.currentLookAt);
      },
      onComplete: () => {
        this.mode = 'gameplay';
        if (onComplete) onComplete();
      }
    });
  }

  returnToHero(onComplete) {
    if (this.activeTl) {
      this.activeTl.kill();
      this.activeTl = null;
    }
    gsap.killTweensOf([this.currentPos, this.currentLookAt]);
    this.mode = 'transition';
    this.yaw = 0;
    this.pitch = 0.24;
    this.distance = 6.2;
    this.currentPos.copy(this.camera.position);
    const heroPos = new THREE.Vector3(-0.75, 2.1, 6.15);
    const heroLook = new THREE.Vector3(0.4, 1.55, -22);

    gsap.to(this.currentPos, {
      x: heroPos.x,
      y: heroPos.y,
      z: heroPos.z,
      duration: 1.05,
      ease: 'power3.inOut'
    });
    gsap.to(this.currentLookAt, {
      x: heroLook.x,
      y: heroLook.y,
      z: heroLook.z,
      duration: 1.05,
      ease: 'power3.inOut',
      onUpdate: () => {
        this.camera.position.copy(this.currentPos);
        this.camera.lookAt(this.currentLookAt);
      },
      onComplete: () => {
        this.mode = 'hero';
        if (onComplete) onComplete();
      }
    });
  }

  computeOrbitPosition(target) {
    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance;

    const camX = target.x + Math.sin(this.yaw) * horizDist;
    const camZ = target.z + Math.cos(this.yaw) * horizDist;
    let camY = target.y + vertDist;

    // Prevent camera from dipping below terrain
    const groundAtCam = this.sampler.getHeightAt(camX, camZ);
    camY = Math.max(camY, groundAtCam + 0.65);

    return new THREE.Vector3(camX, camY, camZ);
  }

  update(delta, playerPos, playerVelocity, inputManager) {
    if (this.mode === 'hero') {
      // Gentle subtle breathing camera float in Hero screen
      const t = performance.now() * 0.00045;
      this.camera.position.set(
        -0.75 + Math.sin(t) * 0.14,
        2.1 + Math.cos(t * 1.2) * 0.06,
        6.15
      );
      this.camera.lookAt(0.4, 1.55, -22);
      return;
    }

    if (this.mode === 'transition') {
      return;
    }

    const deltas = inputManager.consumeCameraDeltas();

    if (this.mode === 'focus' && this.focusState) {
      // Gentle over-the-shoulder breathing drift looking past the character's back toward the laptop
      const t = performance.now() * 0.00075;
      const { basePos, baseLook } = this.focusState;
      const desiredFocusPos = new THREE.Vector3(
        basePos.x + Math.sin(t) * 0.08,
        basePos.y + Math.cos(t * 1.2) * 0.04,
        basePos.z
      );
      const posLerp = 1 - Math.exp(-4.5 * delta);
      const lookLerp = 1 - Math.exp(-5.5 * delta);
      this.currentPos.lerp(desiredFocusPos, posLerp);
      this.currentLookAt.lerp(baseLook, lookLerp);
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    const isManualLook = Math.abs(deltas.lookX) > 0.01 || Math.abs(deltas.lookY) > 0.01;
    if (isManualLook) {
      this.manualLookCooldown = 1.6;
    } else if (this.manualLookCooldown > 0) {
      this.manualLookCooldown = Math.max(0, this.manualLookCooldown - delta);
    }

    this.yaw -= deltas.lookX * 0.0055;
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltas.lookY * 0.0045, 0.06, 0.92);
    this.distance = THREE.MathUtils.clamp(this.distance + deltas.zoom, 3.6, 11.5);

    // Subtle Smooth Auto-Follow: gently swings camera behind movement direction when not dragging
    if (playerVelocity && this.manualLookCooldown <= 0) {
      const hSpeed = Math.hypot(playerVelocity.x, playerVelocity.z);
      if (hSpeed > 0.8) {
        const targetYaw = Math.atan2(-playerVelocity.x, -playerVelocity.z);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        // Very gentle steering so walking left/right feels silky and natural without fighting you
        const followStrength = THREE.MathUtils.clamp(hSpeed / 6.0, 0.25, 1.0) * 1.45;
        this.yaw += diff * (1 - Math.exp(-followStrength * delta));
      }
    }

    const targetLook = new THREE.Vector3(playerPos.x, playerPos.y + 1.38, playerPos.z);
    const desiredPos = this.computeOrbitPosition(targetLook);

    const posLerp = 1 - Math.exp(-9.5 * delta);
    const lookLerp = 1 - Math.exp(-12.0 * delta);

    this.currentPos.lerp(desiredPos, posLerp);
    this.currentLookAt.lerp(targetLook, lookLerp);

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }

  enterFocusMode(seatInfo) {
    if (!seatInfo) return;
    const chairPos = seatInfo.seatPos;
    const yaw = seatInfo.seatYaw;
    // Character sits facing +forward (sin(yaw), 0, cos(yaw)); camera goes BEHIND his back!
    const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

    // Frame character cleanly on the left with full head clearance & zoomed laptop popup on the right
    const basePos = chairPos
      .clone()
      .addScaledVector(forward, -3.2)
      .addScaledVector(right, -0.42);
    basePos.y = Math.max(
      chairPos.y + 1.98,
      this.sampler.getHeightAt(basePos.x, basePos.z) + 0.85
    );

    const baseLook = chairPos
      .clone()
      .addScaledVector(forward, 1.15)
      .addScaledVector(right, 0.36);
    baseLook.y = chairPos.y + 1.18;

    this.focusState = { basePos, baseLook };
    this.mode = 'focus';
  }

  exitFocusMode() {
    if (this.mode !== 'focus') return;
    this.focusState = null;
    this.mode = 'gameplay';
  }

  getYaw() {
    return this.yaw;
  }
}
