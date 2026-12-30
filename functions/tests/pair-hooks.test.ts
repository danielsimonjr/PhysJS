import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  ActiveHooks as Hooks,
  SolverFlags,
  createWorld,
  addBody,
  addCollider,
  getLinearVelocity,
  step,
  createWasmStepper,
  stepContinuous,
  setActiveHooks,
  setBodySolverOptions,
  setSensor,
  setColliderShape,
  getCollider,
  drainEvents,
  checksum,
  snapshot,
  restore,
  createScenario,
  serializeScenario,
  loadScenario,
  restoreScenario,
  snapshotScenario,
  type StepHooks,
} from '../src/index';

const samples = readFileSync(new URL('./fixtures/rapier-hooks.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(',').map(Number));
function pair(dims: 2 | 3, maskA: number, maskB: number, sensor = false, scene = 0, tree = false) {
  const v = (x: number, y = 0) => (dims === 2 ? [x, y] : [x, y, 0]);
  const world = createWorld({
    dims,
    gravity: v(0),
    solver: { ...(tree && { broadphase: 'tree' as const }), recycleContacts: true },
  });
  const left = addBody(world, { type: 'static' });
  const right = addBody(world, {
    type: 'dynamic',
    position: scene === 1 ? v(0.8, 0.8) : scene === 5 ? v(-2) : v(0.999),
    linearVelocity: v(scene === 5 ? 200 : -1),
  });
  const shape = { type: dims === 2 ? ('circle' as const) : ('sphere' as const), radius: 0.5 };
  const obstacle = { membership: 0, filter: 0 };
  const properties = { density: 1, shape, ...(scene === 4 && { activeCollisionTypes: 0 }) };
  const a = addCollider(world, left, { ...properties, sensor, activeHooks: maskA });
  const b = addCollider(world, right, {
    ...properties,
    activeHooks: maskB,
    ...(scene === 2 && { collisionGroups: obstacle }),
    ...(scene === 3 && { solverGroups: obstacle }),
  });
  return { world, left, right, a, b };
}

for (const dims of [2, 3] as const)
  it('matches Rapier pair filtering, events and response in ' + dims + 'D', () => {
    const records = samples.filter((r) => r[0] === dims);
    expect(records).toHaveLength(400);
    let peak = 0;
    for (const advance of [step, createWasmStepper({ simd: 'off' }), createWasmStepper()]) {
      for (const r of records) {
        const sensor = !!r[1],
          decision = r[4]!;
        const { world, left, right, a, b } = pair(
          dims,
          r[2]!,
          r[3]!,
          sensor,
          r[5]!,
          advance !== step
        );
        let contacts = 0,
          intersections = 0;
        function check(handles: number[]) {
          expect(handles).toEqual(handles[0] === a ? [a, b, left, right] : [b, a, right, left]);
        }
        advance(world, 0.01, {
          filterContactPair(...args) {
            check(args);
            contacts++;
            return decision === -1
              ? null
              : decision === 0
                ? SolverFlags.EMPTY
                : SolverFlags.COMPUTE_IMPULSE;
          },
          filterIntersectionPair(...args) {
            check(args);
            intersections++;
            return !!decision;
          },
        });
        const starts = drainEvents(world).filter(
          (e) => e.type === (sensor ? 'sensorBegin' : 'contactBegin')
        );
        expect([contacts, intersections, starts.length, world.solver.touching.size]).toEqual(
          r.slice(6, 10)
        );
        const speed = getLinearVelocity(world, right)[0]!;
        peak = Math.max(peak, Math.abs(speed - r[10]!));
      }
    }
    expect(peak).toBeLessThan(1e-6);
  });

it('reconsiders recycled pairs before both narrowphase and material hooks', () => {
  const { world, a, b, right } = pair(2, Hooks.ALL, Hooks.ALL);
  let decision: 0 | 1 | null = 0;
  const calls: string[] = [];
  const hooks: StepHooks = {
    filterContactPair() {
      calls.push('pair');
      return decision;
    },
    filterIntersectionPair() {
      calls.push('sensor');
      return true;
    },
    filter() {
      calls.push('manifold');
      return true;
    },
    preSolve() {
      calls.push('material');
    },
    postSolve() {
      calls.push('result');
    },
  };
  setBodySolverOptions(world, right, { additionalSolverIterations: 3 });
  function frame() {
    calls.length = 0;
    step(world, 0.001, hooks);
    return drainEvents(world).map((e) => e.type);
  }
  expect(frame()).toEqual(['contactBegin']);
  expect(calls).toEqual(['pair', 'manifold']);
  expect(getLinearVelocity(world, right)[0]).toBe(-1);
  decision = null;
  expect(frame()).toEqual(['contactEnd']);
  expect(calls).toEqual(['pair']);
  setSensor(world, b, true);
  expect(frame()).toEqual(['sensorBegin']);
  expect(calls).toEqual(['sensor', 'manifold']);
  setSensor(world, b, false);
  decision = 1;
  expect(frame()).toEqual(['sensorEnd', 'contactBegin']);
  expect(calls.slice(0, 3)).toEqual(['pair', 'manifold', 'material']);
  expect(calls.filter((x) => x === 'pair')).toHaveLength(1);
  expect(calls).toContain('result');
  setActiveHooks(world, b, undefined);
  setColliderShape(world, a, { type: 'circle', radius: 0.55 });
  expect(getCollider(world, a)!.activeHooks).toBe(Hooks.ALL);
  expect(getCollider(world, b)!.activeHooks).toBeUndefined();
});

it('checks the hook on a reused manifold and falls back to normal response when omitted', () => {
  const { world, a, b } = pair(2, Hooks.FILTER_CONTACT_PAIRS, 0);
  const saved = snapshot(world);
  for (let i = 0; i < 2; i++) {
    restore(world, saved);
    let seen = 0;
    step(world, 0.001, {
      filterContactPair() {
        seen++;
        return SolverFlags.EMPTY;
      },
    });
    expect(world.solver.manifolds?.size).toBe(1);
    expect(world.solver.cache.size).toBe(0);
    step(world, 0.001, {
      filterContactPair() {
        seen++;
        return null;
      },
    });
    expect(seen).toBe(2);
    expect(world.solver.manifolds?.size).toBe(0);
    step(world, 0.001);
    expect(world.solver.cache.size).toBe(1);
    expect(getCollider(world, a)!.activeHooks).toBe(1);
    expect(getCollider(world, b)!.activeHooks).toBe(0);
  }
});

it('keeps invalid masks and callback failures transactional', () => {
  const { world, a, left } = pair(3, Hooks.ALL, 0);
  const initial = checksum(world);
  for (const x of [-1, 4, NaN, 1.5, 2 ** 32]) {
    expect(() => setActiveHooks(world, a, x)).toThrow('activeHooks');
    expect(() =>
      addCollider(world, left, { shape: { type: 'sphere', radius: 1 }, activeHooks: x, density: 1 })
    ).toThrow('activeHooks');
  }
  for (const bad of [false, 2, undefined, {}, Promise.resolve(1)]) {
    expect(() => step(world, 0.01, { filterContactPair: () => bad as never })).toThrow(
      'filterContactPair'
    );
  }
  expect(() =>
    step(world, 0.01, {
      filterContactPair() {
        throw Error('stop');
      },
    })
  ).toThrow('stop');
  expect(checksum(world)).toBe(initial);
  setSensor(world, a, true);
  const before = checksum(world);
  expect(() => step(world, 0.01, { filterIntersectionPair: () => null as never })).toThrow(
    'filterIntersectionPair'
  );
  expect(checksum(world)).toBe(before);
});

it('uses the same admission predicate throughout swept retries', () => {
  for (const dims of [2, 3] as const)
    for (const decision of [null, 0, 1] as const) {
      const { world, right } = pair(dims, Hooks.ALL, 0, false, 5);
      let calls = 0;
      const n = stepContinuous(world, 0.02, {
        filterContactPair() {
          calls++;
          return decision;
        },
      });
      expect(calls).toBeGreaterThan(0);
      if (decision === 1) {
        expect(n).toBeGreaterThan(1);
        expect(getLinearVelocity(world, right)[0]!).toBeLessThan(1);
      } else {
        expect(n).toBe(1);
        expect(getLinearVelocity(world, right)[0]).toBe(200);
      }
    }
});

it('persists numeric subscriptions in text and checkpoint scenarios', () => {
  const scene = createScenario({
    version: 1,
    world: { dims: 2, gravity: [0, 0] },
    assets: [
      {
        id: 'disk',
        body: { type: 'dynamic' },
        colliders: [{ density: 1, shape: { type: 'circle', radius: 0.5 }, activeHooks: Hooks.ALL }],
      },
    ],
    instances: [
      { id: 'first', asset: 'disk' },
      { id: 'second', asset: 'disk', position: [0.9, 0] },
    ],
  });
  for (const format of ['json', 'yaml'] as const) {
    const copy = restoreScenario(
      snapshotScenario(loadScenario(serializeScenario(scene.scenario, format), format))
    );
    expect(checksum(copy.world)).toBe(checksum(scene.world));
    let calls = 0;
    step(copy.world, 0.01, {
      filterContactPair() {
        calls++;
        return null;
      },
    });
    expect(calls).toBe(1);
    expect(drainEvents(copy.world)).toEqual([]);
  }
});
