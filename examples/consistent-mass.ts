import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  sparseStructureModes,
  stepSparseStructure,
  structureEnergy,
} from '@danielsimonjr/physjs';

// Compare identical curvature, stiffness, load and step size.
const input = readFileSync(new URL('consistent-mass.yaml', import.meta.url), 'utf8');
for (const massModel of ['lumped', 'consistent']) {
  const mesh = loadContinuum(
    input.replace('massModel: consistent', 'massModel: ' + massModel),
    'yaml'
  );
  if (mesh.type !== 'sparse-structure') throw Error('Expected a sparse structure');
  const { modes } = sparseStructureModes(mesh, 3);
  for (let i = 0; i < 100; i++)
    stepSparseStructure(mesh, 0.0002, 'implicit-midpoint', {
      relativeTolerance: 1e-12,
      absoluteTolerance: 1e-15,
    });
  console.log({
    massModel,
    frequencyHz: modes.map((mode) => mode.frequency),
    displacementMillimetres: 1000 * mesh.displacement[13]!,
    kineticJoules: structureEnergy(mesh).kinetic,
  });
}
