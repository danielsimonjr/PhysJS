import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  chronoFmiFrameValues,
  chronoFmiVector,
  chronoFmiQuaternion,
  createWasmStepper,
  createWorld,
  fmiBodyFrame,
  getAngularVelocity,
  getLinearVelocity,
  readChronoFmiFrame,
  readChronoFmiMovingFrame,
  setKinematicOriginTarget,
  startFmi3,
  step,
  stepFmiWorld,
  type Fmi3Instance,
  type Fmi3Description,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/chrono-fmi-frames.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => line.split(',').map(Number));
const wasm = createWasmStepper();
function delta(a: readonly number[], b: readonly number[]) {
  return Math.max(...a.map((x, i) => Math.abs(x - b[i]!)));
}
it('matches 96 native ChFrameMoving compositions including negative quaternion lifts and rotating offsets', () => {
  expect(rows.length).toBe(96);
  let max = 0;
  for (const r of rows) {
    const dims = r[0] === 2 ? 2 : 3;
    function rot(i: number) {
      return dims === 2 ? [2 * Math.atan2(r[i + 3]!, r[i]!)] : r.slice(i, i + 4);
    }
    const w = createWorld({ dims });
    const b = addBody(w, {
      type: 'kinematic-velocity',
      position: r.slice(1, 1 + dims),
      rotation: rot(4),
      linearVelocity: r.slice(8, 8 + dims),
      angularVelocity: r.slice(dims === 2 ? 13 : 11, 14),
    });
    const frame = fmiBodyFrame(w, b, { position: r.slice(14, 14 + dims), rotation: rot(17) });
    const values = chronoFmiFrameValues('spindle', frame);
    const unpacked = readChronoFmiMovingFrame({ real: (key) => values[key]! }, 'spindle');
    const result = [...Object.values(values), ...unpacked.angularVelocity];
    expect(result).toHaveLength(17);
    max = Math.max(
      max,
      delta(result, r.slice(21)),
      delta(unpacked.linearVelocity, r.slice(28, 31))
    );
  }
  expect(max).toBeLessThan(1e-12);
});

it('distinguishes orientation from its derivative and detects malformed frames', () => {
  expect(chronoFmiVector('wheel.force')).toEqual([
    'wheel.force.x',
    'wheel.force.y',
    'wheel.force.z',
  ]);
  expect(chronoFmiQuaternion('hub.rot')).toEqual([
    'hub.rot.e0',
    'hub.rot.e1',
    'hub.rot.e2',
    'hub.rot.e3',
  ]);
  const pose = { position: [1, 2, 3], rotation: [-1, 0, 0, 0] };
  const data = chronoFmiFrameValues('a', pose);
  const reader = { real: (key: string) => data[key] ?? 0 };
  expect(Object.keys(data)).toHaveLength(7);
  expect(readChronoFmiFrame(reader, 'a')).toEqual(pose);
  data['a.rot_dt.e0'] = 1;
  expect(() => readChronoFmiMovingFrame(reader, 'a')).toThrow('tangent');
  expect(() => chronoFmiFrameValues('', pose)).toThrow('field name');
  expect(() => chronoFmiFrameValues('a', { ...pose, rotation: [0, 0, 0, 0] })).toThrow('unit');
  expect(() => chronoFmiFrameValues('a', { ...pose, position: [0, NaN, 0] })).toThrow('non-finite');
});

function rig() {
  const values = chronoFmiFrameValues('hub', {
    position: [0, 0, 0],
    rotation: [1, 0, 0, 0],
    linearVelocity: [0, 0, 0],
    angularVelocity: [0, 0, 0],
  });
  const keys = Object.keys(values);
  const model: Fmi3Description = {
    modelName: 'probe',
    modelIdentifier: 'probe',
    instantiationToken: 't',
    variableStep: true,
    state: true,
    serializedState: true,
    variables: [...keys, ...chronoFmiVector('load')].map((name, reference) => ({
      name,
      reference,
      causality: reference < keys.length ? 'input' : 'output',
      type: 'Float64',
      variability: 'continuous',
      unit: null,
      array: false,
      initial: null,
    })),
  };
  let count = 0;
  const host: Fmi3Instance = {
    enterInitializationMode: () => 'ok',
    exitInitializationMode: () => 'ok',
    terminate: () => 'ok',
    reset: () => 'ok',
    getFmuState: () => Uint8Array.of(count),
    setFmuState(bytes) {
      count = bytes[0]!;
      return 'ok';
    },
    getFloat64(refs) {
      return Float64Array.from(refs, (i) => (i === keys.length + 1 ? 6 : 0));
    },
    setFloat64(refs, x) {
      values[keys[refs[0]!]!] = x[0]!;
      return 'ok';
    },
    doStep(t, h) {
      count++;
      return {
        lastSuccessfulTime: t + h,
        eventHandlingNeeded: false,
        earlyReturn: false,
        terminateSimulation: false,
      };
    },
  };
  return { session: startFmi3(model, host), values, count: () => count };
}
for (const [label, advance] of [
  ['TypeScript', step],
  ['WASM', wasm],
] as const) {
  it('sends the marker pose and applies the returned force at its offset on ' + label, () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [3, 3, 3] });
    const { session, values, count } = rig();
    const link = {
      session,
      bodies: [
        {
          body,
          chronoFrame: { name: 'hub', position: [2, 0, 0] },
          force: chronoFmiVector('load'),
        },
      ],
    };
    expect(() =>
      stepFmiWorld(world, 0.1, [{ ...link, inputs: { 'hub.pos.x': 0 } }], advance)
    ).toThrow('duplicate');
    expect(count()).toBe(0);
    expect(() =>
      stepFmiWorld(world, 0.1, [link], () => {
        throw Error('stop');
      })
    ).toThrow('stop');
    expect(count()).toBe(0);
    expect(session.steps).toBe(0);
    stepFmiWorld(world, 0.1, [link], advance);
    expect(values['hub.pos.x']).toBe(2);
    expect(values['hub.rot.e0']).toBe(1);
    expect(getLinearVelocity(world, body)[1]).toBeCloseTo(0.3, 12);
    expect(getAngularVelocity(world, body)[2]).toBeCloseTo(0.4, 12);
  });
  it(
    'samples authored origin velocity after a prescribed motion with an offset mass center on ' +
      advance.name,
    () => {
      const w = createWorld({ dims: 2, gravity: [0, 0] });
      const body = addBody(w, { type: 'kinematic-position', massFrame: 'automatic' });
      addCollider(w, body, {
        shape: { type: 'circle', radius: 0.1 },
        density: 1,
        offset: [0.5, 0],
      });
      setKinematicOriginTarget(w, body, { position: [2, 3], rotation: [0.2] });
      advance(w, 0.1);
      const marker = fmiBodyFrame(w, body, { position: [0.5, 0] });
      expect(
        delta(marker.position, [2 + 0.5 * Math.cos(0.2), 3 + 0.5 * Math.sin(0.2), 0])
      ).toBeLessThan(1e-12);
      expect(
        delta(marker.linearVelocity, [
          (1.5 + 0.5 * Math.cos(0.2)) / 0.1,
          (3 + 0.5 * Math.sin(0.2)) / 0.1,
          0,
        ])
      ).toBeLessThan(1e-12);
      expect(delta(marker.angularVelocity, [0, 0, 2])).toBeLessThan(1e-12);
    }
  );
}
