import { expect, it } from 'bun:test';
import {
  createRos2Bridge,
  readRos2Twist,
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
