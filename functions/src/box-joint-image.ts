/** Portable replay state for an imported joint. The PhysJS record contains active
 * settings, while a native enable command also needs dormant settings. Keep this
 * data with the initial world and treat the arrays as opaque, read-only values. */
import type { BodyHandle, JointHandle } from '@danielsimonjr/physjs-core';

/** Common controls stored separately from type-specific motors, limits and springs. */
export interface BoxJointSettings {
  readonly hertz: number;
  readonly dampingRatio: number;
  readonly forceThreshold: number;
  readonly torqueThreshold: number;
}

/** Joint state in a box image. */
export interface BoxJointState {
  readonly settings?: BoxJointSettings;
  /** Signed world vectors using Box2D 3.2.0 and Box3D 0.1.0 getter
   * conventions. Planar vectors have two force and one torque component. */
  readonly nativeReaction?: {
    readonly force: readonly number[];
    readonly torque: readonly number[];
    /** Box2D separation gauges in metres and radians. Absent on mover and pogo. */
    readonly linearSeparation?: number;
    readonly angularSeparation?: number;
    /** Box2D signed drive and spring gauges where available, in N and N m. */
    readonly motorForce?: number;
    readonly motorTorque?: number;
    readonly springForce?: number;
  };
  /** Ordered Box3D diagnostic state. Prepared world joint frames for the two bearings. */
  readonly bearingFrames?: readonly number[];
  /** Previous relaxed weld impulse on B in world axes. Three linear
   * components in N s, then three angular components in N m s. */
  readonly weldImpulses?: readonly number[];
  /** Ordered replay only. Relaxed impulses in native joint coordinates.
   * A rigid distance uses the spring channel. Both stops store magnitudes. */
  readonly axisImpulses?: {
    readonly guide: readonly number[];
    readonly spring: number;
    readonly motor: number;
    readonly lower: number;
    readonly upper: number;
  };
  /** Relaxed drive impulses in the family's native coordinates. See
   * DIAGNOSTICS for component order. Zero padding keeps planar and
   * spatial motor and wheel checkpoints in the same coordinate layout. */
  readonly driveImpulses?: readonly number[];
  /** Replay checkpoints preserve exact normalized quaternions, including in 2D. */
  readonly unitRotations?: true;
  /** Explicit tuning remains active even when reset to the creation defaults. */
  readonly tuned?: true;
  readonly handle: JointHandle;
  readonly bodyA: BodyHandle;
  readonly bodyB: BodyHandle;
  readonly collideConnected: boolean;
  readonly opcode: number;
  readonly values: readonly number[];
  readonly switches: readonly boolean[];
}

// Indexed by the native joint type. Local frames precede these fields. Offsets
// are relative to the simulation union, measured with offsetof. Gather only
// authored values in command-reader order. Read supported impulses separately.
type Layout = readonly [
  creation: number,
  floats: readonly number[],
  flags: readonly number[],
  cache?: 'axis' | readonly number[],
];
const distance = [0, 12, 16, 4, 8, 20, 24, 28, 32];
const weld = [0, 8, 4, 12];
// Relaxed impulse byte offsets follow the packed drive cache layout.
// Use -1 for unused planar components and omit native tuning fields.
const planarMotor = [44, 48, -1, -1, -1, 52, 56, 60, -1, -1, -1, 64];
const spatialMotor = Array.from({ length: 12 }, (_, i) => 56 + 4 * i);
const planarWheel = [0, -1, -1, -1, 4, 8, 12, 16, -1, -1, -1];
const spatialWheel = [0, 4, 8, 12, 16, 28, 32, 36, 56, 60, 64];
const spherical = Array.from({ length: 12 }, (_, i) => 4 * i);
const planar: readonly Layout[] = [
  [0x98, distance, [100, 101, 102]],
  [0xa3, [], []], // filter
  [0xa4, [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40], [], planarMotor], // motor
  [0xaf, [0, 4, 8, 12], [], [16, 20]], // mover
  [0xb2, [0, 4, 12, 16, 8, 20, 24, 28, 84], []], // pogo, including persistent impulse and speed
  [0xb6, [24, 28, 32, 44, 48, 36, 40], [112, 113, 114], 'axis'], // prismatic
  [0xc0, [32, 24, 28, 44, 48, 36, 40], [116, 118, 117], 'axis'], // revolute
  [0xca, weld, []],
  [0xcf, [36, 40, 28, 32, 20, 24], [116, 118, 117], planarWheel], // wheel
];
const spatial: readonly Layout[] = [
  [0x90, [0, 4, 8], [], [12, 16]], // parallel
  [0x91, distance, [112, 113, 114]],
  [0x92, [], []], // filter
  [0x93, [0, 4, 8, 24, 12, 16, 20, 28, 32, 36, 40, 44, 48, 52], [], spatialMotor], // motor
  [0x94, [36, 40, 52, 56, 60, 44, 48], [228, 229, 230], 'axis'], // prismatic
  [0x95, [52, 36, 40, 56, 60, 44, 48], [196, 198, 197], 'axis'], // revolute
  [0x96, [48, 52, 84, 88, 92, 96, 80, 72, 76, 56, 60, 64, 68], [256, 258, 259, 257], spherical], // spherical
  [0x97, weld, []],
  [0x98, [48, 52, 40, 44, 20, 24, 84, 88, 76, 80, 68, 72], [205, 206, 204, 207, 208], spatialWheel], // wheel
];

/** Decode the joint record at a byte offset for the specified dimension. */
export function jointImage(
  view: DataView,
  start: number,
  dims: 2 | 3,
  warmWeld = false,
  ordered = false,
  reportJointReactions = false
) {
  const kind = view.getInt32(start + 12, true);
  const layout = (dims === 2 ? planar : spatial)[kind];
  if (!layout) throw new RangeError('unknown native joint type');
  const [opcode, floats, flags, cache] = layout;
  const base = start + (dims === 2 ? 92 : 184);
  const frameCount = dims === 2 ? 8 : 14;
  const values = Array.from({ length: frameCount }, (_, i) =>
    view.getFloat32(start + 16 + i * 4, true)
  );
  for (const offset of floats) values.push(view.getFloat32(base + offset, true));
  const switches = flags.map((offset) => {
    const value = view.getUint8(base + offset);
    if (value > 1) throw new RangeError('invalid joint switch');
    return !!value;
  });
  const common = start + (dims === 2 ? 64 : 152);
  const settings: BoxJointSettings = {
    hertz: view.getFloat32(common, true),
    dampingRatio: view.getFloat32(common + 4, true),
    forceThreshold: view.getFloat32(common + 20, true),
    torqueThreshold: view.getFloat32(common + 24, true),
  };
  // These cached quaternions precede the final integration. An unsolved
  // bearing has a zeroed preparation record.
  let bearingFrames: number[] | undefined;
  if (reportJointReactions && dims === 3 && (opcode === 0x90 || opcode === 0x95)) {
    const rotation = (offset: number) =>
      [12, 0, 4, 8].map((i) => view.getFloat32(base + offset + i, true));
    const frames =
      opcode === 0x90 ? [...rotation(44), ...rotation(60)] : [...rotation(84), ...rotation(112)];
    if (frames.some((v) => v !== 0)) bearingFrames = frames;
  }
  const state = { opcode, values, switches, settings, ...(bearingFrames && { bearingFrames }) };
  if (ordered && (floats === distance || cache === 'axis')) {
    // A distance stores its motor after the two stops. A rail or pivot
    // starts with its vector guide and puts the motor before the stops.
    const radial = floats === distance;
    const count = radial ? 0 : dims === 2 ? 2 : 5;
    const read = (i: number) => view.getFloat32(base + (radial ? 36 : 0) + i * 4, true);
    const axisImpulses = {
      guide: Array.from({ length: count }, (_, i) => read(i)),
      spring: read(count),
      motor: read(count + (radial ? 3 : 1)),
      lower: read(count + (radial ? 1 : 2)),
      upper: read(count + (radial ? 2 : 3)),
    };
    return { ...state, axisImpulses };
  }
  if (ordered && cache && cache !== 'axis') {
    const driveImpulses = cache.map((offset) =>
      offset < 0 ? 0 : view.getFloat32(base + offset, true)
    );
    return { ...state, driveImpulses };
  }
  if (!warmWeld || floats !== weld) return state;
  // Both weld layouts store the relaxed impulse after the four controls
  // and two 12-byte softness records. Pad missing planar components.
  const impulse = (k: number) => view.getFloat32(base + 40 + 4 * k, true);
  const weldImpulses =
    dims === 2
      ? [impulse(0), impulse(1), 0, 0, 0, impulse(2)]
      : Array.from({ length: 6 }, (_, i) => impulse(i));
  return { ...state, weldImpulses };
}

/** Feed the same control decoders as a create command. Use a fresh cursor per
 * replay so changes to the active switches cannot alter a subsequent replay. */
export class JointImageReader {
  private valueIndex = 0;
  private switchIndex = 0;
  constructor(
    private readonly state: BoxJointState,
    private readonly dims: 2 | 3
  ) {}
  number() {
    const x = this.state.values[this.valueIndex++];
    if (x === undefined || !Number.isFinite(x)) throw new RangeError('invalid joint value');
    return x;
  }
  flag() {
    const x = this.state.switches[this.switchIndex++];
    if (typeof x !== 'boolean') throw new RangeError('invalid joint switch');
    return x;
  }
  vec() {
    return Array.from({ length: this.dims }, () => this.number());
  }
  angular() {
    return this.dims === 2 ? [this.number()] : this.vec();
  }
  get unitRotations() {
    return this.state.unitRotations === true;
  }
  rotation() {
    if (this.unitRotations) {
      const q = Array.from({ length: 4 }, () => this.number());
      if (Math.abs(Math.hypot(...q) - 1) > 1e-10 || (this.dims === 2 && (q[1] !== 0 || q[2] !== 0)))
        throw new RangeError('invalid checkpoint rotation');
      return q;
    }
    const q = this.vec();
    if (this.dims === 3) q.unshift(this.number());
    if (Math.abs(Math.hypot(...q) - 1) > 1e-4) throw new RangeError('invalid joint rotation');
    return this.dims === 2 ? [Math.atan2(q[1]!, q[0]!)] : q;
  }
  finish() {
    if (
      this.state.values.length !== this.valueIndex ||
      this.state.switches.length !== this.switchIndex
    )
      throw new RangeError('unexpected joint settings');
  }
}
