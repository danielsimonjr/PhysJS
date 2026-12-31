import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  applyForce,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  getPosition,
  restore,
  setAxisLocks,
  setColliderMaterial,
  snapshot,
  step,
  type BodyHandle,
  type ShapeDescriptor,
  type World,
} from '../src/index';
import {
  cacheResistance,
  rollingBlock,
  seedResistance,
  sweepResistance,
} from '../src/dynamics/rolling';

describe('Chrono per-collider SMC contact model (Hertz, Hooke, Flores, adhesion, Mindlin)', () => {
  it('converges to exact analytical Hertz static equilibrium overlap and composite E* / R* scaling', () => {
    const g = 10;
    const R = 0.2;
    const m = 5;
    const E = 5e5;
    const nu = 0.3;
    const eEff = E / (1 - nu * nu);
    const expectedDelta = Math.pow((3 * m * g) / (4 * eEff * Math.sqrt(R)), 2 / 3);

    const world = createWorld({
      dims: 3,
      gravity: [0, -g, 0],
      solver: { contactForceModel: 'hertz', tangentialDisplacementModel: 'none' },
    });
    const floor = addBody(world, { type: 'static' });
    addCollider(world, floor, {
      shape: { type: 'halfSpace', normal: [0, 1, 0] },
      density: 1,
      restitution: 0.2,
    });
    const ball = addBody(world, {
      type: 'dynamic',
      position: [0, R - expectedDelta * 0.5, 0],
      linearDamping: 0,
      angularDamping: 0,
    });
    addCollider(world, ball, {
      shape: { type: 'sphere', radius: R },
      density: 1,
      massOverride: m,
      youngModulus: E,
      poissonRatio: nu,
      restitution: 0.2,
    });
    for (let i = 0; i < 600; i++) step(world, 1 / 1000);
    const measuredDelta = R - getPosition(world, ball)[1]!;
    expect(measuredDelta).toBeCloseTo(expectedDelta, 4);

    // Two equal deformable spheres: R* = R / 2 and E* = E / (2 * (1 - nu^2)).
    const w2 = createWorld({
      dims: 3,
      gravity: [0, -g, 0],
      solver: { contactForceModel: 'hertz', tangentialDisplacementModel: 'none' },
    });
    const lower = addBody(w2, { type: 'static', position: [0, 0, 0] });
    addCollider(w2, lower, {
      shape: { type: 'sphere', radius: R },
      density: 1,
      youngModulus: E,
      poissonRatio: nu,
      restitution: 0.2,
    });
    const eEffPair = E / (2 * (1 - nu * nu));
    const rEffPair = R / 2;
    const expectedPairDelta = Math.pow((3 * m * g) / (4 * eEffPair * Math.sqrt(rEffPair)), 2 / 3);
    const upper = addBody(w2, {
      type: 'dynamic',
      position: [0, 2 * R - expectedPairDelta * 0.5, 0],
    });
    addCollider(w2, upper, {
      shape: { type: 'sphere', radius: R },
      density: 1,
      massOverride: m,
      youngModulus: E,
      poissonRatio: nu,
      restitution: 0.2,
    });
    for (let i = 0; i < 800; i++) step(w2, 1 / 1000);
    const pairDelta = 2 * R - getPosition(w2, upper)[1]!;
    expect(pairDelta).toBeCloseTo(expectedPairDelta, 4);
  });

  it('reproduces elastic Hertz energy conservation, contact time and Tsuji/Flores/Hooke restitution', () => {
    function dropBounce(model: 'hertz' | 'flores' | 'hooke', restitution: number) {
      const R = 0.1;
      const m = 1;
      const E = 1e6;
      const nu = 0.3;
      const v0 = 1.0;
      const world = createWorld({
        dims: 3,
        gravity: [0, 0, 0],
        solver: {
          contactForceModel: model,
          tangentialDisplacementModel: 'none',
          characteristicImpactVelocity: v0,
        },
      });
      const floor = addBody(world, { type: 'static' });
      addCollider(world, floor, {
        shape: { type: 'halfSpace', normal: [0, 1, 0] },
        density: 1,
        restitution,
      });
      const ball = addBody(world, {
        type: 'dynamic',
        position: [0, R + 0.0005, 0],
        linearVelocity: [0, -v0, 0],
      });
      addCollider(world, ball, {
        shape: { type: 'sphere', radius: R },
        density: 1,
        massOverride: m,
        youngModulus: E,
        poissonRatio: nu,
        restitution,
      });
      const dt = 1e-4;
      let contactSteps = 0;
      for (let i = 0; i < 600; i++) {
        step(world, dt);
        const y = getPosition(world, ball)[1]!;
        const vy = getLinearVelocity(world, ball)[1]!;
        if (y < R) contactSteps++;
        if (contactSteps > 5 && y > R + 0.001 && vy > 0) {
          return { ratio: vy / v0, tc: contactSteps * dt };
        }
      }
      return { ratio: getLinearVelocity(world, ball)[1]! / v0, tc: contactSteps * dt };
    }

    // Pure elastic Hertz bounce: e = 1 conserves velocity and matches analytical Hertz contact duration.
    const eEff = 1e6 / (1 - 0.09);
    const tcAnalytical = 2.868 * Math.pow(1 / (0.1 * eEff * eEff * 1.0), 0.2);
    const elastic = dropBounce('hertz', 1.0);
    expect(elastic.ratio).toBeGreaterThan(0.985);
    expect(elastic.ratio).toBeLessThan(1.01);
    expect(Math.abs(elastic.tc - tcAnalytical) / tcAnalytical).toBeLessThan(0.05);

    // Unilateral (non-tensile) viscoelastic restitution: Hooke and Tsuji-Hertz match
    // the Schwager-Poschel unilateral dashpot curve (early zero-force separation at low e),
    // while Flores matches e directly across the range.
    const unilateralAnalytic = (e: number) => {
      const lnE = Math.log(e);
      const beta = -lnE / Math.sqrt(lnE * lnE + Math.PI * Math.PI);
      const s = Math.sqrt(1 - beta * beta);
      const phase = Math.PI - Math.atan2(2 * beta * s, 1 - 2 * beta * beta);
      return Math.exp((-beta / s) * phase);
    };
    for (const model of ['hertz', 'flores', 'hooke'] as const) {
      const ratios = [0.3, 0.6, 0.8].map((e) => {
        const res = dropBounce(model, e);
        const expected = model === 'flores' ? e : unilateralAnalytic(e);
        expect(Math.abs(res.ratio - expected)).toBeLessThan(0.05);
        return res.ratio;
      });
      expect(ratios[0]!).toBeLessThan(ratios[1]!);
      expect(ratios[1]!).toBeLessThan(ratios[2]!);
      expect(ratios[2]!).toBeLessThan(elastic.ratio);
    }
  });

  it('enforces constant and DMT adhesion pull-off thresholds', () => {
    for (const adhesionModel of ['constant', 'dmt'] as const) {
      const R = 0.1;
      const adhesionParam = adhesionModel === 'constant' ? 20 : 20 / (2 * Math.PI * R);
      const expectedPullOff = 20;

      function pullTest(pullForce: number) {
        const world = createWorld({
          dims: 3,
          gravity: [0, 0, 0],
          solver: {
            contactForceModel: 'hertz',
            adhesionModel,
            tangentialDisplacementModel: 'none',
          },
        });
        const floor = addBody(world, { type: 'static' });
        addCollider(world, floor, {
          shape: { type: 'halfSpace', normal: [0, 1, 0] },
          density: 1,
          adhesion: adhesionParam,
        });
        const ball = addBody(world, { type: 'dynamic', position: [0, R - 0.001, 0] });
        addCollider(world, ball, {
          shape: { type: 'sphere', radius: R },
          density: 1,
          massOverride: 1,
          youngModulus: 1e6,
          poissonRatio: 0.3,
          adhesion: adhesionParam,
          restitution: 0.2,
        });
        // Settle into adhesive equilibrium, then ramp the pull-off force quasi-statically.
        for (let i = 0; i < 150; i++) step(world, 1 / 1000);
        for (let i = 1; i <= 250; i++) {
          const frac = Math.min(1, i / 50);
          applyForce(world, ball, [0, pullForce * frac, 0]);
          step(world, 1 / 1000);
        }
        return getPosition(world, ball)[1]!;
      }

      // Pulling at 75% of pull-off keeps the sphere stuck in contact (y <= R).
      expect(pullTest(0.75 * expectedPullOff)).toBeLessThan(R + 0.002);
      // Pulling at 130% of pull-off detaches and accelerates the sphere away.
      expect(pullTest(1.3 * expectedPullOff)).toBeGreaterThan(R + 0.05);
    }
  });

  it('exhibits Mindlin tangential elastic spring-back in multiStep mode vs pure Coulomb in none mode', () => {
    function runTangential(tangentialDisplacementModel: 'multiStep' | 'none') {
      const world = createWorld({
        dims: 3,
        gravity: [0, -10, 0],
        solver: { contactForceModel: 'hertz', tangentialDisplacementModel },
      });
      const floor = addBody(world, { type: 'static' });
      addCollider(world, floor, {
        shape: { type: 'halfSpace', normal: [0, 1, 0] },
        density: 1,
        friction: 0.6,
        restitution: 0.1,
      });
      const ball = addBody(world, {
        type: 'dynamic',
        position: [0, 0.195, 0],
      });
      setAxisLocks(world, ball, { rotation: true });
      addCollider(world, ball, {
        shape: { type: 'sphere', radius: 0.2 },
        density: 1,
        massOverride: 2,
        youngModulus: 5e4,
        poissonRatio: 0.3,
        friction: 0.6,
        restitution: 0.1,
      });
      // Lock rotation so tangential force produces pure shear displacement.
      const dt = 1 / 1000;
      for (let i = 0; i < 300; i++) step(world, dt);

      // Apply sub-slip horizontal force (0.3 * mu * N = 0.3 * 0.6 * 20 = 3.6 N).
      for (let i = 0; i < 150; i++) {
        applyForce(world, ball, [3.6, 0, 0]);
        step(world, dt);
      }
      const peakX = getPosition(world, ball)[0]!;

      // Release force and observe elastic spring-back.
      for (let i = 0; i < 200; i++) step(world, dt);
      const releasedX = getPosition(world, ball)[0]!;
      return { peakX, releasedX };
    }

    const mindlin = runTangential('multiStep');
    const coulomb = runTangential('none');

    // Mindlin deflects elastically under sub-slip load and springs back toward 0 upon release.
    expect(mindlin.peakX).toBeGreaterThan(1e-4);
    expect(mindlin.releasedX).toBeLessThan(mindlin.peakX * 0.5);
    // Pure Coulomb without Mindlin stays pinned at ~0 without elastic spring deflection.
    expect(Math.abs(coulomb.peakX)).toBeLessThan(mindlin.peakX * 0.2);
  });

  it('stays stable for steel stiffness at 60 Hz, supports live material edits, snapshots and WASM parity', () => {
    const world = createWorld({
      dims: 3,
      gravity: [0, -9.81, 0],
      solver: { contactForceModel: 'hertz', tangentialDisplacementModel: 'multiStep' },
    });
    const floor = addBody(world, { type: 'static' });
    addCollider(world, floor, {
      shape: { type: 'halfSpace', normal: [0, 1, 0] },
      density: 1,
      youngModulus: 2e11,
      poissonRatio: 0.3,
    });
    const steel = addBody(world, {
      type: 'dynamic',
      position: [0, 0.3, 0],
      linearVelocity: [0.5, 0, 0],
    });
    const col = addCollider(world, steel, {
      shape: { type: 'sphere', radius: 0.1 },
      density: 7850,
      youngModulus: 2e11,
      poissonRatio: 0.3,
      restitution: 0.5,
    });

    for (let i = 0; i < 30; i++) step(world, 1 / 60);
    const p = getPosition(world, steel);
    expect(p.every(Number.isFinite)).toBe(true);
    expect(p[1]!).toBeGreaterThan(0.05);
    expect(p[1]!).toBeLessThan(0.5);

    // Live material edit + snapshot/restore + WASM bit-identical replay.
    setColliderMaterial(world, col, { youngModulus: 1e6, adhesion: 5 });
    const saved = snapshot(world);
    const clone = createWorld({
      dims: 3,
      gravity: [0, -9.81, 0],
      solver: { contactForceModel: 'hertz', tangentialDisplacementModel: 'multiStep' },
    });
    restore(clone, saved);
    const wasm = createWasmStepper();
    for (let i = 0; i < 20; i++) {
      step(world, 1 / 60);
      wasm(clone, 1 / 60);
    }
    expect(checksum(clone)).toBe(checksum(world));

    // Invalid SMC parameters rejected.
    expect(() =>
      addCollider(world, floor, {
        shape: { type: 'sphere', radius: 0.1 },
        density: 1,
        poissonRatio: 0.5,
      })
    ).toThrow(RangeError);
    expect(() =>
      createWorld({ dims: 3, solver: { contactForceModel: 'invalid' as never } })
    ).toThrow(RangeError);
  });

  it('preserves SMC constant adhesion under frictionModel: cone', () => {
    const R = 0.1;
    function pullCone(pullForce: number) {
      const world = createWorld({
        dims: 3,
        gravity: [0, 0, 0],
        solver: {
          contactForceModel: 'hertz',
          adhesionModel: 'constant',
          frictionModel: 'cone',
          tangentialDisplacementModel: 'none',
        },
      });
      const floor = addBody(world, { type: 'static' });
      addCollider(world, floor, {
        shape: { type: 'halfSpace', normal: [0, 1, 0] },
        density: 1,
        friction: 0.5,
        adhesion: 20,
      });
      const ball = addBody(world, { type: 'dynamic', position: [0, R - 0.001, 0] });
      addCollider(world, ball, {
        shape: { type: 'sphere', radius: R },
        density: 1,
        massOverride: 1,
        youngModulus: 1e6,
        poissonRatio: 0.3,
        friction: 0.5,
        adhesion: 20,
        restitution: 0.2,
      });
      for (let i = 0; i < 150; i++) step(world, 1 / 1000);
      for (let i = 1; i <= 250; i++) {
        const frac = Math.min(1, i / 50);
        applyForce(world, ball, [0, pullForce * frac, 0]);
        step(world, 1 / 1000);
      }
      return getPosition(world, ball)[1]!;
    }

    expect(pullCone(5)).toBeLessThan(R + 0.002);
    expect(pullCone(15)).toBeLessThan(R + 0.002);
    expect(pullCone(26)).toBeGreaterThan(R + 0.05);
  });

  it('separates cleanly when a Flores contact starts overlapped at rest', () => {
    const R = 0.1;
    const world = createWorld({
      dims: 3,
      gravity: [0, 0, 0],
      solver: { contactForceModel: 'flores', tangentialDisplacementModel: 'none', sleeping: false },
    });
    const floor = addBody(world, { type: 'static' });
    addCollider(world, floor, {
      shape: { type: 'halfSpace', normal: [0, 1, 0] },
      density: 1,
      restitution: 0.5,
    });
    const ball = addBody(world, { type: 'dynamic', position: [0, R - 0.001, 0] });
    addCollider(world, ball, {
      shape: { type: 'sphere', radius: R },
      density: 1,
      massOverride: 1,
      youngModulus: 1e6,
      poissonRatio: 0.3,
      restitution: 0.5,
    });
    for (let i = 0; i < 1000; i++) step(world, 1 / 1000);
    expect(getPosition(world, ball)[1]!).toBeGreaterThan(R + 0.02);
    expect(getLinearVelocity(world, ball)[1]!).toBeGreaterThan(0.02);
  });
});

describe('angular resistance of SMC contacts in net tension', () => {
  type Resistance = 'rollingFriction' | 'spinningFriction' | 'rollingResistance';
  const adhesion = 20;
  const dt = 0.001;
  const R = 0.1;
  const sphere: ShapeDescriptor = { type: 'sphere', radius: R };

  function adhesiveContact(
    shape: ShapeDescriptor,
    resistance: Partial<Record<Resistance, number>>,
    angularVelocity: number[]
  ) {
    const world = createWorld({
      dims: 3,
      gravity: [0, 0, 0],
      solver: { contactForceModel: 'hertz', sleeping: false },
    });
    const floor = addBody(world, { type: 'static' });
    // Remove Coulomb friction so that only the tested couple changes the spin.
    addCollider(world, floor, {
      shape: { type: 'halfSpace', normal: [0, 1, 0] },
      density: 1,
      friction: 0,
      adhesion,
    });
    const body = addBody(world, { type: 'dynamic', position: [0, R - 0.001, 0], angularVelocity });
    addCollider(world, body, {
      shape,
      density: 1,
      massOverride: 1,
      youngModulus: 1e6,
      friction: 0,
      adhesion,
      ...resistance,
    });
    return { world, body };
  }

  /** One step under an upward pull. Couples are reported as they act on the body. */
  function pull(world: World, body: BodyHandle) {
    const points: { normal: number; load: number; couple: number[] }[] = [];
    applyForce(world, body, [0, 5, 0]);
    step(world, dt, {
      postSolve: ({ contact, normalImpulse, angularImpulse }) => {
        const sign = contact.bodyB === body ? 1 : -1;
        points.push({
          normal: normalImpulse,
          load: normalImpulse + adhesion * dt,
          couple: (angularImpulse ?? [0, 0, 0]).map((x) => sign * x),
        });
      },
    });
    return points;
  }

  const inertia = 0.4 * R * R;
  // Resisted part of the initial spin [2, 2, 0], and the couple per unit load in metres.
  const laws: { name: Resistance; resisted: number[]; length: number }[] = [
    { name: 'rollingFriction', resisted: [2, 0, 0], length: 0.2 },
    { name: 'spinningFriction', resisted: [0, 2, 0], length: 0.2 },
    { name: 'rollingResistance', resisted: [2, 2, 0], length: 0.2 * R },
  ];

  for (const { name, resisted, length } of laws) {
    it(`keeps a resting sphere at rest under ${name}`, () => {
      const { world, body } = adhesiveContact(sphere, { [name]: 0.2 }, [0, 0, 0]);
      const [point] = pull(world, body);
      expect(point!.normal).toBeLessThan(0);
      for (let i = 0; i < 20; i++) pull(world, body);
      expect(Math.hypot(...getAngularVelocity(world, body))).toBe(0);
      expect(getPosition(world, body).every(Number.isFinite)).toBe(true);
    });

    it(`opposes the spin with ${name} bounded by the adhesive contact load`, () => {
      const initial = [2, 2, 0];
      const { world, body } = adhesiveContact(sphere, { [name]: 0.2 }, initial);
      const [point] = pull(world, body);
      expect(point!.normal).toBeLessThan(0);
      expect(point!.load).toBeGreaterThan(0);
      const change = (length * point!.load) / inertia / Math.hypot(...resisted);
      const spin = getAngularVelocity(world, body);
      for (let k = 0; k < 3; k++) {
        expect(spin[k]!).toBeCloseTo(initial[k]! - change * resisted[k]!, 8);
        expect(point!.couple[k]!).toBeCloseTo(-inertia * change * resisted[k]!, 10);
      }
      let speed = Math.hypot(...spin);
      for (let i = 0; i < 50; i++) {
        pull(world, body);
        const next = Math.hypot(...getAngularVelocity(world, body));
        expect(next).toBeLessThanOrEqual(speed + 1e-12);
        speed = next;
      }
    });
  }

  it('shares one couple across a manifold in proportion to the adhesive loads', () => {
    const { world, body } = adhesiveContact(
      { type: 'box', halfExtents: [R, R, R] },
      { rollingResistance: 0.2 },
      [0, 5, 0]
    );
    const points = pull(world, body);
    expect(points).toHaveLength(4);
    // The rolling radius of a box is one quarter of its smallest half extent.
    const length = 0.2 * 0.25 * R;
    for (const { normal, load, couple } of points) {
      expect(normal).toBeLessThan(0);
      expect(couple[1]!).toBeLessThan(0);
      expect(Math.hypot(...couple)).toBeCloseTo(length * load, 10);
    }
    const boxInertia = (2 / 3) * R * R;
    const total = points.reduce((sum, { couple }) => sum + couple[1]!, 0);
    expect(getAngularVelocity(world, body)[1]!).toBeCloseTo(5 + total / boxInertia, 8);
  });

  it('seeds, bounds and caches a couple when tensile and compressive impulses cancel', () => {
    interface Load {
      impulse: number;
      adhesionImpulse?: number;
    }
    // The net impulses sum to zero. The compressive loads are 2 and 6.
    const normals: Load[] = [
      { impulse: -1, adhesionImpulse: 3 },
      { impulse: 1, adhesionImpulse: 5 },
    ];
    const rolling = rollingBlock<Load>(
      3,
      0.5,
      normals,
      () => ({ impulse: 0 }),
      (a, b) => (a === b ? 1 : 0)
    );
    const [first, last] = normals.map((normal) => ({ normal, resistance: [], rolling }));
    const twist = rolling.rows[1]!;
    const apply = (row: Load, delta: number) => {
      row.impulse += delta;
    };

    const prior = {
      position: [0, 0, 0] as const,
      normal: 0,
      tangent: [0, 0] as const,
      angular: { dt, radius: [0, 10, 0] },
    };
    seedResistance(first!, prior, dt, apply);
    expect(twist.impulse).toBeCloseTo(0.5 * 2, 12);

    twist.impulse = 0;
    sweepResistance(last!, (row) => (row === twist ? -10 : 0), apply);
    expect(twist.impulse).toBeCloseTo(0.5 * 8, 12);
    expect(cacheResistance(first!, dt)?.radius?.[1]).toBeCloseTo(1, 12);
    expect(cacheResistance(last!, dt)?.radius?.[1]).toBeCloseTo(3, 12);
  });
});
