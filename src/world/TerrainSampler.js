import * as THREE from 'three';
import { PATH_CONTROL_POINTS, STATIONS } from '../data/portfolioData.js';

export class TerrainSampler {
  constructor() {
    this.curve = new THREE.CatmullRomCurve3(
      PATH_CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      'catmullrom',
      0.45
    );

    this.samplesCount = 320;
    this.samples = [];
    for (let i = 0; i <= this.samplesCount; i++) {
      const t = i / this.samplesCount;
      const pt = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t).normalize();
      this.samples.push({ t, pt, tangent });
    }
  }

  getClosestPathInfo(x, z) {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    for (let i = 0; i < this.samples.length; i++) {
      const p = this.samples[i].pt;
      const dx = x - p.x;
      const dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }

    const sample = this.samples[bestIdx];
    return {
      t: sample.t,
      point: sample.pt,
      tangent: sample.tangent,
      distance: Math.sqrt(bestDistSq)
    };
  }

  getHeightAt(x, z) {
    const info = this.getClosestPathInfo(x, z);
    const roadY = info.point.y;
    const d = info.distance;

    // Smoothly raise walking height onto the Next Chapter circular summit terrace
    const nc = STATIONS.find((s) => s.id === 'next-chapter');
    let summitOverride = null;
    if (nc) {
      const ndx = x - nc.buildingPos[0];
      const ndz = z - nc.buildingPos[2];
      const nd = Math.hypot(ndx, ndz);
      const terraceTop = nc.buildingPos[1] + 0.06;
      if (nd <= 8.85) {
        return terraceTop;
      } else if (nd < 11.2) {
        const blend = THREE.MathUtils.smoothstep(nd, 11.2, 8.85);
        summitOverride = { terraceTop, blend };
      }
    }

    // Flat road + flat building shoulder up to 11.5m from centerline
    if (d <= 4.0) {
      if (summitOverride) {
        return THREE.MathUtils.lerp(roadY, summitOverride.terraceTop, summitOverride.blend);
      }
      return roadY;
    }

    // Check if near any station plaza — keep station pad flat with road height at its z
    for (const s of STATIONS) {
      const dx = x - s.buildingPos[0];
      const dz = z - s.buildingPos[2];
      if (dx * dx + dz * dz < 144) {
        return s.buildingPos[1];
      }
    }

    // Gentle valley hills outside the corridor
    const shoulderBlend = THREE.MathUtils.smoothstep(d, 4.0, 18.0);
    const hillWave =
      Math.sin(x * 0.085) * Math.cos(z * 0.075) * 1.45 +
      Math.sin(x * 0.04 + z * 0.03) * 1.1;

    // Distant mountain peak behind Next Chapter overlook
    let summitLift = 0;
    if (z < -158) {
      const distPastSummit = Math.min(1, (-158 - z) / 45);
      summitLift = -distPastSummit * distPastSummit * 4.0;
    }

    // Outer valley walls
    const edgeWall = THREE.MathUtils.smoothstep(Math.abs(x), 24, 58) * 10.5;

    return roadY + shoulderBlend * (hillWave + 0.35) + edgeWall + summitLift;
  }
}
