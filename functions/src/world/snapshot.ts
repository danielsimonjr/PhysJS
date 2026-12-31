/**
 * `snapshot`, `restore` and `checksum`. A snapshot is the whole world, encoded
 * by one generic binary codec: numbers are stored as their exact float64 bits,
 * typed arrays verbatim, and maps and objects in insertion order, so a restored
 * world steps exactly like the original. The header records the format and the
 * `BODY_FIELDS` layout, and `restore` refuses a snapshot of another layout,
 * dimension or integrator. The checksum is 32-bit FNV-1a over the snapshot.
 * Bit-identical results across JS engines are MathTS #380.
 */

import { BODY_FIELDS, type World } from '@danielsimonjr/physjs-core';
import { validateRollerPatches } from '../collision/roller-patch';
import {
  applySnapshotUserData,
  recordSnapshotMeta,
  snapshotUserData,
  type WorldUserData,
} from './user-data';
import { resetQueryBvh } from '../collision/query-bvh';

const MAGIC = 'PHYSJS-SNAPSHOT';
/** Snapshot format version; bump it when the encoding or the world shape changes. */
export const SNAPSHOT_FORMAT = 1;

/** The value kinds the codec stores, one tag each. */
const TAGS = [
  'undefined',
  'number',
  'string',
  'boolean',
  'array',
  'object',
  'map',
  'Float64Array',
  'Uint32Array',
  'Uint8Array',
  'bigint',
] as const;
type Tag = (typeof TAGS)[number];
const TAG = Object.fromEntries(TAGS.map((tag, i) => [tag, i])) as Record<Tag, number>;
const TYPED = {
  Float64Array: Float64Array,
  Uint32Array: Uint32Array,
  Uint8Array: Uint8Array,
} as const;

class Writer {
  private bytes: Uint8Array;
  private view: DataView;
  private length = 0;
  constructor(size = 1024) {
    this.bytes = new Uint8Array(size);
    this.view = new DataView(this.bytes.buffer);
  }
  private reserve(n: number) {
    if (this.length + n <= this.bytes.length) return;
    let size = this.bytes.length * 2;
    while (size < this.length + n) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.bytes.subarray(0, this.length));
    this.bytes = next;
    this.view = new DataView(next.buffer);
  }
  u8(x: number) {
    this.reserve(1);
    this.bytes[this.length++] = x;
  }
  count(tag: number, n: number) {
    this.reserve(5);
    this.bytes[this.length++] = tag;
    this.view.setUint32(this.length, n, true);
    this.length += 4;
  }
  number(x: number) {
    this.reserve(9);
    this.bytes[this.length++] = TAG.number;
    this.view.setFloat64(this.length, x, true);
    this.length += 8;
  }
  bigint(x: bigint) {
    const negative = x < 0n;
    let mag = negative ? -x : x;
    const chunks: number[] = [];
    while (mag > 0n) {
      chunks.push(Number(mag & 0xffn));
      mag >>= 8n;
    }
    this.reserve(6 + chunks.length);
    this.bytes[this.length++] = TAG.bigint;
    this.bytes[this.length++] = negative ? 1 : 0;
    this.view.setUint32(this.length, chunks.length, true);
    this.length += 4;
    for (let i = 0; i < chunks.length; i++) this.bytes[this.length++] = chunks[i]!;
  }
  string(value: string) {
    // Object keys dominate frame recordings. Write ASCII directly without
    // a temporary encoded array. Non-ASCII uses the original UTF-8 codec.
    const n = value.length;
    this.reserve(n + 5);
    const start = this.length + 5;
    for (let i = 0; i < n; i++) {
      const c = value.charCodeAt(i);
      if (c > 127) {
        const data = text.encode(value);
        this.count(TAG.string, data.length);
        this.raw(data);
        return;
      }
      this.bytes[start + i] = c;
    }
    this.bytes[this.length++] = TAG.string;
    this.view.setUint32(this.length, n, true);
    this.length += 4 + n;
  }
  raw(data: Uint8Array) {
    this.reserve(data.length);
    this.bytes.set(data, this.length);
    this.length += data.length;
  }
  checksum() {
    let hash = 0x811c9dc5;
    for (let i = 0; i < this.length; i++) hash = Math.imul(hash ^ this.bytes[i]!, 0x01000193);
    return (hash >>> 0).toString(16).padStart(8, '0');
  }
  result(): ArrayBuffer {
    return this.bytes.slice(0, this.length).buffer;
  }
}

class Reader {
  private view: DataView;
  private at = 0;
  constructor(private readonly bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  private need(n: number) {
    if (this.at + n > this.bytes.length) throw new RangeError('snapshot is truncated');
  }
  u8() {
    this.need(1);
    return this.view.getUint8(this.at++);
  }
  u32() {
    this.need(4);
    const x = this.view.getUint32(this.at, true);
    this.at += 4;
    return x;
  }
  f64() {
    this.need(8);
    const x = this.view.getFloat64(this.at, true);
    this.at += 8;
    return x;
  }
  raw(n: number) {
    this.need(n);
    const out = this.bytes.subarray(this.at, this.at + n);
    this.at += n;
    return out;
  }
  get done() {
    return this.at === this.bytes.length;
  }
}

const text = new TextEncoder();
const untext = new TextDecoder();

function write(w: Writer, value: unknown): void {
  if (typeof value === 'number') return w.number(value);
  if (typeof value === 'bigint') return w.bigint(value);
  if (typeof value === 'string') return w.string(value);
  if (value === undefined) return w.u8(TAG.undefined);
  if (typeof value === 'boolean') {
    w.u8(TAG.boolean);
    return w.u8(value ? 1 : 0);
  }
  if (Array.isArray(value)) {
    w.count(TAG.array, value.length);
    for (const item of value) write(w, item);
    return;
  }
  if (value instanceof Map) {
    w.count(TAG.map, value.size);
    for (const [k, v] of value) {
      write(w, k);
      write(w, v);
    }
    return;
  }
  if (
    value instanceof Float64Array ||
    value instanceof Uint32Array ||
    value instanceof Uint8Array
  ) {
    const type =
      value instanceof Float64Array
        ? TAG.Float64Array
        : value instanceof Uint32Array
          ? TAG.Uint32Array
          : TAG.Uint8Array;
    w.count(type, value.length);
    return w.raw(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
  }
  if (typeof value === 'object' && value !== null) {
    const fields = value as Record<string, unknown>;
    const keys = Object.keys(fields);
    w.count(TAG.object, keys.length);
    for (const key of keys) {
      w.string(key);
      write(w, fields[key]);
    }
    return;
  }
  throw new TypeError(`snapshot cannot store a ${typeof value}`);
}

function read(r: Reader): unknown {
  const tag = TAGS[r.u8()];
  switch (tag) {
    case 'undefined':
      return undefined;
    case 'number':
      return r.f64();
    case 'bigint': {
      const negative = r.u8() === 1;
      const raw = r.raw(r.u32());
      let mag = 0n;
      for (let i = raw.length - 1; i >= 0; i--) mag = (mag << 8n) | BigInt(raw[i]!);
      return negative ? -mag : mag;
    }
    case 'boolean':
      return r.u8() === 1;
    case 'string':
      return untext.decode(r.raw(r.u32()));
    case 'array':
      return Array.from({ length: r.u32() }, () => read(r));
    case 'map': {
      const n = r.u32();
      const map = new Map<unknown, unknown>();
      for (let i = 0; i < n; i++) map.set(read(r), read(r));
      return map;
    }
    case 'object': {
      const n = r.u32();
      const out: Record<string, unknown> = {};
      for (let i = 0; i < n; i++) out[read(r) as string] = read(r);
      return out;
    }
    case undefined:
      throw new RangeError('snapshot has an unknown value tag');
    default: {
      const Typed = TYPED[tag];
      const n = r.u32();
      // Buffer.slice aliases its source and packets can start at any byte.
      // Copy into an aligned, independently owned buffer before reinterpreting.
      const data = new Uint8Array(r.raw(n * Typed.BYTES_PER_ELEMENT));
      return new Typed(data.buffer);
    }
  }
}

/** What a snapshot header records. */
const header = (world: World) => ({
  magic: MAGIC,
  format: SNAPSHOT_FORMAT,
  fields: Object.keys(BODY_FIELDS).join(','),
  dims: world.dims,
  integrator: world.integrator,
});

// Reserve the typed body columns up front. The remaining space grows
// on demand for variable-size collider, solver and joint records.
const columnBytes =
  Uint32Array.BYTES_PER_ELEMENT +
  2 * Uint8Array.BYTES_PER_ELEMENT +
  Float64Array.BYTES_PER_ELEMENT * Object.values(BODY_FIELDS).reduce((n, f) => n + f.components, 0);
function writeWorld(world: World, includeUserData = true) {
  const w = new Writer(4096 + columnBytes * world.bodies.alive.length);
  write(w, header(world));
  const userData = includeUserData ? snapshotUserData(world) : undefined;
  write(w, userData ? { ...world, userData } : { ...world });
  return w;
}

/** Internal physical-state snapshot omitting host `userData` (for change detection). */
export function physicsSnapshot(world: World): ArrayBuffer {
  return writeWorld(world, false).result();
}

/**
 * The whole world as bytes.
 *
 * ```ts
 * const saved = snapshot(world);
 * step(world, dt); // ...
 * restore(world, saved); // back to the saved state, exactly
 * ```
 */
export function snapshot(world: World): ArrayBuffer {
  const bytes = writeWorld(world, true).result();
  recordSnapshotMeta(world, bytes);
  return bytes;
}

/**
 * Puts `world` back into the state recorded by `snapshot`. Throws a
 * `RangeError` for a snapshot of another format, body layout, dimension or
 * integrator, or one that does not decode.
 */
export function restore(world: World, data: ArrayBuffer | Uint8Array): void {
  const r = new Reader(data instanceof Uint8Array ? data : new Uint8Array(data));
  const saved = read(r) as Record<string, unknown>;
  const expected = header(world);
  for (const [key, value] of Object.entries(expected)) {
    if (saved?.[key] !== value) {
      throw new RangeError(
        `snapshot ${key} is ${String(saved?.[key])}; this world needs ${String(value)}`
      );
    }
  }
  const state = read(r) as Record<string, unknown>;
  if (!r.done) throw new RangeError('snapshot has trailing bytes');
  const savedUserData = state.userData as WorldUserData | undefined;
  delete state.userData;
  validateRollerPatches(state as unknown as World);
  delete world.targets;
  delete world.locks;
  Object.assign(world, state);
  applySnapshotUserData(world, data, savedUserData);
  resetQueryBvh(world);
}

/** 32-bit FNV-1a of the world's physical state, as 8 hex digits. Equal physical worlds give equal checksums regardless of host `userData`. */
export function checksum(world: World): string {
  return writeWorld(world, false).checksum();
}

/** Internal envelope for trusted local checkpoints that include a world snapshot. */
export function encodeEnvelope(value: unknown): ArrayBuffer {
  const writer = new Writer();
  write(writer, value);
  return writer.result();
}
/** Decode one trusted checkpoint written by `encodeEnvelope`. */
export function decodeEnvelope(data: ArrayBuffer | Uint8Array): unknown {
  const reader = new Reader(data instanceof Uint8Array ? data : new Uint8Array(data));
  const payload = read(reader);
  if (!reader.done) throw new RangeError('checkpoint has trailing bytes');
  return payload;
}
