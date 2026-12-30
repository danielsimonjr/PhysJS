/** Volume and centroidal moments of convex cores swept by a disc or sphere. */
import { massProperties } from '@danielsimonjr/mathts-functions';
import type {
  RoundedBoxShape,
  RoundedConeShape,
  RoundedCylinderShape,
  RoundedPolygonShape,
  RoundedRectangleShape,
} from '@danielsimonjr/physjs-core';
import { coneProfile, roundedConeMass } from './rounded-cone';
import { roundMass } from './round';
import { roundedHullMass } from './rounded-hull-mass';
import type { RoundedHull } from './rounded-hull';
import { add, dot, length, scale, sub } from './vector';

type Rounded =
  | RoundedHull
  | RoundedConeShape
  | RoundedBoxShape
  | RoundedCylinderShape
  | RoundedRectangleShape
  | RoundedPolygonShape;

function central3d(mass: number, x: number, y: number, z: number) {
  return {
    dims: 3,
    centroid: [0, 0, 0],
    mass,
    inertia: [
      [x, 0, 0],
      [0, y, 0],
      [0, 0, z],
    ],
  };
}

/**
 * Partition by which coordinates are outside the core. For k outside axes,
 * all sign combinations together have the measure of a k-ball times the
 * lengths of the inside axes. The shifted coordinates need E|x| and E[x²]
 * of that ball. Reflection symmetry cancels the products of inertia.
 */
function boxMass(shape: RoundedBoxShape | RoundedRectangleShape, density: number) {
  const h = Array.from(shape.halfExtents);
  const r = shape.borderRadius;
  const volume = [1, 2 * r, Math.PI * r * r, (4 * Math.PI * r ** 3) / 3];
  const meanAbs = [0, r / 2, (4 * r) / (3 * Math.PI), (3 * r) / 8];
  const moment = h.map(() => 0);
  let mass = 0;
  for (let mask = 0; mask < 1 << h.length; mask++) {
    let k = 0,
      m = density;
    for (let i = 0; i < h.length; i++) {
      if (mask & (1 << i)) k++;
      else m *= 2 * h[i]!;
    }
    m *= volume[k]!;
    mass += m;
    for (let i = 0; i < h.length; i++) {
      const x = h[i]!;
      moment[i]! +=
        m * (mask & (1 << i) ? x * x + 2 * x * meanAbs[k]! + (r * r) / (k + 2) : (x * x) / 3);
    }
  }
  const [x, y, z] = moment as [number, number, number];
  return h.length === 2
    ? { dims: 2, centroid: [0, 0], mass, inertia: x + y }
    : central3d(mass, y + z, x + z, x + y);
}

/**
 * Integrate horizontal discs. The cap at y = h+t has radius a+√(r²−t²)
 * for 0 ≤ t ≤ r. The three cap integrals below are the zeroth, first and
 * second t-moments of radius². Axial inertia also needs radius⁴.
 */
function cylinderMass(shape: RoundedCylinderShape, density: number) {
  const { radius: a, halfHeight: h, borderRadius: r } = shape;
  const side = a + r;
  const pi = Math.PI;
  const cap = a * a * r + (pi * a * r * r) / 2 + (2 * r ** 3) / 3;
  const first = (a * a * r * r) / 2 + (2 * a * r ** 3) / 3 + r ** 4 / 4;
  const second = (a * a * r ** 3) / 3 + (pi * a * r ** 4) / 8 + (2 * r ** 5) / 15;
  const fourth =
    a ** 4 * r +
    pi * a ** 3 * r * r +
    4 * a * a * r ** 3 +
    (3 * pi * a * r ** 4) / 4 +
    (8 * r ** 5) / 15;
  const mass = 2 * pi * density * (h * side ** 2 + cap);
  const axial = pi * density * (h * side ** 4 + fourth);
  const lateral =
    axial / 2 +
    2 * pi * density * ((h ** 3 * side ** 2) / 3 + h * h * cap + 2 * h * first + second);
  return central3d(mass, lateral, axial, lateral);
}

/** Edge strips and the circular sector between each pair of outward normals. */
export function polygonMass(shape: RoundedPolygonShape, density: number) {
  const r = shape.borderRadius;
  const vertices = shape.vertices.map((p) => Array.from(p));
  const core = massProperties({ type: 'polygon', vertices }, 1);
  const edges = vertices.map((v, i) => {
    const w = vertices[(i + 1) % vertices.length]!;
    const e = sub(w, v);
    const l = length(e);
    return { normal: [e[1]! / l, -e[0]! / l], l, midpoint: scale(add(v, w), 0.5) };
  });
  let area = core.mass;
  let first = scale(core.centroid, area);
  let polar = (core.inertia as number) + area * dot(core.centroid, core.centroid);
  edges.forEach(({ normal: n, l, midpoint }, i) => {
    const strip = l * r;
    const center = add(midpoint, scale(n, r / 2));
    area += strip;
    first = add(first, scale(center, strip));
    polar += strip * (dot(center, center) + (l * l + r * r) / 12);

    const v = vertices[i]!;
    const p = edges[(i + edges.length - 1) % edges.length]!.normal;
    const turn = Math.atan2(p[0]! * n[1]! - p[1]! * n[0]!, dot(p, n));
    const sector = (turn * r * r) / 2;
    const relative = scale([n[1]! - p[1]!, p[0]! - n[0]!], r ** 3 / 3);
    area += sector;
    first = add(first, add(scale(v, sector), relative));
    polar += sector * (dot(v, v) + (r * r) / 2) + 2 * dot(v, relative);
  });
  const centroid = scale(first, 1 / area);
  return {
    dims: 2,
    centroid,
    mass: area * density,
    inertia: density * (polar - dot(first, centroid)),
  };
}

/** Compute mass properties for a rounded shape at the given density. */
export function roundedMass(shape: Rounded, density: number) {
  if (shape.type === 'roundedTriangle' || shape.type === 'roundedConvexPolyhedron')
    return roundedHullMass(shape, density);
  if (shape.type === 'roundedCone') return roundedConeMass(shape, density);
  if (shape.type === 'roundedPolygon') return polygonMass(shape, density);
  if (shape.type === 'roundedCylinder') return cylinderMass(shape, density);
  return boxMass(shape, density);
}

/** Use the unswept material. Mass centroids are relative to the rounded
 * geometry origin, which may differ for a cone or asymmetric hull. */
export function roundedCoreMass(shape: Rounded, density: number) {
  switch (shape.type) {
    case 'roundedTriangle':
      return central3d(0, 0, 0, 0);
    case 'roundedCone': {
      const { radius, halfHeight } = shape;
      return {
        ...roundMass({ type: 'cone', radius, halfHeight }, density),
        centroid: [0, halfHeight / 2 - coneProfile(shape).center, 0],
      };
    }
    case 'roundedCylinder':
      return roundMass(
        { type: 'cylinder', radius: shape.radius, halfHeight: shape.halfHeight },
        density
      );
    case 'roundedRectangle':
      return massProperties(
        { type: 'rectangle', halfExtents: Array.from(shape.halfExtents) },
        density
      );
    case 'roundedBox':
      return massProperties({ type: 'box', halfExtents: Array.from(shape.halfExtents) }, density);
    case 'roundedPolygon':
      return massProperties(
        { type: 'polygon', vertices: shape.vertices.map((p) => Array.from(p)) },
        density
      );
    case 'roundedConvexPolyhedron':
      return massProperties(
        { type: 'convexPolyhedron', vertices: shape.vertices.map((p) => Array.from(p)) },
        density
      );
  }
}
