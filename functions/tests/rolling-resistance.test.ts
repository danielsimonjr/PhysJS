import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addChain,
  getChainMaterial,
  setChainMaterial,
  createWorld,
  createWasmStepper,
  step,
  getAngularVelocity,
  getLinearVelocity,
  getCollider,
  setColliderMaterial,
  setMaterialRules,
  setAxisLocks,
  setColliderShape,
  createMultibody,
  createMultibodyScene,
  stepMultibodyScene,
  checksum,
  type ShapeDescriptor,
  type ContactMaterial,
} from '../src/index';

const ball = (dims: 2 | 3, radius: number): ShapeDescriptor =>
  dims === 2 ? { type: 'circle', radius } : { type: 'sphere', radius };
const floor = (dims: 2 | 3): ShapeDescriptor =>
  dims === 2
    ? { type: 'rectangle', halfExtents: [3, 1.5] }
    : { type: 'box', halfExtents: [3, 1.5, 2] };

function impact(dims: 2 | 3, box = false, moving = 0.1) {
  const vec = (y: number) => [0, y, 0].slice(0, dims);
  const w = createWorld({ dims, gravity: vec(0), solver: { sleeping: false } });
  const support = addBody(w, { type: 'static', position: vec(box ? -1.5 : -0.75) });
  const ground = addCollider(w, support, {
    density: 1,
    friction: 0,
    shape: box ? floor(dims) : ball(dims, 0.75),
    rollingResistance: 0.05,
  });
  const body = addBody(w, {
    type: 'dynamic',
    position: vec(0.25),
    linearVelocity: vec(-1),
    angularVelocity: dims === 2 ? [10] : [3, 4, 0],
  });
  const wheel = addCollider(w, body, {
    density: 1,
    friction: 0,
    shape: ball(dims, 0.25),
    rollingResistance: moving,
  });
  return { w, body, ground, wheel };
}

// Measured angular velocities after four 10 ms frames on Box2D 3.2.0 and Box3D 0.1.0.
// Native setup and analytical impulse budgets are in docs/design/COLLIDERS.md.
const captures = [
  {
    box: false,
    moving: 0.1,
    planar: 7.599999905,
    spatial: [1.200026155, 1.600034952, 4.268867926e-9],
  },
  {
    box: false,
    moving: 0,
    planar: 8.800000191,
    spatial: [2.100013018, 2.800017357, -1.70754717e-8],
  },
  {
    box: true,
    moving: 0.1,
    planar: 9.199999809,
    spatial: [2.100013018, 2.800017357, -1.70754717e-8],
  },
];

describe('dimensionless rolling resistance', () => {
  for (const dims of [2, 3] as const) {
    it(
      'matches Box' + dims + 'D unequal radii, one-sided material and box support on both steppers',
      () => {
        for (const { box, moving, planar, spatial } of captures) {
          const reference = dims === 2 ? [planar] : spatial;
          const runs = [step, createWasmStepper()].map((advance) => {
            const { w, body } = impact(dims, box, moving);
            for (let i = 0; i < 4; i++) advance(w, 0.01);
            const omega = getAngularVelocity(w, body);
            for (const [i, expected] of reference.entries())
              expect(Math.abs(omega[i]! - expected)).toBeLessThan(dims === 2 ? 3e-7 : 4e-5);
            expect(getLinearVelocity(w, body)[1]).toBeCloseTo(0, 10);
            return checksum(w);
          });
          expect(runs[0]).toBe(runs[1]);
        }
      }
    );
  }

  it('mixes coefficients before radius scaling and honours explicit dimensional overrides', () => {
    function run(override?: ContactMaterial) {
      const { w, body, ground, wheel } = impact(2);
      setMaterialRules(w, ground, { rollingResistance: 'multiply' });
      setMaterialRules(w, wheel, { rollingResistance: 'min' });
      step(w, 0.01, { preSolve: () => override });
      return getAngularVelocity(w, body)[0]!;
    }
    // Unit approach speed, m/I = 32, max radius 0.75. Multiplication has higher precedence.
    expect(run()).toBeCloseTo(10 - 32 * 0.75 * (0.05 * 0.1), 10);
    expect(run({ rollingResistance: 0.2 })).toBeCloseTo(10 - 32 * 0.75 * 0.2, 10);
    expect(run({ rollingResistance: 0 })).toBeCloseTo(10, 10);
    expect(run({ rollingFriction: 0.03 })).toBeCloseTo(10 - 32 * 0.03, 10);
    expect(run({ rollingFriction: 0 })).toBeCloseTo(10, 10);
    expect(run({ rollingResistance: 5 })).toBeCloseTo(0, 10);
  });

  it('updates material and hull radius on geometry replacement and validates inputs', () => {
    const { w, body, ground, wheel } = impact(3, true);
    const before = checksum(w);
    expect(() => setColliderMaterial(w, wheel, { rollingResistance: -1 })).toThrow();
    expect(checksum(w)).toBe(before);
    expect(() => step(w, 0.01, { preSolve: () => ({ rollingResistance: Infinity }) })).toThrow();
    expect(w.steps).toBe(0);
    expect(getAngularVelocity(w, body)).toEqual([3, 4, 0]);
    setColliderMaterial(w, wheel, { rollingResistance: 0.075 });
    const vertices = Array.from({ length: 8 }, (_, i) => [
      i & 1 ? 1.25 : -1.25,
      i & 2 ? 1.5 : -1.5,
      i & 4 ? 2 : -2,
    ]);
    setColliderShape(w, ground, { type: 'convexPolyhedron', vertices });
    expect(getCollider(w, ground)?.rollingResistance).toBe(0.05);
    step(w, 0.01);
    expect(Math.hypot(...getAngularVelocity(w, body))).toBeCloseTo(5 - (40 * 0.075 * 1.25) / 4, 8);
  });

  it('uses a single 3D angular budget including spin, with a singular response under world-axis locks', () => {
    const { w, body } = impact(3);
    setAxisLocks(w, body, { rotation: [false, true, true] });
    step(w, 0.01);
    const [x, y, z] = getAngularVelocity(w, body);
    expect(x).toBeCloseTo(0, 10);
    expect(y).toBe(0);
    expect(z).toBe(0);
  });

  it('projects the angular impulse in the world frame for tilted principal axes', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const floor = addBody(world, { type: 'static', position: [0, -0.75, 0] });
    addCollider(world, floor, {
      density: 1,
      shape: ball(3, 0.75),
      friction: 0,
      rollingResistance: 0.2,
    });
    const body = addBody(world, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 2, 3],
      position: [0, 0.25, 0],
      rotation: [Math.cos(Math.PI / 8), 0, 0, Math.sin(Math.PI / 8)],
      angularVelocity: [1, 0, 0],
      linearVelocity: [0, -1, 0],
    });
    addCollider(world, body, {
      density: 1,
      shape: ball(3, 0.25),
      friction: 0,
      contributesMass: false,
    });
    step(world, 0.01);
    // In the rotated frame Iω = [1.5, −0.5, 0], truncated to norm 0.15.
    const [x, y, z] = getAngularVelocity(world, body);
    expect(x).toBeCloseTo(1 - 0.15 / Math.sqrt(2.5), 10);
    expect(y).toBeCloseTo(0, 10);
    expect(z).toBeCloseTo(0, 10);
  });

  it('shares one vector cap across a four-point contact manifold', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    addCollider(w, addBody(w, { type: 'static', position: [0, -1.5, 0] }), {
      density: 1,
      shape: floor(3),
      rollingResistance: 0.1,
      friction: 0,
    });
    const body = addBody(w, {
      type: 'dynamic',
      position: [0, 0.5, 0],
      linearVelocity: [0, -1, 0],
      angularVelocity: [0, 5, 0],
    });
    addCollider(w, body, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
      friction: 0,
    });
    let load = 0,
      count = 0;
    step(w, 0.01, {
      postSolve: (p) => {
        count++;
        load += p.normalImpulse;
      },
    });
    expect(count).toBe(4);
    expect(load).toBeCloseTo(1, 6);
    // I = 1/6 about Y. The planar normal rows cannot resist this spin.
    expect(getAngularVelocity(w, body)[1]).toBeCloseTo(5 - 6 * 0.1 * (1.5 / 4) * load, 7);
  });

  it('applies a material on a massless chain through the other collider radius', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const floor = addBody(w, { type: 'static' });
    const chain = addChain(w, floor, [
      [2, 0],
      [-2, 0],
    ]);
    setChainMaterial(w, chain, { rollingResistance: 0.12 });
    expect(getChainMaterial(w, chain, 0).rollingResistance).toBe(0.12);
    const b = addBody(w, {
      type: 'dynamic',
      position: [0, 0.25],
      linearVelocity: [0, -1],
      angularVelocity: [10],
    });
    addCollider(w, b, { shape: ball(2, 0.25), density: 1, friction: 0 });
    step(w, 0.01);
    expect(getAngularVelocity(w, b)[0]).toBeCloseTo(10 - 32 * 0.12 * 0.25, 10);
  });

  it('gives an articulated free base the same vector impulse and reports its magnitude', () => {
    const gravity = [0, 0, 0];
    const world = createWorld({ dims: 3, gravity });
    const model = createMultibody({
      gravity,
      links: [],
      floatingBase: {
        id: 'wheel',
        mass: 1,
        inertia: [0.025, 0.025, 0.025],
        position: [0, 0.25, 0],
        linearVelocity: [0, -1, 0],
        angularVelocity: [3, 4, 0],
      },
    });
    const shape = {
      shape: ball(3, 0.25),
      density: 1,
      friction: 0,
      rollingResistance: 0.1,
      contributesMass: false,
    };
    const scene = createMultibodyScene(world, model, new Map([['wheel', [shape]]]));
    const floor = addBody(world, { type: 'static', position: [0, -0.75, 0] });
    addCollider(world, floor, { density: 1, shape: ball(3, 0.75), friction: 0 });
    const [p] = stepMultibodyScene(scene, 0.01);
    expect(p!.normalImpulse).toBeCloseTo(1, 10);
    expect(Math.hypot(...p!.angularImpulse)).toBeCloseTo(0.075, 10);
    expect(model.velocity[3]).toBeCloseTo(1.2, 10);
    expect(model.velocity[4]).toBeCloseTo(1.6, 10);
    expect(model.velocity[5]).toBeCloseTo(0, 10);
  });
});
