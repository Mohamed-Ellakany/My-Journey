import * as THREE from 'three';
import { STATIONS } from '../data/portfolioData.js';

export class ProximitySystem {
  constructor(scene, terrainSampler) {
    this.scene = scene;
    this.sampler = terrainSampler;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.rings = [];
    this.visited = new Set();
    this.activeStation = null;
    this.listeners = {
      enter: [],
      exit: [],
      visitChange: []
    };

    this.createStationRings();
  }

  on(event, cb) {
    if (this.listeners[event]) this.listeners[event].push(cb);
  }

  emit(event, data) {
    if (!this.listeners[event]) return;
    for (const cb of this.listeners[event]) cb(data);
  }

  createStationRings() {
    for (const station of STATIONS) {
      const [rx, , rz] = station.ringPos;
      const ry = this.sampler.getHeightAt(rx, rz) + 0.04;

      const pad = new THREE.Group();
      pad.position.set(rx, ry, rz);

      const outerMat = new THREE.MeshBasicMaterial({
        color: station.ringColor,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.72, 42), outerMat);
      outerRing.rotation.x = -Math.PI / 2;
      pad.add(outerRing);

      const innerMat = new THREE.MeshBasicMaterial({
        color: station.ringColor,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
      });
      const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(1.4, 36), innerMat);
      innerDisc.rotation.x = -Math.PI / 2;
      pad.add(innerDisc);

      // Subtle low ground aura ring instead of tall opaque cylinder
      const beamMat = new THREE.MeshBasicMaterial({
        color: station.ringColor,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.65, 0.55, 28, 1, true), beamMat);
      beam.position.y = 0.28;
      pad.add(beam);

      this.group.add(pad);
      this.rings.push({
        station,
        group: pad,
        outerRing,
        innerDisc,
        beam,
        outerMat,
        innerMat,
        beamMat,
        pos: new THREE.Vector3(rx, ry, rz)
      });
    }
  }

  update(playerPos, elapsed) {
    let closest = null;
    let closestDist = Infinity;

    for (const r of this.rings) {
      // Pulse animation
      const pulse = 1 + Math.sin(elapsed * 3.0 + r.pos.z) * 0.06;
      r.outerRing.scale.setScalar(pulse);
      r.beamMat.opacity = 0.11 + Math.sin(elapsed * 2.5 + r.pos.x) * 0.04;

      const dist = Math.hypot(playerPos.x - r.pos.x, playerPos.z - r.pos.z);
      if (dist <= r.station.triggerRadius && dist < closestDist) {
        closest = r;
        closestDist = dist;
      }
    }

    const nextStation = closest ? closest.station : null;
    if (nextStation?.id !== this.activeStation?.id) {
      if (this.activeStation) {
        this.emit('exit', this.activeStation);
      }
      this.activeStation = nextStation;
      if (nextStation) {
        if (!this.visited.has(nextStation.id)) {
          this.visited.add(nextStation.id);
          if (closest) {
            closest.outerMat.color.set('#34d399');
            closest.innerMat.color.set('#34d399');
            closest.beamMat.color.set('#34d399');
          }
          this.emit('visitChange', {
            visitedCount: this.visited.size,
            total: STATIONS.length,
            visitedIds: Array.from(this.visited)
          });
        }
        this.emit('enter', nextStation);
      }
    }
  }

  getStationById(id) {
    return STATIONS.find((s) => s.id === id) || null;
  }
}
