import { expect, it } from 'bun:test';
import {
  addBody,
  createWorld,
  removeBody,
  packPoses,
  sendPoses,
  receivePoses,
  syncFourTransform,
  uploadWebGL,
  uploadWebGPU,
} from '../src/index';

it('converts planar rotations for fourJS and packs matching vec4s', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'static', position: [3, -4], rotation: [Math.PI] });
  const calls: number[][] = [];
  const target = { set: (...values: number[]) => calls.push(values) };
  syncFourTransform(w, b, { position: target, rotation: target });
  expect(calls[0]).toEqual([3, -4, 0]);
  expect(calls[1]![2]).toBeCloseTo(1);
  expect(calls[1]![3]).toBeCloseTo(0);
  const out = new Float32Array(8);
  expect(packPoses(w, [b], out)).toBe(out);
  expect([...out]).toEqual([3, -4, 0, 1, ...calls[1]!.map(Math.fround)]);
  removeBody(w, b);
  expect(() => packPoses(w, [b])).toThrow();
});

it('uploads the same packed view to both graphics APIs', () => {
  const w = createWorld({ dims: 3 });
  const b = addBody(w, { type: 'static', rotation: [0, 1, 0, 0] });
  const poses = packPoses(w, [b]);
  expect([...poses]).toEqual([0, 0, 0, 1, 1, 0, 0, 0]);
  const calls: unknown[][] = [];
  uploadWebGL({ ARRAY_BUFFER: 34962, bufferSubData: (...args) => calls.push(args) }, poses);
  uploadWebGPU({ writeBuffer: (...args) => calls.push(args) }, 'dest', poses);
  expect(calls).toEqual([
    [34962, 0, poses],
    ['dest', 0, poses],
  ]);
});

it('sends a bounded data channel packet and discards late or malformed frames', () => {
  const poses = new Float32Array([1, 2, 3, 1, 0, 0, 0, 1]);
  const packets: ArrayBuffer[] = [];
  const channel = {
    readyState: 'open',
    bufferedAmount: 1,
    send: (bytes: ArrayBuffer) => packets.push(bytes),
  };
  expect(sendPoses(channel, 2, poses, 48)).toBe(false);
  expect(sendPoses(channel, 2, poses, 49)).toBe(true);
  expect(packets).toHaveLength(1);
  const data = packets[0]!;
  expect(receivePoses(data, 1)).toEqual({ sequence: 2, poses });
  expect(receivePoses(data, 1, 2)).toBeUndefined();
  expect(() => receivePoses(data, 2)).toThrow();
  new DataView(data).setFloat32(44, 0, true);
  expect(() => receivePoses(data, 1)).toThrow();
  new DataView(data).setFloat32(16, NaN, true);
  expect(() => receivePoses(data, 1)).toThrow();
});
