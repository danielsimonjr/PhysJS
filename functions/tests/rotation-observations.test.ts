import { expect, it } from 'bun:test';
import {
  addBody,
  applyForceAtPoint,
  createWorld,
  checksum,
  step,
  getAngularVelocity,
  uptRotation,
} from '../src/index';
import captured from './fixtures/chrono-spin.json';

it('separates orbital and spin terms in 2D and includes both contributions to applied torque', () => {
  const world = createWorld({ dims: 2 });
  const b = addBody(world, {
    type: 'dynamic',
    mass: 2,
    inertia: [3],
    position: [5, 6],
    linearVelocity: [-1, 4],
    angularVelocity: [-2],
  });
  applyForceAtPoint(world, b, [2, 5], [6, 6]);
  const before = checksum(world);
  const result = uptRotation(world, b, [2, 2]);
  expect(result.rows.map((r) => [r.id, r.axis, r.target])).toEqual([
    ['CE-rotational-kinetic-energy', 2, 6],
    ['CE-moment-of-inertia', 2, 50],
    ['CE-angular-momentum', 2, 32],
    ['CE-torque', 2, 7],
  ]);
  expect(result.torque[2]).toBe(12);
  expect(result.angularMomentum[2]).toBe(26);
  expect(checksum(world)).toBe(before);
  const centred = uptRotation(world, b, [5, 6]);
  expect(centred.rows.slice(1).every((r) => r.target === 0)).toBe(true);
  expect(centred.torque[2]).toBe(5);
  expect(centred.spin[2]).toBe(-6);
});

it('resolves spin energy in the rotated principal frame', () => {
  const world = createWorld({ dims: 3 });
  const b = addBody(world, {
    type: 'dynamic',
    mass: 1,
    inertia: [1, 2, 3],
    rotation: [1, 0, 0, 1],
    angularVelocity: [3, -4, 1],
  });
  const result = uptRotation(world, b);
  expect(result.spin[0]).toBeCloseTo(6, 10);
  expect(result.spin[1]).toBeCloseTo(-4, 10);
  expect(result.spin[2]).toBeCloseTo(3, 10);
  expect(result.rotationalEnergy).toBeCloseTo(18.5, 10);
  for (const row of result.rows) {
    const x = Object.fromEntries(row.inputs.tensors);
    const value =
      row.id === 'CE-rotational-kinetic-energy'
        ? x['moment-of-inertia']! * x['angular-velocity']! ** 2
        : row.id === 'CE-moment-of-inertia'
          ? x.mass! * x.radius! ** 2
          : x.radius! * (row.id === 'CE-torque' ? x.force! : x.p!);
    expect(value * row.prefactor).toBeCloseTo(row.target, 11);
  }
  const missing = addBody(world, { type: 'dynamic', mass: 1 });
  expect(() => uptRotation(world, missing)).toThrow('inertia');
  expect(() => uptRotation(world, b, [0, 1])).toThrow();
});

it('checks spinning asymmetric bodies against Chrono at two resolutions and conserved quantities', () => {
  const differences: number[] = [];
  for (const { dt, samples } of captured) {
    const w = createWorld({ dims: 3, integrator: 'angular-momentum', gravity: [0, 0, 0] });
    const b = addBody(w, {
      type: 'dynamic',
      mass: 2,
      inertia: [1, 2, 2.5],
      position: [2, 1, -1],
      linearVelocity: [-0.25, 2, -0.5],
      angularVelocity: [1, 2, 3],
    });
    const start = uptRotation(w, b);
    let maxError = 0;
    for (const record of samples) {
      while (w.steps < Math.round(record.time / dt)) step(w, dt);
      const v = getAngularVelocity(w, b);
      const result = uptRotation(w, b);
      for (const axis of [0, 1, 2]) {
        maxError = Math.max(maxError, Math.abs(record.velocity[axis]! - v[axis]!));
        expect(Math.abs(record.spin[axis]! - result.spin[axis]!)).toBeLessThan(6.1 * dt);
        expect(result.angularMomentum[axis]!).toBeCloseTo(start.angularMomentum[axis]!, 8);
      }
      expect(Math.abs(result.rotationalEnergy - record.energy)).toBeLessThan(3.6 * dt);
      expect(Math.abs(result.rotationalEnergy - start.rotationalEnergy)).toBeLessThan(1e-5);
    }
    expect(maxError).toBeLessThan(3 * dt);
    differences.push(maxError);
  }
  expect(differences[1]!).toBeLessThan(0.26 * differences[0]!);
});
