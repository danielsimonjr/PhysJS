/** Native surface state lives alongside replay. A Box2D speed follows
 * the contact normal. Box3D velocities follow native body and child frames. */
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  ColliderHandle,
  ContactManifold,
  World,
} from '@danielsimonjr/physjs-core';
import type { BoxShapeFilter } from './box-filters';
import { readMaterial, setColliderMaterial } from './world/colliders';
import { sub } from './collision/vector';
import type { ContactMaterial } from './dynamics/solver';
import { getBoxBodyPose, type BoxBodyFrame } from './box-mass';

/** Native material identifier and tangential motion of a Box surface. */
export interface BoxSurface {
  /** Native unsigned 64-bit application identifier. */
  readonly userMaterialId: bigint;
  /** Box2D speed along the right perpendicular to the contact normal, m/s. */
  readonly tangentSpeed?: number;
  /** Box3D velocity in the compound child frame, or native body frame otherwise, m/s. */
  readonly tangentVelocity?: readonly number[];
  /** Slot in a Box3D mesh, height field or compound palette. Defaults to zero. */
  readonly materialIndex?: number;
  /** Compound hull or mesh ordinal and rotation relative to the native body frame. */
  readonly compoundChild?: { readonly ordinal: number; readonly rotation: readonly number[] };
  /** Box3D palette entry retained on the first part when no part uses slot zero.
   * It becomes active on replacement by a sphere or capsule. */
  readonly unusedSlotZero?: Readonly<NativeMaterial>;
}

/** A pure friction or restitution mixer. Use a symmetric function since
 * collider order and the number of calls can differ between solvers. */
export type BoxMixCallback = (valueA: number, idA: bigint, valueB: number, idB: bigint) => number;

/** Material properties read from a Box recording. */
export interface NativeMaterial {
  friction: number;
  restitution: number;
  rollingResistance: number;
  surface: BoxSurface;
}

/** Extract the contact coefficients from a native material. */
export function coefficients({ friction, restitution, rollingResistance }: NativeMaterial) {
  return { friction, restitution, rollingResistance };
}

/** Validate the material identifier and velocity for a recorded surface. */
export function boxSurface(id: bigint, velocity: readonly number[], materialIndex = 0): BoxSurface {
  if (
    typeof id !== 'bigint' ||
    id < 0n ||
    id > 0xffffffffffffffffn ||
    !Number.isSafeInteger(materialIndex) ||
    materialIndex < 0 ||
    !Array.from(velocity).every(Number.isFinite)
  )
    throw new RangeError('invalid native surface material');
  return Object.freeze({
    userMaterialId: id,
    ...(velocity.length === 1
      ? { tangentSpeed: velocity[0]! }
      : { tangentVelocity: Object.freeze([...velocity]) }),
    ...(materialIndex !== 0 && { materialIndex }),
  });
}

/** Preserve material zero without changing the active surface. Clone nested
 * values so old frames and caller-owned bindings cannot change after edits. */
export function withUnusedSlotZero(active: BoxSurface, material: NativeMaterial): BoxSurface {
  const source = material?.surface;
  if (
    !active.materialIndex ||
    !source ||
    (source.materialIndex !== undefined && source.materialIndex !== 0) ||
    source.unusedSlotZero !== undefined ||
    source.compoundChild !== undefined ||
    source.tangentSpeed !== undefined ||
    !Array.isArray(source.tangentVelocity) ||
    source.tangentVelocity.length !== 3
  )
    throw new RangeError('invalid unused material slot zero');
  const values = coefficients(material);
  readMaterial(values);
  const surface = boxSurface(source.userMaterialId, source.tangentVelocity);
  return Object.freeze({ ...active, unusedSlotZero: Object.freeze({ ...values, surface }) });
}

/** The same local frame can be written as q or −q. Compare the shorter
 * chord so that ordinary rounding of the native floats is harmless. */
function sameRotation(a: readonly number[], b: readonly number[]) {
  const sign = a.reduce((sum, x, i) => sum + x * b[i]!, 0) < 0 ? -1 : 1;
  return Math.hypot(...a.map((x, i) => x - sign * b[i]!)) <= 1e-6;
}

/** Associate Box surface data with the colliders in a world. */
export function bindSurfaces(
  world: World,
  initial: ReadonlyMap<ColliderHandle, BoxSurface> | undefined,
  parts: ReadonlyMap<bigint, readonly ColliderHandle[]>,
  filters: ReadonlyMap<ColliderHandle, BoxShapeFilter>
) {
  const rotations = new Map<string, readonly number[]>();
  const map = new Map<ColliderHandle, BoxSurface>();
  for (const [h, s] of initial ?? []) {
    if (!world.colliders.byHandle.has(h) || !s)
      throw new RangeError('invalid native surface binding');
    const { userMaterialId, tangentSpeed, tangentVelocity, materialIndex } = s;
    if (world.dims === 2) {
      if (
        s.unusedSlotZero !== undefined ||
        s.compoundChild !== undefined ||
        tangentVelocity !== undefined ||
        (materialIndex !== undefined && materialIndex !== 0)
      )
        throw new RangeError('invalid planar surface');
      map.set(h, boxSurface(userMaterialId, [tangentSpeed === undefined ? 0 : tangentSpeed]));
    } else {
      if (
        tangentSpeed !== undefined ||
        (tangentVelocity !== undefined &&
          (!Array.isArray(tangentVelocity) || tangentVelocity.length !== 3))
      )
        throw new RangeError('invalid spatial surface');
      let active = boxSurface(userMaterialId, tangentVelocity ?? [0, 0, 0], materialIndex);
      if (s.compoundChild !== undefined) {
        const child = s.compoundChild;
        if (
          !child ||
          !['triangle', 'convexPolyhedron'].includes(world.colliders.byHandle.get(h)!.shape.type) ||
          !Number.isSafeInteger(child.ordinal) ||
          child.ordinal < 0 ||
          !Array.isArray(child.rotation) ||
          child.rotation.length !== 4 ||
          !Array.from(child.rotation).every(Number.isFinite) ||
          Math.abs(Math.hypot(...child.rotation) - 1) > 1e-8
        )
          throw new RangeError('invalid compound child binding');
        // A native mesh can span many triangle colliders. Match only
        // explicitly identified children, including parts-only restarts.
        const shapeId = filters.get(h)?.shapeId;
        if (shapeId !== undefined) {
          const key = shapeId + ':' + child.ordinal;
          const previous = rotations.get(key);
          if (!previous) rotations.set(key, child.rotation);
          else if (!sameRotation(previous, child.rotation))
            throw new RangeError('conflicting compound child rotations');
        }
        const compoundChild = Object.freeze({
          ordinal: child.ordinal,
          rotation: Object.freeze([...child.rotation]),
        });
        active = Object.freeze({ ...active, compoundChild });
      }
      map.set(
        h,
        s.unusedSlotZero === undefined ? active : withUnusedSlotZero(active, s.unusedSlotZero)
      );
    }
  }
  for (const handles of parts.values()) {
    const saved = handles.find((h) => map.get(h)?.unusedSlotZero !== undefined);
    if (saved === undefined) continue;
    if (
      saved !== handles[0] ||
      handles.some(
        (h) =>
          !map.get(h)?.materialIndex || (h !== saved && map.get(h)?.unusedSlotZero !== undefined)
      )
    )
      throw new RangeError('conflicting material slot zero bindings');
  }
  return map;
}

const zero = [0, 0, 0];
/** Build a contact callback for surface motion and material mixing. */
export function boxMixer(
  world: World,
  frames: ReadonlyMap<BodyHandle, BoxBodyFrame>,
  surfaces: ReadonlyMap<ColliderHandle, BoxSurface>,
  friction?: BoxMixCallback,
  restitution?: BoxMixCallback
) {
  const velocity = (body: BodyHandle, s?: BoxSurface) => {
    const v = s?.tangentVelocity;
    if (!v?.some(Boolean)) return zero;
    const local = s?.compoundChild
      ? quaternionRotate([...s.compoundChild.rotation], [...v])
      : [...v];
    return quaternionRotate(getBoxBodyPose(world, body, frames).rotation, local);
  };
  return (c: ContactManifold): ContactMaterial | undefined => {
    const a = surfaces.get(c.colliderA),
      b = surfaces.get(c.colliderB);
    let relativeSurfaceVelocity: number[] | undefined;
    if (world.dims === 2) {
      // Swapping A/B also negates the normal and the target vector.
      const speed = (a?.tangentSpeed ?? 0) + (b?.tangentSpeed ?? 0);
      if (speed) relativeSurfaceVelocity = [speed * c.normal[1]!, -speed * c.normal[0]!];
    } else {
      const va = velocity(c.bodyA, a),
        vb = velocity(c.bodyB, b);
      if (va !== zero || vb !== zero) relativeSurfaceVelocity = sub(va, vb);
    }
    if (!friction && !restitution && !relativeSurfaceVelocity) return;
    const left = world.colliders.byHandle.get(c.colliderA)!;
    const right = world.colliders.byHandle.get(c.colliderB)!;
    const ia = a?.userMaterialId ?? 0n,
      ib = b?.userMaterialId ?? 0n;
    return {
      ...(relativeSurfaceVelocity && { relativeSurfaceVelocity }),
      ...(friction && { friction: friction(left.friction, ia, right.friction, ib) }),
      ...(restitution && { restitution: restitution(left.restitution, ia, right.restitution, ib) }),
    };
  };
}

/** An indexed material assignment observed by the host but missing from a Box3D command stream. */
export interface BoxMaterialEdit {
  /** Apply after this many recorded frames, before the next command. Zero means the initial image. */
  readonly afterFrame: number;
  /** Skip this many non-step commands since the indicated frame. Defaults to zero. */
  readonly afterCommands?: number;
  readonly shapeId: bigint;
  readonly materialIndex: number;
  readonly friction: number;
  readonly restitution: number;
  readonly rollingResistance: number;
  readonly userMaterialId: bigint;
  readonly tangentVelocity: readonly number[];
}

/** A sparse list, indexed by frame and then by command position. Replaying
 * an edit only affects the trial world. Retained frames keep their bindings. */
export function boxMaterialEdits(
  world: World,
  parts: ReadonlyMap<bigint, readonly ColliderHandle[]>,
  surfaces: Map<ColliderHandle, BoxSurface>,
  edits: readonly BoxMaterialEdit[]
) {
  if (world.dims !== 3 || !Array.isArray(edits))
    throw new TypeError('expected Box3D material edits');
  const batches = new Map<string, BoxMaterialEdit[]>();
  for (const edit of structuredClone(edits)) {
    const { afterFrame, afterCommands = 0, shapeId } = edit;
    if (
      !Number.isSafeInteger(afterFrame) ||
      afterFrame < 0 ||
      !Number.isSafeInteger(afterCommands) ||
      afterCommands < 0 ||
      typeof shapeId !== 'bigint' ||
      shapeId <= 0n ||
      shapeId > 0xffffffffffffffffn
    )
      throw new RangeError('invalid Box3D material edit position or shape');
    const key = afterFrame + ':' + afterCommands;
    const batch = batches.get(key);
    if (batch) batch.push(edit);
    else batches.set(key, [edit]);
  }
  function apply(edit: BoxMaterialEdit) {
    const {
      shapeId,
      materialIndex: index,
      userMaterialId,
      tangentVelocity,
      friction,
      restitution,
      rollingResistance,
    } = edit;
    if (
      !Array.isArray(tangentVelocity) ||
      tangentVelocity.length !== 3 ||
      !Number.isSafeInteger(index) ||
      index < 0 ||
      ![friction, restitution, rollingResistance].every(Number.isFinite)
    )
      throw new RangeError('invalid Box3D material edit');
    const surface = boxSurface(userMaterialId, tangentVelocity, index);
    const patch = readMaterial({ friction, restitution, rollingResistance });
    const handles = parts.get(shapeId);
    if (!handles) throw new RangeError('unbound Box3D material edit shape');
    let found = false;
    for (const h of handles) {
      const old = surfaces.get(h);
      if (!old) continue;
      if ((old.materialIndex ?? 0) === index) {
        setColliderMaterial(world, h, patch);
        surfaces.set(h, Object.freeze({ ...old, ...surface }));
        found = true;
      } else if (index === 0 && old.unusedSlotZero) {
        surfaces.set(
          h,
          withUnusedSlotZero(old, { surface, friction, restitution, rollingResistance })
        );
        found = true;
      }
    }
    if (!found) throw new RangeError('unknown Box3D material slot');
  }
  return {
    before(frame: number, commands: number) {
      if (!batches.size) return;
      const key = frame + ':' + commands;
      const batch = batches.get(key);
      if (batch) {
        for (const edit of batch) apply(edit);
        batches.delete(key);
      }
    },
    finish() {
      if (batches.size) throw new RangeError('Box3D material edit position outside recording');
    },
  };
}
