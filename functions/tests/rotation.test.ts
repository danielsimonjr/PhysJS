import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  createWorld,
  createWasmStepper,
  createQueryIndex,
  checksum,
  getAngularVelocity,
  getLinearVelocity,
  getRotation,
  setAxisLocks,
  setKinematicTarget,
  shapeCast,
  step,
  stepContinuous,
  type World,
} from '../src/index';

const blade = { type: 'rectangle', halfExtents: [2, 0.01] } as const;
const ball = { type: 'circle', radius: 0.09 } as const;
function obstacle(w: World) {
  const body = addBody(w, { type: 'static', position: [0, 1.5] });
  return addCollider(w, body, { shape: ball, density: 1 });
}

it('finds the first blade impact during a complete turn including in a captured index', () => {
  const w = createWorld({ dims: 2 });
  const collider = obstacle(w);
  const options = { angularDisplacement: [2 * Math.PI] };
  const index = createQueryIndex(w);
  const hit = shapeCast(w, blade, [0, 0], [0, 0], options)!;
  expect(hit.collider).toBe(collider);
  expect(hit.fraction).toBeCloseTo(Math.acos(0.1 / 1.5) / (2 * Math.PI), 8);
  expect(hit.normal[0]).toBeGreaterThan(0.99);
  expect(hit.distance).toBe(0);
  expect(index.shapeCast(blade, [0, 0], [0, 0], options)).toEqual(hit);
  expect(
    index.shapeCast(blade, [0, 0], [0, 0], { ...options, excludeCollider: collider })
  ).toBeUndefined();
  expect(shapeCast(w, blade, [0, 0], [0, 0], { angularDisplacement: [1] })).toBeUndefined();
  expect(() => shapeCast(w, blade, [0, 0], [0, 0], { angularDisplacement: [1, 2, 3] })).toThrow();
});

it('casts a sphere around a moving pivot with skin and handles a grazing miss', () => {
  const w = createWorld({ dims: 3 });
  const target = addBody(w, { type: 'static', position: [0, 2, 0] });
  const sphere = { type: 'sphere', radius: 0.1 } as const;
  addCollider(w, target, { shape: sphere, density: 1 });
  const options = { pivot: [0, 0, 0], angularDisplacement: [0, 0, Math.PI], skin: 0.05 };
  const cast = (z: number, speed = 0) => shapeCast(w, sphere, [2, 0, z], [0, 0, speed], options);
  expect(cast(0)!.fraction).toBeCloseTo(0.5 - (2 * Math.asin(0.25 / 4)) / Math.PI, 8);
  expect(cast(0.25001)).toBeUndefined();
  expect(cast(0.25)!.fraction).toBeCloseTo(0.5, 5);
  const f = cast(-0.5, 1)!.fraction;
  expect(Math.hypot(2 * Math.cos(f * Math.PI), 2 * Math.sin(f * Math.PI) - 2, f - 0.5)).toBeCloseTo(
    0.25,
    8
  );
});

it('stops a pinned blade on both steppers, preserving turns and rolling back on exhaustion', () => {
  for (const advance of [step, createWasmStepper()]) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    obstacle(w);
    const b = addBody(w, { type: 'dynamic', angularVelocity: [2 * Math.PI] });
    addCollider(w, b, { shape: blade, density: 1 });
    setAxisLocks(w, b, { translation: [true, true] });
    const before = checksum(w);
    expect(() => stepContinuous(w, 1, { advance, maxSubsteps: 1 })).toThrow();
    expect(checksum(w)).toBe(before);
    expect(stepContinuous(w, 1, { advance })).toBe(2);
    expect(getRotation(w, b)[0]).toBeCloseTo(Math.acos(0.1 / 1.5), 6);
    expect(getAngularVelocity(w, b)[0]).toBeCloseTo(0, 6);
  }
});

it('accounts for orbital motion of an offset compound and relative motion of the target', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const drive = addBody(w, { type: 'kinematic-position' });
  addColliders(
    w,
    drive,
    [-1, 1].map((x) => ({ shape: ball, density: 1, offset: [1.5 * x, 0] }))
  );
  const body = addBody(w, { type: 'dynamic', position: [-0.1, 1.5], linearVelocity: [0.2, 0] });
  addCollider(w, body, { shape: ball, density: 1 });
  setKinematicTarget(w, drive, [0, 0], [Math.PI]);
  expect(stepContinuous(w, 1)).toBeGreaterThan(1);
  expect(getLinearVelocity(w, body)[0]).toBeLessThan(-3);
  expect(w.targets).toBeUndefined();
});

it('sweeps 3D asymmetric rigid bodies under the angular momentum integrator', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0], integrator: 'angular-momentum' });
  const b = addBody(w, { type: 'dynamic', angularVelocity: [0, 0, Math.PI] });
  addCollider(w, b, { shape: { type: 'box', halfExtents: [2, 0.01, 0.05] }, density: 1 });
  setAxisLocks(w, b, { translation: [true, true, true] });
  const peg = addBody(w, { type: 'static', position: [0, 1.5, 0] });
  addCollider(w, peg, { shape: { type: 'sphere', radius: 0.09 }, density: 1 });
  expect(stepContinuous(w, 1)).toBe(2);
  expect(getAngularVelocity(w, b)[2]).toBeCloseTo(0, 4);
});
