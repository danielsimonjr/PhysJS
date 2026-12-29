import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getAngularVelocity,
  getAxisLocks,
  getBodySolverOptions,
  getBodyType,
  getCollider,
  getLinearVelocity,
  getMass,
  getPosition,
  getRotation,
  inspectBoxRecording,
  isBodyContactRecyclingEnabled,
  isSleeping,
  replayBoxCommands,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';
import native from './fixtures/populated.json';

function load(dims: 2 | 3, mode = 'populated') {
  return readFileSync(new URL('./fixtures/' + mode + '.b' + dims + 'rec', import.meta.url));
}

for (const dims of [2, 3] as const) {
  const planar = dims === 2;
  const player = 8590000130n; // Reused native index 1, second world, generation 2.
  const ball = planar ? 12884967426n : 17179934722n;
  const box = 12884967425n;
  const sensor = 25769869313n;
  const senseShape = planar ? 30064836609n : 34359803905n;

  it(`restores the populated Box${dims}D image with sparse IDs, pending loads and contact settings`, () => {
    const data = load(dims);
    const padded = new Uint8Array(data.length + 20);
    padded.set(data, 11);
    const {
      world: w,
      config,
      bodies,
      shapes,
      shapeParts,
    } = decodeBoxSnapshot(padded.subarray(11, -9));
    expect(bodies.size).toBe(6);
    expect(shapes.size).toBe(planar ? 7 : 8);
    expect(w.steps).toBe(0);
    expect(w.time).toBe(0);
    expect(config.stepIndex).toBe(1n);
    expect(config.continuous).toBe(true);
    expect(config.contactHertz).toBe(30);
    expect(config.contactDampingRatio).toBe(10);
    expect(config.gravity).toEqual([0, -3, 0].slice(0, dims));
    expect([...w.gravity]).toEqual([0, -3, 0]);
    expect(w.solver.options).toMatchObject({
      sleeping: true,
      warmStart: false,
      restitutionThreshold: Math.fround(0.8),
      contactRecycleDistance: Math.fround(0.035),
      recycleContacts: true,
    });
    expect(w.events).toHaveLength(0);
    expect(isSleeping(w, bodies.get(21474902017n)!)).toBe(true);
    expect(getBodyType(w, bodies.get(sensor)!)).toBe('kinematic-velocity');
    expect(getLinearVelocity(w, bodies.get(sensor)!)[1]).toBe(0.5);
    expect(getCollider(w, shapes.get(senseShape)!)?.sensor).toBe(true);
    const b = bodies.get(player)!;
    expect(getBodySolverOptions(w, b)).toMatchObject({
      canSleep: false,
      sleepLinearSpeed: 0.125,
      sleepAngularSpeed: 0.125,
    });
    expect(isBodyContactRecyclingEnabled(w, b)).toBe(false);
    expect(getCollider(w, shapes.get(ball)!)).toMatchObject({
      body: b,
      density: 2,
      friction: 0.375,
      restitution: 0.5,
      rollingResistance: 0.125,
      hitSpeedThreshold: Math.fround(0.45),
      collisionGroups: { membership: 4, filter: 3 },
    });
    expect(getBodySolverOptions(w, bodies.get(box)!).ccdEnabled).toBe(true);
    expect(getAxisLocks(w, bodies.get(box)!)).toEqual({
      translation: [true, false, false].slice(0, dims),
      rotation: planar ? true : [false, false, true],
    });
    // Fixture live bodies occupy the first six PhysJS slots in native slot order.
    const f = w.bodies.fields;
    expect(Array.from(f.force.subarray(3, 6))).toEqual([2.5, -0.5, 0]);
    expect(Array.from(f.torque.subarray(3, 6))).toEqual(planar ? [0, 0, 0.25] : [0.25, 0, 0]);
    expect(f.gravityScale[1]).toBe(0.5);
    expect(f.linearDamping[2]).toBe(Math.fround(0.3));
    expect(f.angularDamping[2]).toBe(Math.fround(0.7));
    if (planar) {
      expect(getMass(w, bodies.get(box)!)).toBeCloseTo(1.01518476, 7);
      expect(getCollider(w, shapes.get(8590000129n)!)!.shape.type).toBe('segment2d');
    } else {
      const friction = (id: bigint) => shapeParts.get(id)!.map((h) => getCollider(w, h)!.friction);
      expect(friction(8590000129n)).toEqual([0.25, 0.75]);
      expect(friction(12884967425n)).toEqual([0.25, 0.25, 0.75, 0.75]);
      expect(getCollider(w, shapes.get(21474902017n)!)!.shape.type).toBe('convexPolyhedron');
    }
    expect(padded.subarray(11, -9)).toEqual(new Uint8Array(data));
  });

  it(`compares Box${dims}D trajectories from frame zero through five native steps on both steppers`, () => {
    const data = load(dims);
    const initial = decodeBoxSnapshot(data);
    const start = checksum(initial.world);
    const manual = replayBoxCommands(data, initial.world, initial);
    expect(checksum(initial.world)).toBe(start);
    for (const advance of [step, createWasmStepper()]) {
      const {
        world: w,
        history,
        bodies,
        shapes,
        shapeParts,
      } = replayBoxRecording(Uint8Array.from(data).buffer, { advance });
      expect(checksum(w)).toBe(checksum(manual.world));
      expect(bodies.has(box)).toBe(false);
      expect(shapes.has(senseShape)).toBe(false);
      expect(shapeParts.size).toBe(initial.shapeParts.size - 2);
      expect(history.frames).toHaveLength(6);
      const b = bodies.get(player)!;
      for (const [i, expected] of native[dims].entries()) {
        seekFrame(w, history, i);
        if (!i) expect(checksum(w)).toBe(start);
        const actual = [
          ...getPosition(w, b),
          ...getRotation(w, b),
          ...getLinearVelocity(w, b),
          ...getAngularVelocity(w, b),
          getMass(w, b),
          ...w.bodies.fields.inertia.subarray(planar ? 5 : 3, 6),
        ];
        expect(actual.length).toBe(expected.length);
        for (const [k, value] of actual.entries()) {
          const tolerance = planar && k === 2 ? 1.6e-6 : k < dims ? 2.5e-7 : 1.6e-7;
          expect(Math.abs(value - expected[k]!)).toBeLessThan(tolerance);
        }
        expect(getCollider(w, shapes.get(ball)!)!.friction).toBe(i < 2 ? 0.375 : 0.75);
      }
    }
  });

  it(`accepts empty and pre-bound Box${dims}D scenes without supplied handles`, () => {
    for (const mode of ['bound', 'capture', 'slider-hinge']) {
      const data = load(dims, mode);
      const initial = decodeBoxSnapshot(data);
      expect(initial.bodies.size).toBe(mode === 'bound' ? 1 : 0);
      expect(initial.config.sleeping).toBe(mode === 'slider-hinge');
      const result = replayBoxRecording(data, { capacity: 2 });
      expect(result.history.frames.length).toBe(2);
      expect(result.joints.size).toBe(mode === 'slider-hinge' ? 2 : 0);
    }
  });

  it(`rejects incompatible Box${dims}D layouts, unreachable rows and damaged nested arrays`, () => {
    const good = load(dims);
    const { snapshotBytes } = inspectBoxRecording(good);
    const header = planar ? 32 : 48;
    function invalid(offset: number, value: number, reason: string) {
      const copy = Buffer.from(good);
      copy.writeUInt32LE(value, header + offset);
      expect(() => decodeBoxSnapshot(copy)).toThrow(reason);
    }
    // Measured image-relative locations in this fixture, independent of parser helpers.
    invalid(0, 0, 'layout');
    invalid(4, 99, 'layout');
    invalid(8, 0, 'layout');
    invalid(12, 2, 'precision');
    invalid(16, 0x7fc00000, 'non-finite');
    invalid(planar ? 113 : 109, 999, 'free ID');
    invalid(planar ? 145 : 133, 1, 'initial joints');
    invalid(planar ? 325 : 437, 0x7fffffff, 'array count');
    invalid(planar ? 329 : 441, 0x7f800000, 'non-finite');
    invalid(planar ? 369 : 509, 0x3f800000, 'off-centre');
    invalid(planar ? 389 : 545, 0, 'dynamic mass');
    invalid(planar ? 1117 : 1985, 99, 'solver index');
    invalid(planar ? 2297 : 3797, 0, 'body shape list');
    if (!planar) {
      invalid(3445, 10000, 'geometry reference');
      invalid(3117 + 144, 3, 'material count');
      invalid(1829 + 144 + 68, 0x3f800000, 'principal inertia');
    }
    invalid(snapshotBytes - 4, 1, 'array count');
    invalid(snapshotBytes, 0, 'state hash');
    invalid(snapshotBytes + 4, 0, 'world ID');
    const pointer = Buffer.from(good);
    pointer[planar ? 17 : 8] = 4;
    expect(() => decodeBoxSnapshot(pointer)).toThrow('64-bit');
    expect(() =>
      replayBoxCommands(good, decodeBoxSnapshot(good).world, { hitSpeedThreshold: NaN })
    ).toThrow('hit threshold');
  });
}
