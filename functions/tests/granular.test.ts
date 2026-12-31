import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  coupleGranular,
  createGranular,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  granularTimeStep,
  loadContinuum,
  restore,
  serializeContinuum,
  setMassProperties,
  snapshot,
  stepCoupledGranular,
  stepGranular,
  type Granular,
} from '../src/index';

function totalLinearMomentum(g: Granular): [number, number, number] {
  let px = 0,
    py = 0,
    pz = 0;
  const n = g.position.length / 3;
  for (let i = 0; i < n; i++) {
    const m = g.masses[i]!;
    px += m * g.velocity[3 * i]!;
    py += m * g.velocity[3 * i + 1]!;
    pz += m * g.velocity[3 * i + 2]!;
  }
  return [px, py, pz];
}

function totalAngularMomentum(g: Granular): [number, number, number] {
  let lx = 0,
    ly = 0,
    lz = 0;
  const n = g.position.length / 3;
  for (let i = 0; i < n; i++) {
    const m = g.masses[i]!;
    const I = g.inertias[i]!;
    const x = g.position[3 * i]!,
      y = g.position[3 * i + 1]!,
      z = g.position[3 * i + 2]!;
    const vx = g.velocity[3 * i]!,
      vy = g.velocity[3 * i + 1]!,
      vz = g.velocity[3 * i + 2]!;
    const wx = g.spin[3 * i]!,
      wy = g.spin[3 * i + 1]!,
      wz = g.spin[3 * i + 2]!;
    lx += m * (y * vz - z * vy) + I * wx;
    ly += m * (z * vx - x * vz) + I * wy;
    lz += m * (x * vy - y * vx) + I * wz;
  }
  return [lx, ly, lz];
}

describe('Chrono-style Granular DEM', () => {
  it('matches analytical Hertz static equilibrium overlap and elastic/inelastic rebound', () => {
    const r = 0.05;
    const m = 0.5;
    const young = 2e6;
    const poisson = 0.3;
    const gAcc = 9.81;
    const eStarWall = young / (1 - poisson * poisson);
    const expectedOverlap = ((3 * m * gAcc) / (4 * eStarWall * Math.sqrt(r))) ** (2 / 3);

    const floorGrain = createGranular({
      positions: [[0, r, 0]],
      radius: r,
      particleMass: m,
      contactModel: 'hertz',
      young,
      poisson,
      restitution: 0.3,
      gravity: [0, -gAcc, 0],
      bounds: { min: [-1, 0, -1], max: [1, 2, 1] },
    });
    expect(granularTimeStep(floorGrain)).toBeGreaterThan(0);
    for (let i = 0; i < 600; i++) stepGranular(floorGrain, 0.002, 20);
    expect(r - floorGrain.position[1]!).toBeCloseTo(expectedOverlap, 4);

    // Elastic head-on Hertz collision (restitution = 1) conserves kinetic energy.
    const v0 = 0.4;
    const elastic = createGranular({
      positions: [
        [-0.055, 0, 0],
        [0.055, 0, 0],
      ],
      velocities: [
        [v0, 0, 0],
        [-v0, 0, 0],
      ],
      radius: r,
      particleMass: m,
      contactModel: 'hertz',
      young: 1e6,
      poisson: 0.25,
      restitution: 1,
      gravity: [0, 0, 0],
    });
    const ke0 = m * v0 * v0;
    for (let i = 0; i < 40; i++) stepGranular(elastic, 0.001, 20);
    expect(elastic.velocity[0]!).toBeLessThan(-0.39);
    expect(elastic.velocity[3]!).toBeGreaterThan(0.39);
    const ke1 = 0.5 * m * (elastic.velocity[0]! ** 2 + elastic.velocity[3]! ** 2);
    expect(ke1 / ke0).toBeCloseTo(1, 2);

    // Inelastic Hertz collision (restitution = 0.6) recovers coefficient of restitution via Tsuji damping.
    const inelastic = createGranular({
      positions: [
        [-0.055, 0, 0],
        [0.055, 0, 0],
      ],
      velocities: [
        [v0, 0, 0],
        [-v0, 0, 0],
      ],
      radius: r,
      particleMass: m,
      contactModel: 'hertz',
      young: 1e6,
      poisson: 0.25,
      restitution: 0.6,
      gravity: [0, 0, 0],
    });
    for (let i = 0; i < 50; i++) stepGranular(inelastic, 0.001, 20);
    const measuredE = Math.abs(inelastic.velocity[3]! - inelastic.velocity[0]!) / (2 * v0);
    expect(measuredE).toBeGreaterThan(0.56);
    expect(measuredE).toBeLessThan(0.64);
  });

  it('supports constant and DMT cohesion pull-off thresholds', () => {
    const r = 0.05;
    const m = 0.1;
    const gAcc = 9.81; // weight = 0.981 N

    // Constant cohesion F_c = 1.5 N > weight holds grain to ceiling; F_c = 0.5 N < weight detaches.
    const holds = createGranular({
      positions: [[0, 0.95 - 1e-4, 0]],
      radius: r,
      particleMass: m,
      stiffness: 5e4,
      damping: 50,
      cohesionModel: 'constant',
      cohesion: 1.5,
      cohesionRange: 0.005,
      gravity: [0, -gAcc, 0],
      bounds: { min: [-1, 0, -1], max: [1, 1, 1] },
    });
    const drops = createGranular({
      positions: [[0, 0.95 - 1e-4, 0]],
      radius: r,
      particleMass: m,
      stiffness: 5e4,
      damping: 50,
      cohesionModel: 'constant',
      cohesion: 0.5,
      cohesionRange: 0.005,
      gravity: [0, -gAcc, 0],
      bounds: { min: [-1, 0, -1], max: [1, 1, 1] },
    });
    for (let i = 0; i < 40; i++) {
      stepGranular(holds, 0.005, 10);
      stepGranular(drops, 0.005, 10);
    }
    expect(holds.position[1]!).toBeGreaterThan(0.94);
    expect(drops.position[1]!).toBeLessThan(0.85);

    // DMT pull-off scales linearly with radius: F_pull = 2 * pi * R * surfaceEnergy.
    // For surfaceEnergy = 5 J/m^2:
    //   R = 0.05 => F_pull = 1.5708 N > weight 0.981 N (holds)
    //   R = 0.02 => F_pull = 0.6283 N < weight 0.981 N (detaches)
    const dmtBig = createGranular({
      positions: [[0, 1 - 0.05 - 1e-4, 0]],
      radius: 0.05,
      particleMass: m,
      stiffness: 5e4,
      damping: 50,
      cohesionModel: 'dmt',
      surfaceEnergy: 5,
      cohesionRange: 0.005,
      gravity: [0, -gAcc, 0],
      bounds: { min: [-1, 0, -1], max: [1, 1, 1] },
    });
    const dmtSmall = createGranular({
      positions: [[0, 1 - 0.02 - 1e-4, 0]],
      radius: 0.02,
      particleMass: m,
      stiffness: 5e4,
      damping: 50,
      cohesionModel: 'dmt',
      surfaceEnergy: 5,
      cohesionRange: 0.005,
      gravity: [0, -gAcc, 0],
      bounds: { min: [-1, 0, -1], max: [1, 1, 1] },
    });
    for (let i = 0; i < 40; i++) {
      stepGranular(dmtBig, 0.005, 10);
      stepGranular(dmtSmall, 0.005, 10);
    }
    expect(dmtBig.position[1]!).toBeGreaterThan(0.94);
    expect(dmtSmall.position[1]!).toBeLessThan(0.88);
  });

  it('brakes a rolling grain smoothly and conserves pair angular momentum with rolling/spinning friction', () => {
    const r = 0.05;
    const v0 = 0.5;
    const freeRoll = createGranular({
      positions: [[0, r - 1e-4, 0]],
      velocities: [[v0, 0, 0]],
      spins: [[0, 0, -v0 / r]],
      radius: r,
      particleMass: 0.2,
      stiffness: 2e4,
      damping: 30,
      friction: 0.5,
      rollingFriction: 0,
      gravity: [0, -9.81, 0],
      bounds: { min: [-5, 0, -1], max: [5, 2, 1] },
    });
    const dampedRoll = createGranular({
      positions: [[0, r - 1e-4, 0]],
      velocities: [[v0, 0, 0]],
      spins: [[0, 0, -v0 / r]],
      radius: r,
      particleMass: 0.2,
      stiffness: 2e4,
      damping: 30,
      friction: 0.5,
      rollingFriction: 0.2,
      gravity: [0, -9.81, 0],
      bounds: { min: [-5, 0, -1], max: [5, 2, 1] },
    });
    for (let i = 0; i < 200; i++) {
      stepGranular(freeRoll, 0.005, 10);
      stepGranular(dampedRoll, 0.005, 10);
    }
    expect(freeRoll.velocity[0]!).toBeGreaterThan(0.45);
    expect(Math.abs(dampedRoll.velocity[0]!)).toBeLessThan(1e-6);
    expect(Math.abs(dampedRoll.spin[2]!)).toBeLessThan(1e-5);

    // Zero-gravity spinning collision with rolling + spinning resistance strictly conserves P and L.
    const pair = createGranular({
      positions: [
        [-0.08, 0.02, 0],
        [0.08, -0.02, 0],
      ],
      velocities: [
        [0.6, 0, 0],
        [-0.4, 0.1, 0],
      ],
      spins: [
        [3, 4, -5],
        [-2, 1, 6],
      ],
      radii: [0.07, 0.1],
      density: 2500,
      contactModel: 'hertz',
      young: 5e5,
      poisson: 0.3,
      restitution: 0.7,
      friction: 0.4,
      rollingFriction: 0.15,
      spinningFriction: 0.1,
      gravity: [0, 0, 0],
    });
    const p0 = totalLinearMomentum(pair);
    const l0 = totalAngularMomentum(pair);
    for (let i = 0; i < 40; i++) stepGranular(pair, 0.002, 10);
    const p1 = totalLinearMomentum(pair);
    const l1 = totalAngularMomentum(pair);
    for (let k = 0; k < 3; k++) {
      expect(p1[k]!).toBeCloseTo(p0[k]!, 11);
      expect(l1[k]!).toBeCloseTo(l0[k]!, 11);
    }
  });

  it('supports polydisperse radii, density-derived masses, material palettes and YAML round-trip', () => {
    const spec = {
      type: 'granular' as const,
      version: 1 as const,
      options: {
        positions: [
          [0, 0.12, 0],
          [0.25, 0.32, 0],
          [-0.25, 0.22, 0],
        ],
        radii: [0.1, 0.3, 0.2],
        contactModel: 'hertz' as const,
        cohesionModel: 'dmt' as const,
        materials: [
          {
            density: 2500,
            young: 1e6,
            poisson: 0.3,
            restitution: 0.7,
            friction: 0.4,
            surfaceEnergy: 0.1,
          },
          {
            density: 5000,
            young: 4e6,
            poisson: 0.25,
            restitution: 0.5,
            friction: 0.6,
            surfaceEnergy: 0.2,
          },
        ],
        materialIds: [0, 1, 0],
        gravity: [0, -9.81, 0],
        bounds: { min: [-1, 0, -1], max: [1, 2, 1] },
      },
    };
    const yaml = serializeContinuum(spec);
    const loaded = loadContinuum(yaml);
    expect(loaded.type).toBe('granular');
    const g = loaded as Granular;
    expect(g.maxRadius).toBeCloseTo(0.3, 12);
    expect(g.masses[0]!).toBeCloseTo((4 / 3) * Math.PI * 0.1 ** 3 * 2500, 12);
    expect(g.masses[1]!).toBeCloseTo((4 / 3) * Math.PI * 0.3 ** 3 * 5000, 12);
    for (let i = 0; i < 60; i++) stepGranular(g, 0.005, 10);
    for (let i = 0; i < 3; i++) {
      expect(g.position[3 * i + 1]!).toBeGreaterThan(g.radii[i]! * 0.9);
      expect(Number.isFinite(g.position[3 * i + 1]!)).toBe(true);
    }
  });

  it('exchanges two-way linear and angular momentum with rigid colliders in impulse and penalty modes', () => {
    for (const mode of ['impulse', 'penalty'] as const) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const body = addBody(world, {
        type: 'dynamic',
        position: [0, 0, 0],
        mass: 2,
        inertia: [0.5, 0.5, 0.5],
      });
      addCollider(world, body, {
        shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
        density: 1,
        restitution: 0.8,
        friction: 0.4,
      });
      setMassProperties(world, body, 2, [0.5, 0.5, 0.5]);
      // Sensor collider and mismatched group collider must be ignored.
      const sensorBody = addBody(world, { type: 'static', position: [0.52, 0.25, 0] });
      addCollider(world, sensorBody, {
        shape: { type: 'sphere', radius: 0.5 },
        density: 1,
        sensor: true,
      });

      const grains = createGranular({
        positions: [[0.58, 0.25, 0]],
        velocities: [[-2, 0.5, 0]],
        spins: [[0, 1, 2]],
        radius: 0.1,
        particleMass: 0.5,
        contactModel: 'hertz',
        young: 2e5,
        poisson: 0.3,
        restitution: 0.8,
        friction: 0.4,
        rollingFriction: 0.1,
        spinningFriction: 0.1,
        gravity: [0, 0, 0],
      });

      const totalPL = () => {
        const bp = getPosition(world, body);
        const bv = getLinearVelocity(world, body);
        const bw = getAngularVelocity(world, body);
        const gp = totalLinearMomentum(grains);
        const gl = totalAngularMomentum(grains);
        const p = [2 * bv[0]! + gp[0]!, 2 * bv[1]! + gp[1]!, 2 * bv[2]! + gp[2]!];
        const l = [
          2 * (bp[1]! * bv[2]! - bp[2]! * bv[1]!) + 0.5 * bw[0]! + gl[0]!,
          2 * (bp[2]! * bv[0]! - bp[0]! * bv[2]!) + 0.5 * bw[1]! + gl[1]!,
          2 * (bp[0]! * bv[1]! - bp[1]! * bv[0]!) + 0.5 * bw[2]! + gl[2]!,
        ];
        return { p, l };
      };

      const before = totalPL();
      const snap = snapshot(world);
      const grainCopy = structuredClone(grains);

      const hits = coupleGranular(
        world,
        grains,
        mode === 'penalty'
          ? { mode: 'penalty', dt: 0.002 }
          : { mode: 'impulse', projectPosition: false }
      );
      expect(hits).toBe(1);
      const after = totalPL();
      for (let k = 0; k < 3; k++) {
        expect(after.p[k]!).toBeCloseTo(before.p[k]!, 10);
        expect(after.l[k]!).toBeCloseTo(before.l[k]!, 10);
      }
      // Off-center hit imparts nonzero linear and angular velocity to the rigid box.
      expect(getLinearVelocity(world, body)[0]!).toBeLessThan(0);
      expect(Math.abs(getAngularVelocity(world, body)[2]!)).toBeGreaterThan(0);

      // Snapshot replay determinism.
      const expectedChecksum = checksum(world);
      restore(world, snap);
      coupleGranular(
        world,
        grainCopy,
        mode === 'penalty'
          ? { mode: 'penalty', dt: 0.002 }
          : { mode: 'impulse', projectPosition: false }
      );
      expect(checksum(world)).toBe(expectedChecksum);
    }

    // Default impulse mode projects overlapping grain outside collider surface.
    const wProj = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const box = addBody(wProj, { type: 'static', position: [0, 0, 0] });
    addCollider(wProj, box, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
    const gProj = createGranular({
      positions: [[0.56, 0, 0]],
      velocities: [[-1, 0, 0]],
      radius: 0.1,
      particleMass: 1,
      stiffness: 1e4,
      gravity: [0, 0, 0],
    });
    expect(coupleGranular(wProj, gProj)).toBe(1);
    expect(gProj.position[0]!).toBeCloseTo(0.6, 10);
    expect(gProj.velocity[0]!).toBeGreaterThanOrEqual(0);
  });

  it('supports a falling rigid sphere settling onto a granular bed via stepCoupledGranular', () => {
    const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    const ball = addBody(world, { type: 'dynamic', position: [0, 0.35, 0] });
    addCollider(world, ball, {
      shape: { type: 'sphere', radius: 0.12 },
      density: 1500,
      friction: 0.4,
      restitution: 0.2,
    });

    const positions: number[][] = [];
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -1; iz <= 1; iz++) {
        positions.push([ix * 0.11, 0.06, iz * 0.11]);
        positions.push([ix * 0.11, 0.17, iz * 0.11]);
      }
    }
    const bed = createGranular({
      positions,
      radius: 0.055,
      density: 2500,
      contactModel: 'hertz',
      young: 5e5,
      poisson: 0.3,
      restitution: 0.3,
      friction: 0.5,
      rollingFriction: 0.1,
      gravity: [0, -9.81, 0],
      bounds: { min: [-0.25, 0, -0.25], max: [0.25, 1, 0.25] },
    });

    let totalContacts = 0;
    let peakUpForce = 0;
    for (let i = 0; i < 40; i++) {
      const report = stepCoupledGranular(world, bed, 0.005, { substeps: 10 });
      totalContacts += report.contacts;
      for (const load of report.loads) {
        if (load.body === ball && load.force[1]! > peakUpForce) peakUpForce = load.force[1]!;
      }
    }
    expect(totalContacts).toBeGreaterThan(0);
    expect(peakUpForce).toBeGreaterThan(0);
    // Rigid sphere is supported above the container floor by the granular bed.
    expect(getPosition(world, ball)[1]!).toBeGreaterThan(0.14);
    expect(getPosition(world, ball)[1]!).toBeLessThan(0.35);
  });

  it('validates invalid granular and coupling options cleanly', () => {
    expect(() =>
      createGranular({
        positions: [[0, 0, 0]],
        radius: 0.1,
        radii: [0.1],
        particleMass: 1,
        stiffness: 100,
      })
    ).toThrow(TypeError);
    expect(() =>
      createGranular({
        positions: [[0, 0, 0]],
        radius: 0.1,
        particleMass: 1,
        contactModel: 'hertz',
        young: 1e6,
        poisson: 0.5,
      })
    ).toThrow(RangeError);
    expect(() =>
      createGranular({
        positions: [[0, 0, 0]],
        radius: 0.1,
        particleMass: 1,
        stiffness: 100,
        rollingFriction: -0.1,
      })
    ).toThrow(RangeError);
    expect(() =>
      createGranular({
        positions: [[0, 0, 0]],
        radius: 0.1,
        particleMass: 1,
        contactModel: 'hertz',
      })
    ).toThrow();

    const w2 = createWorld({ dims: 2, gravity: [0, -9.81] });
    const g = createGranular({
      positions: [[0, 0, 0]],
      radius: 0.1,
      particleMass: 1,
      stiffness: 100,
    });
    expect(() => coupleGranular(w2, g)).toThrow(RangeError);
    const w3 = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    expect(() => coupleGranular(w3, g, { mode: 'penalty' })).toThrow();
  });

  it('inherits and validates top-level material defaults when a palette omits top-level stiffness or young', () => {
    const hertz = createGranular({
      positions: [
        [0, 0, 0],
        [1, 0, 0],
      ],
      radius: 0.1,
      particleMass: 1,
      contactModel: 'hertz',
      friction: 0.5,
      restitution: 0.3,
      rollingFriction: 0.12,
      spinningFriction: 0.08,
      poisson: 0.25,
      materials: [{ young: 1e6 }, { young: 4e6, friction: 0.7 }],
      materialIds: [0, 1],
    });
    expect(hertz.materials![0]!.friction).toBe(0.5);
    expect(hertz.materials![0]!.restitution).toBe(0.3);
    expect(hertz.materials![0]!.rollingFriction).toBe(0.12);
    expect(hertz.materials![0]!.spinningFriction).toBe(0.08);
    expect(hertz.materials![0]!.poisson).toBe(0.25);
    expect(hertz.materials![1]!.friction).toBe(0.7);
    expect(hertz.materials![1]!.restitution).toBe(0.3);
    expect(hertz.friction).toBe(0.5);
    expect(hertz.restitution).toBe(0.3);

    const hooke = createGranular({
      positions: [[0, 0, 0]],
      radius: 0.1,
      particleMass: 1,
      contactModel: 'hooke',
      damping: 3,
      friction: 0.4,
      materials: [{ stiffness: 2e4 }],
      materialIds: [0],
    });
    expect(hooke.materials![0]!.damping).toBe(3);
    expect(hooke.materials![0]!.friction).toBe(0.4);
    expect(hooke.damping).toBe(3);
    expect(hooke.friction).toBe(0.4);

    // Invalid top-level fields must still be rejected even when top-level young/stiffness is omitted.
    expect(() =>
      createGranular({
        positions: [[0, 0, 0]],
        radius: 0.1,
        particleMass: 1,
        contactModel: 'hertz',
        friction: -1,
        materials: [{ young: 1e6 }],
        materialIds: [0],
      })
    ).toThrow(RangeError);
    expect(() =>
      createGranular({
        positions: [[0, 0, 0]],
        radius: 0.1,
        particleMass: 1,
        contactModel: 'hertz',
        materials: [{}],
        materialIds: [0],
      })
    ).toThrow();
  });

  it('caps penalty rolling resistance with rolling-axis inertia and re-reads body spin across multiple grains', () => {
    // 1. Anisotropic body: huge inertia around contact normal (+X), small inertia around rolling axis (+Z).
    // High rolling friction must stop relative rolling spin without overshooting/reversing body spin.
    const wAniso = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const bodyAniso = addBody(wAniso, {
      type: 'dynamic',
      position: [0, 0, 0],
      angularVelocity: [0, 0, 2],
    });
    addCollider(wAniso, bodyAniso, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
      friction: 0,
    });
    setMassProperties(wAniso, bodyAniso, 10, [100, 100, 0.01]);
    const heavyGrain = createGranular({
      positions: [[0.55, 0, 0]],
      velocities: [[0, 0, 0]],
      spins: [[0, 0, 0]],
      radius: 0.1,
      particleMass: 1000,
      contactModel: 'hooke',
      stiffness: 1e6,
      friction: 0,
      rollingFriction: 10,
      gravity: [0, 0, 0],
    });
    const rotEnergy = (
      w: typeof wAniso,
      b: typeof bodyAniso,
      g: Granular,
      I: readonly number[]
    ) => {
      const bw = getAngularVelocity(w, b);
      let ke = 0.5 * (I[0]! * bw[0]! ** 2 + I[1]! * bw[1]! ** 2 + I[2]! * bw[2]! ** 2);
      for (let i = 0; i < g.masses.length; i++) {
        const s = 3 * i;
        ke += 0.5 * g.inertias[i]! * (g.spin[s]! ** 2 + g.spin[s + 1]! ** 2 + g.spin[s + 2]! ** 2);
      }
      return ke;
    };
    const keAniso0 = rotEnergy(wAniso, bodyAniso, heavyGrain, [100, 100, 0.01]);
    expect(coupleGranular(wAniso, heavyGrain, { mode: 'penalty', dt: 0.01 })).toBe(1);
    const wzAniso = getAngularVelocity(wAniso, bodyAniso)[2]!;
    expect(wzAniso).toBeGreaterThanOrEqual(-1e-9);
    expect(wzAniso).toBeLessThanOrEqual(2);
    expect(rotEnergy(wAniso, bodyAniso, heavyGrain, [100, 100, 0.01])).toBeLessThanOrEqual(
      keAniso0 + 1e-9
    );

    // 2. Multiple grains hitting the same spinning body in one call must not reverse spin or add energy.
    for (const mode of ['impulse', 'penalty'] as const) {
      const wMulti = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const bMulti = addBody(wMulti, {
        type: 'dynamic',
        position: [0, 0, 0],
        angularVelocity: [0, 0, 4],
      });
      addCollider(wMulti, bMulti, {
        shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
        density: 1,
        friction: 0,
      });
      setMassProperties(wMulti, bMulti, 10, [1, 1, 0.02]);
      const grains = createGranular({
        positions: [
          [0.56, 0, 0],
          [-0.56, 0, 0],
          [0, 0.56, 0],
        ],
        velocities: [
          [-2, 0, 0],
          [2, 0, 0],
          [0, -2, 0],
        ],
        spins: [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ],
        radius: 0.1,
        particleMass: 50,
        contactModel: 'hooke',
        stiffness: 1e6,
        friction: 0,
        rollingFriction: 5,
        gravity: [0, 0, 0],
      });
      const ke0 = rotEnergy(wMulti, bMulti, grains, [1, 1, 0.02]);
      const hits = coupleGranular(
        wMulti,
        grains,
        mode === 'penalty'
          ? { mode: 'penalty', dt: 0.01 }
          : { mode: 'impulse', projectPosition: false }
      );
      expect(hits).toBe(3);
      const wz = getAngularVelocity(wMulti, bMulti)[2]!;
      expect(wz).toBeGreaterThanOrEqual(0);
      expect(wz).toBeLessThan(0.5);
      expect(rotEnergy(wMulti, bMulti, grains, [1, 1, 0.02])).toBeLessThanOrEqual(ke0 + 1e-9);
    }
  });
});
