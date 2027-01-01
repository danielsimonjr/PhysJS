import { ROS2_BRIDGE_PROTOCOLS, type Ros2Socket } from './bridge';
import { validateRos2Topic } from './mcap';
import { cdr, uint32, type Ros2Service } from './services';

const SERVICE_TYPE = /^[a-z][a-z0-9_]*\/srv\/[A-Z][A-Za-z0-9]*$/;

/** Request or response schema descriptor advertised over Foxglove WebSocket v1. */
export interface Ros2ServiceSchema {
  readonly encoding?: 'cdr';
  readonly schemaName: string;
  readonly schemaEncoding: string;
  readonly schema: string;
}

/** One hosted ROS 2 service binding with its XCDR1 request/response handler. */
export interface Ros2HostedService extends Ros2Service {
  readonly handler: (request: Uint8Array) => Uint8Array | Promise<Uint8Array>;
  readonly request?: Ros2ServiceSchema;
  readonly response?: Ros2ServiceSchema;
}

/** Options for hosting ROS 2 services over a Foxglove WebSocket v1 connection. */
export interface Ros2ServiceHostOptions {
  /** Server name announced in `serverInfo`. Defaults to `'PhysJS'`. */
  readonly name?: string;
  readonly sessionId?: string;
  readonly metadata?: Readonly<Record<string, string>>;
  readonly services?: readonly Ros2HostedService[];
  /** Outgoing socket high-water mark in bytes. Defaults to 16 MiB. */
  readonly maxBufferedBytes?: number;
  /** Asynchronous transport or framing errors after attach. */
  readonly onError?: (error: Error) => void;
  /** Send `serverInfo` immediately on attach. Set `false` when sharing a socket that sends its own handshake. */
  readonly sendServerInfo?: boolean;
}

const BUILTIN_SCHEMAS: Readonly<
  Record<string, { readonly request: string; readonly response: string }>
> = {
  'std_srvs/srv/Empty': {
    request: '',
    response: '',
  },
  'std_srvs/srv/Trigger': {
    request: '',
    response: 'bool success\nstring message\n',
  },
  'std_srvs/srv/SetBool': {
    request: 'bool data\n',
    response: 'bool success\nstring message\n',
  },
  'lifecycle_msgs/srv/GetState': {
    request: '',
    response:
      'lifecycle_msgs/State current_state\n================================================================================\nMSG: lifecycle_msgs/State\nuint8 id\nstring label\n',
  },
  'lifecycle_msgs/srv/ChangeState': {
    request:
      'lifecycle_msgs/Transition transition\n================================================================================\nMSG: lifecycle_msgs/Transition\nuint8 id\nstring label\n',
    response: 'bool success\n',
  },
};

function defaultSchema(type: string, side: 'request' | 'response'): Ros2ServiceSchema {
  const builtin = BUILTIN_SCHEMAS[type];
  return {
    encoding: 'cdr',
    schemaName: `${type}_${side === 'request' ? 'Request' : 'Response'}`,
    schemaEncoding: 'ros2msg',
    schema: builtin ? builtin[side] : '',
  };
}

function normalizeSchema(
  type: string,
  side: 'request' | 'response',
  schema?: Ros2ServiceSchema
): Required<Ros2ServiceSchema> {
  if (!schema) {
    const fallback = defaultSchema(type, side);
    return {
      encoding: 'cdr',
      schemaName: fallback.schemaName,
      schemaEncoding: fallback.schemaEncoding,
      schema: fallback.schema,
    };
  }
  if (schema.encoding !== undefined && schema.encoding !== 'cdr')
    throw new TypeError('only CDR service encoding is supported');
  if (
    typeof schema.schemaName !== 'string' ||
    typeof schema.schemaEncoding !== 'string' ||
    typeof schema.schema !== 'string'
  )
    throw new TypeError('invalid ROS service schema');
  return {
    encoding: 'cdr',
    schemaName: schema.schemaName,
    schemaEncoding: schema.schemaEncoding,
    schema: schema.schema,
  };
}

function validateHostedService(service: Ros2HostedService) {
  if (!service || typeof service !== 'object') throw new TypeError('expected ROS hosted service');
  validateRos2Topic(service.name);
  if (typeof service.type !== 'string' || !SERVICE_TYPE.test(service.type))
    throw new TypeError('expected ROS service type');
  if (typeof service.handler !== 'function')
    throw new TypeError('expected ROS service handler function');
  return {
    name: service.name,
    type: service.type,
    handler: service.handler,
    request: normalizeSchema(service.type, 'request', service.request),
    response: normalizeSchema(service.type, 'response', service.response),
  };
}

interface HostedEntry {
  readonly id: number;
  readonly name: string;
  readonly type: string;
  readonly handler: (request: Uint8Array) => Uint8Array | Promise<Uint8Array>;
  readonly request: Required<Ros2ServiceSchema>;
  readonly response: Required<Ros2ServiceSchema>;
  active: boolean;
}

function toAdvertisement(entry: HostedEntry) {
  return {
    id: entry.id,
    name: entry.name,
    type: entry.type,
    request: entry.request,
    response: entry.response,
  };
}

function encodeServiceResponse(
  serviceId: number,
  callId: number,
  payload: Uint8Array
): Uint8Array<ArrayBuffer> {
  const frame = new Uint8Array(16 + payload.byteLength);
  const view = new DataView(frame.buffer);
  frame[0] = 3; // ServiceCallResponse
  view.setUint32(1, serviceId, true);
  view.setUint32(5, callId, true);
  view.setUint32(9, 3, true);
  frame.set([99, 100, 114], 13); // 'cdr'
  frame.set(payload, 16);
  return frame;
}

/**
 * Host ROS 2 services over a Foxglove WebSocket v1 server socket.
 * Advertises CDR services, dispatches incoming `ServiceCallRequest` frames (opcode 2)
 * concurrently to registered handlers, and replies with `ServiceCallResponse` (opcode 3)
 * or `serviceCallFailure` control frames.
 */
export function createRos2ServiceHost(socket: Ros2Socket, options: Ros2ServiceHostOptions = {}) {
  const {
    name = 'PhysJS',
    sessionId,
    metadata,
    services = [],
    maxBufferedBytes = 16 * 1024 * 1024,
    onError,
    sendServerInfo = true,
  } = options;
  if (typeof name !== 'string' || !name.length) throw new TypeError('expected server name');
  if (sessionId !== undefined && typeof sessionId !== 'string')
    throw new TypeError('expected string sessionId');
  if (metadata !== undefined && (typeof metadata !== 'object' || metadata === null))
    throw new TypeError('expected metadata record');
  if (onError !== undefined && typeof onError !== 'function')
    throw new TypeError('expected onError function');
  if (typeof sendServerInfo !== 'boolean') throw new TypeError('expected boolean sendServerInfo');
  if (!Number.isSafeInteger(maxBufferedBytes) || maxBufferedBytes < 17)
    throw new RangeError('invalid maxBufferedBytes');
  if (!Array.isArray(services)) throw new TypeError('expected ROS services array');
  if (socket.readyState !== 1) throw new Error('ROS socket is not open');
  if (socket.protocol && !ROS2_BRIDGE_PROTOCOLS.includes(socket.protocol))
    throw new Error('expected a Foxglove WebSocket');

  const byName = new Map<string, HostedEntry>();
  const byId = new Map<number, HostedEntry>();
  const inFlight = new Set<string>();
  let lastId = 0;
  let disposed = false;

  const initial: HostedEntry[] = [];
  for (const spec of services) {
    const validated = validateHostedService(spec);
    if (byName.has(validated.name)) throw new TypeError('duplicate ROS service');
    const id = ++lastId;
    if (!uint32(id)) throw new RangeError('too many ROS services');
    const entry: HostedEntry = { id, ...validated, active: true };
    byName.set(entry.name, entry);
    byId.set(entry.id, entry);
    initial.push(entry);
  }

  function control(frame: object) {
    socket.send(JSON.stringify(frame));
  }

  function sendFailure(serviceId: number, callId: number, message: string) {
    if (disposed || socket.readyState !== 1) return;
    control({ op: 'serviceCallFailure', serviceId, callId, message });
  }

  function detach(error?: Error) {
    if (disposed) return;
    disposed = true;
    for (const entry of byId.values()) entry.active = false;
    byName.clear();
    byId.clear();
    inFlight.clear();
    socket.removeEventListener('message', receive);
    socket.removeEventListener('close', closed);
    socket.removeEventListener('error', closed);
    if (error) onError?.(error);
  }

  function closed() {
    detach(new Error('ROS socket closed'));
  }

  function handleBinary(view: DataView, raw: Uint8Array) {
    if (view.byteLength < 1) throw new TypeError('empty binary frame');
    const opcode = view.getUint8(0);
    if (opcode !== 2) return; // Ignore non-service-call client frames on shared sockets.
    if (view.byteLength < 9) throw new TypeError('short service call request');
    const serviceId = view.getUint32(1, true);
    const callId = view.getUint32(5, true);
    if (
      view.byteLength < 16 ||
      view.getUint32(9, true) !== 3 ||
      view.getUint8(13) !== 99 ||
      view.getUint8(14) !== 100 ||
      view.getUint8(15) !== 114
    ) {
      sendFailure(serviceId, callId, 'expected CDR service request');
      return;
    }
    const entry = byId.get(serviceId);
    if (!entry || !entry.active) {
      sendFailure(serviceId, callId, 'ROS service unavailable');
      return;
    }
    const payload = raw.subarray(16);
    try {
      cdr(payload);
    } catch (error) {
      sendFailure(serviceId, callId, error instanceof Error ? error.message : String(error));
      return;
    }
    const key = `${serviceId}:${callId}`;
    if (inFlight.has(key)) {
      sendFailure(serviceId, callId, 'duplicate ROS call id');
      return;
    }
    inFlight.add(key);
    const requestCopy = payload.slice();
    void Promise.resolve()
      .then(() => entry.handler(requestCopy))
      .then(
        (response) => {
          inFlight.delete(key);
          if (disposed || !entry.active || socket.readyState !== 1) return;
          try {
            cdr(response);
          } catch {
            sendFailure(serviceId, callId, 'invalid CDR service response');
            return;
          }
          if (socket.bufferedAmount + 16 + response.byteLength > maxBufferedBytes) {
            sendFailure(serviceId, callId, 'ROS service response backpressure');
            return;
          }
          try {
            socket.send(encodeServiceResponse(serviceId, callId, response));
          } catch (error) {
            detach(error instanceof Error ? error : new Error(String(error)));
          }
        },
        (error) => {
          inFlight.delete(key);
          if (disposed || !entry.active || socket.readyState !== 1) return;
          sendFailure(serviceId, callId, error instanceof Error ? error.message : String(error));
        }
      );
  }

  function receive(event: { data: unknown }) {
    try {
      if (event.data instanceof ArrayBuffer) {
        handleBinary(new DataView(event.data), new Uint8Array(event.data));
        return;
      }
      if (ArrayBuffer.isView(event.data)) {
        const view = new DataView(event.data.buffer, event.data.byteOffset, event.data.byteLength);
        const raw = new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength);
        handleBinary(view, raw);
        return;
      }
      // Text client control frames (e.g., subscribe/advertise) are ignored when sharing a socket.
    } catch (error) {
      detach(error instanceof Error ? error : new Error(String(error)));
    }
  }

  socket.binaryType = 'arraybuffer';
  socket.addEventListener('message', receive);
  socket.addEventListener('close', closed);
  socket.addEventListener('error', closed);

  if (sendServerInfo) {
    control({
      op: 'serverInfo',
      name,
      capabilities: ['services'],
      supportedEncodings: ['cdr'],
      ...(sessionId !== undefined && { sessionId }),
      ...(metadata !== undefined && { metadata }),
    });
  }
  if (initial.length) {
    control({ op: 'advertiseServices', services: initial.map(toAdvertisement) });
  }

  return {
    get active() {
      return !disposed;
    },
    get serviceCount() {
      return disposed ? 0 : byName.size;
    },
    hasService(serviceName: string) {
      return !disposed && byName.has(serviceName);
    },
    /** Advertise an additional service at runtime and return its Foxglove service ID. */
    advertiseService(service: Ros2HostedService): number {
      if (disposed || socket.readyState !== 1) throw new Error('ROS service host is not active');
      const validated = validateHostedService(service);
      if (byName.has(validated.name)) throw new TypeError('duplicate ROS service');
      const id = ++lastId;
      if (!uint32(id)) throw new RangeError('too many ROS services');
      const entry: HostedEntry = { id, ...validated, active: true };
      byName.set(entry.name, entry);
      byId.set(entry.id, entry);
      control({ op: 'advertiseServices', services: [toAdvertisement(entry)] });
      return id;
    },
    /** Unadvertise a hosted service by name. Any in-flight response for it is discarded. */
    unadvertiseService(serviceName: string): boolean {
      if (disposed) return false;
      const entry = byName.get(serviceName);
      if (!entry) return false;
      entry.active = false;
      byName.delete(serviceName);
      byId.delete(entry.id);
      if (socket.readyState === 1) control({ op: 'unadvertiseServices', serviceIds: [entry.id] });
      return true;
    },
    /** Withdraw all hosted services and detach listeners without closing the socket. */
    dispose() {
      if (disposed) return;
      const ids = Array.from(byId.keys());
      detach();
      if (ids.length && socket.readyState === 1) {
        control({ op: 'unadvertiseServices', serviceIds: ids });
      }
    },
  };
}
