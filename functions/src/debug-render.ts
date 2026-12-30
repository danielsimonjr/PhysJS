import { type BodyHandle, type ShapeDescriptor, type World } from '@danielsimonjr/physjs-core';
import { bodyPose, colliderPose, directionToWorld, pointToWorld } from './collision/pose';
import { candidates, type QueryFilter } from './collision/query-filter';
import { add } from './collision/vector';
import { isSleeping } from './dynamics/sleep';
import { getBodyType, isBodyEnabled } from './world/bodies';
import { activeCollider, packHandle } from './world/handles';
import { originPose } from './world/mass-frame';

/** Pairs of world-space vertices. One colour per endpoint. */
export interface DebugRenderBuffers {
  readonly vertices: Float32Array;
  readonly colors: Float32Array;
}
type Edge = (a: number[], b: number[]) => void;
type Color = readonly [number, number, number];
const axes: Color[] = [
  [0.5, 0, 0],
  [0, 0.2, 0],
  [0, 0, 0.4],
];
const cube = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

// The packed format samples a full circle at 20 angles. Keep the callback
// renderer's higher-resolution outlines independent of this convention.
function outline(
  shape: ShapeDescriptor,
  edge: Edge,
  fallback: (s: ShapeDescriptor, e: Edge) => void
) {
  function path(p: number[][], close: 'forward' | 'reverse' | 'open' = 'forward') {
    for (let i = 1; i < p.length; i++) edge(p[i - 1]!, p[i]!);
    if (close === 'forward') edge(p.at(-1)!, p[0]!);
    else if (close === 'reverse') edge(p[0]!, p.at(-1)!);
  }
  function arc(n: number, part: number, point: (c: number, s: number) => number[]) {
    return Array.from({ length: n }, (_, i) => point(Math.cos(i * part), Math.sin(i * part)));
  }
  const dt = Math.PI / 10;
  switch (shape.type) {
    case 'circle': {
      const r = shape.radius;
      path(
        arc(20, dt, (c, s) => [r * c, r * s, 0]),
        'reverse'
      );
      edge([0.2 * r, 0, 0], [0.8 * r, 0, 0]);
      return;
    }
    case 'capsule2d': {
      const { radius: r, halfHeight: h } = shape;
      const points = arc(20, dt / 2, (c, s) => [r * c, h + r * s, 0]);
      // The packed native outline joins the sampled half-arcs directly.
      path(points.concat(points.map((p) => [-p[0]!, -p[1]!, 0])), 'reverse');
      return;
    }
    case 'sphere': {
      const r = shape.radius;
      path(arc(20, dt, (c, s) => [r * c, 0, r * s]));
      path(arc(20, dt, (c, s) => [r * c, -r * s, 0]));
      path(arc(20, dt, (c, s) => [0, r * c, r * s]));
      return;
    }
    case 'capsule':
    case 'cylinder':
    case 'cone': {
      const { radius: r, halfHeight: h } = shape;
      const cone = shape.type === 'cone';
      const low = cone ? -h / 2 : -h,
        high = low + 2 * h;
      for (const [x, z] of [
        [-r, 0],
        [0, r],
        [r, 0],
        [0, -r],
      ] as const)
        edge([x, low, z], cone ? [0, high, 0] : [x, high, z]);
      for (const y of cone ? [low] : [low, high]) path(arc(20, dt, (c, s) => [r * c, y, r * s]));
      if (shape.type === 'capsule')
        for (const sign of [1, -1]) {
          path(
            arc(11, dt, (c, s) => [r * c, sign * (h + r * s), 0]),
            'open'
          );
          path(
            arc(11, dt, (c, s) => [0, sign * (h + r * s), -r * c]),
            'open'
          );
        }
      return;
    }
    case 'rectangle':
    case 'box': {
      const a = shape.halfExtents;
      const ring = (z: number) => cube.map(([x, y]) => [x * a[0]!, y * a[1]!, z]);
      if (shape.type === 'rectangle') path(ring(0), 'reverse');
      else {
        const p = ring(-a[2]!),
          q = ring(a[2]!);
        path(p);
        path(q);
        p.forEach((v, i) => edge(v, q[i]!));
      }
      return;
    }
    case 'roundedRectangle': {
      const a = shape.halfExtents,
        r = shape.borderRadius;
      const points = cube.flatMap(([x, y], j) =>
        arc(6, dt, (c, s) => {
          const u = [-c, s, c, -s][j]!,
            v = [-s, -c, s, c][j]!;
          return [a[0]! * x + r * u, a[1]! * y + r * v, 0];
        })
      );
      path(points, 'reverse');
      return;
    }
    case 'roundedBox': {
      const a = shape.halfExtents,
        r = shape.borderRadius;
      for (const k of [0, 1, 2])
        for (const sign of [1, -1]) {
          const i = (k + 1) % 3,
            j = (k + 2) % 3;
          path(
            cube.map(([x, y]) => {
              const p = [0, 0, 0];
              p[k] = sign * (a[k]! + r);
              p[i] = (k === 1 ? y : x) * a[i]!;
              p[j] = (k === 1 ? -x : y) * a[j]!;
              return p;
            })
          );
        }
      for (const z of [-1, 1])
        for (const [x, y] of cube) {
          const signs = [x, y, z];
          const v = signs.map((s, i) => s * a[i]!);
          for (const k of [0, 1, 2])
            path(
              arc(6, dt, (c, s) => {
                const l = (k + 1) % 3,
                  p = v.slice();
                p[k]! += r * c * signs[k]!;
                p[l]! += r * s * signs[l]!;
                return p;
              }),
              'open'
            );
        }
      return;
    }
    case 'triangle':
    case 'polygon':
      path(
        shape.vertices.map((p) => [p[0]!, p[1]!, p[2] ?? 0]),
        'reverse'
      );
      return;
    default:
      fallback(shape, edge);
  }
}

export function renderLines(
  world: World,
  filter: QueryFilter,
  fallback: (s: ShapeDescriptor, e: Edge) => void
): DebugRenderBuffers {
  const { dims, bodies } = world;
  const vertices: number[] = [],
    colors: number[] = [];
  function line(
    a: readonly number[],
    b: readonly number[],
    rgb: Color,
    disabled: boolean,
    sleep: boolean
  ) {
    const grey = (Math.max(...rgb) + Math.min(...rgb)) * 0.5;
    for (const p of [a, b]) {
      for (let i = 0; i < dims; i++) vertices.push(p[i]!);
      for (const c of rgb) colors.push(disabled ? grey : sleep ? 0.2 * c : c);
      colors.push(1);
    }
  }
  // Apply the predicate once per collider. A rejected collider hides the
  // axes and joints of its body, but other matching shapes remain visible.
  const selected = new Map(candidates(world, filter, true));
  const hidden = new Set<BodyHandle>();
  for (const [h, c] of world.colliders.byHandle) if (!selected.has(h)) hidden.add(c.body);
  if (filter.excludeBody !== undefined) hidden.add(filter.excludeBody);
  for (let i = 0; i < bodies.size; i++) {
    if (!bodies.alive[i]) continue;
    const h = packHandle(i, bodies.generation[i]!);
    if (hidden.has(h)) continue;
    const pose = originPose(world, h),
      center = bodyPose(world, h).position;
    for (let j = 0; j < dims; j++) {
      const p = [0, 0, 0];
      p[j] = 0.5;
      line(
        center,
        add(center, directionToWorld(pose, p)),
        axes[j]!,
        !isBodyEnabled(world, h),
        isSleeping(world, h)
      );
    }
  }
  for (const c of selected.values()) {
    const pose = colliderPose(world, c);
    const type = getBodyType(world, c.body);
    const color: Color =
      type === 'dynamic' ? [0.6, 0, 0.2] : type === 'static' ? [0.8, 0.4, 0] : [0.6, 0.2, 0];
    const disabled = !activeCollider(world, c),
      sleep = isSleeping(world, c.body);
    outline(
      c.shape,
      (a, b) => line(pointToWorld(pose, a), pointToWorld(pose, b), color, disabled, sleep),
      fallback
    );
  }
  for (const j of world.joints.byHandle.values()) {
    const a = j.bodyA,
      b = j.bodyB;
    if (hidden.has(a) || hidden.has(b)) continue;
    const x = pointToWorld(bodyPose(world, a), j.localAnchorA),
      y = pointToWorld(bodyPose(world, b), j.localAnchorB);
    const disabled = !isBodyEnabled(world, a) || !isBodyEnabled(world, b);
    const sleep = isSleeping(world, a) || isSleeping(world, b);
    line(originPose(world, a).position, x, [0.2, 0.2, 0.6], disabled, sleep);
    line(x, y, [0.6, 0.2, 0.2], disabled, sleep);
    line(y, originPose(world, b).position, [0.2, 0.2, 0.6], disabled, sleep);
  }
  return { vertices: Float32Array.from(vertices), colors: Float32Array.from(colors) };
}
