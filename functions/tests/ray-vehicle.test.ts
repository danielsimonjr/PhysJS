import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  addCollider,
  createRayVehicle,
  updateRayVehicle,
  setRayVehicleWheel,
  step,
  createWasmStepper,
  getLinearVelocity,
  getAngularVelocity,
  getRayVehicleState,
  setRayVehicleState,
  addRayVehicleWheel,
  checksum,
  loadScenario,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  setBodyEnabled,
  QueryFilterFlags,
  type RayVehicleWheelOptions,
  type LoadedScenario,
} from '../src/index';

const trace = readFileSync(new URL('./fixtures/rapier-vehicle.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
const road = {
  anchor: [0, 0, 0],
  direction: [0, -1, 0],
  axle: [-1, 0, 0],
  restLength: 0.5,
  radius: 0.3,
};
const isolated: Partial<RayVehicleWheelOptions>[] = [
  {},
  { engineForce: 300 },
  { brake: 8 },
  { maxTravel: 0.12, engineForce: -210 },
  { engineForce: 900, frictionSlip: 0.5 },
  { stiffness: 42, compression: 0.4, relaxation: 1.9 },
  { steering: 0.45, engineForce: 90, sideStiffness: 1.4 },
  { steering: -0.33, brake: 4, sideStiffness: 0 },
  { stiffness: 24, maxForce: 50, brake: 50 },
  { engineForce: -350, brake: 4, frictionSlip: 5 },
  { frictionSlip: 25, brake: 20 },
  { restLength: 0.25, radius: 0.18 },
];
const v = (x = 0, y = 0, z = 0) => [x, y, z];
function pavement(s: ReturnType<typeof createWorld>, slope: number, moving = false) {
  const b = addBody(s, {
    type: moving ? 'dynamic' : 'static',
    position: v(0, -0.25),
    rotation: [Math.cos(slope / 2), 0, 0, Math.sin(slope / 2)],
    ...(moving ? { mass: 200, inertia: [60, 60, 60], linearVelocity: v(2, 0.4, 0.8) } : {}),
  });
  addCollider(s, b, {
    shape: { type: 'box', halfExtents: [40, 0.25, 40] },
    density: 1,
    contributesMass: false,
  });
  return b;
}
for (const [label, advance] of [
  ['TypeScript', step],
  ['WASM', createWasmStepper()],
] as const)
  it(
    'replays all Rapier wheel readings, impulses and chassis motion on ' + label,
    () => {
      let sample = 0;
      for (let id = 0; id < 78; id++) {
        const single = id < 72,
          mode = single ? id % 12 : id - 72;
        const dt = single && id % 24 >= 12 ? 0.01 : 0.02;
        const anchors = single
          ? [v()]
          : [v(-0.55, 0, -0.9), v(0.55, 0, -0.9), v(-0.55, 0, 0.9), v(0.55, 0, 0.9)];
        if (!single && mode === 4) anchors.push(v(-0.55), v(0.55));
        const height = single ? [0.33, 0.62, 0.73][Math.floor(id / 24)]! : 0.62;
        const velocity = single
          ? v(
              id % 3 === 0 ? 0 : id % 3 === 1 ? -1 : 0.4,
              id % 2 === 0 ? -0.6 : 0.05,
              id % 4 === 0 ? 1.1 : -0.7
            )
          : v(0.3, -0.2, 1);
        const world = createWorld({ dims: 3, gravity: v(0, single ? 0 : -9.81) });
        const ground = pavement(world, mode === 5 ? 0.14 : 0, single && mode === 10);
        const chassis = addBody(world, {
          type: 'dynamic',
          mass: 100,
          inertia: [30, 30, 30],
          position: v(0, height),
          linearVelocity: velocity,
          angularVelocity: single ? v(0.15, -0.3, 0.2) : v(),
        });
        const car = createRayVehicle(world, chassis, {
          forwardAxis: 2,
          wheels: anchors.map((anchor) => ({
            ...road,
            anchor,
            ...(single
              ? isolated[mode]
              : {
                  stiffness: 12,
                  compression: 2.2,
                  relaxation: 2.5,
                  frictionSlip: 3.3,
                  maxTravel: 0.18,
                  sideStiffness: 0.8,
                }),
          })),
        });
        for (let t = 0; t < (single ? 1 : 24); t++) {
          if (!single)
            anchors.forEach((_, i) =>
              setRayVehicleWheel(car, i, {
                engineForce: t < 16 ? (mode === 1 ? -80 : 70) : 0,
                brake: t >= 16 ? 1.2 : 0,
                steering: i === 2 || i === 3 ? (mode === 2 ? 0.22 : mode === 3 ? -0.18 : 0) : 0,
              })
            );
          const contacts = updateRayVehicle(world, car, dt);
          for (const [idx, r] of contacts.entries()) {
            const row = trace[sample++]!;
            expect(row.slice(0, 3)).toEqual([id, t, idx]);
            const actual = [
              car.speed,
              r.length,
              r.suspensionForce,
              r.forwardImpulse,
              r.sideImpulse,
              r.rotation,
              Number(!!r.hit),
              ...r.point,
              ...r.normal,
              ...r.hardPoint,
              ...getLinearVelocity(world, chassis),
              ...getAngularVelocity(world, chassis),
            ];
            expect(r.hit?.body).toBe(row[9] ? ground : undefined);
            for (const [j, x] of actual.entries())
              expect(Math.abs(x - row[j + 3]!)).toBeLessThan(j === 2 ? 0.0006 : 0.00001);
          }
          if (!single) for (let k = 0; k < 4; k++) advance(world, dt / 4);
        }
      }
      expect(sample).toBe(696);
    },
    20000
  );

it('retunes wheel geometry and repeats a JSON and YAML skid across a backend switch', () => {
  const yaml = readFileSync(new URL('../../examples/ray-vehicle.yaml', import.meta.url), 'utf8');
  const a = loadScenario(yaml, 'yaml');
  let b = loadScenario(serializeScenario(a.scenario), 'json');
  function drive(s: LoadedScenario) {
    const control = s.controllers.get('drive');
    if (control?.type !== 'rayVehicle') throw Error('missing ray vehicle');
    return control.vehicle;
  }
  const wasm = createWasmStepper();
  for (let frame = 0; frame < 12; frame++) {
    if (frame === 4)
      for (const s of [a, b]) {
        setRayVehicleWheel(drive(s), 2, {
          radius: 0.32,
          anchor: [0.7, 0.08, 0.84],
          direction: [0.05, -1, 0],
          steering: 0.2,
          engineForce: -35,
        });
        addRayVehicleWheel(drive(s), road);
      }
    if (frame === 6) b = restoreScenario(snapshotScenario(a));
    expect(updateRayVehicle(a.world, drive(a), 0.02)).toEqual(
      updateRayVehicle(b.world, drive(b), 0.02)
    );
    for (let j = 0; j < 4; j++) {
      step(a.world, 0.005);
      wasm(b.world, 0.005);
    }
    expect(checksum(a.world)).toBe(checksum(b.world));
  }
  expect(drive(a)).toEqual(drive(b));
  expect(drive(b).wheels).toHaveLength(5);
});

it('coasts on a filtered miss, excludes the chassis and commits queries together', () => {
  const world = createWorld({ dims: 3, gravity: v() });
  pavement(world, 0);
  const b = addBody(world, {
    type: 'dynamic',
    position: v(0, 0.7),
    mass: 100,
    inertia: [30, 30, 30],
    linearVelocity: v(0, 0, 1),
  });
  addCollider(world, b, {
    shape: { type: 'sphere', radius: 0.4 },
    density: 1,
    contributesMass: false,
  });
  const car = createRayVehicle(world, b);
  expect(addRayVehicleWheel(car, road)).toBe(0);
  const hit = updateRayVehicle(world, car, 0.02)[0]!;
  expect(hit.length).toBeCloseTo(0.4, 12);
  expect(hit.rotation).toBeCloseTo(1 / 15, 12);
  const air = updateRayVehicle(world, car, 0.02, { flags: QueryFilterFlags.EXCLUDE_FIXED })[0]!;
  expect(air.hit).toBeUndefined();
  expect(air.rotation).toBeCloseTo(1.99 / 15, 12);
  expect(air.suspensionForce).toBe(0);
  addRayVehicleWheel(car, { ...road, anchor: v(0.3) });
  const before = checksum(world),
    saved = getRayVehicleState(car);
  let calls = 0;
  expect(() =>
    updateRayVehicle(world, car, 0.02, {
      predicate() {
        if (++calls === 2) throw Error('second cast');
        return true;
      },
    })
  ).toThrow('second cast');
  expect(checksum(world)).toBe(before);
  expect(getRayVehicleState(car)).toEqual(saved);
  expect(() => setRayVehicleWheel(car, 1, { axle: road.direction })).toThrow('axes');
  expect(() => setRayVehicleWheel(car, -1, { radius: 1 })).toThrow('wheel');
  expect(() => setRayVehicleState(car, { ...saved, speed: NaN })).toThrow('speed');
  expect(() => updateRayVehicle(world, car, 0)).toThrow();
  expect(() => createRayVehicle(world, b, { forwardAxis: 1 })).toThrow('axes');
  expect(getRayVehicleState(car)).toEqual(saved);
  setBodyEnabled(world, b, false);
  expect(() => updateRayVehicle(world, car, 0.02)).toThrow('disabled');
});
