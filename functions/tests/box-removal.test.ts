import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  box2DContactHooks,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  drainEvents,
  findContacts,
  getJoint,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  isBodyEnabled,
  loadScenario,
  removeJoint,
  replayBoxCommands,
  replayBoxRecording,
  restoreScenario,
  seekFrame,
  serializeScenario,
  setJointCollideConnected,
  setLinearVelocity,
  setPosition,
  snapshotScenario,
  step,
  type World,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const data = (ext: string) => readFileSync(new URL('./fixtures/removal.' + ext, import.meta.url));
const native = data('txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(' ').map(Number));
const options = { constraintOrder: 'box', contactSubscriptions: 'creation' } as const;
const graph = (w: World) => (w.solver.box2D ?? w.solver.box3D)!;

for (const dims of [2, 3] as const) {
  const bytes = data('b' + dims + 'rec');
  it(
    'replays Box' + dims + 'D contact rediscovery and reused attachment slots',
    () => {
      const initial = decodeBoxSnapshot(bytes, options);
      const bodies = [...initial.bodies.values()];
      const hub = bodies.at(-2)!;
      const [older, newer] = [...initial.joints.values()].slice(-2).reverse();
      expect(isBodyEnabled(initial.world, hub)).toBe(false);
      expect(newer!).toBeLessThan(older!);
      const expected = native.filter((line) => line[0] === dims);
      expect(expected).toHaveLength(8);
      const sums = [];
      for (const advance of [step, wasm]) {
        const full = replayBoxCommands(bytes, initial.world, { ...initial, advance });
        const { world, history } = full;
        sums.push(checksum(world));
        for (const row of expected) {
          const frame = row[1]!;
          seekFrame(world, history, frame);
          const state = graph(world);
          const count = row[2]!;
          expect(full.contactHistory.get(frame)!.pairs).toHaveLength(count);
          expect(state.allocated!.pairs).toHaveLength(count);
          expect(world.joints.byHandle.size).toBe(row[8]!);
          expect(state.attachments!.get(hub)!.map(Number)).toEqual(row.slice(21, 23));
          for (const color of [0, 1])
            expect([...state.colors.values()].filter((c) => c === color)).toHaveLength(
              row[3 + color]!
            );
          if (frame) {
            const changes = full.pairEvents.filter((e) => e.frame === frame);
            for (const [k, kind] of ['contactBegin', 'contactEnd'].entries()) {
              const mask = changes
                .filter((e) => e.event.type === kind)
                .reduce((v, { event }) => v | (1 << ((event.colliderA - 1) / 2)), 0);
              expect(mask).toBe(row[5 + k]!);
            }
            const events = full.jointEvents.filter((e) => e.frame === frame);
            expect(events.map((e) => e.joint)).toEqual(row[7] ? [newer!, older!] : []);
            if (frame !== 5) {
              expect(state.colors.get('j' + newer)).toBe(0);
              expect(state.colors.get('j' + older)).toBe(1);
            }
          }
          for (let i = 0; i < 6; i++) {
            expect(+world.solver.touching.has(2 * i + 1 + ':' + (2 * i + 2))).toBe(row[9 + 2 * i]!);
            expect(getLinearVelocity(world, bodies[2 * i]!)[0]).toBeCloseTo(row[10 + 2 * i]!, 7);
          }
          for (const [i, h] of bodies.slice(-3).entries()) {
            expect(Math.abs(getPosition(world, h)[0]! - row[23 + 2 * i]!)).toBeLessThan(3.2e-7);
            expect(Math.abs(getLinearVelocity(world, h)[0]! - row[24 + 2 * i]!)).toBeLessThan(
              3.6e-6
            );
          }
          for (const [i, h] of [older!, newer!].entries())
            expect(Math.abs(getJointReaction(world, h).force[0]! - row[29 + i]!)).toBeLessThan(
              0.00031
            );
        }
        // Frame two still has suppressed pairs. At frame five, disabled
        // links are read at four times the previous inverse interval.
        const cut = advance === step ? 2 : 5;
        seekFrame(world, history, cut);
        const resumed = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
          ...initial,
          jointState: structuredClone(full.jointHistory.get(cut)!),
          contactState: structuredClone(full.contactHistory.get(cut)!),
          advance: advance === step ? wasm : step,
        });
        expect(checksum(resumed.world)).toBe(sums.at(-1)!);
        expect(resumed.pairEvents).toEqual(
          full.pairEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
        expect(resumed.jointEvents).toEqual(
          full.jointEvents.filter((e) => e.frame > cut).map((e) => ({ ...e, frame: e.frame - cut }))
        );
      }
      const minimal = replayBoxRecording(bytes, { constraintOrder: 'box' });
      expect(sums[0]).toBe(sums[1]!);
      expect(checksum(minimal.world)).toBe(sums[0]!);
      // Control: ignoring the stored order permutes the two active rows.
      const other = structuredClone(initial.world);
      delete graph(other).attachments;
      const wrong = replayBoxCommands(bytes, other, initial);
      seekFrame(wrong.world, wrong.history, 2);
      expect(getLinearVelocity(wrong.world, hub)[0]).toBeCloseTo(1.929028, 5);
      expect(expected[2]![26]).toBeCloseTo(1.209078, 5);
    },
    120000
  );

  it(
    'restores a waiting Box' +
      dims +
      'D pair in a scenario checkpoint and offers explicit rediscovery',
    () => {
      const format = dims === 3 ? 'yaml' : 'json';
      const other = dims === 3 ? 'json' : 'yaml';
      const source = readFileSync(
        new URL('../../examples/joint-removal.' + format, import.meta.url),
        'utf8'
      );
      const loaded = loadScenario(source, format);
      const scene = loadScenario(serializeScenario(loaded.scenario, other), other);
      expect(checksum(scene.world)).toBe(checksum(loaded.world));
      const w = scene.world;
      const hooks =
        dims === 2 ? box2DContactHooks(w) : box3DContactHooks(w, { orderedJoints: true });
      const link = scene.joints.get('exclusion')!;
      const right = scene.bodies.get('right')!;
      const v = (x: number) => (dims === 2 ? [x, 0] : [x, 0, 0]);
      step(w, 0.01, hooks);
      const immediate = structuredClone(w);
      setJointCollideConnected(immediate, link, true);
      removeJoint(immediate, link);
      step(immediate, 0.01, hooks);
      expect(immediate.solver.touching.size).toBe(1);
      removeJoint(w, link);
      expect(findContacts(w)).toHaveLength(1);
      const ordinary = structuredClone(w);
      step(ordinary, 0.01);
      expect(ordinary.solver.touching.size).toBe(1);
      setLinearVelocity(w, right, v(-1.3));
      step(w, 0.01, hooks);
      expect(graph(w).allocated!.deferred!.size).toBe(1);
      const copy = restoreScenario(snapshotScenario(scene)).world;
      expect(getJoint(copy, link)).toBeUndefined();
      for (let i = 2; i <= 5; i++) {
        step(w, 0.01, hooks);
        wasm(copy, 0.01, hooks);
        expect(checksum(copy)).toBe(checksum(w));
        expect(w.solver.touching.size).toBe(i === 5 ? 1 : 0);
      }
      expect(drainEvents(w).filter((e) => e.type === 'contactBegin')).toHaveLength(1);
      // Moving a proxy after the contact is made must not defer it again.
      setPosition(w, right, v(3));
      step(w, 0.01, hooks);
      expect(graph(w).allocated!.deferred).toBeUndefined();
    }
  );
}
