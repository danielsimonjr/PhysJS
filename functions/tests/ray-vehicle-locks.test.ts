import { it, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  createWorld,
  addBody,
  addCollider,
  setAxisLocks,
  createRayVehicle,
  updateRayVehicle,
  getLinearVelocity,
  getAngularVelocity,
  step,
  createWasmStepper,
  checksum,
} from '../src/index';

// Each block of 64 cases spans every world-axis lock mask. Odd blocks
// add chassis yaw and a driven second wheel. The first wheel always brakes.
function fixture(id: number) {
  const mode = id >> 6,
    translation = [1, 2, 4].map((bit) => !!(bit & id)),
    rotation = [8, 16, 32].map((bit) => !!(bit & id));
  const moving = mode >= 2,
    slope = moving ? 0.095 : 0,
    dt = 0.0125,
    height = 0.585;
  const velocity = [0.75, -0.2, 1.25].map((x, k) => (translation[k] ? 0 : x));
  const spin = [-0.28, 0.43, 0.17].map((x, k) => (rotation[k] ? 0 : x));
  const yaw = mode % 2 ? 0.41 : 0;
  const inertia = [12, 25, 48];
  const wheels = [
    [0.4, 0, 0.52],
    [-0.4, 0, -0.52],
  ]
    .slice(0, (mode % 2) + 1)
    .map((anchor, i) => ({
      anchor,
      direction: [0, -1, 0],
      axle: [-1, 0, 0],
      restLength: 0.5,
      radius: 0.3,
      steering: i ? -0.22 : 0.35,
      stiffness: 25,
      compression: 0.9,
      relaxation: 1.3,
      frictionSlip: 12,
      sideStiffness: 0.75,
      engineForce: i ? -215 : 0,
      brake: i ? 0 : 120,
    }));
  const roadLinear = translation.map((v) => (mode >= 6 ? !v : mode >= 4 && v)),
    roadAngular = rotation.map((v) => (mode >= 6 ? !v : mode >= 4 && v));
  const roadVelocity = [2, 0.4, 0.8].map((v, k) => (roadLinear[k] ? 0 : v));
  const roadSpin = [0.63, -0.55, 0.33].map((v, k) => (mode < 4 || roadAngular[k] ? 0 : v));

  const vec = (x = 0, y = 0, z = 0) => [x, y, z];
  const s = createWorld({ dims: 3, initialBodyCapacity: 2, gravity: [0, 0, 0] });
  const road = addBody(s, {
    type: moving ? 'dynamic' : 'static',
    position: vec(0, -0.25, 0),
    rotation: [Math.cos(slope / 2), 0, 0, Math.sin(slope / 2)],
    ...(moving
      ? {
          mass: 200,
          inertia: [60, 60, 60],
          linearVelocity: roadVelocity,
          angularVelocity: roadSpin,
        }
      : {}),
  });
  if (moving) setAxisLocks(s, road, { translation: roadLinear, rotation: roadAngular });
  addCollider(s, road, {
    shape: { type: 'box', halfExtents: [40, 0.25, 40] },
    density: 1,
    contributesMass: false,
  });
  const c = addBody(s, {
    type: 'dynamic',
    mass: 100,
    inertia,
    rotation: [Math.cos(yaw / 2), 0, Math.sin(yaw / 2), 0],
    position: vec(0, height),
    linearVelocity: velocity,
    angularVelocity: spin,
  });
  setAxisLocks(s, c, { translation, rotation });
  const car = createRayVehicle(s, c, { forwardAxis: 2, wheels });

  return { s, c, car, road, dt, translation, rotation };
}
const rows = readFileSync(new URL('./fixtures/rapier-locks.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));
for (const [mode, label] of [
  'flat',
  'flat with drive',
  'bank',
  'bank with drive',
  'shared locks',
  'shared locks with drive',
  'complementary locks',
  'complementary locks with drive',
].entries()) {
  it(
    'matches Rapier 3D tire impulses and velocity for all axis locks on ' + label,
    () => {
      let sample = Math.floor(mode / 2) * 192 + (mode % 2) * 64;
      for (let mask = 0; mask < 64; mask++) {
        const id = mode * 64 + mask;
        const { s, c, car, road, dt } = fixture(id);
        for (const [idx, r] of updateRayVehicle(s, car, dt).entries()) {
          const [caseId, frame, wheel, ...reference] = rows[sample++]!;
          expect([caseId, frame, wheel]).toEqual([id, 0, idx]);
          const actual = [
            car.speed,
            r.length,
            r.suspensionForce,
            r.forwardImpulse,
            r.sideImpulse,
            r.rotation,
            +!!r.hit,
            ...r.point,
            ...r.normal,
            ...r.hardPoint,
            ...getLinearVelocity(s, c),
            ...getAngularVelocity(s, c),
            ...getLinearVelocity(s, road),
            ...getAngularVelocity(s, road),
          ];

          expect(actual.length).toBe(reference.length);
          for (const [j, x] of actual.entries()) {
            const limit = [1e-6, 1e-6, 3e-4, 2.5e-5, 1e-5, 1e-6, 0][j] ?? 1e-6;
            expect(Math.abs(x - reference[j]!)).toBeLessThanOrEqual(limit);
          }
        }
      }
    },
    30000
  );
}
it('keeps forbidden chassis velocities zero after repeated tire updates with both rigid steppers', () => {
  const wasm = createWasmStepper();
  function run(id: number, advance: typeof step) {
    const { s, c, car, dt, translation, rotation } = fixture(id);
    for (let i = 0; i < 20; i++) {
      updateRayVehicle(s, car, dt);
      advance(s, dt);
      for (const [k, v] of getLinearVelocity(s, c).entries()) if (translation[k]) expect(v).toBe(0);
      for (const [k, v] of getAngularVelocity(s, c).entries()) if (rotation[k]) expect(v).toBe(0);
    }
    return checksum(s);
  }
  for (const mask of [1, 4, 7, 10, 18, 34, 47, 63]) {
    const id = 448 + mask;
    expect(run(id, wasm)).toEqual(run(id, step));
  }
}, 30000);
