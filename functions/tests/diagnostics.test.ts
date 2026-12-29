import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  applyForce,
  checksum,
  createWasmStepper,
  createWorld,
  getPosition,
  hasBody,
  removeBody,
  step,
  createRecording,
  recordFrame,
  recordStep,
  seekFrame,
  seekTime,
  replay,
  debugDraw,
  worldCounters,
} from '../src/index';

describe('world recording', () => {
  it('seeks exact states including queued inputs, topology changes and generation tags', () => {
    const world = createWorld({ dims: 2 });
    const first = addBody(world, { type: 'dynamic', mass: 2 });
    applyForce(world, first, [1, 0]);
    const recording = createRecording(world);
    const expected = [checksum(world)];
    recordStep(world, recording, 0.125, createWasmStepper());
    expected.push(checksum(world));
    expect(getPosition(world, first)[0]).toBeCloseTo(0.5 / 64, 12);
    removeBody(world, first);
    const second = addBody(world, { type: 'static' });
    recordFrame(world, recording);
    expected.push(checksum(world));
    seekTime(world, recording, 0.125);
    expect(hasBody(world, second)).toBe(true);
    seekTime(world, recording, 0.1);
    expect(hasBody(world, second)).toBe(false);
    expect(hasBody(world, first)).toBe(true);
    step(world, 0.125);
    expect(checksum(world)).toBe(expected[1]!);
    const restored: string[] = [];
    replay(world, recording, (w) => restored.push(checksum(w)), 2, 0);
    expect(restored).toEqual([...expected].reverse());
    expect(checksum(world)).toBe(expected[0]!);
    replay(world, recording, (w, frame) => expect(checksum(w)).toBe(expected[frame.index]!));
  });
  it('bounds storage and validates history before advancing', () => {
    const world = createWorld({ dims: 3 });
    expect(() => createRecording(world, 0)).toThrow();
    const rec = createRecording(world, 2);
    recordStep(world, rec, 0.25);
    recordStep(world, rec, 0.125);
    expect(rec.frames.map((f) => f.index)).toEqual([1, 2]);
    expect(() => seekFrame(world, rec, 0)).toThrow(/history/);
    expect(() => seekTime(world, rec, 0.376)).toThrow(/history/);
    expect(() => seekTime(world, rec, 0)).toThrow(/history/);
    expect(() => seekFrame(createWorld({ dims: 2 }), rec, 1)).toThrow(/dims/);
    seekFrame(world, rec, 1);
    expect(() => recordStep(world, rec, 1)).toThrow(/rewind/);
    expect(world.time).toBe(0.25);
  });
});

describe('debug draw and counters', () => {
  it('reports transformed geometry, joint anchors and contacts without altering ordering or draining events', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const fixed = addBody(world, { type: 'static' });
    const body = addBody(world, { type: 'dynamic', position: [2, 1] });
    const box = addCollider(world, fixed, {
      shape: { type: 'rectangle', halfExtents: [2, 1] },
      offset: [2, 0],
      sensor: true,
      density: 1,
    });
    addCollider(world, fixed, {
      shape: { type: 'circle', radius: 0.5 },
      density: 1,
      enabled: false,
    });
    addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
    addJoint(world, {
      type: 'spherical',
      bodyA: fixed,
      bodyB: body,
      anchorA: [2, 1],
      collideConnected: true,
    });
    step(world, 0.01);
    expect(worldCounters(world)).toMatchObject({
      bodies: 2,
      dynamic: 1,
      colliders: 3,
      enabled: 2,
      sensors: 1,
      touchingPairs: 0,
      sensorPairs: 1,
      joints: 1,
      queuedEvents: 1,
    });
    world.broadphase.order.reverse();
    const before = checksum(world);
    let bodies = 0,
      lines = 0,
      contacts = 0,
      joints = 0,
      shapes = 0;
    debugDraw(world, {
      body() {
        bodies++;
      },
      shape(h, shape, position, _rotation, sensor) {
        if (h === box) {
          expect(position).toEqual([2, 0, 0]);
          expect(sensor).toBe(true);
          if (shape.type === 'rectangle') (shape.halfExtents as number[])[0] = 123;
        }
        shapes++;
      },
      line(h, a, b) {
        if (h === box) expect(a[0] === 0 || a[0] === 4).toBe(true);
        expect(b[2]).toBe(0);
        lines++;
      },
      aabb(h, bounds) {
        if (h === box) expect(bounds.min[0]).toBe(0);
      },
      contact(m) {
        expect(m.colliderA).toBe(box);
        contacts++;
      },
      joint(_h, a, b) {
        expect(a).toEqual(b);
        joints++;
      },
    });
    expect([bodies, shapes, lines, contacts, joints]).toEqual([2, 2, 28, 1, 1]);
    expect(checksum(world)).toBe(before);
  });
  it('emits 3D wireframes in world coordinates', () => {
    const world = createWorld({ dims: 3 });
    const b = addBody(world, { type: 'static', position: [0, 0, 4] });
    addCollider(world, b, { shape: { type: 'box', halfExtents: [1, 2, 3] }, density: 1 });
    addCollider(world, b, { shape: { type: 'capsule', radius: 1, halfHeight: 1 }, density: 1 });
    addCollider(world, b, { shape: { type: 'sphere', radius: 1 }, density: 1 });
    const z: number[] = [];
    debugDraw(world, {
      line(_id, a, b) {
        z.push(a[2]!, b[2]!);
      },
    });
    expect(Math.min(...z)).toBe(1);
    expect(Math.max(...z)).toBe(7);
    expect(z.length).toBe(2 * (12 + 100 + 72));
  });
});
