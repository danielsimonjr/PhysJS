/** Native Box bodies keep a user-defined origin separate from their centre of mass.
 * PhysJS stores the centre of mass and its principal axes directly on each body. */
import {
  eigSym3,
  mat3ToQuat,
  quaternionConjugate,
  quaternionMultiply,
  quaternionNormalize,
  quaternionRotate,
  quaternionToRotationMatrix,
} from '@danielsimonjr/mathts-functions';
import type {
  BodyHandle,
  BodyTypeName,
  ColliderDescriptor,
  ColliderHandle,
  ColliderRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { BoxInertia } from './box-inertia';
import { dropBoxProxies } from './dynamics/box-topology';
import { add, sub } from './collision/vector';
import { markQueryBodyDirty } from './collision/query-bvh';
import { packHandle } from './world/handles';
import { BODY_FIELDS } from '@danielsimonjr/physjs-core';
import { readWorldValue } from './world/planar';
import { readValue } from './world/validate';
import { velocityAtPoint } from './dynamics/actions';
import {
  getBodyType,
  getPosition,
  getRotation,
  setPosition,
  setRotation,
  setLinearVelocity,
  refreshDerived,
  setRawInertia,
  writeMassProperties,
} from './world/bodies';
import {
  addColliders,
  clearBodyImpulses,
  principalCompound,
  recomputeMass,
  reframeBoxColliders,
  setColliderShapes,
  setDensity,
} from './world/colliders';
import { getBodyChains, getChain, setChainVertices } from './world/chains';
import { requireSlot } from './world/handles';
import { writeColumn } from './world/storage';
import { setBodyType, setGravityScale } from './world/mobility';

/** Pose of the PhysJS mass frame in native body coordinates. XYZ and WXYZ, even in 2D. */
export interface BoxBodyFrame {
  readonly center: readonly number[];
  readonly rotation: readonly number[];
}
const identity = [1, 0, 0, 0];
const pad = (p: ArrayLike<number>) => [p[0]!, p[1]!, p[2] ?? 0];
const quat = (r: number[]) =>
  r.length === 1 ? [Math.cos(r[0]! / 2), 0, 0, Math.sin(r[0]! / 2)] : r;

function frameOf(center: number[], rotation: number[]) {
  return center.every((x) => x === 0) && rotation.every((x, i) => x === identity[i])
    ? undefined
    : { center: pad(center), rotation };
}

// Box3D makes the inverse of a rank-deficient local tensor entirely zero.
// Check the determinant in the precision and column order of the recording.
// The eigensolver alone could resolve a null mode as a tiny positive moment.
function singularSpatial(t: number[], moments: number[]) {
  const f = Math.fround;
  const minor = (a: number, b: number, c: number, d: number) =>
    f(f(t[a]! * t[b]!) - f(t[c]! * t[d]!));
  const x = f(t[0]! * minor(4, 8, 5, 7));
  const y = f(t[1]! * minor(5, 6, 3, 8));
  const z = f(t[2]! * minor(3, 7, 4, 6));
  const determinant = f(f(x + y) + z);
  if (!Number.isFinite(determinant)) throw new RangeError('Box inertia determinant out of range');
  // Box3D 0.1.0 b3InvertT requires a determinant above 1000 × FLT_MIN.
  if (determinant > 1000 * 2 ** -126) return false;
  // Allow the rounding of a positive semidefinite matrix stored in floats.
  // An indefinite tensor is invalid even though it could have the same inverse.
  if (t[0]! < 0 || t[4]! < 0 || t[8]! < 0) throw new RangeError('negative principal inertia');
  const tolerance = 8 * 2 ** -23 * Math.max(...t.map(Math.abs));
  if (moments.some((m) => m < -tolerance)) throw new RangeError('negative principal inertia');
  return true;
}

/** Convert a native symmetric tensor about its centroid into principal moments. */
export function nativeMass(center: number[], tensor: number[]) {
  let inertia = tensor.length === 1 ? tensor : [tensor[0]!, tensor[4]!, tensor[8]!];
  let rotation = identity;
  if (tensor.length === 9) {
    let coupled = false;
    for (const [i, j] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ] as const) {
      const x = tensor[3 * i + j]!,
        y = tensor[3 * j + i]!;
      if (Math.abs(x - y) > 1e-6 * Math.sqrt(inertia[i]! * inertia[j]!))
        throw new RangeError('asymmetric non-principal inertia');
      tensor[3 * i + j] = tensor[3 * j + i] = (x + y) / 2;
      coupled ||= x + y !== 0;
    }
    if (coupled) {
      const axes = new Array<number>(9);
      inertia = new Array<number>(3);
      eigSym3(inertia, axes, [...tensor]);
      rotation = quaternionNormalize(mat3ToQuat(new Array<number>(4), axes));
    }
    if (singularSpatial(tensor, inertia)) {
      inertia = [0, 0, 0];
      rotation = identity;
    }
  }
  return { frame: frameOf(center, rotation), inertia };
}

/** Convert the Box origin pose to the principal frame at the center of mass. */
export function massPose(frame: BoxBodyFrame | undefined, position: number[], rotation: number[]) {
  if (!frame) return { position, rotation };
  const q = quat(rotation);
  return {
    position: add(pad(position), quaternionRotate(q, [...frame.center])).slice(0, position.length),
    rotation: rotation.length === 1 ? rotation : quaternionMultiply(q, [...frame.rotation]),
  };
}

/** A recorded transform can reposition a sleeping body without changing
 * its solver set. The incoming pose is already in its principal frame. */
export function moveSleepingBody(world: World, slot: number, pose: ReturnType<typeof massPose>) {
  const rotation = quaternionNormalize(quat(pose.rotation));
  writeColumn(world.bodies, 'position', slot, pad(pose.position));
  writeColumn(world.bodies, 'rotation', slot, rotation);
  markQueryBodyDirty(world, packHandle(slot, world.bodies.generation[slot]!));
}

/** Recover the native Box body origin and rotation for a live or restored world.
 * Supply bodyFrames for the final world, or bodyFrameHistory.get(index) for a replay frame. */
export function getBoxBodyPose(
  world: World,
  body: BodyHandle,
  frames: ReadonlyMap<BodyHandle, BoxBodyFrame>
) {
  const frame = frames.get(body);
  const position = getPosition(world, body),
    rotation = getRotation(world, body);
  if (!frame) return { position, rotation };
  const q = quaternionMultiply(quat(rotation), quaternionConjugate([...frame.rotation]));
  return {
    position: sub(pad(position), quaternionRotate(q, [...frame.center])).slice(0, world.dims),
    rotation: world.dims === 2 ? rotation : q,
  };
}

/** Express a joint anchor and rotation in the principal frame. */
export function localFrame(
  frame: BoxBodyFrame | undefined,
  p: { anchor: readonly [number, number, number]; q: number[] }
) {
  if (!frame) return p;
  const inv = quaternionConjugate([...frame.rotation]);
  const anchor = quaternionRotate(inv, sub(p.anchor, frame.center));
  return { anchor: [anchor[0]!, anchor[1]!, anchor[2]!] as const, q: quaternionMultiply(inv, p.q) };
}

/** Express a collider offset and orientation in the principal frame. */
export function localGeometry(
  frame: BoxBodyFrame | undefined,
  dims: 2 | 3,
  d: ColliderDescriptor
): ColliderDescriptor {
  if (!frame) return d;
  const inv = quaternionConjugate([...frame.rotation]);
  const offset = quaternionRotate(inv, sub(pad(d.offset ?? [0, 0]), frame.center)).slice(0, dims);
  return dims === 2
    ? { ...d, offset }
    : { ...d, offset, rotation: quaternionMultiply(inv, Array.from(d.rotation ?? identity)) };
}

/** Planar frames differ only by translation, including their ghost vertices. */
export function chainTranslation(after?: BoxBodyFrame, before?: BoxBodyFrame) {
  const delta = sub(before?.center ?? [0, 0, 0], after?.center ?? [0, 0, 0]);
  return (point: readonly number[]) => [point[0]! + delta[0]!, point[1]! + delta[1]!];
}

// A standalone Box chain segment retains only its signed turns. Equivalent
// ghost edges of the segment's own length reproduce both endpoint normals.
function ghosts(c: ColliderRecord) {
  if (!c.oneSided || c.shape.type !== 'segment2d') return {};
  const [a, b] = c.shape.vertices;
  const edge = sub(pad(b), pad(a));
  const rotated = (angle: number) => quaternionRotate(quat([angle]), edge);
  return {
    oneSided: true,
    ...(c.previousTurn !== undefined && {
      ghostBefore: sub(pad(a), rotated(-c.previousTurn)).slice(0, 2),
    }),
    ...(c.nextTurn !== undefined && { ghostAfter: add(pad(b), rotated(c.nextTurn)).slice(0, 2) }),
  };
}

/** Both engines skip gravity when a dynamic body's inverse mass is zero.
 * Store the effective scale on the world, so snapshots also advance correctly
 * outside replay. Keep its configured value available for a later refit. */
export function boxGravity(world: World, body: BodyHandle, inactive: Map<BodyHandle, number>) {
  const slot = requireSlot(world.bodies, body);
  const { gravityScale, inverseMass } = world.bodies.fields;
  const configured = inactive.get(body);
  if (getBodyType(world, body) === 'dynamic' && inverseMass[slot] === 0) {
    if (configured === undefined) inactive.set(body, gravityScale[slot]!);
    gravityScale[slot] = 0;
  } else if (configured !== undefined) {
    gravityScale[slot] = configured;
    inactive.delete(body);
  }
}

/** Refit a complete compound as a unit. Deferred edits retain the current mass
 * and temporarily exclude the edited body's solids from geometric mass updates. */
export class BoxMass {
  readonly frames: Map<BodyHandle, BoxBodyFrame>;
  readonly pending: Set<ColliderHandle>;
  readonly inertia: BoxInertia;
  readonly inactiveGravityScales: Map<BodyHandle, number>;
  onReframe?: (body: BodyHandle) => void;
  onExtent?: (body: BodyHandle, update: boolean) => void;
  constructor(
    private readonly world: World,
    frames?: ReadonlyMap<BodyHandle, BoxBodyFrame>,
    pending?: ReadonlySet<ColliderHandle>,
    inactive?: ReadonlyMap<BodyHandle, number>,
    worldInertia?: ReadonlyMap<BodyHandle, readonly number[]>
  ) {
    this.frames = structuredClone(new Map(frames));
    this.inertia = new BoxInertia(world, worldInertia);
    this.pending = new Set(pending);
    this.inactiveGravityScales = new Map(inactive);
    for (const [body, scale] of this.inactiveGravityScales) {
      const slot = requireSlot(world.bodies, body);
      const { gravityScale, inverseMass } = world.bodies.fields;
      if (
        !Number.isFinite(scale) ||
        getBodyType(world, body) !== 'dynamic' ||
        inverseMass[slot] !== 0 ||
        gravityScale[slot] !== 0
      )
        throw new RangeError('invalid inactive Box gravity scale');
    }
    for (const [body, frame] of this.frames) {
      if (
        getBodyType(world, body) !== 'dynamic' ||
        frame.center.length !== 3 ||
        frame.rotation.length !== 4 ||
        ![...frame.center, ...frame.rotation].every(Number.isFinite) ||
        Math.abs(Math.hypot(...frame.rotation) - 1) > 1e-6 ||
        (world.dims === 2 &&
          (frame.center[2] !== 0 || frame.rotation.some((x, i) => x !== identity[i])))
      )
        throw new RangeError('invalid Box body frame');
    }
    for (const h of this.pending) {
      const c = world.colliders.byHandle.get(h);
      if (!c || !c.mass || c.contributesMass !== false || getBodyType(world, c.body) !== 'dynamic')
        throw new RangeError('invalid deferred Box mass');
    }
  }

  checkpoint() {
    return {
      bodyFrames: new Map(this.frames),
      pendingMass: new Set(this.pending),
      inactiveGravityScales: new Map(this.inactiveGravityScales),
      pendingWorldInertia: new Map(this.inertia.pending),
    };
  }

  sync(body: BodyHandle) {
    boxGravity(this.world, body, this.inactiveGravityScales);
  }

  gravity(body: BodyHandle, scale: number) {
    setGravityScale(this.world, body, scale);
    this.inactiveGravityScales.delete(body);
    this.sync(body);
  }

  private parts(body: BodyHandle) {
    return [...this.world.colliders.byHandle].filter(([, c]) => c.body === body);
  }

  private hold(body: BodyHandle) {
    const edits = this.parts(body).flatMap(([handle, c]) => {
      if (c.contributesMass === false) return [];
      this.pending.add(handle);
      return [{ handle, shape: c.shape, contributesMass: false }];
    });
    reframeBoxColliders(this.world, edits);
  }

  prune() {
    for (const h of this.pending) if (!this.world.colliders.byHandle.has(h)) this.pending.delete(h);
  }

  edit<T>(body: BodyHandle, update: boolean, edit: () => T) {
    const world = this.world;
    this.onExtent?.(body, update);
    if (getBodyType(world, body) !== 'dynamic') return edit();
    const slot = requireSlot(world.bodies, body);
    const { fields } = world.bodies;
    const mass = fields.mass[slot]!;
    const inertia = Array.from(fields.inertia.subarray(3 * slot, 3 * slot + 3));
    this.hold(body);
    const result = edit();
    this.prune();
    if (update) this.rebuild(body);
    else {
      writeMassProperties(world, slot, mass, inertia);
      refreshDerived(world, slot);
    }
    return result;
  }

  add(body: BodyHandle, descriptors: ColliderDescriptor[], update: boolean) {
    const { world } = this;
    const dynamic = getBodyType(world, body) === 'dynamic';
    const frame = this.frames.get(body);
    return this.edit(body, update, () => {
      const handles = addColliders(
        world,
        body,
        descriptors.map((d) => {
          const local = localGeometry(frame, world.dims, d);
          return dynamic ? { ...local, contributesMass: false } : local;
        })
      );
      if (dynamic)
        handles.forEach((h, i) => {
          if (descriptors[i]!.contributesMass) this.pending.add(h);
        });
      return handles;
    });
  }

  density(body: BodyHandle, handles: ColliderHandle[], density: number, update: boolean) {
    const { world } = this;
    const dynamic = getBodyType(world, body) === 'dynamic';
    // Both Box engines return early on equal density, even when the update
    // flag is set and a previous command supplied explicit mass properties.
    if (
      handles.every((h) => {
        const c = world.colliders.byHandle.get(h)!;
        if (!c.mass) return false;
        const actual = c.contributesMass !== false || this.pending.has(h) ? c.density : 0;
        return density === actual;
      })
    )
      return;
    this.edit(body, update, () => {
      for (const handle of handles) {
        setDensity(world, handle, density === 0 ? 1 : density);
        const c = world.colliders.byHandle.get(handle)!;
        if (!c.mass) continue;
        if (!dynamic)
          setColliderShapes(world, [{ handle, shape: c.shape, contributesMass: density !== 0 }]);
        else if (density === 0) this.pending.delete(handle);
        else this.pending.add(handle);
      }
    });
  }

  private reframe(body: BodyHandle, manual?: ReturnType<typeof nativeMass>) {
    const { world } = this;
    const before = this.frames.get(body);
    const parts = this.parts(body);
    const descriptors = parts.map(([h, c]) => {
      const q = c.rotation ?? identity;
      const p = c.offset ?? [0, 0, 0];
      const offset = before
        ? add(before.center, quaternionRotate([...before.rotation], [...p]))
        : p;
      const rotation =
        world.dims === 2
          ? [2 * Math.atan2(q[3]!, q[0]!)]
          : before
            ? quaternionMultiply([...before.rotation], [...q])
            : [...q];
      return {
        shape: c.shape,
        density: c.density,
        offset: offset.slice(0, world.dims),
        rotation,
        contributesMass: !manual && (c.contributesMass !== false || this.pending.has(h)),
      };
    });
    let frame: BoxBodyFrame | undefined;
    let local: ColliderDescriptor[] = descriptors;
    if (manual) {
      frame = manual.frame;
      local = descriptors.map((d) => localGeometry(frame, world.dims, d));
    } else if (
      getBodyType(world, body) === 'dynamic' &&
      descriptors.some((d) => d.contributesMass)
    ) {
      const fit = principalCompound(world, descriptors);
      let axes = quat(fit.rotation);
      local = fit.colliders;
      // An eigensolver may merely permute the axes of a diagonal tensor.
      // Retain the native axes in this case, including for repeated moments.
      if (
        world.dims === 3 &&
        quaternionToRotationMatrix(axes).every(
          (row) => row.filter((x) => Math.abs(x) > 1e-13).length === 1
        )
      ) {
        local = local.map((d, i) => ({
          ...d,
          offset: quaternionRotate(axes, Array.from(d.offset!)),
          rotation: descriptors[i]!.rotation,
        }));
        axes = identity;
      }
      frame = frameOf(fit.position, axes);
    }
    const edits = parts.flatMap(([handle, c], i) => {
      if (c.parentChain !== undefined) return [];
      const d = local[i]!;
      if (!manual) this.pending.delete(handle);
      return [
        {
          handle,
          shape: d.shape,
          offset: d.offset!,
          rotation: d.rotation!,
          contributesMass: d.contributesMass!,
          ...ghosts(c),
        },
      ];
    });
    reframeBoxColliders(world, edits, !!before || !!frame);
    if (!before && !frame) return;
    if (world.dims === 2) {
      const move = chainTranslation(frame, before);
      for (const handle of getBodyChains(world, body)) {
        const chain = getChain(world, handle)!;
        setChainVertices(world, handle, chain.vertices.map(move), {
          ...(chain.ghostBefore && { ghostBefore: move(chain.ghostBefore) }),
          ...(chain.ghostAfter && { ghostAfter: move(chain.ghostAfter) }),
        });
      }
    }
    const native = getBoxBodyPose(world, body, this.frames);
    const next = massPose(frame, native.position, native.rotation);
    // Box3D's manual mass setter leaves linear velocity untouched. Both
    // engines transport velocity by omega cross delta on geometric rebuilds.
    const v =
      (!manual || world.dims === 2) && getBodyType(world, body) === 'dynamic'
        ? velocityAtPoint(world, body, next.position)
        : undefined;
    setPosition(world, body, next.position);
    setRotation(world, body, next.rotation);
    if (v) setLinearVelocity(world, body, v.slice(0, world.dims));
    if (frame) this.frames.set(body, frame);
    else this.frames.delete(body);
    this.onReframe?.(body);
  }

  rebuild(body: BodyHandle) {
    this.onExtent?.(body, true);
    if (getBodyType(this.world, body) !== 'dynamic') return;
    this.reframe(body);
    // reframe has already cleared stale local anchors if the axes moved.
    const { box2D, box3D } = this.world.solver;
    recomputeMass(this.world, body, !!(box2D || box3D));
    this.inertia.pending.delete(body);
    this.sync(body);
  }

  manual(body: BodyHandle, mass: number, center: number[], tensor: number[]) {
    const data = nativeMass(center, tensor);
    if (getBodyType(this.world, body) !== 'dynamic') return;
    this.onExtent?.(body, this.world.dims === 2);
    // A manual native mass edit neither wakes a sleeping island nor resets
    // the sleep timer. A sleeping Box3D body retains its old world tensor until
    // a later active step, even if intervening steps advance other bodies.
    const { world } = this;
    const slot = requireSlot(world.bodies, body);
    if (mass !== 0) readValue('mass', mass, BODY_FIELDS.mass);
    const inertia = data.inertia.every((x) => x === 0)
      ? data.inertia.map(() => Infinity)
      : data.inertia;
    const moments = readWorldValue(world, 'inertia', inertia, BODY_FIELDS.inertia, 'moment');
    this.inertia.preserve(body);
    if (data.frame || this.frames.has(body)) {
      // Re-expressing colliders and joint anchors in the new mass frame can
      // wake neighbours via the ordinary geometry setters. Preserve their
      // sleep state too. Centred principal edits need no copies.
      const { size, fields } = world.bodies;
      const asleep = fields.asleep.slice(0, size);
      const timers = fields.sleepTimer.slice(0, size);
      const count = world.events.length;
      try {
        this.hold(body);
        this.reframe(body, data);
      } finally {
        fields.asleep.set(asleep);
        fields.sleepTimer.set(timers);
        for (let i = world.events.length - 1; i >= count; --i)
          if (world.events[i]!.type === 'wake') world.events.splice(i, 1);
      }
    }
    // Native zero mass and zero inertia each mean zero inverse response.
    writeMassProperties(world, slot, mass === 0 ? Infinity : mass, moments);
    setRawInertia(world, body, undefined);
    refreshDerived(world, slot);
    clearBodyImpulses(world, body);
    this.sync(body);
  }

  type(body: BodyHandle, type: BodyTypeName) {
    if (type === getBodyType(this.world, body)) return;
    this.onExtent?.(body, true);
    // Retyping destroys the native contacts even on massless bodies.
    dropBoxProxies(this.world, (h) => this.world.colliders.byHandle.get(h)?.body === body);
    this.hold(body);
    this.inertia.pending.delete(body);
    // Native flags belong to the body, independently of its solver set.
    const locks = this.world.locks?.get(body);
    setBodyType(this.world, body, type);
    if (locks) this.world.locks!.set(body, locks);
    this.reframe(body);
    this.sync(body);
  }
}
