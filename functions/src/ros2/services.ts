import { validateRos2Topic } from './mcap';

export interface Ros2Service {
  /** Fully qualified name such as /controller/get_state. */
  readonly name: string;
  /** ROS interface such as lifecycle_msgs/srv/GetState. */
  readonly type: string;
}

export function uint32(n: unknown): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
}

export function cdr(data: Uint8Array) {
  if (
    !(data instanceof Uint8Array) ||
    data.length < 4 ||
    data[0] !== 0 ||
    (data[1] !== 0 && data[1] !== 1)
  )
    throw new TypeError('expected encapsulated XCDR1 data');
}

interface PendingCall {
  readonly serviceId: number;
  readonly timer: ReturnType<typeof setTimeout>;
  readonly resolve: (data: Uint8Array) => void;
  readonly reject: (error: Error) => void;
}

/** Foxglove v1 service client. Call IDs are never reused within a session. */
export function createServiceClient(declarations: readonly Ros2Service[] = []) {
  const wanted = new Map<string, string>();
  for (const { name, type } of declarations) {
    validateRos2Topic(name);
    if (typeof type !== 'string' || !/^[a-z][a-z0-9_]*\/srv\/[A-Z][A-Za-z0-9]*$/.test(type))
      throw new TypeError('expected ROS service type');
    if (wanted.has(name)) throw new TypeError('duplicate ROS service');
    wanted.set(name, type);
  }

  const ids = new Map<string, number>();
  const names = new Map<number, string>();
  const pending = new Map<number, PendingCall>();
  let last = 0;

  function take(callId: number, serviceId: number) {
    const call = pending.get(callId);
    if (!call) return; // Timeout, unadvertisement or duplicate response.
    if (call.serviceId !== serviceId) throw new Error('mismatched ROS service response');
    clearTimeout(call.timer);
    pending.delete(callId);
    return call;
  }

  function reject(error: Error, id?: number) {
    for (const [callId, call] of pending) {
      if (id === undefined || id === call.serviceId) take(callId, call.serviceId)!.reject(error);
    }
  }

  return {
    enabled: wanted.size > 0,
    has: (name: string) => ids.has(name),
    advertise(
      services: readonly {
        id: number;
        name: string;
        type: string;
        request?: { encoding: string };
        response?: { encoding: string };
      }[]
    ) {
      if (!Array.isArray(services)) throw new TypeError('expected ROS services');
      for (const { id, name, type, request, response } of services) {
        if (!uint32(id)) throw new TypeError('invalid service id');
        const matches =
          wanted.has(name) &&
          wanted.get(name) === type &&
          (!request || request.encoding === 'cdr') &&
          (!response || response.encoding === 'cdr');
        if (
          (names.has(id) && (!matches || names.get(id) !== name)) ||
          (matches && ids.has(name) && ids.get(name) !== id)
        )
          throw new Error('conflicting ROS service');
        if (!matches) continue;
        ids.set(name, id);
        names.set(id, name);
      }
    },
    remove(serviceIds: readonly number[]) {
      if (!Array.isArray(serviceIds)) throw new TypeError('expected ROS service ids');
      for (const id of serviceIds) {
        if (!uint32(id)) throw new TypeError('invalid service id');
        const name = names.get(id);
        if (!name) continue;
        names.delete(id);
        ids.delete(name);
        reject(new Error('ROS service removed'), id);
      }
    },
    dispose(error: Error) {
      ids.clear();
      names.clear();
      reject(error);
    },
    call(
      name: string,
      request: Uint8Array,
      timeoutMs: number,
      available: number,
      send: (bytes: Uint8Array<ArrayBuffer>) => void
    ) {
      const id = ids.get(name);
      if (id === undefined) throw new Error('ROS service unavailable');
      cdr(request);
      if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 0x7fffffff)
        throw new RangeError('invalid ROS service timeout');
      if (16 + request.byteLength > available) throw new Error('ROS service backpressure');
      const callId = ++last;
      if (!uint32(callId)) throw new RangeError('too many ROS calls');
      const frame = new Uint8Array(16 + request.byteLength);
      const view = new DataView(frame.buffer);
      frame[0] = 2;
      view.setUint32(1, id, true);
      view.setUint32(5, callId, true);
      view.setUint32(9, 3, true);
      frame.set([99, 100, 114], 13); // cdr
      frame.set(request, 16);
      return new Promise<Uint8Array>((resolve, fail) => {
        const timer = setTimeout(
          () => take(callId, id)?.reject(new Error('ROS service timed out')),
          timeoutMs
        );
        pending.set(callId, { serviceId: id, timer, resolve, reject: fail });
        try {
          send(frame);
        } catch (error) {
          take(callId, id);
          fail(error);
        }
      });
    },
    failure(id: number, callId: number, message: string) {
      if (!uint32(id) || !uint32(callId) || typeof message !== 'string')
        throw new TypeError('invalid ROS service failure');
      take(callId, id)?.reject(new Error(message));
    },
    response(bytes: ArrayBuffer) {
      const view = new DataView(bytes);
      if (bytes.byteLength < 9) throw new TypeError('short service response');
      const id = view.getUint32(1, true),
        callId = view.getUint32(5, true);
      if (!pending.has(callId)) return;
      if (
        bytes.byteLength < 16 ||
        view.getUint32(9, true) !== 3 ||
        view.getUint8(13) !== 99 ||
        view.getUint8(14) !== 100 ||
        view.getUint8(15) !== 114
      )
        throw new TypeError('expected CDR service response');
      const data = new Uint8Array(bytes, 16);
      cdr(data);
      take(callId, id)!.resolve(data);
    },
  };
}
