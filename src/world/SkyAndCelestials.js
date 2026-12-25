import * as THREE from 'three';
import gsap from 'gsap';

export class SkyAndCelestials {
  constructor(scene) {
    this.scene = scene;
    this.isDay = false;
    this.isWinter = false;
    this.state = { dayFactor: 0, winterFactor: 0 }; // 0 = Night (default), 1 = Day

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.orbitCenter = new THREE.Vector3(0, 6, -110);
    this.orbitRadius = 115;

    this.createSkyDome();
    this.createStars();
    this.createClouds();
    this.createCelestialBodies();
    this.createLights();
    this.createFireflies();

    this.applyAtmosphere(0);
  }

  createSkyDome() {
    const geo = new THREE.SphereGeometry(280, 48, 32);
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color('#060b16') },
      uMidColor: { value: new THREE.Color('#0d1729') },
      uHorizonColor: { value: new THREE.Color('#182438') },
      uSunDir: { value: new THREE.Vector3(0.4, -0.5, -0.7).normalize() },
      uSunGlowColor: { value: new THREE.Color('#f0a875') },
      uSunGlowStrength: { value: 0.0 }
    };

    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunGlowColor;
        uniform float uSunGlowStrength;
        varying vec3 vWorldPos;

        void main() {
          vec3 dir = normalize(vWorldPos - vec3(0.0, 0.0, -60.0));
          float h = clamp(dir.y, 0.0, 1.0);

          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
          col = mix(col, uTopColor, smoothstep(0.28, 0.9, h));

          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          // Broad warm golden-orange atmospheric scatter around the sun
          col += uSunGlowColor * pow(sunAmt, 2.8) * uSunGlowStrength * 0.48;
          col += vec3(1.0, 0.72, 0.30) * pow(sunAmt, 10.0) * uSunGlowStrength * 0.52;
          // Crisp bright yellow-white solar core glow
          col += vec3(1.0, 0.93, 0.68) * pow(sunAmt, 48.0) * uSunGlowStrength * 0.72;

          // Warm golden-amber horizon wash aligned toward the sun side
          float horBand = pow(1.0 - h, 3.2);
          col += uSunGlowColor * horBand * pow(sunAmt, 1.6) * uSunGlowStrength * 0.34;

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    this.skyDome = new THREE.Mesh(geo, mat);
    this.group.add(this.skyDome);
  }

  createStars() {
    const count = 1300;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const starPalette = [
      new THREE.Color('#f4f6fa'),
      new THREE.Color('#dbe4f3'),
      new THREE.Color('#f3e8d8')
    ];

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.9 + 0.1);
      const r = 240;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 60;
      const sc = starPalette[i % starPalette.length];
      colors[i * 3] = sc.r;
      colors[i * 3 + 1] = sc.g;
      colors[i * 3 + 2] = sc.b;
      sizes[i] = Math.random() < 0.05 ? Math.random() * 1.4 + 1.8 : Math.random() * 1.5 + 0.6;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.starUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 }
    };

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: this.starUniforms,
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;
        varying float vPhase;
        varying vec3 vColor;
        void main() {
          vPhase = aPhase;
          vColor = aColor;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (260.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying float vPhase;
        varying vec3 vColor;
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float twinkle = 0.5 + 0.5 * sin(uTime * 1.9 + vPhase);
          float alpha = smoothstep(0.5, 0.04, dist) * twinkle * uOpacity;
          gl_FragColor = vec4(vColor, alpha);
        }
      `
    });

    this.stars = new THREE.Points(geo, mat);
    this.group.add(this.stars);
  }

  createRadialGlowTexture(innerColor, midColor, outerColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.32, midColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createMoonTexture() {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    // Warm silver-ivory lunar regolith base
    ctx.fillStyle = '#dde5f5';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Subtle fine regolith grain
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 4;
      const shade = 190 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${Math.min(255, shade + 12)}, 0.14)`;
      ctx.fillRect(x, y, r, r);
      const bVal = 110 + Math.floor(Math.random() * 45);
      bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.18)`;
      bCtx.fillRect(x, y, r, r);
    }

    // Large dark lunar maria (basalt seas) for iconic realistic moon face
    const maria = [
      [330, 360, 145, 0.42],
      [480, 290, 115, 0.36],
      [620, 410, 130, 0.38],
      [440, 470, 95, 0.32],
      [710, 560, 110, 0.3],
      [250, 540, 90, 0.28],
      [570, 620, 80, 0.25]
    ];
    for (const [mx, my, mr, alpha] of maria) {
      const g = ctx.createRadialGradient(mx, my, mr * 0.12, mx, my, mr);
      g.addColorStop(0, `rgba(92, 108, 142, ${alpha})`);
      g.addColorStop(0.65, `rgba(116, 132, 165, ${alpha * 0.65})`);
      g.addColorStop(1, 'rgba(150, 165, 195, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();

      const bg = bCtx.createRadialGradient(mx, my, mr * 0.1, mx, my, mr);
      bg.addColorStop(0, 'rgba(60,60,60,0.45)');
      bg.addColorStop(1, 'rgba(128,128,128,0)');
      bCtx.fillStyle = bg;
      bCtx.beginPath();
      bCtx.arc(mx, my, mr, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Crisp rimmed craters + ejecta rays
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = i < 14 ? 18 + Math.random() * 34 : 4 + Math.random() * 14;

      // Dark crater floor
      const g = ctx.createRadialGradient(x - r * 0.15, y - r * 0.15, r * 0.1, x, y, r);
      g.addColorStop(0, 'rgba(98, 112, 142, 0.35)');
      g.addColorStop(0.8, 'rgba(120, 135, 165, 0.25)');
      g.addColorStop(1, 'rgba(200, 212, 235, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      // Bright sunlit rim arc
      ctx.strokeStyle = 'rgba(248, 250, 255, 0.42)';
      ctx.lineWidth = Math.max(1.2, r * 0.08);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.92, -Math.PI * 0.85, Math.PI * 0.15);
      ctx.stroke();

      // Bump pit + bright rim
      bCtx.fillStyle = 'rgba(42, 42, 42, 0.48)';
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.82, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.strokeStyle = 'rgba(235, 235, 235, 0.55)';
      bCtx.lineWidth = Math.max(1.2, r * 0.12);
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.95, 0, Math.PI * 2);
      bCtx.stroke();
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    return { map, bumpMap };
  }

  createCelestialBodies() {
    // Moon (high-res cratered sphere with crisp glow ring)
    this.moonGroup = new THREE.Group();
    const { map: moonMap, bumpMap: moonBump } = this.createMoonTexture();
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonMap,
      bumpMap: moonBump,
      bumpScale: 0.35,
      emissive: new THREE.Color('#c8dcff'),
      emissiveMap: moonMap,
      emissiveIntensity: 0.72,
      roughness: 0.95,
      metalness: 0.0
    });
    this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(10.5, 48, 48), moonMat);
    this.moonMesh.rotation.y = 0.65;
    this.moonGroup.add(this.moonMesh);

    const moonHaloMat = new THREE.SpriteMaterial({
      map: this.createRadialGlowTexture(
        'rgba(220, 235, 255, 0.55)',
        'rgba(110, 155, 255, 0.18)',
        'rgba(70, 110, 255, 0)'
      ),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.moonHalo = new THREE.Sprite(moonHaloMat);
    this.moonHalo.scale.set(34, 34, 1);
    this.moonGroup.add(this.moonHalo);
    this.group.add(this.moonGroup);

    // Sun (realistic warm yellow-orange solar disc with rich golden-amber corona)
    this.sunGroup = new THREE.Group();
    const sunMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffda75'),
      fog: false
    });
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(10.8, 40, 40), sunMat);
    this.sunMesh.renderOrder = 3;
    this.sunGroup.add(this.sunMesh);

    const sunInnerHaloMat = new THREE.SpriteMaterial({
      map: this.createRadialGlowTexture(
        'rgba(255, 240, 160, 0.98)',
        'rgba(255, 168, 52, 0.62)',
        'rgba(255, 110, 20, 0)'
      ),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    this.sunHalo = new THREE.Sprite(sunInnerHaloMat);
    this.sunHalo.scale.set(46, 46, 1);
    this.sunHalo.renderOrder = 2;
    this.sunGroup.add(this.sunHalo);

    const sunOuterHaloMat = new THREE.SpriteMaterial({
      map: this.createRadialGlowTexture(
        'rgba(255, 178, 68, 0.52)',
        'rgba(255, 130, 38, 0.22)',
        'rgba(255, 96, 18, 0)'
      ),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    this.sunOuterHalo = new THREE.Sprite(sunOuterHaloMat);
    this.sunOuterHalo.scale.set(96, 96, 1);
    this.sunOuterHalo.renderOrder = 1;
    this.sunGroup.add(this.sunOuterHalo);
    this.group.add(this.sunGroup);
  }

  createCloudTexture(variant = 0) {
    const w = 512;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Deterministic pseudo-random per variant so each cloud looks unique & organic
    let seed = 1337 + variant * 97;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const drawPuff = (cx, cy, rx, ry, r, g, b, alpha) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, -rx * 0.14, rx * 0.06, 0, 0, rx);
      grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
      grad.addColorStop(0.45, `rgba(${r},${g},${b},${alpha * 0.62})`);
      grad.addColorStop(0.78, `rgba(${r},${g},${b},${alpha * 0.18})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // 1. Soft shaded underside / flat cumulus base
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const cx = 86 + t * 340 + (rand() - 0.5) * 32;
      const cy = 162 + (rand() - 0.5) * 20;
      const rx = 56 + rand() * 44;
      const ry = 28 + rand() * 20;
      drawPuff(cx, cy, rx, ry, 168, 178, 194, 0.24 + rand() * 0.14);
    }

    // 2. Main billowy cloud body with organic layered peaks
    const peakCount = 7 + (variant % 3);
    for (let i = 0; i < peakCount; i++) {
      const t = (i + 0.5) / peakCount;
      const arch = Math.sin(t * Math.PI);
      const cx = 92 + t * 328 + (rand() - 0.5) * 36;
      const cy = 148 - arch * (48 + rand() * 34);
      const rx = 50 + arch * 44 + rand() * 26;
      const ry = rx * (0.62 + rand() * 0.24);
      drawPuff(cx, cy, rx, ry, 232, 236, 242, 0.34 + arch * 0.22);
    }

    // 3. Soft sunlit top highlights
    for (let i = 0; i < 18; i++) {
      const t = 0.15 + rand() * 0.7;
      const arch = Math.sin(t * Math.PI);
      const cx = 80 + t * 352;
      const cy = 128 - arch * (40 + rand() * 36);
      const rx = 28 + rand() * 36;
      const ry = rx * (0.58 + rand() * 0.22);
      drawPuff(cx, cy, rx, ry, 255, 255, 255, 0.28 + arch * 0.22);
    }

    // 4. Delicate wispy outer edges
    for (let i = 0; i < 12; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const cx = 256 + side * (110 + rand() * 90);
      const cy = 135 + (rand() - 0.5) * 44;
      const rx = 36 + rand() * 48;
      const ry = 14 + rand() * 14;
      drawPuff(cx, cy, rx, ry, 245, 248, 252, 0.12 + rand() * 0.1);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  createClouds() {
    this.cloudGroup = new THREE.Group();
    this.cloudMaterials = [];
    this.cloudTopMaterials = [];

    const textures = [
      this.createCloudTexture(0),
      this.createCloudTexture(1),
      this.createCloudTexture(2),
      this.createCloudTexture(3)
    ];

    const cloudSpecs = [
      { pos: [-68, 42, -148], scale: [56, 26], speed: 0.45, tex: 0, opacity: 0.78 },
      { pos: [18, 38, -165], scale: [64, 28], speed: 0.34, tex: 1, opacity: 0.72 },
      { pos: [-28, 52, -182], scale: [74, 30], speed: 0.24, tex: 2, opacity: 0.62 },
      { pos: [78, 35, -124], scale: [50, 22], speed: 0.52, tex: 3, opacity: 0.7 },
      { pos: [-86, 40, -104], scale: [52, 23], speed: 0.42, tex: 1, opacity: 0.66 },
      { pos: [48, 47, -156], scale: [58, 25], speed: 0.31, tex: 0, opacity: 0.68 },
      { pos: [-10, 32, -140], scale: [46, 20], speed: 0.55, tex: 3, opacity: 0.6 },
      { pos: [98, 45, -172], scale: [68, 29], speed: 0.27, tex: 2, opacity: 0.58 },
      { pos: [-106, 48, -158], scale: [62, 26], speed: 0.33, tex: 0, opacity: 0.6 },
      { pos: [6, 56, -196], scale: [82, 30], speed: 0.18, tex: 2, opacity: 0.45 },
      { pos: [-54, 34, -168], scale: [54, 23], speed: 0.38, tex: 3, opacity: 0.64 },
      { pos: [62, 50, -188], scale: [66, 27], speed: 0.22, tex: 1, opacity: 0.5 }
    ];

    for (const spec of cloudSpecs) {
      const mat = new THREE.SpriteMaterial({
        map: textures[spec.tex],
        color: new THREE.Color('#2d405f'),
        transparent: true,
        opacity: spec.opacity * 0.65,
        depthWrite: false,
        fog: true
      });
      this.cloudMaterials.push(mat);

      const sprite = new THREE.Sprite(mat);
      sprite.position.set(...spec.pos);
      sprite.scale.set(spec.scale[0], spec.scale[1], 1);
      sprite.userData = {
        baseX: spec.pos[0],
        speed: spec.speed,
        baseOpacity: spec.opacity
      };
      this.cloudGroup.add(sprite);
    }

    this.group.add(this.cloudGroup);
  }

  createLights() {
    this.hemiLight = new THREE.HemisphereLight('#5c7cfa', '#0f172a', 0.65);
    this.scene.add(this.hemiLight);

    this.celestialLight = new THREE.DirectionalLight('#b8d0ff', 1.35);
    this.celestialLight.castShadow = true;
    // Balanced 1024px shadow map (4x faster GPU shadow pass while staying crisp inside tight frustum)
    this.celestialLight.shadow.mapSize.set(1024, 1024);
    this.celestialLight.shadow.camera.near = 10;
    this.celestialLight.shadow.camera.far = 230;
    this.celestialLight.shadow.camera.left = -38;
    this.celestialLight.shadow.camera.right = 38;
    this.celestialLight.shadow.camera.top = 38;
    this.celestialLight.shadow.camera.bottom = -38;
    this.celestialLight.shadow.bias = -0.0004;
    this.celestialLight.shadow.normalBias = 0.04;
    this.scene.add(this.celestialLight);
    this.scene.add(this.celestialLight.target);
    this.shadowBaseTargetZ = -65;
    this.shadowFocusZ = -10;
    this.celestialBasePos = new THREE.Vector3(0, 40, -20);
    this.celestialLight.target.position.set(0, 0, this.shadowFocusZ);

    // Gentle warm fill near spawn / pathway
    this.ambientFill = new THREE.AmbientLight('#1f2f54', 0.45);
    this.scene.add(this.ambientFill);

    // Directional golden rim light that gives the character & buildings warm sun edge-glow in daylight
    this.sunRimLight = new THREE.DirectionalLight('#ff9b3d', 0);
    this.sunRimLight.position.set(-28, 16, -24);
    this.scene.add(this.sunRimLight);
  }

  createFireflies() {
    // Subtle soft-glowing fireflies kept out over the outer forest lawn (never in front of building facades!)
    const count = 36;
    const pos = new Float32Array(count * 3);
    this.fireflyBase = [];
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (19.5 + Math.random() * 12);
      const z = -Math.random() * 150;
      const y = 0.9 + Math.random() * 2.4;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      this.fireflyBase.push({ x, y, z, phase: Math.random() * Math.PI * 2, speed: 0.6 + Math.random() * 0.7 });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const fireflyTex = this.createRadialGlowTexture(
      'rgba(255, 224, 138, 1)',
      'rgba(255, 196, 88, 0.38)',
      'rgba(255, 180, 60, 0)'
    );

    this.fireflyMat = new THREE.PointsMaterial({
      color: '#ffd166',
      map: fireflyTex,
      size: 0.42,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.fireflies = new THREE.Points(geo, this.fireflyMat);
    this.group.add(this.fireflies);
  }

  toggleDayNight(onUpdateAtmosphere) {
    this.isDay = !this.isDay;
    const target = this.isDay ? 1 : 0;

    gsap.killTweensOf(this.state, 'dayFactor');
    gsap.to(this.state, {
      dayFactor: target,
      duration: 2.8,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.applyAtmosphere(this.state.dayFactor, this.state.winterFactor);
        if (onUpdateAtmosphere) onUpdateAtmosphere(this.state.dayFactor, this.state.winterFactor);
      }
    });

    return this.isDay;
  }

  toggleWinter(onUpdateAtmosphere) {
    this.isWinter = !this.isWinter;
    const target = this.isWinter ? 1 : 0;

    gsap.killTweensOf(this.state, 'winterFactor');
    gsap.to(this.state, {
      winterFactor: target,
      duration: 1.8,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.applyAtmosphere(this.state.dayFactor, this.state.winterFactor);
        if (onUpdateAtmosphere) onUpdateAtmosphere(this.state.dayFactor, this.state.winterFactor);
      }
    });

    return this.isWinter;
  }

  applyAtmosphere(dayFactor, winterFactor = this.state.winterFactor) {
    // Arc angle: at Night (0), Moon sits cleanly in upper-right sky; Sun is below opposite horizon.
    // As dayFactor -> 1, Moon arcs down and sets while Sun arcs up clearly into the upper-left day sky!
    const moonAngle = THREE.MathUtils.lerp(0.58, -0.45, dayFactor); // upper-right sky at night
    const sunAngle = THREE.MathUtils.lerp(-0.45, 0.54, dayFactor); // clearly framed in day sky

    const moonPos = new THREE.Vector3(
      Math.cos(moonAngle) * 56,
      Math.sin(moonAngle) * 52 + 12,
      -155
    );
    const sunPos = new THREE.Vector3(
      -Math.cos(sunAngle) * 44,
      Math.sin(sunAngle) * 52 + 13,
      -156
    );

    this.moonGroup.position.copy(moonPos);
    this.sunGroup.position.copy(sunPos);

    // Visibility fade near horizon
    const moonVis = THREE.MathUtils.clamp((moonPos.y + 4) / 18, 0, 1);
    const sunVis = THREE.MathUtils.clamp((sunPos.y + 4) / 18, 0, 1);

    this.moonGroup.visible = moonVis > 0.01;
    this.sunGroup.visible = sunVis > 0.01;
    this.moonHalo.material.opacity = moonVis * 0.92;
    this.sunHalo.material.opacity = sunVis * THREE.MathUtils.lerp(0.96, 0.72, winterFactor);
    if (this.sunOuterHalo) {
      this.sunOuterHalo.material.opacity = sunVis * THREE.MathUtils.lerp(0.85, 0.55, winterFactor);
    }

    // Sky color keyframes: Night (0) -> Golden Dusk (0.45) -> Warm Sunlit Day (1.0)
    const nightTop = new THREE.Color('#060b16');
    const nightMid = new THREE.Color('#0d1729');
    const nightHor = new THREE.Color('#182438');

    const duskTop = new THREE.Color('#2a2344');
    const duskMid = new THREE.Color('#804754');
    const duskHor = new THREE.Color('#f0914f');

    const dayTop = new THREE.Color('#245a9e');
    const dayMid = new THREE.Color('#6da2d8');
    const dayHor = new THREE.Color('#f2c896');

    if (dayFactor < 0.5) {
      const t = THREE.MathUtils.smoothstep(dayFactor, 0, 0.5);
      this.skyUniforms.uTopColor.value.copy(nightTop).lerp(duskTop, t);
      this.skyUniforms.uMidColor.value.copy(nightMid).lerp(duskMid, t);
      this.skyUniforms.uHorizonColor.value.copy(nightHor).lerp(duskHor, t);
    } else {
      const t = THREE.MathUtils.smoothstep(dayFactor, 0.5, 1.0);
      this.skyUniforms.uTopColor.value.copy(duskTop).lerp(dayTop, t);
      this.skyUniforms.uMidColor.value.copy(duskMid).lerp(dayMid, t);
      this.skyUniforms.uHorizonColor.value.copy(duskHor).lerp(dayHor, t);
    }

    // Blend subtle crisp winter overcast blue-slate when Winter is enabled
    if (winterFactor > 0.001) {
      const wTop = new THREE.Color('#0f1a2d').lerp(new THREE.Color('#5a7594'), dayFactor);
      const wMid = new THREE.Color('#1d2d47').lerp(new THREE.Color('#8da4be'), dayFactor);
      const wHor = new THREE.Color('#2b3d59').lerp(new THREE.Color('#cfdbe8'), dayFactor);
      this.skyUniforms.uTopColor.value.lerp(wTop, winterFactor * 0.55);
      this.skyUniforms.uMidColor.value.lerp(wMid, winterFactor * 0.55);
      this.skyUniforms.uHorizonColor.value.lerp(wHor, winterFactor * 0.55);
    }

    this.skyUniforms.uSunDir.value.copy(sunPos).sub(new THREE.Vector3(0, 0, -60)).normalize();
    const warmGlowCol = new THREE.Color('#ff8c2b').lerp(new THREE.Color('#ffb142'), THREE.MathUtils.smoothstep(dayFactor, 0.45, 1.0));
    this.skyUniforms.uSunGlowColor.value.copy(warmGlowCol);
    this.skyUniforms.uSunGlowStrength.value =
      THREE.MathUtils.smoothstep(dayFactor, 0.12, 0.92) * THREE.MathUtils.lerp(1.0, 0.42, winterFactor);

    // Stars & Fireflies fade out in daylight (and stars dim slightly during snowy winter)
    const nightVisibility = (1 - THREE.MathUtils.smoothstep(dayFactor, 0.08, 0.55)) * THREE.MathUtils.lerp(1.0, 0.45, winterFactor);
    this.starUniforms.uOpacity.value = nightVisibility;
    this.fireflyMat.opacity = nightVisibility * 0.7 * (1 - winterFactor * 0.85);
    this.fireflies.visible = this.fireflyMat.opacity > 0.03;

    // Clouds tint (soft slate-indigo at night, warm sunlit peach-gold by day, cool overcast in winter)
    const nightCloudCol = new THREE.Color('#2c3e5e');
    const duskCloudCol = new THREE.Color('#e8a27c');
    const dayCloudCol = new THREE.Color('#fff2dc').lerp(new THREE.Color('#dce6f2'), winterFactor * 0.85);
    const cloudColor = dayFactor < 0.5
      ? nightCloudCol.clone().lerp(duskCloudCol, THREE.MathUtils.smoothstep(dayFactor, 0.08, 0.5))
      : duskCloudCol.clone().lerp(dayCloudCol, THREE.MathUtils.smoothstep(dayFactor, 0.5, 1.0));

    if (winterFactor > 0.001) {
      const wCloudCol = new THREE.Color('#3a4c68').lerp(new THREE.Color('#dce6f2'), dayFactor);
      cloudColor.lerp(wCloudCol, winterFactor * 0.65);
    }

    for (const c of this.cloudGroup.children) {
      const mat = c.material;
      const baseOp = c.userData.baseOpacity ?? 0.7;
      // Subtle extra warmth for clouds floating nearer to the sun on the left side
      const sunProximity = THREE.MathUtils.clamp(1 - Math.abs(c.position.x - sunPos.x) / 140, 0, 1);
      mat.color.copy(cloudColor);
      if (dayFactor > 0.25 && winterFactor < 0.75) {
        mat.color.lerp(new THREE.Color('#ffd394'), sunProximity * 0.34 * dayFactor * (1 - winterFactor));
      }
      mat.opacity = baseOp * THREE.MathUtils.lerp(0.56, THREE.MathUtils.lerp(0.92, 0.82, winterFactor), dayFactor);
    }

    // Scene Fog & Lighting (warm golden depth in day, crisp frosty mist in winter)
    const fogColor = this.skyUniforms.uHorizonColor.value.clone().lerp(this.skyUniforms.uMidColor.value, 0.35);
    if (this.scene.fog) {
      this.scene.fog.color.copy(fogColor);
      const baseDensity = THREE.MathUtils.lerp(0.0052, 0.0031, dayFactor);
      this.scene.fog.density = THREE.MathUtils.lerp(baseDensity, baseDensity + 0.0028, winterFactor);
    }

    const nightHemiSky = new THREE.Color('#5f7aa8');
    const dayHemiSky = new THREE.Color('#9fc4ea').lerp(new THREE.Color('#cfe0f2'), winterFactor * 0.7);
    const nightHemiGround = new THREE.Color('#171c26');
    const dayHemiGround = new THREE.Color('#7a654a').lerp(new THREE.Color('#8ea2b8'), winterFactor * 0.8);

    this.hemiLight.color.copy(nightHemiSky).lerp(dayHemiSky, dayFactor);
    this.hemiLight.groundColor.copy(nightHemiGround).lerp(dayHemiGround, dayFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.68, THREE.MathUtils.lerp(1.12, 1.35, winterFactor), dayFactor);

    // Active directional shadow caster switches smoothly between Moon and warm yellow-orange Sun
    if (dayFactor < 0.42) {
      this.celestialBasePos.copy(moonPos).add(new THREE.Vector3(0, 12, 45));
      this.celestialLight.color.set('#cad8ee').lerp(new THREE.Color('#dbeeff'), winterFactor * 0.5);
      this.celestialLight.intensity = THREE.MathUtils.lerp(1.25, 0.4, dayFactor / 0.42);
      if (this.sunRimLight) this.sunRimLight.intensity = 0;
    } else {
      this.celestialBasePos.copy(sunPos).add(new THREE.Vector3(0, 14, 52));
      const goldenHourSun = new THREE.Color('#ff9d3b');
      const warmDaySun = new THREE.Color('#ffca72').lerp(new THREE.Color('#e8f1fa'), winterFactor * 0.65);
      const tSun = (dayFactor - 0.42) / 0.58;
      this.celestialLight.color.copy(goldenHourSun).lerp(warmDaySun, tSun);
      this.celestialLight.intensity = THREE.MathUtils.lerp(1.25, THREE.MathUtils.lerp(2.55, 1.95, winterFactor), tSun);

      if (this.sunRimLight) {
        this.sunRimLight.color.set('#ff9632').lerp(new THREE.Color('#b8d4f0'), winterFactor * 0.75);
        this.sunRimLight.intensity = THREE.MathUtils.lerp(0, THREE.MathUtils.lerp(1.15, 0.35, winterFactor), tSun);
      }
    }

    this.syncShadowFrustum(this.shadowFocusZ);

    this.ambientFill.color.set('#1f2f54').lerp(new THREE.Color('#5a4636'), dayFactor * (1 - winterFactor * 0.8));
    this.ambientFill.intensity = THREE.MathUtils.lerp(0.32, 0.44, dayFactor);
  }

  syncShadowFrustum(focusZ) {
    if (!this.celestialLight || !this.celestialBasePos) return;
    const zShift = focusZ - this.shadowBaseTargetZ;
    this.celestialLight.target.position.set(0, 0, focusZ);
    this.celestialLight.target.updateMatrixWorld();
    this.celestialLight.position.set(
      this.celestialBasePos.x,
      this.celestialBasePos.y,
      this.celestialBasePos.z + zShift
    );
  }

  update(elapsed, delta, playerZ) {
    if (this.starUniforms.uOpacity.value > 0.01) {
      this.starUniforms.uTime.value = elapsed;
    }

    // Snap directional shadow center in 2m steps along playerZ so static shadows never shimmer
    const snappedZ = Math.round((playerZ - 10) * 0.5) * 2;
    if (snappedZ !== this.shadowFocusZ) {
      this.shadowFocusZ = snappedZ;
      this.syncShadowFrustum(snappedZ);
    }

    // Gentle cloud drift
    for (const c of this.cloudGroup.children) {
      c.position.x += c.userData.speed * delta;
      if (c.position.x > 110) c.position.x = -110;
    }

    // Floating fireflies animation
    if (this.fireflies.visible) {
      const attr = this.fireflies.geometry.attributes.position;
      for (let i = 0; i < this.fireflyBase.length; i++) {
        const b = this.fireflyBase[i];
        attr.setXYZ(
          i,
          b.x + Math.sin(elapsed * b.speed + b.phase) * 0.45,
          b.y + Math.sin(elapsed * b.speed * 1.4 + b.phase) * 0.35,
          b.z + Math.cos(elapsed * b.speed * 0.9 + b.phase) * 0.45
        );
      }
      attr.needsUpdate = true;
    }

    // Keep sky dome roughly centered on player Z so sky never clips
    this.skyDome.position.z = playerZ * 0.4;

    // Gentle calm fog breathing when Winter mode is active
    if (this.scene.fog && this.state.winterFactor > 0.05) {
      const baseDensity = THREE.MathUtils.lerp(0.0052, 0.0031, this.state.dayFactor)
        + 0.0028 * this.state.winterFactor;
      const breath = Math.sin(elapsed * 0.55) * 0.00055 * this.state.winterFactor;
      this.scene.fog.density = baseDensity + breath;
    }
  }
}
