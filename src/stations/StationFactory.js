import * as THREE from 'three';
import { STATIONS } from '../data/portfolioData.js';

export class StationFactory {
  constructor(scene, terrainSampler, maxAnisotropy = 8) {
    this.scene = scene;
    this.sampler = terrainSampler;
    this.maxAnisotropy = maxAnisotropy;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.emissiveNightMaterials = [];
    this.signMaterials = [];
    this.colliders = [];
    this.animatedTrophy = null;
    this.animatedFlag = null;

    this.stoneTex = this.createMasonryTexture('#c9bfa8', '#9e927c', 8, 6);
    this.fortStoneTex = this.createMasonryTexture('#5c5347', '#3f3830', 10, 8);
    this.concreteTex = this.createMasonryTexture('#2b3342', '#1d232e', 6, 4);
    this.mullionWinTex = this.createMullionedWindowTexture('#e8c17d', '#2b241d');

    this.buildAllStations();
    this.buildFuturisticSkyline();
  }

  polishTexture(tex) {
    if (!tex) return tex;
    tex.anisotropy = this.maxAnisotropy;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    return tex;
  }

  createMasonryTexture(baseHex, mortarHex, rows = 8, cols = 6) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = mortarHex;
    ctx.fillRect(0, 0, size, size);

    const rowH = size / rows;
    const colW = size / cols;
    const baseCol = new THREE.Color(baseHex);

    let seed = rows * 31 + cols * 17;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        // Gentle architectural tonal variation (no noisy contrast blocks)
        const lum = 0.965 + nextRand() * 0.065;
        const cObj = baseCol.clone().multiplyScalar(lum);
        ctx.fillStyle = `#${cObj.getHexString()}`;
        ctx.fillRect(c * colW + offset + 2.5, r * rowH + 2.5, colW - 5, rowH - 5);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.polishTexture(tex);
  }

  createMullionedWindowTexture(glowHex = '#ffcb74', frameHex = '#2a2016') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#fff4cf');
    grad.addColorStop(0.55, glowHex);
    grad.addColorStop(1, '#c97a26');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);

    // Outer frame & classic multi-pane mullions
    ctx.strokeStyle = frameHex;
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 238, 366);

    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(128, 12);
    ctx.lineTo(128, 372);
    ctx.moveTo(12, 132);
    ctx.lineTo(244, 132);
    ctx.moveTo(12, 254);
    ctx.lineTo(244, 254);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.polishTexture(tex);
  }

  createSignTexture(title, subtitle, accentColor, bgColor = '#0c1326') {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 768, 256);

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 748, 236);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (subtitle) {
      ctx.font = 'bold 64px Poppins, Inter, sans-serif';
      ctx.fillText(title, 384, 102);
      ctx.fillStyle = accentColor;
      ctx.font = '600 40px Inter, sans-serif';
      ctx.fillText(subtitle, 384, 178);
    } else {
      ctx.font = 'bold 76px Poppins, Inter, sans-serif';
      ctx.fillText(title, 384, 130);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.polishTexture(tex);
  }

  createSkyscraperWindowTexture(accent = '#ffb347') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0b1224';
    ctx.fillRect(0, 0, 256, 512);

    // Smooth architectural window bands instead of tiny high-contrast dots that shimmer at distance
    for (let y = 20; y < 492; y += 28) {
      ctx.fillStyle = y % 56 === 0 ? accent : '#e5be82';
      ctx.globalAlpha = 0.36;
      ctx.fillRect(22, y, 92, 10);
      ctx.fillRect(142, y, 92, 10);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.polishTexture(tex);
  }

  makeWindowMat(colorHex = '#ffbd59', intensity = 1.0) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: intensity,
      roughness: 0.25,
      metalness: 0.1
    });
    this.emissiveNightMaterials.push({ mat, night: intensity, day: 0.12 });
    return mat;
  }

  makeMullionedWindowMat(nightIntensity = 1.05) {
    const mat = new THREE.MeshStandardMaterial({
      map: this.mullionWinTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: this.mullionWinTex,
      emissiveIntensity: nightIntensity,
      roughness: 0.22,
      metalness: 0.12
    });
    this.emissiveNightMaterials.push({ mat, night: nightIntensity, day: 0.2 });
    return mat;
  }

  makeSignMat(title, subtitle, accent, bg = '#0b1224', nightIntensity = 1.6) {
    const tex = this.createSignTexture(title, subtitle, accent, bg);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: tex,
      emissiveIntensity: nightIntensity,
      roughness: 0.35
    });
    this.signMaterials.push({ mat, night: nightIntensity, day: 0.42 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: bg, roughness: 0.55 });
    return [edgeMat, edgeMat, edgeMat, edgeMat, mat, mat];
  }

  buildAllStations() {
    for (const station of STATIONS) {
      const [bx, , bz] = station.buildingPos;
      const groundY = this.sampler.getHeightAt(bx, bz);
      const container = new THREE.Group();
      container.position.set(bx, groundY, bz);
      container.rotation.y = station.buildingRotY;

      if (station.id === 'university') this.buildBhiUniversity(container, station);
      else if (station.id === 'route') this.buildRouteAcademy(container, station);
      else if (station.id === 'orange') this.buildOrangeDigitalCenter(container, station);
      else if (station.id === 'iti') this.buildItiCampus(container, station);
      else if (station.id === 'army') this.buildArmyOutpost(container, station);
      else if (station.id === 'certificates') this.buildCertificatesGallery(container, station);
      else if (station.id === 'achievements') this.buildAchievementsPavilion(container, station);
      else if (station.id === 'next-chapter') this.buildNextChapterSummit(container, station);

      this.group.add(container);
      this.colliders.push(station.collider);
    }
  }

  buildBhiUniversity(root, station) {
    // Modeled closely after the real BHI (Beheira Higher Institute of Engineering & Technology) building
    const stuccoTex = this.createMasonryTexture('#c9bda2', '#b7ab91', 6, 4);
    const beigeMat = new THREE.MeshStandardMaterial({
      map: stuccoTex,
      roughness: 0.88
    });
    const slabMat = new THREE.MeshStandardMaterial({ color: '#b5a88e', roughness: 0.82 });
    const brownTrimMat = new THREE.MeshStandardMaterial({ color: '#7d4330', roughness: 0.72 });
    const plazaMat = new THREE.MeshStandardMaterial({ color: '#75757a', roughness: 0.9 });
    const winFrameMat = new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: 0.45, metalness: 0.25 });
    const winGlassMat = new THREE.MeshStandardMaterial({
      color: '#1e2836',
      emissive: new THREE.Color('#f0c67a'),
      emissiveIntensity: 0.34,
      roughness: 0.22,
      metalness: 0.45
    });
    this.emissiveNightMaterials.push({ mat: winGlassMat, night: 0.48, day: 0.05 });

    // Paved courtyard plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.36, 9.6), plazaMat);
    plinth.position.y = 0.18;
    plinth.receiveShadow = true;
    root.add(plinth);

    const floors = 6;
    const floorH = 1.48;
    const totalH = floors * floorH + 0.55; // ~9.4m tall iconic institute mass

    const buildWing = (w, d, cols, posX, posZ, rotY, isCenter = false) => {
      const wing = new THREE.Group();
      wing.position.set(posX, 0.36, posZ);
      wing.rotation.y = rotY;

      // Main beige stucco mass
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), beigeMat);
      body.position.y = totalH / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      wing.add(body);

      // Slight rooftop parapet cap
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.28, d + 0.16), slabMat);
      parapet.position.y = totalH + 0.14;
      wing.add(parapet);

      // Horizontal floor slab bands separating the 6 stories
      for (let f = 1; f <= floors; f++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, d + 0.12), slabMat);
        band.position.y = f * floorH;
        wing.add(band);
      }

      // Vertical terracotta-brown pilasters between window bays (ground to roof)
      const bayW = w / cols;
      for (let c = 0; c <= cols; c++) {
        const px = -w / 2 + c * bayW;
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.28, totalH + 0.12, 0.22), brownTrimMat);
        pil.position.set(px, totalH / 2 + 0.06, d / 2 + 0.05);
        pil.castShadow = true;
        wing.add(pil);
      }

      // Grid of recessed dark-framed windows across all 6 floors
      for (let f = 0; f < floors; f++) {
        const wy = f * floorH + floorH * 0.56;
        for (let c = 0; c < cols; c++) {
          if (isCenter && f === 0) continue; // Entrance door goes here
          const wx = -w / 2 + (c + 0.5) * bayW;
          const winW = isCenter ? 0.95 : 1.02;
          const winH = isCenter ? 0.62 : 0.72;

          const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.1, winH + 0.1, 0.08), winFrameMat);
          frame.position.set(wx, wy, d / 2 + 0.045);
          wing.add(frame);

          const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), winGlassMat);
          glass.position.set(wx, wy, d / 2 + 0.095);
          wing.add(glass);
        }
      }

      root.add(wing);
      return wing;
    };

    // V-shaped 3-part institute silhouette matching the real photo
    buildWing(3.4, 3.8, 1, 0, -1.55, 0, true); // Central stairwell core
    buildWing(6.2, 3.5, 4, -4.15, 0.55, 0.42, false); // Left angled wing
    buildWing(6.2, 3.5, 4, 4.15, 0.55, -0.42, false); // Right angled wing

    // Ground-floor covered entrance canopy & dark doorway in center core
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.24, 1.55), brownTrimMat);
    canopy.position.set(0, 2.02, 0.9);
    canopy.castShadow = true;
    root.add(canopy);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.66, 0.14), winFrameMat);
    door.position.set(0, 1.19, 0.36);
    root.add(door);

    // Clean BHI title-only sign (details appear in station popup)
    const signMat = this.makeSignMat('BHI', '', '#f5b041', '#5a2e1e', 1.35);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.25, 0.22), signMat);
    sign.position.set(0, 2.85, 1.92);
    root.add(sign);

    // Trimmed lollipop/cube green hedges along front courtyard like the real photo
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4f3a29', roughness: 0.9 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#4f6d34', roughness: 0.88 });
    for (const hx of [-5.2, -3.1, -1.3, 1.6, 3.6, 5.4]) {
      const hTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.95, 6), trunkMat);
      hTrunk.position.set(hx, 0.82, 3.85);
      root.add(hTrunk);
      const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.78), hedgeMat);
      hTop.position.set(hx, 1.5, 3.85);
      hTop.castShadow = true;
      root.add(hTop);
    }
  }

  buildRouteAcademy(root, station) {
    // Sleek modern tech academy matched to the real ROUTE royal-blue (#003399) & white logo
    const routeBlue = '#003399';
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.42, metalness: 0.06 });
    const royalBlueMat = new THREE.MeshStandardMaterial({ color: routeBlue, roughness: 0.36, metalness: 0.18 });
    const deepSlateMat = new THREE.MeshStandardMaterial({ color: '#1b263d', roughness: 0.45, metalness: 0.55 });
    const plazaMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.88 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#123e8a',
      emissive: new THREE.Color('#2563eb'),
      emissiveIntensity: 0.24,
      roughness: 0.14,
      metalness: 0.78
    });
    this.emissiveNightMaterials.push({ mat: glassMat, night: 0.36, day: 0.06 });
    const interiorGlow = this.makeMullionedWindowMat(0.62);

    // Clean stone plaza base
    const base = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.42, 9.2), plazaMat);
    base.position.y = 0.21;
    base.receiveShadow = true;
    root.add(base);

    // Main crisp white architectural volume
    const body = new THREE.Mesh(new THREE.BoxGeometry(11.6, 6.4, 7.2), whiteMat);
    body.position.set(0, 3.62, -0.1);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    // Bold ROUTE royal-blue architectural cornice cap & overhanging frame
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 7.8), royalBlueMat);
    roofCap.position.set(0, 7.1, 0.05);
    roofCap.castShadow = true;
    root.add(roofCap);

    // Royal-blue side framing piers
    for (const sx of [-5.75, 5.75]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.85, 7.6), royalBlueMat);
      pier.position.set(sx, 3.82, 0.05);
      pier.castShadow = true;
      root.add(pier);
    }

    // Large reflective blue curtain-wall glass facade
    const glassFront = new THREE.Mesh(new THREE.BoxGeometry(10.1, 4.9, 0.16), glassMat);
    glassFront.position.set(0, 3.85, 3.52);
    root.add(glassFront);

    // Clean architectural white/slate mullions (staggered Z so intersections never z-fight)
    for (let mx = -4.0; mx <= 4.0; mx += 2.0) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.05, 0.24), whiteMat);
      vBar.position.set(mx, 3.85, 3.6);
      root.add(vBar);
    }
    for (const my of [2.45, 3.85, 5.25]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.14, 0.2), deepSlateMat);
      hBar.position.set(0, my, 3.57);
      root.add(hBar);
    }

    // Warm lobby entrance beneath cantilevered royal-blue canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 2.0), royalBlueMat);
    canopy.position.set(0, 2.55, 4.35);
    canopy.castShadow = true;
    root.add(canopy);
    for (const cx of [-2.4, 2.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 0.22), deepSlateMat);
      col.position.set(cx, 1.45, 5.1);
      root.add(col);
    }
    const lobby = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.95), interiorGlow);
    lobby.position.set(0, 1.42, 3.63);
    root.add(lobby);

    // Real ROUTE logo mounted cleanly on the front royal-blue facade banner
    const logoLoader = new THREE.TextureLoader();
    const logoTex = this.polishTexture(logoLoader.load('./images/route-logo.jpg'));
    logoTex.colorSpace = THREE.SRGBColorSpace;
    const logoMat = new THREE.MeshStandardMaterial({
      map: logoTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: logoTex,
      emissiveIntensity: 0.62,
      roughness: 0.22
    });
    this.signMaterials.push({ mat: logoMat, night: 0.78, day: 0.18 });

    const logoFrame = new THREE.Mesh(new THREE.BoxGeometry(4.85, 2.48, 0.2), whiteMat);
    logoFrame.position.set(0, 5.78, 3.68);
    root.add(logoFrame);

    const logoPlate = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.26), logoMat);
    logoPlate.position.set(0, 5.78, 3.79);
    root.add(logoPlate);

    // Subtle green planter shrubs framing the entrance
    const shrubMat = new THREE.MeshStandardMaterial({ color: '#2e4e38', roughness: 0.9 });
    for (const px of [-3.6, 3.6]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.72), whiteMat);
      box.position.set(px, 0.62, 4.15);
      root.add(box);
      const bush = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.36, 0.52), shrubMat);
      bush.position.set(px, 0.98, 4.15);
      root.add(bush);
    }
  }

  buildOrangeDigitalCenter(root, station) {
    // Sleek modern Orange Digital Center hub in exact brand colors (#FF7900 Orange, #111318 Black, #F8FAFC White)
    const blackMat = new THREE.MeshStandardMaterial({
      color: '#111318',
      roughness: 0.48,
      metalness: 0.52
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: '#f4f6f9',
      roughness: 0.72,
      metalness: 0.08
    });
    const orangeMat = new THREE.MeshStandardMaterial({
      color: '#ff7900',
      emissive: new THREE.Color('#ff6a00'),
      emissiveIntensity: 0.28,
      roughness: 0.36,
      metalness: 0.22
    });
    this.emissiveNightMaterials.push({ mat: orangeMat, night: 0.45, day: 0.08 });

    const orangeGlowStrip = new THREE.MeshStandardMaterial({
      color: '#ff9a3c',
      emissive: new THREE.Color('#ff7900'),
      emissiveIntensity: 1.85,
      roughness: 0.2
    });
    this.emissiveNightMaterials.push({ mat: orangeGlowStrip, night: 1.9, day: 0.25 });

    const glassMat = new THREE.MeshStandardMaterial({
      color: '#1a2230',
      emissive: new THREE.Color('#ff8c2a'),
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.72
    });
    this.emissiveNightMaterials.push({ mat: glassMat, night: 0.35, day: 0.05 });

    // Raised modern dark concrete plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.48, 8.6), blackMat);
    plinth.position.y = 0.24;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    root.add(plinth);

    // Main architectural white & black volume
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(10.2, 6.2, 6.6), blackMat);
    mainBody.position.set(0, 3.58, -0.4);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    root.add(mainBody);

    // Recessed clean white upper gallery band
    const whiteBand = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.35, 0.24), whiteMat);
    whiteBand.position.set(0, 4.95, 2.86);
    root.add(whiteBand);

    // Bold Orange cantilevered frame & vertical architectural fins
    const topCanopy = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.48, 2.6), orangeMat);
    topCanopy.position.set(0, 6.65, 2.5);
    topCanopy.castShadow = true;
    root.add(topCanopy);

    const midAwning = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.24, 1.8), orangeMat);
    midAwning.position.set(0, 3.25, 3.55);
    midAwning.castShadow = true;
    root.add(midAwning);

    for (const fx of [-4.85, 4.85]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.4, 1.25), orangeMat);
      fin.position.set(fx, 3.58, 2.95);
      fin.castShadow = true;
      root.add(fin);
    }

    // Crisp glowing Orange horizontal accent LED strips
    const stripTop = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.1, 0.12), orangeGlowStrip);
    stripTop.position.set(0, 6.38, 3.76);
    root.add(stripTop);

    const stripEntry = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.08, 0.12), orangeGlowStrip);
    stripEntry.position.set(0, 3.16, 4.42);
    root.add(stripEntry);

    // Full-width modern glass curtain wall (ground floor entrance)
    const curtainGlass = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.6, 0.18), glassMat);
    curtainGlass.position.set(0, 1.8, 2.88);
    root.add(curtainGlass);

    // Clean black vertical mullions dividing the glass facade
    for (let mx = -3.0; mx <= 3.0; mx += 1.5) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.68, 0.26), blackMat);
      mullion.position.set(mx, 1.8, 2.9);
      root.add(mullion);
    }

    // Iconic Orange Digital Center Logo mounted cleanly on the white upper facade
    const logoLoader = new THREE.TextureLoader();
    const logoTex = this.polishTexture(logoLoader.load('./images/orange-logo.jpg'));
    logoTex.colorSpace = THREE.SRGBColorSpace;
    const logoMat = new THREE.MeshStandardMaterial({
      map: logoTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: logoTex,
      emissiveIntensity: 0.42,
      roughness: 0.28
    });
    this.signMaterials.push({ mat: logoMat, night: 0.55, day: 0.12 });

    const logoPanel = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.1), logoMat);
    logoPanel.position.set(0, 4.95, 3.02);
    root.add(logoPanel);

    // Warm Orange entrance wash light
    const entryLight = new THREE.PointLight('#ff8c2a', 8.5, 14, 1.6);
    entryLight.position.set(0, 3.0, 4.2);
    root.add(entryLight);
  }

  buildItiCampus(root, station) {
    // Modeled closely after the real ITI / Creativa Innovation Hub building
    const sandStoneTex = this.createMasonryTexture('#d4b276', '#b39058', 8, 6);
    const silverPanelTex = this.createMasonryTexture('#c5cdd7', '#a7b2c0', 4, 5);

    const plazaMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.88 });
    const redTowerMat = new THREE.MeshStandardMaterial({ color: '#ba222f', roughness: 0.45, metalness: 0.12 });
    const sandStoneMat = new THREE.MeshStandardMaterial({
      map: sandStoneTex,
      roughness: 0.85
    });
    const navyColMat = new THREE.MeshStandardMaterial({ color: '#18254a', roughness: 0.42, metalness: 0.35 });
    const whiteSlabMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.38, metalness: 0.08 });
    const silverMat = new THREE.MeshStandardMaterial({
      map: silverPanelTex,
      roughness: 0.38,
      metalness: 0.32
    });
    const blueGlassMat = new THREE.MeshStandardMaterial({
      color: '#1b47a8',
      emissive: new THREE.Color('#1d4ed8'),
      emissiveIntensity: 0.32,
      roughness: 0.12,
      metalness: 0.75
    });
    this.emissiveNightMaterials.push({ mat: blueGlassMat, night: 0.42, day: 0.08 });
    const darkWinMat = new THREE.MeshStandardMaterial({
      color: '#102145',
      emissive: new THREE.Color('#1e40af'),
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: 0.65
    });
    this.emissiveNightMaterials.push({ mat: darkWinMat, night: 0.38, day: 0.08 });
    const railGlassMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      metalness: 0.2
    });
    const railMetalMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7, roughness: 0.35 });

    // Paved gray plaza base
    const base = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.42, 9.8), plazaMat);
    base.position.y = 0.21;
    base.receiveShadow = true;
    root.add(base);

    // 1. Two tall signature crimson-red flanking towers with vertical glass slits
    for (const tx of [-5.55, 5.55]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.15, 8.35, 7.6), redTowerMat);
      tower.position.set(tx, 4.58, 0.1);
      tower.castShadow = true;
      tower.receiveShadow = true;
      root.add(tower);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.16, 7.72), redTowerMat);
      cap.position.set(tx, 8.8, 0.1);
      root.add(cap);

      // Vertical recessed dark window slit on front face
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.12), darkWinMat);
      slit.position.set(tx + (tx < 0 ? 0.55 : -0.55), 4.45, 3.88);
      root.add(slit);
    }

    // 2. Ground floor — warm honey-sand limestone masonry volume
    const groundBody = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.75, 6.6), sandStoneMat);
    groundBody.position.set(0, 1.8, -0.35);
    groundBody.castShadow = true;
    groundBody.receiveShadow = true;
    root.add(groundBody);

    // Narrow dark vertical windows on ground floor limestone
    for (const wx of [-2.9, -0.8, 1.4, 3.2]) {
      const gWin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.75, 0.12), darkWinMat);
      gWin.position.set(wx, 1.78, 2.98);
      root.add(gWin);
    }

    // Deep navy-blue square structural columns across front & second tier
    const colXs = [-3.95, -2.0, -0.05, 1.9, 3.85];
    for (const cx of colXs) {
      const gCol = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.85, 0.56), navyColMat);
      gCol.position.set(cx, 1.84, 3.65);
      gCol.castShadow = true;
      root.add(gCol);

      // Upper tier navy columns supporting top silver floor (right side visible like photo)
      if (cx >= 1.8 || cx <= -3.9) {
        const uCol = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.55, 0.56), navyColMat);
        uCol.position.set(cx, 4.78, 3.65);
        uCol.castShadow = true;
        root.add(uCol);
      }
    }

    // 3. Middle projecting floor — crisp white cantilevered slabs + royal-blue glass curtain wall
    const lowerSlab = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.44, 2.25), whiteSlabMat);
    lowerSlab.position.set(-1.15, 3.28, 3.35);
    lowerSlab.castShadow = true;
    root.add(lowerSlab);

    const upperSlab = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.48, 2.25), whiteSlabMat);
    upperSlab.position.set(-1.15, 5.76, 3.35);
    upperSlab.castShadow = true;
    root.add(upperSlab);

    // Royal-blue reflective curtain wall box
    const curtainBox = new THREE.Mesh(new THREE.BoxGeometry(5.95, 2.1, 1.95), blueGlassMat);
    curtainBox.position.set(-1.15, 4.52, 3.35);
    root.add(curtainBox);

    // Crisp curtain-wall grid mullions (staggered Z against coplanar z-fighting)
    for (let mx = -3.9; mx <= 1.65; mx += 0.92) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.14, 0.09), navyColMat);
      vBar.position.set(mx, 4.52, 4.36);
      root.add(vBar);
    }
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.06, 0.07), navyColMat);
    hBar.position.set(-1.15, 4.52, 4.34);
    root.add(hBar);

    // Metal railing along open right balcony above limestone base
    const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.06, 0.06), railMetalMat);
    balconyRail.position.set(3.2, 3.75, 3.62);
    root.add(balconyRail);
    for (const rx of [2.1, 2.8, 3.5, 4.2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.05), railMetalMat);
      post.position.set(rx, 3.48, 3.62);
      root.add(post);
    }

    // 4. Top floor — clean silver-grey aluminum cladding panels with tall narrow vertical windows
    const topFloor = new THREE.Mesh(new THREE.BoxGeometry(9.35, 2.65, 7.1), silverMat);
    topFloor.position.set(0, 7.28, -0.05);
    topFloor.castShadow = true;
    topFloor.receiveShadow = true;
    root.add(topFloor);

    // Thin top parapet edge
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(9.45, 0.16, 7.2), whiteSlabMat);
    roofTrim.position.set(0, 8.64, -0.05);
    root.add(roofTrim);

    // Row of tall vertical recessed windows on top silver facade
    for (const wx of [-3.3, -2.0, -0.5, 1.5, 2.65, 3.75]) {
      const tWin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.38, 0.12), darkWinMat);
      tWin.position.set(wx, 7.22, 3.52);
      root.add(tWin);
    }

    // Glass-balustrade balcony right above the white projecting overhang
    const balGlass = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.68, 0.06), railGlassMat);
    balGlass.position.set(-1.15, 6.32, 4.4);
    root.add(balGlass);
    const balTop = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.08), railMetalMat);
    balTop.position.set(-1.15, 6.68, 4.4);
    root.add(balTop);

    // Low green shrub planters flanking the front plaza
    const shrubMat = new THREE.MeshStandardMaterial({ color: '#2b4a33', roughness: 0.9 });
    for (const px of [-3.1, -0.9, 1.2, 3.2]) {
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), shrubMat);
      shrub.position.set(px, 0.56, 4.25);
      shrub.scale.set(1.2, 0.68, 1.0);
      shrub.castShadow = true;
      root.add(shrub);
    }

    // Official ITI Logo mounted cleanly on a crisp white facade plate (no extra details on sign)
    const itiLogoLoader = new THREE.TextureLoader();
    const itiLogoTex = this.polishTexture(itiLogoLoader.load('./images/iti-logo.png'));
    itiLogoTex.colorSpace = THREE.SRGBColorSpace;
    const itiLogoMat = new THREE.MeshStandardMaterial({
      map: itiLogoTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: itiLogoTex,
      emissiveIntensity: 0.35,
      transparent: true,
      roughness: 0.25
    });
    this.signMaterials.push({ mat: itiLogoMat, night: 0.55, day: 0.12 });

    const itiPlateBg = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.35, 0.18),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })
    );
    itiPlateBg.position.set(-1.05, 7.68, 3.68);
    root.add(itiPlateBg);

    const itiLogoPlate = new THREE.Mesh(new THREE.PlaneGeometry(4.35, 2.0), itiLogoMat);
    itiLogoPlate.position.set(-1.05, 7.68, 3.79);
    root.add(itiLogoPlate);
  }

  buildArmyOutpost(root, station) {
    // Modeled closely after the iconic Citadel of Qaitbay, Alexandria
    const qaitbayTex = this.createMasonryTexture('#dac7a2', '#c5b08a', 10, 8);
    const stoneMat = new THREE.MeshStandardMaterial({
      map: qaitbayTex,
      roughness: 0.9
    });
    const trimStoneMat = new THREE.MeshStandardMaterial({ color: '#c4af86', roughness: 0.85 });
    const plazaMat = new THREE.MeshStandardMaterial({ color: '#8f8778', roughness: 0.92 });
    const darkOpeningMat = new THREE.MeshStandardMaterial({ color: '#1b1815', roughness: 0.92 });
    const ironMat = new THREE.MeshStandardMaterial({ color: '#1f2226', roughness: 0.45, metalness: 0.72 });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.65, roughness: 0.35 });

    // Paved sandstone courtyard
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.32, 9.8), plazaMat);
    plaza.position.y = 0.16;
    plaza.receiveShadow = true;
    root.add(plaza);

    // Main golden-cream limestone keep
    const keep = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.4, 6.8), stoneMat);
    keep.position.set(0, 3.02, -0.35);
    keep.castShadow = true;
    keep.receiveShadow = true;
    root.add(keep);

    // Continuous row of rounded Mamluk crenellations (merlons) along top front & back
    const merlonGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.62, 8);
    for (let mx = -4.2; mx <= 4.2; mx += 0.84) {
      if (Math.abs(mx) < 1.35) continue; // Center watchtower occupies middle
      const mFront = new THREE.Mesh(merlonGeo, stoneMat);
      mFront.position.set(mx, 6.0, 2.9);
      mFront.castShadow = true;
      root.add(mFront);
    }

    // Two tall cylindrical corner towers with flared corbeled collar & rounded battlements
    for (const tx of [-5.0, 5.0]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.56, 6.55, 18), stoneMat);
      tower.position.set(tx, 3.55, 2.3);
      tower.castShadow = true;
      tower.receiveShadow = true;
      root.add(tower);

      // Corbeled flaring upper ring (machicolation gallery)
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.38, 0.68, 18), trimStoneMat);
      collar.position.set(tx, 6.32, 2.3);
      collar.castShadow = true;
      root.add(collar);

      const upperDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.58, 0.55, 18), stoneMat);
      upperDrum.position.set(tx, 6.92, 2.3);
      root.add(upperDrum);

      // Rounded merlons ringing the top of each cylindrical tower
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI * 2) / 10;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.48, 8), stoneMat);
        m.position.set(tx + Math.cos(ang) * 1.4, 7.4, 2.3 + Math.sin(ang) * 1.4);
        root.add(m);
      }

      // Narrow vertical arrow-slit windows on front of each tower
      for (const wy of [2.5, 4.35]) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.14), darkOpeningMat);
        slit.position.set(tx, wy, 3.82);
        root.add(slit);
      }
    }

    // Tall central rectangular watchtower with signature twin arched openings & flagpole
    const centerTower = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.15, 2.2), stoneMat);
    centerTower.position.set(0, 6.52, 1.95);
    centerTower.castShadow = true;
    root.add(centerTower);

    // Rounded merlons crowning the central watchtower
    for (let mx = -1.0; mx <= 1.0; mx += 0.5) {
      const cm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.42, 8), stoneMat);
      cm.position.set(mx, 7.78, 2.9);
      root.add(cm);
    }

    // Twin dark arched gallery openings
    for (const ax of [-0.52, 0.52]) {
      const archRect = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.92, 0.14), darkOpeningMat);
      archRect.position.set(ax, 6.55, 3.04);
      root.add(archRect);
      const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.14, 12), darkOpeningMat);
      archTop.rotation.x = Math.PI / 2;
      archTop.position.set(ax, 7.0, 3.04);
      root.add(archTop);
    }

    // Slim central flagpole rising from the watchtower
    const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 3.2, 6), poleMat);
    flagpole.position.set(0, 9.15, 1.95);
    root.add(flagpole);

    // Central pointed-arch recessed portal entrance
    const portalRecess = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.65, 0.28), trimStoneMat);
    portalRecess.position.set(0, 1.64, 3.06);
    root.add(portalRecess);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.85, 0.18), darkOpeningMat);
    door.position.set(0, 1.24, 3.16);
    root.add(door);
    const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.59, 0.59, 0.18, 12), darkOpeningMat);
    doorArch.rotation.x = Math.PI / 2;
    doorArch.position.set(0, 2.15, 3.16);
    root.add(doorArch);

    // Scattered small arrow-slit & arched openings across main limestone wall
    for (const [wx, wy, h] of [
      [-2.9, 4.1, 0.62], [-1.8, 4.1, 0.62], [1.8, 4.1, 0.62], [2.9, 4.1, 0.62],
      [-2.5, 2.35, 0.52], [2.5, 2.35, 0.52],
      [-3.5, 1.45, 0.45], [-2.9, 1.45, 0.45], [2.9, 1.45, 0.45], [3.5, 1.45, 0.45]
    ]) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.12), darkOpeningMat);
      slit.position.set(wx, wy, 3.08);
      root.add(slit);
    }

    // Two historic black iron cannons flanking the entrance walkway on low sandstone plinths
    for (const side of [-1, 1]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.36, 0.95), trimStoneMat);
      plinth.position.set(side * 2.95, 0.5, 4.15);
      plinth.castShadow = true;
      root.add(plinth);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.35, 12), ironMat);
      barrel.rotation.z = Math.PI / 2 - side * 0.08;
      barrel.position.set(side * 2.95, 0.84, 4.15);
      barrel.castShadow = true;
      root.add(barrel);
    }

    // Front facade sign matched to warm Alexandrian limestone & deep bronze
    const signMat = this.makeSignMat('Army Service', '', '#e8d5ae', '#3a2f22', 1.0);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.15, 0.18), signMat);
    sign.position.set(0, 4.45, 3.16);
    root.add(sign);
  }

  buildCertificatesGallery(root, station) {
    // Sleek Emerald & Gold Glass Gallery building dedicated to Certificates
    const darkMarble = new THREE.MeshStandardMaterial({ color: '#141d26', roughness: 0.42, metalness: 0.35 });
    const emeraldTrim = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: new THREE.Color('#059669'),
      emissiveIntensity: 0.85,
      roughness: 0.25
    });
    this.emissiveNightMaterials.push({ mat: emeraldTrim, night: 0.95, day: 0.18 });

    const goldMat = new THREE.MeshStandardMaterial({ color: '#d4a359', metalness: 0.82, roughness: 0.28 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#0f2926',
      emissive: new THREE.Color('#10b981'),
      emissiveIntensity: 0.25,
      roughness: 0.15,
      metalness: 0.72
    });
    this.emissiveNightMaterials.push({ mat: glassMat, night: 0.42, day: 0.08 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.45, 7.2), darkMarble);
    base.position.y = 0.22;
    base.receiveShadow = true;
    root.add(base);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 5.2, 5.6), darkMarble);
    hall.position.set(0, 3.0, -0.3);
    hall.castShadow = true;
    root.add(hall);

    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.22), glassMat);
    glassWall.position.set(0, 2.35, 2.52);
    root.add(glassWall);

    // 4 sleek gold pillars flanking the certificate frames inside
    for (const px of [-3.2, -1.05, 1.05, 3.2]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.9, 10), goldMat);
      pillar.position.set(px, 2.85, 2.75);
      root.add(pillar);
    }

    // Floating emerald crown frame & rooftop sign
    const crown = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.28, 6.2), emeraldTrim);
    crown.position.set(0, 5.72, -0.1);
    root.add(crown);

    const signMat = this.makeSignMat('Certificates', '', '#10b981', '#0c1f1b', 1.35);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.4, 0.24), signMat);
    sign.position.set(0, 6.75, 2.2);
    root.add(sign);

    const glowLight = new THREE.PointLight('#34d399', 7.5, 13, 1.6);
    glowLight.position.set(0, 3.1, 3.8);
    root.add(glowLight);
  }

  buildAchievementsPavilion(root, station) {
    const marbleMat = new THREE.MeshStandardMaterial({
      map: this.stoneTex,
      color: '#cfd6eb',
      roughness: 0.42,
      metalness: 0.22
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#ffd166',
      emissive: new THREE.Color('#d97706'),
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.92
    });
    this.emissiveNightMaterials.push({ mat: goldMat, night: 0.5, day: 0.12 });

    // Multi-tiered rotunda base
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.6, 0.35, 32), marbleMat);
    step1.position.y = 0.175;
    step1.receiveShadow = true;
    root.add(step1);

    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.9, 0.32, 32), marbleMat);
    step2.position.y = 0.5;
    step2.receiveShadow = true;
    root.add(step2);

    // 6 Classical fluted marble columns supporting an ornate circular canopy ring
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI * 2) / 6;
      const cx = Math.cos(ang) * 3.15;
      const cz = Math.sin(ang) * 3.15;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 12), marbleMat);
      col.position.set(cx, 2.75, cz);
      col.castShadow = true;
      root.add(col);
    }

    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.26, 12, 36), marbleMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 4.95;
    crownRing.castShadow = true;
    root.add(crownRing);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.45, 1.75, 16), marbleMat);
    pedestal.position.y = 1.45;
    pedestal.castShadow = true;
    root.add(pedestal);

    // 3D Golden Trophy
    const trophy = new THREE.Group();
    trophy.position.set(0, 2.45, 0);

    const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.35, 16), goldMat);
    trophy.add(tBase);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.72, 12), goldMat);
    stem.position.y = 0.52;
    trophy.add(stem);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.38, 1.18, 20), goldMat);
    cup.position.y = 1.38;
    trophy.add(cup);

    for (const side of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 18, Math.PI), goldMat);
      handle.position.set(side * 0.78, 1.42, 0);
      handle.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      trophy.add(handle);
    }

    root.add(trophy);
    this.animatedTrophy = trophy;

    const signMat = this.makeSignMat('Achievements', '', '#e2d4a8', '#1c2233', 1.05);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.35, 0.2), signMat);
    sign.position.set(0, 5.75, 0);
    root.add(sign);
  }

  buildNextChapterSummit(root, station) {
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.concreteTex,
      roughness: 0.62
    });
    const goldGlow = this.makeWindowMat('#ffb347', 2.4);

    // Flush ground-level circular overlook plaza matching TerrainSampler terraceTop exactly
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.2, 0.16, 36), stoneMat);
    terrace.position.y = -0.08;
    terrace.receiveShadow = true;
    root.add(terrace);

    // Decorative curved stone balustrade posts around overlook back edge
    for (let i = -5; i <= 5; i++) {
      const ang = Math.PI + i * 0.22;
      const px = Math.sin(ang) * 8.15;
      const pz = Math.cos(ang) * 8.15;
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.95, 8), stoneMat);
      bal.position.set(px, 0.52, pz);
      root.add(bal);
    }

    // Glowing monumental summit arch resting directly on the plaza
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.24, 12, 32, Math.PI), goldGlow);
    arch.position.set(0, 0.06, -3.5);
    root.add(arch);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.14, 8.2, 10),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.2 })
    );
    pole.position.set(0, 3.8, -3.5);
    pole.castShadow = true;
    root.add(pole);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), goldGlow);
    orb.position.set(0, 8.1, -3.5);
    root.add(orb);

    const flagMat = new THREE.MeshStandardMaterial({
      color: '#ffb347',
      emissive: new THREE.Color('#ff8c00'),
      emissiveIntensity: 1.35,
      side: THREE.DoubleSide
    });
    this.emissiveNightMaterials.push({ mat: flagMat, night: 1.35, day: 0.35 });
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3, 8, 4), flagMat);
    flag.position.set(1.3, 7.2, -3.5);
    root.add(flag);
    this.animatedFlag = flag;

    const signMat = this.makeSignMat("What's Next?", '', '#d8c39a', '#171c29', 1.05);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.65, 0.22), signMat);
    sign.position.set(0, 4.1, -3.2);
    root.add(sign);
  }

  buildFuturisticSkyline() {
    const skylineGroup = new THREE.Group();
    skylineGroup.position.set(16, 1, -225);

    const warmWinTex = this.createSkyscraperWindowTexture('#ffb347');
    const cyanWinTex = this.createSkyscraperWindowTexture('#8be9fd');
    const warmTowerMat = new THREE.MeshStandardMaterial({
      map: warmWinTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: warmWinTex,
      emissiveIntensity: 0.9,
      roughness: 0.4
    });
    const cyanTowerMat = new THREE.MeshStandardMaterial({
      map: cyanWinTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: cyanWinTex,
      emissiveIntensity: 0.9,
      roughness: 0.4
    });
    const spireMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8 });
    this.towerMaterials = [warmTowerMat, cyanTowerMat];
    this.emissiveNightMaterials.push(
      { mat: warmTowerMat, night: 0.9, day: 0.22 },
      { mat: cyanTowerMat, night: 0.9, day: 0.16 }
    );

    const buildingCount = 24;
    for (let i = 0; i < buildingCount; i++) {
      const x = (i - buildingCount / 2) * 5.2 + Math.sin(i * 3.1) * 1.4;
      const z = -Math.abs(Math.cos(i * 1.7)) * 20;
      const h = 15 + ((i * 19) % 28);
      const w = 3.0 + (i % 3) * 0.85;
      const mat = i % 4 === 0 ? cyanTowerMat : warmTowerMat;

      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
      tower.position.set(x, h / 2, z);
      skylineGroup.add(tower);

      // Stepped setback crown + rooftop spire on taller towers
      if (i % 2 === 0) {
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 3.2, w * 0.65), mat);
        crown.position.set(x, h + 1.6, z);
        skylineGroup.add(crown);
      }
      if (i % 3 === 0) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 6.5, 6), spireMat);
        spire.position.set(x, h + 5.8, z);
        skylineGroup.add(spire);
      }
    }

    this.group.add(skylineGroup);
  }

  setDayFactor(dayFactor, winterFactor = 0) {
    const nightWeight = 1 - THREE.MathUtils.smoothstep(dayFactor, 0.2, 0.78);
    for (const item of this.emissiveNightMaterials) {
      item.mat.emissiveIntensity = THREE.MathUtils.lerp(item.day, item.night, nightWeight);
    }
    for (const item of this.signMaterials) {
      item.mat.emissiveIntensity = THREE.MathUtils.lerp(item.day, item.night, nightWeight);
    }
    // Give skyline towers subtle warm sunlit golden tint in day & crisp frosted tint in winter
    if (this.towerMaterials) {
      const dayTint = new THREE.Color('#ffe0b5').lerp(new THREE.Color('#d8e6f5'), winterFactor * 0.8);
      const nightTint = new THREE.Color('#ffffff').lerp(new THREE.Color('#b8d0ef'), winterFactor * 0.6);
      const tint = nightTint.clone().lerp(dayTint, dayFactor);
      for (const mat of this.towerMaterials) {
        mat.color.copy(tint);
      }
    }
  }

  update(elapsed) {
    if (this.animatedTrophy) {
      this.animatedTrophy.rotation.y = elapsed * 0.85;
      this.animatedTrophy.position.y = 2.45 + Math.sin(elapsed * 2.1) * 0.1;
    }

    if (this.animatedFlag) {
      const pos = this.animatedFlag.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const wave = Math.sin(elapsed * 4.2 + x * 2.0) * 0.14 * ((x + 1.3) / 2.6);
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
    }
  }
}
