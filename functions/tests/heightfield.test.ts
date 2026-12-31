import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  addHeightfield,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  getBodyHeightfields,
  getCollider,
  getHeightfield,
  getHeightfieldColliders,
  getLinearVelocity,
  getParentHeightfield,
  getPosition,
  hasHeightfield,
  heightfield,
  heightfield2d,
  isSleeping,
  raycast,
  removeBody,
  removeCollider,
  removeHeightfield,
  restore,
  setColliderShape,
  setHeightfieldHeights,
  setHeightfieldHoles,
  setHeightfieldMaterial,
  sleepBody,
  snapshot,
  step,
} from '../src/index';

describe('2D/3D heightfields with holes, material palettes and live edits', () => {
  it('supports heightfield2d with two-sided and oneSided (+Y) orientation and holes', () => {
    const world = createWorld({ dims: 2 });
    const ground = addBody(world, { type: 'static' });
    const parts = heightfield2d([0, 0.2, 0.2, NaN, 0, 0], {
      origin: [-2, 0],
      spacing: 1,
      oneSided: true,
      friction: 0,
    });
    // 5 cells total; vertex 3 is NaN so cells 2 and 3 are holes -> 3 solid segments.
    expect(parts).toHaveLength(3);
    addColliders(world, ground, parts);

    // One-sided +Y: ray from above hits solid cell 0, ray from below passes through, ray into hole misses.
    expect(raycast(world, [-1.5, 2], [0, -1])?.distance).toBeCloseTo(1.9, 10);
    expect(raycast(world, [-1.5, -2], [0, 1])).toBeUndefined();
    expect(raycast(world, [0.5, 2], [0, -1])).toBeUndefined();

    // Ball rising from below passes through one-sided 2D heightfield then lands on top.
    const rising = addBody(world, {
      type: 'dynamic',
      position: [-1.5, -0.5],
      linearVelocity: [0, 5.5],
    });
    addCollider(world, rising, {
      shape: { type: 'circle', radius: 0.2 },
      density: 1,
      restitution: 0,
      friction: 0,
    });
    for (let i = 0; i < 160; i++) step(world, 1 / 120);
    expect(getPosition(world, rising)[1]!).toBeGreaterThan(0.2);

    // Ball dropped over the hole falls freely below y = -1.
    const dropper = addBody(world, { type: 'dynamic', position: [0.5, 1.0] });
    addCollider(world, dropper, { shape: { type: 'circle', radius: 0.2 }, density: 1 });
    for (let i = 0; i < 120; i++) step(world, 1 / 120);
    expect(getPosition(world, dropper)[1]!).toBeLessThan(-1);
  });

  it('supports 3D heightfield holes (NaN and boolean mask) and per-cell material palettes', () => {
    // All-hole heightfield returns [] cleanly.
    expect(
      heightfield(
        [
          [0, 0],
          [0, 0],
        ],
        { holes: [[true]] }
      )
    ).toEqual([]);
    // Infinity still throws.
    expect(() =>
      heightfield([
        [0, Infinity],
        [0, 0],
      ])
    ).toThrow(RangeError);

    const world = createWorld({ dims: 3 });
    const ground = addBody(world, { type: 'static' });
    // 2x3 cells: row 0 has cell (0,0) low friction, cell (0,1) hole, cell (0,2) high friction.
    const hf = heightfield(
      [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      {
        origin: [0, 0, -2],
        spacing: [3, 4],
        holes: [[false, true, false]],
        materials: [{ friction: 0.02 }, { friction: 0.9 }],
        materialIds: [[0, 0, 1]],
      }
    );
    expect(hf).toHaveLength(4); // 2 solid cells * 2 triangles
    addColliders(world, ground, hf);

    expect(raycast(world, [1.5, 2, 0], [0, -1, 0])?.distance).toBeCloseTo(2, 10);
    expect(raycast(world, [4.5, 2, 0], [0, -1, 0])).toBeUndefined(); // hole cell
    expect(raycast(world, [7.5, 2, 0], [0, -1, 0])?.distance).toBeCloseTo(2, 10);

    const iceBox = addBody(world, {
      type: 'dynamic',
      position: [0.5, 0.25, 0],
      linearVelocity: [4, 0, 0],
    });
    addCollider(world, iceBox, {
      shape: { type: 'box', halfExtents: [0.25, 0.25, 0.25] },
      density: 1,
      friction: 0.5,
      combine: { friction: 'min' },
    });

    const roughBox = addBody(world, {
      type: 'dynamic',
      position: [6.5, 0.25, 0],
      linearVelocity: [4, 0, 0],
    });
    addCollider(world, roughBox, {
      shape: { type: 'box', halfExtents: [0.25, 0.25, 0.25] },
      density: 1,
      friction: 0.9,
      combine: { friction: 'min' },
    });

    const holeBall = addBody(world, { type: 'dynamic', position: [4.5, 0.8, 0] });
    addCollider(world, holeBall, { shape: { type: 'sphere', radius: 0.2 }, density: 1 });

    for (let i = 0; i < 60; i++) step(world, 1 / 120);
    expect(getLinearVelocity(world, iceBox)[0]!).toBeGreaterThan(
      getLinearVelocity(world, roughBox)[0]! + 1.5
    );
    expect(getPosition(world, holeBall)[1]!).toBeLessThan(-0.3);
  });

  it('supports live addHeightfield, stable handles across setHeightfieldHeights, selective waking and box3DContactHooks', () => {
    const world = createWorld({ dims: 3 });
    const ground = addBody(world, { type: 'static' });
    const hf = addHeightfield(
      world,
      ground,
      [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      {
        origin: [0, 0, -2],
        spacing: [4, 4],
        friction: 0.5,
      }
    );
    expect(hasHeightfield(world, hf)).toBe(true);
    expect(getBodyHeightfields(world, ground)).toEqual([hf]);
    const initialHandles = getHeightfieldColliders(world, hf);
    expect(initialHandles).toHaveLength(6);
    expect(getParentHeightfield(world, initialHandles[0]!)).toBe(hf);

    // Direct removal or shape edit on owned child collider throws.
    expect(() => removeCollider(world, initialHandles[0]!)).toThrow(/heightfield/);
    expect(() =>
      setColliderShape(world, initialHandles[0]!, {
        type: 'triangle',
        vertices: [
          [0, 0, 0],
          [1, 0, 0],
          [0, 0, 1],
        ],
      })
    ).toThrow(/heightfield/);

    // Two sleeping spheres: one on cell 0 (x=2), one on cell 2 (x=10).
    const nearBall = addBody(world, { type: 'dynamic', position: [2, 0.25, 0] });
    addCollider(world, nearBall, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
    const farBall = addBody(world, { type: 'dynamic', position: [10, 0.25, 0] });
    addCollider(world, farBall, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
    sleepBody(world, nearBall);
    sleepBody(world, farBall);

    const hooks = box3DContactHooks(world, { meshes: [initialHandles] });

    // Edit only column 0 heights (affects cell 0 only): handles stay identical, nearBall wakes, farBall stays asleep.
    setHeightfieldHeights(world, hf, [
      [0.3, 0, 0, 0],
      [0.3, 0, 0, 0],
    ]);
    expect(getHeightfieldColliders(world, hf)).toEqual(initialHandles);
    expect(isSleeping(world, nearBall)).toBe(false);
    expect(isSleeping(world, farBall)).toBe(true);

    // box3DContactHooks continues working seamlessly with the preserved handles.
    for (let i = 0; i < 30; i++) step(world, 1 / 120, hooks);
    expect(getPosition(world, nearBall)[1]!).toBeGreaterThan(0.35);
  });

  it('supports live hole toggling, per-cell material updates, snapshot/restore and cleanup', () => {
    const world = createWorld({ dims: 3 });
    const ground = addBody(world, { type: 'static' });
    const hf = addHeightfield(
      world,
      ground,
      [
        [0, 0, 0],
        [0, 0, 0],
      ],
      {
        origin: [0, 0, -1],
        spacing: [2, 2],
        materials: [{ friction: 0.4 }],
      }
    );
    const ball = addBody(world, { type: 'dynamic', position: [1, 0.25, 0] });
    addCollider(world, ball, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
    for (let i = 0; i < 30; i++) step(world, 1 / 120);
    sleepBody(world, ball);

    // Update cell [0, 0] material before opening and re-closing the hole.
    setHeightfieldMaterial(world, hf, { friction: 0.85 }, [0, 0]);
    expect(getCollider(world, getHeightfieldColliders(world, hf)[0]!)!.friction).toBeCloseTo(
      0.85,
      12
    );

    // Open hole under resting ball -> wakes ball and drops it through.
    setHeightfieldHoles(world, hf, [[true, false]]);
    expect(getHeightfieldColliders(world, hf)).toHaveLength(2);
    expect(isSleeping(world, ball)).toBe(false);
    for (let i = 0; i < 60; i++) step(world, 1 / 120);
    expect(getPosition(world, ball)[1]!).toBeLessThan(-0.3);

    // Close hole -> recreated cell retains its updated 0.85 friction.
    setHeightfieldHoles(world, hf, undefined);
    const restoredHandles = getHeightfieldColliders(world, hf);
    expect(restoredHandles).toHaveLength(4);
    const record = getHeightfield(world, hf)!;
    const cell0Handle = record.cellHandles[0]! as (typeof restoredHandles)[number];
    expect(getCollider(world, cell0Handle)!.friction).toBeCloseTo(0.85, 12);

    // Snapshot / restore and WASM parity.
    const saved = snapshot(world);
    const clone = createWorld({ dims: 3 });
    restore(clone, saved);
    expect(checksum(clone)).toBe(checksum(world));
    const wasm = createWasmStepper();
    for (let i = 0; i < 15; i++) {
      step(world, 1 / 120);
      wasm(clone, 1 / 120);
    }
    expect(checksum(clone)).toBe(checksum(world));

    // removeHeightfield & removeBody cleanup.
    removeHeightfield(world, hf);
    expect(hasHeightfield(world, hf)).toBe(false);
    expect(getBodyHeightfields(world, ground)).toEqual([]);

    const hf2 = addHeightfield(world, ground, [
      [0, 0],
      [0, 0],
    ]);
    expect(hasHeightfield(world, hf2)).toBe(true);
    removeBody(world, ground);
    expect(hasHeightfield(world, hf2)).toBe(false);
  });

  it('supports live 2D addHeightfield with setHeightfieldHeights, holes and materials', () => {
    const world = createWorld({ dims: 2 });
    const ground = addBody(world, { type: 'static' });
    const hf = addHeightfield(world, ground, [0, 0, 0, 0], {
      origin: [0, 0],
      spacing: 2,
      oneSided: true,
    });
    const before = getHeightfieldColliders(world, hf);
    expect(before).toHaveLength(3);

    setHeightfieldHeights(world, hf, [0, 0.5, 0.5, 0]);
    expect(getHeightfieldColliders(world, hf)).toEqual(before);
    expect(raycast(world, [3, 2], [0, -1])?.distance).toBeCloseTo(1.5, 10);

    setHeightfieldMaterial(world, hf, { friction: 0.15 }, 1);
    expect(getCollider(world, before[1]!)!.friction).toBeCloseTo(0.15, 12);

    setHeightfieldHoles(world, hf, [false, true, false]);
    expect(raycast(world, [3, 2], [0, -1])).toBeUndefined();

    // Update whole-heightfield material.
    setHeightfieldMaterial(world, hf, { restitution: 0.7 });
    for (const h of getHeightfieldColliders(world, hf)) {
      expect(getCollider(world, h)!.restitution).toBeCloseTo(0.7, 12);
    }
  });
});
