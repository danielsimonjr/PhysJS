import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  loadScenario,
  createWasmStepper,
  step,
  getPosition,
  uptMechanics,
  packPoses,
  checksum,
} from '@danielsimonjr/physjs';

const yaml = readFileSync(new URL('../examples/drop.yaml', import.meta.url), 'utf8');

it('converges to the ballistic solution before impact with first-order position error', () => {
  for (const advance of [step, createWasmStepper()]) {
    const errors = [30, 60, 120].map((n) => {
      const { world, bodies } = loadScenario(yaml, 'yaml');
      const left = bodies.get('left')!;
      const t = 0.5;
      for (let i = 0; i < n; i++) advance(world, t / n);
      const y = getPosition(world, left)[1]!;
      const [, , , energy] = uptMechanics(world, left);
      const mass = 1000 * (4 / 3) * Math.PI * 0.25 ** 3;
      expect(energy!.target).toBeCloseTo((mass * (9.80665 * t) ** 2) / 2, 9);
      return Math.abs(y - (2 - (9.80665 * t * t) / 2));
    });
    expect(errors[0]! / errors[1]!).toBeCloseTo(2, 9);
    expect(errors[1]! / errors[2]!).toBeCloseTo(2, 9);
  }
});

it('keeps scenario state consistent through impacts and rendering', () => {
  const results = [step, createWasmStepper()].map((advance) => {
    const { world, bodies } = loadScenario(yaml, 'yaml');
    for (let i = 0; i < 240; i++) advance(world, 1 / 120);
    const before = checksum(world);
    const poses = packPoses(world, [...bodies.values()]);
    expect(poses[1]).toBeGreaterThan(0.23);
    expect(poses[9]).toBeGreaterThan(0.23);
    expect(checksum(world)).toBe(before);
    return before;
  });
  expect(results[0]).toBe(results[1]);
}, 30000);
