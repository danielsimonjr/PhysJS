// Run with bun examples/spatial-beam.ts after bun run build.
import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSpatialBeam,
  spatialBeamResponse,
  spatialBeamRotation,
  stepSpatialBeam,
} from '@danielsimonjr/physjs';

const frame = loadContinuum(
  readFileSync(new URL('./spatial-beam.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (frame.type !== 'spatial-beam') throw new Error('Expected spatial-beam');
const tip = frame.rest.length / 3 - 1;
const result = solveSpatialBeam(frame, { steps: 4 });
console.log({
  displacement: [...frame.displacement.slice(-3)],
  rotation: spatialBeamRotation(frame, tip),
  rootReaction: [...frame.reaction.slice(0, 6)],
  residual: result.residual,
});
const state = spatialBeamResponse(frame);
console.table(
  state.elements.map(({ length, axialForce, twist, torsionMoment }) => ({
    length,
    axialForce,
    twist,
    torsionMoment,
  }))
);

// Release the applied loads, keeping the clamp. Observe the tip spring back.
frame.load.fill(0);
frame.localTorque.fill(0);
for (let i = 0; i < 20; i++) stepSpatialBeam(frame, 0.002);
console.log({ time: frame.time, displacement: [...frame.displacement.slice(-3)] });
