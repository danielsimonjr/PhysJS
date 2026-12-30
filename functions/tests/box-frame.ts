import { inspectBoxRecording } from '../src/index';
// Retain the native registry and commands following an interior checkpoint.
export function commandsAfterFrame(data: Buffer, index: number) {
  const { dims, snapshotBytes } = inspectBoxRecording(data);
  const begin = (dims === 2 ? 32 : 48) + snapshotBytes;
  let offset = begin;
  while (index) {
    const header = data.readUint32LE(offset);
    offset += 4 + (header >>> 8);
    if ((header & 255) === 0x80) index--;
  }
  const remaining = Buffer.concat([data.subarray(0, begin), data.subarray(offset)]);
  if (dims === 3) remaining.writeBigUInt64LE(data.readBigUInt64LE(32) - BigInt(offset - begin), 32);
  return remaining;
}
