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
  snapshotMultibodyScenes,
  restoreMultibodyScenes,
  createScenario,
  restoreScenario,
  stepScenarioReduced,
  createWorld,
  addBody,
  addCollider,
  getLinearVelocity,
  checksum,
  type MultibodyDescriptor,
  type MultibodyLink,
  type MultibodyLoop,
} from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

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

describe('extended multibody loop closure families', () => {
  it('locks orientation while allowing free translation in an angular loop', () => {
    const m = createMultibody({
      gravity,
      floatingBase: { id: 'body', mass: 2, inertia: [1, 2, 3] },
      links: [],
      loops: [{ id: 'orient', type: 'angular', linkA: 'body' }],
    });
    near(forwardDynamics(m, [6, -4, 2, 5, -3, 7]), [3, -2, 1, 0, 0, 0]);
    stepMultibody(m, 0.01, [6, -4, 2, 5, -3, 7]);
    near(m.velocity, [0.03, -0.02, 0.01, 0, 0, 0]);
    const st = multibodyLoopState(m, 'orient');
    expect(st.error).toBe(0);
    expect(st.speed).toBe(0);
    expect(st.angularError).toBeCloseTo(0, 10);
    expect(st.angularSpeed).toBeCloseTo(0, 10);
    near(st.force, [0, 0, 0]);
    near(st.torque, [5, -3, 7]);
    near(st.angularImpulse, [0.05, -0.03, 0.07]);

    // Stabilization reduces an initial orientation error by the requested fraction.
    const angle = 0.2;
    const mErr = createMultibody({
      gravity,
      floatingBase: {
        id: 'body',
        mass: 2,
        inertia: [1, 1, 1],
        rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
      },
      links: [],
      loops: [
        {
          id: 'orient',
          type: 'angular',
          linkA: 'body',
          referenceRotation: [1, 0, 0, 0],
          stabilization: 0.5,
        },
      ],
    });
    expect(multibodyLoopState(mErr, 'orient').angularError).toBeCloseTo(angle, 10);
    for (let i = 0; i < 4; i++) {
      stepMultibody(mErr, 0.05);
      expect(multibodyLoopState(mErr, 'orient').angularError).toBeCloseTo(
        angle * 0.5 ** (i + 1),
        6
      );
    }
  });

  it('welds links with exact parallel-axis inertia and off-center force/torque reactions in a fixed loop', () => {
    // 1. Floating body at [-1, 0, 0] welded to the world at [0, 0, 0].
    // External load F=[0, 4, 0] at COM [-1, 0, 0] plus couple tau=[0, 0, 2] has total moment
    // [-1, 0, 0] x [0, 4, 0] + [0, 0, 2] = [0, 0, -2] about the weld at [0, 0, 0].
    const mWorld = createMultibody({
      gravity,
      floatingBase: { id: 'a', mass: 2, inertia: [1, 1, 1], position: [-1, 0, 0] },
      links: [],
      loops: [
        {
          id: 'weld',
          type: 'fixed',
          linkA: 'a',
          anchorA: [1, 0, 0],
          anchorB: [0, 0, 0],
        },
      ],
    });
    near(forwardDynamics(mWorld, [0, 4, 0, 0, 0, 2]), [0, 0, 0, 0, 0, 0]);
    stepMultibody(mWorld, 0.01, [0, 4, 0, 0, 0, 2]);
    const stWorld = multibodyLoopState(mWorld, 'weld');
    expect(stWorld.error).toBeCloseTo(0, 10);
    expect(stWorld.angularError).toBeCloseTo(0, 10);
    near(stWorld.force, [0, 4, 0]);
    near(stWorld.torque, [0, 0, -2]);

    // 2. Link-to-link weld: floating base 'a' at [-1,0,0] + spherical child 'b' at [+1,0,0].
    // Combined Z inertia about midpoint [0,0,0] is I_a + I_b + m_a*1^2 + m_b*1^2 = 6.
    const m = createMultibody({
      gravity,
      floatingBase: { id: 'a', mass: 2, inertia: [1, 1, 1], position: [-1, 0, 0] },
      links: [
        {
          id: 'b',
          parent: 'a',
          type: 'spherical',
          origin: [2, 0, 0],
          mass: 2,
          inertia: [1, 1, 1],
        },
      ],
      loops: [
        {
          id: 'weld',
          type: 'fixed',
          linkA: 'a',
          linkB: 'b',
          anchorA: [1, 0, 0],
          anchorB: [-1, 0, 0],
        },
      ],
    });
    near(forwardDynamics(m, [0, 0, 0, 0, 0, 6, 0, 0, 0]), [0, -1, 0, 0, 0, 1, 0, 0, 0]);
    stepMultibody(m, 0.01, [0, 0, 0, 0, 0, 6, 0, 0, 0]);
    const st = multibodyLoopState(m, 'weld');
    expect(st.error).toBeCloseTo(0, 10);
    expect(st.angularError).toBeCloseTo(0, 10);
    // At anchorB = [-1, 0, 0], both linear Y and angular Z rows constrain b's spherical Z spin
    // (-F_y + tau_z = I_b * alpha = 1); minimum-norm SVD splits it evenly: F_y = -0.5, tau_z = +0.5.
    near(st.force, [0, -0.5, 0], 6);
    near(st.torque, [0, 0, 0.5], 6);
  });

  it('captures rotating-axis precession bias and free axial spin in a revolute loop', () => {
    // Ground-rooted turntable rotates about Z at omegaA = 2 rad/s; independent ground-rooted
    // spherical rotor B is hinged to A about A local +X and spins at +3 rad/s relative to A
    // (omegaB = [3, 0, 2]). Exact constraint acceleration: alphaB_y = (omegaA x omega_rel)_y = +6.
    const m = createMultibody({
      gravity,
      links: [
        {
          id: 'turntable',
          type: 'hinge',
          axis: [0, 0, 1],
          mass: 1e9,
          inertia: [1e9, 1e9, 1e9],
          speed: 2,
        },
        {
          id: 'rotor',
          type: 'spherical',
          mass: 2,
          inertia: [1, 1, 1],
          angularVelocity: [3, 0, 2],
        },
      ],
      loops: [
        { id: 'hinge', type: 'revolute', linkA: 'turntable', linkB: 'rotor', axis: [1, 0, 0] },
      ],
    });
    // DOFs: [turntable_z, rotor_wx, rotor_wy, rotor_wz]. Axial X torque +5 -> alpha_x = 5/1 = 5.
    const acc = forwardDynamics(m, [0, 5, 0, 0]);
    near(acc.subarray(1, 4), [5, 6, 0], 5);

    // At rest, axial torque accelerates freely (zero axial reaction) while transverse torque is blocked.
    const mRest = createMultibody({
      gravity,
      floatingBase: { id: 'rotor', mass: 2, inertia: [2, 2, 2] },
      links: [],
      loops: [{ id: 'hinge', type: 'revolute', linkA: 'rotor', axis: [1, 0, 0] }],
    });
    near(forwardDynamics(mRest, [1, 2, 3, 4, 5, 6]), [0, 0, 0, 2, 0, 0]);
    stepMultibody(mRest, 0.01, [1, 2, 3, 4, 5, 6]);
    const st = multibodyLoopState(mRest, 'hinge');
    near(st.force, [1, 2, 3]);
    near(st.torque, [0, 5, 6]);
  });

  it('captures Coriolis acceleration on a rotating rail in a prismatic loop', () => {
    // Ground-rooted arm spins about Z at omega = 2 rad/s; independent 2D+3D collar branch
    // slides outward along arm's +X rail at r = 1 m, dr/dt = 3 m/s -> vB = [3, 2, 0], omegaB = [0, 0, 2].
    // With zero radial load, aB_x = 0 (dr'' = r*omega^2) and aB_y = 2*dr*omega = +12 m/s^2 (Coriolis).
    const m = createMultibody({
      gravity,
      links: [
        {
          id: 'rail',
          type: 'hinge',
          axis: [0, 0, 1],
          mass: 1e9,
          inertia: [1e9, 1e9, 1e9],
          speed: 2,
        },
        {
          id: 'px',
          type: 'prismatic',
          axis: [1, 0, 0],
          mass: 1,
          inertia: [1, 1, 1],
          coordinate: 1,
          speed: 3,
        },
        {
          id: 'py',
          parent: 'px',
          type: 'prismatic',
          axis: [0, 1, 0],
          mass: 1,
          inertia: [1, 1, 1],
          speed: 2,
        },
        {
          id: 'collar',
          parent: 'py',
          type: 'spherical',
          mass: 2,
          inertia: [1, 1, 1],
          angularVelocity: [0, 0, 2],
        },
      ],
      loops: [{ id: 'slide', type: 'prismatic', linkA: 'rail', linkB: 'collar', axis: [1, 0, 0] }],
    });
    // DOFs: [rail_z, px, py, collar_wx, collar_wy, collar_wz].
    const acc = forwardDynamics(m, [0, 0, 0, 0, 0, 0]);
    near(acc.subarray(1, 6), [0, 12, 0, 0, 0], 5);

    // Static rail along +X: force along X accelerates collar freely; Y/Z force & all torques resisted.
    const mStatic = createMultibody({
      gravity,
      floatingBase: { id: 'collar', mass: 2, inertia: [1, 1, 1] },
      links: [],
      loops: [{ id: 'slide', type: 'prismatic', linkA: 'collar', axis: [1, 0, 0] }],
    });
    near(forwardDynamics(mStatic, [6, 4, -2, 3, -1, 5]), [3, 0, 0, 0, 0, 0]);
    stepMultibody(mStatic, 0.01, [6, 4, -2, 3, -1, 5]);
    const st = multibodyLoopState(mStatic, 'slide');
    near(st.force, [0, 4, -2]);
    near(st.torque, [3, -1, 5]);
  });

  it('allows coupled axial translation and spin with Coriolis and precession bias in a cylindrical loop', () => {
    const m = createMultibody({
      gravity,
      links: [
        {
          id: 'barrel',
          type: 'hinge',
          axis: [0, 0, 1],
          mass: 1e9,
          inertia: [1e9, 1e9, 1e9],
          speed: 2,
        },
        {
          id: 'px',
          type: 'prismatic',
          axis: [1, 0, 0],
          mass: 1,
          inertia: [1, 1, 1],
          coordinate: 1,
          speed: 3,
        },
        {
          id: 'py',
          parent: 'px',
          type: 'prismatic',
          axis: [0, 1, 0],
          mass: 1,
          inertia: [1, 1, 1],
          speed: 2,
        },
        {
          id: 'piston',
          parent: 'py',
          type: 'spherical',
          mass: 2,
          inertia: [1, 1, 1],
          angularVelocity: [4, 0, 2],
        },
      ],
      loops: [
        { id: 'cyl', type: 'cylindrical', linkA: 'barrel', linkB: 'piston', axis: [1, 0, 0] },
      ],
    });
    // Total X mass (px + py + piston) = 4, so axial force +6 N -> a_x = 1.5; Coriolis -> a_y = 2*3*2 = 12;
    // axial torque +5 on piston (I_x=1) -> alpha_x = 5; precession -> alpha_y = 2*4 = 8; alpha_z = 0.
    const acc = forwardDynamics(m, [0, 6, 0, 5, 0, 0]);
    near(acc.subarray(1, 6), [1.5, 12, 5, 8, 0], 5);

    for (let i = 0; i < 5; i++) stepMultibody(m, 0.005, [0, 6, 0, 5, 0, 0]);
    const st = multibodyLoopState(m, 'cyl');
    expect(st.error).toBeLessThan(1e-3);
    expect(st.angularError).toBeLessThan(1e-3);
    expect(Math.abs(st.force[1]!)).toBeGreaterThan(20);
    expect(Math.abs(st.torque[1]!)).toBeGreaterThan(5);
  });

  it('tracks angular loop errors in IK and preserves angular reactions across scene checkpoints', () => {
    // IK with a fixed world loop on a floating body converges both position and rotation.
    const mIk = createMultibody({
      gravity,
      floatingBase: {
        id: 'tool',
        mass: 1,
        inertia: [1, 1, 1],
        position: [0.2, -0.1, 0],
        rotation: [Math.cos(0.15), 0, 0, Math.sin(0.15)],
      },
      links: [],
      loops: [{ id: 'orient', type: 'angular', linkA: 'tool', referenceRotation: [1, 0, 0, 0] }],
    });
    const fit = inverseKinematics(mIk, [{ id: 'tool', position: [1, 2, 0] }], { tolerance: 1e-7 });
    expect(fit.converged).toBe(true);
    expect(fit.positionError).toBeLessThan(1e-7);
    expect(fit.rotationError).toBeLessThan(1e-7);
    near(fit.position.subarray(0, 3), [1, 2, 0], 6);
    near(fit.position.subarray(3, 7), [1, 0, 0, 0], 6);

    // Conflicting rotation target against angular loop must report rotationError > tolerance.
    const conflict = inverseKinematics(
      mIk,
      [{ id: 'tool', rotation: [Math.cos(0.4), 0, 0, Math.sin(0.4)] }],
      { tolerance: 1e-5 }
    );
    expect(conflict.converged).toBe(false);
    expect(conflict.rotationError).toBeGreaterThan(0.1);

    // Scene impact + checkpoint round-trip preserves loop angularImpulse and torque.
    const world = createWorld({ dims: 3, gravity });
    const mScene = createMultibody({
      gravity,
      floatingBase: { id: 'body', mass: 2, inertia: [1, 1, 1] },
      links: [],
      loops: [{ id: 'orient', type: 'angular', linkA: 'body' }],
    });
    const box = {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
      contributesMass: false,
      restitution: 1,
      friction: 0,
    } as const;
    const scene = createMultibodyScene(world, mScene, new Map([['body', [box]]]));
    stepMultibodyScene(scene, 0.01, { efforts: [2, 0, 0, 0, 0, 4] });
    const before = multibodyLoopState(mScene, 'orient');
    near(before.torque, [0, 0, 4]);
    const saved = snapshotMultibodyScenes([scene]);

    stepMultibodyScene(scene, 0.01, { efforts: [0, 0, 0, 0, 0, 0] });
    near(multibodyLoopState(mScene, 'orient').torque, [0, 0, 0]);
    restoreMultibodyScenes([scene], saved);
    const restored = multibodyLoopState(mScene, 'orient');
    near(restored.torque, before.torque, 12);
    near(restored.angularImpulse, before.angularImpulse, 12);
  });

  describe('checkpoints saved before loops had angular reactions', () => {
    // The fixture comes from the code before angular loop reactions existed.
    const old = JSON.parse(
      readFileSync(new URL('./fixtures/loop-checkpoint-v1.json', import.meta.url), 'utf8')
    );
    const scene = Buffer.from(old.scene, 'base64');
    const dt = 1 / 120;
    const load = () => {
      const loaded = createScenario(old.scenario);
      return { loaded, tree: loaded.reduced!.mechanisms.get('linkage')! };
    };
    type Model = ReturnType<typeof load>['tree']['multibody'];
    const state = (m: Model) => ({
      time: m.time,
      position: [...m.position],
      velocity: [...m.velocity],
      motorEffort: [...m.motorEffort],
      mimicImpulse: [...m.mimics![0]!.impulse],
      loops: m.loops!.map((l) => ({ id: l.id, impulse: [...l.impulse], force: [...l.force] })),
    });
    const closeTo = (actual: ReturnType<typeof state>, expected: ReturnType<typeof state>) => {
      expect(actual.time).toBeCloseTo(expected.time, 12);
      near(actual.position, expected.position);
      near(actual.velocity, expected.velocity);
    };

    it('restores every saved value and sets the missing angular reactions to zero', () => {
      const { loaded, tree } = load();
      for (const loop of tree.multibody.loops!) {
        loop.angularImpulse.fill(7);
        loop.torque.fill(8);
      }
      restoreMultibodyScenes([tree], scene);
      expect(state(tree.multibody)).toEqual(old.saved);
      for (const { id } of old.saved.loops) {
        const { angularImpulse, torque } = multibodyLoopState(tree.multibody, id);
        expect(angularImpulse).toEqual([0, 0, 0]);
        expect(torque).toEqual([0, 0, 0]);
      }
      for (let i = 0; i < 20; i++) stepScenarioReduced(loaded, dt);
      closeTo(state(tree.multibody), old.continued);
    });

    it('restores the full scenario document', () => {
      const loaded = restoreScenario(Buffer.from(old.document, 'base64'));
      const { multibody } = loaded.reduced!.mechanisms.get('linkage')!;
      expect(state(multibody)).toEqual(old.saved);
      for (const loop of multibody.loops!)
        expect([...loop.angularImpulse, ...loop.torque]).toEqual([0, 0, 0, 0, 0, 0]);
      for (let i = 0; i < 20; i++) stepScenarioReduced(loaded, dt);
      closeTo(state(multibody), old.continued);
    });

    it('keeps angular reactions that a checkpoint contains', () => {
      const { tree } = load();
      const loops = tree.multibody.loops!;
      loops.forEach((l, i) => {
        l.angularImpulse.set([i + 1, 2, 3]);
        l.torque.set([i + 4, 5, 6]);
      });
      const saved = snapshotMultibodyScenes([tree]);
      for (const l of loops) {
        l.angularImpulse.fill(0);
        l.torque.fill(0);
      }
      restoreMultibodyScenes([tree], saved);
      loops.forEach((l, i) => {
        expect([...l.angularImpulse]).toEqual([i + 1, 2, 3]);
        expect([...l.torque]).toEqual([i + 4, 5, 6]);
      });
    });

    it('still rejects any other missing field and leaves the model unchanged', () => {
      const packet = decodeEnvelope(scene) as { reduced: { values: unknown[] } };
      const { values } = packet.reduced;
      for (let count = 1; count <= 4; count++) {
        const { tree } = load();
        const before = state(tree.multibody);
        const reduced = { ...packet.reduced, values: values.slice(0, -count) };
        expect(() =>
          restoreMultibodyScenes([tree], encodeEnvelope({ ...packet, reduced }))
        ).toThrow(RangeError);
        expect(state(tree.multibody)).toEqual(before);
      }
    });

    it('rejects missing angular reactions on a loop type that always had them', () => {
      const { loaded } = load();
      const spec = structuredClone(loaded.scenario) as unknown as {
        reduced: { mechanisms: { model: { loops: object[] } }[] };
      };
      spec.reduced.mechanisms[0]!.model.loops[1] = {
        id: 'pin',
        type: 'fixed',
        linkA: 'left',
        linkB: 'right',
      };
      const fixed = createScenario(spec as unknown as Parameters<typeof createScenario>[0]);
      const tree = fixed.reduced!.mechanisms.get('linkage')!;
      expect(() => restoreMultibodyScenes([tree], scene)).toThrow(RangeError);
    });
  });

  it('validates extended loop descriptors strictly', () => {
    const base = { gravity, links: [slider, other] };
    for (const loops of [
      [{ id: 'bad', type: 'point', linkA: 'a', axis: [0, 0, 1] }],
      [{ id: 'bad', type: 'distance', linkA: 'a', length: 1, referenceRotation: [1, 0, 0, 0] }],
      [{ id: 'bad', type: 'fixed', linkA: 'a', axis: [1, 0, 0] }],
      [{ id: 'bad', type: 'angular', linkA: 'a', axis: [1, 0, 0] }],
      [{ id: 'bad', type: 'angular', linkA: 'a', anchorA: [1, 0, 0] }],
      [{ id: 'bad', type: 'angular', linkA: 'a', anchorB: [1, 0, 0] }],
      [{ id: 'bad', type: 'revolute', linkA: 'a', length: 1 }],
      [{ id: 'bad', type: 'revolute', linkA: 'a', axis: [0, 0, 0] }],
      [{ id: 'bad', type: 'prismatic', linkA: 'a', axis: [NaN, 0, 0] }],
      [{ id: 'bad', type: 'cylindrical', linkA: 'a', referenceRotation: [0, 0, 0, 0] }],
    ] as unknown as MultibodyLoop[][]) {
      expect(() => createMultibody({ ...base, loops })).toThrow();
    }
  });
});
