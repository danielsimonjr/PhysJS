import { bindSelectedSkin, cellHost, faceKey, register, type SoftSkin } from './soft-binding';
import { inheritMesh, type SoftCluster, type SoftClusterMesh } from './soft-cluster';
import type { Copy } from './soft-cluster-pieces';
import type { SoftPiece } from './soft-pieces';
import { nearest } from './soft-skin-query';
import { facetNormal } from './soft-skin';
import { simplex } from './soft-volume';
import { dot, sub, unit } from '../collision/vector';

interface Region {
  readonly particles: readonly number[];
  readonly piece: SoftPiece;
}

interface Destination {
  cluster: SoftCluster;
  piece: SoftPiece;
}

type Vertex = SoftSkin['vertices'][number];
type Face = SoftSkin['elements'][number];

// Restrict in original vertex order, including unreferenced vertices. A
// newly opened side of a seam may need a second vertex at the same rest
// position. Append those in element order, reusing them on adjacent faces.
function directParts(skin: SoftSkin, parts: Region[], copies: readonly Copy[]) {
  const root = new Map<number, number>();
  const touched = new Set<number>();
  for (const [p, q] of copies) {
    const original = root.get(p) ?? p;
    root.set(q, original);
    touched.add(original);
  }
  const ancestor = (p: number) => root.get(p) ?? p;
  const particles = skin.vertices.map((v) => v.particles[0]!);
  const byParticle = new Map<number, number>();
  particles.forEach((p, i) => {
    if (!byParticle.has(p)) byParticle.set(p, i);
  });
  const candidates = new Map<string, number[][]>();
  const owners = new Map<number, number>();
  const local = parts.map(({ particles: membersOfPart, piece }, k) => {
    const ids = new Map<number, number>();
    for (const v of membersOfPart) {
      const p = piece.particleIndices[v]!;
      ids.set(p, v);
      owners.set(p, k);
    }
    // Index surviving material features by their pre-tear endpoints.
    // No Cartesian product of particle copies is needed.
    const index = (face: readonly number[]) => {
      const nodes = face.map((i) => piece.particleIndices[i]!);
      if (!nodes.every((i) => ids.has(i)) || !nodes.some((p) => touched.has(ancestor(p)))) return;
      const key = faceKey(nodes.map(ancestor));
      const list = candidates.get(key) ?? [];
      list.push(nodes);
      candidates.set(key, list);
    };
    const body = piece.body;
    if (body.cells.length) {
      for (const cell of body.cells)
        for (let i = 0; i < cell.nodes.length; i++) index(cell.nodes.filter((_, j) => i !== j));
    } else if (body.world.dims === 2) {
      for (const edge of body.edges) if (!edge.bend) index([edge.a, edge.b]);
    } else for (const face of body.surface) index(face);
    return ids;
  });
  const faces = skin.elements.map((f) => {
    const current = f.vertices.map((i) => particles[i]!);
    const matches = candidates.get(faceKey(current));
    if (!matches) return f.vertices;
    let best: number[] | undefined;
    for (const nodes of matches) {
      const ordered = current.map((p) => nodes.find((i) => ancestor(i) === p)!);
      // Retain an intact element. Resolve ambiguous faces by the
      // last corner first, preferring the earlier particle in a family.
      if (!best) best = ordered;
      else
        for (let j = ordered.length - 1; j >= 0; j--) {
          if (ordered[j] === best[j]) continue;
          if (ordered[j]! < best[j]!) best = ordered;
          break;
        }
    }
    return best!.map((p, i) => {
      if (current[i] === p) return f.vertices[i]!;
      if (!byParticle.has(p)) byParticle.set(p, particles.push(p) - 1);
      return byParticle.get(p)!;
    });
  });
  return parts.map(({ piece, particles: membersOfPart }, k) => {
    const ids: number[] = [];
    const indices: number[] = [];
    const remap = particles.map((p) =>
      owners.get(p) === k ? ids.push(local[k]!.get(p)!) - 1 : -1
    );
    for (const face of faces)
      if (face.every((i) => remap[i] !== -1)) for (const i of face) indices.push(remap[i]!);
    if (!indices.length) return null;
    return bindSelectedSkin(
      piece.body,
      { mode: 'direct', particles: ids, indices },
      {
        members: new Set(membersOfPart),
        origin: [], // Direct bindings use particle IDs only.
      }
    );
  });
}

interface Host {
  part: number;
  cell: number;
  nodes: readonly number[];
  rest: number[][];
}

function vertex(host: Host, corners: number[], weights: readonly number[]): Vertex {
  const v = { particles: corners.map((i) => host.nodes[i]!), weights };
  cellHost.set(v, { cell: host.cell, corners });
  return v;
}

// Copy a crossing corner onto the closest material simplex on the
// destination. Signed barycentric weights preserve its original offset.
function copyVertex(hosts: Host[], point: number[]) {
  let best = Infinity;
  let result: Vertex | undefined;
  for (const h of hosts) {
    const { value, gradient } = simplex(h.rest);
    const offset = sub(point, h.rest[0]!);
    const weights = gradient.map((g, i) => dot(g, offset) / value + (i === 0 ? 1 : 0));
    let distance = 0;
    if (weights.some((w) => w < 0)) {
      distance = Infinity;
      for (let j = 0; j < h.rest.length; j++) {
        const face = h.rest.filter((_, i) => i !== j);
        const normal = unit(facetNormal(face, []));
        if (normal) distance = Math.min(distance, nearest(face, point, normal).distance);
      }
    }
    if (distance < best) {
      best = distance;
      result = vertex(
        h,
        h.nodes.map((_, i) => i),
        weights
      );
      if (best === 0) break;
    }
  }
  return result;
}

function cellParts(skin: SoftSkin, parts: Region[]) {
  const byCell = new Map<number, Host>();
  const sections = parts.map(({ particles: membersOfPart, piece }, part) => {
    const members = new Set(membersOfPart);
    const hosts: Host[] = [];
    piece.body.cells.forEach(({ nodes }, cell) => {
      if (!nodes.every((i) => members.has(i))) return;
      const h = { part, cell, nodes, rest: nodes.map((i) => piece.body.rest[i]!) };
      hosts.push(h);
      byCell.set(piece.cellIndices[cell]!, h);
    });
    return {
      hosts,
      vertices: [] as Vertex[],
      elements: [] as Face[],
      indices: new Map<number, number>(),
    };
  });
  const src = skin.vertices.map((v, i) => {
    const { cell, corners } = cellHost.get(v)!;
    const host = byCell.get(cell);
    if (!host) return;
    const dest = sections[host.part]!;
    dest.indices.set(i, dest.vertices.push(vertex(host, corners, v.weights)) - 1);
    return {
      part: host.part,
      point: host.rest[0]!.map((_, j) =>
        corners.reduce((sum, c, k) => sum + v.weights[k]! * host.rest[c]![j]!, 0)
      ),
    };
  });
  for (const f of skin.elements) {
    const group = f.vertices.map((i) => src[i]?.part);
    if (group.includes(undefined)) continue;
    // Two corners outvote one. A tie follows the first corner.
    const k = (group.length === 3 && group[1] === group[2] ? group[1] : group[0])!;
    const dest = sections[k]!;
    const vertices: number[] = [];
    for (const i of f.vertices) {
      if (!dest.indices.has(i)) {
        const copy = copyVertex(dest.hosts, src[i]!.point);
        if (!copy) break;
        dest.indices.set(i, dest.vertices.push(copy) - 1);
      }
      vertices.push(dest.indices.get(i)!);
    }
    if (vertices.length !== group.length) continue;
    const cells = new Set(vertices.map((i) => cellHost.get(dest.vertices[i]!)!.cell));
    const support = Array.from(cells, (c) => [c]);
    if (typeof f.support !== 'string')
      for (const patch of f.support) {
        const ids = patch.flatMap((i) => {
          const h = byCell.get(i);
          return h?.part === k ? [h.cell] : [];
        });
        if (ids.length) support.push(ids);
      }
    dest.elements.push({ vertices, support });
  }
  return sections.map(({ vertices, elements }, k) =>
    elements.length ? register({ body: parts[k]!.piece.body, vertices, elements }) : null
  );
}

export function restrictSkin(skin: SoftSkin, regions: Region[], copies: readonly Copy[]) {
  return cellHost.has(skin.vertices[0]!)
    ? cellParts(skin, regions)
    : directParts(skin, regions, copies);
}

export function transferMeshes(
  slots: readonly (SoftClusterMesh | null)[],
  names: Map<string, number>,
  parts: Destination[],
  copies: readonly Copy[]
) {
  const result = parts.map(() => new Map<string, number>());
  const regions = parts.map(({ piece, cluster }) => ({ piece, particles: cluster.particles }));
  for (const [name, index] of names) {
    const mesh = slots[index] ?? null;
    const restricted = mesh ? restrictSkin(mesh.skin, regions, copies) : [];
    parts.forEach(({ cluster }, k) => {
      const skin = restricted[k] ?? null;
      if (k && !skin) return;
      const ids = result[k]!;
      ids.set(name, ids.size);
      // A collider can only be cloned while the original still has a
      // retained element. Detached geometry remains addressable.
      inheritMesh(cluster, mesh, skin, !!(mesh?.enabled && restricted[0]));
    });
  }
  return result;
}
