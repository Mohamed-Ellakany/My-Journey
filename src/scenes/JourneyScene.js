import * as THREE from 'three';
import { TerrainSampler } from '../world/TerrainSampler.js';
import { SkyAndCelestials } from '../world/SkyAndCelestials.js';
import { WinterSystem } from '../world/WinterSystem.js';
import { AutumnLeaves } from '../world/AutumnLeaves.js';
import { DistantScenery } from '../world/DistantScenery.js';
import { PathAndTerrain } from '../world/PathAndTerrain.js';
import { Props } from '../world/Props.js';
import { StationFactory } from '../stations/StationFactory.js';
import { ProximitySystem } from '../stations/ProximitySystem.js';
import { CharacterController } from '../character/CharacterController.js';
import { ThirdPersonCamera } from '../character/ThirdPersonCamera.js';
import { FocusThoughtBubbles } from '../world/FocusThoughtBubbles.js';
import { CompanionDog } from '../world/CompanionDog.js';

export class JourneyScene {
  constructor(engine, inputManager, assetLoader, soundEngine) {
    this.engine = engine;
    this.scene = engine.scene;
    this.camera = engine.camera;
    this.inputManager = inputManager;
    this.assetLoader = assetLoader;
    this.soundEngine = soundEngine;

    this.hasStarted = false;
    this.hoveredSign = null;
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    const maxAniso = Math.min(this.engine.renderer.capabilities.getMaxAnisotropy(), 16);
    this.sampler = new TerrainSampler();
    this.sky = new SkyAndCelestials(this.scene);
    this.winter = new WinterSystem(this.scene);
    this.autumnLeaves = new AutumnLeaves(this.scene);
    this.distantScenery = new DistantScenery(this.scene);
    this.world = new PathAndTerrain(this.scene, this.sampler);
    this.props = new Props(this.scene, this.sampler);
    this.stations = new StationFactory(this.scene, this.sampler, maxAniso);
    this.proximity = new ProximitySystem(this.scene, this.sampler);

    this.character = new CharacterController(
      this.scene,
      this.sampler,
      this.assetLoader,
      this.soundEngine
    );
    this.character.setColliders(
      [...this.world.colliders, ...this.props.colliders],
      this.stations.colliders
    );

    this.thirdPersonCamera = new ThirdPersonCamera(this.camera, this.sampler);
    this.thoughtBubbles = new FocusThoughtBubbles(this.character.root);
    this.dog = new CompanionDog(this.scene, this.sampler, this.soundEngine);
    this.hoveredDog = false;
    this.onDogPet = null;

    this.bindInteractions();
  }

  async init(onProgress) {
    const maxAniso = Math.min(this.engine.renderer.capabilities.getMaxAnisotropy(), 16);
    await this.character.loadCharacterModel('./models/character.glb', onProgress, maxAniso);
    // Keep 3D character softly hidden while 2D Hero Portrait is displayed
    this.character.setVisible(false);
    this.engine.onUpdate((delta, elapsed) => this.update(delta, elapsed));
  }

  bindInteractions() {
    this.pendingHoverX = 0;
    this.pendingHoverY = 0;
    this.hoverDirty = false;
    this.lastHoverCheck = 0;

    this.inputManager.on('click', ({ clientX, clientY }) => {
      this.handleWorldClick(clientX, clientY);
    });

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        this.pendingHoverX = e.clientX;
        this.pendingHoverY = e.clientY;
        this.hoverDirty = true;
      },
      { passive: true }
    );
  }

  handleSignHover(clientX, clientY) {
    this.pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    this.pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const dogHits = this.dog
      ? this.raycaster.intersectObjects(this.dog.getInteractiveMeshes(), false)
      : [];
    if (dogHits.length > 0) {
      if (this.hoveredSign) {
        this.hoveredSign.material.emissiveIntensity = this.hoveredSign.userData.baseEmissive;
        this.hoveredSign = null;
      }
      this.hoveredDog = true;
      this.dog.setHovered(true);
      document.body.style.cursor = 'pointer';
      return;
    } else if (this.hoveredDog) {
      this.hoveredDog = false;
      this.dog?.setHovered(false);
      document.body.style.cursor = 'default';
    }

    const hits = this.raycaster.intersectObjects(this.props.getInteractiveMeshes(), false);
    if (this.hoveredSign && (!hits.length || hits[0].object !== this.hoveredSign)) {
      this.hoveredSign.material.emissiveIntensity = this.hoveredSign.userData.baseEmissive;
      this.hoveredSign = null;
      document.body.style.cursor = 'default';
    }

    if (hits.length > 0) {
      const obj = hits[0].object;
      this.hoveredSign = obj;
      obj.material.emissiveIntensity = 0.65;
      document.body.style.cursor = 'pointer';
    }
  }

  handleWorldClick(clientX, clientY) {
    this.pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    this.pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    if (this.dog) {
      const dogHits = this.raycaster.intersectObjects(this.dog.getInteractiveMeshes(), false);
      if (dogHits.length > 0) {
        const count = this.dog.pet();
        this.onDogPet?.(count);
        return;
      }
    }

    const hits = this.raycaster.intersectObjects(this.props.getInteractiveMeshes(), false);
    if (hits.length > 0) {
      const stationId = hits[0].object.userData.stationId;
      if (stationId) {
        if (!this.hasStarted) {
          this.startJourney(() => this.walkToStation(stationId));
        } else {
          this.walkToStation(stationId);
        }
      }
    }
  }

  startJourney(onComplete) {
    if (this.hasStarted && this.thirdPersonCamera.mode === 'gameplay') {
      if (onComplete) onComplete();
      return;
    }
    this.hasStarted = true;
    this.soundEngine.unlock();
    if (this.onStartFromWorld) this.onStartFromWorld();
    const bedInfo = this.props.getBedInfo();
    this.character.poseAsleep(bedInfo);
    this.character.setVisible(true);
    const wakeDuration = this.character.getWakeUpDuration(2.2);

    this.thirdPersonCamera.enterGameplay(this.character.getPosition(), onComplete, {
      charYaw: this.character.yaw,
      onWakeStart: wakeDuration > 0 ? () => this.character.playWakeUp(2.2) : undefined,
      wakeDuration,
      onWaveStart: () => this.character.playWave(),
      waveDuration: this.character.getWaveDuration()
    });
  }

  returnToBedHero() {
    this.hasStarted = false;
    this.character.clearAutopilot();
    const bedInfo = this.props.getBedInfo();
    this.character.poseAsleep(bedInfo);
    this.character.setVisible(false);
    this.thirdPersonCamera.returnToHero(() => {
      if (!this.hasStarted && this.onReturnToHero) this.onReturnToHero();
    });
  }

  walkToStation(stationId) {
    const station = this.proximity.getStationById(stationId);
    if (!station) return;
    if (!this.hasStarted) {
      this.startJourney(() => this.walkToStation(stationId));
      return;
    }
    const [rx, , rz] = station.ringPos;
    const roadPoint = this.sampler.getClosestPathInfo(0, rz).point;
    // Route along the clear road centerline first, then step cleanly onto the plaza ring
    const currentZ = this.character.getPosition().z;
    if (Math.abs(currentZ - rz) > 6) {
      this.character.setAutopilotTarget(roadPoint.x, rz, () => {
        this.character.setAutopilotTarget(rx, rz);
      });
    } else {
      this.character.setAutopilotTarget(rx, rz);
    }
  }

  applyAtmosphereToWorld(dayFactor, winterFactor) {
    this.world.setDayFactor(dayFactor, winterFactor);
    this.props.setDayFactor(dayFactor);
    this.stations.setDayFactor(dayFactor, winterFactor);
    this.character.setDayFactor(dayFactor, winterFactor);
    this.winter.setWinterFactor(winterFactor, dayFactor);
    this.autumnLeaves.setWinterFactor(winterFactor);
    this.distantScenery.setDayFactor(dayFactor, winterFactor);
    this.engine.setAtmosphere(dayFactor, winterFactor);
  }

  toggleDayNight() {
    this.soundEngine.unlock();
    const isDay = this.sky.toggleDayNight((dayFactor, winterFactor) => {
      this.applyAtmosphereToWorld(dayFactor, winterFactor);
    });
    this.soundEngine.setDayMode(isDay);
    return isDay;
  }

  tryPetNearbyDog(maxDist = 3.8) {
    if (!this.dog) return false;
    const playerPos = this.character.getPosition();
    const dogPos = this.dog.getPosition();
    if (Math.hypot(playerPos.x - dogPos.x, playerPos.z - dogPos.z) <= maxDist) {
      const count = this.dog.pet();
      this.onDogPet?.(count);
      return true;
    }
    return false;
  }

  toggleWinter() {
    this.soundEngine.unlock();
    const isWinter = this.sky.toggleWinter((dayFactor, winterFactor) => {
      this.applyAtmosphereToWorld(dayFactor, winterFactor);
    });
    this.soundEngine.setWinterMode(isWinter);
    return isWinter;
  }

  update(delta, elapsed) {
    const controlsActive = this.hasStarted && this.thirdPersonCamera.mode === 'gameplay';

    this.character.update(
      delta,
      elapsed,
      this.inputManager,
      this.thirdPersonCamera.getYaw(),
      controlsActive
    );

    const playerPos = this.character.getPosition();

    this.thirdPersonCamera.update(
      delta,
      playerPos,
      this.character.velocity,
      this.inputManager
    );

    this.sky.update(elapsed, delta, playerPos.z);
    this.winter.update(elapsed, playerPos.z);
    this.autumnLeaves.update(elapsed);
    this.world.update(elapsed, this.sky.state.winterFactor);
    this.thoughtBubbles.update(elapsed);
    this.dog?.update(delta, elapsed, playerPos, this.hasStarted && this.thirdPersonCamera.mode === 'gameplay');
    this.props.update(elapsed);
    this.stations.update(elapsed);

    if (this.hoverDirty && !this.inputManager.isDragging && elapsed - this.lastHoverCheck > 0.065) {
      this.hoverDirty = false;
      this.lastHoverCheck = elapsed;
      this.handleSignHover(this.pendingHoverX, this.pendingHoverY);
    }

    if (this.hasStarted) {
      this.proximity.update(playerPos, elapsed);

      // Proximity auto-sit on the developer chair in front of laptop & coffee
      const seatInfo = this.props.getSeatInfo();
      if (seatInfo) {
        const distToSeat = Math.hypot(
          playerPos.x - seatInfo.seatPos.x,
          playerPos.z - seatInfo.seatPos.z
        );
        if (this.character.mustLeaveSeat && distToSeat > seatInfo.triggerRadius + 0.55) {
          this.character.mustLeaveSeat = false;
        }
        if (
          !this.character.mustLeaveSeat &&
          this.character.sitState === 'standing' &&
          this.character.seatCooldown <= 0 &&
          distToSeat <= seatInfo.triggerRadius
        ) {
          this.character.enterSeat(seatInfo);
        }
      }

      // Proximity return-to-bed -> sleep & return to Hero start screen
      const bedInfo = this.props.getBedInfo();
      if (bedInfo && this.character.sitState === 'standing') {
        const distToBed = Math.hypot(
          playerPos.x - bedInfo.bedPos.x,
          playerPos.z - bedInfo.bedPos.z
        );
        if (this.character.mustLeaveBed && distToBed > bedInfo.triggerRadius + 1.0) {
          this.character.mustLeaveBed = false;
        }
        if (
          !this.character.mustLeaveBed &&
          !this.character.isAsleep &&
          this.thirdPersonCamera.mode === 'gameplay' &&
          this.character.wakeUpTimer <= 0 &&
          distToBed <= bedInfo.triggerRadius
        ) {
          this.returnToBedHero();
        }
      }
    }
  }
}
