import * as THREE from 'three';

export class PathAndTerrain {
  constructor(scene, terrainSampler) {
    this.scene = scene;
    this.sampler = terrainSampler;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.curbGlowMaterials = [];
    this.flowerGlowMaterials = [];
    this.colliders = []; // Circular obstacle colliders { x, z, radius }
    this.windUniforms = {
      uTime: { value: 0 },
      uWindStrength: { value: 1.0 }
    };
    this.mapleCanopyGroup = null;

    this.createTerrainMesh();
    this.createCobblestoneRoad();
    this.createBouldersAndFlowers();
    this.createTrees();
  }

  createCobblestoneTextures() {
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = size;
    diffCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');

    // Mortar base
    dCtx.fillStyle = '#181e2c';
    dCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#d8d8d8'; // dry mortar
    rCtx.fillRect(0, 0, size, size);

    const rows = 12;
    const rowH = size / rows;

    for (let r = 0; r < rows; r++) {
      const cols = 8 + (r % 2);
      const colW = size / cols;
      const offset = (r % 2) * (colW * 0.5);

      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset + 3;
        const y = r * rowH + 3;
        const w = colW - 6;
        const h = rowH - 6;

        const shade = 44 + Math.floor(Math.random() * 28);
        const warmShift = Math.random() > 0.72 ? 12 : 0;
        dCtx.fillStyle = `rgb(${shade + warmShift}, ${shade + 4}, ${shade + 16})`;
        this.roundRect(dCtx, x, y, w, h, 8);
        dCtx.fill();

        const bShade = 165 + Math.floor(Math.random() * 65);
        bCtx.fillStyle = `rgb(${bShade}, ${bShade}, ${bShade})`;
        this.roundRect(bCtx, x, y, w, h, 8);
        bCtx.fill();

        const rShade = 155 + Math.floor(Math.random() * 55);
        rCtx.fillStyle = `rgb(${rShade}, ${rShade}, ${rShade})`;
        this.roundRect(rCtx, x, y, w, h, 8);
        rCtx.fill();
      }
    }

    // Add glossy rainwater puddle patches (very low roughness = dark on roughnessMap)
    const puddles = [
      { x: 185, y: 140, rx: 72, ry: 38 },
      { x: 345, y: 360, rx: 78, ry: 42 },
      { x: 130, y: 410, rx: 52, ry: 28 }
    ];
    for (const p of puddles) {
      const rg = rCtx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.rx);
      rg.addColorStop(0, 'rgba(18, 18, 18, 0.94)');
      rg.addColorStop(0.65, 'rgba(42, 42, 42, 0.7)');
      rg.addColorStop(1, 'rgba(180, 180, 180, 0)');
      rCtx.save();
      rCtx.translate(p.x, p.y);
      rCtx.scale(1, p.ry / p.rx);
      rCtx.translate(-p.x, -p.y);
      rCtx.fillStyle = rg;
      rCtx.beginPath();
      rCtx.arc(p.x, p.y, p.rx, 0, Math.PI * 2);
      rCtx.fill();
      rCtx.restore();

      // Cool dark slate tint on diffuse so puddles blend naturally
      dCtx.save();
      dCtx.translate(p.x, p.y);
      dCtx.scale(1, p.ry / p.rx);
      dCtx.translate(-p.x, -p.y);
      dCtx.fillStyle = 'rgba(8, 14, 28, 0.42)';
      dCtx.beginPath();
      dCtx.arc(p.x, p.y, p.rx * 0.88, 0, Math.PI * 2);
      dCtx.fill();
      dCtx.restore();
    }

    const diffTex = new THREE.CanvasTexture(diffCanvas);
    diffTex.wrapS = diffTex.wrapT = THREE.RepeatWrapping;
    diffTex.repeat.set(2.2, 54);
    diffTex.colorSpace = THREE.SRGBColorSpace;
    diffTex.anisotropy = 8;

    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(2.2, 54);
    bumpTex.anisotropy = 8;

    const roughTex = new THREE.CanvasTexture(roughCanvas);
    roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;
    roughTex.repeat.set(2.2, 54);
    roughTex.anisotropy = 8;

    return { diffTex, bumpTex, roughTex };
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  createLawnTextures() {
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = size;
    diffCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    // Lush manicured garden lawn base
    dCtx.fillStyle = '#386e37';
    dCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);

    // Soft natural lawn color patches (sun/shade mottling)
    for (let i = 0; i < 65; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 36 + Math.random() * 68;
      const light = Math.random() > 0.45;
      const grad = dCtx.createRadialGradient(x, y, 4, x, y, r);
      grad.addColorStop(0, light ? 'rgba(92, 152, 72, 0.24)' : 'rgba(34, 72, 36, 0.24)');
      grad.addColorStop(1, 'rgba(56, 110, 55, 0)');
      dCtx.fillStyle = grad;
      dCtx.beginPath();
      dCtx.arc(x, y, r, 0, Math.PI * 2);
      dCtx.fill();
    }

    // Thousands of fine velvety manicured grass blades
    const greens = ['#2b592c', '#366e35', '#42803d', '#4f9147', '#5ca050', '#3d7438'];
    for (let i = 0; i < 5200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const h = 4 + Math.random() * 9;
      const lean = (Math.random() - 0.5) * 4;
      dCtx.strokeStyle = greens[i % greens.length];
      dCtx.lineWidth = 1.1 + Math.random() * 1.1;
      dCtx.beginPath();
      dCtx.moveTo(x, y);
      dCtx.lineTo(x + lean, y - h);
      dCtx.stroke();

      const bVal = 95 + Math.floor(Math.random() * 135);
      bCtx.strokeStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + lean, y - h);
      bCtx.stroke();
    }

    // Tiny subtle white clover specks for authentic park-garden feel
    for (let i = 0; i < 42; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      dCtx.fillStyle = Math.random() > 0.3 ? 'rgba(235, 245, 225, 0.5)' : 'rgba(248, 224, 130, 0.45)';
      dCtx.beginPath();
      dCtx.arc(x, y, 1.3 + Math.random() * 1.2, 0, Math.PI * 2);
      dCtx.fill();
    }

    const map = new THREE.CanvasTexture(diffCanvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(36, 48);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(36, 48);
    bumpMap.anisotropy = 8;

    return { map, bumpMap };
  }

  createTerrainMesh() {
    const width = 170;
    const depth = 230;
    const segW = 96;
    const segD = 128;

    const geo = new THREE.PlaneGeometry(width, depth, segW, segD);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const grassDark = new THREE.Color('#6ca868');
    const grassMid = new THREE.Color('#92c986');
    const cliffColor = new THREE.Color('#475c4a');
    const cTemp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 82; // center around z = -82 (covers +33 to -197)
      pos.setZ(i, z);

      const h = this.sampler.getHeightAt(x, z) - 0.05;
      pos.setY(i, h);

      const edgeBlend = THREE.MathUtils.smoothstep(Math.abs(x), 24, 58);
      const patch = 0.5 + 0.5 * Math.sin(x * 0.22) * Math.cos(z * 0.19);
      cTemp.copy(grassDark).lerp(grassMid, patch).lerp(cliffColor, edgeBlend * 0.65);
      colors[i * 3] = cTemp.r;
      colors[i * 3 + 1] = cTemp.g;
      colors[i * 3 + 2] = cTemp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const { map: lawnMap, bumpMap: lawnBump } = this.createLawnTextures();
    this.terrainMat = new THREE.MeshStandardMaterial({
      map: lawnMap,
      bumpMap: lawnBump,
      bumpScale: 0.085,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0
    });

    const terrain = new THREE.Mesh(geo, this.terrainMat);
    terrain.receiveShadow = true;
    this.group.add(terrain);
  }

  createCobblestoneRoad() {
    const segments = 240;
    const roadHalfWidth = 3.15;
    const positions = [];
    const uvs = [];
    const indices = [];

    const leftStripPoints = [];
    const rightStripPoints = [];
    const leftWallPoints = [];
    const rightWallPoints = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = this.sampler.curve.getPointAt(t);
      const tangent = this.sampler.curve.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const leftPt = p.clone().addScaledVector(side, -roadHalfWidth);
      const rightPt = p.clone().addScaledVector(side, roadHalfWidth);

      positions.push(leftPt.x, leftPt.y + 0.025, leftPt.z);
      positions.push(rightPt.x, rightPt.y + 0.025, rightPt.z);

      uvs.push(0, t);
      uvs.push(1, t);

      if (i < segments) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }

      if (i % 2 === 0) {
        leftStripPoints.push(
          p.clone().addScaledVector(side, -(roadHalfWidth + 0.1)).add(new THREE.Vector3(0, 0.1, 0))
        );
        rightStripPoints.push(
          p.clone().addScaledVector(side, roadHalfWidth + 0.1).add(new THREE.Vector3(0, 0.1, 0))
        );
        leftWallPoints.push(
          p.clone().addScaledVector(side, -(roadHalfWidth + 0.35)).add(new THREE.Vector3(0, 0.12, 0))
        );
        rightWallPoints.push(
          p.clone().addScaledVector(side, roadHalfWidth + 0.35).add(new THREE.Vector3(0, 0.12, 0))
        );
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    roadGeo.setIndex(indices);
    roadGeo.computeVertexNormals();

    const { diffTex, bumpTex, roughTex } = this.createCobblestoneTextures();
    this.roadMat = new THREE.MeshStandardMaterial({
      map: diffTex,
      bumpMap: bumpTex,
      bumpScale: 0.045,
      roughnessMap: roughTex,
      roughness: 0.84,
      metalness: 0.24,
      envMapIntensity: 2.35
    });

    const roadMesh = new THREE.Mesh(roadGeo, this.roadMat);
    roadMesh.receiveShadow = true;
    this.group.add(roadMesh);

    // Subtle warm path edging (natural stone trim instead of bright neon rails)
    const curbGlowMat = new THREE.MeshStandardMaterial({
      color: '#8f7d62',
      emissive: new THREE.Color('#b8894d'),
      emissiveIntensity: 0.22,
      roughness: 0.82
    });
    this.curbGlowMaterials.push(curbGlowMat);

    const leftStripCurve = new THREE.CatmullRomCurve3(leftStripPoints);
    const rightStripCurve = new THREE.CatmullRomCurve3(rightStripPoints);
    this.group.add(
      new THREE.Mesh(new THREE.TubeGeometry(leftStripCurve, 180, 0.065, 6, false), curbGlowMat)
    );
    this.group.add(
      new THREE.Mesh(new THREE.TubeGeometry(rightStripCurve, 180, 0.065, 6, false), curbGlowMat)
    );

    // Low stone border curbs
    const stoneCurbMat = new THREE.MeshStandardMaterial({
      color: '#343c52',
      roughness: 0.82,
      metalness: 0.08
    });
    const leftWallCurve = new THREE.CatmullRomCurve3(leftWallPoints);
    const rightWallCurve = new THREE.CatmullRomCurve3(rightWallPoints);
    const leftCurb = new THREE.Mesh(new THREE.TubeGeometry(leftWallCurve, 140, 0.24, 5, false), stoneCurbMat);
    const rightCurb = new THREE.Mesh(new THREE.TubeGeometry(rightWallCurve, 140, 0.24, 5, false), stoneCurbMat);
    leftCurb.castShadow = true;
    leftCurb.receiveShadow = true;
    rightCurb.castShadow = true;
    rightCurb.receiveShadow = true;
    this.group.add(leftCurb, rightCurb);
  }

  createBouldersAndFlowers() {
    // Instanced mossy boulders lining road borders
    const boulderGeo = new THREE.DodecahedronGeometry(0.65, 1);
    const boulderMat = new THREE.MeshStandardMaterial({
      color: '#3b4254',
      roughness: 0.88,
      metalness: 0.05
    });

    const boulderPositions = [];
    for (let i = 0; i < 64; i++) {
      const t = (i + 0.5) / 64;
      const p = this.sampler.curve.getPointAt(t);
      const tangent = this.sampler.curve.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const lr = i % 2 === 0 ? -1 : 1;
      const dist = 4.1 + (i % 3) * 0.75;
      const pos = p.clone().addScaledVector(side, lr * dist);
      // Skip right in front of station entrance rings
      if (Math.abs(pos.z + 22) < 4 || Math.abs(pos.z + 48) < 4 || Math.abs(pos.z + 76) < 4) continue;
      boulderPositions.push({
        x: pos.x,
        y: this.sampler.getHeightAt(pos.x, pos.z) + 0.12,
        z: pos.z,
        scale: 0.55 + ((i * 37) % 10) * 0.08,
        rot: i * 1.1
      });
    }

    const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderPositions.length);
    boulders.castShadow = true;
    boulders.receiveShadow = true;
    const dummy = new THREE.Object3D();
    boulderPositions.forEach((b, idx) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.rot * 0.3, b.rot, b.rot * 0.2);
      dummy.scale.set(b.scale * 1.2, b.scale * 0.72, b.scale);
      dummy.updateMatrix();
      boulders.setMatrixAt(idx, dummy.matrix);
    });
    this.group.add(boulders);
  }

  applyWindShader(mat, swayAmp = 0.09, freq = 1.35) {
    const uniforms = this.windUniforms;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = uniforms.uTime;
      shader.uniforms.uWindStrength = uniforms.uWindStrength;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uWindTime;
          uniform float uWindStrength;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 windWorldPos = modelMatrix * vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            windWorldPos = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
          #endif
          float windPhase = windWorldPos.x * 0.42 + windWorldPos.z * 0.35;
          float gust = sin(uWindTime * ${freq.toFixed(2)} + windPhase) * 0.65
                     + sin(uWindTime * ${(freq * 2.15).toFixed(2)} + windPhase * 1.7 + transformed.y * 1.3) * 0.35;
          float tipMask = clamp((transformed.y + 0.9) * 0.55, 0.15, 1.0);
          transformed.x += gust * ${(swayAmp).toFixed(3)} * uWindStrength * tipMask;
          transformed.z += cos(uWindTime * ${(freq * 0.85).toFixed(2)} + windPhase * 1.2) * ${(swayAmp * 0.55).toFixed(3)} * uWindStrength * tipMask;`
        );
    };
    mat.customProgramCacheKey = () => `tree-wind-${swayAmp}-${freq}`;
    return mat;
  }

  createBarkTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    ctx.fillStyle = '#332117';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, 0, size, size);

    // Wavy vertical bark ridges and deep fissures
    for (let i = 0; i < 160; i++) {
      const baseX = Math.random() * size;
      const w = 4 + Math.random() * 14;
      const isFissure = Math.random() < 0.48;
      ctx.strokeStyle = isFissure
        ? `rgba(22, 13, 9, ${0.55 + Math.random() * 0.3})`
        : `rgba(${68 + Math.floor(Math.random() * 32)}, ${46 + Math.floor(Math.random() * 22)}, ${32 + Math.floor(Math.random() * 18)}, ${0.42 + Math.random() * 0.3})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      bCtx.strokeStyle = isFissure ? 'rgba(20,20,20,0.75)' : 'rgba(215,215,215,0.55)';
      bCtx.lineWidth = w;
      bCtx.beginPath();

      for (let y = 0; y <= size; y += 32) {
        const dx = Math.sin(y * 0.025 + i * 1.1) * 7 + (Math.random() - 0.5) * 3;
        if (y === 0) {
          ctx.moveTo(baseX + dx, y);
          bCtx.moveTo(baseX + dx, y);
        } else {
          ctx.lineTo(baseX + dx, y);
          bCtx.lineTo(baseX + dx, y);
        }
      }
      ctx.stroke();
      bCtx.stroke();
    }

    // Subtle organic moss/lichen flecks
    for (let i = 0; i < 36; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 4 + Math.random() * 10;
      ctx.fillStyle = 'rgba(72, 92, 62, 0.2)';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.65, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1, 2);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(1, 2);
    return { map, bumpMap };
  }

  createLeafBumpTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#555555';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 520; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 8 + Math.random() * 18;
      const shade = 75 + Math.floor(Math.random() * 175);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.random() * Math.PI * 2);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.72, -r * 0.15, 0, r * 0.85);
      ctx.quadraticCurveTo(-r * 0.72, -r * 0.15, 0, -r);
      ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  createLeafColorTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#6f6f6f';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 720; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 8 + Math.random() * 18;
      const shade = 110 + Math.floor(Math.random() * 145);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.random() * Math.PI * 2);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.72, -r * 0.12, 0, r * 0.88);
      ctx.quadraticCurveTo(-r * 0.72, -r * 0.12, 0, -r);
      ctx.fill();
      // Delicate central leaf vein
      ctx.strokeStyle = `rgba(255,255,255,0.28)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(0, r * 0.75);
      ctx.stroke();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createLeafSprigTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Subtle dark inner twigs so dense leaves feel organically anchored to real branches
    ctx.strokeStyle = 'rgba(56, 38, 28, 0.85)';
    ctx.lineCap = 'round';
    for (let t = 0; t < 7; t++) {
      const ang = (t / 7) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      ctx.lineWidth = 5 + Math.random() * 4;
      ctx.beginPath();
      ctx.moveTo(256, 280);
      ctx.quadraticCurveTo(
        256 + Math.cos(ang) * 70,
        256 + Math.sin(ang) * 65,
        256 + Math.cos(ang) * 145,
        256 + Math.sin(ang) * 135
      );
      ctx.stroke();
    }

    // Lush layered bouquet of 78 individual pointed leaves (darker center, sunlit outer tips)
    const totalLeaves = 78;
    for (let i = 0; i < totalLeaves; i++) {
      const layer = i / totalLeaves; // 0 = inner shaded, 1 = outer sunlit
      const ang = Math.random() * Math.PI * 2;
      const dist = (1 - layer * 0.12) * Math.pow(Math.random(), 0.58) * 172;
      const lx = 256 + Math.cos(ang) * dist;
      const ly = 256 + Math.sin(ang) * dist * 0.92;
      const r = 30 + Math.random() * 26;
      const shade = Math.floor(118 + layer * 137);

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang + Math.PI * 0.5 + (Math.random() - 0.5) * 0.85);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.66, -r * 0.16, 0, r * 0.86);
      ctx.quadraticCurveTo(-r * 0.66, -r * 0.16, 0, -r);
      ctx.fill();

      // Delicate central leaf vein for crisp close-up realism
      ctx.strokeStyle = `rgba(255,255,255,${0.18 + layer * 0.25})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.8);
      ctx.lineTo(0, r * 0.72);
      ctx.stroke();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createPineBoughTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Central woody twig
    ctx.strokeStyle = 'rgba(54, 38, 28, 0.9)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(256, 420);
    ctx.lineTo(256, 95);
    ctx.stroke();

    // Dense fanning pine needles radiating upward & outward
    for (let i = 0; i < 160; i++) {
      const t = i / 160;
      const side = i % 2 === 0 ? 1 : -1;
      const baseY = 415 - t * 310;
      const spread = (1 - t * 0.72) * (58 + Math.random() * 88);
      const len = 32 + (1 - t * 0.5) * 44;
      const shade = Math.floor(135 + t * 110 + (Math.random() - 0.5) * 25);

      ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(256 + side * Math.random() * 14, baseY);
      ctx.lineTo(256 + side * spread, baseY - len * 0.58);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createPineNeedleTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#5c5c5c';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 10 + Math.random() * 16;
      const shade = 120 + Math.floor(Math.random() * 130);
      ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * len * 0.8, y + len);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createTrees() {
    const { map: barkTex, bumpMap: barkBump } = this.createBarkTexture();
    const leafSprigTex = this.createLeafSprigTexture();
    const pineBoughTex = this.createPineBoughTexture();

    const treeSpecs = [];
    for (let i = 0; i < 136; i++) {
      const z = 8 - i * 1.26;
      const lr = i % 2 === 0 ? -1 : 1;
      const info = this.sampler.getClosestPathInfo(0, z);
      // Mix front roadside row & deeper second forest row for rich horizon depth
      const rowOffset = i % 3 === 0 ? 15.5 + ((i * 23) % 11) : 9.6 + ((i * 29) % 9);
      const baseX = info.point.x + lr * rowOffset;

      let nearBuilding = false;
      for (const bz of [-22, -48, -74, -98, -120, -138, -142, -155]) {
        if (Math.abs(z - bz) < 9.0 && Math.abs(baseX) < 22) {
          nearBuilding = true;
          break;
        }
      }
      if (nearBuilding) continue;

      const y = this.sampler.getHeightAt(baseX, z);
      treeSpecs.push({
        x: baseX,
        y,
        z,
        scale: 0.92 + ((i * 17) % 10) * 0.068,
        isAutumn: z > -28,
        isPine: z <= -28 && i % 3 === 0
      });
      this.colliders.push({ x: baseX, z, radius: 0.68 });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.36, 3.6, 10);
    const rootFlareGeo = new THREE.CylinderGeometry(0.28, 0.56, 0.72, 8);
    const branchGeo = new THREE.CylinderGeometry(0.055, 0.14, 2.3, 8);
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      bumpMap: barkBump,
      bumpScale: 0.24,
      roughness: 0.92
    });

    const broadTrees = treeSpecs.filter((t) => !t.isPine);
    const pineTrees = treeSpecs.filter((t) => t.isPine);

    // Broadleaf & Autumn Maple Trees — PURE trunks + forked branches + lush optimized leaf clusters
    const leafCardGeo = new THREE.PlaneGeometry(2.68, 2.68);
    const leafCardMat = this.applyWindShader(
      new THREE.MeshStandardMaterial({
        map: leafSprigTex,
        alphaTest: 0.25,
        side: THREE.DoubleSide,
        roughness: 0.82
      }),
      0.14,
      1.55
    );

    this.leafCardMat = leafCardMat;
    this.pineCardMat = null;
    const BRANCHES_PER_TREE = 5;
    const CARDS_PER_TREE = 18;
    const bTrunks = new THREE.InstancedMesh(trunkGeo, barkMat, broadTrees.length);
    const bRoots = new THREE.InstancedMesh(rootFlareGeo, barkMat, broadTrees.length);
    const bBranches = new THREE.InstancedMesh(branchGeo, barkMat, broadTrees.length * BRANCHES_PER_TREE);
    const bLeafCards = new THREE.InstancedMesh(leafCardGeo, leafCardMat, broadTrees.length * CARDS_PER_TREE);
    bTrunks.castShadow = true;
    bRoots.castShadow = false;
    bBranches.castShadow = false;
    bLeafCards.castShadow = false;
    bLeafCards.receiveShadow = false;

    const autumnPalette = [
      new THREE.Color('#8c4228'),
      new THREE.Color('#a6542c'),
      new THREE.Color('#bc7136'),
      new THREE.Color('#c88c42')
    ];
    const oakPalette = [
      new THREE.Color('#274235'),
      new THREE.Color('#2f5240'),
      new THREE.Color('#39624a'),
      new THREE.Color('#426e52')
    ];

    const dummy = new THREE.Object3D();

    broadTrees.forEach((tr, idx) => {
      dummy.position.set(tr.x, tr.y + 1.8 * tr.scale, tr.z);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.setScalar(tr.scale);
      dummy.updateMatrix();
      bTrunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tr.x, tr.y + 0.34 * tr.scale, tr.z);
      dummy.rotation.set(0, idx * 1.3, 0);
      dummy.scale.setScalar(tr.scale);
      dummy.updateMatrix();
      bRoots.setMatrixAt(idx, dummy.matrix);

      // 5 Forked Limbs reaching naturally up into the foliage
      for (let b = 0; b < BRANCHES_PER_TREE; b++) {
        const ang = (b * Math.PI * 2) / BRANCHES_PER_TREE + idx * 0.65;
        const spread = b < 3 ? 0.62 : 0.42;
        const yOff = b < 3 ? 2.95 : 3.55;
        dummy.position.set(
          tr.x + Math.cos(ang) * spread * tr.scale,
          tr.y + yOff * tr.scale,
          tr.z + Math.sin(ang) * spread * tr.scale
        );
        dummy.rotation.set(Math.sin(ang) * (b < 3 ? 0.64 : 0.42), ang, -Math.cos(ang) * (b < 3 ? 0.64 : 0.42));
        dummy.scale.setScalar(tr.scale * (b < 3 ? 1.0 : 0.78));
        dummy.updateMatrix();
        bBranches.setMatrixAt(idx * BRANCHES_PER_TREE + b, dummy.matrix);
      }

      // 26 Dense Multi-Angled Leaf Clusters forming an airy, organic real-tree crown
      const pal = tr.isAutumn ? autumnPalette : oakPalette;
      for (let lIdx = 0; lIdx < CARDS_PER_TREE; lIdx++) {
        const layer = lIdx / CARDS_PER_TREE;
        const golden = lIdx * 2.39996 + idx * 0.91;
        const rad = (0.28 + Math.sqrt(1 - Math.abs(layer * 1.75 - 0.85)) * 1.38 * (0.55 + ((lIdx * 37) % 10) * 0.055)) * tr.scale;
        const hOff = (3.25 + layer * 2.35 + Math.sin(lIdx * 2.1) * 0.28) * tr.scale;
        dummy.position.set(
          tr.x + Math.cos(golden) * rad,
          tr.y + hOff,
          tr.z + Math.sin(golden) * rad
        );
        dummy.rotation.set(
          -0.45 + ((lIdx * 19) % 10) * 0.1,
          golden + Math.PI * 0.5,
          -0.45 + ((lIdx * 29) % 10) * 0.09
        );
        const s = tr.scale * (0.78 + ((lIdx * 13) % 7) * 0.085);
        dummy.scale.set(s, s * 0.94, s);
        dummy.updateMatrix();
        const li = idx * CARDS_PER_TREE + lIdx;
        bLeafCards.setMatrixAt(li, dummy.matrix);
        // Subtle inner-to-outer brightness gradient for volumetric depth
        const lumShift = -0.06 + layer * 0.12;
        bLeafCards.setColorAt(
          li,
          pal[(idx + lIdx) % pal.length].clone().offsetHSL(0, 0.04, lumShift)
        );
      }
    });

    this.group.add(bTrunks, bRoots, bBranches, bLeafCards);

    // Pine / Cypress Trees — PURE trunks + dense layered alpha-cutout pine bough cards
    if (pineTrees.length > 0) {
      const PINE_CARDS = 16;
      const pTrunks = new THREE.InstancedMesh(trunkGeo, barkMat, pineTrees.length);
      const pineCardGeo = new THREE.PlaneGeometry(2.58, 2.58);
      const pineCardMat = this.applyWindShader(
        new THREE.MeshStandardMaterial({
          map: pineBoughTex,
          alphaTest: 0.28,
          side: THREE.DoubleSide,
          roughness: 0.86
        }),
        0.1,
        1.35
      );
      this.pineCardMat = pineCardMat;
      const pCards = new THREE.InstancedMesh(pineCardGeo, pineCardMat, pineTrees.length * PINE_CARDS);
      pTrunks.castShadow = true;
      pCards.castShadow = false;

      const pineColors = [
        new THREE.Color('#1f382e'),
        new THREE.Color('#27473a'),
        new THREE.Color('#305646'),
        new THREE.Color('#3a6552')
      ];

      pineTrees.forEach((tr, idx) => {
        dummy.position.set(tr.x, tr.y + 1.8 * tr.scale, tr.z);
        dummy.rotation.set(0, idx * 0.5, 0);
        dummy.scale.setScalar(tr.scale * 0.88);
        dummy.updateMatrix();
        pTrunks.setMatrixAt(idx, dummy.matrix);

        for (let c = 0; c < PINE_CARDS; c++) {
          const t = c / (PINE_CARDS - 1); // 0 bottom wide -> 1 narrow crown
          const ang = c * 2.39996 + idx * 0.7;
          const rad = (1 - t * 0.85) * 0.92 * tr.scale;
          const hy = (1.9 + t * 3.95) * tr.scale;
          dummy.position.set(
            tr.x + Math.cos(ang) * rad,
            tr.y + hy,
            tr.z + Math.sin(ang) * rad
          );
          dummy.rotation.set(-0.55 + t * 0.35, ang + Math.PI * 0.5, 0);
          const s = tr.scale * (1.28 - t * 0.72);
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          const ci = idx * PINE_CARDS + c;
          pCards.setMatrixAt(ci, dummy.matrix);
          pCards.setColorAt(ci, pineColors[c % pineColors.length]);
        }
      });

      this.group.add(pTrunks, pCards);
    }

    // Iconic foreground Autumn Maple Tree arching gracefully near Spawn Bench (pure trunk + boughs + dense leaves!)
    this.createSpawnMapleTree(barkMat, leafCardMat, autumnPalette);
  }

  createSpawnMapleTree(barkMat, leafCardMat, autumnPalette) {
    const maple = new THREE.Group();
    const mx = -6.8;
    const mz = -3.8;
    const my = this.sampler.getHeightAt(mx, mz);
    maple.position.set(mx, my, mz);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 4.6, 12), barkMat);
    trunk.position.y = 2.3;
    trunk.rotation.z = -0.14;
    trunk.castShadow = true;
    maple.add(trunk);

    const branch1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.16, 3.8, 10), barkMat);
    branch1.position.set(1.5, 4.5, 0.6);
    branch1.rotation.z = -1.12;
    branch1.rotation.y = 0.25;
    branch1.castShadow = true;
    maple.add(branch1);

    const branch2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 2.5, 10), barkMat);
    branch2.position.set(-0.75, 4.35, -0.35);
    branch2.rotation.z = 0.85;
    branch2.rotation.y = -0.3;
    branch2.castShadow = true;
    maple.add(branch2);

    const canopyGroup = new THREE.Group();
    const anchors = [
      [0.2, 5.2, 0.0, 2.1],
      [-1.0, 4.85, 0.55, 1.85],
      [1.8, 5.1, 0.78, 2.0],
      [2.85, 5.05, 0.9, 1.75],
      [1.05, 5.75, -0.35, 1.8],
      [-0.45, 5.6, -0.65, 1.7]
    ];
    // Single instanced mesh (1 draw call & 1 shader instead of 36 cloned materials!)
    const mapleCardMat = this.applyWindShader(leafCardMat.clone(), 0.16, 1.75);
    const mapleCards = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.28, 1.22),
      mapleCardMat,
      anchors.length * 6
    );
    mapleCards.castShadow = false;
    const mDummy = new THREE.Object3D();
    let mIdx = 0;
    anchors.forEach(([x, y, z, r], i) => {
      for (let c = 0; c < 6; c++) {
        const ang = (c / 6) * Math.PI * 2 + i * 0.85;
        mDummy.position.set(
          x + Math.cos(ang) * 0.62,
          y + (c - 2.5) * 0.18,
          z + Math.sin(ang) * 0.62
        );
        mDummy.rotation.set(-0.4 + c * 0.16, ang, -0.28 + c * 0.12);
        mDummy.scale.setScalar(r);
        mDummy.updateMatrix();
        mapleCards.setMatrixAt(mIdx, mDummy.matrix);
        mapleCards.setColorAt(
          mIdx,
          autumnPalette[(i + c) % autumnPalette.length]
            .clone()
            .offsetHSL(0, 0.05, -0.05 + c * 0.025)
        );
        mIdx++;
      }
    });
    canopyGroup.add(mapleCards);
    maple.add(canopyGroup);
    this.mapleCanopyGroup = canopyGroup;

    this.group.add(maple);
    this.colliders.push({ x: mx, z: mz, radius: 0.75 });
  }

  update(elapsed, winterFactor = 0) {
    this.windUniforms.uTime.value = elapsed;
    this.windUniforms.uWindStrength.value = THREE.MathUtils.lerp(1.0, 1.85, winterFactor);
    if (this.mapleCanopyGroup) {
      this.mapleCanopyGroup.rotation.z = Math.sin(elapsed * 0.95) * 0.018 * this.windUniforms.uWindStrength.value;
    }
  }

  setDayFactor(dayFactor, winterFactor = 0) {
    // Curb lights & flowers glow warmly at night and dim smoothly in daylight
    const nightIntensity = 1 - THREE.MathUtils.smoothstep(dayFactor, 0.2, 0.75);
    for (const mat of this.curbGlowMaterials) {
      mat.emissiveIntensity = THREE.MathUtils.lerp(0.05, 0.24, nightIntensity);
    }
    for (const mat of this.flowerGlowMaterials) {
      mat.emissiveIntensity = 0;
    }

    // Subtle warm sunlit terrain in day, crisp snow-frosted lawn, road & tree canopies in Winter
    if (this.terrainMat) {
      const baseDay = new THREE.Color('#fff2dd').lerp(new THREE.Color('#e6f2ff'), winterFactor * 0.92);
      const baseNight = new THREE.Color('#b8c4d8').lerp(new THREE.Color('#b7d0f0'), winterFactor * 0.9);
      this.terrainMat.color.copy(baseNight).lerp(baseDay, dayFactor);
      this.terrainMat.roughness = THREE.MathUtils.lerp(0.94, 0.72, winterFactor);
    }

    if (this.roadMat) {
      const rFrost = new THREE.Color('#ffffff').lerp(new THREE.Color('#d8ebff'), winterFactor * 0.55);
      this.roadMat.color.copy(rFrost);
      // Wet glossy reflections stronger at night, icy sheen in winter
      this.roadMat.envMapIntensity = THREE.MathUtils.lerp(2.45, 1.35, dayFactor) + winterFactor * 0.55;
    }

    if (this.leafCardMat) {
      const leafFrost = new THREE.Color('#ffffff').lerp(new THREE.Color('#d2e4fa'), winterFactor * 0.58);
      this.leafCardMat.color.copy(leafFrost);
    }
    if (this.pineCardMat) {
      const pineFrost = new THREE.Color('#ffffff').lerp(new THREE.Color('#dcebfb'), winterFactor * 0.65);
      this.pineCardMat.color.copy(pineFrost);
    }
  }
}
