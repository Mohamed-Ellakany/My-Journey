import * as THREE from 'three';
import gsap from 'gsap';

export class CharacterController {
  constructor(scene, terrainSampler, assetLoader, soundEngine) {
    this.scene = scene;
    this.sampler = terrainSampler;
    this.assetLoader = assetLoader;
    this.soundEngine = soundEngine;

    this.root = new THREE.Group();
    this.root.position.set(0, 0, 2.2);
    this.scene.add(this.root);

    this.visualPivot = new THREE.Group();
    this.root.add(this.visualPivot);

    this.modelGroup = null;
    this.mixer = null;
    this.actions = {};
    this.activeAction = null;
    this.hasSkeletalClips = false;

    // Physics & GTA smooth locomotion state
    this.velocity = new THREE.Vector3();
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.yaw = Math.PI; // Facing down -Z toward the Journey road
    this.stridePhase = 0;
    this.lastStepHalfCycle = 0;
    this.autopilotTarget = null;
    this.collidersCircle = [];
    this.collidersBox = [];

    this.walkSpeed = 6.4;
    this.sprintSpeed = 13.8;
    this.playerRadius = 0.45;

    // Interactive Sit / Stand state
    this.sitState = 'standing'; // 'standing' | 'sitting' | 'seated' | 'standingUp'
    this.seatCooldown = 0;
    this.activeSeat = null;
    this.sitShaderUniforms = [];
    this.sitAnim = { factor: 0 };
    this.onSitChange = null;

    // Model forward offset: Blender/Tripo GLB usually faces +Z; rotating PI makes it face -Z when yaw=0
    this.modelForwardOffset = 0;

    this.createContactShadow();
    this.createFootstepParticles();
    this.createCharacterFillLight();
    this.createFallbackCharacter();
  }

  createCharacterFillLight() {
    // Gentle local key/fill light attached to player so face & outfit stay crisp and never hazy
    this.characterFillLight = new THREE.PointLight('#eef4ff', 2.4, 7.5, 1.5);
    this.characterFillLight.position.set(0.6, 2.25, 1.85);
    this.root.add(this.characterFillLight);
  }

  setDayFactor(dayFactor, winterFactor = 0) {
    if (!this.characterFillLight) return;
    const nightCol = new THREE.Color('#dbe8ff');
    const dayCol = new THREE.Color('#ffe1b5').lerp(new THREE.Color('#e8f2ff'), winterFactor * 0.6);
    this.characterFillLight.color.copy(nightCol).lerp(dayCol, dayFactor);
    this.characterFillLight.intensity = THREE.MathUtils.lerp(2.4, 1.4, dayFactor);
  }

  setColliders(circleColliders, boxColliders) {
    this.collidersCircle = circleColliders || [];
    this.collidersBox = boxColliders || [];
  }

  createContactShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const tex = new THREE.CanvasTexture(canvas);
    this.shadowBlob = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    this.shadowBlob.rotation.x = -Math.PI / 2;
    this.shadowBlob.position.y = 0.03;
    this.root.add(this.shadowBlob);
  }

  createFootstepParticles() {
    const count = 28;
    this.particles = [];
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const sparkCanvas = document.createElement('canvas');
    sparkCanvas.width = 64;
    sparkCanvas.height = 64;
    const sCtx = sparkCanvas.getContext('2d');
    const sGrad = sCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    sGrad.addColorStop(0, 'rgba(255, 224, 150, 1)');
    sGrad.addColorStop(0.45, 'rgba(255, 198, 92, 0.55)');
    sGrad.addColorStop(1, 'rgba(255, 180, 60, 0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 64, 64);
    const sparkTex = new THREE.CanvasTexture(sparkCanvas);

    const mat = new THREE.PointsMaterial({
      color: '#ffd166',
      map: sparkTex,
      size: 0.16,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.particlePoints = new THREE.Points(geo, mat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    for (let i = 0; i < count; i++) {
      this.particles.push({
        pos: new THREE.Vector3(0, -50, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.45
      });
    }
    this.particleIdx = 0;
    this.hasActiveParticles = false;
  }

  spawnFootstepParticle() {
    const p = this.particles[this.particleIdx];
    this.particleIdx = (this.particleIdx + 1) % this.particles.length;

    p.pos.set(
      this.root.position.x + (Math.random() - 0.5) * 0.3,
      this.root.position.y + 0.08,
      this.root.position.z + (Math.random() - 0.5) * 0.3
    );
    p.vel.set((Math.random() - 0.5) * 0.7, 0.55 + Math.random() * 0.4, (Math.random() - 0.5) * 0.7);
    p.life = p.maxLife;
    this.hasActiveParticles = true;
  }

  createFallbackCharacter() {
    // Stylized minimal silhouette shown only until character.glb finishes loading
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.7, 6, 12), bodyMat);
    torso.position.y = 0.85;
    torso.castShadow = true;
    group.add(torso);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#e2b99b', roughness: 0.5 })
    );
    head.position.y = 1.52;
    head.castShadow = true;
    group.add(head);

    this.fallbackGroup = group;
    this.visualPivot.add(this.fallbackGroup);
  }

  async loadCharacterModel(url, onProgress, maxAnisotropy = 8) {
    try {
      const gltf = await this.assetLoader.loadGLTF(url, onProgress);
      if (this.fallbackGroup) {
        this.visualPivot.remove(this.fallbackGroup);
        this.fallbackGroup = null;
      }

      const model = gltf.scene;
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          // Disable self-shadowing on the 108k-vertex character to eliminate shadow-acne moiré on black hair & hoodie
          obj.receiveShadow = false;
          // Prevent frustum-culling from clipping head/body during Mixamo Sit/WakeUp animations
          obj.frustumCulled = false;

          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (!mat) return;
            // Keep character crisp right in front of the camera (no milky fog haze on player)
            mat.fog = false;

            // Eliminate WebP 4:2:0 normalMap & metallicRoughness block grain ("غلوشه") on black hair & dark clothes:
            // the 108k-vertex mesh already has smooth sculpted geometry normals, so pure baseColor + clean satin-matte
            // dielectric shading gives velvety deep black hair/outfit with zero grey specular noise!
            mat.normalMap = null;
            mat.roughnessMap = null;
            mat.metalnessMap = null;
            if ('metalness' in mat) mat.metalness = 0.0;
            if ('roughness' in mat) mat.roughness = 0.76;
            if ('envMapIntensity' in mat) mat.envMapIntensity = 0.22;

            const texKeys = ['map', 'emissiveMap'];
            for (const key of texKeys) {
              const tex = mat[key];
              if (tex) {
                tex.anisotropy = maxAnisotropy;
                tex.minFilter = THREE.LinearMipmapLinearFilter;
                tex.magFilter = THREE.LinearFilter;
                tex.generateMipmaps = true;
                tex.needsUpdate = true;
              }
            }
            mat.needsUpdate = true;
          });
        }
      });

      // Normalize height & grounding safely even when the user drops a custom GLB later
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      if (size.y > 0.01) {
        const scale = 1.75 / size.y;
        model.scale.multiplyScalar(scale);
        box.setFromObject(model);
        box.getCenter(center);
        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= box.min.y;
      }

      // Most humanoid GLBs face +Z in local coordinates; rotate PI inside visualPivot if needed
      model.rotation.y = this.modelForwardOffset;
      this.modelGroup = model;
      this.visualPivot.add(model);

      // Auto-detect skeletal animation clips (ready for user's future animated GLB!)
      if (gltf.animations && gltf.animations.length > 0) {
        this.hasSkeletalClips = true;
        this.mixer = new THREE.AnimationMixer(model);

        const findClip = (patterns) =>
          gltf.animations.find((a) => patterns.some((p) => a.name.toLowerCase().includes(p)));

        const idleClip = findClip(['idle', 'stand', 'breath']) || gltf.animations[0];
        const walkClip = findClip(['walk', 'stride']) || idleClip;
        const runClip = findClip(['run', 'sprint', 'jog']) || walkClip;
        const jumpClip = findClip(['jump', 'hop', 'leap']);
        const waveClip = findClip(['beckon', 'wave', 'greet', 'hello']);
        const standToSitClip = findClip(['standtosit', 'stand to sit', 'stand_to_sit', 'sitdown', 'sit']);
        const sitToStandClip = findClip(['sittostand', 'sit to stand', 'sit_to_stand']);
        const typingClip = findClip(['typing', 'type', 'keyboard', 'coding']);
        const wakeUpClip = gltf.animations.find((a) => {
          const n = a.name.toLowerCase();
          return (n.includes('standup') || n.includes('stand up')) && !n.includes('sit');
        });

        this.actions.idle = this.mixer.clipAction(idleClip);
        this.actions.walk = this.mixer.clipAction(walkClip);
        this.actions.run = this.mixer.clipAction(runClip);
        if (jumpClip) {
          this.actions.jump = this.mixer.clipAction(jumpClip);
          this.actions.jump.setLoop(THREE.LoopOnce, 1);
          this.actions.jump.clampWhenFinished = true;
        }
        if (waveClip) {
          this.actions.wave = this.mixer.clipAction(waveClip);
          this.actions.wave.setLoop(THREE.LoopOnce, 1);
          this.actions.wave.clampWhenFinished = true;
        }
        if (standToSitClip) {
          this.actions.sit = this.mixer.clipAction(standToSitClip);
          this.actions.sit.setLoop(THREE.LoopOnce, 1);
          this.actions.sit.clampWhenFinished = true;
        }
        if (sitToStandClip) {
          this.actions.standUp = this.mixer.clipAction(sitToStandClip);
          this.actions.standUp.setLoop(THREE.LoopOnce, 1);
          this.actions.standUp.clampWhenFinished = true;
        }
        if (typingClip) {
          this.actions.typing = this.mixer.clipAction(typingClip);
          this.actions.typing.setLoop(THREE.LoopRepeat, Infinity);
        } else {
          // Load external lightweight Typing clip extracted from Drive motions/Typing.fbx
          fetch('./models/typing-anim.json')
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (!data || !this.mixer) return;
              const clip = THREE.AnimationClip.parse(data);
              this.actions.typing = this.mixer.clipAction(clip);
              this.actions.typing.setLoop(THREE.LoopRepeat, Infinity);
            })
            .catch(() => {});
        }
        if (wakeUpClip) {
          this.actions.wakeUp = this.mixer.clipAction(wakeUpClip);
          this.actions.wakeUp.setLoop(THREE.LoopOnce, 1);
          this.actions.wakeUp.clampWhenFinished = true;
        }

        this.waveTimer = 0;
        this.standUpTimer = 0;
        this.wakeUpTimer = 0;
        this.mustLeaveBed = true;
        this.actions.idle.play();
        this.activeAction = this.actions.idle;
      } else {
        // Attach smooth procedural GLSL sit-bend hook for static unrigged GLB
        this.installProceduralSitShaders(model);
      }

      return true;
    } catch (err) {
      console.warn('Could not load custom GLB, keeping fallback avatar:', err);
      return false;
    }
  }

  setAutopilotTarget(x, z, onArrive) {
    this.autopilotTarget = { x, z, onArrive };
  }

  clearAutopilot() {
    this.autopilotTarget = null;
  }

  getWakeUpDuration(speed = 2.1) {
    if (!this.hasSkeletalClips || !this.actions.wakeUp) return 0;
    return this.actions.wakeUp.getClip().duration / speed;
  }

  playWakeUp(speed = 2.1) {
    if (!this.hasSkeletalClips || !this.actions.wakeUp) return;
    this.isAsleep = false;
    this.sitState = 'standing';
    this.activeSeat = null;
    this.standUpTimer = 0;
    const action = this.actions.wakeUp;
    const dur = action.getClip().duration / speed;
    this.wakeUpTimer = dur;
    this.mustLeaveBed = true;

    // Force-reset and unpause wakeUp cleanly (works every time after returning to bed)
    if (this.activeAction && this.activeAction !== action) {
      this.activeAction.fadeOut(0.15);
    }
    action.reset();
    action.paused = false;
    action.enabled = true;
    action.setEffectiveWeight(1);
    action.timeScale = speed;
    action.play();
    this.activeAction = action;

    // Lower smoothly from top of mattress & step cleanly forward onto the open plaza clear of the bed
    const targetGroundY = this.sampler.getHeightAt(this.root.position.x, this.root.position.z - 1.05);
    gsap.killTweensOf(this.root.position);
    gsap.to(this.root.position, {
      y: targetGroundY,
      z: this.root.position.z - 1.05,
      duration: dur * 0.62,
      delay: dur * 0.34,
      ease: 'power2.inOut'
    });
  }

  poseAsleep(bedInfo) {
    this.isAsleep = true;
    this.mustLeaveBed = true;
    this.sitState = 'standing';
    this.activeSeat = null;
    this.standUpTimer = 0;
    this.sitGraceTimer = 0;
    this.verticalVelocity = 0;
    this.isGrounded = true;
    if (this.onSitChange) this.onSitChange(false);

    gsap.killTweensOf(this.root.position);
    gsap.killTweensOf(this.sitAnim);
    this.sitAnim.factor = 0;
    this.applySitUniform(0);

    if (bedInfo?.wakeStandPos) {
      this.root.position.copy(bedInfo.wakeStandPos);
      // Place directly ON TOP of the mattress/blanket (~0.48m) instead of under the bed
      this.root.position.y = (bedInfo.bedPos ? bedInfo.bedPos.y : bedInfo.wakeStandPos.y) + 0.48;
      this.yaw = bedInfo.wakeYaw ?? Math.PI;
      this.root.rotation.y = this.yaw;
    }
    this.velocity.set(0, 0, 0);
    this.clearAutopilot();
    if (this.hasSkeletalClips && this.actions.wakeUp) {
      this.waveTimer = 0;
      this.wakeUpTimer = 0;
      if (this.activeAction && this.activeAction !== this.actions.wakeUp) {
        this.activeAction.stop();
      }
      const action = this.actions.wakeUp;
      action.reset();
      action.enabled = true;
      action.setEffectiveWeight(1);
      action.timeScale = 0;
      action.time = 0;
      action.paused = true;
      action.play();
      this.activeAction = action;
      this.mixer?.update(0);
    }
  }

  getWaveDuration() {
    if (!this.hasSkeletalClips || !this.actions.wave) return 0;
    return this.actions.wave.getClip().duration;
  }

  playWave() {
    if (!this.hasSkeletalClips || !this.actions.wave) return;
    this.waveTimer = this.actions.wave.getClip().duration;
    this.fadeToAction('wave', 1);
  }

  fadeToAction(name, speedRatio = 1) {
    if (!this.hasSkeletalClips || !this.actions[name]) return;
    const next = this.actions[name];
    next.timeScale = speedRatio;
    if (this.activeAction === next) return;
    next.reset().fadeIn(0.22).play();
    if (this.activeAction) {
      this.activeAction.fadeOut(0.22);
    }
    this.activeAction = next;
  }

  resolveCollisions(pos) {
    // 1. World play-zone clamp
    pos.x = THREE.MathUtils.clamp(pos.x, -36, 36);
    pos.z = THREE.MathUtils.clamp(pos.z, -155, 8.5);

    // 2. Circle colliders (trees, lamps, bench, signpost)
    for (const c of this.collidersCircle) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const minDist = this.playerRadius + c.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = (minDist - dist) / dist;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }

    // 3. Oriented Bounding Box (OBB) colliders for milestone buildings
    for (const b of this.collidersBox) {
      const cos = Math.cos(-b.rotY);
      const sin = Math.sin(-b.rotY);
      const relX = pos.x - b.x;
      const relZ = pos.z - b.z;
      const localX = relX * cos - relZ * sin;
      const localZ = relX * sin + relZ * cos;

      const clampedX = THREE.MathUtils.clamp(localX, -b.halfW, b.halfW);
      const clampedZ = THREE.MathUtils.clamp(localZ, -b.halfD, b.halfD);

      const dx = localX - clampedX;
      const dz = localZ - clampedZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < this.playerRadius * this.playerRadius) {
        let pushLocalX = 0;
        let pushLocalZ = 0;
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = this.playerRadius - dist;
          pushLocalX = (dx / dist) * overlap;
          pushLocalZ = (dz / dist) * overlap;
        } else {
          // Inside box fallback: push out along nearest face
          const penX = b.halfW - Math.abs(localX);
          const penZ = b.halfD - Math.abs(localZ);
          if (penX < penZ) pushLocalX = Math.sign(localX || 1) * (penX + this.playerRadius);
          else pushLocalZ = Math.sign(localZ || 1) * (penZ + this.playerRadius);
        }

        const wCos = Math.cos(b.rotY);
        const wSin = Math.sin(b.rotY);
        pos.x += pushLocalX * wCos - pushLocalZ * wSin;
        pos.z += pushLocalX * wSin + pushLocalZ * wCos;
      }
    }
  }

  setVisible(visible) {
    this.root.visible = visible;
    this.particlePoints.visible = visible;
  }

  installProceduralSitShaders(model) {
    this.visualPivot.updateMatrixWorld(true);
    const invPivot = new THREE.Matrix4().copy(this.visualPivot.matrixWorld).invert();

    model.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const modelToChar = new THREE.Matrix4().multiplyMatrices(invPivot, obj.matrixWorld);
      const charToModel = new THREE.Matrix4().copy(modelToChar).invert();

      const uniforms = {
        uSitFactor: { value: 0 },
        uModelToChar: { value: modelToChar },
        uCharToModel: { value: charToModel }
      };
      this.sitShaderUniforms.push(uniforms);

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        const cloned = mat.clone();
        cloned.onBeforeCompile = (shader) => {
          shader.uniforms.uSitFactor = uniforms.uSitFactor;
          shader.uniforms.uModelToChar = uniforms.uModelToChar;
          shader.uniforms.uCharToModel = uniforms.uCharToModel;

          shader.vertexShader = shader.vertexShader.replace(
            '#include <common>',
            `#include <common>
            uniform float uSitFactor;
            uniform mat4 uModelToChar;
            uniform mat4 uCharToModel;`
          );

          shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            if (uSitFactor > 0.001) {
              vec3 cPos = (uModelToChar * vec4(transformed, 1.0)).xyz;
              float hipY = 0.86;
              float kneeY = 0.44;
              float dropY = 0.34 * uSitFactor;
              float angle = uSitFactor * 1.46;
              float ca = cos(angle);
              float sa = sin(angle);

              // Keep hands outside thigh bend width when near hip height
              float legMask = cPos.y < 0.68 ? 1.0 : smoothstep(0.21, 0.145, abs(cPos.x));

              if (cPos.y >= hipY) {
                cPos.y -= dropY;
                cPos.z += (cPos.y - (hipY - dropY)) * 0.05 * uSitFactor;
              } else if (cPos.y >= kneeY) {
                float tLeg = legMask * uSitFactor;
                vec3 p = cPos;
                float dy = p.y - hipY;
                vec3 bent;
                bent.x = p.x;
                bent.y = hipY + dy * ca + p.z * sa - dropY;
                bent.z = p.z * ca - dy * sa;
                cPos = mix(vec3(p.x, p.y - dropY, p.z), bent, legMask);
              } else {
                float dKnee = kneeY - hipY;
                float kneeWorldY = hipY + dKnee * ca - dropY;
                float kneeWorldZ = -dKnee * sa;
                float dyFromKnee = cPos.y - kneeY;
                vec3 shin;
                shin.x = cPos.x;
                shin.y = max(0.03, kneeWorldY + dyFromKnee);
                shin.z = cPos.z + kneeWorldZ;
                cPos = mix(vec3(cPos.x, cPos.y - dropY, cPos.z), shin, legMask);
              }

              transformed = (uCharToModel * vec4(cPos, 1.0)).xyz;
            }`
          );
        };
        cloned.customProgramCacheKey = () => `sit-bend-${obj.uuid}`;
        if (Array.isArray(obj.material)) {
          const idx = obj.material.indexOf(mat);
          obj.material[idx] = cloned;
        } else {
          obj.material = cloned;
        }
      });
    });
  }

  applySitUniform(value) {
    for (const u of this.sitShaderUniforms) {
      u.uSitFactor.value = value;
    }
  }

  enterSeat(seatInfo) {
    if (!seatInfo || this.sitState !== 'standing' || this.seatCooldown > 0) return;
    this.sitState = 'sitting';
    this.activeSeat = seatInfo;
    this.clearAutopilot();
    this.velocity.set(0, 0, 0);

    // Smoothly glide character onto seat cushion facing the laptop
    gsap.killTweensOf(this.root.position);
    gsap.killTweensOf(this.sitAnim);

    // Position character slightly in front of chair so StandToSit hips land squarely on the cushion
    const sitStartX = seatInfo.sitStartPos ? seatInfo.sitStartPos.x : seatInfo.seatPos.x;
    const sitStartY = seatInfo.sitStartPos ? seatInfo.sitStartPos.y : seatInfo.seatPos.y;
    const sitStartZ = seatInfo.sitStartPos ? seatInfo.sitStartPos.z : seatInfo.seatPos.z;

    gsap.to(this.root.position, {
      x: sitStartX,
      y: sitStartY,
      z: sitStartZ,
      duration: 0.42,
      ease: 'power2.out'
    });

    this.yaw = seatInfo.seatYaw;
    this.root.rotation.y = this.yaw;

    if (this.hasSkeletalClips && this.actions.sit) {
      this.standUpTimer = 0;
      this.sitGraceTimer = 0.65; // prevent held W key from immediately standing up
      this.typingStartTimer = this.actions.typing
        ? Math.max(0.6, this.actions.sit.getClip().duration * 0.88)
        : 0;
      this.fadeToAction('sit', 1);
      this.sitState = 'seated';
      if (this.onSitChange) this.onSitChange(true);
      return;
    }

    gsap.to(this.sitAnim, {
      factor: 1,
      duration: 0.5,
      ease: 'power2.out',
      onUpdate: () => this.applySitUniform(this.sitAnim.factor),
      onComplete: () => {
        this.sitState = 'seated';
        if (this.onSitChange) this.onSitChange(true);
      }
    });
  }

  standUp() {
    if (this.sitState !== 'seated' && this.sitState !== 'sitting') return;
    this.sitState = 'standingUp';
    this.seatCooldown = 1.6;
    this.mustLeaveSeat = true;
    if (this.onSitChange) this.onSitChange(false);

    if (this.hasSkeletalClips && this.actions.standUp) {
      const dur = Math.max(0.45, this.actions.standUp.getClip().duration * 0.85);
      this.standUpTimer = dur;
      this.fadeToAction('standUp', 1.15);
      if (this.activeSeat?.standPos) {
        gsap.to(this.root.position, {
          x: this.activeSeat.standPos.x,
          z: this.activeSeat.standPos.z,
          duration: dur * 0.75,
          delay: dur * 0.2,
          ease: 'power2.out'
        });
      }
      this.activeSeat = null;
      return;
    }

    gsap.killTweensOf(this.sitAnim);
    gsap.to(this.sitAnim, {
      factor: 0,
      duration: 0.35,
      ease: 'power2.out',
      onUpdate: () => this.applySitUniform(this.sitAnim.factor),
      onComplete: () => {
        this.sitState = 'standing';
      }
    });

    if (this.activeSeat?.standPos) {
      this.root.position.x = THREE.MathUtils.lerp(this.root.position.x, this.activeSeat.standPos.x, 0.35);
      this.root.position.z = THREE.MathUtils.lerp(this.root.position.z, this.activeSeat.standPos.z, 0.35);
    }
    this.activeSeat = null;
  }

  update(delta, elapsed, inputManager, cameraYaw, controlsActive) {
    if (this.seatCooldown > 0) {
      this.seatCooldown = Math.max(0, this.seatCooldown - delta);
    }

    // Keep character resting cleanly ON TOP of the bed while asleep or getting up (skip ground-snapping!)
    if (this.isAsleep) {
      if (this.root.visible && this.hasSkeletalClips && this.mixer) this.mixer.update(delta);
      return;
    }
    if (this.wakeUpTimer > 0) {
      if (this.hasSkeletalClips && this.mixer) this.mixer.update(delta);
      this.wakeUpTimer = Math.max(0, this.wakeUpTimer - delta);
      return;
    }

    // Play real SitToStand clip to completion before restoring free locomotion
    if (this.sitState === 'standingUp') {
      if (this.hasSkeletalClips && this.mixer) {
        this.mixer.update(delta);
        if (this.standUpTimer > 0) {
          this.standUpTimer -= delta;
          if (this.standUpTimer <= 0) {
            this.sitState = 'standing';
          }
        }
      }
      return;
    }

    // If seated / sitting, keep character locked until player presses movement input
    if (this.sitState === 'seated' || this.sitState === 'sitting') {
      if (this.hasSkeletalClips && this.mixer) {
        this.mixer.update(delta);
        if (this.typingStartTimer > 0 && this.actions.typing) {
          this.typingStartTimer -= delta;
          if (this.typingStartTimer <= 0) {
            this.fadeToAction('typing', 1);
          }
        }
      }
      if (this.sitGraceTimer > 0) {
        this.sitGraceTimer = Math.max(0, this.sitGraceTimer - delta);
      }
      if (!this.hasSkeletalClips) {
        this.visualPivot.rotation.x = THREE.MathUtils.lerp(this.visualPivot.rotation.x, 0.06, 0.1);
        this.visualPivot.rotation.z = THREE.MathUtils.lerp(this.visualPivot.rotation.z, 0, 0.1);
        this.visualPivot.position.y = Math.sin(elapsed * 2.0) * 0.01;
      }

      if (controlsActive && (!this.sitGraceTimer || this.sitGraceTimer <= 0)) {
        const axes = inputManager.getMoveAxes();
        if (axes.hasInput || inputManager.isJumping()) {
          this.standUp();
        }
      }
      return;
    }

    let moveX = 0;
    let moveZ = 0;
    let sprinting = false;
    let hasInput = false;

    if (controlsActive) {
      const axes = inputManager.getMoveAxes();
      if (axes.hasInput) {
        this.clearAutopilot();
        hasInput = true;
        sprinting = inputManager.isSprinting();

        // Camera-relative GTA movement vectors
        const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
        const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

        const dir = new THREE.Vector3()
          .addScaledVector(forward, axes.y)
          .addScaledVector(right, axes.x);

        if (dir.lengthSq() > 0.001) {
          dir.normalize();
          moveX = dir.x;
          moveZ = dir.z;
        }
      } else if (this.autopilotTarget) {
        const dx = this.autopilotTarget.x - this.root.position.x;
        const dz = this.autopilotTarget.z - this.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.15) {
          const cb = this.autopilotTarget.onArrive;
          this.clearAutopilot();
          if (cb) cb();
        } else {
          hasInput = true;
          sprinting = dist > 12;
          moveX = dx / dist;
          moveZ = dz / dist;
        }
      }
    }

    const maxSpeed = sprinting ? this.sprintSpeed : this.walkSpeed;
    const targetVx = hasInput ? moveX * maxSpeed : 0;
    const targetVz = hasInput ? moveZ * maxSpeed : 0;

    // Exponential spring smoothing for ultra-silky GTA inertia
    const smoothRate = hasInput ? 11.5 : 9.5;
    const blend = 1 - Math.exp(-smoothRate * delta);
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVx, blend);
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVz, blend);

    // Move & resolve smooth collision sliding
    this.root.position.x += this.velocity.x * delta;
    this.root.position.z += this.velocity.z * delta;
    this.resolveCollisions(this.root.position);

    // Jump hop + Ground height snapping
    const groundY = this.sampler.getHeightAt(this.root.position.x, this.root.position.z);
    if (controlsActive && inputManager.isJumping() && this.isGrounded) {
      this.verticalVelocity = 5.4;
      this.isGrounded = false;
    }

    if (!this.isGrounded) {
      this.verticalVelocity -= 15.5 * delta;
      this.root.position.y += this.verticalVelocity * delta;
      if (this.root.position.y <= groundY) {
        this.root.position.y = groundY;
        this.verticalVelocity = 0;
        this.isGrounded = true;
      }
    } else {
      // Smooth height climb/descent matching terrain elevation
      this.root.position.y = THREE.MathUtils.lerp(
        this.root.position.y,
        groundY,
        1 - Math.exp(-18 * delta)
      );
    }

    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const speedNorm = THREE.MathUtils.clamp(horizontalSpeed / this.sprintSpeed, 0, 1);

    // Shortest-angle turn rotation & corner banking
    let turnRate = 0;
    if (horizontalSpeed > 0.25) {
      const targetYaw = Math.atan2(this.velocity.x, this.velocity.z);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      const rotStep = diff * (1 - Math.exp(-12 * delta));
      this.yaw += rotStep;
      turnRate = THREE.MathUtils.clamp(diff, -1.2, 1.2);
    }

    this.root.rotation.y = this.yaw;

    // AnimationMixer or Procedural GTA Locomotion
    if (this.hasSkeletalClips && this.mixer) {
      this.mixer.update(delta);
      if (this.waveTimer > 0) this.waveTimer = Math.max(0, this.waveTimer - delta);

      if (!this.isGrounded && this.actions.jump) {
        this.waveTimer = 0;
        this.fadeToAction('jump', 1.35);
      } else if (horizontalSpeed >= 0.35) {
        this.waveTimer = 0;
        if (horizontalSpeed < 7.2) this.fadeToAction('walk', Math.max(0.75, horizontalSpeed / 5.2));
        else this.fadeToAction('run', Math.max(0.9, horizontalSpeed / 8.8));

        // Footstep sound & dust spark on stride valley
        const cadence = sprinting ? 14.5 : 9.8;
        this.stridePhase += delta * cadence;
        const halfCycle = Math.floor(this.stridePhase / Math.PI);
        if (halfCycle !== this.lastStepHalfCycle) {
          this.lastStepHalfCycle = halfCycle;
          this.soundEngine?.playFootstep(sprinting);
          this.spawnFootstepParticle();
        }
      } else if (this.waveTimer > 0 && this.actions.wave) {
        this.fadeToAction('wave', 1);
      } else {
        this.fadeToAction('idle', 1);
      }
    } else {
      // Smooth procedural locomotion (forward lean + turn bank + natural stride bounce + breathing idle)
      const targetPitch = speedNorm * (sprinting ? 0.14 : 0.08);
      const targetRoll = -turnRate * speedNorm * 0.16;

      this.visualPivot.rotation.x = THREE.MathUtils.lerp(
        this.visualPivot.rotation.x,
        targetPitch,
        1 - Math.exp(-10 * delta)
      );
      this.visualPivot.rotation.z = THREE.MathUtils.lerp(
        this.visualPivot.rotation.z,
        targetRoll,
        1 - Math.exp(-10 * delta)
      );

      if (horizontalSpeed > 0.3 && this.isGrounded) {
        const cadence = sprinting ? 14.5 : 9.8;
        this.stridePhase += delta * cadence;
        const bobY = Math.abs(Math.sin(this.stridePhase)) * (sprinting ? 0.095 : 0.055);
        const swayZ = Math.sin(this.stridePhase) * (sprinting ? 0.045 : 0.025);

        this.visualPivot.position.y = THREE.MathUtils.lerp(
          this.visualPivot.position.y,
          bobY,
          1 - Math.exp(-20 * delta)
        );
        this.visualPivot.rotation.z += swayZ;

        // Footstep sound & dust spark on stride valley
        const halfCycle = Math.floor(this.stridePhase / Math.PI);
        if (halfCycle !== this.lastStepHalfCycle) {
          this.lastStepHalfCycle = halfCycle;
          this.soundEngine?.playFootstep(sprinting);
          this.spawnFootstepParticle();
        }
      } else {
        // Gentle living breathing idle
        const idleFloat = Math.sin(elapsed * 2.2) * 0.015;
        this.visualPivot.position.y = THREE.MathUtils.lerp(
          this.visualPivot.position.y,
          idleFloat,
          1 - Math.exp(-8 * delta)
        );
      }
    }

    // Contact shadow scale with jump height
    const heightAboveGround = Math.max(0, this.root.position.y - groundY);
    const shadowScale = Math.max(0.55, 1 - heightAboveGround * 0.25);
    this.shadowBlob.scale.setScalar(shadowScale);
    this.shadowBlob.position.y = -heightAboveGround + 0.03;

    // Update footstep particles only while at least one spark is alive
    if (this.hasActiveParticles) {
      const pAttr = this.particlePoints.geometry.attributes.position;
      let anyAlive = false;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (p.life > 0) {
          anyAlive = true;
          p.life -= delta;
          p.pos.addScaledVector(p.vel, delta);
          p.vel.y -= 1.8 * delta;
          pAttr.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
        } else {
          pAttr.setXYZ(i, 0, -50, 0);
        }
      }
      pAttr.needsUpdate = true;
      this.hasActiveParticles = anyAlive;
    }
  }

  getPosition() {
    return this.root.position;
  }
}
