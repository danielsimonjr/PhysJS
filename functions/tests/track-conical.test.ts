import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import cfg from '../../examples/articulated-track-conical.json' with { type: 'json' };
import {
  addBody,
  applyTorque,
  applyTrackDrive,
  checksum,
  createTrackDrive,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getTrackDriveState,
  removeBody,
  removePlanetary,
  restore,
  setAngularVelocity,
  setBodyEnabled,
  snapshot,
  step,
  uptRotation,
  type TrackDriveInput,
} from '../src/index';

const { drive, dt } = cfg;
const { track, carrier, conical } = drive;
const reference = readFileSync(
  new URL('./fixtures/chrono-track-conical.csv', import.meta.url),
  'utf8'
)
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',').map(Number));
const wasm = createWasmStepper();
const gravity = [0, 0, 0];

// The Chrono stand has 1000 kg m² about each axis and two 0.4 kg m²
// brake shafts turning with the case. Remove the transverse inertia
// of the real rotors and rim masses from the PhysJS case at assembly.
function stand(free = false) {
  const radius = track.pitch / (2 * Math.tan(Math.PI / track.teeth)) - track.thickness / 2;
  const offset = (track.pitch * track.straightShoes) / 2;
  const gap = 1.2 * 0.22 * track.pitch;
  const width = 0.45 * track.width - gap;
  const rims = 2 * track.wheelMass;
  const mass = cfg.chassis.mass + carrier.mass + conical.mass;
  const inertia = [
    1000 + 2 * 0.4 - conical.inertia[0]! - (offset ** 2 * rims * mass) / (mass + rims),
    1200,
    1000 -
      carrier.inertia[2]! -
      rims * ((drive.gauge / 2) ** 2 + radius ** 2 / 4 + width ** 2 / 12 + (gap + width / 2) ** 2),
  ];
  const w = createWorld({ dims: 3, gravity, solver: { iterations: 120 } });
  const chassis = addBody(
    w,
    free ? { type: 'dynamic', mass: cfg.chassis.mass, inertia } : { type: 'static' }
  );
  const d = createTrackDrive(w, chassis, drive);
  for (const side of [d.left, d.right]) {
    for (const shoe of side.shoes) removeBody(w, shoe);
    removeBody(w, side.idler.body);
  }
  return { w, d, chassis };
}

it('matches M113 BDS shaft, differential and brake reactions through steering, reversal and holding', () => {
  const { w, d } = stand();
  expect(reference).toHaveLength(10);
  const ready = snapshot(w);
  for (const r of reference.filter((row) => !row[0])) {
    restore(w, ready);
    // Native raw carrier and both clutch coordinates have opposite signs.
    setAngularVelocity(w, d.conical!.body, [0, 0, r[6]!]);
    setAngularVelocity(w, d.carrier, [-r[7]!, 0, 0]);
    setAngularVelocity(w, d.left.sprocket.body, [r[8]!, 0, 0]);
    setAngularVelocity(w, d.right.sprocket.body, [r[9]!, 0, 0]);
    applyTrackDrive(w, d, {
      torque: r[2]!,
      lock: r[3]!,
      steering: -r[5]!,
      ...(r[4] === 1 ? { parkingBrake: true } : { brake: r[4]! }),
    });
    step(w, dt);
    const s = getTrackDriveState(w, d),
      p = s.differential,
      g = s.conical!;
    const values = [
      g.speed,
      -p.speeds[0]!,
      s.left.speed,
      s.right.speed,
      g.pinionTorque,
      -g.carrierTorque,
      p.torques[1]!,
      p.torques[2]!,
      -s.lock.torques[0]!,
      -s.leftBrake.torques[0]!,
      -s.rightBrake.torques[0]!,
      -g.housingTorque[2]!,
      g.housingTorque[0]!,
    ];
    for (const [k, v] of values.entries()) expect(v).toBeCloseTo(r[k + 10]!, k < 4 ? 7 : 4);
    expect(g.speedError).toBeCloseTo(0, 8);
    expect(g.pinionTorque * g.speed + g.carrierTorque * p.speeds[0]!).toBeCloseTo(0, 6);
    if (r[1] === 1) {
      const reflected = conical.inertia[2]! + conical.ratio ** 2 * (carrier.inertia[0]! + 2 * 12);
      expect(g.speed).toBeCloseTo((r[2]! * dt) / reflected, 9);
    }
    if (r[1] === 21) {
      expect(s.lock.status).toBe('slipping');
      expect(s.slipPower).toBeGreaterThan(0);
    }
    if (r[1] === 97) {
      expect(g.speed).toBeCloseTo(0, 8);
      expect(s.leftBrake.status).toBe('locked');
      expect(s.rightBrake.status).toBe('locked');
    }
  }
}, 60000);

it('reacts about both case axes and matches the free native housing with an external input source', () => {
  const { w, d, chassis } = stand(true);
  const r = reference.find((row) => row[0] === 1)!;
  const torque = r[2]!;
  applyTrackDrive(w, d, { torque });
  const pending = snapshot(w);
  // Cancel the internal motor reaction to reproduce the external shaft load.
  applyTorque(w, chassis, [0, 0, torque]);
  wasm(w, dt);
  const g = getTrackDriveState(w, d).conical!;
  const spin = getAngularVelocity(w, chassis);
  expect(spin[0]!).toBeCloseTo(r[24]!, 10);
  expect(spin[2]!).toBeCloseTo(-r[23]!, 10);
  expect(g.housingTorque[0]!).toBeCloseTo(r[22]!, 5);
  expect(g.housingTorque[2]!).toBeCloseTo(-r[21]!, 5);
  expect(g.speed + spin[2]!).toBeCloseTo(r[10]!, 9);
  const bodies = [chassis, d.carrier, d.conical!.body, d.left.sprocket.body, d.right.sprocket.body];
  const momentum = (i: number) =>
    bodies.reduce((sum, h) => sum + uptRotation(w, h).angularMomentum[i]!, 0);
  expect(momentum(2)).toBeCloseTo(torque * dt, 7);
  restore(w, pending);
  step(w, dt);
  expect(getAngularVelocity(w, chassis)[2]!).toBeLessThan(0);
  for (const axis of [0, 1, 2]) expect(momentum(axis)).toBeCloseTo(0, 5);
}, 30000);

it('holds bounded parking brakes and restores pinion torque and brake steering across steppers', () => {
  const { w, d } = stand();
  applyTrackDrive(w, d, { torque: 1500, steering: 0.9, brake: 0.15, leftBrake: 0.05 });
  const held = getTrackDriveState(w, d);
  expect(held.leftBrake.modulation).toBeCloseTo(0.2, 12);
  expect(held.rightBrake.modulation).toBe(1);
  const other = createWorld({ dims: 3, gravity });
  restore(other, snapshot(w));
  step(w, dt);
  wasm(other, dt);
  expect(checksum(other)).toBe(checksum(w));
  applyTrackDrive(w, d, { torque: 20000, parkingBrake: true });
  wasm(w, dt);
  const slipping = getTrackDriveState(w, d);
  expect(slipping.leftBrake.status).toBe('slipping');
  expect(slipping.leftBrake.torques[0]).toBeCloseTo(-drive.brakeTorque, 7);
  expect(slipping.rightBrake.status).toBe('slipping');
  applyTrackDrive(w, d, { torque: 0 });
  expect(getTrackDriveState(w, d).rightBrake.modulation).toBe(0);
}, 30000);

it('rejects invalid reduction geometry, commands, disabled shafts and missing meshes atomically', () => {
  const w = createWorld({ dims: 3, gravity });
  const ch = addBody(w, { type: 'static' });
  const before = checksum(w);
  for (const bad of [
    { ratio: 1 },
    { ratio: NaN },
    { ratio: 0 },
    { mass: -1 },
    { inertia: [1, 0, 1] },
  ]) {
    expect(() => createTrackDrive(w, ch, { ...drive, conical: { ...conical, ...bad } })).toThrow();
    expect(checksum(w)).toBe(before);
  }
  const d = createTrackDrive(w, ch, drive);
  for (const bad of [
    { steering: -1.1 },
    { steering: NaN },
    { brake: 2 },
    { parkingBrake: 'true' },
    { brake: -1, parkingBrake: true },
  ]) {
    const h = checksum(w);
    expect(() =>
      applyTrackDrive(w, d, { torque: 1, lock: 1, ...bad } as TrackDriveInput)
    ).toThrow();
    expect(checksum(w)).toBe(h);
  }
  setBodyEnabled(w, d.conical!.body, false);
  const disabled = checksum(w);
  expect(() => applyTrackDrive(w, d, { torque: 1, lock: 1 })).toThrow(/disabled/);
  expect(checksum(w)).toBe(disabled);
  setBodyEnabled(w, d.conical!.body, true);
  removePlanetary(w, d.conical!.id);
  const missing = checksum(w);
  expect(() => applyTrackDrive(w, d, { torque: 1, lock: 1 })).toThrow(/coupling/);
  expect(checksum(w)).toBe(missing);
}, 30000);
