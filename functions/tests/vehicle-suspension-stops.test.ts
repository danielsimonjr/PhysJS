import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import document from '../../examples/vehicle-suspension-stops.json' with { type: 'json' };
import {
  addBody,
  applyForce,
  applyVehicle,
  checksum,
  createVehicle,
  createWasmStepper,
  createWorld,
  getVehicleSuspensionState,
  loadScenario,
  restoreScenario,
  serializeScenario,
  setAxisLocks,
  setBodyEnabled,
  snapshotScenario,
  step,
  type LoadedScenario,
  type VehicleOptions,
  type VehicleSuspensionStops,
} from '../src/index';

const options = document.controllers[0]!.options as unknown as VehicleOptions;
const { shock, wishbone, ...base } = options.suspension!;
const stops = shock!.stops!;
const wasm = createWasmStepper();
function setup(
  kind: 'guide' | 'shock' | 'pivot' | 'linkage',
  curves: VehicleSuspensionStops = stops
) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { iterations: 48 } });
  const chassis = addBody(world, {
    type: 'dynamic',
    mass: 1200,
    inertia: [800, 1500, 600],
    position: [0, 0.604, 0],
  });
  setAxisLocks(world, chassis, { translation: [true, true, true], rotation: true });
  const vehicle = createVehicle(world, chassis, {
    ...options,
    suspension: {
      ...base,
      ...((kind === 'guide' || kind === 'linkage') && { stops: curves }),
      ...(kind === 'pivot' || kind === 'linkage' ? { wishbone: wishbone! } : {}),
      ...((kind === 'shock' || kind === 'linkage') && { shock: { ...shock!, stops: curves } }),
    },
  });
  const active = vehicle.struts![1]!;
  for (const s of vehicle.struts!) {
    for (const b of [s.body, s.wishbone?.upper.body, s.wishbone?.lower.body]) {
      if (b === undefined) continue;
      if (active !== s) setBodyEnabled(world, b, false);
      else if (kind === 'pivot')
        setAxisLocks(world, b, { translation: [true, true, false], rotation: true });
    }
  }
  const read = () => getVehicleSuspensionState(world, vehicle)[1]!;
  return { world, active, read };
}

it('solves implicit bump and rebound loads on the guide or between shock eyes in one step', () => {
  const dt = 0.01;
  for (const [q, force, elasticEnergy] of [
    [0.268, 820, 3.83],
    [0.337, -2600, 0.48 + 4.88 + 17.9],
    [0.245, 3800, 3.83 + 12.08 + 30 + 19],
  ] as const) {
    for (const kind of ['guide', 'shock'] as const) {
      const { world, read, active } = setup(kind);
      const v = (q - 0.3) / dt;
      const spring = 30000 * (0.3 - q) - 1800 * v;
      applyForce(world, active.body, [0, spring + force - (40 * v) / dt, 0]);
      (kind === 'guide' ? step : wasm)(world, dt);
      const a = read(),
        s = a.stops ?? a.damper!.stops!;
      expect(s.engaged).toBe(force > 0 ? 'bump' : 'rebound');
      expect(s.force).toBeCloseTo(force, 7);
      expect(s.elasticForce).toBeCloseTo(force, 7);
      expect(s.elasticEnergy).toBeCloseTo(elasticEnergy, 8);
      expect(a.length).toBeCloseTo(q, 10);
      expect(a.springForce + a.stopForce).toBeCloseTo(spring + force, 7);
      if (a.damper)
        expect(a.damper.elasticEnergy).toBeCloseTo(15000 * (0.3 - q) ** 2 + elasticEnergy, 8);
    }
  }
}, 30000);

it('sums independent guide and shock stops on a yielding wishbone', () => {
  const { world, read, active } = setup('linkage');
  const dt = 0.005;
  applyForce(world, active.body, [0, 65000, 0]);
  step(world, dt);
  const a = read(),
    guide = a.stops!,
    shock = a.damper!.stops!;
  expect(guide.engaged).toBe('bump');
  expect(shock.engaged).toBe('bump');
  expect(guide.force).toBeGreaterThan(0);
  // Initially coaxial, both rows see the same entering axis and hub velocity.
  expect(guide.force).toBeCloseTo(shock.force, 6);
  expect(a.stopForce).toBeCloseTo(guide.force, 6);
  expect(a.springForce).toBeCloseTo(30000 * (0.3 - a.length) - 1800 * a.speed + shock.force, 5);
  expect(a.force[1]).toBeCloseTo((40 * a.velocity[1]!) / dt - 65000, 5);
}, 30000);

it('retains the rigid hard stop after the compliant buffer has saturated', () => {
  const { world, read, active } = setup('guide');
  applyForce(world, active.body, [0, 150000, 0]);
  step(world, 0.01);
  const a = read();
  expect(a.length).toBeCloseTo(0.16, 9);
  expect(a.stops!.force).toBeCloseTo(3800, 7);
  expect(a.stopForce - a.stops!.force).toBeCloseTo(60800, 6);
  expect(a.force[1]).toBeCloseTo(-94000, 6);
}, 30000);

it('checks the isolated guided shock against a full native bump and rebound', () => {
  const rows = readFileSync(
    new URL('./fixtures/chrono-suspension-stops.csv', import.meta.url),
    'utf8'
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((x) => x.split(',').map(Number));
  expect(rows).toHaveLength(186);
  const expected = rows.filter((r) => r[0] === 0 && r[1] === 1000 && r[2]! <= 120);
  expect(expected).toHaveLength(13);
  const { world, read, active } = setup('shock');
  for (let i = 1; i <= 120; i++) {
    applyForce(world, active.body, [0, i <= 60 ? 2600 : -2400, 0]);
    step(world, 0.001);
    if (i !== expected[0]![2]) continue;
    const e = expected.shift()!,
      a = read();
    expect(a.length).toBeCloseTo(e[10]!, 9);
    expect(a.speed).toBeCloseTo(e[11]!, 8);
    expect(a.springForce).toBeCloseTo(e[12]!, 5);
    expect(a.damper!.stops!.force).toBeCloseTo(e[13]!, 5);
  }
  expect(expected).toHaveLength(0);
}, 60000);

for (const advance of [step, wasm]) {
  it(
    'balances kinetic, elastic, viscous and plastic work on cyclic loading ' +
      (advance === step ? 'TS' : 'Wasm'),
    () => {
      // Constrain both arm centers and the carrier to common Z translation.
      const { world, read, active } = setup('pivot');
      const dt = 0.005,
        k = 210000,
        c = 700,
        Y = 350,
        mass = 48;
      let d = 0,
        p = 0,
        v = 0,
        work = 0;
      for (const F of [10000, -20000, 0, 11000, -2000, 0]) {
        const trial =
          (mass * v + dt * (F - 2 * k * (d - p))) / (mass + 2 * c * dt + 2 * k * dt ** 2);
        const stress = k * (d + dt * trial - p);
        const plastic = Math.abs(stress) > Y;
        const next = plastic
          ? (mass * v + dt * (F - 2 * Math.sign(stress) * Y)) / (mass + 2 * c * dt)
          : trial;
        const offset = plastic ? d + dt * next - (Math.sign(stress) * Y) / k : p;
        const elastic = d + dt * next - offset;
        const plasticLoss = Y * Math.abs(offset - p);
        work += plasticLoss;
        applyForce(world, active.body, [0, 0, F]);
        advance(world, dt);
        const a = read(),
          u = a.linkage!.upper,
          l = a.linkage!.lower;
        expect(a.velocity[2]).toBeCloseTo(next, 9);
        for (const eye of [u, l]) {
          expect(eye.plasticOffset![2]).toBeCloseTo(offset, 10);
          expect(eye.plasticWork).toBeCloseTo(work, 9);
          expect(eye.elasticEnergy).toBeCloseTo(0.5 * k * elastic ** 2, 9);
          expect(eye.dampingPower).toBeCloseTo(c * next ** 2, 7);
          expect(eye.pivotForce[2]).toBeCloseTo(-k * elastic - c * next, 7);
        }
        const energyChange =
          0.5 * mass * (next ** 2 - v ** 2) + u.elasticEnergy + l.elasticEnergy - k * (d - p) ** 2;
        const numerical = 0.5 * mass * (next - v) ** 2 + k * (elastic - (d - p)) ** 2;
        expect(F * dt * next).toBeCloseTo(
          energyChange + numerical + 2 * plasticLoss + dt * (u.dampingPower + l.dampingPower),
          8
        );
        d += dt * next;
        v = next;
        p = offset;
      }
      expect(work).toBeGreaterThan(1);
    },
    60000
  );
}

it('restarts a loaded plastic pivot and offset shock exactly through JSON, YAML and a checkpoint', () => {
  const input = loadScenario(JSON.stringify(document), 'json');
  const scene = loadScenario(serializeScenario(input.scenario, 'yaml'), 'yaml');
  function run(s: LoadedScenario, impact = false) {
    const c = s.controllers.get('controller');
    if (c?.type !== 'wheeled') throw Error('missing controller');
    const v = c.vehicle;
    if (impact) applyForce(s.world, v.struts![1]!.body, [0, 0, 220000]);
    applyVehicle(s.world, v, { gear: 0, steering: 0, throttle: 0, brake: 0 }, 0.001);
    step(s.world, 0.001);
    return getVehicleSuspensionState(s.world, v);
  }
  const a = run(scene, true);
  expect(a[1]!.linkage!.upper.plasticWork).toBeGreaterThan(0);
  const copy = restoreScenario(snapshotScenario(scene));
  expect(run(copy)).toEqual(run(scene));
  expect(checksum(copy.world)).toEqual(checksum(scene.world));
}, 60000);

it('rejects invalid forces, undefined curves and stops outside the geometric stroke', () => {
  const bad: VehicleSuspensionStops[] = [
    {},
    { bump: { length: 0.19, curve: [] } },
    {
      bump: {
        length: 0.2,
        curve: [
          [0.01, 0],
          [0.02, 1],
        ],
      },
    },
    ...[
      [
        [0, 0],
        [0, 3],
      ],
      [
        [0, 0],
        [0.1, -1],
      ],
      [
        [0, 0],
        [0.1, 1],
        [0.2, 0.5],
      ],
      [
        [0, 0],
        [0.1, 0],
      ],
    ].map((curve) => ({ bump: { length: 0.2, curve } })),
    {
      bump: {
        length: 0.12,
        curve: [
          [0, 0],
          [0.01, 2],
        ],
      },
    },
    { bump: stops.rebound!, rebound: stops.bump! },
  ];
  for (const item of bad) expect(() => setup('guide', item)).toThrow();
  const doc = structuredClone(document);
  doc.controllers[0]!.options.suspension.wishbone.bushing.yieldForce[0] = 0;
  expect(() => loadScenario(JSON.stringify(doc), 'json')).toThrow();
}, 30000);
