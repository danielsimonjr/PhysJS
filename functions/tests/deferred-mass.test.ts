import { describe, expect, test } from 'vitest';
import {
  addBody,
  addCollider,
  addColliders,
  applyAngularImpulse,
  applyMassFromShapes,
  createWorld,
  getAngularVelocity,
  getBodyOriginPose,
  getMass,
  getPosition,
  removeCollider,
  removeColliders,
  setDensity,
} from '../src/index';

describe('deferred mass rebuilds (updateMass: false + applyMassFromShapes)', () => {
  test('allows building a balanced manual compound one collider at a time and applying mass once', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const body = addBody(world, { type: 'dynamic', mass: 10 });
    expect(getMass(world, body)).toBe(10);

    // Without updateMass: false, attaching an unbalanced offset shape throws immediately.
    expect(() =>
      addCollider(world, body, {
        shape: { type: 'circle', radius: 0.5 },
        offset: [-1, 0],
        density: 1,
      })
    ).toThrow(RangeError);

    // With updateMass: false, both symmetric halves attach cleanly without changing mass yet.
    const c1 = addCollider(
      world,
      body,
      { shape: { type: 'circle', radius: 0.5 }, offset: [-1, 0], density: 2 },
      { updateMass: false }
    );
    expect(getMass(world, body)).toBe(10);

    const c2 = addCollider(
      world,
      body,
      { shape: { type: 'circle', radius: 0.5 }, offset: [1, 0], density: 2 },
      { updateMass: false }
    );
    expect(getMass(world, body)).toBe(10);

    // Rebuilding once computes exact combined mass (2 * pi * 0.25 * 2 = pi) and parallel-axis inertia.
    applyMassFromShapes(world, body);
    const expectedMass = 2 * Math.PI * 0.25 * 2;
    expect(getMass(world, body)).toBeCloseTo(expectedMass, 6);
    // Each disc: I_local = 0.5 * m_i * r^2, parallel axis = m_i * 1^2 -> m_i * (0.125 + 1) = 1.125 * m_i.
    const expectedInertia = expectedMass * 1.125;
    applyAngularImpulse(world, body, [expectedInertia]);
    expect(getAngularVelocity(world, body)[0]).toBeCloseTo(1, 6);

    // Deferred density edits across symmetric halves also succeed when rebuilt together.
    setDensity(world, c1, 4, { updateMass: false });
    expect(getMass(world, body)).toBeCloseTo(expectedMass, 6);
    setDensity(world, c2, 4, { updateMass: false });
    applyMassFromShapes(world, body);
    expect(getMass(world, body)).toBeCloseTo(expectedMass * 2, 6);

    // Deferred removals across symmetric halves succeed and restore initial zero-inverse-mass state (Infinity) when empty.
    removeCollider(world, c1, { updateMass: false });
    expect(getMass(world, body)).toBeCloseTo(expectedMass * 2, 6);
    removeCollider(world, c2, { updateMass: false });
    applyMassFromShapes(world, body);
    expect(getMass(world, body)).toBe(Infinity);
  });

  test('matches single-batch massFrame: automatic assembly in 3D after deferred edits', () => {
    const worldBatch = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const bodyBatch = addBody(worldBatch, { type: 'dynamic', massFrame: 'automatic' });
    addColliders(worldBatch, bodyBatch, [
      { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, offset: [1, 0, 0], density: 2 },
      { shape: { type: 'sphere', radius: 0.5 }, offset: [0, 2, 0.5], density: 3 },
      { shape: { type: 'box', halfExtents: [0.25, 0.5, 0.5] }, offset: [-1, 0, -0.5], density: 4 },
    ]);

    const worldDeferred = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const bodyDeferred = addBody(worldDeferred, { type: 'dynamic', massFrame: 'automatic' });
    const h1 = addCollider(
      worldDeferred,
      bodyDeferred,
      { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, offset: [1, 0, 0], density: 2 },
      { updateMass: false }
    );
    const h2 = addCollider(
      worldDeferred,
      bodyDeferred,
      { shape: { type: 'sphere', radius: 0.5 }, offset: [0, 2, 0.5], density: 1 },
      { updateMass: false }
    );
    addColliders(
      worldDeferred,
      bodyDeferred,
      [
        {
          shape: { type: 'box', halfExtents: [0.25, 0.5, 0.5] },
          offset: [-1, 0, -0.5],
          density: 4,
        },
      ],
      { updateMass: false }
    );
    const extra = addCollider(
      worldDeferred,
      bodyDeferred,
      { shape: { type: 'sphere', radius: 0.25 }, offset: [3, 3, 3], density: 5 },
      { updateMass: false }
    );
    setDensity(worldDeferred, h2, 3, { updateMass: false });
    removeColliders(worldDeferred, [extra], { updateMass: false });
    expect(h1).toBeGreaterThanOrEqual(0);

    // Before applyMassFromShapes, mass is still initial Infinity (zero inverse mass).
    expect(getMass(worldDeferred, bodyDeferred)).toBe(Infinity);

    applyMassFromShapes(worldDeferred, bodyDeferred);
    expect(getMass(worldDeferred, bodyDeferred)).toBeCloseTo(getMass(worldBatch, bodyBatch), 10);
    expect(getPosition(worldDeferred, bodyDeferred)).toEqual(
      getPosition(worldBatch, bodyBatch).map((v) => expect.closeTo(v, 10))
    );
    expect(getBodyOriginPose(worldDeferred, bodyDeferred).position).toEqual(
      getBodyOriginPose(worldBatch, bodyBatch).position.map((v) => expect.closeTo(v, 10))
    );
  });

  test('validates options and rejects unknown keys or invalid handles', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const body = addBody(world, { type: 'dynamic' });
    expect(() =>
      addCollider(
        world,
        body,
        { shape: { type: 'circle', radius: 0.5 }, density: 1 },
        { updateMass: 'no' as unknown as boolean }
      )
    ).toThrow(TypeError);
    expect(() =>
      addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 }, {
        unknownKey: true,
      } as unknown as { updateMass?: boolean })
    ).toThrow(TypeError);
    expect(() => applyMassFromShapes(world, 9999 as never)).toThrow(RangeError);
  });
});
