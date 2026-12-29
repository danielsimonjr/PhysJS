import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  createMultibody,
  forwardDynamics,
  forwardKinematics,
  inverseKinematics,
  setMultibodyDrive,
  multibodyLoopState,
  applyMultibodyImpulse,
  stepMultibody,
  createMultibodyScene,
  stepMultibodyScene,
  createWorld,
  addBody,
  addCollider,
  getLinearVelocity,
  checksum,
  type MultibodyDescriptor,
  type MultibodyLink,
  type MultibodyLoop,
} from '../src/index';

const gravity = [0, 0, 0],
  x = [1, 0, 0];
const solid = { mass: 2, inertia: [1, 1, 1] };
const slider: MultibodyLink = { ...solid, id: 'a', type: 'prismatic', axis: x };
const other: MultibodyLink = { ...slider, id: 'b', mass: 1 };
const pin: MultibodyLoop = { id: 'pin', type: 'point', linkA: 'a', linkB: 'b' };
const rod: MultibodyLoop = { ...pin, type: 'distance', length: 2 };
const example = JSON.parse(
  readFileSync(new URL('../../examples/four-bar.json', import.meta.url), 'utf8')
) as MultibodyDescriptor;
const near = (a: ArrayLike<number>, b: ArrayLike<number>, digits = 9) => {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i]!, digits);
};

describe('closed-loop mechanics', () => {
  it('transfers loads and impulses between unequal masses on a fixed-length rod', () => {
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, speed: 3 },
        { ...other, origin: [2, 0, 0] },
      ],
      loops: [rod],
    });
    near(forwardDynamics(m, [6, 0]), [2, 2]);
    stepMultibody(m, 0.01);
    near(m.velocity, [2, 2]);
    near(m.position, [0.02, 0.02]);
    const state = multibodyLoopState(m, 'pin');
    expect(state.speed).toBeCloseTo(0, 10);
    expect(state.error).toBeCloseTo(0, 10);
    near(state.impulse, [2, 0, 0]);
    near(state.force, [200, 0, 0]);
    applyMultibodyImpulse(m, 'b', [3, 0, 0]);
    near(m.velocity, [3, 3]);
    stepMultibody(m, 0.05, [0, 3], 4);
    near(m.velocity, [3.05, 3.05]);
    near(multibodyLoopState(m, 'pin').force, [-2, 0, 0]);
  });
  it('uses the derivative of a moving distance normal in constrained forward dynamics', () => {
    const m = createMultibody({
      gravity,
      floatingBase: { id: 'ball', ...solid, position: x, linearVelocity: [0, 2, 0] },
      links: [],
      loops: [{ id: 'tether', type: 'distance', linkA: 'ball', length: 1 }],
    });
    near(forwardDynamics(m, [0, 0, 0, 0, 0, 0]), [-4, 0, 0, 0, 0, 0]);
    applyMultibodyImpulse(m, 'ball', [7, 0, 0]);
    near(m.velocity, [0, 2, 0, 0, 0, 0]);
  });
  it('recovers the effective inertia of a floating body pinned off centre to the world', () => {
    const m = createMultibody({
      gravity,
      floatingBase: { id: 'bob', ...solid, position: [0, -1, 0] },
      links: [],
      loops: [{ id: 'pivot', type: 'point', linkA: 'bob', anchorA: [0, 1, 0] }],
    });
    near(forwardDynamics(m, [2, 0, 0, 0, 0, 0]), [2 / 3, 0, 0, 0, 0, 2 / 3]);
    stepMultibody(m, 0.01, [2, 0, 0, 0, 0, 0]);
    near(multibodyLoopState(m, 'pivot').force, [2 / 3, 0, 0]);
  });
  it('reduces a gap by the requested fraction and exposes the remaining error', () => {
    for (const stabilization of [0, 0.25, 1]) {
      const m = createMultibody({
        gravity,
        links: [{ ...slider, coordinate: 0.2 }],
        loops: [{ id: 'base', type: 'point', linkA: 'a', stabilization }],
      });
      const error = () => multibodyLoopState(m, 'base').error;
      for (let i = 0; i < 4; i++) {
        stepMultibody(m, 0.1);
        expect(error()).toBeCloseTo(0.2 * (1 - stabilization) ** (i + 1), 10);
      }
    }
  });
  it('resolves redundant axes and shares reaction between duplicate closures', () => {
    const m = createMultibody({
      gravity,
      links: [{ ...slider, speed: 3 }, other],
      loops: [pin, { ...pin, id: 'duplicate' }],
    });
    stepMultibody(m, 0.1);
    near(m.velocity, [2, 2]);
    for (const id of ['pin', 'duplicate']) near(multibodyLoopState(m, id).impulse, [1, 0, 0]);
  });
  it('splits a coupled stop reaction evenly across dependent bilateral locks', () => {
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, mass: 1, speed: 2, limits: [0, 0] },
        { ...other, mass: 2, speed: 2, limits: [0, 0] },
      ],
      loops: [pin],
    });
    stepMultibody(m, 0.01);
    near(m.velocity, [0, 0]);
    near(m.limitImpulse, [-3, -3]);
    near(multibodyLoopState(m, 'pin').impulse, [-1, 0, 0]);
  });
  it('solves a servo on one branch simultaneously with the stop on its partner', () => {
    const drive = { target: 1, stiffness: 100, damping: 10, maxEffort: 300 };
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, drive },
        { ...other, limits: [0, 0.1] },
      ],
      loops: [pin],
    });
    stepMultibody(m, 0.1);
    near(m.velocity, [1, 1]);
    near(m.motorEffort, [80, 0]);
    near(m.limitImpulse, [0, -5]);
    near(multibodyLoopState(m, 'pin').impulse, [6, 0, 0]);
    stepMultibody(m, 0.1);
    near(m.velocity, [0, 0]);
    near(m.position, [0.1, 0.1]);
  });
  it('uses the closed-chain effective mass in an elastic impact and reports the pin impulse', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, speed: 2 },
        { ...other, speed: 2 },
      ],
      loops: [pin],
    });
    const ball = {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      contributesMass: false,
      restitution: 1,
      friction: 0,
    } as const;
    const scene = createMultibodyScene(world, m, new Map([['a', [ball]]]));
    const hit = addBody(world, { type: 'dynamic', mass: 1, position: x });
    addCollider(world, hit, ball);
    const [point] = stepMultibodyScene(scene, 0.01);
    expect(point!.normalImpulse).toBeCloseTo(3, 10);
    near(m.velocity, [1, 1]);
    near(getLinearVelocity(world, hit), [3, 0, 0]);
    near(multibodyLoopState(m, 'pin').impulse, [-1, 0, 0]);
  });
  it('honours a remote stop that prevents rebound from a fixed obstacle', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [
        { ...slider, speed: 2, limits: [-1, 1] },
        { ...other, speed: 2, limits: [0, 1] },
      ],
      loops: [pin],
    });
    const ball = {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      restitution: 1,
      friction: 0,
    } as const;
    const scene = createMultibodyScene(world, m, new Map([['a', [ball]]]));
    addCollider(world, addBody(world, { type: 'static', position: x }), ball);
    const [point] = stepMultibodyScene(scene, 0.01);
    expect(point!.normalImpulse).toBeCloseTo(6, 8);
    near(m.velocity, [0, 0]);
    near(m.limitImpulse, [0, 0]);
  });
  it('considers loop endpoints adjacent during self-collision filtering', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({ gravity, links: [slider, other], loops: [pin] });
    const sphere = { shape: { type: 'sphere', radius: 0.5 }, density: 1 } as const;
    const scene = createMultibodyScene(
      world,
      m,
      new Map([
        ['a', [sphere]],
        ['b', [{ ...sphere, offset: x }]],
      ])
    );
    expect(stepMultibodyScene(scene, 0.01)).toHaveLength(0);
    const [p] = stepMultibodyScene(scene, 0.01, { selfCollision: 'all' });
    expect(p!.normalImpulse).toBe(0);
  });
  it('keeps point closures inside the IK objective and convergence test', () => {
    const m = createMultibody({ gravity, links: [slider, other], loops: [pin] });
    const fit = inverseKinematics(m, [{ id: 'a', position: x }], { tolerance: 1e-9 });
    expect(fit.converged).toBe(true);
    near(fit.position, [1, 1], 8);
    near(m.position, [0, 0]);
    const conflict = inverseKinematics(m, [
      { id: 'a', position: x },
      { id: 'b', position: gravity },
    ]);
    expect(conflict.converged).toBe(false);
  });
  it('validates descriptors and restores reactions, geometry and scene clocks on a singular distance', () => {
    for (const loops of [
      [pin, pin],
      [{ ...pin, linkB: 'unknown' }],
      [{ ...pin, linkB: 'a' }],
      [{ ...pin, length: 1 }],
      [{ ...pin, stabilization: 1.1 }],
      [{ ...rod, length: 0 }],
      [{ ...rod, anchorA: [1, 2] }],
    ])
      expect(() => createMultibody({ gravity, links: [slider, other], loops })).toThrow();
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity,
      links: [slider, { ...other, coordinate: 2 }],
      loops: [rod],
    });
    const scene = createMultibodyScene(world, m, new Map([['a', []]]));
    stepMultibodyScene(scene, 0.01, { efforts: [6, 0] });
    const saved = checksum(world),
      reaction = m.loops![0]!.impulse.slice();
    m.position[1] = m.position[0]!;
    expect(() => stepMultibodyScene(scene, 0.01)).toThrow(/coincident distance/);
    expect(checksum(world)).toBe(saved);
    expect(m.time).toBe(0.01);
    near(m.loops![0]!.impulse, reaction);
    expect(() => multibodyLoopState(m, 'missing')).toThrow();
  });
});

it('tracks independent circle intersections over a complete four-bar crank revolution', () => {
  const run = (hz: number) => {
    const m = createMultibody(example);
    let gap = 0,
      positionError = 0;
    for (let i = 0; i < hz * 3.5; i++) {
      stepMultibody(m, 1 / hz);
      // Intersect circles about the crank tip and ground pivot. Pick the
      // upper assembly branch independently of the solver's other angles.
      const angle = m.position[0]!,
        x = 0.6 * Math.cos(angle),
        y = 0.6 * Math.sin(angle);
      const d = Math.hypot(2 - x, y),
        r = (d * d + 2.1 ** 2 - 1.2 ** 2) / (2 * d),
        h = Math.sqrt(2.1 ** 2 - r * r);
      const px = x + (r * (2 - x) + h * y) / d,
        py = y + (h * (2 - x) - r * y) / d;
      const state = multibodyLoopState(m, 'pin');
      gap = Math.max(gap, state.error);
      for (const p of [state.pointA, state.pointB])
        positionError = Math.max(positionError, Math.hypot(p[0]! - px, p[1]! - py));
    }
    expect(m.position[0]).toBeGreaterThan(2 * Math.PI);
    return { gap, positionError };
  };
  const coarse = run(120),
    fine = run(240);
  expect(fine.gap).toBeLessThan(0.000071);
  expect(fine.positionError).toBeLessThan(0.000091);
  expect(coarse.gap / fine.gap).toBeCloseTo(4, 1);
  expect(coarse.positionError / fine.positionError).toBeCloseTo(4, 1);
}, 20000);

it('matches independently measured Chrono four-bar COM motion after a gravity release', () => {
  // Chrono 10.0.0 ChSystemNSC with four ChLinkLockRevolute pins. See MULTIBODY.md.
  const samples = [
    [
      0.28724606909061695, -0.08657811252997344, 1.3743701664388153, 0.5070709862067007,
      2.0871240774967985, 0.5936490469298085,
    ],
    [
      0.1706785505843039, -0.24675917201798098, 0.9961346083440732, 0.32731706093964913,
      1.8254558130460699, 0.5740760664661142,
    ],
    [
      -0.22325230485953268, -0.20060253700549183, 0.3785936678869186, 0.24825355554173864,
      1.601844823254995, 0.4488573639272263,
    ],
    [
      -0.29207001493550544, 0.06852778202430959, 0.37384015604076515, 0.5669095067530665,
      1.6659101715749691, 0.49838172715854345,
    ],
  ];
  const m = createMultibody({ ...example, gravity: [0, -9.81, 0] });
  setMultibodyDrive(m, 'crank');
  for (const sample of samples) {
    stepMultibody(m, 0.25, undefined, 60);
    for (const [i, f] of forwardKinematics(m).entries()) {
      const error = Math.hypot(
        f.position[0]! - sample[2 * i]!,
        f.position[1]! - sample[2 * i + 1]!
      );
      expect(error).toBeLessThan(0.0016);
    }
  }
});
