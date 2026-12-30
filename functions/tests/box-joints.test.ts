import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  createWorld,
  decodeBoxSnapshot,
  getPosition,
  replayBoxRecording,
  getAngularVelocity,
  getJoint,
  getJointCoordinate,
  getLinearVelocity,
  inspectBoxRecording,
  replayBoxCommands,
  seekFrame,
  step,
  type JointTypeName,
} from '../src/index';
import jointSamples from './fixtures/joint-response.json';
import native from './fixtures/slider-hinge.json';

function load(dims: 2 | 3, name = 'slider-hinge') {
  return readFileSync(new URL(`./fixtures/${name}.b${dims}rec`, import.meta.url));
}
function payload(bytes: Uint8Array, op: number) {
  const { dims, snapshotBytes } = inspectBoxRecording(bytes);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  let at = (dims === 2 ? 32 : 48) + snapshotBytes;
  while (view.getUint8(at) !== op) at += 4 + (view.getUint32(at, true) >>> 8);
  return { view, at: at + 4 };
}
for (const dims of [2, 3] as const) {
  const planar = dims === 2;
  const options = { dims, gravity: Array<number>(dims).fill(0) };

  it(`compares recorded Box${dims}D slider and hinge travel and switching to native samples`, () => {
    const bytes = load(dims);
    const source = createWorld(options);
    const saved = checksum(source);
    const expected = planar ? native.Box2D : native.Box3D;
    expect(inspectBoxRecording(bytes).frames).toBe(expected.length);
    const runs = [];
    for (const advance of [step, createWasmStepper()]) {
      const { world, joints, history } = replayBoxCommands(bytes, source, { advance });
      expect(joints.size).toBe(2);
      const [rail, pin] = joints.values();
      const final = checksum(world);
      runs.push(final);
      for (const [i, sample] of expected.entries()) {
        const frame = i + 1;
        seekFrame(world, history, frame);
        const a = getJointCoordinate(world, rail!),
          b = getJointCoordinate(world, pin!);
        const x = getJoint(world, rail!)!,
          q = getJoint(world, pin!)!;
        expect(x.type).toBe('prismatic');
        expect(q.type).toBe(planar ? 'revolute' : 'hinge');
        expect(x.localAxisA[1]).toBeCloseTo(1, 5);
        expect(q.localAxisA[planar ? 2 : 0]).toBeCloseTo(1, 5);
        expect(x.collideConnected).toBe(frame === 14);
        expect(x.localAnchorA[1]).toBeCloseTo(frame === 14 ? 0.1 : 0, 7);
        expect(Math.abs(a.position - sample[0]!)).toBeLessThan(planar ? 0.00154 : 0.00168);
        expect(Math.abs(b.position - sample[2]!)).toBeLessThan(planar ? 0.00539 : 0.00749);
        // At first stop contact PhysJS uses the remaining travel divided by
        // the substep. The native relaxation pass already reports zero speed.
        if (frame === 3) {
          expect(a.position).toBeCloseTo(0.035, 7);
          expect(b.position).toBeCloseTo(0.22, 7);
          expect(a.speed).toBeCloseTo(planar ? 0.669483 : 0.45, 5);
          expect(b.speed).toBeCloseTo(planar ? 0.713841 : 0.646265, 5);
          expect(Math.abs(sample[1]!)).toBeLessThan(1e-6);
          expect(Math.abs(sample[3]!)).toBeLessThan(1e-6);
        } else {
          const spring = frame >= 9 && frame <= 12;
          expect(Math.abs(a.speed - sample[1]!)).toBeLessThan(spring ? 0.019 : 1e-6);
          expect(Math.abs(b.speed - sample[3]!)).toBeLessThan(spring ? 0.05 : 1e-6);
        }
        if (frame === 5) {
          for (const joint of [x, q]) {
            expect(joint.motor).toBeUndefined();
            expect(joint.limits).toBeUndefined();
            expect(joint.axisSpring).toBeUndefined();
          }
        }
        if (frame === 6) {
          expect(x.motor).toEqual({ speed: Math.fround(-0.6), maxEffort: 35 });
          expect(q.motor).toEqual({ speed: Math.fround(-1.2), maxEffort: 17 });
          expect(x.limits).toEqual([Math.fround(-0.15), 0.25]);
          expect(q.limits).toEqual([Math.fround(-0.35), Math.fround(0.35)]);
        }
        if (frame === 9) {
          expect(x.axisSpring).toEqual({
            hertz: 2,
            dampingRatio: Math.fround(0.7),
            target: Math.fround(-0.06),
          });
          expect(q.axisSpring).toEqual({ ...x.axisSpring!, target: Math.fround(-0.1) });
        }
        if (frame >= 13) {
          expect(x.axisSpring).toBeUndefined();
          expect(q.axisSpring).toBeUndefined();
          expect(x.motor?.speed).toBe(0);
          expect(q.motor?.speed).toBe(0);
        }
      }
      expect(checksum(world)).toBe(final);
      seekFrame(world, history, 0);
      expect(checksum(world)).toBe(saved);
      seekFrame(world, history, expected.length);
      expect(checksum(world)).toBe(final);
    }
    expect(runs[0]).toEqual(runs[1]);
    expect(checksum(source)).toBe(saved);
  });

  it(`plays every other recorded Box${dims}D joint family and restores retained settings`, () => {
    const bytes = load(dims, 'link-controls');
    const keys: JointTypeName[] = planar
      ? ['filter', 'motor', 'fixed', 'wheel', 'mover', 'pogo']
      : ['filter', 'motor', 'fixed', 'wheel', 'parallel', 'spherical'];
    for (const advance of [step, createWasmStepper()]) {
      const { world, joints, history } = replayBoxCommands(bytes, createWorld(options), {
        advance,
      });
      // The filter was removed directly and the weld through its parent body.
      expect([...joints.values()].map((h) => getJoint(world, h)?.type)).toEqual(
        keys.filter((k) => k !== 'filter' && k !== 'fixed')
      );
      for (let frame = 1; frame <= 5; frame++) {
        seekFrame(world, history, frame);
        const records = [...world.joints.byHandle.values()];
        expect(records.length).toBe(frame === 5 ? 4 : 6);
        if (frame < 5) expect(records.map((j) => j.type)).toEqual(keys);
        if (frame === 1) continue;
        const typed = (kind: string) => records.find((j) => j.type === kind)!;
        const motor = typed('motor'),
          wheel = typed('wheel');
        expect(motor.linearSpring).toEqual({ hertz: 1.5, dampingRatio: 0.5, cap: 5 });
        expect(motor.angularSpring).toEqual({ hertz: 2, dampingRatio: 0.75, cap: 6 });
        expect(motor.linearDrive?.cap).toBe(150);
        expect(motor.angularDrive?.cap).toBe(60);
        expect(getLinearVelocity(world, motor.bodyB)[0]).toBeCloseTo(1, 9);
        expect(getAngularVelocity(world, motor.bodyB).at(-1)).toBeCloseTo(2, 9);
        if (frame < 5) {
          expect(typed('fixed').linearSpring).toEqual({ hertz: 4, dampingRatio: 0.75 });
          expect(typed('fixed').angularSpring).toEqual({ hertz: 5, dampingRatio: 0.5 });
        }
        expect(wheel.limits).toEqual([Math.fround(-0.2), Math.fround(0.4)]);
        expect(wheel.suspension).toEqual(
          frame === 2 ? undefined : { hertz: 4, dampingRatio: 0.625 }
        );
        expect(wheel.motor).toEqual(frame <= 3 ? { speed: -3, maxEffort: 90 } : undefined);
        const spin = planar ? -3 : [-2.999932289, -3, -2.999842167, -2.999340296][frame - 2]!;
        expect(Math.abs(getAngularVelocity(world, wheel.bodyB).at(-1)! - spin)).toBeLessThan(
          0.0005
        );
        if (planar) {
          expect(typed('mover').mover).toEqual({
            velocity: [Math.fround(-0.1), Math.fround(0.2)],
            cap: [15, 30],
          });
          expect(typed('pogo').pogo).toMatchObject({
            hertz: frame === 2 ? 3 : 4,
            dampingRatio: 0.5,
            maxTensionForce: 10,
            maxCompressionForce: 20,
          });
          expect(typed('pogo').restLength).toBe(0.25);
        } else {
          if (frame === 3) expect(wheel.axle?.steeringSpring).toBeUndefined();
          else
            expect(wheel.axle).toMatchObject({
              steeringAngle: Math.fround(0.2),
              steeringLimits: [-0.5, 0.5],
              steeringSpring: { hertz: 2, dampingRatio: 0.75 },
              maxSteeringTorque: 20,
            });
          expect(typed('parallel')).toMatchObject({
            axisSpring: { hertz: 2, dampingRatio: 0.25 },
            maxTorque: 5,
          });
          const sphere = typed('spherical');
          expect(sphere).toMatchObject({
            coneAngle: Math.fround(0.45),
            twistLimits: [-0.25, 0.25],
            rotationSpring: { hertz: 3, dampingRatio: Math.fround(0.8) },
          });
          expect(sphere.angularDrive).toEqual(
            frame === 3 ? undefined : { velocity: [0, 0, 0.5], cap: 30 }
          );
          const speed = getAngularVelocity(world, sphere.bodyB)[2]!;
          if (frame === 3) expect(Math.abs(speed - 1.654995918)).toBeLessThan(0.057);
          else expect(speed).toBeCloseTo(0.5, 6);
        }
      }
    }
  });

  it(`rejects malformed Box${dims}D joint commands and wrong setter families atomically`, () => {
    const source = createWorld(options);
    const saved = checksum(source);
    function reject(op: number, change: (view: DataView, at: number) => void, error: RegExp) {
      const bytes = load(dims);
      const { view, at } = payload(bytes, op);
      change(view, at);
      expect(() => replayBoxCommands(bytes, source)).toThrow(error);
      expect(checksum(source)).toBe(saved);
    }
    const enable = planar ? 0xbd : 0xbe;
    reject(enable, (v, p) => v.setUint8(p - 4, 0xc7), /mismatched joint command/);
    reject(enable, (v, p) => v.setUint8(p + 8, 3), /invalid flag/);
    reject(enable, (v, p) => v.setBigUint64(p, 0n, true), /unbound native joint/);
    reject(
      planar ? 0x91 : 0x9a,
      (v, p) => {
        const start = p + 8 + 4 * dims;
        for (let i = 0; i < (planar ? 2 : 4); i++) v.setFloat32(start + 4 * i, 0, true);
      },
      /invalid .*rotation/
    );
    reject(0xc4, (v, p) => v.setFloat32(p + 8, NaN, true), /non-finite value/);
  });
}

for (const dims of [2, 3] as const) {
  it(`matches native Box${dims}D constraint tuning and reports force and torque without breaking joints`, () => {
    const bytes = load(dims, 'joint-response');
    const initial = decodeBoxSnapshot(bytes);
    const reference = jointSamples[`Box${dims}D`];
    const [link] = initial.jointState.values();
    expect(link?.settings).toMatchObject({ hertz: 2, dampingRatio: 0.5, forceThreshold: 1 });
    const before = checksum(initial.world);
    for (const advance of [step, createWasmStepper()]) {
      const { world, bodies, history, joints, jointSettings, jointEvents } = replayBoxRecording(
        bytes,
        { advance }
      );
      const [, bob, rotor] = bodies.values();
      const [distance, clamp] = joints.keys();
      expect(jointSettings.get(distance!)).toMatchObject({
        hertz: 20,
        dampingRatio: 1,
        forceThreshold: 300,
      });
      expect(jointSettings.get(clamp!)).toMatchObject({ torqueThreshold: 1 });
      expect(jointEvents).toHaveLength(6);
      for (const [i, sample] of reference.entries()) {
        seekFrame(world, history, i + 1);
        expect(Math.abs(getPosition(world, bob!)[0]! - sample[0]!)).toBeLessThan(1e-7);
        expect(Math.abs(getLinearVelocity(world, bob!)[0]! - sample[1]!)).toBeLessThan(1.3e-7);
        expect(Math.abs(getAngularVelocity(world, rotor!).at(-1)! - sample[2]!)).toBeLessThan(2e-9);
        const events = jointEvents.filter((e) => e.frame === i + 1);
        expect(events.filter((e) => e.jointId === distance).length).toBe(sample[3]!);
        expect(events.filter((e) => e.jointId === clamp).length).toBe(sample[4]!);
        for (const e of events) {
          expect(joints.get(e.jointId)).toBe(e.joint);
          expect(getJoint(world, e.joint)).toBeDefined();
        }
        if (!i) {
          const force = events.find((e) => e.jointId === distance)!.force;
          const mass = dims === 2 ? Math.PI / 2 : Math.PI / 3;
          const theta = 2 * Math.PI * 2 * 0.02;
          expect(force).toBeCloseTo(
            (mass * 0.1 * (4 * Math.PI) ** 2) / (1 + theta * (1 + theta)),
            4
          );
          expect(events.find((e) => e.jointId === clamp)!.torque).toBeCloseTo(2, 7);
        }
        if (i === 2) expect(events.every((e) => e.force === 0 && e.torque === 0)).toBe(true);
      }
    }
    const many = Uint8Array.from(bytes);
    const { view, at } = payload(many, 0x80);
    view.setInt32(at + 8, 3, true);
    expect(replayBoxRecording(many).jointEvents.filter((e) => e.frame === 1)).toHaveLength(2);
    for (const op of dims === 2 ? [0x95, 0x96, 0x97] : [0x9e, 0x9f, 0xa0]) {
      const bad = Uint8Array.from(bytes);
      const { view, at } = payload(bad, op);
      view.setFloat32(at + 8, -1, true);
      expect(() => replayBoxCommands(bad, initial.world, initial)).toThrow('joint tuning');
    }
    expect(() =>
      step(initial.world, 0.02, {
        jointResponse: new Map([[link!.handle, { hertz: NaN, dampingRatio: 1 }]]),
      })
    ).toThrow('joint response');
    expect(checksum(initial.world)).toBe(before);
  });
}
