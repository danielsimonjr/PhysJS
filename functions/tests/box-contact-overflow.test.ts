import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  inspectBoxRecording,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const data = (ext: string) => readFileSync(new URL('./fixtures/crowded' + ext, import.meta.url));
const options = {
  constraintOrder: 'box',
  contactSubscriptions: 'creation',
  reportContactImpulses: true,
} as const;
// Physical spoke indices, not PhysJS handles or native contact slots.
// Slot IDs ascend as 2, 0, 3, 1. The solver starts after a swap-removal.
const order = [
  '1032',
  '1032',
  '123',
  '1230',
  '103',
  '1032',
  '1023',
  '302',
  '3201',
  '3201',
  '1',
  '1203',
  '320',
  '3201',
];

for (const dims of [2, 3] as const) {
  for (const bounce of [false, true]) {
    const label = bounce ? '-bounce' : '';
    const bytes = data(label + '.b' + dims + 'rec');
    const samples = data(label + '.txt')
      .toString()
      .trim()
      .split('\n')
      .slice(1)
      .map((s) => s.split(' ').map(Number))
      .filter(([n]) => n === dims);
    it(
      'replays Box' + dims + 'D mixed serial contacts with restitution ' + (bounce ? 0.5 : 0),
      () => {
        expect(samples).toHaveLength(bounce ? 14 : 17);
        const initial = decodeBoxSnapshot(bytes, options);
        const all = [...initial.bodies.values()];
        const bodies = [all[0]!, ...all.slice(-5)];
        const rod = [...initial.joints.values()].at(-1)!;
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const full = replayBoxCommands(bytes, initial.world, { ...initial, ...options, advance });
          const { world, history, contactImpulseHistory } = full;
          digest ??= checksum(world);
          expect(checksum(world)).toBe(digest);
          expect(contactImpulseHistory.size).toBe(samples.length - 1);
          expect(contactImpulseHistory.has(0)).toBe(false);
          for (const row of samples) {
            const t = row[1]!;
            seekFrame(world, history, t);
            const graph = world.solver.box2D ?? world.solver.box3D!;
            expect(graph.allocated!.pairs).toHaveLength(row[2]!);
            expect([...graph.colors.values()].filter((c) => c === 23)).toHaveLength(row[3]!);
            const reports = contactImpulseHistory.get(t);
            if (t) {
              const events = full.pairEvents.filter((e) => e.frame === t);
              expect(events.filter((e) => e.event.type === 'contactBegin')).toHaveLength(row[4]!);
              expect(events.filter((e) => e.event.type === 'contactEnd')).toHaveLength(row[5]!);
              expect(reports!).toHaveLength(row[3]! - 1);
            }
            // Rebuilding every proxy at once can produce a different native
            // tree traversal and assign different slots on the two engines.
            const rebuild = t >= 14;
            if (!rebuild) {
              expect(graph.overflowContacts).toEqual(
                [...order[t]!].map((c) => 'c1,' + (23 + Number(c)))
              );
              expect(graph.overflowJoints).toEqual([rod]);
            }
            for (const [i, h] of bodies.entries()) {
              expect(Math.abs(getPosition(world, h)[0]! - row[6 + 2 * i]!)).toBeLessThan(
                rebuild ? 0.0027 : 1.3e-7
              );
              expect(Math.abs(getLinearVelocity(world, h)[0]! - row[7 + 2 * i]!)).toBeLessThan(
                rebuild ? (dims === 2 ? 0.47 : 0.19) : 3.4e-6
              );
            }
            expect(Math.abs(getJointReaction(world, rod).force[0]! - row[18]!)).toBeLessThan(
              rebuild ? 5.5 : 0.0008
            );
            for (let k = 0; k < 4; k++) {
              const slot = row[19 + 3 * k]!;
              const impulse = reports?.find((p) => p.colliderB === 23 + k);
              if (t) expect(!!impulse).toBe(!!slot);
              if (!slot) continue;
              if (!rebuild) {
                const pair = graph.allocated!.pairs.find((p) => p.colliderB === 23 + k)!;
                expect(pair.slot! + 1).toBe(slot);
              }
              const normal = row[20 + 3 * k]!,
                total = row[21 + 3 * k]!;
              const cached = world.solver.cache.get('1:' + (23 + k))![0]!.normal;
              expect(Math.abs(cached - normal)).toBeLessThan(rebuild ? 0.028 : 6e-6);
              if (!impulse) continue;
              expect(Number(impulse.colliderA)).toBe(1);
              expect(impulse.normalImpulse).toBe(cached);
              expect(Math.abs(impulse.totalNormalImpulse - total)).toBeLessThan(
                rebuild ? 0.37 : 3.2e-6
              );
              const sign = k === 0 || k === 3 ? 1 : -1;
              expect(impulse.normal[0]).toBe(sign);
              expect(impulse.position[0]).toBeCloseTo(0.5 * sign, 6);
              // Each spoke has unit density, radius 0.5 and just one load.
              // Its measured momentum change isolates the physical impulse.
              const mass = Math.PI / (dims === 2 ? 4 : 6);
              const transferred = mass * (sign * row[11 + 2 * k]! + 0.8 * (k + 1));
              expect(Math.abs(impulse.transferredNormalImpulse - transferred)).toBeLessThan(
                rebuild ? 0.37 : 3e-6
              );
              if (dims === 2)
                expect(impulse.totalNormalImpulse).toBe(impulse.transferredNormalImpulse);
              else if (t === 1 && k === 0)
                expect(impulse.totalNormalImpulse).toBeGreaterThan(
                  impulse.transferredNormalImpulse
                );
            }
          }
          // The cut retains three separated contacts, or one free slot.
          const cut = advance === step ? 10 : 12;
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          const restart = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...options,
            jointState: structuredClone(full.jointHistory.get(cut)!),
            contactState: structuredClone(full.contactHistory.get(cut)!),
            advance: advance === step ? wasm : step,
          });
          expect(checksum(restart.world)).toBe(digest);
          for (const [i, points] of restart.contactImpulseHistory)
            expect(points).toEqual(contactImpulseHistory.get(i + cut)!);
        }
        if (!bounce) {
          const quiet = replayBoxRecording(bytes, { constraintOrder: 'box' });
          expect(quiet.contactImpulseHistory.size).toBe(0);
          expect(checksum(quiet.world)).toBe(digest!);
        } else {
          const limited = replayBoxRecording(bytes, { ...options, capacity: 2 });
          expect([...limited.contactImpulseHistory.keys()]).toEqual([12, 13]);
          expect(checksum(limited.world)).toBe(digest!);
        }
      },
      120000
    );
  }
  it('rejects inconsistent Box' + dims + 'D overflow entries and unsupported diagnostics', () => {
    const bytes = data('.b' + dims + 'rec');
    expect(() => replayBoxRecording(bytes, { reportContactImpulses: true })).toThrow(
      /ordered Box replay/
    );
    expect(() =>
      replayBoxRecording(bytes, { ...options, reportContactImpulses: 1 as never })
    ).toThrow(/boolean/);
    // Last colour holds four contact simulations followed by a joint
    // in the planar image, or four final scalar specs in the spatial one.
    const end = (dims === 2 ? 32 : 48) + inspectBoxRecording(bytes).snapshotBytes;
    const at = end - (dims === 2 ? 4 * 200 + 4 + 252 : 4 * 12);
    expect(bytes.readInt32LE(at - 4)).toBe(4);
    expect(bytes.readInt32LE(at)).toBe(3);
    bytes.writeInt32LE(0, at);
    expect(() => decodeBoxSnapshot(bytes, options)).toThrow(/contact/);
  });
}
