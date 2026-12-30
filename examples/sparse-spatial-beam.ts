import { readFileSync } from 'node:fs';
import {
  createSparseSpatialBeam,
  loadContinuum,
  solveSparseSpatialBeam,
  spatialBeamRotation,
  stepSparseSpatialBeam,
} from '@danielsimonjr/physjs';

const input = readFileSync(new URL('./sparse-spatial-beam.yaml', import.meta.url), 'utf8');
const shaft = loadContinuum(input, 'yaml');
if (shaft.type !== 'sparse-spatial-beam') throw Error('Expected a sparse spatial beam');

// Compare the coarse specimen with the same shaft split into 512 members.
const count = 512;
const fine = createSparseSpatialBeam({
  nodes: Array.from({ length: count + 1 }, (_, i) => ({
    position: [i / count, 0, 0],
    fixed: new Array<boolean>(6).fill(i === 0),
  })),
  elements: Array.from({ length: count }, (_, i) => ({
    nodes: [i, i + 1],
    up: [0, 1, 0],
    area: 1,
    young: 1000,
    shear: 400,
    density: 1,
    iy: 0.002,
    iz: 0.001,
    torsion: 0.003,
  })),
});
fine.localTorque[3 * count] = 1.8;
for (const model of [shaft, fine]) {
  const tip = model.elements.length;
  const equilibrium = solveSparseSpatialBeam(model);
  const angle = spatialBeamRotation(model, tip)[0];
  model.localTorque.fill(0);
  const release = stepSparseSpatialBeam(model, 0.001);
  console.log({
    members: tip,
    loadedRadians: angle,
    releasedRadians: spatialBeamRotation(model, tip)[0],
    equilibrium: equilibrium.linear.at(-1),
    release: release.linear.at(-1),
  });
}
