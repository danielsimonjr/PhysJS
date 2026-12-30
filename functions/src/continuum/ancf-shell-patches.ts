/** Time-independent grouping of candidate panels for independent sphere contacts. */
import { subset } from './ancf-contact';
import type { AncfShellPanel } from './ancf-shell-element';

export interface ShellPatch {
  readonly elements: readonly number[];
  readonly triangle?: 0 | 1;
}
export type AncfShellPatches = 'connected' | 'triangles' | readonly (readonly number[])[];

// Union through mesh edges only. A single vertex, crossing or coincident
// geometry is insufficient to turn independent supports into one sheet.
function groups(elements: readonly number[], panels: readonly AncfShellPanel[]) {
  const parent = elements.map((_, i) => i);
  const root = (i: number) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  };
  const edges = new Map<string, number>();
  for (const [i, id] of elements.entries()) {
    const { nodes } = panels[id]!;
    for (let j = 0; j < 4; j++) {
      const a = nodes[j]!,
        b = nodes[(j + 1) % 4]!;
      const key = a < b ? a + '/' + b : b + '/' + a;
      const other = edges.get(key);
      if (other === undefined) edges.set(key, i);
      else parent[root(i)] = root(other);
    }
  }
  // Input subsets are already sorted. The first element gives a stable
  // ordering even if the closest panel changes as the sphere rolls.
  const byRoot = new Map<number, number[]>();
  for (const [i, id] of elements.entries()) {
    const key = root(i);
    const group = byRoot.get(key);
    if (group) group.push(id);
    else byRoot.set(key, [id]);
  }
  return Array.from(byRoot.values(), (elements) => ({ elements }));
}

export function panelSelection(
  elements: readonly number[] | undefined,
  patches: AncfShellPatches | undefined,
  count: number
) {
  if (patches === undefined || patches === 'connected' || patches === 'triangles')
    return { elements: subset(elements, count, 'shell'), patches };
  if (elements !== undefined || !Array.isArray(patches) || !patches.length)
    throw new RangeError('Specify nonempty shell patches or a panel subset');
  const explicit = Array.from(patches, (group: readonly number[]) => {
    if (!Array.isArray(group)) throw new RangeError('Expected a shell patch of element indices');
    return subset(group, count, 'shell');
  });
  const ids = explicit.flat();
  if (new Set(ids).size !== ids.length)
    throw new RangeError('Shell contact patches must be disjoint');
  return { elements: ids.sort((a, b) => a - b), patches: explicit };
}

export function partitionShell(
  elements: readonly number[],
  patches: AncfShellPatches | undefined,
  panels: readonly AncfShellPanel[]
): ShellPatch[] {
  if (patches === undefined) return [{ elements }];
  if (patches === 'connected') return groups(elements, panels);
  if (patches === 'triangles')
    return elements.flatMap((element) =>
      ([0, 1] as const).map((triangle) => ({ elements: [element], triangle }))
    );
  return patches.map((elements) => ({ elements }));
}
