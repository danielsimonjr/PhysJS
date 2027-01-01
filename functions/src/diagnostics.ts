/** Trusted local state recordings and renderer-independent diagnostics. */
import { convexHull3D } from '@danielsimonjr/mathts-functions';
import {
  BODY_TYPES,
  type Aabb,
  type BodyHandle,
  type BodyTypeName,
  type ColliderHandle,
  type ContactManifold,
  type JointHandle,
  type ShapeDescriptor,
  type World,
} from '@danielsimonjr/physjs-core';
import { broadphaseTreeHeight, colliderAabb } from './collision/broadphase';
import { queryBvhHeight } from './collision/query-bvh';
import { coneProfile } from './collision/rounded-cone';
import { roundedMesh } from './collision/rounded-hull';
import { add, scale, cross, neg, unit } from './collision/vector';
import { halfSpaceNormal } from './collision/half-space';
import { findContacts } from './collision/contacts';
import { bodyPose, colliderPose, pointToWorld } from './collision/pose';
import { copyShape } from './world/colliders';
import { packHandle, activeCollider, disabledSlot, slotOf } from './world/handles';
import { snapshot, restore } from './world/snapshot';
import { step } from './world/step';
import { renderLines, type DebugRenderBuffers, type DebugRenderOptions } from './debug-render';
export { DebugRenderMode, type DebugRenderBuffers, type DebugRenderOptions } from './debug-render';

/** Captured state of one recorded frame. */
export interface RecordedFrame {
  readonly index: number;
  readonly time: number;
  readonly steps: number;
  readonly state: ArrayBuffer;
}

/** Sequence of captured world states. */
export interface WorldRecording {
  readonly dims: World['dims'];
  readonly integrator: World['integrator'];
  readonly capacity: number;
  /** Oldest to newest, retaining original indices after eviction. Treat the buffers as read-only. */
  readonly frames: RecordedFrame[];
}

/** Create a bounded timeline containing the current world as frame 0. */
export function createRecording(world: World, capacity = 600): WorldRecording {
  if (!Number.isSafeInteger(capacity) || capacity <= 0)
    throw new RangeError('capacity must be a positive safe integer');
  const recording: WorldRecording = {
    dims: world.dims,
    integrator: world.integrator,
    capacity,
    frames: [],
  };
  recordFrame(world, recording);
  return recording;
}

function checkAppend(world: World, recording: WorldRecording): void {
  if (world.dims !== recording.dims || world.integrator !== recording.integrator)
    throw new RangeError('incompatible recording');
  const last = recording.frames.at(-1);
  if (last && (world.time < last.time || world.steps < last.steps))
    throw new RangeError('cannot append after rewind; start a new recording');
}

/** Append an exact snapshot including handles, solver caches, events and queued loads. */
export function recordFrame(world: World, recording: WorldRecording): RecordedFrame {
  checkAppend(world, recording);
  const { frames } = recording;
  const index = (frames.at(-1)?.index ?? -1) + 1;
  const frame = { index, time: world.time, steps: world.steps, state: snapshot(world) };
  frames.push(frame);
  if (frames.length > recording.capacity) frames.shift();
  return frame;
}

/** Advance once using a chosen backend and record the result. */
export function recordStep(
  world: World,
  recording: WorldRecording,
  dt: number,
  advance: (world: World, dt: number) => void = step
): RecordedFrame {
  checkAppend(world, recording);
  advance(world, dt);
  return recordFrame(world, recording);
}

function at(recording: WorldRecording, index: number): RecordedFrame {
  const frame = recording.frames[index - recording.frames[0]!.index];
  if (!Number.isSafeInteger(index) || !frame || frame.index !== index)
    throw new RangeError('frame outside retained history');
  return frame;
}

/** Restore a retained frame by its original index. Only use trusted state. */
export function seekFrame(world: World, recording: WorldRecording, index: number): RecordedFrame {
  const frame = at(recording, index);
  restore(world, frame.state);
  return frame;
}

/** Restore the most recent sample at or before a retained time in seconds. */
export function seekTime(world: World, recording: WorldRecording, time: number): RecordedFrame {
  const frames = recording.frames;
  if (!Number.isFinite(time) || time < frames[0]!.time || time > frames.at(-1)!.time)
    throw new RangeError('time outside retained history');
  let lo = 0,
    hi = frames.length;
  while (lo + 1 < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (frames[mid]!.time <= time) lo = mid;
    else hi = mid;
  }
  return seekFrame(world, recording, frames[lo]!.index);
}

/** Visit restored states in either direction, inclusive. Leaves world at the last visited frame. */
export function replay(
  world: World,
  recording: WorldRecording,
  visit: (world: World, frame: RecordedFrame) => void,
  from = recording.frames[0]!.index,
  to = recording.frames.at(-1)!.index
): void {
  at(recording, from);
  at(recording, to);
  for (let i = from; ; i += from < to ? 1 : -1) {
    const frame = seekFrame(world, recording, i);
    visit(world, frame);
    if (i === to) break;
  }
}

/** Read-only storage, topology and previous-step counters returned by `worldCounters`. */
export interface WorldCounters {
  readonly time: number;
  readonly steps: number;
  readonly bodies: number;
  readonly bodyCapacity: number;
  readonly static: number;
  readonly kinematic: number;
  readonly dynamic: number;
  readonly awake: number;
  readonly sleeping: number;
  readonly disabled: number;
  readonly islands: number;
  readonly colliders: number;
  readonly enabled: number;
  readonly sensors: number;
  readonly chains: number;
  readonly heightfields: number;
  readonly voxelGrids: number;
  readonly joints: number;
  readonly touchingPairs: number;
  readonly sensorPairs: number;
  readonly cachedPoints: number;
  readonly queuedEvents: number;
  readonly broadphaseTreeHeight: number;
  readonly queryTreeHeight: number;
}

/** Current storage and previous step counters. Does not run collision detection. */
export function worldCounters(world: World): WorldCounters {
  const store = world.bodies;
  let staticCount = 0,
    kinematic = 0,
    dynamic = 0,
    awake = 0,
    sleeping = 0,
    disabled = 0,
    enabled = 0,
    sensors = 0,
    overlaps = 0,
    points = 0;
  const parent = new Map<number, number>();
  for (let i = 0; i < store.size; i++) {
    if (!store.alive[i]) continue;
    const type = BODY_TYPES[store.typeIndex[i]!]!;
    const isDisabled = disabledSlot(store, i);
    if (isDisabled) disabled++;
    if (type.dynamic) {
      dynamic++;
      if (!isDisabled) {
        parent.set(i, i);
        if (!store.fields.asleep[i]) awake++;
      }
    } else if (type.name === 'static') {
      staticCount++;
    } else {
      kinematic++;
    }
    if (store.fields.asleep[i]) sleeping++;
  }
  const root = (slot: number): number => {
    while (parent.get(slot) !== slot) {
      const next = parent.get(parent.get(slot)!)!;
      parent.set(slot, next);
      slot = next;
    }
    return slot;
  };
  const connect = (bodyA: BodyHandle, bodyB: BodyHandle) => {
    const a = slotOf(store, bodyA);
    const b = slotOf(store, bodyB);
    if (a < 0 || b < 0 || !parent.has(a) || !parent.has(b)) return;
    const ra = root(a);
    const rb = root(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  for (const c of world.colliders.byHandle.values()) {
    if (activeCollider(world, c)) enabled++;
    if (c.sensor) sensors++;
  }
  for (const [key, pair] of world.solver.touching) {
    if (key.startsWith('sensor:')) overlaps++;
    else connect(pair.bodyA, pair.bodyB);
  }
  for (const j of world.joints.byHandle.values()) {
    if (j.enabled !== false && j.type !== 'filter') connect(j.bodyA, j.bodyB);
  }
  let islands = 0;
  for (const [slot, p] of parent) {
    if (slot === p) islands++;
  }
  for (const rows of world.solver.cache.values()) points += rows.length;
  return {
    time: world.time,
    steps: world.steps,
    bodies: store.live,
    bodyCapacity: store.capacity,
    static: staticCount,
    kinematic,
    dynamic,
    awake,
    sleeping,
    disabled,
    islands,
    colliders: world.colliders.byHandle.size,
    enabled,
    sensors,
    chains: world.colliders.chains?.byHandle.size ?? 0,
    heightfields: world.colliders.heightfields?.byHandle.size ?? 0,
    voxelGrids: world.colliders.voxels?.byHandle.size ?? 0,
    joints: world.joints.byHandle.size,
    touchingPairs: world.solver.touching.size - overlaps,
    sensorPairs: overlaps,
    cachedPoints: points,
    queuedEvents: world.events.length,
    broadphaseTreeHeight: broadphaseTreeHeight(world),
    queryTreeHeight: queryBvhHeight(world),
  };
}

/** Vector primitive for diagnostic drawing. */
export type DebugVector = readonly number[];
/** Callbacks that receive the diagnostic geometry. */
export interface DebugDrawCallbacks {
  /** Positions and lines are always world xyz, rotations are wxyz. */
  body?(
    body: BodyHandle,
    type: BodyTypeName,
    position: DebugVector,
    rotation: DebugVector,
    sleeping: boolean
  ): void;
  shape?(
    handle: ColliderHandle,
    shape: ShapeDescriptor,
    position: DebugVector,
    rotation: DebugVector,
    sensor: boolean
  ): void;
  line?(handle: ColliderHandle, a: DebugVector, b: DebugVector): void;
  aabb?(handle: ColliderHandle, bounds: Aabb): void;
  joint?(handle: JointHandle, a: DebugVector, b: DebugVector): void;
  contact?(manifold: ContactManifold): void;
}

type Edge = (a: number[], b: number[]) => void;

/** Approximate round surfaces with planar rings for visualization only. */
function wire(shape: ShapeDescriptor, edge: Edge) {
  function loop(points: number[][]) {
    points.forEach((p, i) => edge(p, points[(i + 1) % points.length]!));
  }
  function arc(r: number, axis: number, center = 0, sign = 0) {
    const points: number[][] = [];
    const count = sign === 0 ? 24 : 12;
    for (let i = 0; i <= count; i++) {
      const a = (i * Math.PI) / 12;
      const x = r * Math.cos(a),
        y = r * Math.sin(a);
      const h = center + (sign || 1) * y;
      points.push(axis === 0 ? [0, h, x] : axis === 1 ? [x, center, y] : [x, h, 0]);
    }
    for (let i = 1; i < points.length; i++) edge(points[i - 1]!, points[i]!);
  }
  function roundedLoop(
    points: readonly ArrayLike<number>[],
    radius: number,
    place: (x: number, y: number) => number[]
  ) {
    const angles = points.map((p, i) => {
      const q = points[(i + 1) % points.length]!;
      return Math.atan2(p[0]! - q[0]!, q[1]! - p[1]!);
    });
    const outline: number[][] = [];
    points.forEach((p, i) => {
      const start = angles[(i + points.length - 1) % points.length]!;
      const turn = (angles[i]! - start + 2 * Math.PI) % (2 * Math.PI);
      const count = Math.max(1, Math.ceil((turn * 12) / Math.PI));
      for (let j = 0; j <= count; j++) {
        const a = start + (turn * j) / count;
        outline.push(place(p[0]! + radius * Math.cos(a), p[1]! + radius * Math.sin(a)));
      }
    });
    loop(outline);
  }
  switch (shape.type) {
    case 'roundedTriangle':
    case 'roundedConvexPolyhedron': {
      const { points, edges } = roundedMesh(shape);
      for (const { i, j, normal, tangent, angle } of edges) {
        const count = Math.max(1, Math.ceil((angle * 12) / Math.PI));
        let a = points[i]!,
          b = points[j]!;
        for (let k = 0; k <= count; k++) {
          const t = (angle * k) / count;
          const shift = scale(
            add(scale(normal, Math.cos(t)), scale(tangent, Math.sin(t))),
            shape.borderRadius
          );
          const p = add(points[i]!, shift),
            q = add(points[j]!, shift);
          if (k === 0 || k === count) edge(p, q);
          if (k > 0) {
            edge(a, p);
            edge(b, q);
          }
          a = p;
          b = q;
        }
      }
      break;
    }
    case 'roundedCone': {
      const { height, center, angle, r, a } = coneProfile(shape);
      arc(a, 1, -center - r);
      arc(a + r * Math.cos(angle), 1, -center + r * Math.sin(angle));
      arc(r * Math.cos(angle), 1, height - center + r * Math.sin(angle));
      for (const axis of [0, 2])
        for (const sign of [-1, 1]) {
          let previous: number[] | undefined;
          for (const [radial, y, lo, hi] of [
            [a, 0, -Math.PI / 2, angle],
            [0, height, angle, Math.PI / 2],
          ] as const) {
            for (let i = 0; i <= 12; i++) {
              const t = lo + ((hi - lo) * i) / 12;
              const p = [0, y - center + r * Math.sin(t), 0];
              p[axis] = sign * (radial + r * Math.cos(t));
              if (previous) edge(previous, p);
              previous = p;
            }
          }
        }
      break;
    }
    case 'roundedPolygon':
      roundedLoop(shape.vertices, shape.borderRadius, (x, y) => [x, y, 0]);
      break;
    case 'roundedBox':
    case 'roundedRectangle':
    case 'roundedCylinder': {
      const cylinder = shape.type === 'roundedCylinder';
      const h = cylinder
        ? [shape.radius, shape.halfHeight, shape.radius]
        : Array.from(shape.halfExtents);
      const r = shape.borderRadius;
      if (cylinder) {
        for (const sign of [-1, 1]) {
          arc(shape.radius, 1, (shape.halfHeight + r) * sign);
          arc(shape.radius + r, 1, shape.halfHeight * sign);
        }
      }
      for (const axis of h.length === 2 ? [2] : cylinder ? [0, 2] : [0, 1, 2]) {
        const i = (axis + 1) % 3,
          j = (axis + 2) % 3;
        const x = h[i]!,
          y = h[j]!;
        for (const z of h.length === 2 || cylinder ? [0] : [-h[axis]!, h[axis]!]) {
          roundedLoop(
            [
              [-x, -y],
              [x, -y],
              [x, y],
              [-x, y],
            ],
            r,
            (a, b) => {
              const p = [0, 0, 0];
              p[i] = a;
              p[j] = b;
              p[axis] = z;
              return p;
            }
          );
        }
      }
      break;
    }
    case 'cylinder':
    case 'cone': {
      const base = shape.type === 'cone' ? -shape.halfHeight / 2 : -shape.halfHeight;
      const top = base + 2 * shape.halfHeight;
      arc(shape.radius, 1, base);
      if (shape.type === 'cylinder') arc(shape.radius, 1, top);
      for (const sign of [-1, 1])
        for (const i of [0, 2]) {
          const a = [0, base, 0],
            b = [0, top, 0];
          a[i] = sign * shape.radius;
          if (shape.type === 'cylinder') b[i] = a[i]!;
          edge(a, b);
        }
      break;
    }
    case 'sphere':
    case 'circle':
      arc(shape.radius, 2);
      if (shape.type === 'sphere') {
        arc(shape.radius, 1);
        arc(shape.radius, 0);
      }
      break;
    case 'capsule':
    case 'capsule2d':
      for (const s of [-1, 1]) {
        const r = shape.radius,
          h = shape.halfHeight;
        arc(r, 2, h * s, s);
        edge([s * r, -h, 0], [s * r, h, 0]);
        if (shape.type === 'capsule') {
          arc(r, 0, h * s, s);
          arc(r, 1, h * s);
          edge([0, -h, s * r], [0, h, s * r]);
        }
      }
      break;
    case 'box':
    case 'rectangle': {
      const [x, y, z] = Array.from(shape.halfExtents) as [number, number, number?];
      const ring = (h: number) => [
        [x, y, h],
        [-x, y, h],
        [-x, -y, h],
        [x, -y, h],
      ];
      const lower = ring(-(z ?? 0));
      loop(lower);
      if (z !== undefined) {
        const upper = ring(z);
        loop(upper);
        upper.forEach((p, i) => edge(p, lower[i]!));
      }
      break;
    }
    case 'convexPolyhedron': {
      const vertices = shape.vertices.map((p) => Array.from(p));
      const seen = new Set<string>();
      for (const face of convexHull3D(vertices)) {
        for (let i = 0; i < 3; i++) {
          const a = face[i]!,
            b = face[(i + 1) % 3]!;
          const key = Math.min(a, b) + ':' + Math.max(a, b);
          if (!seen.has(key)) edge(vertices[a]!, vertices[b]!);
          seen.add(key);
        }
      }
      break;
    }
    case 'halfSpace':
    case 'halfSpace2d': {
      // A finite basis marker and an outward tick denote an infinite plane.
      const n = halfSpaceNormal(shape);
      const u = unit(cross(n, Math.abs(n[2]!) < 0.9 ? [0, 0, 1] : [0, 1, 0]))!;
      edge(neg(u), u);
      if (shape.type === 'halfSpace') {
        const v = cross(n, u);
        edge(neg(v), v);
      }
      edge([0, 0, 0], scale(n, 0.5));
      break;
    }
    case 'segment':
    case 'segment2d':
    case 'triangle':
    case 'polygon': {
      const points = shape.vertices.map((p) => [p[0]!, p[1]!, p[2] ?? 0]);
      if (points.length === 2) edge(points[0]!, points[1]!);
      else loop(points);
      break;
    }
  }
}

/** Emit enabled collider outlines and optional diagnostics without advancing or modifying the world. */
export function debugDraw(world: World, draw: DebugDrawCallbacks): void {
  const store = world.bodies;
  if (draw.body)
    for (let i = 0; i < store.size; i++) {
      if (!store.alive[i]) continue;
      const h = packHandle(i, store.generation[i]!);
      const pose = bodyPose(world, h);
      draw.body(
        h,
        BODY_TYPES[store.typeIndex[i]!]!.name,
        pose.position,
        pose.rotation,
        !!store.fields.asleep[i]
      );
    }
  if (draw.line || draw.shape || draw.aabb)
    for (const [h, c] of world.colliders.byHandle) {
      if (!activeCollider(world, c)) continue;
      draw.aabb?.(h, colliderAabb(world, c));
      if (draw.line || draw.shape) {
        const pose = colliderPose(world, c);
        if (draw.line)
          wire(c.shape, (a, b) => draw.line!(h, pointToWorld(pose, a), pointToWorld(pose, b)));
        draw.shape?.(h, copyShape(c.shape), pose.position, pose.rotation, c.sensor === true);
      }
    }
  if (draw.joint)
    for (const [h, j] of world.joints.byHandle) {
      draw.joint(
        h,
        pointToWorld(bodyPose(world, j.bodyA), j.localAnchorA),
        pointToWorld(bodyPose(world, j.bodyB), j.localAnchorB)
      );
    }
  // findContacts retains a sorted sweep order. Give the query a private copy.
  if (draw.contact) {
    const query = { ...world, broadphase: { order: [...world.broadphase.order] } };
    for (const m of findContacts(query)) draw.contact(m);
  }
}

/** Return independent packed line segments and RGBA colours for the current scene.
 * Disabled geometry stays visible in grey. Use a pure query predicate and optional `DebugRenderMode` flags.
 */
export function debugRender(world: World, options: DebugRenderOptions = {}): DebugRenderBuffers {
  return renderLines(world, options, wire);
}
