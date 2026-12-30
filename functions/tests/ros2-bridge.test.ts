import { expect, it } from 'bun:test';
import {
  createRos2Bridge,
  readRos2Twist,
  readRos2State,
  readRos2ChangeState,
  ros2GetState,
  ros2ChangeState,
  ros2Clock,
  ros2Twist,
  ROS2_BRIDGE_PROTOCOLS,
  type Ros2BridgeOptions,
  type Ros2Delivery,
  type Ros2Socket,
} from '../src/index';

type Listener = (event: { data: unknown }) => void;
class Socket implements Ros2Socket {
  binaryType = 'blob';
  protocol = 'foxglove.websocket.v1';
  readyState = 1;
  bufferedAmount = 0;
  sent: (string | Uint8Array)[] = [];
  handlers = new Map<string, Listener>();
  addEventListener(type: string, fn: Listener) {
    this.handlers.set(type, fn);
  }
  removeEventListener(type: string, fn: Listener) {
    if (this.handlers.get(type) === fn) this.handlers.delete(type);
  }
  deliver(value: object) {
    const data = value instanceof ArrayBuffer ? value : JSON.stringify(value);
    this.handlers.get('message')?.({ data });
  }
  send(data: string | Uint8Array) {
    this.sent.push(data);
  }
  control() {
    return JSON.parse(this.sent.shift() as string);
  }
}

const hello = {
  op: 'serverInfo',
  capabilities: ['clientPublish', 'time'],
  supportedEncodings: ['cdr'],
};
const clock = { topic: '/sim/clock', type: 'rosgraph_msgs/msg/Clock' } as const;
const command = { topic: '/cmd_vel', type: 'geometry_msgs/msg/Twist' } as const;
const channel = { id: 0x89abcdef, topic: command.topic, schemaName: command.type, encoding: 'cdr' };
const input = ros2Twist(0.01, [1, -2, 3], [0, 0, -0.125]);
const pub = { topic: clock.topic, message: ros2Clock(0.125) };
const logTime = 1000000000000000043n;
function frame(id: number) {
  const data = new Uint8Array(13 + input.data.length);
  data[0] = 1;
  const view = new DataView(data.buffer);
  view.setUint32(1, id, true);
  view.setBigUint64(5, logTime, true);
  data.set(input.data, 13);
  return data.buffer;
}

function open(extra: Partial<Ros2BridgeOptions> = {}) {
  const socket = new Socket();
  const errors: Error[] = [],
    received: Ros2Delivery[] = [];
  const bridge = createRos2Bridge(socket, {
    subscribe: [command],
    publish: [clock],
    onError: (e) => errors.push(e),
    onMessage: (m) => received.push(m),
    ...extra,
  });
  return { socket, bridge, errors, received };
}

for (const protocol of ROS2_BRIDGE_PROTOCOLS)
  it('negotiates, frames and releases a clock over ' + protocol, async () => {
    const { socket, bridge, errors } = open({ maxBufferedBytes: 17 });
    socket.protocol = protocol;
    expect(socket.binaryType).toBe('arraybuffer');
    expect(() => bridge.publish(pub)).toThrow('connected');
    socket.deliver(hello);
    await bridge.ready;
    const declaration = socket.control();
    expect(declaration.op).toBe('advertise');
    expect(declaration.channels[0]).toMatchObject({
      id: 1,
      topic: clock.topic,
      schemaName: clock.type,
      schemaEncoding: 'ros2msg',
      encoding: 'cdr',
    });
    expect(declaration.channels[0].schema).toContain('MSG: builtin_interfaces/Time');
    expect(bridge.connected).toBe(true);
    socket.bufferedAmount = 1;
    expect(bridge.publish(pub)).toBe(false);
    expect(socket.sent).toHaveLength(0);
    socket.bufferedAmount = 0;
    expect(bridge.publish(pub)).toBe(true);
    expect(socket.sent.shift()).toEqual(new Uint8Array([1, 1, 0, 0, 0, ...pub.message.data]));
    expect(() => bridge.publish({ ...pub, topic: '/other' })).toThrow('type');
    expect(() => bridge.publish({ ...pub, message: input })).toThrow('type');
    expect(() =>
      bridge.publish({ ...pub, message: { ...pub.message, data: Uint8Array.of(1, 0, 0, 0) } })
    ).toThrow('XCDR1');
    bridge.dispose();
    bridge.dispose();
    expect(socket.control()).toEqual({ op: 'unadvertise', channelIds: [1] });
    expect(socket.handlers.size).toBe(0);
    expect(() => bridge.publish(pub)).toThrow('connected');
    expect(errors).toHaveLength(0);
  });

it('follows discovery, unadvertisement and reuse without routing stale frames to new commands', async () => {
  const { socket, bridge, received, errors } = open({ publish: [] });
  socket.deliver({ op: 'serverInfo', capabilities: [] });
  await bridge.ready;
  const ad = { op: 'advertise', channels: [channel] };
  socket.deliver({
    op: 'advertise',
    channels: [
      { ...channel, encoding: 'json' },
      { ...channel, schemaName: clock.type },
      { ...channel, topic: '/other' },
    ],
  });
  expect(bridge.subscriptionCount).toBe(0);
  socket.deliver(ad);
  socket.deliver(ad);
  expect(socket.control()).toEqual({
    op: 'subscribe',
    subscriptions: [{ id: 1, channelId: channel.id }],
  });
  expect(socket.sent).toHaveLength(0);
  socket.deliver(frame(1));
  socket.deliver({ op: 'unadvertise', channelIds: [channel.id] });
  expect(bridge.subscriptionCount).toBe(0);
  socket.deliver(frame(1));
  socket.deliver(ad);
  expect(socket.control()).toEqual({
    op: 'subscribe',
    subscriptions: [{ id: 2, channelId: channel.id }],
  });
  socket.deliver(frame(1));
  socket.deliver(frame(2));
  expect(received).toHaveLength(2);
  for (const event of received) {
    expect(event.logTime).toBe(logTime);
    expect(event.topic).toBe('/cmd_vel');
    expect(readRos2Twist(event.data)).toEqual({ linear: [1, -2, 3], angular: [0, 0, -0.125] });
  }
  bridge.dispose();
  expect(bridge.subscriptionCount).toBe(0);
  expect(socket.control()).toEqual({ op: 'unsubscribe', subscriptionIds: [2] });
  expect(errors).toHaveLength(0);
});

it('delivers server time and status, then retires the session on a transport error', async () => {
  const times: bigint[] = [],
    status: string[] = [];
  const { socket, bridge, errors } = open({
    onTime: (v) => times.push(v),
    onStatus: (level, s) => status.push(level + ' ' + s),
  });
  socket.deliver(hello);
  await bridge.ready;
  const time = new DataView(new ArrayBuffer(9));
  time.setUint8(0, 2);
  time.setBigUint64(1, logTime, true);
  socket.deliver(time.buffer);
  socket.deliver({ op: 'status', level: 1, message: 'busy' });
  expect(times).toEqual([logTime]);
  expect(status).toEqual(['1 busy']);
  socket.handlers.get('error')!({ data: undefined });
  expect(socket.handlers.size).toBe(0);
  expect(bridge.connected).toBe(false);
  expect(errors).toHaveLength(1);
});

it('rejects missing capabilities, unknown protocols, early disposal and disconnects before readiness', async () => {
  for (const event of ['protocol', 'close', 'dispose', 'capability', 'encoding', 'time']) {
    const { socket, bridge, errors } = open();
    if (event === 'protocol') socket.protocol = 'http';
    if (event === 'close') socket.handlers.get('close')!({ data: undefined });
    else if (event === 'dispose') bridge.dispose();
    else if (event === 'time') socket.deliver(frame(1));
    else
      socket.deliver({
        ...hello,
        capabilities: event === 'capability' ? [] : hello.capabilities,
        supportedEncodings: event === 'encoding' ? ['json'] : ['cdr'],
      });
    await expect(bridge.ready).rejects.toThrow();
    expect(bridge.connected).toBe(false);
    expect(errors).toHaveLength(0);
    expect(socket.handlers.size).toBe(0);
  }
});

it('rejects ambiguous and corrupt incoming channels before further data can arrive', async () => {
  const corrupt = frame(1);
  new DataView(corrupt).setUint8(14, 9);
  for (const message of [
    hello,
    new ArrayBuffer(0),
    frame(1).slice(0, 11),
    corrupt,
    { op: 'status', level: 2, message: 'failed' },
    { op: 'advertise', channels: [{ ...channel, id: -1 }] },
    { op: 'advertise', channels: [{ ...channel, topic: '/new' }] },
  ]) {
    const { socket, bridge, errors, received } = open();
    socket.deliver(hello);
    await bridge.ready;
    socket.deliver({ op: 'advertise', channels: [channel] });
    socket.deliver(message);
    socket.deliver(frame(1));
    expect(errors).toHaveLength(1);
    expect(received).toHaveLength(0);
    expect(bridge.subscriptionCount).toBe(0);
    expect(socket.handlers.size).toBe(0);
  }
});

it('validates the topic plan before attaching listeners', () => {
  expect(() => open({ publish: [clock, clock] })).toThrow('duplicate');
  expect(() => open({ subscribe: [{ ...command, topic: 'cmd_vel' }] })).toThrow('topic');
  expect(() => open({ maxBufferedBytes: -1 })).toThrow('maxBufferedBytes');
  const socket = new Socket();
  expect(() => createRos2Bridge(socket, { subscribe: [command], onError: () => {} })).toThrow(
    'onMessage'
  );
  expect(socket.handlers.size).toBe(0);
});

// Native WebSocket values should type-check without a transport shim.
export function attach(socket: WebSocket) {
  return createRos2Bridge(socket, { publish: [clock], onError: () => {} });
}

// ROS 2 Jazzy, rclpy.serialize_message and Cyclone DDS. The change request
// carries TRANSITION_ACTIVATE. State 3 is PRIMARY_STATE_ACTIVE.
const active = new Uint8Array(Buffer.from('00010000030000000700000061637469766500', 'hex'));
const activate = new Uint8Array(Buffer.from('00010000030000000100000000', 'hex'));
const ok = Uint8Array.of(0, 1, 0, 0, 1);
const query = { name: '/robot/get_state', type: 'lifecycle_msgs/srv/GetState', id: 0 };
const change = {
  name: '/robot/change_state',
  type: 'lifecycle_msgs/srv/ChangeState',
  id: 0xdeadbeef,
};
const discovery = {
  op: 'advertiseServices',
  services: [query, { ...change, request: { encoding: 'cdr' }, response: { encoding: 'cdr' } }],
};

function changedByte(data: Uint8Array, i: number, value: number) {
  const copy = data.slice();
  copy[i] = value;
  return copy;
}

function managed() {
  const env = open({ publish: [], services: [query, change], maxBufferedBytes: 29 });
  env.socket.deliver({ ...hello, capabilities: ['services'] });
  env.socket.deliver(discovery);
  return env;
}

function reply(id: number, callId: number, data: Uint8Array) {
  const buf = new Uint8Array(data.length + 16);
  buf.set([3, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 99, 100, 114]);
  const view = new DataView(buf.buffer);
  view.setUint32(1, id, true);
  view.setUint32(5, callId, true);
  buf.set(data, 16);
  return buf.buffer;
}

it('encodes lifecycle requests and reads Jazzy states with bounds and endianness checks', () => {
  expect(ros2GetState()).toEqual(Uint8Array.of(0, 1, 0, 0, 0));
  expect(ros2ChangeState(3)).toEqual(activate);
  expect(ros2ChangeState(2, 'à').slice(8)).toEqual(Uint8Array.of(3, 0, 0, 0, 195, 160, 0));
  expect(readRos2State(active)).toEqual({ id: 3, label: 'active' });
  const big = active.slice();
  big[1] = 0;
  big.subarray(8, 12).reverse();
  expect(readRos2State(big)).toEqual({ id: 3, label: 'active' });
  expect(readRos2ChangeState(ok)).toBe(true);
  expect(readRos2ChangeState(Uint8Array.of(0, 0, 0, 3, 0, 0, 0, 0))).toBe(false);
  expect(() => readRos2ChangeState(Uint8Array.of(0, 1, 0, 0, 2))).toThrow();
  expect(() => readRos2ChangeState(ok.slice(0, 4))).toThrow();
  for (const i of [-1, 256, 2.5, NaN]) expect(() => ros2ChangeState(i)).toThrow();
  for (const data of [
    active.slice(0, 12),
    active.subarray(0, 18),
    changedByte(active, 8, 0xff),
    changedByte(active, 18, 3),
    changedByte(active, 13, 0),
    changedByte(active, 13, 0xff),
    changedByte(active, 3, 0xff),
  ])
    expect(() => readRos2State(data)).toThrow();
});

it('routes simultaneous lifecycle calls by ID across subscriptions, including out-of-order responses', async () => {
  const { bridge, socket, errors, received } = managed();
  await bridge.ready;
  socket.deliver(discovery);
  socket.deliver({ op: 'advertise', channels: [channel] });
  expect(socket.control().op).toBe('subscribe');
  expect(bridge.hasService(change.name)).toBe(true);
  const write = bridge.callService(change.name, ros2ChangeState(3));
  const read = bridge.callService(query.name, ros2GetState());
  expect(socket.sent.shift()).toEqual(
    Uint8Array.of(2, 239, 190, 173, 222, 1, 0, 0, 0, 3, 0, 0, 0, 99, 100, 114, ...activate)
  );
  expect(socket.sent.shift()).toEqual(
    Uint8Array.of(2, 0, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 99, 100, 114, 0, 1, 0, 0, 0)
  );
  socket.deliver(reply(query.id, 2, active));
  socket.deliver(frame(1));
  socket.deliver(reply(change.id, 1, ok));
  expect(readRos2State(await read).label).toBe('active');
  expect(readRos2ChangeState(await write)).toBe(true);
  expect(received).toHaveLength(1);
  bridge.dispose();
  expect(bridge.hasService(query.name)).toBe(false);
  expect(errors).toHaveLength(0);
});

it('ignores late replies after timeout, failure and service ID reuse', async () => {
  const { bridge, socket, errors } = managed();
  await bridge.ready;
  await expect(bridge.callService(query.name, ros2GetState(), 1)).rejects.toThrow('timed out');
  const write = bridge.callService(change.name, activate);
  const read = bridge.callService(query.name, ros2GetState());
  socket.deliver({ op: 'unadvertiseServices', serviceIds: [change.id] });
  expect(bridge.hasService(change.name)).toBe(false);
  await expect(write).rejects.toThrow('removed');
  socket.deliver(discovery);
  const next = bridge.callService(change.name, activate);
  socket.deliver(reply(query.id, 1, active));
  socket.deliver(reply(change.id, 2, ok));
  socket.deliver({
    op: 'serviceCallFailure',
    serviceId: query.id,
    callId: 3,
    message: 'not ready',
  });
  await expect(read).rejects.toThrow('not ready');
  socket.deliver(reply(change.id, 4, changedByte(ok, 4, 0)));
  expect(readRos2ChangeState(await next)).toBe(false);
  expect(bridge.connected).toBe(true);
  bridge.dispose();
  expect(errors).toHaveLength(0);
});

it('limits service calls to connected, declared, matching CDR services and the socket buffer', async () => {
  expect(() => open({ services: [query, query] })).toThrow('duplicate');
  expect(() => open({ services: [{ ...change, type: clock.type }] })).toThrow('service type');
  for (const info of [
    hello,
    { ...hello, capabilities: ['services'], supportedEncodings: ['json'] },
  ]) {
    const { bridge, socket } = open({ services: [change], publish: [] });
    socket.deliver(info);
    await expect(bridge.ready).rejects.toThrow('CDR services');
  }
  const { bridge, socket } = open({ services: [change], publish: [], maxBufferedBytes: 29 });
  await expect(bridge.callService(change.name, activate)).rejects.toThrow('connected');
  socket.deliver({ ...hello, capabilities: ['services'] });
  await bridge.ready;
  socket.deliver({
    op: 'advertiseServices',
    services: [
      query,
      { ...change, type: query.type },
      { ...change, response: { encoding: 'json' } },
    ],
  });
  expect(bridge.hasService(change.name)).toBe(false);
  expect(bridge.hasService(query.name)).toBe(false);
  await expect(bridge.callService(change.name, activate)).rejects.toThrow('unavailable');
  socket.deliver(discovery);
  await expect(bridge.callService(change.name, activate, 0)).rejects.toThrow('timeout');
  await expect(bridge.callService(change.name, activate.slice(0, 3))).rejects.toThrow('XCDR1');
  socket.bufferedAmount = 1;
  await expect(bridge.callService(change.name, activate)).rejects.toThrow('backpressure');
  expect(socket.sent).toHaveLength(0);
  socket.bufferedAmount = 0;
  socket.send = () => {
    throw new Error('write error');
  };
  await expect(bridge.callService(change.name, activate)).rejects.toThrow('write error');
  bridge.dispose();
});

it('settles all pending calls on disposal, disconnect and invalid service replies', async () => {
  for (const event of [
    'dispose',
    'close',
    reply(query.id, 1, ok),
    reply(change.id, 1, changedByte(ok, 1, 3)),
    reply(change.id, 1, ok).slice(0, 15),
    { op: 'advertiseServices', services: [{ ...query, id: change.id }] },
    { op: 'unadvertiseServices', serviceIds: [-1] },
  ] as const) {
    const { bridge, socket, errors } = managed();
    await bridge.ready;
    const a = bridge.callService(change.name, activate);
    const b = bridge.callService(query.name, ros2GetState());
    const calls = Promise.allSettled([a, b]);
    if (event === 'dispose') bridge.dispose();
    else if (event === 'close') socket.handlers.get('close')!({ data: undefined });
    else socket.deliver(event);
    expect((await calls).map((c) => c.status)).toEqual(['rejected', 'rejected']);
    expect(errors).toHaveLength(event === 'dispose' ? 0 : 1);
    expect(socket.handlers.size).toBe(0);
    expect(bridge.hasService(query.name)).toBe(false);
  }
});
