import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  applyForce,
  applyTorque,
  createWorld,
  createWasmStepper,
  drainEvents,
  getPosition,
  removeBody,
  snapshot,
  step,
} from '../src/index';

const wasm = createWasmStepper();

describe('AssemblyScript integrator', () => {
  it('matches the discrete free-fall solution and rejects bad time steps before mutation', () => {
    const world = createWorld({ dims: 2, gravity: [0, -10] });
    const ball = addBody(world, { type: 'dynamic', mass: 2, position: [1, 10] });
    expect(() => wasm(world, NaN)).toThrow(RangeError);
    expect(world.steps).toBe(0);
    for (let i = 0; i < 100; i++) wasm(world, 0.01);
    expect(getPosition(world, ball)[1]).toBeCloseTo(4.95, 12);
  });

  it('matches reference bytes across batch boundaries, deleted bodies, torque and damping', () => {
    function run(advance: typeof step) {
      const world = createWorld({ dims: 3 });
      addBody(world, { type: 'kinematic-velocity', linearVelocity: [2, 1, 0] });
      const hole = addBody(world, { type: 'dynamic', mass: 2 });
      for (let i = 0; i < 521; i++) {
        const body = addBody(world, {
          type: 'dynamic',
          mass: i + 1,
          inertia: [1, 2, 3],
          gravityScale: i / 17,
          linearDamping: 0.1,
          angularDamping: 0.7,
          linearVelocity: [1, 2, 3],
        });
        applyForce(world, body, [i, -2, 4]);
        if (i % 127 === 0) applyTorque(world, body, [1, 2, 3]);
      }
      removeBody(world, hole);
      for (let i = 0; i < 5; i++) advance(world, 1 / 60);
      return new Uint8Array(snapshot(world));
    }
    expect(run(wasm)).toEqual(run(step));
  });

  it('retains solver impulses, contact events, and sleeping', () => {
    function run(advance: typeof step) {
      const world = createWorld({ dims: 3 });
      const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
      addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 1, 10] }, density: 1 });
      const ball = addBody(world, { type: 'dynamic', position: [0, 2, 0] });
      addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
      for (let i = 0; i < 180; i++) advance(world, 1 / 60);
      return [new Uint8Array(snapshot(world)), drainEvents(world)];
    }
    expect(run(wasm)).toEqual(run(step));
  });
});
