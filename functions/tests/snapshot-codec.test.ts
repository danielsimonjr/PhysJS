import { expect, it } from 'bun:test';
import { addBody, addCollider, checksum, createWorld, restore, snapshot, step } from '../src/index';
import { decodeEnvelope, encodeEnvelope } from '../src/world/snapshot';

it('retains the format-1 scalar, typed slice and UTF-8 encodings', () => {
  const value = {
    a: [undefined, true, false, -0, 1.25],
    μ: new Map([['💡', new Uint32Array([1, 0x80112233, 2]).subarray(1, 2)]]),
    v: [new Uint8Array([10, 0, 255, 11]).subarray(1, 3), new Float64Array([-Infinity, Infinity])],
  };
  // Literal header, lengths, tags and float bits in the original little-endian packet.
  const fixture = Buffer.from(
    '05030000000201000000610405000000000301030001000000000000008001000000000000f43f' +
      '0202000000cebc06010000000204000000f09f92a10801000000332211800201000000760402000000' +
      '090200000000ff0702000000000000000000f0ff000000000000f07f',
    'hex'
  );
  expect(Buffer.from(encodeEnvelope(value))).toEqual(fixture);
  expect(decodeEnvelope(fixture)).toEqual(value);
  expect(() => encodeEnvelope(null)).toThrow(TypeError);
  expect(() => encodeEnvelope(Symbol('unsupported'))).toThrow(TypeError);
  const bigints = [0n, 1n, -1n, 0xffffffffffffffffn, 1n << 63n, -(1n << 100n)];
  expect(decodeEnvelope(encodeEnvelope(bigints))).toEqual(bigints);
});

it('encodes long ASCII, partial ASCII prefixes and non-BMP keys across growth boundaries', () => {
  const key = 'x'.repeat(1000) + '\0' + '漢字'.repeat(1700);
  const value = { [key]: ['', '\x7f', '\x80', '\uD800', 'name'.repeat(1400) + '🚀'] };
  const saved = encodeEnvelope(value);
  const back = decodeEnvelope(saved);
  expect(back).toEqual({
    [key]: value[key]!.map((s) => new TextDecoder().decode(new TextEncoder().encode(s))),
  });
  expect(Buffer.from(saved)).toEqual(Buffer.from(encodeEnvelope(back)));
});

it('hashes only the exact snapshot bytes through body growth and restore', () => {
  const world = createWorld({ dims: 2, initialBodyCapacity: 1 });
  for (let i = 0; i < 17; i++) {
    const b = addBody(world, { type: 'dynamic', position: [i * 0.9, 0] });
    addCollider(world, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  }
  step(world, 0.01);
  const saved = snapshot(world);
  let hash = 0x811c9dc5;
  for (const b of new Uint8Array(saved)) hash = Math.imul(hash ^ b, 0x01000193) >>> 0;
  const digest = hash.toString(16).padStart(8, '0');
  expect(checksum(world)).toBe(digest);
  step(world, 0.01);
  expect(checksum(world)).not.toBe(digest);
  restore(world, saved);
  expect(checksum(world)).toBe(digest);
  expect(Buffer.from(snapshot(world))).toEqual(Buffer.from(saved));
});
