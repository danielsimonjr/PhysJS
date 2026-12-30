import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWorld,
  createWasmStepper,
  getCollider,
  getBodyChains,
  getChain,
  getChainMaterial,
  getMass,
  getPosition,
  inspectBoxRecording,
  raycast,
  replayBoxCommands,
  seekFrame,
  step,
} from '../src/index';

function capture(dims: 2 | 3) {
  return readFileSync(new URL('./fixtures/geometry.b' + dims + 'rec', import.meta.url));
}
const cases = [
  {
    dims: 2,
    rays: [
      [[0, 3], 2.6464467],
      [[3, 3], 6],
      [[30, 3], 2],
    ],
    mass: 4,
  },
  {
    dims: 3,
    rays: [
      [[0, 3, 0], 2.75],
      [[11.5, 3, 0.25], 2],
      [[20.5, 3, 0.25], 2.62500954],
      [[30, 3, 0], 2],
    ],
    mass: 12,
  },
] as const;
for (const { dims, rays, mass } of cases) {
  it(
    'plays native Box' +
      dims +
      'D geometry edits, ray distances and body trajectories with both steppers',
    () => {
      const fixture = capture(dims);
      const source = new Uint8Array(fixture.length + 13);
      source.set(fixture, 7);
      const bytes = source.subarray(7, -6);
      const info = inspectBoxRecording(bytes);
      expect(info.geometryKinds).toEqual(dims === 2 ? [] : [1, 2, 0]);
      expect(info.frames).toBe(2);
      const initial = createWorld({ dims, gravity: Array(dims).fill(0) });
      const down = [0, -1, 0].slice(0, dims);
      const checks: string[] = [];
      for (const advance of [step, createWasmStepper()]) {
        const { world, bodies, shapes, shapeParts, history } = replayBoxCommands(bytes, initial, {
          advance,
        });
        const box = [...bodies.values()][dims === 2 ? 2 : 3]!;
        expect(getMass(world, box)).toBeCloseTo(mass, 10);
        expect(Math.abs(getPosition(world, box)[0]! - 30.2000008)).toBeLessThan(1e-6);
        expect(shapes.size).toBe(dims === 2 ? 3 : 4);
        for (const [id, parts] of shapeParts) expect(shapes.get(id)).toBe(parts[0]);
        if (dims === 3) {
          expect([...shapeParts.values()].map((xs) => xs.length)).toEqual([1, 2, 1, 1]);
          expect(getMass(world, [...bodies.values()][4]!)).toBeCloseTo(6000, 10);
        }
        const removed = [10, 3, 0].slice(0, dims);
        expect(raycast(world, removed, down)).toBeUndefined();
        checks.push(checksum(world));
        seekFrame(world, history, 1);
        expect(Math.abs(getPosition(world, box)[0]! - 30.1000004)).toBeLessThan(1e-6);
        for (const [origin, distance] of rays)
          expect(raycast(world, origin, down)?.distance).toBeCloseTo(distance, 6);
        const temp = raycast(world, removed, down)!;
        expect(getCollider(world, temp.collider)!.friction).toBe(0.375);
        const boxHit = raycast(world, [30, 3, 0].slice(0, dims), down)!;
        expect(getCollider(world, boxHit.collider)!.restitution).toBe(0.625);
        if (dims === 2) {
          // PhysJS hits the exact rounded boundary. Box2D stops 5 mm further in.
          expect(temp.distance).toBeCloseTo(2.625, 10);
          expect(2.63000011 - temp.distance).toBeCloseTo(0.005, 6);
        } else {
          expect(raycast(world, [23, 3, 0.25], down)).toBeUndefined();
          const mesh = [...world.colliders.byHandle.values()].filter((c) => c.friction === 0.375);
          expect(mesh.length).toBe(12);
        }
      }
      expect(checks[0]).toBe(checks[1]);
    }
  );
}

it('bounds registry reads by each native blob and rejects unknown versions and malformed topology', () => {
  const data = capture(3);
  const at = Number(data.readBigUInt64LE(32));
  const mesh = at + 9;
  const grid = mesh + data.readUInt32LE(mesh - 4) + 5;
  const hull = grid + data.readUInt32LE(grid - 4) + 5;
  const initial = createWorld({ dims: 3 });
  const before = checksum(initial);
  for (const [offset, value] of [
    [at, 0x7fffffff],
    [mesh - 4, data.byteLength],
    [mesh, 0],
    [mesh + 60, 0],
    [mesh + 72, 0x7fffffff],
    [mesh + data.readUInt32LE(mesh + 68), 1000],
    [grid + 64, 1],
    [grid + 76, 1024],
    [hull + 100, 3],
    [hull + 108, 0xfffffffe],
  ] as const) {
    const bad = Buffer.from(data);
    bad.writeUInt32LE(value, offset);
    expect(() => replayBoxCommands(bad, initial)).toThrow();
    expect(checksum(initial)).toBe(before);
  }
});

it('imports shared Box3D compound hulls, scale, materials and child poses', () => {
  const data = readFileSync(new URL('./fixtures/compound.b3rec', import.meta.url));
  expect(inspectBoxRecording(data).geometryKinds).toEqual([3]);
  const { world, shapeParts } = replayBoxCommands(data, createWorld({ dims: 3 }));
  expect(shapeParts.size).toBe(1);
  expect([...shapeParts.values()][0]).toHaveLength(16);
  const heights = [0.2165062428, 0.5, 1, 0.6123723984, 1.25];
  const friction = [0.125, 0.25, 0.25, 0.25, 0.5];
  for (const [i, y] of heights.entries()) {
    const hit = raycast(world, [4 * i, 3, 0.125], [0, -1, 0])!;
    expect(Math.abs(hit.point[1]! - y)).toBeLessThan(2e-7);
    expect(getCollider(world, hit.collider)!.friction).toBe(friction[i]!);
  }
  const narrow = Buffer.from(data);
  narrow[8] = 4;
  expect(() => replayBoxCommands(narrow, createWorld({ dims: 3 }))).toThrow('64-bit');
  const blob = Number(data.readBigUInt64LE(32)) + 9;
  const hull = blob + data.readUInt32LE(blob + 112);
  for (const offset of [hull + 28, hull + 32, blob + 96, blob + 140]) {
    const bad = Buffer.from(data);
    bad.writeInt32LE(-1, offset);
    expect(() => replayBoxCommands(bad, world)).toThrow();
  }
});

it('persists the selected Box2D corner policy through chain creation, material edits and seeks', () => {
  const bytes = readFileSync(new URL('./fixtures/chain.b2rec', import.meta.url));
  for (const cornerPolicy of ['box2d', 'unique'] as const) {
    const { world, history, chains, bodies } = replayBoxCommands(bytes, createWorld({ dims: 2 }), {
      cornerPolicy,
    });
    const open = [...chains.values()][0]!;
    expect(getChain(world, open)?.cornerPolicy).toBe(cornerPolicy);
    seekFrame(world, history, 1);
    const handles = getBodyChains(world, [...bodies.values()][0]!);
    expect(handles).toHaveLength(2);
    for (const handle of handles) expect(getChain(world, handle)?.cornerPolicy).toBe(cornerPolicy);
  }
  expect(() =>
    replayBoxCommands(bytes, createWorld({ dims: 2 }), { cornerPolicy: 'all' as 'unique' })
  ).toThrow('corner policy');
});

it('replays native open and closed chains, material edits and destruction across seeks', () => {
  const bytes = readFileSync(new URL('./fixtures/chain.b2rec', import.meta.url));
  const initial = createWorld({ dims: 2 });
  const { world, history, chains, bodies } = replayBoxCommands(bytes, initial);
  expect(chains.size).toBe(1);
  const open = [...chains.values()][0]!;
  const body = [...bodies.values()][0]!;
  expect(getChain(world, open)).toMatchObject({
    closed: false,
    ghostBefore: [4, 0],
    ghostAfter: [-4, 0],
  });
  expect(getChainMaterial(world, open, 0).friction).toBe(0.25);
  expect(getChainMaterial(world, open, 1).friction).toBe(0.875);
  expect(getBodyChains(world, body)).toEqual([open]);
  seekFrame(world, history, 1);
  const loop = getBodyChains(world, body).find((h) => h !== open)!;
  expect(getChain(world, loop)?.closed).toBe(true);
  expect(getChainMaterial(world, open, 1).friction).toBe(0.5);
  expect(getChainMaterial(world, loop, 2).friction).toBe(0.25);
  seekFrame(world, history, 2);
  for (let i = 0; i < 3; i++) expect(getChainMaterial(world, loop, i).friction).toBe(0.5);
  seekFrame(world, history, 3);
  expect(getChain(world, loop)).toBeUndefined();
});

it('retains mirrored mesh winding, per-face and per-cell materials and single overrides', () => {
  const source = readFileSync(new URL('./fixtures/materials.b3rec', import.meta.url));
  const { world } = replayBoxCommands(source, createWorld({ dims: 3 }));
  // Native ray material IDs are 25,75,25,75,25 for friction 0.25 and 0.75.
  const samples = [
    [-0.5, 0.25, 0.25],
    [-1.5, 0.75, 0.75],
    [0.5, 0.25, 0.25],
    [1.5, 0.25, 0.75],
    [4, 0, 0.25],
  ] as const;
  for (const [x, z, expected] of samples) {
    const hit = raycast(world, [x, 2, z], [0, -1, 0])!;
    expect(hit.normal[1]).toBeCloseTo(1, 10);
    const collider = getCollider(world, hit.collider)!;
    expect(collider.friction).toBe(expected);
    if (collider.shape.type === 'triangle') {
      const [a, b, c] = collider.shape.vertices;
      expect((b[2]! - a[2]!) * (c[0]! - a[0]!) - (b[0]! - a[0]!) * (c[2]! - a[2]!)).toBeGreaterThan(
        0
      );
    }
  }
});
