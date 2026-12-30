import type { SoftBody } from './soft-body';
import { selectionComponents } from './soft-cut';

export type Copy = readonly [source: number, copy: number];

// A cluster can separate inside a piece, or span multiple pieces even
// before a tear. The retained selection follows nominal particle mass.
export function clusterFragments(
  body: SoftBody,
  selection: readonly number[],
  copies: readonly Copy[],
  groups: readonly number[][]
) {
  const members = new Set(selection);
  const touched = new Set<number>();
  for (const [from, to] of copies) {
    if (members.has(from)) members.add(to);
    touched.add(from);
    touched.add(to);
  }
  const mass = (g: number[]) => g.reduce((m, i) => m + body.masses[i]!, 0);
  function heaviestFirst(parts: number[][]) {
    let root = 0;
    const masses = parts.map(mass);
    for (let i = 1; i < parts.length; i++) {
      if (
        masses[i]! > masses[root]! ||
        (masses[i] === masses[root] && parts[i]![0]! < parts[root]![0]!)
      )
        root = i;
    }
    if (root) parts.unshift(parts.splice(root, 1)[0]!);
    return parts;
  }
  const reached: number[][] = [],
    untouched: number[] = [];
  for (const g of selectionComponents(body, members)) {
    if (g.some((i) => touched.has(i))) reached.push(g);
    else for (const i of g) untouched.push(i);
  }
  const sorted = (g: number[]) => g.sort((a, b) => a - b);
  if (reached.length < 2) reached.splice(0, reached.length, sorted([...members]));
  else {
    heaviestFirst(reached);
    reached[0] = sorted(reached[0]!.concat(untouched));
  }
  const local = new Map<number, [number, number]>();
  groups.forEach((g, owner) => g.forEach((v, i) => local.set(v, [owner, i])));
  return reached.flatMap((g) => {
    const parts = new Map<number, number[]>();
    for (const i of g) {
      const [owner] = local.get(i)!;
      const part = parts.get(owner) ?? [];
      part.push(i);
      parts.set(owner, part);
    }
    return heaviestFirst([...parts.values()]).map((p) => ({
      owner: local.get(p[0]!)![0],
      particles: p.map((i) => local.get(i)![1]),
    }));
  });
}
