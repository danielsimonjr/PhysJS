import { readFileSync } from 'node:fs';
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  createParallelStepper,
  createWorld,
  createWasmStepper,
  decodeBoxSnapshot,
  getLinearVelocity,
  getPosition,
  raycast,
  replayBoxCommands,
  replayBoxRecording,
  runPhysicsJob,
  seekFrame,
  setAxisLocks,
  step,
  type BoxMixCallback,
  type SolverWorker,
  type StepHooks,
} from '../src/index';
import measured from './fixtures/moving-surface.json';

const initialId = 0xfedcba9876543210n,
  sliderId = 0x8000000000000099n,
  low = 0xffffffffn,
  high = 0xffffffffffffffffn;
const frictionCallback: BoxMixCallback = (a, ia, b, ib) =>
  ia === low || ib === low ? 0.0625 : (a + b) / 2;
const restitutionCallback: BoxMixCallback = (a, ia, b, ib) =>
  ia === low || ib === low ? 0.25 : ia === high || ib === high ? 0.75 : a + b;
const wasm = createWasmStepper();

for (const d of [2, 3] as const) {
  const bytes = readFileSync(new URL('./fixtures/moving-surface.b' + d + 'rec', import.meta.url));
  for (const kind of ['mixed', 'defaults'] as const) {
    it('matches Box' + d + 'D moving material captures (' + kind + ')', () => {
      for (const advance of [step, wasm]) {
        const out = replayBoxRecording(bytes, {
          advance,
          ...(kind === 'mixed' && { frictionCallback, restitutionCallback }),
        });
        for (const row of measured[d][kind]) {
          const frame = row[0]!;
          seekFrame(out.world, out.history, frame);
          const handle = [...out.surfaceHistory.get(frame)!.keys()][1]!;
          const body = out.world.colliders.byHandle.get(handle)!.body;
          const [x, y] = getPosition(out.world, body);
          const [vx, vy, vz = 0] = getLinearVelocity(out.world, body);
          expect(Math.abs(x! - row[1]!)).toBeLessThan(2e-8);
          expect(Math.abs(y! - row[2]!)).toBeLessThan(2e-8);
          for (const [i, v] of [vx, vy, vz].entries())
            expect(Math.abs(v! - row[i + 3]!)).toBeLessThan(1.3e-7);
        }
      }
    });
  }

  it('binds Box' + d + 'D surface IDs and motion to the lifetime of the shape', () => {
    const image = decodeBoxSnapshot(bytes);
    const [ground, surface] = [...image.surfaces][0]!;
    expect(surface).toEqual({
      userMaterialId: initialId,
      ...(d === 2 ? { tangentSpeed: 0.25 } : { tangentVelocity: [0, 0, 0.5] }),
    });
    const out = replayBoxCommands(bytes, image.world, image);
    const history = [...out.surfaceHistory.values()];
    expect(history.map((m) => m.get(ground)!.userMaterialId)).toEqual([
      initialId,
      initialId,
      low,
      high,
      0n,
      0n,
      0n,
    ]);
    expect(history.map((m) => m.size)).toEqual(
      d === 2 ? [1, 4, 4, 4, 2, 2, 1] : [1, 2, 2, 2, 2, 2, 1]
    );
    const old = [...history[1]!.keys()][1]!;
    expect(history[4]!.get(old)!.userMaterialId).toBe(sliderId);
    expect(history[5]!.has(old)).toBe(false);
    expect(out.surfaces.size).toBe(1);
    expect(out.surfaces.get(ground)?.userMaterialId).toBe(0n);
    expect(image.surfaces.get(ground)?.userMaterialId).toBe(initialId);
    expect([...replayBoxRecording(bytes, { capacity: 2 }).surfaceHistory.keys()]).toEqual([5, 6]);
    if (d === 2) {
      const edges = (frame: number) =>
        [...history[frame]!.values()].slice(2).map((s) => [s.userMaterialId, s.tangentSpeed]);
      expect(edges(1)).toEqual([
        [11n, 2],
        [12n, -2],
      ]);
      expect(edges(2)).toEqual([
        [11n, 2],
        [11n, 2],
      ]);
      expect(edges(3)).toEqual([
        [12n, -2],
        [12n, -2],
      ]);
      expect(edges(4)).toEqual([]);
    } else {
      const ids = [initialId, low, high, 0n, 0n];
      expect(out.queries.map((q) => q.native.hits[0]!.userMaterialId)).toEqual(ids);
      expect(out.queries.map((q) => q.evaluated.hits[0]!.userMaterialId)).toEqual(ids);
    }
  });

  it(
    'validates Box' + d + 'D callbacks, bindings and encoded motion without editing the source',
    () => {
      const image = decodeBoxSnapshot(bytes);
      const before = checksum(image.world),
        ground = [...image.surfaces.keys()][0]!;
      expect(() =>
        replayBoxCommands(bytes, image.world, { ...image, frictionCallback: () => -0.1 })
      ).toThrow(/0x80 at byte .*friction/);
      expect(() =>
        replayBoxCommands(bytes, image.world, { ...image, restitutionCallback: () => 1.1 })
      ).toThrow(/0x80 at byte .*restitution/);
      expect(() =>
        replayBoxCommands(bytes, image.world, {
          ...image,
          surfaces: new Map([[ground, { userMaterialId: 1n << 64n }]]),
        })
      ).toThrow(/invalid native/);
      expect(() =>
        replayBoxCommands(bytes, image.world, {
          ...image,
          surfaces: new Map([
            [
              ground,
              {
                userMaterialId: 1n,
                ...(d === 2 ? { tangentVelocity: [1, 2, 3] } : { tangentSpeed: 0 }),
              },
            ],
          ]),
        })
      ).toThrow(/surface/);
      expect(checksum(image.world)).toBe(before);
      const bad = Uint8Array.from(bytes),
        view = new DataView(bad.buffer);
      let at = (d === 2 ? 32 : 48) + Number(view.getBigUint64(24, true));
      const opcode = d === 2 ? 0x54 : 0x53;
      while (view.getUint8(at) !== opcode) at += 4 + (view.getUint32(at, true) >>> 8);
      view.setFloat32(at + 4 + 8 + 12, Infinity, true);
      expect(() => replayBoxRecording(bad)).toThrow(
        'Box opcode 0x' + opcode.toString(16) + ' at byte ' + at + ': non-finite value'
      );
    }
  );
}

it('uses the live Box3D mesh and grid palette with full material IDs', () => {
  const source = readFileSync(new URL('./fixtures/materials.b3rec', import.meta.url));
  const { world, surfaces } = replayBoxRecording(source);
  const ids = [
    [-0.5, 0.25],
    [-1.5, 0.75],
    [0.5, 0.25],
    [1.5, 0.25],
    [4, 0],
  ].map(([x, z]) => {
    const h = raycast(world, [x!, 2, z!], [0, -1, 0])!.collider;
    return surfaces.get(h)!.userMaterialId;
  });
  expect(ids).toEqual([25n, 75n, 25n, 75n, 25n]);
});

it('restores Box3D compound edits over the blob and changes only slot zero on replay', () => {
  const bytes = readFileSync(new URL('./fixtures/moving-palette.b3rec', import.meta.url));
  const out = replayBoxRecording(bytes);
  const expected = [500n, 101n, 600n, 101n, 600n, undefined];
  expect(out.queries.map((q) => q.native.hits[0]?.userMaterialId)).toEqual(expected);
  expect(out.queries.map((q) => q.evaluated.hits[0]?.userMaterialId)).toEqual(expected);
  const slots = (frame: number) =>
    [...out.surfaceHistory.get(frame)!.values()].map((s) => [
      s.userMaterialId,
      s.tangentVelocity![2],
    ]);
  expect(slots(0)).toEqual([
    [500n, 5],
    [101n, 2],
  ]);
  expect(slots(2)).toEqual([
    [600n, 6],
    [101n, 2],
  ]);
  expect(slots(3)).toEqual([[600n, 6]]);
  seekFrame(out.world, out.history, 2);
  expect(
    [...out.surfaceHistory.get(2)!.keys()].map((h) => out.world.colliders.byHandle.get(h)!.friction)
  ).toEqual([0.75, 0.25]);
});

it('adds world tangent targets to local conveyors and preserves post-motion friction across workers', async () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const bodies = [0, 4].map((x) => {
    const ground = addBody(w, { type: 'static', position: [x, 0] });
    const ball = addBody(w, { type: 'dynamic', position: [x, 1], linearVelocity: [0, -2] });
    const common = { density: 1, shape: { type: 'circle' as const, radius: 0.5 }, friction: 1 };
    addCollider(w, ground, { ...common, surfaceVelocity: [0.25, 0] });
    addCollider(w, ball, common);
    setAxisLocks(w, ball, { rotation: [true] });
    return ball;
  });
  const hooks: StepHooks = {
    preSolve: (m) => ({ relativeSurfaceVelocity: [0.125 * m.normal[1]!, 2] }),
    contactResponse: {
      frictionAfterMotion: true,
      hertz: 30,
      dampingRatio: 10,
      maxSpeed: 3,
      propagate: false,
      restitutionIterations: 2,
    },
  };
  const make = (): SolverWorker => {
    const listeners = new Set<(e: { data: unknown }) => void>();
    return {
      postMessage(job) {
        const data = runPhysicsJob(structuredClone(job));
        for (const receive of listeners) receive({ data });
      },
      addEventListener(_type, fn) {
        listeners.add(fn);
      },
      removeEventListener(_type, fn) {
        listeners.delete(fn);
      },
    };
  };
  const original = checksum(w);
  const trial = createParallelStepper([make(), make()]);
  await expect(
    trial(w, 0.01, { preSolve: () => ({ relativeSurfaceVelocity: [NaN, 1] }) })
  ).rejects.toThrow();
  expect(checksum(w)).toBe(original);
  for (const simd of [false, true]) {
    const parallel = structuredClone(w),
      serial = structuredClone(w);
    const advance = createParallelStepper([make(), make()], { wasm: simd });
    const report = await advance(parallel, 0.01, hooks);
    expect(report.jobs).toBe(2);
    (simd ? wasm : step)(serial, 0.01, hooks);
    expect(checksum(parallel)).toBe(checksum(serial));
    for (const [i, b] of bodies.entries()) {
      expect(getLinearVelocity(serial, b)[0]).toBeCloseTo(0.375, 12);
      expect(getPosition(serial, b)[0]).toBe(i * 4);
    }
  }
});
