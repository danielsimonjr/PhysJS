import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparsePlastic,
  solveSparseFinitePlastic,
  sparsePlasticResponse,
  sparseFinitePlasticResponse,
} from '@danielsimonjr/physjs';

// Compare two specimens with the same slope m=0.6 for yield and n=0.2 for flow.
for (const file of ['dilation.yaml', 'finite-dilation.json']) {
  const text = readFileSync(new URL(file, import.meta.url), 'utf8');
  const m = loadContinuum(text, file.endsWith('yaml') ? 'yaml' : 'json');
  if (m.type !== 'sparse-plastic' && m.type !== 'sparse-finite-plastic')
    throw Error('Expected sparse plasticity');
  const settings = { steps: 32, linear: { ordering: 'COLAMD' } } as const;
  for (const force of [m.load[3]!, 0]) {
    m.load[3] = force;
    const report =
      m.type === 'sparse-plastic'
        ? solveSparsePlastic(m, settings)
        : solveSparseFinitePlastic(m, settings);
    const result =
      m.type === 'sparse-plastic' ? sparsePlasticResponse(m) : sparseFinitePlasticResponse(m);
    const e = result.elements[0]!;
    if (e.type !== 'tetra') throw Error();
    console.log({
      specimen: m.type,
      force,
      length: 1 + m.displacement[3]!,
      width: 1 + m.displacement[7]!,
      hardeningStrain: e.equivalentPlasticStrain,
      plasticDilation: e.druckerPrager!.plasticVolumetricStrain,
      dissipatedJoules: result.dissipated,
      storedHardeningJoules: result.hardening,
      residual: report.residual,
    });
  }
}
