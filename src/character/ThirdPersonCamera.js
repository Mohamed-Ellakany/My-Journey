import * as THREE from 'three';
import gsap from 'gsap';

// Matched directly to the user's reference laptop framing:
// gentle ~6.2° elevated angle behind the centered character so you see the top of the bed,
// full character down to sneakers, most of the developer desk (including laptop), signpost, road & horizon.
const DEFAULT_PITCH = 0.115;
const PIVOT_HEIGHT = 1.62;
const LOOK_AHEAD_DIST = 1.15;
const LOOK_HEIGHT_OFFSET = -0.07; // lookAt.y = groundY + 1.55

export class ThirdPersonCamera {
  constructor(camera, terrainSampler) {
    this.camera = camera;
    this.sampler = terrainSampler;

    this.mode = 'hero'; // 'hero' | 'gameplay' | 'transition' | 'focus'
    this.focusState = null;
    this.manualLookCooldown = 0;
    this.yaw = 0; // Always centered (character in exact horizontal center of screen)
    this.pitch = DEFAULT_PITCH;
    this.distance = this.getDefaultDistance();

    const hero = this.getHeroFrame();
    this.currentLookAt = hero.look.clone();
    this.currentPos = hero.pos.clone();

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);

    this.lastAspectFactor = this.getAspectFactor();
    window.addEventListener('resize', () => this.handleResize());
  }

  /**
   * 0 on wide laptops/desktops (aspect >= 1.45), ~0.71 on portrait tablets (0.75),
   * and 1.0 on portrait phones (aspect <= 0.46).
   */
  getAspectFactor() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return THREE.MathUtils.clamp((1.45 - aspect) / (1.45 - 0.46), 0, 1);
  }

  /**
   * Scales pullback distance smoothly (6.5m laptop -> ~8.45m tablet -> 9.25m phone)
   * paired with Engine.updateCameraFov (48° -> 84°) so all screens keep the same
   * camera angle, centered character, and wide view showing most of the developer desk.
   */
  getDefaultDistance() {
    return THREE.MathUtils.lerp(6.5, 9.25, this.getAspectFactor());
  }

  getHeroFrame() {
    const t = this.getAspectFactor();
    return {
      pos: new THREE.Vector3(
        THREE.MathUtils.lerp(-0.75, -0.45, t),
        THREE.MathUtils.lerp(2.1, 2.35, t),
        THREE.MathUtils.lerp(6.15, 9.2, t)
      ),
      look: new THREE.Vector3(
        THREE.MathUtils.lerp(0.4, 0.0, t),
        THREE.MathUtils.lerp(1.55, 1.6, t),
        -22
      )
    };
  }

  computeGameplayFrame(px, groundY, pz) {
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);

    const pivot = new THREE.Vector3(px, groundY + PIVOT_HEIGHT, pz);
    const pos = this.computeOrbitPosition(pivot);
    const look = new THREE.Vector3(
      pivot.x + fwdX * LOOK_AHEAD_DIST,
      pivot.y + LOOK_HEIGHT_OFFSET,
      pivot.z + fwdZ * LOOK_AHEAD_DIST
    );
    return { pos, look };
  }

  handleResize() {
    const nextT = this.getAspectFactor();
    if (Math.abs(nextT - this.lastAspectFactor) > 0.03) {
      const prevDefault = THREE.MathUtils.lerp(6.5, 9.25, this.lastAspectFactor);
      const nextDefault = THREE.MathUtils.lerp(6.5, 9.25, nextT);
      const zoomOffset = this.distance - prevDefault;
      this.distance = THREE.MathUtils.clamp(nextDefault + zoomOffset, 4.4, 11.2);
      this.lastAspectFactor = nextT;
    }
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

    this.yaw = 0;
    this.pitch = DEFAULT_PITCH;
    this.distance = this.getDefaultDistance();
    this.lastAspectFactor = this.getAspectFactor();

    this.currentPos.copy(this.camera.position);

    const { charYaw = Math.PI, onWakeStart, wakeDuration = 0, onWaveStart, waveDuration = 0 } = introOptions;
    const endZ = onWakeStart && wakeDuration > 0.2 ? playerPos.z - 1.05 : playerPos.z;
    const endGroundY = this.sampler.getHeightAt(playerPos.x, endZ);
    const { pos: desired, look: targetLook } = this.computeGameplayFrame(playerPos.x, endGroundY, endZ);

    const groundY = this.sampler.getHeightAt(playerPos.x, playerPos.z);

    if ((onWakeStart && wakeDuration > 0.2) || (onWaveStart && waveDuration > 0.2)) {
      const frontX = Math.sin(charYaw);
      const frontZ = Math.cos(charYaw);
      const rightX = Math.cos(charYaw);
      const rightZ = -Math.sin(charYaw);

      const closeLook = new THREE.Vector3(playerPos.x, groundY + 0.96, playerPos.z + (onWakeStart ? 0.35 : 0));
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
        tl.to(this.currentLookAt, { x: playerPos.x, y: groundY + 1.28, z: endZ, duration: Math.min(wakeDuration, 3.6), ease: 'sine.inOut' }, cursor);
        cursor += Math.min(wakeDuration, 3.6);
      }

      // 3. Wave / Beckoning greeting
      if (onWaveStart && waveDuration > 0.2) {
        const holdTime = THREE.MathUtils.clamp(waveDuration * 0.8, 1.4, 2.2);
        tl.call(() => onWaveStart(), null, Math.max(0.7, cursor - 0.12));
        tl.to(
          this.currentPos,
          {
            x: wavePos.x - rightX * 0.28,
            y: wavePos.y + 0.04,
            z: wavePos.z - rightZ * 0.28,
            duration: holdTime,
            ease: 'sine.inOut'
          },
          cursor
        );
        cursor += holdTime;
      }

      // 4. Sweep behind the centered character into balanced reference framing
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
    this.pitch = DEFAULT_PITCH;
    this.distance = this.getDefaultDistance();
    this.currentPos.copy(this.camera.position);
    const { pos: heroPos, look: heroLook } = this.getHeroFrame();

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

    const groundAtCam = this.sampler.getHeightAt(camX, camZ);
    camY = Math.max(camY, groundAtCam + 0.82);

    return new THREE.Vector3(camX, camY, camZ);
  }

  update(delta, playerPos, playerVelocity, inputManager) {
    if (this.mode === 'hero') {
      const t = performance.now() * 0.00045;
      const { pos: heroPos, look: heroLook } = this.getHeroFrame();
      this.camera.position.set(
        heroPos.x + Math.sin(t) * 0.14,
        heroPos.y + Math.cos(t * 1.2) * 0.05,
        heroPos.z
      );
      this.camera.lookAt(heroLook.x, heroLook.y, heroLook.z);
      return;
    }

    if (this.mode === 'transition') {
      return;
    }

    const deltas = inputManager.consumeCameraDeltas();

    if (this.mode === 'focus' && this.focusState) {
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
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltas.lookY * 0.0045, -0.15, 0.78);
    this.distance = THREE.MathUtils.clamp(this.distance + deltas.zoom, 4.4, 11.2);

    // Subtle Smooth Auto-Follow: gently swings camera behind movement direction when not dragging
    if (playerVelocity && this.manualLookCooldown <= 0) {
      const hSpeed = Math.hypot(playerVelocity.x, playerVelocity.z);
      if (hSpeed > 0.8) {
        const targetYaw = Math.atan2(-playerVelocity.x, -playerVelocity.z);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const followStrength = THREE.MathUtils.clamp(hSpeed / 6.0, 0.25, 1.0) * 1.45;
        this.yaw += diff * (1 - Math.exp(-followStrength * delta));
      }
    }

    const { pos: desiredPos, look: targetLook } = this.computeGameplayFrame(
      playerPos.x,
      playerPos.y,
      playerPos.z
    );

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
    const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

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
