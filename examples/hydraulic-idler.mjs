import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addBody,
  createWorld,
  createArticulatedTrack,
  applyHydraulicActuator,
  getTrackSuspensionState,
  getArticulatedTrackState,
  getMass,
  getLinearVelocity,
  createWasmStepper,
} from '@danielsimonjr/physjs';
const input = JSON.parse(readFileSync(new URL('articulated-track.json', import.meta.url), 'utf8'));
const w = createWorld({ ...input.world, gravity: [0, 0, 0] });
const chassis = addBody(w, input.chassis);
const t = createArticulatedTrack(w, chassis, {
  ...input.track,
  idlerTensioner: { stiffness: 3000, damping: 60, limits: [-0.02, 0.04] },
});
const pins = {
  bodyA: chassis,
  bodyB: t.idler.body,
  anchorA: [0, 0, 0],
  anchorB: [0, 0, 0],
  referenceLength: t.wheelbase / 2,
};
const oil = {
  supply: 9e5,
  tank: 1e5,
  bore: 0.02,
  rod: 0.01,
  damping: 40,
  ratedFlow: 6e-5,
  ratedPressure: 5e5,
  frequency: 25,
};
let state = { spool: 0, pressures: [5e5, 1e5] };
const step = createWasmStepper(),
  dt = 0.0005;
for (let i = 0; i < 24; i++) {
  const r = applyHydraulicActuator(w, pins, oil, state, 0.5, dt);
  step(w, dt);
  state = r.next;
}
const { travel } = getTrackSuspensionState(w, t.idler);
const { maxPinGap } = getArticulatedTrackState(w, t);
const bodies = [
  chassis,
  t.sprocket.body,
  t.idler.body,
  ...t.roadWheels.map((x) => x.body),
  ...t.shoes,
];
const momentum = [0, 1, 2].map((k) =>
  bodies.reduce((sum, h) => sum + getMass(w, h) * getLinearVelocity(w, h)[k], 0)
);
console.log({ travel, maxPinGap, momentum, pressures: state.pressures });
assert.ok(momentum.every((x) => Math.abs(x) < 1e-8));
assert.ok(travel > 0 && travel < 0.04 && maxPinGap < 0.001);
