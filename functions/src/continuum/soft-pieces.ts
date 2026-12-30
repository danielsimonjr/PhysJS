import { softDamage, restoreSoftDamage } from './soft-damage';
import { records as proxies } from './soft-proxy-store';
import { cross, length, sub } from '../collision/vector';
import type { SoftBody } from './soft-body';
import { softPieces } from './soft-cut';
import { packCellFlow, restoreCellFlow } from './soft-plastic';
import { cellSeams } from './soft-cell-split';
import { getPendingSoftTears } from './soft-pending';
import { ropeSeams } from './soft-rope-split';
import { enclosed, isClosed } from './soft-volume';

/** Each index array maps a new local index to the index before separation. */
export interface SoftPiece {
  readonly body: SoftBody;
  readonly particleIndices: readonly number[];
  readonly edgeIndices: readonly number[];
  readonly cellIndices: readonly number[];
}

function component(
  s: SoftBody,
  particleIndices: number[],
  flow: ReturnType<typeof packCellFlow>
): SoftPiece {
  const map = new Map(particleIndices.map((p, i) => [p, i]));
  const local = (i: number) => {
    const index = map.get(i);
    if (index === undefined) throw new RangeError('constraint spans soft components');
    return index;
  };
  const subset = <T>(items: readonly T[]) => particleIndices.map((i) => items[i]!);
  const rest = subset(s.rest).map((x) => x.slice());
  const surface = s.surface.filter((f) => map.has(f[0]!)).map((f) => f.map(local));
  const restVolume = isClosed(surface) ? Math.abs(enclosed(rest, surface).value) : 0;
  const edgeIndices = s.edges.flatMap((e, i) => (e.active && map.has(e.a) ? [i] : []));
  const cellIndices = s.cells.flatMap((c, i) => (c.active && map.has(c.nodes[0]!) ? [i] : []));
  const body: SoftBody = {
    ...s,
    particles: subset(s.particles),
    colliders: s.colliders.length ? subset(s.colliders) : [],
    masses: subset(s.masses),
    rest,
    surface,
    restVolume,
    volumeFactor: restVolume ? s.volumeFactor : 0,
    material: structuredClone(s.material),
    elasticity: structuredClone(s.elasticity),
    shapeMatching: structuredClone(s.shapeMatching),
    ...(s.surfaceMaterial && { surfaceMaterial: structuredClone(s.surfaceMaterial) }),
    attachments: new Map(
      [...s.attachments].filter(([i]) => map.has(i)).map(([i, h]) => [local(i), h])
    ),
    edges: edgeIndices.map((i) => {
      const e = s.edges[i]!;
      return { ...e, a: local(e.a), b: local(e.b) };
    }),
    cells: cellIndices.map((i) => {
      const c = s.cells[i]!;
      return { ...c, nodes: c.nodes.map(local) };
    }),
    dihedrals: s.dihedrals
      .filter((h) => h.active && map.has(h.nodes[0]!))
      .map((h) => ({ ...h, nodes: h.nodes.map(local) })),
    topologyVersion: 0,
  };
  if (flow)
    restoreCellFlow(
      body,
      cellIndices.map((i) => flow[i])
    );
  if (!restVolume) delete body.volumePreservation;
  const damage = softDamage(s);
  if (damage)
    restoreSoftDamage(
      body,
      particleIndices.flatMap((index, i) => (damage.has(index) ? [i] : []))
    );
  return { body, particleIndices, edgeIndices, cellIndices };
}

/** Transfer disconnected components to independent owners between steps.
 * Keep the heaviest component on the original object, breaking ties by
 * lowest old particle index. No world handles are allocated or retired.
 * A connected body returns an empty array. For a named scenario, use
 * separateScenarioSoftBody so checkpoints know the new names. */
export function separateSoftPieces(s: SoftBody): SoftPiece[] {
  return transferSoftPieces(s, softPieces(s));
}

// Native tear events keep the part with the greatest original material
// measure. A disconnected region that was not reached stays with the root.
export function fractureGroups(s: SoftBody, seeds: readonly number[]) {
  if (
    !Array.isArray(seeds) ||
    !seeds.length ||
    seeds.some((i) => !Number.isSafeInteger(i) || i < 0 || i >= s.particles.length)
  )
    throw new RangeError('invalid fracture particles');
  const active = new Set(seeds);
  const reached: number[][] = [],
    remaining: number[] = [];
  for (const group of softPieces(s)) {
    if (group.some((i) => active.has(i))) reached.push(group);
    else for (const i of group) remaining.push(i);
  }
  if (reached.length < 2) return [];
  const owner = new Map<number, number>();
  reached.forEach((g, i) => {
    for (const v of g) owner.set(v, i);
  });
  const measure: number[] = reached.map(() => 0);
  function add(first: number, v: number) {
    const k = owner.get(first);
    if (k !== undefined) measure[k] = measure[k]! + v;
  }
  if (s.cells.length) {
    for (const c of s.cells) if (c.active) add(c.nodes[0]!, c.restVolume);
  } else if (s.surface.some((f) => f.length === 3)) {
    for (const f of s.surface) {
      const a = s.rest[f[0]!]!;
      add(f[0]!, 0.5 * length(cross(sub(s.rest[f[1]!]!, a), sub(s.rest[f[2]!]!, a))));
    }
  } else {
    for (const e of s.edges) if (e.active && !e.bend) add(e.a, e.originalLength);
  }
  let root = 0;
  for (let i = 1; i < measure.length; i++) if (measure[i]! > measure[root]!) root = i;
  const kept = reached.splice(root, 1)[0]!;
  return [kept.concat(remaining).sort((a, b) => a - b), ...reached];
}

export function transferSoftPieces(
  s: SoftBody,
  groups: number[][],
  sortByMass = true,
  moving?: ReadonlySet<import('./soft-cluster').SoftCluster>
) {
  if (groups.length < 2) return [];
  for (const cluster of proxies.get(s)?.keys() ?? [])
    if (!moving?.has(cluster)) throw new RangeError('remove cluster proxies before renumbering');
  if (getPendingSoftTears(s))
    throw new RangeError('consume or cancel pending tears before renumbering');
  const mass = (ids: number[]) => ids.reduce((m, i) => m + s.masses[i]!, 0);
  if (sortByMass) groups.sort((a, b) => mass(b) - mass(a) || a[0]! - b[0]!);
  const flow = packCellFlow(s);
  const pieces = groups.map((ids) => component(s, ids, flow));
  const root = pieces[0]!;
  Object.assign(s, root.body);
  restoreSoftDamage(s, [...(softDamage(root.body) ?? [])]);
  ropeSeams.delete(s);
  cellSeams.delete(s);
  pieces[0] = { ...root, body: s };
  return pieces;
}
