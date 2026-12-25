import * as THREE from 'three';

export class DistantScenery {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.towerMaterials = [];
    this.mountainMat = null;
    this.treelineMat = null;

    this.buildRollingHillsRing();
    this.buildSurroundingSkyline();
    this.buildDistantTreeline();
  }

  buildRollingHillsRing() {
    // 360-degree rolling mountain ridge centered around the journey road (z = -75)
    const segments = 96;
    const innerR = 128;
    const outerR = 195;
    const positions = [];
    const colors = [];
    const indices = [];

    const baseCol = new THREE.Color('#1d332a');
    const midCol = new THREE.Color('#273549');
    const peakCol = new THREE.Color('#41526b');
    const c = new THREE.Color();

    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);

      // Natural multi-octave ridge profile (lower straight ahead so main skyline shines)
      const frontFade = 0.55 + 0.45 * (1 - Math.max(0, -sin));
      const h1 = Math.sin(a * 5 + 0.6) * 9.5 + Math.cos(a * 9 - 0.4) * 5.2;
      const h2 = Math.sin(a * 17 + 1.2) * 2.4;
      const peakH = Math.max(8, (19 + h1 + h2) * frontFade);

      // Inner skirt vertex (ground level)
      positions.push(cos * innerR, -1.5, sin * innerR - 75);
      colors.push(baseCol.r, baseCol.g, baseCol.b);

      // Mid slope vertex
      const midR = (innerR + outerR) * 0.48;
      positions.push(cos * midR, peakH * 0.55, sin * midR - 75);
      c.copy(baseCol).lerp(midCol, 0.72);
      colors.push(c.r, c.g, c.b);

      // Ridge crest vertex
      positions.push(cos * outerR, peakH, sin * outerR - 75);
      c.copy(midCol).lerp(peakCol, THREE.MathUtils.clamp((peakH - 12) / 22, 0.2, 1));
      colors.push(c.r, c.g, c.b);

      if (i < segments) {
        const b = i * 3;
        const n = (i + 1) * 3;
        indices.push(b, b + 1, n);
        indices.push(b + 1, n + 1, n);
        indices.push(b + 1, b + 2, n + 1);
        indices.push(b + 2, n + 2, n + 1);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    this.mountainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide
    });

    const hills = new THREE.Mesh(geo, this.mountainMat);
    this.group.add(hills);
  }

  createWindowFacadeTexture(accentHex = '#ffd27d') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#161e2e';
    ctx.fillRect(0, 0, 256, 512);

    // Clean soft horizontal architectural window ribbons (zero flickering white pixel speckles!)
    for (let y = 20; y < 492; y += 30) {
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.28 + ((y * 7) % 5) * 0.05;
      ctx.fillRect(20, y, 94, 9);
      ctx.fillRect(142, y, 94, 9);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  buildSurroundingSkyline() {
    const warmTex = this.createWindowFacadeTexture('#ffbe6b');
    const coolTex = this.createWindowFacadeTexture('#9be2ff');

    const warmMat = new THREE.MeshStandardMaterial({
      map: warmTex,
      emissive: new THREE.Color('#ffd08a'),
      emissiveMap: warmTex,
      emissiveIntensity: 0.65,
      roughness: 0.6
    });
    const coolMat = new THREE.MeshStandardMaterial({
      map: coolTex,
      emissive: new THREE.Color('#9cd8ff'),
      emissiveMap: coolTex,
      emissiveIntensity: 0.62,
      roughness: 0.6
    });
    this.towerMaterials.push(warmMat, coolMat);

    const towerGeo = new THREE.BoxGeometry(1, 1, 1);

    // 3 distant skyline clusters: Left flank, Right flank, and Behind Spawn
    const clusters = [
      // Left side vista
      { cx: -102, cz: -78, count: 14, spreadX: 34, spreadZ: 120 },
      // Right side vista
      { cx: 102, cz: -78, count: 14, spreadX: 34, spreadZ: 120 },
      // Behind spawn horizon
      { cx: 0, cz: 92, count: 16, spreadX: 120, spreadZ: 28 }
    ];

    const warmSpecs = [];
    const coolSpecs = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (const cl of clusters) {
      for (let i = 0; i < cl.count; i++) {
        const x = cl.cx + (rand() - 0.5) * cl.spreadX;
        const z = cl.cz + (rand() - 0.5) * cl.spreadZ;
        const w = 6 + rand() * 8.5;
        const d = 6 + rand() * 8.5;
        const h = 18 + rand() * 34;
        const spec = { x, z, w, d, h };
        if (i % 2 === 0) warmSpecs.push(spec);
        else coolSpecs.push(spec);
      }
    }

    const dummy = new THREE.Object3D();
    const buildInst = (specs, mat) => {
      const mesh = new THREE.InstancedMesh(towerGeo, mat, specs.length);
      specs.forEach((s, i) => {
        dummy.position.set(s.x, s.h * 0.5 - 1.0, s.z);
        dummy.scale.set(s.w, s.h, s.d);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      this.group.add(mesh);
    };

    buildInst(warmSpecs, warmMat);
    buildInst(coolSpecs, coolMat);
  }

  buildDistantTreeline() {
    // Low-cost distant horizon pine silhouettes along the base of the rolling hills
    const count = 90;
    const coneGeo = new THREE.ConeGeometry(3.2, 10.5, 6);
    this.treelineMat = new THREE.MeshStandardMaterial({
      color: '#1b352b',
      roughness: 0.94
    });
    const mesh = new THREE.InstancedMesh(coneGeo, this.treelineMat, count);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 98 + Math.sin(i * 3.7) * 14;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r - 75;
      // Keep the main road corridor straight ahead open
      if (z < -160 && Math.abs(x) < 26) {
        dummy.scale.setScalar(0.001);
      } else {
        const s = 0.8 + (i % 5) * 0.16;
        dummy.position.set(x, 4.2 * s - 0.8, z);
        dummy.scale.set(s, s, s);
      }
      dummy.rotation.y = i * 0.7;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    this.group.add(mesh);
  }

  setDayFactor(dayFactor, winterFactor = 0) {
    const nightWeight = 1 - THREE.MathUtils.smoothstep(dayFactor, 0.2, 0.78);
    for (const mat of this.towerMaterials) {
      mat.emissiveIntensity = THREE.MathUtils.lerp(0.14, 0.68, nightWeight);
      const dayTint = new THREE.Color('#ffe0b5').lerp(new THREE.Color('#d2e4f8'), winterFactor * 0.75);
      const nightTint = new THREE.Color('#ffffff').lerp(new THREE.Color('#b8d0ef'), winterFactor * 0.55);
      mat.color.copy(nightTint).lerp(dayTint, dayFactor);
    }

    if (this.mountainMat) {
      const mNight = new THREE.Color('#788ca8').lerp(new THREE.Color('#b8d0ee'), winterFactor * 0.8);
      const mDay = new THREE.Color('#d9c8b4').lerp(new THREE.Color('#e8f2ff'), winterFactor * 0.9);
      this.mountainMat.color.copy(mNight).lerp(mDay, dayFactor);
    }

    if (this.treelineMat) {
      const tNight = new THREE.Color('#193028').lerp(new THREE.Color('#5a7594'), winterFactor * 0.65);
      const tDay = new THREE.Color('#2d523c').lerp(new THREE.Color('#a8c2dc'), winterFactor * 0.72);
      this.treelineMat.color.copy(tNight).lerp(tDay, dayFactor);
    }
  }
}
