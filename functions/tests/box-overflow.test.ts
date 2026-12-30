import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  box2DJointEvents,
  box3DJointEvents,
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  replayBoxCommands,
  seekFrame,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const data = (ext: string) => readFileSync(new URL('./fixtures/overflow.' + ext, import.meta.url));
const native = data('txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));

for (const dims of [2, 3] as const)
  it(
    'follows the serial Box' +
      dims +
      'D joint overflow list through removal, reuse and reactivation',
    () => {
      const bytes = data('b' + dims + 'rec');
      const initial = decodeBoxSnapshot(bytes, { constraintOrder: 'box' });
      const all = [...initial.bodies.values()];
      const bodies = [all[0]!, ...all.slice(-5)];
      const samples = native.filter(([d]) => d === dims);
      expect(samples).toHaveLength(8);
      let result: string | undefined;
      for (const advance of [step, wasm]) {
        const full = replayBoxCommands(bytes, initial.world, { ...initial, advance });
        const { world, history } = full;
        result ??= checksum(world);
        expect(checksum(world)).toBe(result);
        for (const row of samples) {
          const t = row[1]!;
          seekFrame(world, history, t);
          const graph = world.solver.box2D ?? world.solver.box3D!;
          const ids = new Map(
            [...full.jointHistory.get(t)!].map(([id, b]) => [Number(id >> 32n), b.handle] as const)
          );
          expect(world.joints.byHandle.size).toBe(row[2]!);
          expect(graph.overflowJoints).toHaveLength(row[3]!);
          expect(graph.overflowJoints!.map(Number)).toEqual(
            t < 2
              ? [24, 21, 22, 23]
              : t === 2
                ? [23, 21, 22]
                : t === 3
                  ? [23, 21, 22, 25]
                  : t === 4
                    ? [23, 25, 22, 21]
                    : [4, 3, 2, 1]
          );
          const slots = row.slice(5, 10);
          const reports = full.jointEvents.filter((e) => e.frame === t);
          const mask = reports.reduce(
            (m, e) => m | (1 << slots.indexOf(Number(e.jointId >> 32n))),
            0
          );
          expect(mask).toBe(row[4]!);
          // The physical rows transmit force in overflow. The native serial
          // loops omit threshold reporting until these links return to a
          // regular colour. Direct event inspection still sees the loads.
          if (t === 1) {
            const limits = new Map(
              slots.filter(Boolean).map((s) => [ids.get(s)!, { forceThreshold: 20 }] as const)
            );
            const loads =
              dims === 2 ? box2DJointEvents(world, limits) : box3DJointEvents(world, limits);
            expect(loads.length).toBeGreaterThan(0);
            expect(reports).toHaveLength(0);
          }
          for (const [i, h] of bodies.entries()) {
            expect(Math.abs(getPosition(world, h)[0]! - row[10 + 2 * i]!)).toBeLessThan(1.9e-6);
            expect(Math.abs(getLinearVelocity(world, h)[0]! - row[11 + 2 * i]!)).toBeLessThan(
              8.6e-6
            );
          }
          for (const [k, s] of slots.entries())
            if (s)
              expect(
                Math.abs(getJointReaction(world, ids.get(s)!).force[0]! - row[22 + k]!)
              ).toBeLessThan(0.003);
        }
        // The fourth joint now occupies an old slot with a new generation.
        seekFrame(world, history, 3);
        const resumed = replayBoxCommands(commandsAfterFrame(bytes, 3), world, {
          ...initial,
          jointState: structuredClone(full.jointHistory.get(3)!),
          advance: advance === step ? wasm : step,
        });
        expect(checksum(resumed.world)).toBe(result);
        expect(resumed.jointEvents).toEqual(
          full.jointEvents.filter((e) => e.frame > 3).map((e) => ({ ...e, frame: e.frame - 3 }))
        );
      }
    },
    120000
  );
