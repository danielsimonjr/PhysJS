import { describe, expect, it } from 'bun:test';
import options from '../../examples/soil.json' with { type: 'json' };
import {
  applySoil,
  createSoil,
  previewSoil,
  soilHeight,
  soilPressure,
  soilSample,
  stepSoil,
} from '../src/soil';
import { addBody, getAngularVelocity, getLinearVelocity } from '../src/world/bodies';
import { applyForce } from '../src/dynamics/loads';
import { checksum } from '../src/world/snapshot';
import { createWorld } from '../src/world/create-world';
import { step } from '../src/world/step';

const dt = 0.01;
const pad = { center: [0, -0.1, 0], width: 0.5, length: 1 };

describe('soil constitutive response', () => {
  it('follows nonlinear Bekker width scaling and clips elastic and damped pressure to compression', () => {
    const s = createSoil({ ...options, exponent: 1.5, damping: 1000 });
    expect(soilPressure(s, 0.25, 0.5)).toBeCloseTo(1250, 10);
    expect(soilPressure(s, 0.25, 1)).toBeCloseTo(1125, 10);
    expect(soilPressure(s, 0.25, 0.5, 0.245)).toBeCloseTo(500, 10);
    expect(soilPressure(s, 0.25, 0.5, 0, -0.1)).toBeCloseTo(1350, 10);
    expect(soilPressure(s, 0.25, 0.5, 0, 2)).toBe(0);
    expect(soilPressure(s, 0.24, 0.5, 0.245, -1)).toBe(0);
    expect(soilPressure(s, -0.1, 0.5)).toBe(0);
  });
  it('unloads elastically, retains a permanent rut and yields only beyond prior loading', () => {
    const s = createSoil(options);
    const press = (depth: number) => stepSoil(s, [{ ...pad, center: [0, -depth, 0] }], dt)[0]!;
    expect(press(0.1).normalForce).toBeCloseTo(500, 10);
    expect(soilSample(s, 0, 0)!.rut).toBeCloseTo(0.09, 12);
    expect(soilHeight(s, 0, 0)).toBeCloseTo(-0.1, 12);
    expect(press(0.095).pressure).toBeCloseTo(500, 9);
    expect(press(0.1).pressure).toBeCloseTo(1000, 9);
    expect(soilSample(s, 0, 0)!.rut).toBeCloseTo(0.09, 12);
    stepSoil(s, [], dt);
    expect(soilHeight(s, 0, 0)).toBeCloseTo(-0.09, 12);
    expect(soilSample(s, 0, 0)!.pressure).toBe(0);
    expect(s.active.size).toBe(0);
    expect(press(0.085).area).toBe(0);
    expect(press(0.2).normalForce).toBeCloseTo(1000, 9);
    expect(soilSample(s, 0, 0)!.rut).toBeCloseTo(0.18, 12);
    expect(soilHeight(s, 0.6, 0)).toBe(0);
    expect(s.time).toBeCloseTo(0.06, 12);
  });
  it('mobilizes shear with signed slip, retains static traction and resets on separation', () => {
    const s = createSoil(options);
    const push = (speed: number) => stepSoil(s, [{ ...pad, velocity: [0, 0, speed] }], 0.05)[0]!;
    // τ_limit = c + p tan φ = 600 Pa on 0.5 m².
    const force = -300 * (1 - Math.exp(-1));
    expect(push(1).force[2]).toBeCloseTo(force, 9);
    expect(push(0).force[2]).toBeCloseTo(force, 9);
    expect(soilSample(s, 0, 0)!.shear[2]).toBeCloseTo(0.05, 12);
    expect(push(-1).force[2]).toBeCloseTo(0, 9);
    expect(push(-100).force[2]).toBeCloseTo(300, 9);
    stepSoil(s, [], 0.01);
    expect(push(0).force[2]).toBeCloseTo(0, 9);
  });
  it('recovers deformed height and surface normals on a nonuniform grid', () => {
    const heights = [0, 1, 2, -2, -1, 0];
    const s = createSoil({
      ...options,
      columns: 3,
      rows: 2,
      cellSize: 1,
      origin: [0, 5, 0],
      heights,
    });
    heights[0] = 8;
    expect(soilHeight(s, 0, 0)).toBe(5);
    expect(soilHeight(s, 2.5, 1.5)).toBe(5);
    const n = soilSample(s, 1.5, 0.5)!.normal;
    expect(n[0]).toBeCloseTo(-1 / Math.sqrt(6), 12);
    expect(n[1]).toBeCloseTo(1 / Math.sqrt(6), 12);
    expect(n[2]).toBeCloseTo(2 / Math.sqrt(6), 12);
    expect(soilHeight(s, 3, 1)).toBeUndefined();
    expect(soilSample(s, -0.01, 0)).toBeUndefined();
  });
});

describe('projected footprint integration', () => {
  it('integrates rotated and sub-cell patches including their centers of pressure', () => {
    for (const width of [0.5, 0.01]) {
      const s = createSoil(options);
      const rectangle = { ...pad, center: [0.13, -0.1, -0.22], width, length: 0.25, yaw: 0.7 };
      const contact = stepSoil(s, [rectangle], dt)[0]!;
      expect(contact.area).toBeCloseTo(width * 0.25, 12);
      expect(contact.normalForce).toBeCloseTo(soilPressure(s, 0.1, width) * width * 0.25, 9);
      expect(contact.point[0]).toBeCloseTo(0.13, 12);
      expect(contact.point[2]).toBeCloseTo(-0.22, 12);
      expect(Math.hypot(...contact.torque)).toBeCloseTo(0, 10);
    }
  });
  it('clips at boundaries and gives the lower pad exclusive support in overlap', () => {
    const s = createSoil(options);
    const boundary = stepSoil(s, [{ ...pad, center: [1, -0.1, 0] }], dt)[0]!;
    expect(boundary.area).toBeCloseTo(0.25, 12);
    expect(boundary.point[0]).toBeCloseTo(0.875, 12);
    expect(boundary.torque[2]).toBeCloseTo(-31.25, 10);
    const deeper = { ...pad, center: [0.125, -0.2, 0] };
    const [a, b] = stepSoil(s, [pad, deeper], dt);
    expect(a!.area).toBeCloseTo(0.125, 12);
    expect(b!.area).toBeCloseTo(0.5, 12);
    expect(a!.normalForce + b!.normalForce).toBeCloseTo(1125, 9);
    const repeated = stepSoil(
      createSoil(options),
      Array.from({ length: 20 }, () => pad),
      dt
    );
    expect(repeated.slice(1).every((p) => p.area === 0)).toBe(true);
  });
  it('converges to the center of pressure of a triangular loading on a tilted plate', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const angle = Math.PI / 6;
    const body = addBody(world, {
      type: 'dynamic',
      mass: 1,
      rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
    });
    const b = 0.5 * Math.cos(angle);
    const error = (n: number) => {
      const s = createSoil({ ...options, columns: n, rows: n, cellSize: 2 / n });
      const c = previewSoil(world, s, [{ body, center: [0, 0, 0], width: 1, length: 1 }], dt)[0]!;
      expect(c.area).toBeCloseTo(b, 10);
      expect(c.normalForce).toBeCloseTo(0.5 * b * 9000 * 0.5 * Math.sin(angle), 8);
      return Math.abs(c.point[0]! + (2 * b) / 3);
    };
    expect(error(32)).toBeLessThan(error(8) * 0.1);
  });
});

describe('dynamic soil coupling', () => {
  it('applies a pressure wrench to an offset pad exactly once, with mutation-free preview', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, {
      type: 'dynamic',
      mass: 10,
      inertia: [2, 2, 2],
      position: [0, 0.1, 0],
    });
    const s = createSoil(options);
    const pads = [{ ...pad, body, center: [0.25, -0.2, 0] }];
    const trial = previewSoil(world, s, pads, dt)[0]!;
    expect(trial.force[1]).toBeCloseTo(500, 10);
    expect(trial.torque[2]).toBeCloseTo(125, 10);
    expect(s.time).toBe(0);
    expect(Math.hypot(...s.rut)).toBe(0);
    const result = applySoil(world, s, pads, dt)[0]!;
    expect(result).toEqual(trial);
    step(world, dt);
    expect(getLinearVelocity(world, body)[1]).toBeCloseTo(0.5, 10);
    expect(getAngularVelocity(world, body)[2]).toBeCloseTo(0.625, 10);
    step(world, dt);
    expect(getLinearVelocity(world, body)[1]).toBeCloseTo(0.5, 10);
  });
  it('balances a body at rest, and drives it forward with a moving track surface', () => {
    const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
    const body = addBody(world, { type: 'dynamic', mass: 50, inertia: [5, 5, 5] });
    const s = createSoil(options);
    for (let i = 0; i < 10; i++) {
      applySoil(world, s, [{ ...pad, body }], dt);
      step(world, dt);
    }
    expect(Math.hypot(...getLinearVelocity(world, body))).toBeCloseTo(0, 10);
    const contact = applySoil(world, s, [{ ...pad, body, velocity: [0, 0, -5] }], dt)[0]!;
    expect(contact.force[2]).toBeCloseTo(300 * (1 - Math.exp(-1)), 8);
    step(world, dt);
    expect(getLinearVelocity(world, body)[2]).toBeCloseTo((contact.force[2]! * dt) / 50, 10);
    expect(getAngularVelocity(world, body)[0]).toBeLessThan(0);
  });
  it('accounts for yaw slip even when the net horizontal force vanishes', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'dynamic', mass: 1, angularVelocity: [0, 1, 0] });
    const c = previewSoil(world, createSoil(options), [{ ...pad, body }], dt)[0]!;
    expect(c.force[0]).toBeCloseTo(0, 9);
    expect(c.force[2]).toBeCloseTo(0, 9);
    expect(c.torque[1]).toBeLessThan(0);
  });
  it('rejects accumulated load overflow before committing pressure or waking any body', () => {
    const world = createWorld({ dims: 3 });
    const body = addBody(world, { type: 'dynamic', mass: 2 });
    const s = createSoil({ ...options, bekkerKphi: 1e300, elasticStiffness: 1.5e300 });
    const pads = [{ ...pad, body }];
    const trial = previewSoil(world, s, pads, dt)[0]!;
    expect(Number.isFinite(trial.normalForce)).toBe(true);
    expect(trial.normalForce).toBeGreaterThan(1e298);
    applyForce(world, body, [0, Number.MAX_VALUE, 0]);
    const backup = structuredClone(s),
      before = checksum(world);
    expect(() => applySoil(world, s, pads, dt)).toThrow('body load overflow');
    expect(checksum(world)).toBe(before);
    expect(s).toEqual(backup);
  });
  it('rejects bad grid and patch inputs before modifying the grid or applying any load', () => {
    expect(() => createSoil({ ...options, columns: 1.1 })).toThrow();
    expect(() => createSoil({ ...options, frictionAngle: Math.PI / 2 })).toThrow();
    expect(() => createSoil({ ...options, heights: [1, 2] })).toThrow();
    expect(() => createSoil({ ...options, bekkerKc: 0, bekkerKphi: 0 })).toThrow();
    const s = createSoil(options);
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'dynamic', mass: 1 });
    const ground = addBody(world, { type: 'static' });
    expect(() =>
      applySoil(
        world,
        s,
        [
          { ...pad, body },
          { ...pad, body: ground },
        ],
        dt
      )
    ).toThrow();
    expect(() => stepSoil(s, [{ ...pad, width: 0 }], dt)).toThrow();
    expect(() => stepSoil(s, [pad], 0)).toThrow();
    expect(() => applySoil(createWorld({ dims: 2 }), s, [], dt)).toThrow();
    step(world, dt);
    expect(getLinearVelocity(world, body)[1]).toBe(0);
    expect(s.time).toBe(0);
    expect(s.active.size).toBe(0);
  });
});
