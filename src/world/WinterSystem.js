import * as THREE from 'three';

export class WinterSystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.winterFactor = 0;
    this.boxWidth = 62;
    this.boxHeight = 30;
    this.boxDepth = 74;

    this.createSnowParticles();
  }

  createSnowParticles() {
    const count = 1800;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * this.boxWidth;
      positions[i * 3 + 1] = Math.random() * this.boxHeight;
      positions[i * 3 + 2] = (Math.random() - 0.5) * this.boxDepth;

      speeds[i] = 1.6 + Math.random() * 2.4;
      sizes[i] = 1.6 + Math.random() * 2.8;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.uniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color('#eef6ff') },
      uBoxHeight: { value: this.boxHeight },
      uCenterZ: { value: 0 }
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: this.uniforms,
      vertexShader: `
        attribute float aSpeed;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uBoxHeight;
        uniform float uCenterZ;
        varying float vAlpha;

        void main() {
          vec3 p = position;

          // Continuous vertical fall with wrapping inside snow volume
          p.y = mod(p.y - uTime * aSpeed, uBoxHeight);

          // Gentle winter breeze sway
          p.x += sin(uTime * 0.75 + aPhase) * 1.15 + sin(uTime * 0.25 + p.y * 0.15) * 0.75;
          p.z += cos(uTime * 0.55 + aPhase * 1.3) * 0.85 + uCenterZ;

          // Soft fade near ground and top edge
          vAlpha = smoothstep(0.0, 2.2, p.y) * smoothstep(uBoxHeight, uBoxHeight - 3.5, p.y);

          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(aSize * (135.0 / max(-mvPosition.z, 1.0)), 1.5, 10.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uColor;
        varying float vAlpha;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float flake = smoothstep(0.5, 0.08, dist);
          gl_FragColor = vec4(uColor, flake * vAlpha * uOpacity);
        }
      `
    });

    this.snow = new THREE.Points(geo, mat);
    this.snow.frustumCulled = false;
    this.snow.visible = false;
    this.group.add(this.snow);
  }

  setWinterFactor(winterFactor, dayFactor = 0) {
    this.winterFactor = winterFactor;
    this.uniforms.uOpacity.value = winterFactor * THREE.MathUtils.lerp(0.82, 0.94, dayFactor);
    this.uniforms.uColor.value
      .set('#d8e8ff')
      .lerp(new THREE.Color('#ffffff'), dayFactor);
    this.snow.visible = winterFactor > 0.01;
  }

  update(elapsed, playerZ) {
    if (!this.snow.visible) return;
    this.uniforms.uTime.value = elapsed;
    this.uniforms.uCenterZ.value = playerZ - 8;
  }
}
