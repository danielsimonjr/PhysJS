import { cdr, uint32, createServiceClient, type Ros2Service } from './services';
export type { Ros2Service } from './services';
import { ros2Definition, validateRos2Topic, type Ros2Record } from './mcap';
import type { Ros2Type } from './messages';

/** Offer both names when constructing the WebSocket. */
export const ROS2_BRIDGE_PROTOCOLS = Object.freeze(['foxglove.websocket.v1', 'foxglove.sdk.v1']);

/** The subset of WebSocket required by the bridge. No DOM types are required. */
export interface Ros2Socket {
  binaryType: string;
  readonly protocol: string;
  readonly readyState: number;
  readonly bufferedAmount: number;
  send(data: string | Uint8Array<ArrayBuffer>): void;
  addEventListener(name: 'message', listener: (event: { data: unknown }) => void): void;
  addEventListener(name: 'close' | 'error', listener: () => void): void;
  removeEventListener(name: 'message', listener: (event: { data: unknown }) => void): void;
  removeEventListener(name: 'close' | 'error', listener: () => void): void;
}

export interface Ros2Topic {
  readonly topic: string;
  readonly type: Ros2Type;
}

/** A log timestamp is independent of any acquisition timestamp in the CDR payload. */
export interface Ros2Delivery extends Ros2Topic {
  readonly logTime: bigint;
  readonly data: Uint8Array;
}

export interface Ros2BridgeOptions {
  readonly publish?: readonly Ros2Topic[];
  /** Only these services may be called. Requires a server with CDR service support. */
  readonly services?: readonly Ros2Service[];
  readonly subscribe?: readonly Ros2Topic[];
  readonly onMessage?: (message: Ros2Delivery) => void;
  readonly onTime?: (nanoseconds: bigint) => void;
  readonly onStatus?: (level: number, message: string) => void;
  /** Asynchronous errors after the handshake. A protocol or transport failure ends the session. */
  readonly onError: (error: Error) => void;
  /** Outgoing socket high-water mark in bytes. Defaults to 16 MiB. */
  readonly maxBufferedBytes?: number;
}

function topics(spec: readonly Ros2Topic[] = []) {
  const map = new Map<string, Ros2Topic & { id: number }>();
  for (const { topic, type } of spec) {
    validateRos2Topic(topic);
    ros2Definition(type);
    if (map.has(topic)) throw new RangeError('duplicate ROS topic');
    map.set(topic, { topic, type, id: map.size + 1 });
  }
  return map;
}

/**
 * Attach before the first serverInfo frame. Use a dedicated application-owned socket.
 * The caller is responsible for connection deadlines, closing the socket and reconnecting.
 */
export function createRos2Bridge(socket: Ros2Socket, options: Ros2BridgeOptions) {
  const services = createServiceClient(options.services);
  const outputs = topics(options.publish),
    inputs = topics(options.subscribe);
  const { onMessage, onTime, onError, onStatus, maxBufferedBytes = 16 * 1024 * 1024 } = options;
  if (inputs.size && typeof onMessage !== 'function') throw new TypeError('expected onMessage');
  if (typeof onError !== 'function') throw new TypeError('expected onError');
  if (!Number.isSafeInteger(maxBufferedBytes) || maxBufferedBytes < 5)
    throw new RangeError('invalid maxBufferedBytes');
  if (socket.readyState > 1) throw new Error('ROS socket closed');
  const channels = new Map<number, number>();
  const subscriptions = new Map<number, Ros2Topic>();
  let last = 0;
  let connected = false,
    disposed = false,
    hasTime = false;
  let resolve!: () => void, reject!: (error: Error) => void;
  const ready = new Promise<void>((accept, fail) => {
    resolve = accept;
    reject = fail;
  });

  function control(frame: object) {
    socket.send(JSON.stringify(frame));
  }

  function detach(error?: Error) {
    if (disposed) return;
    disposed = true;
    services.dispose(error ?? new Error('ROS bridge disposed'));
    socket.removeEventListener('message', receive);
    socket.removeEventListener('close', closed);
    socket.removeEventListener('error', closed);
    if (!connected) reject(error ?? new Error('ROS bridge disposed before serverInfo'));
    else if (error) onError(error);
  }
  function closed() {
    detach(new Error('ROS socket closed'));
  }

  function binary(bytes: ArrayBuffer) {
    const view = new DataView(bytes);
    const opcode = view.getUint8(0);
    if (opcode === 2) {
      if (!hasTime || view.byteLength !== 9) throw new TypeError('invalid server time');
      onTime?.(view.getBigUint64(1, true));
      return;
    }
    if (opcode === 3 && services.enabled) return services.response(bytes);
    if (opcode !== 1) return;
    if (view.byteLength < 13) throw new TypeError('short message data');
    const subId = view.getUint32(1, true);
    const sub = subscriptions.get(subId);
    if (!sub) return; // An in-flight frame for a retired channel.
    const data = new Uint8Array(bytes, 13);
    cdr(data);
    onMessage!({ topic: sub.topic, type: sub.type, logTime: view.getBigUint64(5, true), data });
  }

  function receive(event: { data: unknown }) {
    try {
      if (
        !connected &&
        (!ROS2_BRIDGE_PROTOCOLS.includes(socket.protocol) || socket.readyState !== 1)
      )
        throw new Error('expected a Foxglove WebSocket');
      if (connected && event.data instanceof ArrayBuffer) return binary(event.data);
      if (typeof event.data !== 'string') throw new TypeError('expected a text control frame');
      const frame = JSON.parse(event.data);
      if (typeof frame?.op !== 'string') throw new TypeError('expected a control operation');
      if (!connected) {
        if (frame.op !== 'serverInfo' || !Array.isArray(frame.capabilities))
          throw new Error('expected serverInfo');
        if (
          services.enabled &&
          (!frame.capabilities.includes('services') ||
            !Array.isArray(frame.supportedEncodings) ||
            !frame.supportedEncodings.includes('cdr'))
        )
          throw new Error('server does not allow CDR services');
        if (outputs.size) {
          if (
            !frame.capabilities.includes('clientPublish') ||
            !Array.isArray(frame.supportedEncodings) ||
            !frame.supportedEncodings.includes('cdr')
          )
            throw new Error('server does not allow CDR publishing');
          control({
            op: 'advertise',
            channels: Array.from(outputs.values(), ({ id, topic, type }) => ({
              id,
              topic,
              encoding: 'cdr',
              schemaName: type,
              schemaEncoding: 'ros2msg',
              schema: ros2Definition(type),
            })),
          });
        }
        hasTime = frame.capabilities.includes('time');
        connected = true;
        resolve();
        return;
      }
      if (frame.op === 'serverInfo') throw new Error('repeated serverInfo');
      if (frame.op === 'advertise') {
        const added = [];
        for (const ch of frame.channels) {
          if (!uint32(ch.id)) throw new TypeError('invalid channel id');
          const input = inputs.get(ch.topic);
          const matches = input && ch.encoding === 'cdr' && ch.schemaName === input.type;
          const prior = channels.get(ch.id);
          if (prior !== undefined) {
            if (!matches || subscriptions.get(prior) !== input)
              throw new Error('conflicting ROS channel id');
            continue;
          }
          if (!matches) continue;
          if (!uint32(++last)) throw new RangeError('too many ROS subscriptions');
          channels.set(ch.id, last);
          subscriptions.set(last, input);
          added.push({ id: last, channelId: ch.id });
        }
        if (added.length) control({ op: 'subscribe', subscriptions: added });
      } else if (frame.op === 'unadvertise') {
        for (const id of frame.channelIds) {
          if (!uint32(id)) throw new TypeError('invalid channel id');
          const sub = channels.get(id);
          if (sub !== undefined) subscriptions.delete(sub);
          channels.delete(id);
        }
      } else if (frame.op === 'advertiseServices' && services.enabled) {
        services.advertise(frame.services);
      } else if (frame.op === 'unadvertiseServices' && services.enabled) {
        services.remove(frame.serviceIds);
      } else if (frame.op === 'serviceCallFailure' && services.enabled) {
        services.failure(frame.serviceId, frame.callId, frame.message);
      } else if (frame.op === 'status') {
        if (typeof frame.message !== 'string' || !uint32(frame.level) || frame.level > 2)
          throw new TypeError('invalid server status');
        if (frame.level === 2 && !onStatus) throw new Error(frame.message);
        onStatus?.(frame.level, frame.message);
      }
    } catch (e) {
      detach(e instanceof Error ? e : new Error(String(e)));
    }
  }
  socket.binaryType = 'arraybuffer';
  socket.addEventListener('message', receive);
  socket.addEventListener('close', closed);
  socket.addEventListener('error', closed);
  return {
    /** Resolves after server negotiation and submission of publisher declarations. */
    ready,
    get connected() {
      return connected && !disposed;
    },
    get subscriptionCount() {
      return disposed ? 0 : subscriptions.size;
    },
    /** A declared service is available only after a matching advertisement. */
    hasService: services.has,
    /** Send one encapsulated CDR request. A timeout cannot cancel remote effects. */
    async callService(name: string, request: Uint8Array, timeoutMs = 10000): Promise<Uint8Array> {
      if (!connected || disposed || socket.readyState !== 1)
        throw new Error('ROS bridge is not connected');
      return services.call(
        name,
        request,
        timeoutMs,
        maxBufferedBytes - socket.bufferedAmount,
        (bytes) => socket.send(bytes)
      );
    },
    /** False indicates backpressure. Nothing is queued by the bridge itself. */
    publish({ topic, message }: Ros2Record): boolean {
      if (!connected || disposed || socket.readyState !== 1)
        throw new Error('ROS bridge is not connected');
      const output = outputs.get(topic);
      if (!output || message.type !== output.type)
        throw new TypeError('undeclared ROS topic or type');
      cdr(message.data);
      const length = 5 + message.data.length;
      if (socket.bufferedAmount + length > maxBufferedBytes) return false;
      const data = new Uint8Array(length);
      data[0] = 1;
      new DataView(data.buffer).setUint32(1, output.id, true);
      data.set(message.data, 5);
      socket.send(data);
      return true;
    },
    /** Release publishers and subscriptions without closing the application socket. */
    dispose() {
      if (disposed) return;
      detach();
      if (!connected || socket.readyState !== 1) return;
      if (subscriptions.size)
        control({ op: 'unsubscribe', subscriptionIds: [...subscriptions.keys()] });
      if (outputs.size)
        control({ op: 'unadvertise', channelIds: Array.from(outputs.values(), (o) => o.id) });
      channels.clear();
      subscriptions.clear();
    },
  };
}
