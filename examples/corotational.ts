import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseSolid,
  solidStressAt,
  stepAdaptive,
  tetraPoint,
} from '@danielsimonjr/physjs';

// Load the curved tetrahedron with fixed face ACD, then remove the forces.
for (const file of ['corotational.json', 'chrono-corotation.yaml']) {
  const s = loadContinuum(
    readFileSync(new URL(file, import.meta.url), 'utf8'),
    file.endsWith('.yaml') ? 'yaml' : 'json'
  );
  if (s.type !== 'sparse-solid') throw Error('Expected a sparse solid');
  const report = solveSparseSolid(s, { steps: 4 });
  const center = solidStressAt(s, 0, [0.25, 0.25, 0.25]);
  const tip = tetraPoint(s, 0, [1, 0, 0]).displacement;
  s.load.fill(0);
  const release = stepAdaptive(s, 0.005, { relativeTolerance: 0.001 });
  console.log({
    frame: s.corotation ?? 'pointwise',
    tip,
    stressInRotatingAxes: center.corotational?.stress,
    residual: report.residual,
    releasedTip: tetraPoint(s, 0, [1, 0, 0]).displacement,
    accepted: release.accepted,
  });
}
