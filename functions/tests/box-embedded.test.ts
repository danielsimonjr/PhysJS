import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import native from './fixtures/embedded.json';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getChain,
  getCollider,
  getJoint,
  getJointCoordinate,
  getLinearVelocity,
  getPosition,
  isSleeping,
  raycast,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';

function load(dims: 2 | 3) {
  return readFileSync(new URL('./fixtures/embedded.b' + dims + 'rec', import.meta.url));
}

for (const dims of [2, 3] as const) {
  const planar = dims === 2;
  it(`recovers all nine Box${dims}D joint families plus dormant controls and a sleeping tether`, () => {
    const initial = decodeBoxSnapshot(load(dims));
    const { world, joints } = initial;
    expect(initial.config.stepIndex).toBe(2n);
    expect(joints.size).toBe(9);
    expect(joints.has(4294967297n)).toBe(false);
    expect(joints.has(4294967298n)).toBe(true);
    const rows = [...joints.values()].map((h) => getJoint(world, h)!);
    expect(rows.map((j) => j.type)).toEqual([
      'filter',
      'motor',
      'fixed',
      'wheel',
      planar ? 'mover' : 'parallel',
      planar ? 'pogo' : 'spherical',
      'prismatic',
      planar ? 'revolute' : 'hinge',
      'distance',
    ]);
    expect(rows[1]!.linearDrive).toEqual({ velocity: [1, 0, 0], cap: 150 });
    expect(rows[1]!.angularDrive).toEqual({ velocity: [0, 0, 2], cap: 60 });
    expect(rows[1]!.linearSpring).toEqual({ hertz: 1.5, dampingRatio: 0.5, cap: 5 });
    expect(rows[1]!.angularSpring).toEqual({ hertz: 2, dampingRatio: 0.75, cap: 6 });
    expect(rows[2]!.linearSpring).toEqual({ hertz: 4, dampingRatio: 0.75 });
    expect(rows[2]!.angularSpring).toEqual({ hertz: 5, dampingRatio: 0.5 });
    expect(rows[3]!.motor).toEqual({ speed: -3, maxEffort: 90 });
    expect(rows[3]!.suspension).toBeUndefined();
    if (planar) {
      expect(rows[4]!.mover).toEqual({
        velocity: [Math.fround(-0.1), Math.fround(0.2)],
        cap: [15, 30],
      });
      expect(rows[5]!.pogo?.velocity).toBeCloseTo(1.15198183, 7);
      expect(rows[5]!.pogo?.hertz).toBe(3);
    } else {
      expect(rows[3]!.axle?.steeringAngle).toBe(Math.fround(0.2));
      expect(rows[3]!.axle?.steeringLimits).toEqual([-0.5, 0.5]);
      expect(rows[4]!.maxTorque).toBe(5);
      expect(rows[5]!.coneAngle).toBe(Math.fround(0.45));
      expect(rows[5]!.twistLimits).toEqual([-0.25, 0.25]);
      expect(rows[5]!.rotationSpring?.hertz).toBe(3);
      expect(rows[5]!.angularDrive).toEqual({ velocity: [0, 0, 0.5], cap: 30 });
    }
    expect(rows[6]!.motor).toBeUndefined();
    expect(rows[7]!.motor).toBeUndefined();
    expect(rows[6]!.localAxisA[1]).toBeCloseTo(1, 5);
    expect(rows[7]!.localAxisA[planar ? 2 : 0]).toBeCloseTo(1, 5);
    expect(rows[8]!.motor).toBeUndefined();
    expect(rows[8]!.restLength).toBe(2);
    expect(isSleeping(world, rows[8]!.bodyB)).toBe(true);
    expect(world.events).toHaveLength(0);
  });

  it(`replays a mid-motion Box${dims}D capture on both steppers with independent controls`, () => {
    const bytes = load(dims);
    const initial = decodeBoxSnapshot(bytes);
    const before = checksum(initial.world);
    const startState = structuredClone(initial);
    const [filter, motor, weld, wheel, , , rail, pin, cord] = initial.joints.values();
    const driven = getJoint(initial.world, motor!)!.bodyB;
    const tyre = getJoint(initial.world, wheel!)!.bodyB;
    const tether = getJoint(initial.world, cord!)!.bodyB;
    const final = checksum(replayBoxCommands(bytes, startState.world, startState).world);
    for (const advance of [step, createWasmStepper()]) {
      const { world, history, joints } = replayBoxRecording(bytes, { advance });
      expect(history.frames.length).toBe(14);
      expect(checksum(world)).toBe(final);
      expect(joints.size).toBe(6);
      for (const removed of [filter, weld, cord]) expect(getJoint(world, removed!)).toBeUndefined();
      for (const [i, expected] of native[dims].entries()) {
        seekFrame(world, history, i);
        const slide = getJointCoordinate(world, rail!),
          twist = getJointCoordinate(world, pin!);
        const actual = [
          slide.position,
          slide.speed,
          twist.position,
          twist.speed,
          getPosition(world, tether)[0]!,
          getLinearVelocity(world, tether)[0]!,
          getLinearVelocity(world, driven)[0]!,
          getAngularVelocity(world, tyre).at(-1)!,
        ];
        // At frame 1 both upper stops engage. Native relaxation cancels the
        // approach speed on this step, PhysJS settles on the following step.
        const bounds = [
          0.00169,
          i === 1 ? 0.67 : 0.019,
          0.00749,
          i === 1 ? 0.715 : 0.05,
          9.2e-6,
          1e-7,
          1e-7,
          planar ? 1e-7 : 0.00242,
        ];
        for (const [k, value] of actual.entries())
          expect(Math.abs(value - expected[k]!)).toBeLessThan(bounds[k]!);
        expect(getJoint(world, rail!)!.collideConnected).toBe(i === 12);
        expect(getJoint(world, rail!)!.localAnchorA[1]).toBe(i === 12 ? Math.fround(0.1) : 0);
        if (!i) expect(checksum(world)).toBe(before);
        if (i === 1) {
          expect(getJoint(world, rail!)!.motor).toEqual({ speed: 0.75, maxEffort: 50 });
          expect(getJoint(world, pin!)!.motor).toEqual({ speed: 1.5, maxEffort: 30 });
          expect(getJoint(world, wheel!)!.suspension?.hertz).toBe(4);
          expect(isSleeping(world, tether)).toBe(true);
        }
        if (i === 2) {
          expect(getJoint(world, cord!)!.motor).toEqual({ speed: -0.5, maxEffort: 100 });
          expect(isSleeping(world, tether)).toBe(false);
        }
      }
    }
    expect(checksum(initial.world)).toBe(before);
    expect(startState.jointState).toEqual(initial.jointState);
  });

  it(`rejects broken Box${dims}D graph references, non-finite controls and mismatched bindings`, () => {
    const bytes = load(dims);
    const header = planar ? 32 : 48,
      row = planar ? 6973 : 7213,
      awake = planar ? 11197 : 13717;
    function invalid(offset: number, value: number, reason: string) {
      const copy = Buffer.from(bytes);
      copy.writeUInt32LE(value, header + offset);
      expect(() => decodeBoxSnapshot(copy)).toThrow(reason);
    }
    invalid(row + 12, 24, 'solver index');
    invalid(row + 16, 1, 'inconsistent joint');
    invalid(row + 44, 4, 'body joint list');
    invalid(awake + 8, 1, 'inconsistent joint');
    invalid(awake + (planar ? 92 : 184) + (planar ? 36 : 44), 0x7fc00000, 'joint value');
    invalid(planar ? 1505 : 2925, 0, 'inconsistent joint');
    if (planar) {
      invalid(7697 + 12, 0x7fffffff, 'segment count');
      invalid(7697 + 18, 9, 'ownership');
      invalid(5617 + 128 + 24, 0x3f800000, 'ghosts');
    }
    const initial = decodeBoxSnapshot(bytes);
    const state = initial.jointState.get(4294967298n)!;
    initial.jointState.set(4294967298n, { ...state, handle: initial.joints.get(8589934593n)! });
    expect(() => replayBoxCommands(bytes, initial.world, initial)).toThrow('binding');
  });
}

it('selects independent corner contacts on restored open and closed chains', () => {
  const data = load(2);
  const initial = decodeBoxSnapshot(data, { cornerPolicy: 'box2d' });
  expect(initial.cornerPolicy).toBe('box2d');
  expect(initial.chains.size).toBe(2);
  for (const handle of initial.chains.values())
    expect(getChain(initial.world, handle)?.cornerPolicy).toBe('box2d');
  const result = replayBoxRecording(data, { cornerPolicy: 'box2d' });
  expect(getChain(result.world, result.chains.get(4294967298n)!)?.cornerPolicy).toBe('box2d');
  expect(() => decodeBoxSnapshot(data, { cornerPolicy: null as never })).toThrow('corner policy');
});

it('recovers native chain order, ghosts and ray materials across edits and loop destruction', () => {
  const data = load(2);
  const initial = decodeBoxSnapshot(data);
  const { chains, shapes } = initial;
  const open = chains.get(4294967298n)!,
    loop = chains.get(8589934593n)!;
  const path = getChain(initial.world, open)!;
  expect(path.closed).toBe(false);
  expect(path.ghostBefore).toEqual([4, -5]);
  expect(path.ghostAfter).toEqual([-4, -5]);
  expect(path.vertices).toEqual([
    [3, -4],
    [0, -3],
    [-3, -4],
  ]);
  expect(path.handles).toEqual([shapes.get(47244640258n)!, shapes.get(42949672962n)!]);
  expect(getChain(initial.world, loop)!.closed).toBe(true);
  const loopIds = [51539607553n, 55834574849n, 60129542145n];
  expect(getChain(initial.world, loop)!.handles).toEqual(loopIds.map((id) => shapes.get(id)!));
  const result = replayBoxRecording(data);
  expect([...result.chains.keys()]).toEqual([4294967298n]);
  for (const id of loopIds) {
    expect(result.shapeParts.has(id)).toBe(false);
    expect(result.shapes.has(id)).toBe(false);
  }
  for (const frame of [0, 2, 5]) {
    seekFrame(result.world, result.history, frame);
    function probe(x: number) {
      const hit = raycast(result.world, [x, -2], [0, -1]);
      return hit && [hit.distance, getCollider(result.world, hit.collider)!.friction];
    }
    expect(probe(1.5)).toEqual([1.5, 0.25]);
    expect(probe(-1.5)).toEqual([1.5, frame ? 0.875 : 0.5]);
    expect(probe(9)).toEqual(frame === 5 ? undefined : [3, frame ? 0.5 : 0.25]);
  }
});
