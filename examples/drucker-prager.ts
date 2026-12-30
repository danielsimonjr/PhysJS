import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseFinitePlastic,
  solveSparsePlastic,
  sparseFinitePlasticResponse,
  sparsePlasticResponse,
} from '@danielsimonjr/physjs';

for (const file of ['drucker-prager.yaml', 'finite-drucker-prager.json']) {
  const text = readFileSync(new URL(file, import.meta.url), 'utf8');
  const model = loadContinuum(text, file.endsWith('yaml') ? 'yaml' : 'json');
  if (model.type !== 'sparse-plastic' && model.type !== 'sparse-finite-plastic')
    throw Error('Expected a plasticity model');
  // Load the x tip in tension and release it. A permanent volume increase remains.
  for (const load of [model.load[3]!, 0]) {
    model.load[3] = load;
    if (model.type === 'sparse-plastic') solveSparsePlastic(model, { steps: 8 });
    else solveSparseFinitePlastic(model, { steps: 8 });
    const response =
      model.type === 'sparse-plastic'
        ? sparsePlasticResponse(model)
        : sparseFinitePlasticResponse(model);
    const element = response.elements[0]!;
    console.log({
      model: model.type,
      load,
      length: 1 + model.displacement[3]!,
      width: 1 + model.displacement[7]!,
      meanStress: element.druckerPrager!.meanStress,
      dilation: element.druckerPrager!.plasticVolumetricStrain,
      dissipated: response.dissipated,
    });
  }
}
