import { Writer } from './writer';
import { cdr } from './services';

const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function checkLength(data: Uint8Array, size: number) {
  if (
    data[2] !== 0 ||
    data[3]! > 3 ||
    (data.length !== size && (data.length !== size + data[3]! || data.length % 4 !== 0))
  )
    throw new TypeError('invalid std_srvs payload length');
}

function writeBoolAndMessage(success: boolean, message: string): Uint8Array {
  if (typeof success !== 'boolean') throw new TypeError('expected boolean success flag');
  const out = new Writer(true);
  out.byte(success ? 1 : 0);
  out.text(message);
  return out.finish();
}

function readBoolAndMessage(data: Uint8Array): { success: boolean; message: string } {
  cdr(data);
  if (data.length < 13) throw new TypeError('short std_srvs response');
  if (data[4] !== 0 && data[4] !== 1) throw new TypeError('invalid std_srvs boolean');
  const n = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(8, data[1] === 1);
  checkLength(data, 12 + n);
  if (n === 0 || data[11 + n] !== 0 || data.subarray(12, 11 + n).includes(0))
    throw new TypeError('invalid std_srvs message');
  return {
    success: data[4] === 1,
    message: utf8.decode(data.subarray(12, 11 + n)),
  };
}

/** Encode an empty XCDR1 struct (`std_srvs/srv/Empty` request/response). */
export function ros2Empty(): Uint8Array {
  return Uint8Array.of(0, 1, 0, 0, 0);
}

/** Validate an empty XCDR1 struct (`std_srvs/srv/Empty` request/response). */
export function readRos2Empty(data: Uint8Array): void {
  cdr(data);
  checkLength(data, 5);
  if (data[4] !== 0) throw new TypeError('invalid empty payload');
}

/** Encode a `std_srvs/srv/Trigger` request. */
export function ros2TriggerRequest(): Uint8Array {
  return ros2Empty();
}

/** Encode a `std_srvs/srv/Trigger` response. */
export function ros2TriggerResponse(success: boolean, message = ''): Uint8Array {
  return writeBoolAndMessage(success, message);
}

/** Decode a `std_srvs/srv/Trigger` response (little- or big-endian XCDR1). */
export function readRos2TriggerResponse(data: Uint8Array): { success: boolean; message: string } {
  return readBoolAndMessage(data);
}

/** Encode a `std_srvs/srv/SetBool` request. */
export function ros2SetBoolRequest(data: boolean): Uint8Array {
  if (typeof data !== 'boolean') throw new TypeError('expected boolean SetBool data');
  return Uint8Array.of(0, 1, 0, 0, data ? 1 : 0);
}

/** Decode a `std_srvs/srv/SetBool` request (little- or big-endian XCDR1). */
export function readRos2SetBoolRequest(data: Uint8Array): boolean {
  cdr(data);
  checkLength(data, 5);
  if (data[4] !== 0 && data[4] !== 1) throw new TypeError('invalid SetBool request');
  return data[4] === 1;
}

/** Encode a `std_srvs/srv/SetBool` response. */
export function ros2SetBoolResponse(success: boolean, message = ''): Uint8Array {
  return writeBoolAndMessage(success, message);
}

/** Decode a `std_srvs/srv/SetBool` response (little- or big-endian XCDR1). */
export function readRos2SetBoolResponse(data: Uint8Array): { success: boolean; message: string } {
  return readBoolAndMessage(data);
}
