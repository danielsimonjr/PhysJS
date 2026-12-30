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
  return { body, particleIndices, edgeIndices, cellIndices };
}

/** Transfer disconnected components to independent owners between steps.
 * Keep the heaviest component on the original object, breaking ties by
 * lowest old particle index. No world handles are allocated or retired.
 * A connected body returns an empty array. For a named scenario, use
 * separateScenarioSoftBody so checkpoints know the new names. */
export function separateSoftPieces(s: SoftBody): SoftPiece[] {
  const groups = softPieces(s);
  if (groups.length < 2) return [];
  if (getPendingSoftTears(s))
    throw new RangeError('consume or cancel pending tears before renumbering');
  const mass = (ids: number[]) => ids.reduce((m, i) => m + s.masses[i]!, 0);
  groups.sort((a, b) => mass(b) - mass(a) || a[0]! - b[0]!);
  const flow = packCellFlow(s);
  const pieces = groups.map((ids) => component(s, ids, flow));
  const root = pieces[0]!;
  Object.assign(s, root.body);
  ropeSeams.delete(s);
  cellSeams.delete(s);
  pieces[0] = { ...root, body: s };
  return pieces;
}
