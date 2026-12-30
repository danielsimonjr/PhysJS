/** Mesh feature ownership for the live Box3D contact pass. */
import type { World } from '@danielsimonjr/physjs-core';
import type { Face } from './box-patch';
import { colliderPose, pointToWorld } from './collision/pose';
import { add, cross, dot, length, scale, sub, unit, type Vec } from './collision/vector';

interface Triangle {
  face: Face;
  normal: Vec;
  points: Vec[];
  vertices: string[];
  edges: string[];
  skin: number;
}

// Reconstructed triangle endpoints can differ slightly because their
// individual centroids were subtracted before storage.
const vertexKey = (p: Vec) => p.map((x) => Math.round(x / 1e-8)).join(',');
const edgeKey = (a: string, b: string) => (a < b ? a + '|' + b : b + '|' + a);

function triangle(world: World, face: Face): Triangle {
  const mesh = world.colliders.byHandle.get(face.mesh)!;
  if (mesh.shape.type !== 'triangle') throw new RangeError('expected a mesh triangle');
  const pose = colliderPose(world, mesh);
  const points = mesh.shape.vertices.map((v) => pointToWorld(pose, Array.from(v)));
  const normal = unit(cross(sub(points[1]!, points[0]!), sub(points[2]!, points[0]!)))!;
  const vertices = points.map(vertexKey);
  const edges = vertices.map((key, i) => edgeKey(key, vertices[(i + 1) % 3]!));
  const c = face.contact;
  const solid = world.colliders.byHandle.get(face.sign === 1 ? c.colliderB : c.colliderA)!;
  return {
    face,
    normal,
    points,
    vertices,
    edges,
    skin: (solid.contactSkin ?? 0) + (mesh.contactSkin ?? 0),
  };
}

function inward({ normal, points }: Triangle, i: number) {
  return unit(cross(normal, sub(points[(i + 1) % 3]!, points[i]!)))!;
}

// Each contact stores the midpoint of its witnesses. Project back onto the
// mesh to identify the supplying face, edge or vertex.
function sphereOwner(t: Triangle) {
  const { contact, sign } = t.face;
  const p = contact.points[0]!;
  const witness = add(p.position, scale(contact.normal, sign * (p.depth - t.skin) * 0.5));
  const vertex = t.points.findIndex((q) => length(sub(witness, q)) < 1e-7);
  if (vertex !== -1) return t.vertices[vertex];
  const edge = t.points.findIndex((q, i) => Math.abs(dot(sub(witness, q), inward(t, i))) < 1e-7);
  return t.edges[edge];
}

/** A true face beats an edge or vertex in its Voronoi boundary. Among
 * several triangles meeting at a ridge or peak, take the closest first.
 * Interior projections on both sides of a valley remain separate. */
function sphereFaces(triangles: Triangle[]) {
  const claimed = new Set<string>();
  const accepted = new Set<Face>();
  const mark = (t: Triangle) => {
    for (const v of t.vertices) claimed.add(v);
    for (const e of t.edges) claimed.add(e);
  };
  const candidates: { owner: string; t: Triangle; gap: number }[] = [];
  for (const t of triangles) {
    const owner = sphereOwner(t);
    if (owner === undefined) {
      accepted.add(t.face);
      mark(t);
    } else {
      const gap = t.skin - t.face.contact.points[0]!.depth;
      candidates.push({ owner, t, gap });
    }
  }
  candidates.sort((a, b) =>
    Math.abs(a.gap - b.gap) > 1e-10 ? a.gap - b.gap : a.t.face.mesh - b.t.face.mesh
  );
  for (const { owner, t } of candidates) {
    if (!claimed.has(owner)) accepted.add(t.face);
    mark(t);
  }
  return triangles.filter((t) => accepted.has(t.face)).map((t) => t.face);
}

/** Discard lateral constraints along nearly flat seams. Both incident
 * faces must be present after filtering and wound in opposite directions
 * on the shared edge. Leave steep creases active for hulls and capsules. */
function seamFaces(triangles: Triangle[]) {
  const incident = new Map<string, { t: Triangle; i: number }[]>();
  for (const t of triangles)
    for (const [i, key] of t.edges.entries()) {
      const list = incident.get(key) ?? [];
      list.push({ t, i });
      incident.set(key, list);
    }
  const hidden = new Set<Face>();
  for (const pair of incident.values()) {
    if (pair.length !== 2) continue;
    const a = pair[0]!,
      b = pair[1]!;
    // The native mesh builder treats bends below about five degrees as flat.
    if (dot(a.t.normal, b.t.normal) <= 0.9962 || a.t.vertices[a.i] !== b.t.vertices[(b.i + 1) % 3])
      continue;
    for (const { t, i } of pair) {
      const { face, normal, points, skin } = t;
      const axis = inward(t, i);
      const along = face.sign * dot(face.contact.normal, axis);
      if (along >= -1e-6 || Math.abs(dot(face.contact.normal, normal)) > 0.996) continue;
      if (
        face.contact.points.some(
          (p) =>
            Math.abs(dot(sub(p.position, points[i]!), axis) + along * (p.depth - skin) * 0.5) < 1e-6
        )
      )
        hidden.add(face);
    }
  }
  return triangles
    .filter(({ face }) => hidden.size === triangles.length || !hidden.has(face))
    .map((t) => t.face);
}

/** Keep culled back faces out of both the new solve and recycled anchors. */
export function activeFaces(
  world: World,
  faces: Face[],
  identifyEdges: boolean,
  oneSided: boolean
) {
  if (!oneSided && (!identifyEdges || faces.length < 2)) return { active: faces, admitted: faces };
  const { sign, contact } = faces[0]!;
  const solid = world.colliders.byHandle.get(sign === 1 ? contact.colliderB : contact.colliderA)!;
  const center = colliderPose(world, solid).position;
  const triangles = faces
    .map((face) => triangle(world, face))
    .filter((t) => !oneSided || dot(t.normal, sub(center, t.points[0]!)) >= 0);
  const admitted = oneSided ? triangles.map((t) => t.face) : faces;
  const active =
    !identifyEdges || triangles.length < 2
      ? admitted
      : solid.shape.type === 'sphere'
        ? sphereFaces(triangles)
        : seamFaces(triangles);
  return { active, admitted };
}
