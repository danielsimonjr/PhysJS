// Run bun run build, then bun examples/shell-contact.ts.
import { readFileSync } from 'node:fs';
import {
  loadContinuum,
  solveSparseSpatialShell,
  sparseSpatialShellResponse,
  type ShellContactResponse,
} from '@danielsimonjr/physjs';

const text = readFileSync(new URL('./shell-contact.yaml', import.meta.url), 'utf8');
const s = loadContinuum(text, 'yaml');
if (s.type !== 'sparse-spatial-shell') throw Error('Expected two flexible panels');
for (const load of [-2, 0]) {
  s.load[6 * 5 + 2] = load;
  const report = solveSparseSpatialShell(s, { steps: 6 });
  const contact: ShellContactResponse | undefined = sparseSpatialShellResponse(s).selfContact;
  if (!contact) throw Error('Expected selfContact');
  // A station applies its force to the source and the opposite force to the target.
  const transferred = contact.points.reduce(
    (sum, p) => sum + (p.source === 1 ? 1 : -1) * p.force[2]!,
    0
  );
  console.log({
    load,
    topCornerZ: s.displacement[3 * 5 + 2],
    lowerCornerZ: s.displacement[3 + 2],
    upwardForce: transferred,
    reactionAtLowerClamp: s.reaction[2]! + s.reaction[6 * 3 + 2]!,
    contactEnergy: contact.elastic,
    residual: report.residual,
  });
}
