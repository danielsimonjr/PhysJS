import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparsePlanarBeam,
  sparsePlanarBeamResponse,
  stepSparsePlanarBeam,
  stepAdaptive,
} from '@danielsimonjr/physjs';

const beam = loadContinuum(
  readFileSync(new URL('./sparse-planar-beam.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (beam.type !== 'sparse-planar-beam') throw Error('Expected a sparse planar beam');
const equilibrium = solveSparsePlanarBeam(beam, { steps: 8 });
const response = sparsePlanarBeamResponse(beam);
console.log('Loaded cantilever', {
  tipDisplacement: beam.displacement.slice(-3),
  rootMoment: response.elements[0]!.moments[0],
  fullNonzeros: response.tangent.nnz,
  lastCorrection: equilibrium.linear.at(-1),
});
beam.load.fill(0);
const release = stepAdaptive(beam, 0.002, { relativeTolerance: 0.01 });
console.log('Tip after 2 ms of free vibration', beam.displacement.slice(-3), release.accepted);

const frame = loadContinuum(
  readFileSync(new URL('./sparse-planar-frame.json', import.meta.url), 'utf8')
);
if (frame.type !== 'sparse-planar-beam') throw Error('Expected a sparse frame');
solveSparsePlanarBeam(frame, { steps: 4, linear: { ordering: 'COLAMD' } });
// Move the roller support up by 1 cm over 20 ms.
frame.prescribed[13] = -0.01;
stepSparsePlanarBeam(frame, 0.02, { steps: 20 });
console.log('Roller reaction in N', frame.reaction[13]);
