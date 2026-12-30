import type { Pose } from '../collision/pose';
import type { Ros2Message, Ros2Type } from './messages';
import { Writer } from './writer';

export function encode(
  type: Ros2Type,
  time: number,
  write: (w: Writer, stamp: () => void) => void
): Ros2Message {
  if (!Number.isFinite(time) || time < 0) throw new RangeError('invalid ROS time');
  let seconds = Math.floor(time);
  let nanoseconds = Math.round((time - seconds) * 1e9);
  if (nanoseconds === 1e9) {
    seconds++;
    nanoseconds = 0;
  }
  if (seconds > 0x7fffffff) throw new RangeError('ROS seconds out of range');
  const w = new Writer(true);
  write(w, () => {
    w.u32(seconds);
    w.u32(nanoseconds);
  });
  return { type, stamp: BigInt(seconds) * 1000000000n + BigInt(nanoseconds), data: w.finish() };
}

export function frame(w: Writer, name: string) {
  if (!name || name.startsWith('/') || /\s/.test(name))
    throw new RangeError('invalid ROS frame ID');
  w.text(name);
}
export function stamped(type: Ros2Type, frameId: string, time: number, write: (w: Writer) => void) {
  return encode(type, time, (w, stamp) => {
    stamp();
    frame(w, frameId);
    write(w);
  });
}
export function vector(w: Writer, values: ArrayLike<number>) {
  if (values.length !== 3) throw new RangeError('expected three ROS components');
  for (let i = 0; i < 3; i++) w.f64(values[i]!);
}

export function writePose(w: Writer, p: Pose) {
  vector(w, p.position);
  const [s, x, y, z] = p.rotation;
  for (const component of [x, y, z, s]) w.f64(component!);
}
