import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  step,
  createWorld,
  addBody,
  addCollider,
  triangleMesh,
  chain2d,
  getRotation,
  setRotation,
  setPosition,
  createWasmStepper,
  replayBoxRecording,
  getBoxBodyPose,
  getLinearVelocity,
  type BoxContinuousImpact,
} from '../src/index';
import { deferredSweeps } from '../src/box-continuous';
import reference from './fixtures/ccd-recovery.json';

// One 20 ms frame. Native [origin Y, vy] pairs and
// [target index, projectile index, X, Y, nx, ny] callbacks, in metres.
const start = [
  0.15, 0.35, 0.35, 0.025, 0.15, 0.6, 0.196, 0.15, -0.15, 0.04, 0.15, 0.18, 0.15, 0.008,
];
const id = (index: number) => (BigInt(index) << 32n) | 1n;
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];

function radius(dims: number, lane: number) {
  if (lane === 5) return undefined; // Positive-time full-size impact.
  if (lane === 11) return dims === 2 ? ((0.4 * Math.SQRT2) / 3 + 0.05) / 4 : 0.155;
  const extent = lane === 9 ? 0.06 : lane === 13 ? 0.0135 : 0.2;
  return dims === 2 ? extent / 4 : extent / 2 + 0.005;
}

for (const dims of [2, 3] as const) {
  const bytes = readFileSync(new URL('./fixtures/ccd-recovery.b' + dims + 'rec', import.meta.url));
  const native = reference[`Box${dims}D`];
  for (const mode of ['allow', 'veto'] as const)
    it(`replays Box${dims}D zero-time CCD with a native ${mode} callback`, () => {
      for (const advance of steppers) {
        const hits: BoxContinuousImpact[] = [];
        const r = replayBoxRecording(bytes, {
          advance,
          continuousResponse: 'deferred',
          useContactDefaults: true,
          // The two static Box3D lanes suppress initial discrete pairs in the
          // native filter. Keep only the subsequent sweep in both worlds.
          preSolve: () => false,
          preContinuous(hit) {
            hits.push(hit);
            return mode === 'allow';
          },
        });
        expect(hits).toHaveLength(native.hits.length);
        const bodies = [...r.bodies.values()];
        expect(bodies).toHaveLength(start.length * 2);
        for (const [lane, [y, vy]] of native[mode].entries()) {
          const body = bodies[2 * lane + 1]!;
          const pose = getBoxBodyPose(r.world, body, r.bodyFrames);
          expect(Math.abs(pose.position[1]! - y!)).toBeLessThan(1e-7);
          expect(getLinearVelocity(r.world, body)[1]).toBe(vy!);
        }
        for (const [a, b, x, y, nx, ny] of native.hits) {
          const hit = hits.find((item) => item.shapeIdB === id(b!))!;
          expect(hit.shapeIdA).toBe(id(a!));
          const lane = Math.round(x! / 10);
          const [stop, vy] = native.allow[lane]!;
          expect(hit.fraction).toBeCloseTo((stop! - start[lane]!) / (0.02 * vy!), 6);
          expect(hit.normal[0]).toBeCloseTo(nx!, 6);
          expect(hit.normal[1]).toBeCloseTo(ny!, 6);
          expect(hit.points[0]!.position[0]).toBeCloseTo(x!, 5);
          expect(hit.points[0]!.position[1]).toBeCloseTo(y!, 6);
          const reduced = radius(dims, lane);
          if (reduced === undefined) expect(hit.recoveryRadius).toBeUndefined();
          else expect(hit.recoveryRadius).toBeCloseTo(reduced, 7);
          expect(hit.points[0]!.depth).toBeCloseTo(
            dims === 2 && lane === 13 ? -0.001625 : 0.005,
            7
          );
        }
        if (dims === 3) {
          const compounds = [...r.filterHistory.get(1)!.values()].filter((f) => f.compound);
          expect(compounds).toHaveLength(12);
          expect(compounds.every((f) => f.shapeId === id(24))).toBe(true);
        }
      }
    });
}

// Isolate geometric clipping by supplying the poses on either side of the frame.
function lane(dims: 2 | 3, sensor: boolean, offset: number, start = 0.15) {
  const vector = (x: number, y: number) => [x, y, 0].slice(0, dims);
  const world = createWorld({ dims, gravity: vector(0, 0) });
  const shape =
    dims === 2
      ? { type: 'circle' as const, radius: 0.2 }
      : { type: 'sphere' as const, radius: 0.2 };
  const floor =
    dims === 2
      ? chain2d(
          [
            [4, 0],
            [-4, 0],
          ],
          { oneSided: true }
        )[0]!
      : triangleMesh(
          [
            [-6, 0, -3],
            [0, 0, 6],
            [6, 0, -3],
          ],
          [0, 1, 2]
        )[0]!;
  const target = addCollider(world, addBody(world, { type: 'static' }), { ...floor, sensor });
  const body = addBody(world, { type: 'dynamic', position: vector(0, start) });
  const shot = addCollider(world, body, {
    shape,
    offset: vector(offset, 0),
    density: 1,
    contributesMass: false,
  });
  const hits: number[] = [];
  const finish = deferredSweeps(
    world,
    0.02,
    new Map(),
    () => true,
    (hit) => {
      hits.push(hit.fraction);
      return true;
    },
    { wantsSensor: () => true }
  );
  return { world, body, finish, hits, target, shot, vector };
}

for (const dims of [2, 3] as const) {
  it(`keeps the ${dims}D reduced core on its rotating body about an offset pivot`, () => {
    const { world, body, finish, hits } = lane(dims, false, 1);
    setRotation(world, body, dims === 2 ? [-0.5] : [Math.cos(0.25), 0, 0, -Math.sin(0.25)]);
    expect(finish()).toEqual([]);
    const angle = Math.asin(0.15 - (dims === 2 ? 0.045 : 0.1));
    expect(hits).toHaveLength(1);
    // Invert the normalized linear blend in planar or quaternion space.
    const k = dims === 2 ? 1 : 2;
    const t = Math.sin(angle / k) / (Math.sin(angle / k) + Math.sin((0.5 - angle) / k));
    expect(hits[0]).toBeCloseTo(t, 7);
    expect(getRotation(world, body)[0]).toBeCloseTo(dims === 2 ? -angle : Math.cos(angle / 2), 7);
  });
  it(`keeps ${dims}D sensor crossings separate from solid clipping during recovery`, () => {
    const { world, body, finish, hits, shot, target, vector } = lane(dims, true, 0);
    setPosition(world, body, vector(0, -0.25));
    expect(finish()).toEqual([[shot, target]]);
    expect(hits).toHaveLength(0);
    const deep = lane(dims, true, 0, 0.025);
    setPosition(deep.world, deep.body, vector(0, -0.4));
    // Box2D accepts the original fraction zero. A Box3D triangle needs
    // a strictly positive impact from either the original or reduced proxy.
    expect(deep.finish()).toEqual(dims === 2 ? [[deep.shot, deep.target]] : []);
  });
}

it('retains compound CCD identity from a Box3D snapshot until replacement by a primitive', () => {
  const bytes = readFileSync(new URL('./fixtures/moving-palette.b3rec', import.meta.url));
  const r = replayBoxRecording(bytes);
  const flags = (frame: number) =>
    [...r.filterHistory.get(frame)!.values()].map((entry) => entry.compound);
  expect(flags(0)).toEqual([true, true]);
  expect(flags(2)).toEqual([true, true]);
  expect(flags(3)).toEqual([undefined]);
});
