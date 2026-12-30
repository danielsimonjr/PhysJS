import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  replayBoxCommands,
  seekFrame,
  step,
  type BoxJointState,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const ordered = { constraintOrder: 'box' } as const;
const wasm = createWasmStepper();
const rows = readFileSync(new URL('./fixtures/loaded-axis.txt', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(' ').map(Number));

function error(a: readonly number[], b: readonly number[]) {
  return Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
}

for (const dims of [2, 3] as const) {
  const planar = dims === 2;
  const data = readFileSync(new URL('./fixtures/loaded-axis.b' + dims + 'rec', import.meta.url));
  const samples = rows.filter(([d]) => d === dims);
  it(`restores loaded Box${dims}D link, rail and pivot rows through drive and warm-start toggles`, () => {
    const initial = decodeBoxSnapshot(data, ordered);
    const before = checksum(initial.world);
    const ids = [...initial.joints.values()];
    const bodies = [...initial.bodies.values()];
    const cache = [...initial.jointState.values()].map((v) => v.axisImpulses!);
    expect(cache.map((x) => x.guide.length)).toEqual([0, 0, ...Array(4).fill(planar ? 2 : 5)]);
    // Both upper and lower stops are loaded under simultaneous motor,
    // spring and guide impulses. Spatial joint frames are rotated 0.69 rad.
    for (let i = 1; i < 6; i++) {
      const x = cache[i]!;
      expect(Math.abs(x.motor)).toBeGreaterThan(0.02);
      expect(Math.abs(x.spring)).toBeGreaterThan(0.01);
      expect(i < 4 ? x.lower : x.upper).toBeGreaterThan(0.1);
      expect(i < 4 ? x.upper : x.lower).toBe(0);
      expect(x.guide.every((v) => Math.abs(v) > 0.004)).toBe(true);
    }
    expect(samples).toHaveLength(42);
    const sums = [];
    for (const advance of [step, wasm]) {
      const full = replayBoxCommands(data, initial.world, { ...initial, advance });
      const { world, history, jointHistory } = full;
      sums.push(checksum(world));
      expect(world.steps).toBe(6);
      let frame = -1;
      for (const [, t, n, lane, mask, motor, fx, fy, fz, ...state] of samples) {
        if (t !== frame) {
          frame = t!;
          seekFrame(world, history, frame);
          const graph = world.solver.box2D ?? world.solver.box3D!;
          expect([...graph.colors.values()].reduce((s, i) => s | (1 << i), 0)).toBe(mask!);
          if (n === 2) expect(graph.history!.get(ids[0]!)!).toHaveLength(2);
          expect(world.solver.options?.warmStart !== false).toBe(frame !== 4);
        }
        const id = ids[lane!]!;
        const drive = getJointReaction(world, id, 'motor');
        const hinge = lane === 3 || lane === 5;
        expect(Math.abs((hinge ? drive.torque.at(-1)! : drive.force[0]!) - motor!)).toBeLessThan(
          3e-7
        );
        const force = getJointReaction(world, id).force;
        if (!planar && (lane === 2 || lane === 4)) {
          // The native getter places the axial force last and adds the
          // upper magnitude. Test its convention and physical X separately.
          const saved = [...jointHistory.get(frame)!.values()][lane]!;
          const x = saved.axisImpulses!;
          const inv = 100 * n!;
          const lo = x.spring + x.motor + x.lower;
          expect(Math.abs(force[0]! - (lo - x.upper) * inv)).toBeLessThan(0.00001);
          // The recorded native turn approximates the requested 0.69 rad.
          const qw = saved.values[3]!,
            qx = saved.values[4]!;
          const c = 1 - 2 * qx * qx,
            s = 2 * qw * qx,
            y = x.guide[1]!,
            z = lo + x.upper;
          expect(
            error(
              [x.guide[0]!, c * y - s * z, s * y + c * z].map((v) => inv * v),
              [fx!, fy!, fz!]
            )
          ).toBeLessThan(frame <= 1 ? 0.00003 : 0.28);
        } else expect(error(force, [fx!, fy!, fz!])).toBeLessThan(frame <= 1 ? 0.00003 : 0.28);
        for (let i = 0; i < 2; i++) {
          const b = bodies[3 * lane! + 1 + i]!;
          const target = state.slice(i * 9);
          expect(error(getPosition(world, b), target)).toBeLessThan(frame <= 1 ? 6e-7 : 0.00015);
          expect(error(getLinearVelocity(world, b), target.slice(3))).toBeLessThan(
            frame <= 1 ? 2e-7 : 0.004
          );
          expect(error(getAngularVelocity(world, b), target.slice(planar ? 8 : 6))).toBeLessThan(
            frame <= 1 ? 6e-7 : 0.016
          );
        }
      }
      // Disable a different channel in each lane. Restart with the opposite
      // backend before commands re-enable them.
      const at = [...jointHistory.get(2)!.values()].map((v) => v.axisImpulses!);
      expect([at[1]!.motor, at[2]!.spring, at[3]!.lower, at[4]!.upper, at[5]!.motor]).toEqual([
        0, 0, 0, 0, 0,
      ]);
      expect(Math.abs(at[2]!.lower)).toBeGreaterThan(0.1);
      seekFrame(world, history, 2);
      const resumed = replayBoxCommands(commandsAfterFrame(data, 2), world, {
        ...initial,
        jointState: structuredClone(jointHistory.get(2)!),
        advance: advance === step ? wasm : step,
      });
      expect(checksum(resumed.world)).toBe(sums.at(-1)!);
      expect(resumed.jointState).toEqual(full.jointState);
      expect(resumed.jointEvents).toEqual(
        full.jointEvents.filter((v) => v.frame > 2).map((v) => ({ ...v, frame: v.frame - 2 }))
      );
    }
    expect(checksum(initial.world)).toBe(before);
    expect(sums[0]).toEqual(sums[1]);
  }, 60000);

  it(`isolates the Box${dims}D startup error with older checkpoints lacking axis impulses`, () => {
    const initial = decodeBoxSnapshot(data, ordered);
    for (const opts of [{}, { weldSolver: 'box' }] as const)
      expect(
        [...decodeBoxSnapshot(data, opts).jointState.values()].every((x) => !x.axisImpulses)
      ).toBe(true);
    const jointState = new Map<bigint, BoxJointState>();
    for (const [id, { axisImpulses: _, ...v }] of initial.jointState) jointState.set(id, v);
    const { world, history } = replayBoxCommands(data, initial.world, { ...initial, jointState });
    seekFrame(world, history, 1);
    const bodies = [...initial.bodies.values()];
    const diff = samples
      .filter(([, t]) => t === 1)
      .map((row) => {
        const lane = row[3]!;
        return error(getLinearVelocity(world, bodies[3 * lane + 2]!), row.slice(21));
      });
    expect(Math.max(...diff)).toBeCloseTo(planar ? 0.160052 : 0.208995, 5);
    const legacy = replayBoxCommands(data, initial.world, {
      ...initial,
      constraintOrder: 'legacy',
    });
    expect([...legacy.jointState.values()].every((x) => !x.axisImpulses)).toBe(true);
  }, 60000);

  it(`rejects invalid Box${dims}D guide and stop data without changing caller state`, () => {
    const initial = decodeBoxSnapshot(data, ordered);
    const before = checksum(initial.world);
    const [id, s] = [...initial.jointState][2]!;
    const x = s.axisImpulses!;
    const bad = [
      { guide: [1] },
      { guide: x.guide.map(() => Infinity) },
      { spring: NaN },
      { motor: Infinity },
      { motor: Number.MAX_VALUE },
      { lower: -1 },
      { upper: -1 },
    ];
    for (const patch of bad) {
      const jointState = new Map(initial.jointState).set(id, {
        ...s,
        axisImpulses: { ...x, ...patch },
      });
      expect(() => replayBoxCommands(data, initial.world, { ...initial, jointState })).toThrow(
        'axis impulse'
      );
    }
    const damaged = Buffer.from(data);
    const sequence = Buffer.alloc((x.guide.length + 4) * 4);
    [...x.guide, x.spring, x.motor, x.lower, x.upper].forEach((v, i) =>
      sequence.writeFloatLE(v, 4 * i)
    );
    const start = damaged.indexOf(sequence);
    expect(start).toBeGreaterThan(0);
    damaged.writeFloatLE(-1, start + sequence.length - 8);
    expect(() => decodeBoxSnapshot(damaged, ordered)).toThrow('axis impulse');
    expect(checksum(initial.world)).toBe(before);
  });
}
