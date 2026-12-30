/** Vertical SCM probes against each enabled solid on the specified body. */
import { activeCollider } from './world/handles';
import type { BodyHandle, ColliderHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import { colliderAabb } from './collision/broadphase';
import { isHalfSpace } from './collision/half-space';
import {
  colliderPose,
  directionToLocal,
  pointToLocal,
  pointToWorld,
  type Pose,
} from './collision/pose';
import { kernelOf } from './collision/shape-kernels';
import type { Soil } from './soil';
import type { SoilContactShear, wheelPad } from './soil-wheel';

/** Use the exposed underside of a union of physical colliders for soil contact. */
export interface SoilColliderFootprint {
  readonly body: BodyHandle;
  /** Resolve all current colliders, or select handles owned by this body. */
  readonly colliders: 'all' | readonly ColliderHandle[];
  /** Override the connected patch's effective Bekker width in metres. */
  readonly width?: number;
  /** Additional belt or tread velocity in local coordinates, m/s. */
  readonly velocity?: readonly number[];
  readonly shear?: SoilContactShear;
}

/** Collect the shapes that interact with the soil. */
export function soilShapes(
  world: World,
  body: BodyHandle,
  selection: SoilColliderFootprint['colliders']
): ColliderRecord[] {
  const shapes: ColliderRecord[] = [];
  const add = (c: ColliderRecord) => {
    // Sprocket rollers mark paired engagement sections only.
    if (!activeCollider(world, c) || c.sensor || c.trackShoe?.roller) return;
    if (isHalfSpace(c.shape)) throw new RangeError('soil contact needs bounded colliders');
    shapes.push(c);
  };
  if (selection === 'all') {
    for (const c of world.colliders.byHandle.values()) if (c.body === body) add(c);
  } else {
    if (!Array.isArray(selection) || new Set(selection).size !== selection.length)
      throw new TypeError('expected distinct soil collider handles');
    for (const handle of selection) {
      const c = world.colliders.byHandle.get(handle);
      if (!c || c.body !== body) throw new RangeError('missing soil collider or wrong owner');
      add(c);
    }
  }
  return shapes;
}

interface Hit {
  index: number;
  cell: number;
  point: number[];
  width?: number;
}

/** The hull of the sample centers gives b = 2A/P. Work in grid units to
 * avoid cancellation for far-away terrain. A line has no area. */
function patchWidth(ids: number[], stride: number, spacing: number): number {
  const points = ids
    .map((id) => ({ x: id % stride, z: Math.floor(id / stride) }))
    .sort((a, b) => a.x - b.x || a.z - b.z);
  if (points.length < 3) return 0;
  type Point = (typeof points)[number];
  const turn = (a: Point, b: Point, c: Point) =>
    (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  const chain = () => {
    const path: Point[] = [];
    for (const p of points) {
      while (path.length >= 2 && turn(path.at(-2)!, path.at(-1)!, p) <= 0) path.pop();
      path.push(p);
    }
    path.pop();
    return path;
  };
  const hull = chain();
  points.reverse();
  hull.push(...chain());
  let area2 = 0,
    perimeter = 0;
  let a = hull.at(-1)!;
  for (const b of hull) {
    area2 += turn(hull[0]!, a, b);
    perimeter += Math.hypot(b.x - a.x, b.z - a.z);
    a = b;
  }
  return area2 * spacing * spacing < 2e-6 ? 0 : (spacing * area2) / perimeter;
}

function widths(hits: Map<number, Hit>, stride: number, h: number) {
  for (const [start, first] of hits) {
    if (first.width !== undefined) continue;
    const component = [start];
    first.width = 0;
    const visit = (id: number) => {
      const next = hits.get(id);
      if (next && next.index === first.index && next.width === undefined) {
        next.width = 0;
        component.push(id);
      }
    };
    for (const k of component) {
      if (k % stride) visit(k - 1);
      if (k % stride < stride - 1) visit(k + 1);
      visit(k - stride);
      visit(k + stride);
    }
    const width = patchWidth(component, stride, h);
    for (const k of component) hits.get(k)!.width = width;
  }
}

/** Use the same world-plane edge expression on both sides of a triangle
 * seam. Local ray roundoff can leave grid nodes lying on neither face. */
function triangleHeight(pose: Pose, vertices: readonly ArrayLike<number>[]) {
  const [a, b, c] = vertices.map((p) => pointToWorld(pose, Array.from(p))) as [
    number[],
    number[],
    number[],
  ];
  const edge = (p: number[], q: number[], x: number, z: number) =>
    (p[0]! - x) * (q[2]! - z) - (p[2]! - z) * (q[0]! - x);
  const area = edge(b, c, a[0]!, a[2]!);
  const scale = Math.max(...[a, b, c].flatMap((p) => [Math.abs(p[0]!), Math.abs(p[2]!)]));
  const side = Math.max(
    ...[a, b, c].map((p, i) => Math.hypot(p[0]! - [b, c, a][i]![0]!, p[2]! - [b, c, a][i]![2]!))
  );
  const eps = 32 * Number.EPSILON * scale * side;
  return (x: number, z: number) => {
    if (Math.abs(area) <= eps) return;
    const wa = edge(b, c, x, z),
      wb = edge(c, a, x, z),
      wc = edge(a, b, x, z);
    if (area > 0 ? Math.min(wa, wb, wc) < -eps : Math.max(wa, wb, wc) > eps) return;
    return a[1]! + (wb * (b[1]! - a[1]!) + wc * (c[1]! - a[1]!)) / area;
  };
}

/** Ray origin and direction are transformed once per shape where possible.
 * Each subcell belongs only to its lowest hit, even at compound seams. */
export function sampleSoilGeometry(
  world: World | undefined,
  soil: Soil,
  pads: readonly {
    shapes?: readonly ColliderRecord[];
    width?: number;
    wheel?: ReturnType<typeof wheelPad>['wheel'];
  }[]
): Map<number, Hit> {
  const hits = new Map<number, Hit>();
  const { origin, cellSize, columns, rows, samplesPerAxis: n = 1 } = soil.options;
  const nx = columns * n,
    nz = rows * n,
    h = cellSize / n;
  for (const [index, p] of pads.entries()) {
    const sample = (
      min: readonly number[],
      max: readonly number[],
      height: (x: number, z: number) => number | undefined
    ) => {
      if (![...min, ...max].every(Number.isFinite))
        throw new RangeError('invalid soil collider bounds');
      const loX = Math.max(0, Math.floor((min[0]! - origin[0]!) / h));
      const loZ = Math.max(0, Math.floor((min[2]! - origin[2]!) / h));
      const hiX = Math.min(nx - 1, Math.floor((max[0]! - origin[0]!) / h));
      const hiZ = Math.min(nz - 1, Math.floor((max[2]! - origin[2]!) / h));
      if (loX > hiX || loZ > hiZ) return;
      for (let j = loZ; j <= hiZ; j++) {
        const z = origin[2]! + (j + 0.5) * h;
        for (let i = loX; i <= hiX; i++) {
          const cell = Math.floor(j / n) * columns + Math.floor(i / n);
          const top = soil.rest[cell]! - soil.rut[cell]!;
          if (min[1]! >= top) continue;
          const id = j * nx + i;
          const prev = hits.get(id);
          if (prev && prev.point[1]! <= min[1]!) continue;
          const x = origin[0]! + (i + 0.5) * h;
          const y = height(x, z);
          if (y === undefined) continue;
          if (!Number.isFinite(y)) throw new RangeError('invalid soil ray intersection');
          if (y >= top || (prev && prev.point[1]! <= y)) continue;
          hits.set(id, {
            index,
            cell,
            point: [x, y, z],
            ...(p.width === undefined ? {} : { width: p.width }),
          });
        }
      }
    };
    if (p.wheel) sample(p.wheel.min, p.wheel.max, p.wheel.height);
    if (!p.shapes || !world) continue;
    for (const collider of p.shapes) {
      const { min, max } = colliderAabb(world, collider);
      const pose = colliderPose(world, collider);
      const direction = directionToLocal(pose, [0, 1, 0]);
      const shape = collider.shape;
      const kernel = kernelOf(shape);
      const triangle = shape.type === 'triangle' ? triangleHeight(pose, shape.vertices) : undefined;
      // Start strictly outside the AABB. A ray originating inside a shape would return zero.
      const base =
        min[1] - Math.max(1e-6, (max[1] - min[1]) * 1e-6, Math.abs(min[1]) * Number.EPSILON * 8);
      sample(
        min,
        max,
        triangle ??
          ((x, z) => {
            const hit = kernel.raycast(shape, pointToLocal(pose, [x, base, z]), direction);
            return hit ? base + hit.t : undefined;
          })
      );
    }
  }
  // Width belongs to the connected contact patch, including adjacent samples
  // on material with Kc = 0. Use the local Kc only after grouping the hits.
  if (soil.materials.some((m) => m.bekkerKc > 0)) widths(hits, nx, h);
  return hits;
}
