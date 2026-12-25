import * as THREE from 'three';

function createHeartTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);

  ctx.save();
  ctx.translate(32, 34);
  ctx.fillStyle = '#fb7185';
  ctx.shadowColor = 'rgba(251, 113, 133, 0.9)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(-24, -2, -26, -24, -10, -24);
  ctx.bezierCurveTo(-2, -24, 0, -16, 0, -14);
  ctx.bezierCurveTo(0, -16, 2, -24, 10, -24);
  ctx.bezierCurveTo(26, -24, 24, -2, 0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CompanionDog {
  constructor(scene, sampler, soundEngine) {
    this.scene = scene;
    this.sampler = sampler;
    this.soundEngine = soundEngine;

    this.root = new THREE.Group();
    this.root.name = 'companion-dog';
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.homePos = new THREE.Vector3(2.8, 0, 2.2);
    const groundY = this.sampler.getHeightAt(this.homePos.x, this.homePos.z);
    this.root.position.set(this.homePos.x, groundY, this.homePos.z);
    this.root.rotation.y = -Math.PI * 0.68;

    this.interactiveMeshes = [];
    this.legs = [];
    this.hearts = [];
    this.heartTex = createHeartTexture();

    this.petCount = 0;
    this.jumpTimer = 0;
    this.happyTimer = 0;
    this.walkSpeed = 0;
    this.targetYaw = this.root.rotation.y;

    this.buildModel();
    this.scene.add(this.root);
  }

  buildModel() {
    const furMain = new THREE.MeshStandardMaterial({
      color: '#d99a5b',
      roughness: 0.78,
      metalness: 0.04
    });
    const furCream = new THREE.MeshStandardMaterial({
      color: '#f7e6c9',
      roughness: 0.85,
      metalness: 0.02
    });
    const noseMat = new THREE.MeshStandardMaterial({
      color: '#1f1b18',
      roughness: 0.25,
      metalness: 0.2
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.12,
      metalness: 0.35
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: '#e11d48',
      roughness: 0.45,
      metalness: 0.15
    });
    const tagMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 0.28,
      roughness: 0.28,
      metalness: 0.82
    });

    const registerHit = (mesh, castShadow = false) => {
      mesh.castShadow = castShadow;
      mesh.receiveShadow = false;
      mesh.userData.isDog = true;
      this.interactiveMeshes.push(mesh);
      return mesh;
    };

    // Torso (only main body casts shadow to keep shadow map cost tiny)
    const torso = registerHit(new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.38, 6, 12), furMain), true);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.36, 0);
    this.bodyPivot.add(torso);

    // Cream chest fluff
    const chest = registerHit(new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), furCream));
    chest.position.set(0, 0.34, 0.22);
    chest.scale.set(0.92, 0.95, 0.8);
    this.bodyPivot.add(chest);

    // Red collar + gold tag
    const collar = registerHit(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 18), collarMat));
    collar.position.set(0, 0.46, 0.22);
    collar.rotation.x = Math.PI * 0.36;
    this.bodyPivot.add(collar);

    const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 12), tagMat);
    tag.position.set(0, 0.39, 0.375);
    tag.rotation.x = Math.PI / 2;
    this.bodyPivot.add(tag);

    // Head group
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.56, 0.29);
    this.bodyPivot.add(this.headGroup);

    const head = registerHit(new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), furMain));
    head.scale.set(1.06, 0.96, 1.0);
    this.headGroup.add(head);

    // Cheeks / muzzle
    const muzzle = registerHit(new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), furCream));
    muzzle.position.set(0, -0.05, 0.145);
    muzzle.scale.set(1.12, 0.78, 1.18);
    this.headGroup.add(muzzle);

    // Nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), noseMat);
    nose.position.set(0, -0.02, 0.245);
    this.headGroup.add(nose);

    // Eyes + cute white sparkle
    [-0.072, 0.072].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
      eye.position.set(ex, 0.04, 0.155);
      this.headGroup.add(eye);

      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.009, 6, 6),
        new THREE.MeshBasicMaterial({ color: '#ffffff' })
      );
      glint.position.set(ex + 0.008, 0.05, 0.175);
      this.headGroup.add(glint);
    });

    // Floppy ears
    [-0.145, 0.145].forEach((ex) => {
      const ear = registerHit(new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 8), furMain));
      ear.position.set(ex, 0.15, -0.01);
      ear.rotation.z = ex < 0 ? 0.38 : -0.38;
      ear.rotation.x = 0.2;
      this.headGroup.add(ear);
    });

    // Curled wagging tail
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.44, -0.29);
    this.bodyPivot.add(this.tailPivot);

    const tail = registerHit(new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 6, 8), furCream));
    tail.position.set(0, 0.11, -0.06);
    tail.rotation.x = -0.58;
    this.tailPivot.add(tail);

    // 4 cute legs
    const legGeo = new THREE.CapsuleGeometry(0.052, 0.16, 4, 8);
    const pawGeo = new THREE.SphereGeometry(0.056, 8, 6);
    const legOffsets = [
      [-0.115, 0.18, 0.2],
      [0.115, 0.18, 0.2],
      [-0.115, 0.18, -0.2],
      [0.115, 0.18, -0.2]
    ];

    legOffsets.forEach(([lx, ly, lz], i) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, ly + 0.06, lz);
      const leg = registerHit(new THREE.Mesh(legGeo, furMain));
      leg.position.y = -0.08;
      pivot.add(leg);

      const paw = registerHit(new THREE.Mesh(pawGeo, furCream));
      paw.position.set(0, -0.18, 0.025);
      paw.scale.set(1, 0.65, 1.25);
      pivot.add(paw);

      this.bodyPivot.add(pivot);
      this.legs.push({ pivot, phase: i === 0 || i === 3 ? 0 : Math.PI });
    });

    // Invisible larger click hitbox so petting feels super easy
    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitbox.position.set(0, 0.42, 0.05);
    hitbox.userData.isDog = true;
    this.root.add(hitbox);
    this.interactiveMeshes.push(hitbox);

    // Subtle glowing ring when hovered
    this.hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.56, 24),
      new THREE.MeshBasicMaterial({
        color: '#fb7185',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
      })
    );
    this.hoverRing.rotation.x = -Math.PI / 2;
    this.hoverRing.position.y = 0.03;
    this.root.add(this.hoverRing);
  }

  getInteractiveMeshes() {
    return this.interactiveMeshes;
  }

  setHovered(hovered) {
    this.hoverRing.material.opacity = hovered ? 0.65 : 0;
  }

  getPosition() {
    return this.root.position;
  }

  pet() {
    this.petCount += 1;
    this.jumpTimer = 0.55;
    this.happyTimer = 2.4;
    this.soundEngine?.unlock?.();
    this.soundEngine?.playDogBark?.();
    this.spawnHearts(5);
    return this.petCount;
  }

  spawnHearts(count = 4) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.heartTex,
        transparent: true,
        opacity: 1,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      const scale = 0.22 + Math.random() * 0.14;
      sprite.scale.set(scale, scale, 1);
      sprite.position.set(
        this.root.position.x + (Math.random() - 0.5) * 0.55,
        this.root.position.y + 0.85 + Math.random() * 0.25,
        this.root.position.z + (Math.random() - 0.5) * 0.55
      );
      this.scene.add(sprite);
      this.hearts.push({
        sprite,
        vy: 0.75 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.3,
        life: 0,
        maxLife: 1.15 + Math.random() * 0.45
      });
    }
  }

  update(delta, elapsed, playerPos, followPlayer = false) {
    // 1. Follow the player playfully when gameplay has started
    let moving = false;
    if (followPlayer && playerPos) {
      const dx = playerPos.x - this.root.position.x;
      const dz = playerPos.z - this.root.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 3.1) {
        const stopDist = 2.25;
        const speed = THREE.MathUtils.clamp((dist - stopDist) * 1.65, 1.4, 5.2);
        const step = Math.min(dist - stopDist, speed * delta);
        this.root.position.x += (dx / dist) * step;
        this.root.position.z += (dz / dist) * step;
        this.targetYaw = Math.atan2(dx, dz);
        this.walkSpeed = speed;
        moving = true;
      } else {
        this.walkSpeed = Math.max(0, this.walkSpeed - delta * 6);
        // Look sweetly toward the player when standing nearby
        this.targetYaw = Math.atan2(dx, dz);
      }
    } else {
      this.walkSpeed = Math.max(0, this.walkSpeed - delta * 6);
    }

    // Smooth yaw turn
    let diff = this.targetYaw - this.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.root.rotation.y += diff * Math.min(1, delta * 7.5);

    // Keep grounded on terrain
    const groundY = this.sampler.getHeightAt(this.root.position.x, this.root.position.z);
    this.root.position.y = groundY;

    // 2. Joyful jump + happy bounce when petted
    let jumpOffset = 0;
    if (this.jumpTimer > 0) {
      this.jumpTimer = Math.max(0, this.jumpTimer - delta);
      const t = 1 - this.jumpTimer / 0.55;
      jumpOffset = Math.sin(t * Math.PI) * 0.58;
      this.bodyPivot.rotation.y = Math.sin(t * Math.PI * 2) * 0.25;
    } else {
      this.bodyPivot.rotation.y *= 0.85;
    }
    this.bodyPivot.position.y = jumpOffset + (moving ? Math.abs(Math.sin(elapsed * 12)) * 0.045 : 0);

    // 3. Tail wag (super fast when happy!)
    if (this.happyTimer > 0) this.happyTimer = Math.max(0, this.happyTimer - delta);
    const wagSpeed = this.happyTimer > 0 ? 22 : moving ? 13 : 6.5;
    const wagAmp = this.happyTimer > 0 ? 0.65 : moving ? 0.42 : 0.24;
    this.tailPivot.rotation.z = Math.sin(elapsed * wagSpeed) * wagAmp;

    // 4. Cute head bob/tilt
    this.headGroup.rotation.z =
      this.happyTimer > 0
        ? Math.sin(elapsed * 10) * 0.16
        : Math.sin(elapsed * 1.8) * 0.05;
    this.headGroup.rotation.x = moving ? 0.08 : Math.sin(elapsed * 2.2) * 0.03;

    // 5. Legs trotting animation
    const swingAmp = moving ? Math.min(0.65, this.walkSpeed * 0.16) : 0;
    this.legs.forEach(({ pivot, phase }) => {
      pivot.rotation.x = moving ? Math.sin(elapsed * 12 + phase) * swingAmp : 0;
    });

    // 6. Floating heart particles
    for (let i = this.hearts.length - 1; i >= 0; i--) {
      const h = this.hearts[i];
      h.life += delta;
      const p = h.life / h.maxLife;
      if (p >= 1) {
        this.scene.remove(h.sprite);
        h.sprite.material.dispose();
        this.hearts.splice(i, 1);
        continue;
      }
      h.sprite.position.y += h.vy * delta;
      h.sprite.position.x += h.vx * delta;
      h.sprite.material.opacity = 1 - p * p;
      const s = 0.24 + p * 0.14;
      h.sprite.scale.set(s, s, 1);
    }
  }
}
