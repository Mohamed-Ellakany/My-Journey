import * as THREE from 'three';

export class AutumnLeaves {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.leaves = [];
    this.createLeaves();
  }

  createLeafTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(32, 6);
    ctx.quadraticCurveTo(54, 24, 32, 58);
    ctx.quadraticCurveTo(10, 24, 32, 6);
    ctx.fill();

    ctx.strokeStyle = 'rgba(120, 48, 12, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 12);
    ctx.lineTo(32, 52);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createLeaves() {
    const count = 44;
    const geo = new THREE.PlaneGeometry(0.24, 0.24);
    const tex = this.createLeafTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.2,
      side: THREE.DoubleSide
    });

    const palette = [
      new THREE.Color('#c85a2a'),
      new THREE.Color('#df8632'),
      new THREE.Color('#a63c24'),
      new THREE.Color('#e6ad4c')
    ];

    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      this.leaves.push({
        baseX: (Math.random() - 0.5) * 20,
        baseY: Math.random() * 7.5 + 1.2,
        baseZ: 4 - Math.random() * 34, // concentrated around spawn & first autumn station
        speedY: 0.42 + Math.random() * 0.45,
        swayAmp: 0.55 + Math.random() * 0.75,
        swayFreq: 0.65 + Math.random() * 0.75,
        rotSpeed: 0.9 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        scale: 0.75 + Math.random() * 0.65
      });
      this.mesh.setColorAt(i, palette[i % palette.length]);
    }

    this.group.add(this.mesh);
    this.dummy = new THREE.Object3D();
  }

  setWinterFactor(winterFactor) {
    // Softly hide autumn leaves when winter snow takes over
    this.group.visible = winterFactor < 0.82;
    if (this.mesh.material) {
      this.mesh.material.opacity = Math.max(0, 1 - winterFactor * 1.35);
    }
  }

  update(elapsed) {
    if (!this.group.visible) return;
    for (let i = 0; i < this.leaves.length; i++) {
      const l = this.leaves[i];
      const y = ((l.baseY - elapsed * l.speedY) % 8.2 + 8.2) % 8.2 + 0.12;
      const x = l.baseX + Math.sin(elapsed * l.swayFreq + l.phase) * l.swayAmp;
      const z = l.baseZ + Math.cos(elapsed * l.swayFreq * 0.7 + l.phase) * (l.swayAmp * 0.65);

      this.dummy.position.set(x, y, z);
      this.dummy.rotation.set(
        elapsed * l.rotSpeed * 0.7 + l.phase,
        elapsed * l.rotSpeed * 0.5 + l.phase,
        Math.sin(elapsed * l.swayFreq + l.phase) * 0.85
      );
      this.dummy.scale.setScalar(l.scale);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
