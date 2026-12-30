import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseElectrostatic,
  electrodeCapacitance,
  electrostaticForces,
  electrostaticResponse,
} from '@danielsimonjr/physjs';

// The middle metal foil is isolated. Its four vertices share one potential.
const field = loadContinuum(
  readFileSync(new URL('electrostatic.yaml', import.meta.url), 'utf8'),
  'yaml'
);
if (field.type !== 'sparse-electrostatic') throw new Error('Expected an electrostatic field');
const { electrodes, matrix } = electrodeCapacitance(field);
console.log({ driven: electrodes, capacitancePF: matrix[1]![1]! * 1e12 });
for (const charge of [0, 1e-9]) {
  field.floatingCharge[1] = charge;
  const report = solveSparseElectrostatic(field);
  const loads = electrostaticForces(field);
  const force = field.electrodes[2]!.nodes.reduce((sum, i) => sum + loads[3 * i]!, 0);
  console.log({
    floatingVolts: report.electrodes[1]!.potential,
    floatingNanoCoulombs: report.electrodes[1]!.charge * 1e9,
    firstLayerField: electrostaticResponse(field, 0).field,
    storedMicroJoules: report.energy * 1e6,
    rightPlateMicroNewtons: force * 1e6,
    chargeImbalance: report.balance,
  });
}
