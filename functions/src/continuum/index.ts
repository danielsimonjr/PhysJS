import { parseDocument, stringify } from 'yaml';
import { fields } from './common';
import { createStructure, type Structure, type StructureOptions } from './structure';
import { createFluid, type Fluid, type FluidOptions } from './fluid';
import { createGranular, type Granular, type GranularOptions } from './granular';
export * from './granular';
export * from './structure';
export {
  createFluid,
  stepFluid,
  fluidTimeStep,
  type Fluid,
  type FluidOptions,
  type FluidBounds,
} from './fluid';
export { coupleFluid } from './coupling';

export type ContinuumScenario =
  | { readonly version: 1; readonly type: 'structure'; readonly options: StructureOptions }
  | { readonly version: 1; readonly type: 'granular'; readonly options: GranularOptions }
  | { readonly version: 1; readonly type: 'fluid'; readonly options: FluidOptions };

export function createContinuum(scenario: ContinuumScenario): Structure | Fluid | Granular {
  fields('continuum', scenario, ['version', 'type', 'options']);
  if (scenario.version !== 1) throw new RangeError('Expected continuum version 1');
  if (scenario.type === 'structure') return createStructure(scenario.options);
  if (scenario.type === 'fluid') return createFluid(scenario.options);
  if (scenario.type === 'granular') return createGranular(scenario.options);
  throw new RangeError('Expected structure, fluid or granular');
}

export function loadContinuum(
  text: string,
  format: 'json' | 'yaml' = 'json'
): Structure | Fluid | Granular {
  if (format === 'json') return createContinuum(JSON.parse(text) as ContinuumScenario);
  if (format !== 'yaml') throw new RangeError('Expected json or yaml');
  const doc = parseDocument(text, { schema: 'core', resolveKnownTags: false });
  const error = doc.errors[0] ?? doc.warnings[0];
  if (error) throw error;
  return createContinuum(doc.toJS({ maxAliasCount: 0 }) as ContinuumScenario);
}

export function serializeContinuum(
  scenario: ContinuumScenario,
  format: 'json' | 'yaml' = 'json'
): string {
  if (format !== 'json' && format !== 'yaml') throw new RangeError('Expected json or yaml');
  createContinuum(scenario);
  return format === 'json'
    ? JSON.stringify(scenario, null, 2)
    : stringify(scenario, { aliasDuplicateObjects: false });
}
