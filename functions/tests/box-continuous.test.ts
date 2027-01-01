import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  step,
  createWasmStepper,
  replayBoxRecording,
  getPosition,
  getLinearVelocity,
  seekFrame,
  createWorld,
  addBody,
  addCollider,
  addJoint,
  addVoxelGrid,
  linkVoxelSurfaces,
  stepContinuous,
  checksum,
  type BoxContinuousImpact,
} from '../src/index';
import filters from './fixtures/filters.json';

const native = { continuousResponse: 'deferred', useContactDefaults: true } as const;
const steppers = [step, createWasmStepper()];
for (const dims of [2, 3] as const) {
  const load = (stem: string) =>
    readFileSync(new URL('./fixtures/' + stem + '.b' + dims + 'rec', import.meta.url));
  const bytes = load('ccd-callback');
  it(`keeps a solid ${dims}D voxel face when its linked neighbor is filtered out`, () => {
    const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    const positions = [false, true].map((linked) => {
      const w = createWorld({ dims, gravity: v(0, 0) });
      const left = addBody(w, { type: 'static', position: v(-1, 0) });
      const right = addBody(w, { type: 'static' });
      const ignored = addVoxelGrid(w, left, [v(0, 0)], v(1, 1, 1));
      const target = addVoxelGrid(w, right, [v(0, 0)], v(1, 1, 1));
      if (linked) linkVoxelSurfaces(w, ignored, target);
      const ball = addBody(w, {
        type: 'dynamic',
        position: v(-0.5, 0.5, 0.5),
        linearVelocity: v(50, 0),
      });
      const shape =
        dims === 2
          ? { type: 'circle' as const, radius: 0.1 }
          : { type: 'sphere' as const, radius: 0.1 };
      addCollider(w, ball, { shape, density: 1 });
      addJoint(w, {
        type: 'spring',
        bodyA: left,
        bodyB: ball,
        anchorA: v(0, 0),
        anchorB: v(0, 0),
        stiffness: 1,
        damping: 0,
        restLength: 0,
        collideConnected: false,
      });
      stepContinuous(w, 0.04, { mode: 'deferred' });
      return getPosition(w, ball)[0]!;
    });
    expect(positions[0]).toBeCloseTo(-0.095, 2);
    expect(positions[1]).toBeCloseTo(positions[0]!, 10);
  });
  it(`obeys Box${dims}D's subscribed sweep decision against a moving target`, () => {
    for (const advance of steppers)
      for (const allow of [false, true]) {
        const hits: BoxContinuousImpact[] = [];
        const r = replayBoxRecording(bytes, {
          ...native,
          advance,
          preContinuous: (hit) => {
            hits.push(hit);
            return allow;
          },
        });
        const ball = [...r.bodies.values()][1]!;
        expect(hits).toHaveLength(1);
        const hit = hits[0]!;
        expect(hit.shapeIdA).toBe(4294967297n);
        expect(hit.shapeIdB).toBe(8589934593n);
        expect(hit.duration).toBeCloseTo(0.02, 8);
        expect(hit.fraction).toBeCloseTo(0.5025, 7);
        expect(hit.normal[0]).toBeCloseTo(dims === 2 ? -1 : -0.99999994, 6);
        expect(hit.points[0]!.position[0]).toBeCloseTo(3.10249996, 7);
        expect(hit.points[0]!.position[1]).toBe(2.5);
        expect(hit.points[0]!.depth).toBeCloseTo(0.005, 8);
        expect(getPosition(r.world, ball)[0]).toBeCloseTo(allow ? 3.00500011 : 4, 6);
        expect(getLinearVelocity(r.world, ball)[0]).toBe(100);
        expect(r.world.steps).toBe(1);
      }
    const fallback = replayBoxRecording(bytes, { ...native, preSolve: () => false });
    expect(getPosition(fallback.world, [...fallback.bodies.values()][1]!)[0]).toBeCloseTo(
      dims === 3 ? 4 : 3.005,
      6
    );
    expect(() => replayBoxRecording(bytes, { ...native, preContinuous: () => 1 as never })).toThrow(
      'must return a boolean'
    );
    expect(() => replayBoxRecording(bytes, { continuousResponse: 'skip' as never })).toThrow(
      'continuous response'
    );
    expect(() => replayBoxRecording(bytes, { useContactDefaults: 1 as never })).toThrow(
      'useContactDefaults'
    );
  });
  it(`preserves the world witness when Box${dims}D immediate replay freezes the moving target`, () => {
    for (const advance of steppers) {
      const hits: BoxContinuousImpact[] = [];
      const r = replayBoxRecording(bytes, {
        advance,
        preContinuous: (hit) => {
          hits.push(hit);
          return false;
        },
      });
      expect(hits).toHaveLength(1);
      expect(hits[0]!.points[0]!.position[0]).toBeCloseTo(2.9 + 0.8 / 9, 7);
      expect(hits[0]!.fraction).toBeCloseTo(0.8 / 1.8, 7);
      expect(getPosition(r.world, [...r.bodies.values()][1]!)[0]).toBeCloseTo(4, 6);
    }
  });
  it(`matches Box${dims}D's four bullet switch frames with no sweep subscriptions`, () => {
    for (const advance of steppers) {
      const r = replayBoxRecording(load('bullet'), {
        ...native,
        advance,
        preContinuous: () => {
          throw Error('unsubscribed');
        },
      });
      const bullet = [...r.bodies.values()][1]!;
      for (const [i, x] of [-0.195, 1, 1, -0.195].entries()) {
        seekFrame(r.world, r.history, i + 1);
        expect(getPosition(r.world, bullet)[0]).toBeCloseTo(x, 6);
        expect(getLinearVelocity(r.world, bullet)[0]).toBe(100);
        expect(r.world.steps).toBe(i + 1);
      }
    }
  });
  it(`tracks Box${dims}D filtered bullets through impact, compression and recovery`, () => {
    for (const advance of steppers)
      for (const mode of ['withoutCallback', 'veto'] as const) {
        const r = replayBoxRecording(load('filters'), {
          ...native,
          advance,
          ...(mode === 'veto' && { customFilter: () => false }),
        });
        const h = r.shapes.get((16n << 32n) | 1n)!;
        const bullet = r.world.colliders.byHandle.get(h)!.body;
        for (const [i, ref] of filters[`Box${dims}D`][mode].entries()) {
          seekFrame(r.world, r.history, i + 1);
          expect(Math.abs(getPosition(r.world, bullet)[0]! - ref.x[6]!)).toBeLessThan(
            mode === 'veto' ? 2e-6 : 3.4e-7
          );
          expect(Math.abs(getLinearVelocity(r.world, bullet)[0]! - ref.vx[6]!)).toBeLessThan(6e-6);
          const types = r.pairEvents.filter((e) => e.frame === i + 1).map((e) => e.event.type);
          expect(
            ['contactBegin', 'contactEnd'].map((t) => types.filter((e) => e === t).length)
          ).toEqual(ref.contacts);
        }
      }
  });
  it(`keeps the later impact after a veto and rolls back thrown ${dims}D sweep hooks`, () => {
    for (const advance of steppers) {
      const v = (x: number) => [x, 0, 0].slice(0, dims);
      const w = createWorld({ dims, gravity: v(0) });
      const shape =
        dims === 2
          ? { type: 'circle' as const, radius: 0.1 }
          : { type: 'sphere' as const, radius: 0.1 };
      const projectile = addBody(w, { type: 'dynamic', position: v(-1), linearVelocity: v(100) });
      addCollider(w, projectile, { shape, density: 1 });
      for (const x of [0, 1])
        addCollider(w, addBody(w, { type: 'static', position: v(x) }), { shape, density: 1 });
      const before = checksum(w);
      expect(() =>
        stepContinuous(w, 0.03, {
          advance,
          preContinuous: () => {
            throw Error('refuse');
          },
        })
      ).toThrow('refuse');
      expect(checksum(w)).toBe(before);
      stepContinuous(w, 0.03, { advance, preContinuous: (hit) => hit.points[0]!.position[0] > 0 });
      expect(getPosition(w, projectile)[0]).toBeCloseTo(0.8, 6);
    }
  });
}

it('compares the Box2D safety factor over the recorded frame', () => {
  const bytes = readFileSync(new URL('./fixtures/safety.b2rec', import.meta.url));
  for (const advance of steppers) {
    const { world, history, bodies } = replayBoxRecording(bytes, { ...native, advance });
    const ball = [...bodies.values()][1]!;
    for (const [i, x] of [1, -0.195].entries()) {
      seekFrame(world, history, i + 1);
      expect(getPosition(world, ball)[0]).toBeCloseTo(x, 6);
      expect(getLinearVelocity(world, ball)[0]).toBe(100);
    }
  }
});
