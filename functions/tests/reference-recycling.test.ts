import { expect, it } from 'bun:test';
import captured from './fixtures/recycling.json';
import {
  addBody,
  addCollider,
  createWorld,
  createWasmStepper,
  step,
  findContacts,
  drainEvents,
  getPosition,
  setPosition,
  setLinearVelocity,
  getLinearVelocity,
  setRotation,
  setSensor,
  removeBody,
  snapshot,
  restore,
  checksum,
  getContactRecycleDistance,
  setContactRecycleDistance,
  isBodyContactRecyclingEnabled,
  setBodyContactRecycling,
  type StepProfile,
  type ContactManifold,
} from '../src/index';

function pair(dims: 2 | 3, speed = 0) {
  const vec = (x: number) => [x, 0, 0].slice(0, dims);
  const w = createWorld({
    dims,
    gravity: vec(0),
    solver: { contactRecycleDistance: 0.0035, sleeping: false },
  });
  const make = (x: number, v: number) => {
    const body = addBody(w, { type: 'dynamic', position: vec(x), linearVelocity: vec(v) });
    const collider = addCollider(w, body, {
      shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
      density: 1,
    });
    return { body, collider };
  };
  return { w, a: make(0, 0), b: make(1, speed) };
}

for (const dims of [2, 3] as const) {
  const fixture = dims === 2 ? captured.box2d : captured.box3d;
  it(`matches Box${dims}D ${fixture.version} moving-pair cache counts and position`, () => {
    for (const advance of [step, createWasmStepper()])
      for (const mode of ['reused', 'off', 'excluded'] as const) {
        const { w, b } = pair(dims, 0.144);
        if (mode === 'off') setContactRecycleDistance(w, 0);
        if (mode === 'excluded') setBodyContactRecycling(w, b.body, false);
        const reused: number[] = [];
        const depths: number[] = [];
        const events: string[] = [];
        for (const x of fixture.positions) {
          advance(w, 1 / 120, {
            filter(m) {
              depths.push(m.points[0]!.depth);
              return true;
            },
            profile(p) {
              reused.push(p.recycledManifolds);
            },
          });
          expect(Math.abs(getPosition(w, b.body)[0]! - x)).toBeLessThan(5e-7);
          events.push(...drainEvents(w).map((e) => e.type));
        }
        expect(reused).toEqual(fixture[mode]);
        expect(depths.length).toBe(12);
        depths.forEach((d, i) => expect(d).toBeCloseTo(-i * 0.0012, 11));
        expect(events).toEqual(['contactBegin', 'contactEnd']);
      }
  });
}

it('transports witnesses through common motion in 2D and 3D without drifting from the original pose', () => {
  for (const dims of [2, 3] as const) {
    const { w, a, b } = pair(dims);
    step(w, 0.01);
    const q = dims === 2 ? [Math.PI / 2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
    setPosition(w, a.body, [10, 3, 1].slice(0, dims));
    setPosition(w, b.body, [10, 4.001, 1].slice(0, dims));
    setRotation(w, a.body, q);
    setRotation(w, b.body, q);
    const actual: ContactManifold[] = [];
    const expected = findContacts(w, { margin: 0.02 })[0]!;
    step(w, 0.01, {
      filter(m) {
        actual.push(m);
        return true;
      },
      profile(p) {
        expect(p.recycledManifolds).toBe(1);
      },
    });
    const m = actual[0]!;
    m.normal.forEach((x, i) => expect(x).toBeCloseTo(expected.normal[i]!, 11));
    m.points[0]!.position.forEach((x, i) =>
      expect(x).toBeCloseTo(expected.points[0]!.position[i]!, 11)
    );
    expect(m.points[0]!.depth).toBeCloseTo(-0.001, 11);
    setPosition(w, b.body, [10, 4.004, 1].slice(0, dims));
    step(w, 0.01, {
      profile(p) {
        expect(p.recycledManifolds).toBe(0);
      },
    });
  }
});

it('rejects grazing slip and avoids interpolating sensor overlaps and large relative turns', () => {
  const { w, b } = pair(2);
  const history: number[] = [];
  const tick = () =>
    step(w, 0.01, {
      profile: (p: StepProfile) => {
        history.push(p.recycledManifolds);
      },
    });
  tick();
  setPosition(w, b.body, [1, 0.001]);
  tick();
  expect(drainEvents(w).map((e) => e.type)).toEqual(['contactBegin', 'contactEnd']);
  setSensor(w, b.collider, true);
  setPosition(w, b.body, [0.999, 0]);
  tick();
  expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorBegin']);
  setSensor(w, b.collider, false);
  setRotation(w, b.body, [Math.PI]);
  tick();
  expect(history).toEqual([0, 0, 0, 0]);
});

it('preserves opt-outs and reference transforms over snapshots, setters and handle reuse', () => {
  const { w, a, b } = pair(3);
  expect(getContactRecycleDistance(w)).toBe(0.0035);
  setContactRecycleDistance(w, 0.01);
  step(w, 0.01);
  setBodyContactRecycling(w, b.body, false);
  expect(w.solver.manifolds?.size).toBe(0);
  step(w, 0.01);
  const saved = snapshot(w);
  expect(isBodyContactRecyclingEnabled(w, a.body)).toBe(true);
  const replay = () => {
    expect(isBodyContactRecyclingEnabled(w, b.body)).toBe(false);
    setBodyContactRecycling(w, b.body, true);
    step(w, 0.01);
    setPosition(w, b.body, [1.006, 0, 0]);
    step(w, 0.01, {
      profile(p) {
        expect(p.recycledManifolds).toBe(1);
      },
    });
    return checksum(w);
  };
  const first = replay();
  restore(w, saved);
  expect(replay()).toEqual(first);
  expect(() => setContactRecycleDistance(w, -1)).toThrow();
  expect(() => setContactRecycleDistance(w, Infinity)).toThrow();
  expect(() => createWorld({ dims: 2, solver: { contactRecycleDistance: NaN } })).toThrow();
  expect(checksum(w)).toEqual(first);
  setBodyContactRecycling(w, b.body, false);
  removeBody(w, b.body);
  expect(() => isBodyContactRecyclingEnabled(w, b.body)).toThrow();
  const replacement = addBody(w, { type: 'dynamic' });
  expect(isBodyContactRecyclingEnabled(w, replacement)).toBe(true);
});

it('retests a long rotating collider even when its original witness stays close to the pivot', () => {
  for (const broadphase of ['sweep', 'tree'] as const)
    for (const dims of [2, 3] as const) {
      const vec = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
      const angle = (v: number) => (dims === 2 ? [v] : [Math.cos(v / 2), 0, 0, Math.sin(v / 2)]);
      const w = createWorld({
        dims,
        gravity: vec(0, 0),
        solver: { broadphase, contactRecycleDistance: 0.0035 },
      });
      const floor = addBody(w, { type: 'static' });
      const beam = addBody(w, {
        type: 'dynamic',
        mass: 1,
        inertia: dims === 2 ? [1] : [1, 1, 1],
        rotation: angle(0.01),
      });
      const type = dims === 2 ? 'rectangle' : 'box';
      addCollider(w, floor, {
        shape: { type, halfExtents: vec(20, 1, 2) },
        offset: vec(0, -1.01),
        density: 1,
      });
      addCollider(w, beam, {
        shape: { type, halfExtents: vec(5, 0.05, 0.5) },
        offset: vec(5, 0.05),
        density: 1,
        contributesMass: false,
      });
      step(w, 1 / 120);
      expect(drainEvents(w)).toHaveLength(0);
      setRotation(w, beam, angle(-0.01));
      const expected = findContacts(w, { margin: 0.02 });
      expect(expected[0]!.points[0]!.depth).toBeGreaterThan(0.08);
      step(w, 1 / 120, {
        filter(m) {
          expect(m).toEqual(expected[0]!);
          return true;
        },
        profile(p) {
          expect(p.recycledManifolds).toBe(0);
        },
      });
      expect(drainEvents(w).map((e) => e.type)).toEqual(['contactBegin']);
    }
});

it('does not send a false end event at grazing depth after a common rotation', () => {
  for (const dims of [2, 3] as const) {
    const { w, a, b } = pair(dims);
    step(w, 0.01);
    expect(drainEvents(w).map((e) => e.type)).toEqual(['contactBegin']);
    const angle = 0.03,
      q = dims === 2 ? [angle] : [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)];
    setRotation(w, a.body, q);
    setRotation(w, b.body, q);
    setPosition(w, b.body, [Math.cos(angle), Math.sin(angle), 0].slice(0, dims));
    step(w, 0.01);
    expect(drainEvents(w)).toHaveLength(0);
  }
});

it('rechecks a narrow face patch when moving sideways around a corner', () => {
  for (const dims of [2, 3] as const) {
    const vec = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    const w = createWorld({ dims, gravity: vec(0, 0), solver: { contactRecycleDistance: 0.0035 } });
    const a = addBody(w, { type: 'static' }),
      b = addBody(w, { type: 'dynamic', position: vec(1.9999, 2.0001) });
    for (const body of [a, b])
      addCollider(w, body, {
        shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: vec(1, 1, 1) },
        density: 1,
      });
    step(w, 1 / 120);
    setPosition(w, b, vec(2.0009, 1.9981));
    step(w, 1 / 120, {
      filter(m) {
        expect(m.points[0]!.depth).toBeCloseTo(-0.0009, 8);
        return true;
      },
      profile(p) {
        expect(p.recycledManifolds).toBe(0);
      },
    });
    expect(drainEvents(w)).toHaveLength(0);
  }
});

it('retests a compressed patch if an adjacent face can take over the contact normal', () => {
  for (const dims of [2, 3] as const) {
    const vec = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
    const w = createWorld({ dims, gravity: vec(0, 0), solver: { contactRecycleDistance: 0.0035 } });
    const a = addBody(w, { type: 'static' }),
      b = addBody(w, { type: 'dynamic', position: vec(1.9999, 1.99999) });
    for (const body of [a, b])
      addCollider(w, body, {
        shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: vec(1, 1, 1) },
        density: 1,
        friction: 0,
      });
    step(w, 1 / 120);
    setPosition(w, b, vec(1.9999, 1.99799));
    setLinearVelocity(w, b, vec(0, -2));
    step(w, 1 / 120, {
      profile(p) {
        expect(p.recycledManifolds).toBe(0);
      },
    });
    expect(getLinearVelocity(w, b)[1]).toBeCloseTo(-2, 10);
  }
});
