/** Collider-local conventions. The body frame and parallel-axis shift are
 * applied afterwards, exactly once per collider. */
import {
  quaternionConjugate,
  quaternionNormalize,
  quaternionToRotationMatrix,
  rotateTensor,
} from '@danielsimonjr/mathts-functions';
import type { ColliderMassProperties, ShapeDescriptor, World } from '@danielsimonjr/physjs-core';
import { readWorldVector } from './planar';
import { readValue, rejectUnknownKeys, requireRecord } from './validate';

/** Identify a polygon or rounded polygon with three vertices. */
export function planarTriangle(
  shape: ShapeDescriptor
): shape is Extract<ShapeDescriptor, { type: 'polygon' | 'roundedPolygon' }> {
  return (
    (shape.type === 'polygon' || shape.type === 'roundedPolygon') && shape.vertices.length === 3
  );
}

/** The dedicated planar triangle in Rapier reports the area centroid but
 * integrates r² from the first vertex. Using relative edges avoids subtracting
 * two large moments when the authoring origin is far from the triangle. */
export function firstVertexMass(shape: ShapeDescriptor, density: number) {
  if (!planarTriangle(shape)) throw new RangeError('massModel firstVertex needs a planar triangle');
  const [a, b, c] = shape.vertices;
  const ux = b![0]! - a![0]!,
    uy = b![1]! - a![1]!;
  const vx = c![0]! - a![0]!,
    vy = c![1]! - a![1]!;
  const mass = density * (Math.abs(ux * vy - uy * vx) / 2);
  return {
    dims: 2,
    mass,
    centroid: [a![0]! + (ux + vx) / 3, a![1]! + (uy + vy) / 3],
    inertia: mass * ((ux * ux + uy * uy + ux * vx + uy * vy + vx * vx + vy * vy) / 6),
  };
}

const KEYS = new Set(['mass', 'centroid', 'inertia', 'rotation']);
/** Validate the specified mass or complete collider mass properties. */
export function readMassOverride(world: World, value: number | ColliderMassProperties) {
  if (typeof value !== 'number') {
    requireRecord('massOverride', value);
    rejectUnknownKeys('massOverride', value, KEYS);
  }
  const mass = readValue('massOverride.mass', typeof value === 'number' ? value : value.mass, {
    components: 1,
    scalar: true,
    rule: 'positive',
  })[0]!;
  if (!Number.isFinite(1 / mass)) throw new RangeError('massOverride mass out of range');
  if (typeof value === 'number') return mass;
  const inertia = readValue('massOverride.inertia', value.inertia, {
    components: world.dims === 2 ? 1 : 3,
    rule: 'positive',
  });
  if (inertia.some((x) => !Number.isFinite(1 / x)))
    throw new RangeError('massOverride inertia out of range');
  const centroid =
    value.centroid === undefined
      ? undefined
      : readWorldVector(world, 'massOverride.centroid', value.centroid).slice(0, world.dims);
  let rotation: number[] | undefined;
  if (value.rotation !== undefined) {
    if (world.dims !== 3) throw new RangeError('massOverride.rotation is for spatial inertia only');
    const q = readValue('massOverride.rotation', value.rotation, { components: 4, rule: 'finite' });
    const norm = Math.hypot(...q);
    if (!(norm > 0 && Number.isFinite(norm)))
      throw new RangeError('massOverride.rotation needs a nonzero finite norm');
    rotation = quaternionNormalize(q.map((x) => x / norm));
  }
  return { mass, inertia, ...(centroid && { centroid }), ...(rotation && { rotation }) };
}

/** Build the inertia tensor from the specified principal values and rotation. */
export function fixedTensor(override: ColliderMassProperties) {
  const [xx, yy, zz] = Array.from(override.inertia);
  if (yy === undefined) return [0, 0, 0, 0, 0, 0, 0, 0, xx!];
  const tensor = [xx!, 0, 0, 0, yy, 0, 0, 0, zz!];
  if (override.rotation)
    rotateTensor(
      tensor,
      quaternionToRotationMatrix(quaternionConjugate(Array.from(override.rotation))).flat(),
      tensor
    );
  return tensor;
}
