/**
 * Collision proxies: a shape placed in the world, seen by the narrowphase only
 * through its core kind, radius, support and features. Colliders, query shapes
 * and query points all become proxies, so one narrowphase serves all of them.
 */

import {
  COLLISION_CORES,
  SHAPES,
  type CollisionCoreName,
  type ShapeDescriptor,
} from '@danielsimonjr/physjs-core';
import { isHalfSpace, planeAt } from './half-space';
import { kernelOf } from './shape-kernels';
import { directionToLocal, directionToWorld, pointToWorld, type Pose } from './pose';
import { add, cross, scale, sub, unit, type Vec } from './vector';

/** A shape in the world frame. */
export interface Proxy {
  /** Collider transform for local feature filters. Absent on point probes. */
  readonly pose?: Pose;
  /** The core kind, from the `SHAPES` row. */
  readonly core: CollisionCoreName;
  /** Radius swept around the core. */
  readonly radius: number;
  /** A point inside the core, used to seed searches. */
  readonly center: readonly number[];
  /** The core point farthest along world direction `d`. */
  support(d: Vec): number[];
  /** The core feature facing world direction `d`, world frame. */
  feature(d: Vec): number[][];
  /** Counter-clockwise convex core in a planar world, in world coordinates. */
  readonly planar?: number[][] | undefined;
  /** Unit outward normal of an unbounded solid through center. */
  readonly halfSpace?: number[] | undefined;
  /** Plane normal for an exactly flat 3D core during deep overlap. */
  readonly planeNormal?: number[] | undefined;
  /** Ends of an analytic core, world frame. */
  readonly ends?: readonly [number[], number[]] | undefined;
}

const CORE_OF = new Map<string, CollisionCoreName>(SHAPES.map((row) => [row.type, row.core]));
const ANALYTIC = new Map<string, boolean>(COLLISION_CORES.map((row) => [row.name, row.analytic]));

/** Whether a core kind is handled by the analytic narrowphase. */
export const isAnalytic = (core: CollisionCoreName): boolean => ANALYTIC.get(core)!;

/** World-space vertices of the planar core, excluding any sweep radius. */
function planarVertices(
  shape: ShapeDescriptor,
  pose: Pose,
  ends: [number[], number[]] | undefined
) {
  if (shape.type === 'circle') return [[...pose.position]];
  if (shape.type === 'capsule2d' || shape.type === 'segment2d') return ends;
  if (shape.type === 'rectangle' || shape.type === 'roundedRectangle') {
    const x = shape.halfExtents[0]!,
      y = shape.halfExtents[1]!;
    return [
      [-x, -y, 0],
      [x, -y, 0],
      [x, y, 0],
      [-x, y, 0],
    ].map((p) => pointToWorld(pose, p));
  }
  if (shape.type === 'polygon' || shape.type === 'roundedPolygon')
    return shape.vertices.map((p) => pointToWorld(pose, [p[0]!, p[1]!, 0]));
  return undefined;
}

/** The proxy of `shape` placed at `pose`. */
export function shapeProxy(shape: ShapeDescriptor, pose: Pose): Proxy {
  const kernel = kernelOf(shape);
  const core = CORE_OF.get(shape.type)!;
  const ends = isAnalytic(core) ? kernel.ends?.(shape) : undefined;
  const worldEnds: [number[], number[]] | undefined = ends && [
    pointToWorld(pose, ends[0]),
    pointToWorld(pose, ends[1]),
  ];
  let planeNormal: number[] | undefined;
  if (shape.type === 'roundedTriangle') {
    const [a, b, c] = shape.vertices;
    const n = unit(cross(sub(Array.from(b), Array.from(a)), sub(Array.from(c), Array.from(a))))!;
    planeNormal = directionToWorld(pose, n);
  }
  return {
    core,
    pose,
    planeNormal,
    halfSpace: isHalfSpace(shape) ? planeAt(shape, pose).normal : undefined,
    radius: kernel.radius(shape),
    // Off-origin segments need their world midpoint for analytic crossing/collinear contacts.
    center:
      worldEnds && (shape.type === 'segment' || shape.type === 'segment2d')
        ? scale(add(worldEnds[0], worldEnds[1]), 0.5)
        : pose.position,
    support: (d) => pointToWorld(pose, kernel.support(shape, directionToLocal(pose, d))),
    feature: (d) =>
      kernel.feature(shape, directionToLocal(pose, d)).map((p) => pointToWorld(pose, p)),
    ends: worldEnds,
    planar: planarVertices(shape, pose, worldEnds),
  };
}

/** The proxy of a single world point (radius 0). */
export function pointProxy(point: Vec): Proxy {
  const p = Array.from(point);
  return {
    core: 'point',
    radius: 0,
    center: p,
    support: () => [...p],
    feature: () => [[...p]],
    ends: [[...p], [...p]],
    planar: [p],
  };
}
