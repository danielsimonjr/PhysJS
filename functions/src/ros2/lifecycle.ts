import { Writer } from './writer';
import { cdr } from './services';

/** Jazzy lifecycle_msgs/srv/GetState request. ROS inserts one octet for an empty structure. */
export function ros2GetState() {
  return Uint8Array.of(0, 1, 0, 0, 0);
}

/** lifecycle_msgs/srv/ChangeState request with an unsigned transition ID and optional label. */
export function ros2ChangeState(id: number, label = '') {
  if (!Number.isInteger(id) || id < 0 || id > 255) throw new RangeError('invalid transition id');
  const out = new Writer(true);
  out.byte(id);
  out.text(label);
  return out.finish();
}

function validate(data: Uint8Array, size: number) {
  // Some DDS implementations include the declared alignment padding.
  if (
    data[2] !== 0 ||
    data[3]! > 3 ||
    (data.length !== size && (data.length !== size + data[3]! || data.length % 4 !== 0))
  )
    throw new TypeError('invalid lifecycle response length');
}

/** Decode the lifecycle_msgs/State field of a GetState response. */
export function readRos2State(data: Uint8Array) {
  cdr(data);
  if (data.length < 13) throw new TypeError('short lifecycle state');
  const n = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(8, data[1] === 1);
  validate(data, 12 + n);
  if (n === 0 || data[11 + n] !== 0 || data.subarray(12, 11 + n).includes(0))
    throw new TypeError('invalid lifecycle label');
  return {
    id: data[4]!,
    label: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      data.subarray(12, 11 + n)
    ),
  };
}

/** A negative ChangeState response is a valid result from the service. */
export function readRos2ChangeState(data: Uint8Array): boolean {
  cdr(data);
  validate(data, 5);
  if (data[4] !== 0 && data[4] !== 1) throw new TypeError('invalid change state response');
  return data[4] === 1;
}

/** Encode a lifecycle_msgs/srv/GetState response carrying `lifecycle_msgs/msg/State`. */
export function ros2StateResponse(id: number, label: string): Uint8Array {
  if (!Number.isInteger(id) || id < 0 || id > 255) throw new RangeError('invalid state id');
  const out = new Writer(true);
  out.byte(id);
  out.text(label);
  return out.finish();
}

/** Decode a lifecycle_msgs/srv/ChangeState request carrying `lifecycle_msgs/msg/Transition`. */
export function readRos2ChangeStateRequest(data: Uint8Array): { id: number; label: string } {
  return readRos2State(data);
}

/** Encode a lifecycle_msgs/srv/ChangeState response boolean. */
export function ros2ChangeStateResponse(success: boolean): Uint8Array {
  if (typeof success !== 'boolean') throw new TypeError('expected boolean change state result');
  return Uint8Array.of(0, 1, 0, 0, success ? 1 : 0);
}
