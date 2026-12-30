import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { requireSlot } from './world/handles';

/** Structural subset of fourJS scene.Transform. Use an identity parent and zero pivot. */
export interface FourTransform {
  position: { set(x: number, y: number, z: number): void };
  rotation: { set(x: number, y: number, z: number, w: number): void };
}

/** Retain binary64 precision and trigger fourJS dirty hooks. */
export function syncFourTransform(world: World, body: BodyHandle, target: FourTransform): void {
  const i = requireSlot(world.bodies, body);
  const { position: p, rotation: q } = world.bodies.fields;
  target.position.set(p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!);
  target.rotation.set(q[4 * i + 1]!, q[4 * i + 2]!, q[4 * i + 3]!, q[4 * i]!);
}

/** Storage for a sequence of poses. */
export type PoseBuffer = Float32Array<ArrayBuffer>;

/** Two vec4s per instance in caller-supplied order. Never feed this lossy view back into dynamics. */
export function packPoses(
  world: World,
  bodies: readonly BodyHandle[],
  out: PoseBuffer = new Float32Array(bodies.length * 8)
): PoseBuffer {
  if (out.length !== bodies.length * 8) throw new RangeError('Expected eight floats per pose');
  const { position: p, rotation: q } = world.bodies.fields;
  for (let n = 0; n < bodies.length; n++) {
    const i = requireSlot(world.bodies, bodies[n]!);
    const offset = 8 * n;
    for (let k = 0; k < 3; k++) {
      out[offset + k] = p[i * 3 + k]!;
      out[offset + 4 + k] = q[i * 4 + 1 + k]!;
    }
    out[offset + 3] = 1;
    out[offset + 7] = q[i * 4]!;
  }
  validatePoses(out);
  return out;
}

function validatePoses(data: PoseBuffer): void {
  if (data.length % 8 !== 0 || !data.every(Number.isFinite))
    throw new RangeError('Invalid pose data');
  for (let i = 0; i < data.length; i += 8) {
    const norm = Math.hypot(data[i + 4]!, data[i + 5]!, data[i + 6]!, data[i + 7]!);
    if (data[i + 3] !== 1 || Math.abs(norm - 1) > 1e-6)
      throw new RangeError('Invalid pose or rotation');
  }
}

/** The caller binds and allocates ARRAY_BUFFER before calling. */
export function uploadWebGL(
  gl: {
    ARRAY_BUFFER: number;
    bufferSubData(target: number, offset: number, data: PoseBuffer): void;
  },
  poses: PoseBuffer
): void {
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, poses);
}

/** The destination GPUBuffer needs COPY_DST and enough space for the whole view. */
export function uploadWebGPU<T>(
  queue: { writeBuffer(buffer: T, offset: number, data: PoseBuffer): void },
  buffer: T,
  poses: PoseBuffer
): void {
  queue.writeBuffer(buffer, 0, poses);
}

/** Channel for exchanging pose samples. */
export interface PoseChannel {
  readonly readyState: string;
  readonly bufferedAmount: number;
  send(data: ArrayBuffer): void;
}

const MAGIC = 0x31534a50; // PJS1, little endian

/** One unordered, disposable WebRTC data-channel message per frame. */
export function sendPoses(
  channel: PoseChannel,
  sequence: number,
  poses: PoseBuffer,
  budget = 16384
): boolean {
  if (!Number.isSafeInteger(sequence) || sequence < 0)
    throw new RangeError('Invalid frame sequence');
  if (!Number.isSafeInteger(budget) || budget < 0) throw new RangeError('Invalid byte budget');
  const size = 16 + poses.byteLength;
  if (channel.readyState !== 'open' || channel.bufferedAmount + size > budget) return false;
  validatePoses(poses);
  const data = new ArrayBuffer(size);
  const view = new DataView(data);
  view.setUint32(0, MAGIC, true);
  view.setUint32(4, poses.length / 8, true);
  view.setFloat64(8, sequence, true);
  for (let i = 0; i < poses.length; i++) view.setFloat32(16 + i * 4, poses[i]!, true);
  channel.send(data);
  return true;
}

/** Reject malformed frames before exposing data to a renderer. Ignore late packets. */
export function receivePoses(
  data: ArrayBuffer,
  count: number,
  lastSequence = -1
): { sequence: number; poses: PoseBuffer } | undefined {
  const view = new DataView(data);
  if (
    !Number.isSafeInteger(count) ||
    count < 0 ||
    data.byteLength !== 16 + count * 32 ||
    view.getUint32(0, true) !== MAGIC ||
    view.getUint32(4, true) !== count
  )
    throw new RangeError('Invalid pose frame');
  const sequence = view.getFloat64(8, true);
  if (!Number.isSafeInteger(sequence) || sequence < 0)
    throw new RangeError('Invalid frame sequence');
  if (sequence <= lastSequence) return undefined;
  const poses = new Float32Array(count * 8);
  for (let i = 0; i < poses.length; i++) poses[i] = view.getFloat32(16 + i * 4, true);
  validatePoses(poses);
  return { sequence, poses };
}
