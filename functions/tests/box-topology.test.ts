import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  addJoint,
  box2DContactHooks,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  decodeBoxSnapshot,
  drainEvents,
  findContacts,
  getJoint,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  removeJoint,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  setBodyEnabled,
  setColliderEnabled,
  setJointCollideConnected,
  setLinearVelocity,
  setPosition,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';
import { makeSpatial } from './fixtures/box3d-substeps';

const wasm = createWasmStepper();
const data = (ext: string) => readFileSync(new URL('./fixtures/topology.' + ext, import.meta.url));
const native = data('txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));
const ordered = { constraintOrder: 'box' } as const;
const withEvents = { ...ordered, contactSubscriptions: 'creation' } as const;

for (const dims of [2, 3] as const) {
  const bytes = data('b' + dims + 'rec');
  it(
    'matches Box' + dims + 'D joint activation, allocated contacts and same-frame transitions',
    () => {
      const initial = decodeBoxSnapshot(bytes, withEvents);
      const bodies = [...initial.bodies.values()];
      const links = [...initial.joints.values()].slice(0, 2);
      const rows = native.filter((r) => r[0] === dims);
      expect(rows).toHaveLength(10);
      const source = checksum(initial.world);
      let digest: string | undefined;
      for (const advance of [step, wasm]) {
        const full = replayBoxCommands(bytes, initial.world, { ...initial, advance });
        const { world, history } = full;
        digest ??= checksum(world);
        expect(checksum(world)).toBe(digest);
        for (const row of rows) {
          const frame = row[1]!;
          seekFrame(world, history, frame);
          const graph = world.solver.box2D ?? world.solver.box3D!;
          expect(full.contactHistory.get(frame)!.pairs).toHaveLength(row[2]!);
          if (dims === 3) expect(world.solver.box3D!.allocated!.pairs).toHaveLength(row[2]!);
          for (const color of [0, 1])
            expect([...graph.colors.values()].filter((c) => c === color)).toHaveLength(
              row[3 + color]!
            );
          if (frame) {
            const reports = full.pairEvents.filter((e) => e.frame === frame);
            for (const [index, kind] of ['contactBegin', 'contactEnd'].entries()) {
              const changes = reports.filter((r) => r.event.type === kind);
              const mask = changes.reduce((v, r) => v | (1 << ((r.event.colliderA - 1) / 2)), 0);
              expect(mask).toBe(row[5 + index]!);
              if (index)
                for (const c of changes)
                  expect(c.retained).toBe(frame === 2 && c.event.colliderA === 1);
            }
            const joints = full.jointEvents.filter((e) => e.frame === frame);
            expect(joints.map((e) => e.joint)).toEqual(links.filter((_, i) => row[7]! & (1 << i)));
          }
          expect(world.joints.byHandle.size).toBe(row[8]!);
          for (let i = 0; i < 5; i++) {
            expect(+world.solver.touching.has(2 * i + 1 + ':' + (2 * i + 2))).toBe(row[9 + 2 * i]!);
            expect(getLinearVelocity(world, bodies[2 * i]!)[0]!).toBeCloseTo(row[10 + 2 * i]!, 7);
          }
          for (const [i, h] of bodies.slice(-3).entries()) {
            expect(Math.abs(getPosition(world, h)[0]! - row[19 + 2 * i]!)).toBeLessThan(6e-7);
            expect(Math.abs(getLinearVelocity(world, h)[0]! - row[20 + 2 * i]!)).toBeLessThan(
              2.5e-6
            );
          }
          for (const [i, h] of links.entries())
            expect(Math.abs(getJointReaction(world, h).force[0]! - row[25 + i]!)).toBeLessThan(
              0.00014
            );
        }
        // Restart with either a dormant contact or two disabled links. Keep
        // the new filter bindings and their edited switches alongside the world.
        const cut = advance === step ? 2 : 3;
        seekFrame(world, history, cut);
        restore(world, snapshot(world));
        const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
          ...initial,
          contactState: structuredClone(full.contactHistory.get(cut)!),
          jointState: structuredClone(full.jointHistory.get(cut)!),
          advance: advance === step ? wasm : step,
        });
        expect(checksum(resumed.world)).toBe(digest);
        expect(resumed.pairEvents).toEqual(
          full.pairEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        expect(resumed.jointEvents).toEqual(
          full.jointEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
      }
      // Creation-time reporting is independent of physical pair persistence.
      const tracked = replayBoxRecording(bytes, ordered);
      expect(checksum(tracked.world)).toBe(digest!);
      expect(tracked.contactHistory.size).toBe(0);
      seekFrame(tracked.world, tracked.history, 2);
      expect(getLinearVelocity(tracked.world, bodies[2]!)[0]).toBeCloseTo(dims === 3 ? -1.5 : 0, 9);
      expect(checksum(initial.world)).toBe(source);
    },
    60000
  );

  it(
    'applies live Box' + dims + 'D connection edits and reinserts only fully enabled joints',
    () => {
      const v = (x: number) => (dims === 2 ? [x, 0] : [x, 0, 0]);
      const world = createWorld({ dims, gravity: v(0) });
      const ball = (x: number) => addBody(world, { type: 'dynamic', mass: 1, position: v(x) });
      const a = ball(0),
        b = ball(1),
        c = ball(2);
      const shape =
        dims === 2
          ? { type: 'circle' as const, radius: 0.5 }
          : { type: 'sphere' as const, radius: 0.5 };
      addCollider(world, a, { shape, density: 1 });
      addCollider(world, b, { shape, density: 1 });
      const hooks =
        dims === 2 ? box2DContactHooks(world) : box3DContactHooks(world, { orderedJoints: true });
      const queue = () =>
        drainEvents(world)
          .map((e) => e.type)
          .filter((e) => e === 'contactBegin' || e === 'contactEnd');
      step(world, 0.01, hooks);
      expect(queue()).toEqual(['contactBegin']);
      const descriptor = { type: 'filter' as const, bodyA: a, bodyB: b, anchorA: v(0) };
      const first = addJoint(world, descriptor);
      const second = addJoint(world, { ...descriptor, bodyB: c });
      expect(findContacts(world)).toEqual([]);
      setJointCollideConnected(world, first, false);
      step(world, 0.01, hooks);
      expect(queue()).toEqual(dims === 2 ? ['contactEnd'] : []);
      setJointCollideConnected(world, first, true);
      expect(getJoint(world, first)!.collideConnected).toBe(true);
      step(world, 0.01, hooks);
      expect(queue()).toEqual(dims === 2 ? ['contactBegin'] : []);
      setJointCollideConnected(world, first, false);
      setJointCollideConnected(world, first, true);
      expect(world.solver.cache.size).toBe(0);
      step(world, 0.01, hooks);
      expect(queue()).toEqual(['contactEnd', 'contactBegin']);
      setBodyEnabled(world, a, false);
      setBodyEnabled(world, a, true);
      restore(world, snapshot(world));
      step(world, 0.01, hooks);
      const colors = () => (world.solver.box2D ?? world.solver.box3D)!.colors;
      expect(colors().get('j' + second)).toBe(0);
      expect(colors().get('j' + first)).toBe(1);
      expect(queue()).toEqual(['contactEnd', 'contactBegin']);
      setBodyEnabled(world, b, false);
      setBodyEnabled(world, a, false);
      setBodyEnabled(world, a, true);
      step(world, 0.01, hooks);
      expect([...colors().keys()]).toEqual(['j' + second]);
      setBodyEnabled(world, b, true);
      step(world, 0.01, hooks);
      expect(colors().get('j' + first)).toBe(1);
      const prior = checksum(world);
      expect(() => setJointCollideConnected(world, first, 1 as never)).toThrow();
      expect(checksum(world)).toBe(prior);
      removeJoint(world, first);
      expect(() => setJointCollideConnected(world, first, true)).toThrow();
    }
  );
}

for (const broadphase of ['sweep', 'tree'] as const) {
  it('keeps only allocated spatial pairs across a contact gap with ' + broadphase, () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase } });
    const bodyA = addBody(world, { type: 'dynamic', mass: 1 });
    const bodyB = addBody(world, { type: 'dynamic', mass: 1, position: [1.06, 0, 0] });
    const shape = { type: 'sphere' as const, radius: 0.5 };
    addCollider(world, bodyA, { shape, density: 1 });
    const h = addCollider(world, bodyB, { shape, density: 1 });
    const hooks = box3DContactHooks(world, { orderedJoints: true, substeps: 4 });
    step(world, 0.01, hooks);
    expect(world.solver.box3D!.allocated!.pairs).toHaveLength(1);
    expect(world.solver.touching.size).toBe(0);
    const descriptor = { type: 'filter' as const, bodyA, bodyB, anchorA: [0, 0, 0] };
    const link = addJoint(world, descriptor);
    setPosition(world, bodyB, [1, 0, 0]);
    setLinearVelocity(world, bodyB, [-3, 0, 0]);
    for (const mode of ['stored', 'ordinary', 'shape', 'policy', 'gap', 'body']) {
      const w = structuredClone(world);
      if (mode === 'shape') {
        setColliderEnabled(w, h, false);
        setColliderEnabled(w, h, true);
      }
      if (mode === 'body') {
        setBodyEnabled(w, bodyB, false);
        setBodyEnabled(w, bodyB, true);
      }
      if (mode === 'policy') {
        setJointCollideConnected(w, link, true);
        setJointCollideConnected(w, link, false);
      }
      if (mode === 'gap') {
        setPosition(w, bodyB, [2, 0, 0]);
        step(w, 0.01, hooks);
        setPosition(w, bodyB, [1, 0, 0]);
      }
      wasm(w, 0.01, mode === 'ordinary' ? undefined : hooks);
      expect(getLinearVelocity(w, bodyA)[0]).toBeCloseTo(mode === 'stored' ? -1.5 : 0, 9);
      if (mode === 'ordinary') expect(w.solver.box3D).toBeUndefined();
    }
    // The direct setter also works with the ordinary solver, including a
    // second excluding joint between the same bodies.
    const blocker = addJoint(world, descriptor);
    setJointCollideConnected(world, link, true);
    expect(findContacts(world)).toEqual([]);
    setJointCollideConnected(world, blocker, true);
    expect(findContacts(world)).toHaveLength(1);
  });
}

it('retires the entire grouped mesh contact on a connected policy change', () => {
  const { world, meshes, bodies } = makeSpatial(9);
  const bodyA = bodies[0]!,
    bodyB = bodies[1]!;
  const hooks = box3DContactHooks(world, { orderedJoints: true, meshes, movingSupports: true });
  setPosition(world, bodyA, [-0.25, 0.25, 0]);
  step(world, 0.01, hooks);
  expect(world.solver.box3D!.meshPairs!.size).toBe(1);
  const link = addJoint(world, { type: 'filter', bodyA, bodyB, anchorA: [0, 0, 0] });
  setJointCollideConnected(world, link, true);
  setJointCollideConnected(world, link, false);
  expect(world.solver.box3D!.meshPairs!.size).toBe(0);
  expect(world.solver.box3D!.colors.size).toBe(0);
  expect(world.solver.box3D!.allocated!.pairs).toHaveLength(0);
  step(world, 0.01, hooks);
  expect([...world.solver.box3D!.colors.keys()]).toEqual(['j' + link]);
  // Switching back to separate triangle colliders starts a fresh group.
  removeJoint(world, link);
  step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
  step(world, 0.01, hooks);
  expect(world.solver.box3D!.allocated!.pairs).toHaveLength(1);
});
