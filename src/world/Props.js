import * as THREE from 'three';
import { STATIONS } from '../data/portfolioData.js';

export class Props {
  constructor(scene, terrainSampler) {
    this.scene = scene;
    this.sampler = terrainSampler;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.lampPointLights = [];
    this.lampEmissiveMaterials = [];
    this.signPlanks = [];
    this.colliders = [];
    this.seatInfo = null;
    this.steamParticles = [];
    this.steamGroup = null;
    this.seatRingMat = null;

    this.createStreetlamps();
    this.createBollards();
    this.createSpawnBench();
    this.createInteractiveChair();
    this.createStarterBed();
    this.createDirectionalSignpost();
  }

  createBannerTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#121933';
    ctx.fillRect(0, 0, 128, 256);

    ctx.strokeStyle = '#c77dff';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 112, 240);

    // Draw M monogram matching TopHud & Image 2
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(26, 154);
    ctx.lineTo(42, 92);
    ctx.lineTo(64, 126);
    ctx.lineTo(86, 92);
    ctx.lineTo(102, 154);
    ctx.stroke();

    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(64, 150, 6, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createStreetlamps() {
    const poleMat = new THREE.MeshStandardMaterial({
      color: '#171c28',
      roughness: 0.45,
      metalness: 0.72
    });

    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff6db',
      emissive: new THREE.Color('#ffaa3b'),
      emissiveIntensity: 3.0,
      roughness: 0.15
    });
    this.lampEmissiveMaterials.push(bulbMat);

    const bannerMat = new THREE.MeshStandardMaterial({
      map: this.createBannerTexture(),
      roughness: 0.7,
      side: THREE.DoubleSide
    });

    // Place lamps along the path; attach real PointLights on key hero/station intervals for high FPS
    const lampTValues = [0.05, 0.14, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.94];

    lampTValues.forEach((t, idx) => {
      const p = this.sampler.curve.getPointAt(t);
      const tangent = this.sampler.curve.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const lr = idx % 2 === 0 ? -1 : 1;

      const pos = p.clone().addScaledVector(side, lr * 3.75);
      pos.y = this.sampler.getHeightAt(pos.x, pos.z);

      const lamp = new THREE.Group();
      lamp.position.copy(pos);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.5, 8), poleMat);
      base.position.y = 0.25;
      lamp.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.1, 8), poleMat);
      pole.position.y = 2.3;
      pole.castShadow = true;
      lamp.add(pole);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.16, 0.16, 6), poleMat);
      collar.position.y = 4.35;
      lamp.add(collar);

      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.48, 6), bulbMat);
      lantern.position.y = 4.65;
      lamp.add(lantern);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.3, 6), poleMat);
      cap.position.y = 5.02;
      lamp.add(cap);

      // Hanging "M" banner on foreground/key lamps
      if (idx < 4) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), poleMat);
        arm.rotation.z = Math.PI / 2;
        arm.position.set(-lr * 0.36, 3.6, 0);
        lamp.add(arm);

        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.1), bannerMat);
        banner.position.set(-lr * 0.38, 3.02, 0);
        lamp.add(banner);
      }

      // Real warm point light on alternate lamps (max 5 lights -> great perf + puddles glow!)
      if (idx % 2 === 0) {
        const light = new THREE.PointLight('#ffb147', 14, 22, 1.6);
        light.position.set(0, 4.5, 0);
        lamp.add(light);
        this.lampPointLights.push(light);
      }

      this.group.add(lamp);
      this.colliders.push({ x: pos.x, z: pos.z, radius: 0.35 });
    });
  }

  createBollards() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#22283a', roughness: 0.75 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#ffe29a',
      emissive: new THREE.Color('#ffaa3b'),
      emissiveIntensity: 2.2
    });
    this.lampEmissiveMaterials.push(glowMat);

    for (let i = 0; i < 16; i++) {
      const t = 0.08 + (i / 16) * 0.86;
      const p = this.sampler.curve.getPointAt(t);
      const tangent = this.sampler.curve.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const lr = i % 2 === 0 ? 1 : -1;

      const pos = p.clone().addScaledVector(side, lr * 3.55);
      pos.y = this.sampler.getHeightAt(pos.x, pos.z);

      const bollard = new THREE.Group();
      bollard.position.copy(pos);

      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.52, 0.26), bodyMat);
      lower.position.y = 0.26;
      lower.castShadow = true;
      bollard.add(lower);

      const light = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), glowMat);
      light.position.y = 0.65;
      bollard.add(light);

      const top = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.28), bodyMat);
      top.position.y = 0.82;
      bollard.add(top);

      this.group.add(bollard);
    }
  }

  createWoodTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#6c4226';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 3) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(42, 24, 12, 0.25)' : 'rgba(148, 98, 60, 0.22)';
      ctx.fillRect(0, y, 256, 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createSpawnBench() {
    // Detailed wooden developer bench/table holding glowing </> laptop, books, and steaming M coffee cup
    const bench = new THREE.Group();
    const bx = -4.25;
    const bz = -1.65;
    const by = this.sampler.getHeightAt(bx, bz);
    bench.position.set(bx, by, bz);
    bench.rotation.y = Math.PI * 0.36;

    this.benchGroup = bench;

    const woodTex = this.createWoodTexture();
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 });
    const ironMat = new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.42, metalness: 0.78 });

    // Individual slatted seat planks
    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.06, 0.14), woodMat);
      slat.position.set(0, 0.52, -0.24 + i * 0.16);
      slat.castShadow = true;
      slat.receiveShadow = true;
      bench.add(slat);
    }

    // Slatted curved backrest
    for (let i = 0; i < 3; i++) {
      const bSlat = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.13, 0.055), woodMat);
      bSlat.position.set(0, 0.74 + i * 0.16, -0.34 - i * 0.03);
      bSlat.rotation.x = -0.18;
      bSlat.castShadow = true;
      bench.add(bSlat);
    }

    // Cast-iron frames & armrests
    for (const lx of [-0.94, 0.94]) {
      const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), ironMat);
      legFront.position.set(lx, 0.26, 0.22);
      legFront.castShadow = true;
      bench.add(legFront);

      const legBack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.12, 0.08), ironMat);
      legBack.position.set(lx, 0.56, -0.33);
      legBack.rotation.x = -0.09;
      legBack.castShadow = true;
      bench.add(legBack);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.58), ironMat);
      arm.position.set(lx, 0.72, -0.04);
      bench.add(arm);
    }

    // Stacked hardcover books with spines
    const book1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.075, 0.32),
      new THREE.MeshStandardMaterial({ color: '#2b4c7e', roughness: 0.65 })
    );
    book1.position.set(-0.4, 0.585, 0.02);
    book1.castShadow = true;
    bench.add(book1);

    const book2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.065, 0.28),
      new THREE.MeshStandardMaterial({ color: '#9e3a28', roughness: 0.65 })
    );
    book2.position.set(-0.4, 0.655, 0.03);
    book2.rotation.y = 0.14;
    book2.castShadow = true;
    bench.add(book2);

    // Open glowing laptop with </> screen & subtle keyboard glow
    const laptopBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.025, 0.32),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.75, roughness: 0.25 })
    );
    laptopBase.position.set(-0.4, 0.70, 0.04);
    bench.add(laptopBase);

    const kbGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.18),
      new THREE.MeshBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.45 })
    );
    kbGlow.rotation.x = -Math.PI / 2;
    kbGlow.position.set(-0.4, 0.715, 0.05);
    bench.add(kbGlow);

    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 256;
    screenCanvas.height = 160;
    const sCtx = screenCanvas.getContext('2d');
    sCtx.fillStyle = '#0a152b';
    sCtx.fillRect(0, 0, 256, 160);
    sCtx.strokeStyle = '#38bdf8';
    sCtx.lineWidth = 4;
    sCtx.strokeRect(8, 8, 240, 144);
    sCtx.fillStyle = '#8be9fd';
    sCtx.font = 'bold 62px monospace';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('</>', 128, 82);
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;

    const screenLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.3, 0.022),
      new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.75, roughness: 0.28 })
    );
    screenLid.position.set(-0.4, 0.84, -0.11);
    screenLid.rotation.x = -0.18;
    bench.add(screenLid);

    const laptopScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.26),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    laptopScreen.position.set(-0.4, 0.84, -0.097);
    laptopScreen.rotation.x = -0.18;
    bench.add(laptopScreen);

    // Ceramic Coffee Cup with lid & rising steam wisps
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.052, 0.17, 16),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35 })
    );
    cup.position.set(0.28, 0.635, 0.08);
    cup.castShadow = true;
    bench.add(cup);

    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.025, 16),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 })
    );
    lid.position.set(0.28, 0.725, 0.08);
    bench.add(lid);

    // Steam particles rising above cup
    const steamMat = new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    this.steamMaterials = [];
    for (let i = 0; i < 6; i++) {
      const m = steamMat.clone();
      this.steamMaterials.push(m);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.036 + i * 0.006, 8, 6), m);
      puff.position.set(0.28, 0.77 + i * 0.06, 0.08);
      bench.add(puff);
      this.steamParticles.push({ mesh: puff, phase: i * 1.15, baseX: 0.28, baseZ: 0.08 });
    }

    // Cozy warm architect desk lamp illuminating the laptop & coffee cup during Focus Mode
    const lampMetalMat = new THREE.MeshStandardMaterial({ color: '#1e2430', metalness: 0.78, roughness: 0.32 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a359', metalness: 0.85, roughness: 0.28 });

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.025, 16), lampMetalMat);
    lampBase.position.set(0.64, 0.56, -0.05);
    bench.add(lampBase);

    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.44, 8), brassMat);
    lampArm.position.set(0.62, 0.76, -0.06);
    lampArm.rotation.z = 0.24;
    bench.add(lampArm);

    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.13, 16, 1, true), lampMetalMat);
    lampShade.position.set(0.52, 0.94, -0.04);
    lampShade.rotation.z = 0.45;
    bench.add(lampShade);

    this.deskLampBulbMat = new THREE.MeshStandardMaterial({
      color: '#fff4d6',
      emissive: new THREE.Color('#ffaa3b'),
      emissiveIntensity: 1.2,
      roughness: 0.2
    });
    const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), this.deskLampBulbMat);
    lampBulb.position.set(0.50, 0.90, -0.04);
    bench.add(lampBulb);

    this.deskLampLight = new THREE.PointLight('#ffb454', 1.4, 5.2, 1.8);
    this.deskLampLight.position.set(0.32, 1.05, 0.12);
    bench.add(this.deskLampLight);

    this.group.add(bench);
    this.colliders.push({ x: bx, z: bz, radius: 1.05 });
  }

  createInteractiveChair() {
    // Detailed cushioned developer chair placed directly in front of the laptop & coffee bench!
    const chair = new THREE.Group();
    const benchForward = new THREE.Vector3(0, 0, 1).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      this.benchGroup.rotation.y
    );

    const chairPos = this.benchGroup.position.clone().addScaledVector(benchForward, 1.38);
    chairPos.y = this.sampler.getHeightAt(chairPos.x, chairPos.z);

    // Face directly toward the laptop bench
    const faceAngle = Math.atan2(
      this.benchGroup.position.x - chairPos.x,
      this.benchGroup.position.z - chairPos.z
    );

    chair.position.copy(chairPos);
    chair.rotation.y = faceAngle;

    const woodMat = new THREE.MeshStandardMaterial({ map: this.createWoodTexture(), roughness: 0.72 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: '#2b2442', roughness: 0.65 });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.35 });

    // Chair seat cushion (y = 0.48m matches shader hip-drop sit height!)
    const seatFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.6), woodMat);
    seatFrame.position.y = 0.44;
    seatFrame.castShadow = true;
    seatFrame.receiveShadow = true;
    chair.add(seatFrame);

    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.54), cushionMat);
    cushion.position.y = 0.49;
    cushion.castShadow = true;
    chair.add(cushion);

    // Backrest (behind seated character, i.e. local -Z since chair faces +Z toward bench)
    const backPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.56, 8), metalMat);
    backPostL.position.set(-0.24, 0.72, -0.26);
    backPostL.rotation.x = -0.1;
    chair.add(backPostL);

    const backPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.56, 8), metalMat);
    backPostR.position.set(0.24, 0.72, -0.26);
    backPostR.rotation.x = -0.1;
    chair.add(backPostR);

    const backPad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.065), cushionMat);
    backPad.position.set(0, 0.85, -0.29);
    backPad.rotation.x = -0.1;
    backPad.castShadow = true;
    chair.add(backPad);

    // 4 tapered legs
    for (const lx of [-0.25, 0.25]) {
      for (const lz of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.44, 8), woodMat);
        leg.position.set(lx, 0.22, lz);
        leg.castShadow = true;
        chair.add(leg);
      }
    }

    // Subtle pulsing purple/amber ground ring inviting the player to sit
    this.seatRingMat = new THREE.MeshBasicMaterial({
      color: '#c77dff',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide
    });
    const seatRing = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.62, 32), this.seatRingMat);
    seatRing.rotation.x = -Math.PI / 2;
    seatRing.position.y = 0.03;
    chair.add(seatRing);

    this.group.add(chair);

    // Mixamo StandToSit moves hips ~0.42m backward (-Z), so start slightly forward along chair facing direction
    const chairForward = new THREE.Vector3(Math.sin(faceAngle), 0, Math.cos(faceAngle));
    const sitStartPos = chairPos.clone().addScaledVector(chairForward, 0.42);
    sitStartPos.y = this.sampler.getHeightAt(sitStartPos.x, sitStartPos.z);

    // Stand clear to the right side of the chair (towards the open path)
    const chairRight = new THREE.Vector3(Math.cos(faceAngle), 0, -Math.sin(faceAngle));
    const standClearPos = chairPos.clone().addScaledVector(chairRight, 0.85).addScaledVector(chairForward, -0.35);
    standClearPos.y = this.sampler.getHeightAt(standClearPos.x, standClearPos.z);

    this.seatInfo = {
      seatPos: chairPos,
      sitStartPos,
      standPos: standClearPos,
      seatYaw: faceAngle,
      triggerRadius: 1.25
    };
  }

  getSeatInfo() {
    return this.seatInfo;
  }

  createStarterBed() {
    // Cozy low wooden platform bed right behind spawn so StandUp animation rises off it cleanly
    const bed = new THREE.Group();
    const bx = 0.0;
    const bz = 3.18;
    const by = this.sampler.getHeightAt(bx, bz);
    bed.position.set(bx, by, bz);

    const woodMat = new THREE.MeshStandardMaterial({ map: this.createWoodTexture(), roughness: 0.78 });
    const mattressMat = new THREE.MeshStandardMaterial({ color: '#ede7da', roughness: 0.92 });
    const blanketMat = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.88 });
    const accentTrimMat = new THREE.MeshStandardMaterial({ color: '#c48f4d', roughness: 0.76 });
    const pillowMat = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.95 });

    // 4 short wooden legs
    for (const lx of [-0.66, 0.66]) {
      for (const lz of [-0.92, 0.92]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.1), woodMat);
        leg.position.set(lx, 0.09, lz);
        leg.castShadow = true;
        bed.add(leg);
      }
    }

    // Platform base frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 2.12), woodMat);
    frame.position.y = 0.22;
    frame.castShadow = true;
    frame.receiveShadow = true;
    bed.add(frame);

    // Sleek low-profile platform headboard at +Z (never blocks character from low third-person camera)
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.46, 0.1), woodMat);
    headboard.position.set(0, 0.43, 1.02);
    headboard.castShadow = true;
    bed.add(headboard);

    // Mattress
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 1.96), mattressMat);
    mattress.position.set(0, 0.36, 0);
    mattress.castShadow = true;
    mattress.receiveShadow = true;
    bed.add(mattress);

    // Folded blanket across lower 60%
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.08, 1.18), blanketMat);
    blanket.position.set(0, 0.455, -0.38);
    blanket.castShadow = true;
    bed.add(blanket);

    const blanketFold = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.06, 0.18), accentTrimMat);
    blanketFold.position.set(0, 0.495, 0.16);
    bed.add(blanketFold);

    // Soft pillow at head (+Z)
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.44), pillowMat);
    pillow.position.set(0, 0.5, 0.68);
    pillow.rotation.x = 0.08;
    pillow.castShadow = true;
    bed.add(pillow);

    // Subtle warm ivory ground ring inviting player back to sleep
    this.bedRingMat = new THREE.MeshBasicMaterial({
      color: '#e0a458',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    });
    const bedRing = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.56, 36), this.bedRingMat);
    bedRing.rotation.x = -Math.PI / 2;
    bedRing.position.y = 0.03;
    bed.add(bedRing);

    this.group.add(bed);

    this.bedInfo = {
      bedPos: new THREE.Vector3(bx, by, bz),
      wakeStandPos: new THREE.Vector3(0, this.sampler.getHeightAt(0, 2.2), 2.2),
      wakeYaw: Math.PI,
      triggerRadius: 1.55
    };
  }

  getBedInfo() {
    return this.bedInfo;
  }

  update(elapsed) {
    // Animate coffee steam rising softly
    for (const s of this.steamParticles) {
      const cycle = ((elapsed * 0.55 + s.phase) % 1);
      s.mesh.position.y = 0.76 + cycle * 0.42;
      s.mesh.position.x = s.baseX + Math.sin(elapsed * 2.2 + s.phase) * 0.035;
      s.mesh.scale.setScalar(0.7 + cycle * 1.15);
      s.mesh.material.opacity = (1 - cycle) * 0.34;
    }

    if (this.seatRingMat) {
      this.seatRingMat.opacity = 0.3 + Math.sin(elapsed * 3.0) * 0.16;
    }
  }

  createSignPlankTexture(label, accent) {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#4a2e1d';
    ctx.fillRect(0, 0, 384, 96);

    ctx.strokeStyle = '#29170d';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 378, 90);

    // Accent dot
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(46, 48, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff8ee';
    ctx.font = 'bold 34px Poppins, Inter, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 76, 50);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createDirectionalSignpost() {
    // Matches Image 2 right foreground wooden signpost with clickable station planks!
    const post = new THREE.Group();
    const sx = 4.4;
    const sz = -2.2;
    const sy = this.sampler.getHeightAt(sx, sz);
    post.position.set(sx, sy, sz);
    post.rotation.y = -Math.PI * 0.16;

    const timberMat = new THREE.MeshStandardMaterial({ color: '#4c301e', roughness: 0.88 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.0, 8), timberMat);
    pole.position.y = 2.0;
    pole.castShadow = true;
    post.add(pole);

    const signIds = ['university', 'route', 'orange', 'army', 'iti', 'certificates', 'achievements', 'next-chapter'];
    signIds.forEach((id, idx) => {
      const station = STATIONS.find((s) => s.id === id);
      if (!station) return;

      const tex = this.createSignPlankTexture(station.navLabel, station.accentColor);
      const plankMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.72,
        emissive: new THREE.Color(station.accentColor),
        emissiveIntensity: 0.08
      });

      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.32, 0.07), plankMat);
      plank.position.set(idx % 2 === 0 ? -0.14 : 0.14, 3.68 - idx * 0.38, 0.18);
      plank.rotation.y = idx % 2 === 0 ? 0.1 : -0.1;
      plank.castShadow = true;
      plank.userData = {
        interactiveType: 'station-sign',
        stationId: station.id,
        baseEmissive: 0.08
      };

      post.add(plank);
      this.signPlanks.push(plank);
    });

    this.group.add(post);
    this.colliders.push({ x: sx, z: sz, radius: 0.4 });
  }

  getInteractiveMeshes() {
    return this.signPlanks;
  }

  setDeskFocus(isFocused, dayFactor = 0) {
    if (!this.deskLampLight || !this.deskLampBulbMat) return;
    const nightWeight = 1 - THREE.MathUtils.smoothstep(dayFactor, 0.25, 0.75);
    const targetLight = isFocused ? THREE.MathUtils.lerp(0.8, 5.8, nightWeight) : THREE.MathUtils.lerp(0.2, 1.4, nightWeight);
    const targetEmissive = isFocused ? THREE.MathUtils.lerp(0.9, 3.6, nightWeight) : THREE.MathUtils.lerp(0.3, 1.2, nightWeight);
    this.deskLampLight.intensity = targetLight;
    this.deskLampBulbMat.emissiveIntensity = targetEmissive;
    if (this.steamMaterials) {
      const steamColor = isFocused && nightWeight > 0.3 ? '#ffe8c2' : '#f8fafc';
      for (const m of this.steamMaterials) {
        m.color.set(steamColor);
      }
    }
  }

  setDayFactor(dayFactor) {
    const nightWeight = 1 - THREE.MathUtils.smoothstep(dayFactor, 0.25, 0.75);
    for (const light of this.lampPointLights) {
      light.intensity = THREE.MathUtils.lerp(0.6, 17.5, nightWeight);
    }
    for (const mat of this.lampEmissiveMaterials) {
      mat.emissiveIntensity = THREE.MathUtils.lerp(0.2, 3.2, nightWeight);
    }
  }
}
