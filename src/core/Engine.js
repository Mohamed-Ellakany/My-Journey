import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export class Engine {
  constructor(container) {
    this.container = container;
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#0e1626', 0.0052);

    this.camera = new THREE.PerspectiveCamera(48, this.width / this.height, 0.15, 420);
    this.camera.position.set(0, 2.3, 6.8);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.appendChild(this.renderer.domElement);

    // Subtle procedural environment reflection map for puddles and glass
    this.setupEnvironmentMap();

    // Post-processing at native HiDPI resolution for sharp, crisp image
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    const renderTarget = new THREE.WebGLRenderTarget(
      Math.floor(this.width * pixelRatio),
      Math.floor(this.height * pixelRatio),
      {
        type: THREE.HalfFloatType,
        samples: 4
      }
    );
    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.08, // crisp minimal bloom so character & edges stay razor sharp
      0.16,
      1.25
    );
    this.outputPass = new OutputPass();

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.updateCallbacks = [];
    this.isRunning = false;

    window.addEventListener('resize', () => this.onResize());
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
    this.scene.environmentIntensity = 0.3;
    pmrem.dispose();
  }

  setAtmosphere(dayFactor, winterFactor = 0) {
    // Subtle sun halo bloom without softening the character or scene details
    this.bloomPass.strength = THREE.MathUtils.lerp(0.08, THREE.MathUtils.lerp(0.11, 0.07, winterFactor), dayFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.32, 0.44, dayFactor);
  }

  onUpdate(fn) {
    this.updateCallbacks.push(fn);
  }

  onResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(pixelRatio);
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.bloomPass.setSize(this.width, this.height);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clock.start();

    const tick = () => {
      if (!this.isRunning) return;
      requestAnimationFrame(tick);

      const delta = Math.min(this.clock.getDelta(), 0.05);
      this.elapsed += delta;

      for (const cb of this.updateCallbacks) {
        cb(delta, this.elapsed);
      }

      this.composer.render();
    };

    requestAnimationFrame(tick);
  }
}
