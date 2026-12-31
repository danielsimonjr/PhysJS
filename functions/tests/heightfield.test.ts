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

  it('deduplicates and reclaims heightfield material palette entries across edits (#245)', () => {
    // Exact Issue #245 minimal repro: alternating edits on cell [0, 0] must not grow the palette.
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'static' });
    const hf = addHeightfield(
      world,
      body,
      [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
      {
        materials: [{ friction: 0.2 }, { friction: 0.8 }],
        materialIds: [
          [0, 1],
          [0, 1],
        ],
      }
    );
    expect(getHeightfield(world, hf)!.materials).toHaveLength(2);
    for (let i = 0; i < 20; i++) {
      setHeightfieldMaterial(world, hf, { friction: i % 2 === 0 ? 0.4 : 0.2 }, [0, 0]);
      const rec = getHeightfield(world, hf)!;
      expect(rec.materials!.length).toBeLessThanOrEqual(3);
      if (i % 2 === 1) expect(rec.materials!).toHaveLength(2);
    }

    // Sweeping a single cell through many distinct values overwrites its unshared slot in place.
    for (let i = 0; i < 50; i++) {
      setHeightfieldMaterial(world, hf, { friction: 0.3 + i * 0.01 }, [0, 0]);
    }
    expect(getHeightfield(world, hf)!.materials!).toHaveLength(3);

    // Painting all cells to the same material collapses the palette to 1 entry.
    for (const cell of [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ] as const) {
      setHeightfieldMaterial(world, hf, { friction: 0.9 }, cell);
    }
    expect(getHeightfield(world, hf)!.materials).toEqual([{ friction: 0.9 }]);
    expect(Array.from(getHeightfield(world, hf)!.materialIds!)).toEqual([0, 0, 0, 0]);

    // Whole-field override that makes distinct palette entries identical collapses the palette.
    const hfWhole = addHeightfield(
      world,
      body,
      [
        [0, 0, 0],
        [0, 0, 0],
      ],
      {
        materials: [{ friction: 0.2 }, { friction: 0.8 }],
        materialIds: [[0, 1]],
      }
    );
    setHeightfieldMaterial(world, hfWhole, { friction: 0.5 });
    expect(getHeightfield(world, hfWhole)!.materials).toEqual([{ friction: 0.5 }]);
    expect(Array.from(getHeightfield(world, hfWhole)!.materialIds!)).toEqual([0, 0]);

    // No-op empty patch on a heightfield without materials does not allocate a palette.
    const hfPlain = addHeightfield(world, body, [
      [0, 0, 0],
      [0, 0, 0],
    ]);
    setHeightfieldMaterial(world, hfPlain, {}, [0, 0]);
    expect(getHeightfield(world, hfPlain)!.materials).toBeUndefined();

    // Key-order independence and full MATERIAL_FIELDS sensitivity (including Infinity).
    setHeightfieldMaterial(world, hfPlain, { friction: 0.2 }, [0, 0]);
    setHeightfieldMaterial(world, hfPlain, { restitution: 0.5 }, [0, 0]);
    setHeightfieldMaterial(world, hfPlain, { restitution: 0.5 }, [0, 1]);
    setHeightfieldMaterial(world, hfPlain, { friction: 0.2 }, [0, 1]);
    expect(getHeightfield(world, hfPlain)!.materials).toEqual([
      { friction: 0.2, restitution: 0.5 },
    ]);

    setHeightfieldMaterial(world, hfPlain, { youngModulus: Infinity }, [0, 0]);
    expect(getHeightfield(world, hfPlain)!.materials!).toHaveLength(2);
    setHeightfieldMaterial(world, hfPlain, { youngModulus: Infinity }, [0, 1]);
    expect(getHeightfield(world, hfPlain)!.materials!).toHaveLength(1);
    setHeightfieldMaterial(world, hfPlain, { adhesion: 1.5, rollingFriction: 0.05 }, [0, 0]);
    expect(getHeightfield(world, hfPlain)!.materials!).toHaveLength(2);

    // 1-cell 2D heightfield + hole toggle + height edit + snapshot/restore & WASM parity.
    const world2 = createWorld({ dims: 2 });
    const g2 = addBody(world2, { type: 'static' });
    const hf2 = addHeightfield(world2, g2, [0, 0], { origin: [0, 0], spacing: 2 });
    for (let i = 0; i < 10; i++) {
      setHeightfieldMaterial(world2, hf2, { friction: 0.1 + i * 0.05 }, 0);
    }
    expect(getHeightfield(world2, hf2)!.materials!).toHaveLength(1);
    setHeightfieldHoles(world2, hf2, [true]);
    setHeightfieldHoles(world2, hf2, [false]);
    setHeightfieldHeights(world2, hf2, [0, 0.2]);
    expect(getCollider(world2, getHeightfieldColliders(world2, hf2)[0]!)!.friction).toBeCloseTo(
      0.55,
      12
    );
    const saved = snapshot(world2);
    const clone = createWorld({ dims: 2 });
    restore(clone, saved);
    expect(checksum(clone)).toBe(checksum(world2));
    const wasm = createWasmStepper();
    step(world2, 1 / 60);
    wasm(clone, 1 / 60);
    expect(checksum(clone)).toBe(checksum(world2));
  });
});
