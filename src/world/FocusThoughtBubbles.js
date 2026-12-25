import * as THREE from 'three';
import gsap from 'gsap';

export class FocusThoughtBubbles {
  constructor(parentRoot) {
    this.parentRoot = parentRoot;
    this.group = new THREE.Group();
    this.group.position.set(0, 0, 0);
    this.group.visible = false;
    this.parentRoot.add(this.group);

    this.isActive = false;
    this.bubbles = [];
    this.dots = [];

    this.createThoughtDots();
    this.createBadgeBubbles();
  }

  createBadgeTexture({ label, subLabel, bgTop, bgBot, accent, drawIcon }) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Outer soft glow
    const glow = ctx.createRadialGradient(128, 128, 56, 128, 128, 124);
    glow.addColorStop(0, `${accent}55`);
    glow.addColorStop(1, `${accent}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Liquid glass bubble circle
    const grad = ctx.createLinearGradient(0, 28, 0, 228);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);

    ctx.beginPath();
    ctx.arc(128, 128, 88, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp glass rim
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.stroke();

    // Top specular crescent
    ctx.beginPath();
    ctx.ellipse(128, 84, 52, 22, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fill();

    if (drawIcon) {
      drawIcon(ctx);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 128, subLabel ? 118 : 130);

      if (subLabel) {
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.font = '600 22px monospace';
        ctx.fillText(subLabel, 128, 168);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createDotTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.55, 'rgba(220,235,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  createThoughtDots() {
    const tex = this.createDotTexture();
    // Positive local X = SCREEN LEFT when camera sits behind character looking down +Z!
    const specs = [
      { pos: [0.24, 1.56, 0.0], size: 0.085 },
      { pos: [0.38, 1.66, 0.02], size: 0.115 },
      { pos: [0.54, 1.76, 0.04], size: 0.145 }
    ];
    specs.forEach((sp, i) => {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(...sp.pos);
      sprite.scale.set(sp.size, sp.size, 1);
      sprite.userData = { basePos: sp.pos.slice(), baseSize: sp.size, phase: i * 0.9 };
      this.group.add(sprite);
      this.dots.push(sprite);
    });
  }

  createBadgeBubbles() {
    // Positive local X = SCREEN LEFT (opposite the code popup emerging from the laptop on the RIGHT!)
    const badgeSpecs = [
      {
        // .NET 11
        pos: [0.84, 1.88, 0.06],
        size: 0.46,
        phase: 0.0,
        tex: this.createBadgeTexture({
          label: '.NET',
          subLabel: '.NET 11',
          bgTop: 'rgba(104, 60, 224, 0.9)',
          bgBot: 'rgba(65, 32, 165, 0.94)',
          accent: '#7c3aed'
        })
      },
      {
        // C#
        pos: [1.24, 2.16, 0.1],
        size: 0.44,
        phase: 1.4,
        tex: this.createBadgeTexture({
          bgTop: 'rgba(130, 56, 180, 0.9)',
          bgBot: 'rgba(72, 24, 118, 0.94)',
          accent: '#a855f7',
          drawIcon: (ctx) => {
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = (Math.PI / 3) * i - Math.PI / 6;
              const x = 128 + Math.cos(a) * 58;
              const y = 128 + Math.sin(a) * 58;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(255,255,255,0.75)';
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = '800 58px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('C#', 128, 132);
          }
        })
      },
      {
        // Angular
        pos: [0.74, 2.34, 0.02],
        size: 0.44,
        phase: 2.5,
        tex: this.createBadgeTexture({
          bgTop: 'rgba(225, 29, 72, 0.9)',
          bgBot: 'rgba(153, 27, 27, 0.94)',
          accent: '#f43f5e',
          drawIcon: (ctx) => {
            ctx.beginPath();
            ctx.moveTo(128, 56);
            ctx.lineTo(182, 76);
            ctx.lineTo(172, 154);
            ctx.lineTo(128, 186);
            ctx.lineTo(84, 154);
            ctx.lineTo(74, 76);
            ctx.closePath();
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fill();
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = 'rgba(255,255,255,0.82)';
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = '800 66px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('A', 128, 126);
          }
        })
      },
      {
        // AI
        pos: [1.18, 1.66, 0.12],
        size: 0.42,
        phase: 3.6,
        tex: this.createBadgeTexture({
          bgTop: 'rgba(14, 165, 233, 0.9)',
          bgBot: 'rgba(30, 64, 175, 0.94)',
          accent: '#38bdf8',
          drawIcon: (ctx) => {
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(128, 62);
            ctx.quadraticCurveTo(132, 98, 164, 102);
            ctx.quadraticCurveTo(132, 106, 128, 140);
            ctx.quadraticCurveTo(124, 106, 92, 102);
            ctx.quadraticCurveTo(124, 98, 128, 62);
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.font = '800 50px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('AI', 128, 166);
          }
        })
      },
      {
        // System Design
        pos: [0.36, 2.08, -0.02],
        size: 0.42,
        phase: 4.7,
        tex: this.createBadgeTexture({
          bgTop: 'rgba(16, 185, 129, 0.9)',
          bgBot: 'rgba(15, 118, 110, 0.94)',
          accent: '#34d399',
          drawIcon: (ctx) => {
            ctx.strokeStyle = 'rgba(255,255,255,0.85)';
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(128, 86);
            ctx.lineTo(86, 134);
            ctx.moveTo(128, 86);
            ctx.lineTo(170, 134);
            ctx.moveTo(86, 134);
            ctx.lineTo(170, 134);
            ctx.stroke();

            const nodes = [
              [128, 78, 16],
              [86, 134, 15],
              [170, 134, 15]
            ];
            nodes.forEach(([nx, ny, nr]) => {
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(nx, ny, nr, 0, Math.PI * 2);
              ctx.fill();
            });

            ctx.fillStyle = 'rgba(255,255,255,0.94)';
            ctx.font = '700 20px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('SYS', 128, 176);
          }
        })
      }
    ];

    badgeSpecs.forEach((sp) => {
      const mat = new THREE.SpriteMaterial({
        map: sp.tex,
        transparent: true,
        opacity: 0,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(...sp.pos);
      sprite.scale.set(0.01, 0.01, 1);
      sprite.userData = { basePos: sp.pos.slice(), baseSize: sp.size, phase: sp.phase };
      this.group.add(sprite);
      this.bubbles.push(sprite);
    });
  }

  show() {
    if (this.isActive) return;
    this.isActive = true;
    this.group.visible = true;

    this.dots.forEach((dot, i) => {
      gsap.killTweensOf(dot.material);
      gsap.to(dot.material, {
        opacity: 0.85,
        duration: 0.35,
        delay: 0.15 + i * 0.06,
        ease: 'power2.out'
      });
    });

    this.bubbles.forEach((b, i) => {
      gsap.killTweensOf([b.material, b.scale]);
      gsap.to(b.material, {
        opacity: 1,
        duration: 0.45,
        delay: 0.35 + i * 0.12,
        ease: 'power2.out'
      });
      gsap.fromTo(
        b.scale,
        { x: 0.05, y: 0.05 },
        {
          x: b.userData.baseSize,
          y: b.userData.baseSize,
          duration: 0.65,
          delay: 0.35 + i * 0.12,
          ease: 'back.out(1.7)'
        }
      );
    });
  }

  hide() {
    if (!this.isActive) return;
    this.isActive = false;

    this.dots.forEach((dot) => {
      gsap.killTweensOf(dot.material);
      gsap.to(dot.material, { opacity: 0, duration: 0.25, ease: 'power2.in' });
    });

    this.bubbles.forEach((b, i) => {
      gsap.killTweensOf([b.material, b.scale]);
      gsap.to(b.material, { opacity: 0, duration: 0.28, ease: 'power2.in' });
      gsap.to(b.scale, {
        x: 0.05,
        y: 0.05,
        duration: 0.28,
        ease: 'power2.in',
        onComplete: () => {
          if (!this.isActive && i === this.bubbles.length - 1) {
            this.group.visible = false;
          }
        }
      });
    });
  }

  update(elapsed) {
    if (!this.group.visible) return;
    this.bubbles.forEach((b) => {
      const [bx, by, bz] = b.userData.basePos;
      const p = b.userData.phase;
      b.position.set(
        bx + Math.sin(elapsed * 0.9 + p) * 0.04,
        by + Math.sin(elapsed * 1.6 + p) * 0.065,
        bz
      );
    });
    this.dots.forEach((d) => {
      const [dx, dy, dz] = d.userData.basePos;
      const p = d.userData.phase;
      d.position.set(dx, dy + Math.sin(elapsed * 2.0 + p) * 0.025, dz);
    });
  }
}
