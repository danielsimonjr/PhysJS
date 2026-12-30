import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSpatialShell,
  stepSpatialShell,
  spatialShellResponse,
  solveSparseSpatialShell,
  sparseSpatialShellResponse,
} from '@danielsimonjr/physjs';

const s = loadContinuum(
  readFileSync(new URL('shell-sliding.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (s.type !== 'sparse-spatial-shell') throw Error('Expected a sparse shell');
// Measure the actuator reaction while opening the bond, re-closing
// under compression and sliding over the neighboring support.
const slider = [4, 5, 6, 7];
for (const [x, z] of [
  [0, 0.025],
  [0, -0.004],
  [0.001, -0.004],
  [0.01, -0.004],
  [0.5, -0.004],
  [1, -0.004],
  [1.5, -0.004],
  [2, -0.004],
] as const) {
  for (const i of slider) s.prescribed.set([x, 0, z], 6 * i);
  solveSparseSpatialShell(s, { steps: 4 });
  const face = sparseSpatialShellResponse(s).interfaces[0]!;
  const actuator = [0, 1, 2].map((k) =>
    slider.reduce((total, i) => total + s.reaction[6 * i + k]!, 0)
  );
  console.log({
    x,
    z,
    actuator,
    lowerFaces: face.points.map((p) => p.sliding?.panel),
    dissipated: face.dissipated,
  });
}

// A 4 kg panel guided along x starts at 0.5 m/s under 80 N compression.
// Once the tangential spring saturates, the 20 N shear force gives −5 m/s².
const brake = loadContinuum(readFileSync(new URL('sliding-brake.json', import.meta.url), 'utf8'));
if (brake.type !== 'spatial-shell') throw Error('Expected a shell');
solveSpatialShell(brake);
for (const i of slider) brake.velocity[6 * i] = 0.5;
for (let step = 1; step <= 5; step++) {
  stepSpatialShell(brake, 0.01);
  const panel = spatialShellResponse(brake).interfaces[0]!;
  console.log({
    seconds: brake.time,
    x: brake.displacement[12],
    speed: brake.velocity[24],
    frictionWork: panel.dissipated - 1,
  });
}
