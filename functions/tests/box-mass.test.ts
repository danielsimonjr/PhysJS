import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getBoxBodyPose,
  getBodyChains,
  getChain,
  getCollider,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import { bodyPose, colliderPose, pointToWorld } from '../src/collision/pose';
import native from './fixtures/mass-frame.json';

const stored = (index: number) => (BigInt(index) << 32n) | 1n;
for (const dims of [2, 3] as const) {
  const name = `Box${dims}D` as const;
  const bytes = readFileSync(new URL(`./fixtures/mass-frame.b${dims}rec`, import.meta.url));

  it(`restores ${name} offset centres and keeps the authored joint anchor on mass edits`, () => {
    const initial = decodeBoxSnapshot(bytes);
    const first = initial.bodies.get(stored(1))!;
    const coupled = initial.bodies.get(stored(4))!;
    expect(initial.bodyFrames.get(first)!.center).toEqual([0.75, 0.25, 0]);
    expect(initial.bodyFrames.get(coupled)!.center).toEqual([-0.25, 0.5, 0]);
    expect(initial.pendingMass.has(initial.shapes.get(stored(3))!)).toBe(true);
    expect(getBoxBodyPose(initial.world, coupled, initial.bodyFrames).position).toEqual(
      [0, 16, 0].slice(0, dims)
    );
    if (dims === 3) {
      const inertia = initial.world.bodies.fields.inertia;
      expect(Array.from(inertia.subarray(9, 12)).sort()).toEqual([1.5, 2.5, 3]);
    }
    const hash = checksum(initial.world);
    const playback = replayBoxCommands(bytes, initial.world, { ...initial, capacity: 3 });
    expect(checksum(initial.world)).toBe(hash);
    expect([...playback.bodyFrameHistory.keys()]).toEqual([8, 9, 10]);
    expect(playback.bodyFrames.get(first)!.center[0]!).toBeCloseTo(0.75, 12);
    expect(playback.bodyFrames.get(first)!.center[1]!).toBeCloseTo(0.25, 12);
    const pose = getBoxBodyPose(playback.world, first, playback.bodyFrames);
    expect(pose.position[0]!).toBeCloseTo(native[name][10]![0]!, 5);
  });

  it(`compares ${name} poses, transported velocities, target, impulses and refits with the native recording`, () => {
    for (const advance of [step, createWasmStepper()]) {
      const { world, bodies, history, bodyFrameHistory, joints, shapes } = replayBoxRecording(
        bytes,
        { advance }
      );
      const b = bodies.get(stored(1))!;
      const jointed = bodies.get(stored(2))!;
      const coupled = bodies.get(stored(4))!;
      expect(history.frames).toHaveLength(native[name].length);
      for (const [i, row] of native[name].entries()) {
        seekFrame(world, history, i);
        const frames = bodyFrameHistory.get(i)!;
        const first = getBoxBodyPose(world, b, frames);
        const tether = getBoxBodyPose(world, jointed, frames);
        const shape = colliderPose(world, getCollider(world, shapes.get(stored(1))!)!);
        const check = (actual: readonly number[], start: number, tol = 4e-6) => {
          actual.forEach((x, k) => expect(Math.abs(x - row[start + k]!)).toBeLessThan(tol));
        };
        check(first.position.slice(0, 2), 0);
        check(getPosition(world, b).slice(0, 2), 2);
        check(getLinearVelocity(world, b).slice(0, 2), 4, 7e-6);
        check([getAngularVelocity(world, b).at(-1)!], 6, 1.3e-6);
        check([getMass(world, b)], 7, 1e-7);
        check(shape.position.slice(0, 2), 8);
        check(tether.position.slice(0, 2), 10);
        check(getPosition(world, jointed).slice(0, 2), 12);
        if (dims === 3) check(getAngularVelocity(world, coupled).slice(0, 2), 14, 8e-7);
        const joint = getJoint(world, joints.get(stored(1))!)!;
        const anchor = pointToWorld(bodyPose(world, jointed), joint.localAnchorB);
        expect(Math.hypot(anchor[0]!, anchor[1]! - 8, anchor[2]!)).toBeLessThan(1e-12);
        if (dims === 2) {
          // This body owns a chain in the snapshot. A second is added in
          // frame 3 while the manual mass frame is active.
          const chains = getBodyChains(world, jointed);
          expect(chains).toHaveLength(i < 3 ? 1 : 2);
          for (const [k, handle] of chains.entries()) {
            const c = getChain(world, handle)!;
            const points = [c.ghostBefore!, ...c.vertices, c.ghostAfter!];
            for (const [index, p] of points.entries()) {
              const global = pointToWorld(bodyPose(world, jointed), [...p, 0]);
              expect(global[0]).toBeCloseTo(index - 2, 11);
              expect(global[1]).toBeCloseTo(k === 0 ? 10 : 6, 11);
            }
          }
        }
        // The second ball's density change at frame 6 defers its mass contribution.
        if (i === 6) expect(frames.get(b)).toEqual(bodyFrameHistory.get(5)!.get(b));
        if (i === 8)
          expect(getCollider(world, shapes.get(stored(1))!)!.contributesMass).toBe(false);
        if (i === 9) expect(getCollider(world, shapes.get(stored(1))!)!.contributesMass).toBe(true);
      }
    }
  });

  it(`validates ${name} external mass-frame bindings before replay`, () => {
    const initial = decodeBoxSnapshot(bytes);
    const body = initial.bodies.get(stored(1))!;
    const frame = initial.bodyFrames.get(body)!;
    const before = checksum(initial.world);
    for (const bad of [
      { ...frame, center: [1, Number.NaN, 3] },
      { ...frame, rotation: [1, 1, 0, 0] },
    ]) {
      const bodyFrames = new Map(initial.bodyFrames).set(body, bad);
      expect(() => replayBoxCommands(bytes, initial.world, { ...initial, bodyFrames })).toThrow(
        'invalid Box body frame'
      );
    }
    const pendingMass = new Set([initial.shapes.get(stored(1))!]);
    expect(() => replayBoxCommands(bytes, initial.world, { ...initial, pendingMass })).toThrow(
      'invalid deferred Box mass'
    );
    expect(checksum(initial.world)).toBe(before);
  });

  if (dims === 3)
    it('retains Box3D tensor coupling and follows free gyroscopic precession with angular momentum', () => {
      const { world, bodies, history } = replayBoxRecording(bytes, {
        integrator: 'angular-momentum',
      });
      const coupled = bodies.get(stored(4))!;
      // [2,.5,0; .5,2,0; 0,0,3]^-1 times [.15,0,0] gives [.08,-.02,0].
      // The measured world spin subsequently acquires a negative Z component.
      for (const [i, row] of native.Box3D.entries()) {
        seekFrame(world, history, i);
        getAngularVelocity(world, coupled).forEach((w, k) => {
          expect(Math.abs(w - row[14 + k]!)).toBeLessThan(k === 2 ? 2e-10 : 6.1e-8);
        });
      }
      expect(getAngularVelocity(world, coupled)[2]!).toBeCloseTo(-0.0002, 8);
    });
}
