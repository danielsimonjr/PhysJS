import { describe, expect, it } from 'bun:test';
import { addBody, createWorld, physlibLean, removeBody, step, uptMechanics } from '../src/index';

describe('scientific adapters', () => {
  it('passes signed components and scalar speed to UPT in SI units', () => {
    const world = createWorld({ dims: 2, gravity: [0, -2] });
    const body = addBody(world, { type: 'dynamic', mass: 2, linearVelocity: [-3, 5] });
    step(world, 0.5);
    const rows = uptMechanics(world, body);
    expect(rows.map((row) => [row.id, row.axis, row.prefactor, row.target])).toEqual([
      ['CE-momentum', 0, 1, -6],
      ['CE-momentum', 1, 1, 8],
      ['CE-kinetic-energy', null, 0.5, 25],
    ]);
    expect(rows[0]!.inputs.dimension).toBe(2);
    expect(Object.fromEntries(rows[0]!.inputs.tensors)).toEqual({ mass: 2, velocity: -3 });
    expect(Object.fromEntries(rows[2]!.inputs.tensors)).toEqual({ mass: 2, speed: 5, '2': 2 });
    step(world, 0.5);
    expect(rows[1]!.inputs.tensors.get('velocity')).toBe(4);
  });

  it('emits conditional Physlib proofs for the exact binary64 samples', () => {
    const world = createWorld({ dims: 3 });
    const body = addBody(world, {
      type: 'dynamic',
      mass: 0.1,
      linearVelocity: [0, Number.MIN_VALUE, -1.25],
    });
    const proof = physlibLean(world, body, 2);
    expect(proof).toContain('(3602879701896397 / 36028797018963968)');
    expect(proof).toContain('sampledVelocity : ℝ := (-5 / 4)');
    expect(proof).toContain('particle.linearMomentum_conserved q law smooth');
    expect(physlibLean(world, body, 1)).toContain('(1 / ' + (1n << 1074n) + ')');
    expect(physlibLean(world, body, 0)).toContain('sampledVelocity : ℝ := 0');
    expect(uptMechanics(world, body)).toHaveLength(4);
    expect(() => physlibLean(world, body, 3)).toThrow(RangeError);
    expect(() => physlibLean(world, body, 0.5)).toThrow(RangeError);
    removeBody(world, body);
    expect(() => uptMechanics(world, body)).toThrow(RangeError);
  });

  it('rejects infinite mass and overflow', () => {
    const world = createWorld({ dims: 3 });
    const ground = addBody(world, { type: 'static' });
    expect(() => uptMechanics(world, ground)).toThrow(RangeError);
    expect(() => physlibLean(world, ground, 0)).toThrow(RangeError);
    const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1e200, 0, 0] });
    expect(() => uptMechanics(world, body)).toThrow(RangeError);
  });
});
