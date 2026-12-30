import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addJoint,
  checksum,
  createWorld,
  createWasmStepper,
  getAngularVelocity,
  getJoint,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  getTransmissionState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setPosition,
  setRotation,
  snapshotScenario,
  step,
  type JointDescriptor,
} from '../src/index';
import samples from './fixtures/chrono-transmission.json';

const wasm = createWasmStepper();
for (const dims of [2, 3] as const) {
  const point = (x: number) => (dims === 2 ? [x, 0] : [x, 0, 0]);
  const spin = (s: number) => (dims === 2 ? [s] : [0, 0, s]);
  function pair(mounted: boolean) {
    const w = createWorld({ dims, gravity: point(0) });
    const root = addBody(w, { type: 'static' });
    const bearing = (x: number, mass: number, I: number, speed: number) => {
      const body = addBody(w, {
        type: 'dynamic',
        mass,
        inertia: dims === 2 ? [I] : [I, I, I],
        position: point(x),
        angularVelocity: spin(speed),
      });
      if (mounted)
        addJoint(w, {
          ...(dims === 2
            ? { type: 'revolute' as const }
            : { type: 'hinge' as const, axis: [0, 0, 1] }),
          anchorA: point(x),
          bodyA: root,
          bodyB: body,
        });
      return body;
    };
    const bodyA = bearing(0, 2, 3, 5),
      bodyB = bearing(3, 4, 1, 0);
    return { w, bodyA, bodyB, base: { bodyA, bodyB, anchorA: point(0), anchorB: point(3) } };
  }
  for (const r of samples)
    it(
      'compares ' +
        dims +
        'D ' +
        r.mount +
        ' ' +
        r.type +
        ' ' +
        r.ratio +
        ' to Chrono 10 on both steppers',
      () => {
        const mounted = r.mount === 'fixed';
        const { w, base, bodyA, bodyB } = pair(mounted);
        const joint = addJoint(w, {
          ...base,
          ...(r.type === 'gear'
            ? { type: 'gear', ratio: r.ratio }
            : { type: 'pulley', radiusA: r.ratio, radiusB: 1 }),
        });
        const start = getTransmissionState(w, joint)!;
        expect(Math.abs(start.slip)).toBeGreaterThan(0);
        if (r.type === 'gear') expect(start.pointA).toEqual(start.pointB);
        else {
          expect(Math.hypot(...start.pointA)).toBeCloseTo(r.ratio, 9);
          expect(Math.hypot(...start.pointB.map((x, i) => x - point(3)[i]!))).toBeCloseTo(1, 9);
        }
        const copy = structuredClone(w);
        for (let i = 0; i < (mounted ? 60 : 1); i++) {
          step(w, 1 / 240);
          wasm(copy, 1 / 240);
          if (i === 0) {
            // The shaft centres see equal/opposite linear impulses. Their
            // angular impulses differ by the pitch radii and rotation sense.
            const force = getJointReaction(w, joint);
            expect(force.torque.at(-1)).toBeCloseTo(240 * getAngularVelocity(w, bodyB).at(-1)!, 7);
            if (!mounted)
              for (let k = 0; k < dims; k++)
                expect(force.force[k]).toBeCloseTo(240 * 4 * getLinearVelocity(w, bodyB)[k]!, 7);
          }
        }
        expect(checksum(copy)).toBe(checksum(w));
        expect(getAngularVelocity(w, bodyA).at(-1)).toBeCloseTo(r.omegaA, 8);
        expect(getAngularVelocity(w, bodyB).at(-1)).toBeCloseTo(r.omegaB, 8);
        expect(getLinearVelocity(w, bodyA)[0]).toBeCloseTo(r.vx, 8);
        expect(getLinearVelocity(w, bodyA)[1]).toBeCloseTo(r.vy, 8);
        if (mounted) expect(getTransmissionState(w, joint)!.slip).toBeCloseTo(0, 10);
      }
    );
  it(
    'rejects invalid ' +
      dims +
      'D geometry and releases collapsed transmissions without stale loads',
    () => {
      const { w, base, bodyB } = pair(false);
      const old = checksum(w);
      const belt = { ...base, type: 'pulley' as const, radiusA: 1, radiusB: 1 };
      for (const invalid of [
        { ...belt, radiusA: -1 },
        { ...belt, radiusB: 4 },
        { ...belt, anchorB: point(0) },
        { ...belt, axis: point(1) },
        { ...base, type: 'gear', ratio: 0 },
        { ...base, type: 'gear', ratio: Infinity },
        { ...base, type: 'gear' },
        { ...belt, ratio: 1 },
      ])
        expect(() => addJoint(w, invalid as JointDescriptor)).toThrow();
      expect(checksum(w)).toBe(old);
      const joint = addJoint(w, belt);
      step(w, 0.01);
      expect(getJointReaction(w, joint).torque.at(-1)).toBeGreaterThan(0);
      setPosition(
        w,
        bodyB,
        getLinearVelocity(w, base.bodyA).map((x) => 0.01 * x)
      );
      expect(getTransmissionState(w, joint)).toBeUndefined();
      step(w, 0.01);
      expect(getJointReaction(w, joint).torque).toEqual(spin(0));
    }
  );
  it('honors ' + dims + 'D torque breakage at the output shaft', () => {
    const { w, base } = pair(false);
    const joint = addJoint(w, { ...base, type: 'gear', ratio: 1, breakTorque: 100 });
    step(w, 1 / 240);
    expect(getJoint(w, joint)).toBeUndefined();
  });
}

it('transmits transverse spin and disengages misaligned axes in 3D', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const bodyA = addBody(w, { type: 'kinematic-velocity', angularVelocity: [0, 2, 0] });
  const bodyB = addBody(w, { type: 'dynamic', position: [2, 0, 0], mass: 1, inertia: [1, 1, 1] });
  const joint = addJoint(w, {
    bodyA,
    bodyB,
    anchorA: [0, 0, 0],
    anchorB: [2, 0, 0],
    axis: [0, 1, 0],
    type: 'gear',
    ratio: 1,
  });
  step(w, 0.001);
  expect(getAngularVelocity(w, bodyB)[1]).toBeCloseTo(-1, 8);
  setRotation(w, bodyB, [Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
  expect(getTransmissionState(w, joint)).toBeUndefined();
});

it('replays a three-shaft YAML and JSON belt and gear train with a restart', () => {
  const input = readFileSync(new URL('../../examples/transmission.yaml', import.meta.url), 'utf8');
  const a = loadScenario(input, 'yaml');
  const b = loadScenario(serializeScenario(a.scenario));
  for (let i = 0; i < 20; i++) {
    step(a.world, 1 / 240);
    wasm(b.world, 1 / 240);
  }
  expect(checksum(a.world)).toBe(checksum(b.world));
  const copy = restoreScenario(snapshotScenario(b));
  for (let i = 0; i < 40; i++) {
    step(a.world, 1 / 240);
    wasm(copy.world, 1 / 240);
  }
  expect(checksum(a.world)).toBe(checksum(copy.world));
  const speeds = ['input', 'middle', 'output'].map(
    (id) => getAngularVelocity(a.world, a.bodies.get(id)!)[0]!
  );
  // Conserved speed-weighted momentum is 3*5. Reflected inertia
  // is 3 + (1/2)^2 + (-1)^2 about the first shaft.
  for (const [i, ratio] of [1, 0.5, -1].entries())
    expect(speeds[i]).toBeCloseTo((15 * ratio) / 4.25, 7);
});

for (const dims of [2, 3] as const) {
  const v = (x: number) => (dims === 2 ? [x, 0] : [x, 0, 0]);
  const cord = (x: number, speed: number, limit = 1) => {
    const w = createWorld({ dims, gravity: v(0) });
    const bodyA = addBody(w, { type: 'static' });
    const bodyB = addBody(w, {
      type: 'dynamic',
      mass: 2,
      position: v(x),
      linearVelocity: v(speed),
    });
    const joint = addJoint(w, {
      bodyA,
      bodyB,
      type: 'rope',
      anchorA: v(0),
      anchorB: v(x),
      maxLength: limit,
      stiffness: 100,
      damping: 3,
    });
    return { w, bodyB, joint };
  };
  it('engages the ' + dims + 'D damper only after taking up slack and never pushes', () => {
    const cases = [
      [0.8, 0.5, 1, 0],
      [0.8, 3, 1, 13],
      [1.2, -4, 1, 0],
      [1.2, 0, 1, 20],
      [0.2, 0, 0, 20],
    ] as const;
    for (const [x, u, L, trial] of cases) {
      const { w, bodyB, joint } = cord(x, u, L);
      step(w, 0.1);
      // Implicit force F = trial - (k dt + c) dt F/m.
      const tension = trial / (1 + (13 * 0.1) / 2);
      expect(getLinearVelocity(w, bodyB)[0]).toBeCloseTo(u - (0.1 * tension) / 2, 9);
      expect(getJointReaction(w, joint).force[0]).toBeCloseTo(-tension, 9);
      expect(getJointReaction(w, joint, 'spring')).toEqual(getJointReaction(w, joint));
    }
    const { w, bodyB, joint } = cord(0.8, 0);
    const { bodyA } = getJoint(w, joint)!;
    expect(() => addJoint(w, { type: 'rope', bodyA, bodyB, anchorA: v(0), damping: 1 })).toThrow(
      /stiffness/
    );
  });
  it('converges on the Chrono taut spring trajectory in ' + dims + 'D', () => {
    // ChLinkTSDA remains under tension during the entire first 0.1 s.
    const measured = [
      [120, 1.150496852508976, -0.8581626079852087],
      [240, 1.1524255443515579, -0.8555371987755824],
      [480, 1.1533842973588146, -0.8543211487181487],
      [960, 1.1538623672855088, -0.8537370292567742],
    ] as const;
    let prior = Infinity;
    for (const [hz, p, speed] of measured) {
      const { w, bodyB, joint } = cord(1.2, 0);
      for (let i = 0; i < hz / 10; i++) {
        (dims === 2 ? step : wasm)(w, 1 / hz);
        expect(getJointReaction(w, joint).force[0]).toBeLessThan(0);
      }
      const dx = Math.abs(getPosition(w, bodyB)[0]! - p);
      const dv = Math.abs(getLinearVelocity(w, bodyB)[0]! - speed);
      expect(dx + dv).toBeLessThan(prior * 0.55);
      prior = dx + dv;
      if (hz === 960) {
        expect(dx).toBeLessThan(0.00025);
        expect(dv).toBeLessThan(0.004);
      }
    }
  });
}
