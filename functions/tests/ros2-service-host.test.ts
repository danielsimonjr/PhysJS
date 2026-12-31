import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  checksum,
  createRos2Bridge,
  createRos2ServiceHost,
  createWorld,
  getPosition,
  readRos2ChangeState,
  readRos2ChangeStateRequest,
  readRos2Empty,
  readRos2SetBoolRequest,
  readRos2SetBoolResponse,
  readRos2State,
  readRos2TriggerResponse,
  restore,
  ROS2_BRIDGE_PROTOCOLS,
  ros2ChangeState,
  ros2ChangeStateResponse,
  ros2Empty,
  ros2GetState,
  ros2SetBoolRequest,
  ros2SetBoolResponse,
  ros2StateResponse,
  ros2TriggerRequest,
  ros2TriggerResponse,
  snapshot,
  step,
  type Ros2Socket,
} from '../src/index';

type Listener = (event: { data: unknown }) => void;

class LoopbackSocket implements Ros2Socket {
  binaryType = 'blob';
  protocol: string;
  readyState = 1;
  bufferedAmount = 0;
  peer?: LoopbackSocket;
  handlers = new Map<string, Listener>();

  constructor(protocol = 'foxglove.websocket.v1') {
    this.protocol = protocol;
  }

  addEventListener(type: string, fn: Listener) {
    this.handlers.set(type, fn);
  }

  removeEventListener(type: string, fn: Listener) {
    if (this.handlers.get(type) === fn) this.handlers.delete(type);
  }

  send(data: string | Uint8Array<ArrayBuffer>) {
    const peer = this.peer;
    if (!peer || peer.readyState !== 1) return;
    const delivered =
      typeof data === 'string'
        ? data
        : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    peer.handlers.get('message')?.({ data: delivered });
  }

  close() {
    this.readyState = 3;
    this.handlers.get('close')?.({ data: undefined });
    if (this.peer && this.peer.readyState === 1) {
      this.peer.readyState = 3;
      this.peer.handlers.get('close')?.({ data: undefined });
    }
  }
}

function loopbackPair(protocol = 'foxglove.websocket.v1') {
  const client = new LoopbackSocket(protocol);
  const server = new LoopbackSocket(protocol);
  client.peer = server;
  server.peer = client;
  return { client, server };
}

describe('ROS 2 service hosting and std_srvs/lifecycle server codecs', () => {
  it('encodes and decodes Jazzy lifecycle and std_srvs XCDR1 payloads with endianness and bounds checks', () => {
    // ROS 2 Jazzy Cyclone DDS reference bytes from ros2-bridge.test.ts.
    const active = new Uint8Array(Buffer.from('00010000030000000700000061637469766500', 'hex'));
    const activate = new Uint8Array(Buffer.from('00010000030000000100000000', 'hex'));
    const ok = Uint8Array.of(0, 1, 0, 0, 1);

    expect(ros2StateResponse(3, 'active')).toEqual(active);
    expect(readRos2ChangeStateRequest(activate)).toEqual({ id: 3, label: '' });
    expect(ros2ChangeStateResponse(true)).toEqual(ok);
    expect(ros2ChangeStateResponse(false)).toEqual(Uint8Array.of(0, 1, 0, 0, 0));

    // std_srvs/srv/Empty
    const empty = ros2Empty();
    expect(empty).toEqual(Uint8Array.of(0, 1, 0, 0, 0));
    expect(() => readRos2Empty(empty)).not.toThrow();
    expect(() => readRos2Empty(Uint8Array.of(0, 0, 0, 3, 0, 0, 0, 0))).not.toThrow();
    expect(() => readRos2Empty(Uint8Array.of(0, 1, 0, 0, 1))).toThrow(TypeError);

    // std_srvs/srv/Trigger
    expect(ros2TriggerRequest()).toEqual(empty);
    const trig = ros2TriggerResponse(true, 'reset ok');
    expect(readRos2TriggerResponse(trig)).toEqual({ success: true, message: 'reset ok' });
    const trigBE = trig.slice();
    trigBE[1] = 0;
    trigBE.subarray(8, 12).reverse();
    expect(readRos2TriggerResponse(trigBE)).toEqual({ success: true, message: 'reset ok' });

    // std_srvs/srv/SetBool
    const sbReq = ros2SetBoolRequest(true);
    expect(sbReq).toEqual(Uint8Array.of(0, 1, 0, 0, 1));
    expect(readRos2SetBoolRequest(sbReq)).toBe(true);
    expect(readRos2SetBoolRequest(Uint8Array.of(0, 0, 0, 3, 0, 0, 0, 0))).toBe(false);
    const sbRes = ros2SetBoolResponse(false, 'paused: café');
    expect(readRos2SetBoolResponse(sbRes)).toEqual({ success: false, message: 'paused: café' });

    // Validation errors.
    expect(() => ros2StateResponse(-1, 'x')).toThrow(RangeError);
    expect(() => ros2StateResponse(256, 'x')).toThrow(RangeError);
    expect(() => ros2ChangeStateResponse(1 as never)).toThrow(TypeError);
    expect(() => ros2SetBoolRequest(1 as never)).toThrow(TypeError);
    expect(() => readRos2SetBoolRequest(Uint8Array.of(0, 1, 0, 0, 2))).toThrow(TypeError);
    expect(() =>
      readRos2TriggerResponse(Uint8Array.of(0, 1, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 0))
    ).toThrow(TypeError);
  });

  for (const protocol of ROS2_BRIDGE_PROTOCOLS) {
    it(`hosts live simulation reset, pause and lifecycle services end-to-end over ${protocol}`, async () => {
      const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
      const ball = addBody(world, { type: 'dynamic', position: [0, 2, 0] });
      addCollider(world, ball, { shape: { type: 'sphere', radius: 0.2 }, density: 1 });
      const initialSnap = snapshot(world);
      const initialHash = checksum(world);
      let paused = false;
      let lifecycleState = { id: 1, label: 'unconfigured' };

      const { client, server } = loopbackPair(protocol);
      const clientErrors: Error[] = [];
      const serverErrors: Error[] = [];

      const bridge = createRos2Bridge(client, {
        services: [
          { name: '/sim/reset', type: 'std_srvs/srv/Trigger' },
          { name: '/sim/pause', type: 'std_srvs/srv/SetBool' },
          { name: '/sim/ping', type: 'std_srvs/srv/Empty' },
          { name: '/sim/get_state', type: 'lifecycle_msgs/srv/GetState' },
          { name: '/sim/change_state', type: 'lifecycle_msgs/srv/ChangeState' },
        ],
        onError: (e) => clientErrors.push(e),
      });

      const host = createRos2ServiceHost(server, {
        name: 'PhysJS Sim',
        sessionId: 'sim-1',
        onError: (e) => serverErrors.push(e),
        services: [
          {
            name: '/sim/reset',
            type: 'std_srvs/srv/Trigger',
            handler: (req) => {
              readRos2Empty(req);
              restore(world, initialSnap);
              return ros2TriggerResponse(true, 'world restored');
            },
          },
          {
            name: '/sim/pause',
            type: 'std_srvs/srv/SetBool',
            handler: (req) => {
              paused = readRos2SetBoolRequest(req);
              return ros2SetBoolResponse(true, paused ? 'paused' : 'running');
            },
          },
          {
            name: '/sim/ping',
            type: 'std_srvs/srv/Empty',
            handler: (req) => {
              readRos2Empty(req);
              return ros2Empty();
            },
          },
          {
            name: '/sim/get_state',
            type: 'lifecycle_msgs/srv/GetState',
            handler: (req) => {
              readRos2Empty(req);
              return ros2StateResponse(lifecycleState.id, lifecycleState.label);
            },
          },
          {
            name: '/sim/change_state',
            type: 'lifecycle_msgs/srv/ChangeState',
            handler: (req) => {
              const tr = readRos2ChangeStateRequest(req);
              if (tr.id === 3) {
                lifecycleState = { id: 3, label: 'active' };
                return ros2ChangeStateResponse(true);
              }
              return ros2ChangeStateResponse(false);
            },
          },
        ],
      });

      await bridge.ready;
      expect(host.active).toBe(true);
      expect(host.serviceCount).toBe(5);
      expect(bridge.hasService('/sim/reset')).toBe(true);
      expect(bridge.hasService('/sim/pause')).toBe(true);

      // Step world forward, pause via service, then reset via service.
      for (let i = 0; i < 10; i++) step(world, 1 / 60);
      expect(getPosition(world, ball)[1]!).toBeLessThan(1.9);

      const pauseReply = readRos2SetBoolResponse(
        await bridge.callService('/sim/pause', ros2SetBoolRequest(true))
      );
      expect(pauseReply).toEqual({ success: true, message: 'paused' });
      expect(paused).toBe(true);

      const resetReply = readRos2TriggerResponse(
        await bridge.callService('/sim/reset', ros2TriggerRequest())
      );
      expect(resetReply).toEqual({ success: true, message: 'world restored' });
      expect(checksum(world)).toBe(initialHash);

      readRos2Empty(await bridge.callService('/sim/ping', ros2Empty()));

      expect(
        readRos2ChangeState(await bridge.callService('/sim/change_state', ros2ChangeState(3)))
      ).toBe(true);
      expect(readRos2State(await bridge.callService('/sim/get_state', ros2GetState()))).toEqual({
        id: 3,
        label: 'active',
      });

      host.dispose();
      expect(host.active).toBe(false);
      expect(host.serviceCount).toBe(0);
      expect(bridge.hasService('/sim/reset')).toBe(false);
      bridge.dispose();
      expect(clientErrors).toHaveLength(0);
      expect(serverErrors).toHaveLength(0);
    });
  }

  it('handles concurrent out-of-order async calls, dynamic advertise/unadvertise, failures and backpressure', async () => {
    const { client, server } = loopbackPair();
    const clientErrors: Error[] = [];
    const serverErrors: Error[] = [];
    const bridge = createRos2Bridge(client, {
      services: [
        { name: '/sim/slow', type: 'std_srvs/srv/Trigger' },
        { name: '/sim/fast', type: 'std_srvs/srv/Trigger' },
        { name: '/sim/fail', type: 'std_srvs/srv/Trigger' },
        { name: '/sim/dynamic', type: 'std_srvs/srv/SetBool' },
      ],
      onError: (e) => clientErrors.push(e),
    });

    let releaseSlow!: () => void;
    const slowGate = new Promise<void>((r) => {
      releaseSlow = r;
    });

    const host = createRos2ServiceHost(server, {
      maxBufferedBytes: 64,
      onError: (e) => serverErrors.push(e),
      services: [
        {
          name: '/sim/slow',
          type: 'std_srvs/srv/Trigger',
          handler: async () => {
            await slowGate;
            return ros2TriggerResponse(true, 'slow');
          },
        },
        {
          name: '/sim/fast',
          type: 'std_srvs/srv/Trigger',
          handler: () => ros2TriggerResponse(true, 'fast'),
        },
        {
          name: '/sim/fail',
          type: 'std_srvs/srv/Trigger',
          handler: () => {
            throw new Error('boom');
          },
        },
      ],
    });
    await bridge.ready;

    // Concurrent calls: /sim/fast finishes while /sim/slow is pending.
    const slowPromise = bridge.callService('/sim/slow', ros2TriggerRequest());
    const fastReply = readRos2TriggerResponse(
      await bridge.callService('/sim/fast', ros2TriggerRequest())
    );
    expect(fastReply).toEqual({ success: true, message: 'fast' });

    // Handler exception maps to serviceCallFailure and rejects the client call cleanly.
    await expect(bridge.callService('/sim/fail', ros2TriggerRequest())).rejects.toThrow('boom');

    // Backpressure on host rejects cleanly without crashing either side.
    server.bufferedAmount = 60;
    await expect(bridge.callService('/sim/fast', ros2TriggerRequest())).rejects.toThrow(
      'backpressure'
    );
    server.bufferedAmount = 0;

    // Release /sim/slow and verify correlation.
    releaseSlow();
    expect(readRos2TriggerResponse(await slowPromise)).toEqual({ success: true, message: 'slow' });

    // Dynamic advertise & unadvertise at runtime.
    expect(bridge.hasService('/sim/dynamic')).toBe(false);
    const id = host.advertiseService({
      name: '/sim/dynamic',
      type: 'std_srvs/srv/SetBool',
      handler: (req) => ros2SetBoolResponse(readRos2SetBoolRequest(req), 'ok'),
    });
    expect(id).toBeGreaterThan(0);
    expect(host.hasService('/sim/dynamic')).toBe(true);
    expect(bridge.hasService('/sim/dynamic')).toBe(true);
    expect(
      readRos2SetBoolResponse(await bridge.callService('/sim/dynamic', ros2SetBoolRequest(true)))
    ).toEqual({ success: true, message: 'ok' });

    expect(host.unadvertiseService('/sim/dynamic')).toBe(true);
    expect(host.unadvertiseService('/sim/dynamic')).toBe(false);
    expect(bridge.hasService('/sim/dynamic')).toBe(false);

    // Late async response after unadvertiseService must be ignored without sending.
    let releaseStale!: () => void;
    host.advertiseService({
      name: '/sim/dynamic',
      type: 'std_srvs/srv/SetBool',
      handler: async () => {
        await new Promise<void>((r) => {
          releaseStale = r;
        });
        return ros2SetBoolResponse(true, 'late');
      },
    });
    const staleCall = bridge.callService('/sim/dynamic', ros2SetBoolRequest(true));
    host.unadvertiseService('/sim/dynamic');
    await expect(staleCall).rejects.toThrow('removed');
    releaseStale();
    await new Promise((r) => setTimeout(r, 5));

    host.dispose();
    bridge.dispose();
    expect(clientErrors).toHaveLength(0);
    expect(serverErrors).toHaveLength(0);
  });

  it('validates service host options and rejects bad requests cleanly', () => {
    const { server } = loopbackPair();
    expect(() =>
      createRos2ServiceHost(server, {
        services: [{ name: 'bad_topic', type: 'std_srvs/srv/Empty', handler: () => ros2Empty() }],
      })
    ).toThrow();
    expect(() =>
      createRos2ServiceHost(server, {
        services: [{ name: '/a', type: 'std_msgs/msg/String', handler: () => ros2Empty() }],
      })
    ).toThrow('service type');
    expect(() =>
      createRos2ServiceHost(server, {
        services: [
          { name: '/a', type: 'std_srvs/srv/Empty', handler: () => ros2Empty() },
          { name: '/a', type: 'std_srvs/srv/Empty', handler: () => ros2Empty() },
        ],
      })
    ).toThrow('duplicate');
    expect(() => createRos2ServiceHost(server, { maxBufferedBytes: 10 })).toThrow(RangeError);
    expect(server.handlers.size).toBe(0);

    // Reject unknown service IDs, non-CDR encodings, bad XCDR1 payloads, invalid handler replies,
    // and support shared-socket mode (sendServerInfo: false) + clean disconnect handling.
    const sent: (string | Uint8Array)[] = [];
    const errors: Error[] = [];
    const sharedServer: Ros2Socket & {
      handlers: Map<string, Listener>;
      deliver: (data: unknown) => void;
    } = {
      binaryType: 'blob',
      protocol: 'foxglove.websocket.v1',
      readyState: 1,
      bufferedAmount: 0,
      handlers: new Map(),
      addEventListener(type, fn) {
        this.handlers.set(type, fn);
      },
      removeEventListener(type, fn) {
        if (this.handlers.get(type) === fn) this.handlers.delete(type);
      },
      send(data) {
        sent.push(data);
      },
      deliver(data) {
        this.handlers.get('message')?.({ data });
      },
    };
    const host = createRos2ServiceHost(sharedServer, {
      sendServerInfo: false,
      onError: (e) => errors.push(e),
      services: [
        {
          name: '/sim/bad_reply',
          type: 'std_srvs/srv/Empty',
          handler: () => Uint8Array.of(9, 9, 9, 9),
        },
      ],
    });
    // First control message is advertiseServices (no serverInfo sent).
    expect(JSON.parse(sent.shift() as string).op).toBe('advertiseServices');

    // Text control frames and non-opcode-2 binary frames are ignored on shared sockets.
    sharedServer.deliver(JSON.stringify({ op: 'subscribe', subscriptions: [] }));
    sharedServer.deliver(Uint8Array.of(1, 0, 0, 0, 0).buffer);
    expect(sent).toHaveLength(0);

    // Unknown service ID -> serviceCallFailure.
    const makeReq = (serviceId: number, callId: number, enc: string, payload: Uint8Array) => {
      const encBytes = new TextEncoder().encode(enc);
      const buf = new Uint8Array(13 + encBytes.length + payload.length);
      const view = new DataView(buf.buffer);
      buf[0] = 2;
      view.setUint32(1, serviceId, true);
      view.setUint32(5, callId, true);
      view.setUint32(9, encBytes.length, true);
      buf.set(encBytes, 13);
      buf.set(payload, 13 + encBytes.length);
      return buf.buffer;
    };
    sharedServer.deliver(makeReq(999, 1, 'cdr', ros2Empty()));
    expect(JSON.parse(sent.shift() as string)).toEqual({
      op: 'serviceCallFailure',
      serviceId: 999,
      callId: 1,
      message: 'ROS service unavailable',
    });

    // Non-CDR encoding -> serviceCallFailure.
    sharedServer.deliver(makeReq(1, 2, 'json', ros2Empty()));
    expect(JSON.parse(sent.shift() as string)).toEqual({
      op: 'serviceCallFailure',
      serviceId: 1,
      callId: 2,
      message: 'expected CDR service request',
    });

    // Bad XCDR1 request payload -> serviceCallFailure.
    sharedServer.deliver(makeReq(1, 3, 'cdr', Uint8Array.of(9, 9, 9, 9)));
    expect(JSON.parse(sent.shift() as string)).toEqual({
      op: 'serviceCallFailure',
      serviceId: 1,
      callId: 3,
      message: 'expected encapsulated XCDR1 data',
    });

    // Handler returning invalid CDR -> serviceCallFailure asynchronously.
    sharedServer.deliver(makeReq(1, 4, 'cdr', ros2Empty()));
    // Wait one microtask tick for Promise.resolve().then(...)
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(JSON.parse(sent.shift() as string)).toEqual({
          op: 'serviceCallFailure',
          serviceId: 1,
          callId: 4,
          message: 'invalid CDR service response',
        });
        sharedServer.handlers.get('close')?.({ data: undefined });
        expect(host.active).toBe(false);
        expect(errors).toHaveLength(1);
        expect(sharedServer.handlers.size).toBe(0);
        resolve();
      }, 5);
    });
  });
});
