import * as THREE from 'three';

export class Engine {
  constructor(container) {
    this.container = container;
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // Only treat real touch screens as mobile; cap desktop DPR at 1.5 so Chrome stays silky smooth on HiDPI displays
    const isCoarseTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.baseMaxDpr = isCoarseTouch ? 1.5 : 1.5;
    this.minDprScale = isCoarseTouch ? 0.72 : 0.75;
    this.dprScale = 1.0;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#0e1626', 0.0052);

    this.camera = new THREE.PerspectiveCamera(48, this.width / this.height, 0.25, 400);
    this.camera.position.set(0, 1.85, 6.8);
    this.updateCameraFov();

    // Hardware MSAA always ON + native HiDPI backbuffer for razor-sharp buildings & character edges
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(this.getTargetPixelRatio());
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.appendChild(this.renderer.domElement);

    // Subtle procedural environment reflection map for puddles and glass
    this.setupEnvironmentMap();

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.updateCallbacks = [];
    this.isRunning = false;

    this.fpsSampleTime = 0;
    this.fpsSampleFrames = 0;
    this.warmupElapsed = 0;

    window.addEventListener('resize', () => this.onResize());

    // Save battery & avoid phone heating: stop rendering while the tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause('hidden-tab');
      else this.resume('hidden-tab');
    });
  }

  getTargetPixelRatio() {
    const raw = Math.min(window.devicePixelRatio || 1, this.baseMaxDpr);
    return Math.max(1.0, Math.round(raw * this.dprScale * 100) / 100);
  }

  applyPixelRatio() {
    const next = this.getTargetPixelRatio();
    if (Math.abs(this.renderer.getPixelRatio() - next) > 0.02) {
      this.renderer.setPixelRatio(next);
      this.renderer.setSize(this.width, this.height);
    }
  }

  setupEnvironmentMap() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#0f1f44');

    const topLight = new THREE.Mesh(
      new THREE.SphereGeometry(18, 12, 8),
      new THREE.MeshBasicMaterial({ color: '#9ebcff', side: THREE.BackSide })
    );
    envScene.add(topLight);

    const warmStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 8),
      new THREE.MeshBasicMaterial({ color: '#ffb347', side: THREE.DoubleSide })
    );
    warmStrip.position.set(0, 6, -12);
    envScene.add(warmStrip);

    const rt = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = rt.texture;
    this.scene.environmentIntensity = 0.26;
    pmrem.dispose();
  }

  setAtmosphere(dayFactor, winterFactor = 0) {
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.26, 0.36, dayFactor);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(
      1.06,
      THREE.MathUtils.lerp(1.1, 1.04, winterFactor),
      dayFactor
    );
  }

  onUpdate(fn) {
    this.updateCallbacks.push(fn);
  }

  updateCameraFov() {
    const aspect = this.width / Math.max(1, this.height);
    // Proportional FOV scaling across Laptop (>=1.45) -> Tablet (~0.75) -> Phone (~0.46)
    // so character stays centered and most of the developer desk + signpost stay in frame
    const t = THREE.MathUtils.clamp((1.45 - aspect) / (1.45 - 0.46), 0, 1);
    const targetFov = THREE.MathUtils.lerp(48, 84, t);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
    }
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  onResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.updateCameraFov();

    this.renderer.setPixelRatio(this.getTargetPixelRatio());
    this.renderer.setSize(this.width, this.height);
  }

  updateAdaptiveQuality(rawDelta) {
    if (rawDelta <= 0 || rawDelta > 0.25) return;
    this.warmupElapsed += rawDelta;
    if (this.warmupElapsed < 4.0) return;

    this.fpsSampleTime += rawDelta;
    this.fpsSampleFrames += 1;

    // Never thrash pixelRatio back and forth during normal frame dips; only step down once if genuinely slow (< 30 FPS)
    if (this.fpsSampleTime >= 2.0) {
      const avgFps = this.fpsSampleFrames / this.fpsSampleTime;
      this.fpsSampleTime = 0;
      this.fpsSampleFrames = 0;

      if (avgFps < 30 && this.dprScale > this.minDprScale) {
        this.dprScale = Math.max(this.minDprScale, this.dprScale - 0.15);
        this.applyPixelRatio();
      }
    }
  }

  start() {
    if (this.isRunning) return;
    if (this.pauseReasons?.size) {
      this.wasRunningBeforePause = true;
      return;
    }
    this.isRunning = true;
    this.clock.start();

    const tick = () => {
      if (!this.isRunning) return;
      requestAnimationFrame(tick);

      const rawDelta = this.clock.getDelta();
      const delta = Math.min(rawDelta, 0.05);
      this.elapsed += delta;

      this.updateAdaptiveQuality(rawDelta);

      for (const cb of this.updateCallbacks) {
        cb(delta, this.elapsed);
      }

      this.renderer.render(this.scene, this.camera);
    };

    requestAnimationFrame(tick);
  }

  stop() {
    this.isRunning = false;
  }

  pause(reason = 'manual') {
    if (!this.pauseReasons) this.pauseReasons = new Set();
    this.pauseReasons.add(reason);
    if (this.isRunning) {
      this.wasRunningBeforePause = true;
      this.stop();
    }
  }

  resume(reason = 'manual') {
    if (!this.pauseReasons) return;
    this.pauseReasons.delete(reason);
    if (this.pauseReasons.size === 0 && this.wasRunningBeforePause) {
      this.wasRunningBeforePause = false;
      this.start();
    }
  }
}
