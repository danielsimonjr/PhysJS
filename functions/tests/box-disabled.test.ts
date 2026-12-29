import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getBodyType,
  getCollider,
  getJoint,
  getLinearVelocity,
  getPosition,
  inspectBoxRecording,
  isBodyEnabled,
  isSleeping,
  pointQuery,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import native from './fixtures/disabled.json';

for (const dims of [2, 3] as const) {
  const planar = dims === 2;
  const bytes = readFileSync(new URL(`./fixtures/disabled.b${dims}rec`, import.meta.url));
  const header = planar ? 32 : 48;
  const { operations, snapshotBytes } = inspectBoxRecording(bytes);
  const disable = planar ? 0x36 : 0x34;
  const prefix = `Box${dims}D disabled bodies`;
  // First native world, no recycled IDs, first generation.
  const id = (index: number) => (BigInt(index + 1) << 32n) | 1n;

  it(
    prefix + ' restore a dormant weld and retain shape bindings, pending force and body types',
    () => {
      const { world: w, bodies, joints, shapes } = decodeBoxSnapshot(bytes);
      expect([...bodies.keys()]).toEqual([0, 1, 2, 3].map(id));
      const anchor = bodies.get(id(0))!;
      const follower = bodies.get(id(1))!;
      const ball = bodies.get(id(2))!;
      const platform = bodies.get(id(3))!;
      expect([anchor, follower, ball, platform].map((b) => getBodyType(w, b))).toEqual([
        'static',
        'dynamic',
        'dynamic',
        'kinematic-velocity',
      ]);
      expect([anchor, follower, ball, platform].map((b) => isBodyEnabled(w, b))).toEqual([
        false,
        true,
        false,
        false,
      ]);
      expect(isSleeping(w, ball)).toBe(false);
      expect(getJoint(w, joints.get(id(0))!)).toMatchObject({ bodyA: anchor, bodyB: follower });
      expect(getCollider(w, shapes.get(id(1))!)?.body).toBe(ball);
      expect(pointQuery(w, getPosition(w, ball))).toEqual([]);
      expect(pointQuery(w, getPosition(w, follower))).toEqual([shapes.get(id(0))!]);
      expect(w.bodies.fields.force[6]).toBe(8);
      expect(getLinearVelocity(w, ball)[0]).toBe(0);
      expect(getLinearVelocity(w, platform)[0]).toBe(0);
    }
  );

  it(
    prefix + ' match six native frames of enable, disable, ignored loads and weld reactivation',
    () => {
      expect(operations.get(disable)).toBe(6);
      expect(operations.get(disable + 1)).toBe(11);
      const reference = planar ? native.Box2D : native.Box3D;
      const runs = [];
      for (const advance of [step, createWasmStepper()]) {
        const {
          world: w,
          bodies,
          shapes,
          joints,
          history,
        } = replayBoxRecording(bytes, { advance });
        expect(bodies.size).toBe(5);
        expect(history.frames).toHaveLength(7);
        const ball = bodies.get(id(2))!;
        const created = bodies.get(id(4))!;
        for (const [i, samples] of reference.entries()) {
          seekFrame(w, history, i + 1);
          expect(getJoint(w, joints.get(id(0))!)).toBeDefined();
          for (const [j, sample] of samples.entries()) {
            // Native samples are [enabled, position X, velocity X, angular velocity Z].
            const b = bodies.get(id(j))!;
            expect(isBodyEnabled(w, b)).toBe(Boolean(sample[0]));
            const dx = Math.abs(getPosition(w, b)[0]! - sample[1]!);
            const dv = Math.abs(getLinearVelocity(w, b)[0]! - sample[2]!);
            // Native relaxation and PhysJS position bias differ on the welded follower.
            expect(dx).toBeLessThan(j === 1 ? (planar ? 0.00122 : 0.00183) : 1.2e-6);
            expect(dv).toBeLessThan(j === 1 ? (planar ? 0.0122 : 0.0183) : 2e-7);
            expect(getAngularVelocity(w, b)[planar ? 0 : 2]!).toBeCloseTo(sample[3]!, 7);
          }
          for (const [body, shape] of [
            [ball, id(1)],
            [created, id(3)],
          ] as const)
            expect(pointQuery(w, getPosition(w, body))).toEqual(
              isBodyEnabled(w, body) ? [shapes.get(shape)!] : []
            );
          // Frame 1 retains the initial 8 N while disabled. A second 3 N
          // command survives frames 3 and 4, and is consumed on frame 5.
          expect(w.bodies.fields.force[6]).toBe([8, 0, 3, 3, 0, 0][i]!);
        }
        runs.push(checksum(w));
      }
      expect(runs[0]).toEqual(runs[1]);
    }
  );

  it(prefix + ' reject impossible velocity arrays and inconsistent joint solver ownership', () => {
    const states = header + (planar ? 489 : 849);
    const bad = Buffer.from(bytes);
    bad.writeInt32LE(1, states);
    expect(() => decodeBoxSnapshot(bad)).toThrow('invalid array count');
    // Move the entire weld simulation to set 0 and update its sparse
    // index. Counts and IDs now agree but one endpoint is disabled.
    const altered = Buffer.from(bytes);
    const from = header + (planar ? 493 : 853);
    const to = header + (planar ? 181 : 169);
    const size = planar ? 252 : 444;
    expect(bytes.readInt32LE(to)).toBe(0);
    expect(bytes.readInt32LE(from)).toBe(1);
    altered.copyWithin(to + 4 + size, to + 4, from + 4);
    bytes.copy(altered, to + 4, from + 4, from + 4 + size);
    altered.writeInt32LE(1, to);
    altered.writeInt32LE(0, from + size);
    altered.writeInt32LE(0, header + (planar ? 2245 : 3005));
    expect(() => decodeBoxSnapshot(altered)).toThrow('inconsistent disabled joint set');
  });

  it(
    prefix + ' still validate ignored commands and bindings before mutating a caller-owned world',
    () => {
      const initial = decodeBoxSnapshot(bytes);
      const original = checksum(initial.world);
      function reject(
        op: number,
        edit: (buf: Buffer, at: number, end: number) => void,
        error: RegExp
      ) {
        const changed = Buffer.from(bytes);
        let at = header + snapshotBytes;
        while (changed[at] !== op) at += 4 + (changed.readUInt32LE(at) >>> 8);
        const end = at + 4 + (changed.readUInt32LE(at) >>> 8);
        edit(changed, at + 4, end);
        expect(() => replayBoxCommands(changed, initial.world, initial)).toThrow(error);
        expect(checksum(initial.world)).toBe(original);
      }
      reject(0x10, (b, _, end) => b.writeUInt8(2, end - 11), /invalid flag/);
      reject(0x21, (b, p) => b.writeFloatLE(NaN, p + 8), /non-finite/);
      reject(0x27, (b, _, end) => b.writeUInt8(2, end - 1), /invalid flag/);
      reject(disable + 1, (b, p) => b.writeBigUInt64LE(0n, p), /unbound native body/);
      reject(disable, (b, p) => b.writeUInt8(7, p - 3), /short command/);
    }
  );
}
