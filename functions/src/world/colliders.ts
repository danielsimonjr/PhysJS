/**
 * Colliders: a shape plus a density, attached to a body. A dynamic body's mass
 * and principal inertia are sums over its colliders. MathTS supplies the
 * base shapes and analytic integrals account for curved borders.
 *
 * Mass-bearing compounds share a central, principal body frame.
 */

import {
  massProperties,
  eigSym3,
  mat3ToQuat,
  quaternionMultiply,
  quaternionRotate,
  parallelAxis,
  quaternionConjugate,
  quaternionNormalize,
  quaternionToRotationMatrix,
  rotateTensor,
  type MassPropertyShape,
} from '@danielsimonjr/mathts-functions';
import {
  BODY_FIELDS,
  BODY_TYPES,
  type InteractionGroups,
  COMBINE_RULES,
  type MaterialRules,
  type NumericInput,
  MATERIAL_FIELDS,
  SHAPES,
  type MaterialFieldName,
  type BodyHandle,
  type ChainHandle,
  type HeightfieldHandle,
  type ColliderDescriptor,
  type ColliderMassProperties,
  type ContactEventThresholds,
  type ColliderHandle,
  type ColliderRecord,
  type VoxelBlock,
  type ShapeDescriptor,
  type World,
} from '@danielsimonjr/physjs-core';
import { isHalfSpace } from '../collision/half-space';
import { invalidateTriangleEdges, type TriangleEdgePass } from '../collision/triangle-edges';
import { markQueryBodyDirty, markQueryColliderDirty } from '../collision/query-bvh';
import { trackPair } from '../collision/pocket';
import { acceptsBodyTypes, checkedMask } from '../collision/interaction';
import { chainSettings } from '../collision/chain';
import { contactFaces, acceptSurfaceContact } from '../collision/surface-contact';
import { pairSkin, skinRoundoff } from '../collision/skin';
import { contactAabb, groupsMatch, treeMask } from '../collision/broadphase';
import { createDynamicTree } from '../collision/dynamic-tree';
import { proximity } from '../collision/narrowphase';
import { colliderPose, pointToLocal } from '../collision/pose';
import { shapeProxy } from '../collision/proxy';
import { dropBoxProxies } from '../dynamics/box-topology';
import { jointExcludes } from '../joints/joints';
import { roundMass } from '../collision/round';
import { roundedCoreMass, roundedMass } from '../collision/rounded-mass';
import { validateShape } from '../collision/shapes';
import { firstVertexMass, planarTriangle, fixedTensor, readMassOverride } from './collider-mass';
import { authoredPlacement, inMassFrame, stageMassFrame, originPose } from './mass-frame';
import { refreshDerived, setRawInertia, writeMassProperties } from './bodies';
import { requireSlot } from './handles';
import { deleteUserData, getUserData, setUserData } from './user-data';
import { readParam, readValue, rejectUnknownKeys, requireRecord } from './validate';
import { PLANAR_VIEWS, readWorldRotation, readWorldVector } from './planar';
import { wakeBody } from '../dynamics/sleep';
import { length, add, sub } from '../collision/vector';

const MATERIAL_NAMES = Object.keys(MATERIAL_FIELDS) as MaterialFieldName[];
const DESCRIPTOR_KEYS: ReadonlySet<string> = new Set([
  'shape',
  'density',
  'surfaceVelocity',
  'combine',
  'sensor',
  'contactSkin',
  'contactForceThreshold',
  'hitSpeedThreshold',
  'enabled',
  'offset',
  'rotation',
  'massModel',
  'massOverride',
  'fixInternalEdges',
  'contributesMass',
  'oneSided',
  'cornerPolicy',
  'ghostBefore',
  'ghostAfter',
  'activeCollisionTypes',
  'activeEvents',
  'activeHooks',
  'collisionGroups',
  'solverGroups',
  'userData',
  'userMaterialId',
  ...MATERIAL_NAMES,
]);
const PARAMS = new Map(SHAPES.map((row) => [row.type as string, row.params]));
const SURFACES = new Set<string>(
  SHAPES.filter((row) => 'surface' in row && row.surface).map((row) => row.type)
);
const SHAPE_DIMS = new Map<string, number>(SHAPES.map((row) => [row.type, row.dims]));

/** A plain-array copy of a validated shape, in the MathTS shape form. */
export function copyShape(shape: ShapeDescriptor): ShapeDescriptor {
  const out: Record<string, unknown> = { type: shape.type };
  for (const [name, schema] of Object.entries(PARAMS.get(shape.type)!)) {
    const raw = (shape as unknown as Record<string, unknown>)[name];
    if (raw === undefined && 'optional' in schema && schema.optional) continue;
    const values = readParam(name, raw, schema);
    out[name] = 'scalar' in schema && schema.scalar ? values[0] : values;
  }
  return out as unknown as ShapeDescriptor;
}

const EVENT_KEYS = new Set(['contactForceThreshold', 'hitSpeedThreshold']);
function thresholds(input: ContactEventThresholds) {
  const read = (name: keyof ContactEventThresholds) =>
    readValue(name, input[name], { components: 1, scalar: true, rule: 'nonNegative' })[0]!;
  return {
    ...(input.hitSpeedThreshold !== undefined && { hitSpeedThreshold: read('hitSpeedThreshold') }),
    ...(input.contactForceThreshold !== undefined && {
      contactForceThreshold: read('contactForceThreshold'),
    }),
  };
}

/** Replace both thresholds without waking a body. ActiveEvents flags are unchanged. */
export function setColliderEventThresholds(
  world: World,
  handle: ColliderHandle,
  settings: ContactEventThresholds
) {
  const record = editable(world, handle);
  requireRecord('event thresholds', settings);
  rejectUnknownKeys('event thresholds', settings, EVENT_KEYS);
  const { hitSpeedThreshold: _hit, contactForceThreshold: _force, ...rest } = record;
  world.colliders.byHandle.set(handle, { ...rest, ...thresholds(settings) });
  if (record.shape.type === 'triangle' && record.fixInternalEdges)
    invalidateTriangleEdges(world, record.body);
}

const GROUP_KEYS = new Set(['membership', 'filter', 'groupIndex']);
const MAX_U64 = 0xffffffffffffffffn;

function flag(label: string, value: boolean): boolean {
  if (typeof value !== 'boolean') throw new TypeError(`${label} must be boolean`);
  return value;
}

/** Validate the membership/filter bitmasks (uint32 number or uint64 bigint) and optional signed int32 groupIndex. */
export function groups(label: string, value: InteractionGroups): InteractionGroups {
  requireRecord(label, value);
  rejectUnknownKeys(label, value, GROUP_KEYS);
  for (const mask of [value.membership, value.filter]) {
    if (typeof mask === 'bigint') {
      if (mask < 0n || mask > MAX_U64)
        throw new RangeError(`${label} bigint masks must be unsigned 64-bit integers`);
    } else if (!Number.isInteger(mask) || mask < 0 || mask > 0xffffffff) {
      throw new RangeError(`${label} masks must be unsigned 32-bit integers or 64-bit bigints`);
    }
  }
  if (value.groupIndex !== undefined) {
    if (
      !Number.isInteger(value.groupIndex) ||
      value.groupIndex < -0x80000000 ||
      value.groupIndex > 0x7fffffff
    )
      throw new RangeError(`${label} groupIndex must be a signed 32-bit integer`);
  }
  return {
    membership: value.membership,
    filter: value.filter,
    ...(value.groupIndex ? { groupIndex: value.groupIndex } : undefined),
  };
}

function materialRules(rules: MaterialRules): MaterialRules {
  requireRecord('combine', rules);
  rejectUnknownKeys('combine', rules, new Set(MATERIAL_NAMES));
  for (const rule of Object.values(rules))
    if (!COMBINE_RULES.includes(rule)) throw new RangeError('invalid material combination rule');
  return { ...rules };
}

function surfaceVelocity(world: World, velocity: NumericInput) {
  return readWorldVector(world, 'surfaceVelocity', velocity) as [number, number, number];
}

function readUserMaterialId(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new RangeError('userMaterialId must be a non-negative safe integer');
  return value;
}

function readSkin(value: number) {
  const skin = readValue('contactSkin', value, {
    components: 1,
    scalar: true,
    rule: 'nonNegative',
  })[0]!;
  if (!Number.isFinite(2 * skin)) throw new RangeError('contactSkin pair sum would overflow');
  return skin;
}

// Subtract the reference point before applying a local centroid shift.
// This retains small core offsets when authoring distant compounds.
function centreOffset(c: {
  offset?: readonly number[] | undefined;
  centroidOffset?: readonly number[] | undefined;
}) {
  const o = c.offset ?? [0, 0, 0];
  if (!c.centroidOffset) return o;
  const shift = c.centroidOffset;
  const roundoff = 32 * Number.EPSILON * Math.max(length(o), length(shift));
  return add(o, shift).map((x) => (Math.abs(x) <= roundoff ? 0 : x));
}

function faceted(type: ShapeDescriptor['type']) {
  return (
    type === 'rectangle' || type === 'box' || type === 'polygon' || type === 'convexPolyhedron'
  );
}

function supportsInternalEdges(type: ShapeDescriptor['type']) {
  return faceted(type) || type === 'triangle';
}

function buildRecord(
  world: World,
  descriptor: ColliderDescriptor,
  previous?: ColliderRecord
): Omit<ColliderRecord, 'body'> {
  requireRecord('collider descriptor', descriptor);
  rejectUnknownKeys('collider descriptor', descriptor, DESCRIPTOR_KEYS);
  validateShape(descriptor.shape);
  requireWorldShape(world, descriptor.shape);
  const shape = copyShape(descriptor.shape);
  const inputDensity = readValue('density', descriptor.density, {
    components: 1,
    scalar: true,
    rule: 'positive',
  })[0]!;
  const firstVertex = descriptor.massModel === 'firstVertex';
  if (
    descriptor.massModel !== undefined &&
    !firstVertex &&
    (!('borderRadius' in shape) ||
      (descriptor.massModel !== 'core' && descriptor.massModel !== 'full'))
  )
    throw new RangeError('massModel must be full or core on a rounded shape');
  const fixInternalEdges =
    descriptor.fixInternalEdges === undefined
      ? false
      : flag('fixInternalEdges', descriptor.fixInternalEdges);
  if (fixInternalEdges && !supportsInternalEdges(shape.type))
    throw new RangeError(
      'fixInternalEdges needs a box, rectangle, polygon, convex polyhedron or triangle'
    );
  const core = descriptor.massModel === 'core';
  const surface = SURFACES.has(shape.type) || (core && shape.type === 'roundedTriangle');
  // A moving plane is an ideal boundary on a finite carrier. Its area
  // cannot determine an inertia, so require the complete inertial data.
  const carrier = isHalfSpace(shape) && typeof descriptor.massOverride === 'object';
  if (carrier && descriptor.contributesMass === false)
    throw new RangeError('a half-space carrier must contribute its explicit mass');
  if (
    surface &&
    !carrier &&
    descriptor.contributesMass !== undefined &&
    descriptor.contributesMass !== false
  )
    throw new RangeError('a surface collider cannot contribute mass');
  const massOverride =
    descriptor.massOverride === undefined
      ? undefined
      : readMassOverride(world, descriptor.massOverride);
  if (surface && !carrier && massOverride !== undefined)
    throw new RangeError('massOverride requires a solid collider');
  const density = massOverride === undefined ? inputDensity : 1;
  // Use the validated faces when the hull already has a triangulation.
  const massShape =
    shape.type === 'convexPolyhedron' && shape.indices ? { ...shape, faces: shape.indices } : shape;
  const props = firstVertex
    ? firstVertexMass(shape, density)
    : surface
      ? { dims: world.dims, centroid: [0, 0, 0], mass: 0, inertia: 0 }
      : 'borderRadius' in shape
        ? core
          ? roundedCoreMass(shape, density)
          : roundedMass(shape, density)
        : shape.type === 'cylinder' || shape.type === 'cone'
          ? roundMass(shape, density)
          : massProperties(massShape as MassPropertyShape, density);
  const fixed = typeof massOverride === 'object' ? massOverride : undefined;
  const mass = typeof massOverride === 'number' ? massOverride : (fixed?.mass ?? props.mass);
  const effectiveDensity = massOverride === undefined || carrier ? density : mass / props.mass;
  if (!(effectiveDensity > 0 && Number.isFinite(effectiveDensity)))
    throw new RangeError('massOverride density out of range');
  if (
    !core &&
    !firstVertex &&
    length(props.centroid) > 1e-9 * Math.max(1, Math.sqrt(props.mass / density))
  ) {
    throw new RangeError(
      `${shape.type} must be centred on its centroid; it is at [${props.centroid}]`
    );
  }
  const offset =
    descriptor.offset === undefined
      ? previous?.offset
      : (readWorldVector(world, 'offset', descriptor.offset) as [number, number, number]);
  const rotation =
    descriptor.rotation === undefined
      ? previous?.rotation
      : (quaternionNormalize(readWorldRotation(world, 'rotation', descriptor.rotation)) as [
          number,
          number,
          number,
          number,
        ]);
  // MathTS's tensor kernels consume column-major matrices. Planar bodies
  // need only the polar moment, so the other axes are locked afterwards.
  const tensor = fixed
    ? fixedTensor(fixed)
    : typeof props.inertia === 'number'
      ? [0, 0, 0, 0, 0, 0, 0, 0, props.inertia]
      : props.inertia.flat();
  if (typeof massOverride === 'number')
    for (let k = 0; k < tensor.length; k++) tensor[k]! *= effectiveDensity;
  if (rotation && props.dims === 3) {
    // Rows of the inverse rotation are the columns of the forward rotation.
    rotateTensor(tensor, quaternionToRotationMatrix(quaternionConjugate(rotation)).flat(), tensor);
  }
  const localCentre = fixed ? (fixed.centroid ?? [0, 0, 0]) : props.centroid;
  const centroid = [localCentre[0]!, localCentre[1]!, localCentre[2] ?? 0];
  const centroidOffset =
    (core || firstVertex || fixed) && centroid.some(Boolean)
      ? ((rotation ? quaternionRotate([...rotation], centroid) : centroid) as [
          number,
          number,
          number,
        ])
      : undefined;
  if (offset || centroidOffset)
    parallelAxis(tensor, tensor, mass, centreOffset({ offset, centroidOffset }));
  if (!tensor.every(Number.isFinite) || !Number.isFinite(mass))
    throw new RangeError('non-finite collider mass properties');
  const inertia: [number, number, number] =
    props.dims === 3 ? [tensor[0]!, tensor[4]!, tensor[8]!] : [Infinity, Infinity, tensor[8]!];
  if (
    !surface &&
    (!(mass > 0) ||
      !Number.isFinite(1 / mass) ||
      inertia.slice(world.dims === 2 ? 2 : 0).some((x) => !(x > 0) || !Number.isFinite(1 / x)))
  )
    throw new RangeError('collider mass properties out of range');
  const materials = Object.fromEntries(
    // Keep snapshots of worlds that never opted into radius scaling or SMC byte-compatible.
    MATERIAL_NAMES.filter(
      (name) =>
        (name !== 'rollingResistance' &&
          name !== 'youngModulus' &&
          name !== 'poissonRatio' &&
          name !== 'adhesion') ||
        descriptor[name] !== undefined ||
        previous?.[name] !== undefined
    ).map((name) => {
      const { initial, rule } = MATERIAL_FIELDS[name];
      const value = descriptor[name] ?? previous?.[name] ?? initial;
      return [name, readValue(name, value, { components: 1, scalar: true, rule })[0]!];
    })
  ) as Pick<ColliderRecord, MaterialFieldName>;
  const {
    sensor,
    enabled,
    collisionGroups,
    solverGroups,
    combine,
    contactSkin,
    activeCollisionTypes,
    activeEvents,
    activeHooks,
    userMaterialId,
  } = previous ?? descriptor;
  const skin = contactSkin === undefined ? 0 : readSkin(contactSkin);
  const materialId = userMaterialId === undefined ? 0 : readUserMaterialId(userMaterialId);
  const velocity =
    descriptor.surfaceVelocity === undefined
      ? previous?.surfaceVelocity
      : surfaceVelocity(world, descriptor.surfaceVelocity);
  const contributesMass = surface && !carrier ? false : descriptor.contributesMass;
  return {
    shape,
    density: effectiveDensity,
    mass,
    ...(massOverride !== undefined && { massOverride }),
    ...(firstVertex && { massModel: 'firstVertex' as const }),
    ...(fixInternalEdges && { fixInternalEdges }),
    ...(core && { massModel: 'core' as const }),
    ...(centroidOffset && { centroidOffset }),
    inertia,
    ...materials,
    ...thresholds(previous ?? descriptor),
    ...(combine !== undefined && { combine: materialRules(combine) }),
    ...(velocity !== undefined && { surfaceVelocity: velocity }),
    ...chainSettings(descriptor),
    ...(offset && { offset }),
    ...(rotation && { rotation }),
    ...((tensor[3] !== 0 || tensor[6] !== 0 || tensor[7] !== 0) &&
      props.dims === 3 && { crossInertia: [tensor[3]!, tensor[6]!, tensor[7]!] as const }),
    ...(skin > 0 && { contactSkin: skin }),
    ...(materialId > 0 && { userMaterialId: materialId }),
    ...(sensor !== undefined && { sensor: flag('sensor', sensor) }),
    ...(enabled !== undefined && { enabled: flag('enabled', enabled) }),
    ...(contributesMass !== undefined && {
      contributesMass: flag('contributesMass', contributesMass),
    }),
    ...(activeCollisionTypes !== undefined && {
      activeCollisionTypes: checkedMask('activeCollisionTypes', activeCollisionTypes),
    }),
    ...(activeHooks !== undefined && { activeHooks: checkedMask('activeHooks', activeHooks) }),
    ...(activeEvents !== undefined && { activeEvents: checkedMask('activeEvents', activeEvents) }),
    ...(collisionGroups !== undefined && {
      collisionGroups: groups('collisionGroups', collisionGroups),
    }),
    ...(solverGroups !== undefined && { solverGroups: groups('solverGroups', solverGroups) }),
  };
}

function placedRecord(
  world: World,
  body: BodyHandle,
  descriptor: ColliderDescriptor,
  previous?: ColliderRecord
) {
  const frame = world.bodies.massFrames?.get(body);
  if (!frame) return buildRecord(world, descriptor, previous);
  requireRecord('collider descriptor', descriptor);
  const authoredPose = authoredPlacement(world, descriptor, previous);
  return {
    ...buildRecord(world, { ...descriptor, ...inMassFrame(world, frame, authoredPose) }, previous),
    authoredPose,
  };
}

/** Stage the new centre, all collider transforms, and constraints before any
 * mass or geometry mutation. Retain original placements even after many edits. */
function recenter(
  world: World,
  body: BodyHandle,
  added: ColliderRecord[],
  removed: ReadonlySet<ColliderHandle>,
  replacements: Map<ColliderHandle, ColliderRecord> | undefined,
  extra?: ColliderMassProperties
) {
  const parts: ColliderRecord[] = [];
  const sinks: ((record: ColliderRecord) => void)[] = [];
  for (const [h, c] of world.colliders.byHandle) {
    if (c.body !== body || removed.has(h)) continue;
    const target = replacements?.has(h) ? replacements : world.colliders.byHandle;
    parts.push(target.get(h)!);
    sinks.push((record) => {
      target.set(h, record);
    });
  }
  for (const [i, c] of added.entries())
    if (c.body === body) {
      parts.push(c);
      sinks.push((record) => {
        added[i] = record;
      });
    }
  const input = parts.map((c): ColliderDescriptor => {
    const pose = c.authoredPose!;
    return {
      shape: c.shape,
      density: c.density,
      ...(c.massOverride !== undefined && { massOverride: c.massOverride }),
      ...(c.massModel && { massModel: c.massModel }),
      ...(c.contributesMass === false && { contributesMass: false }),
      offset: pose.position.slice(0, world.dims),
      rotation: world.dims === 2 ? PLANAR_VIEWS.angle.project(pose.rotation) : pose.rotation,
    };
  });
  const fit =
    extra || input.some((d) => d.contributesMass !== false)
      ? fitCompound(world, input, extra)
      : {
          position: [0, 0, 0],
          rotation: world.dims === 2 ? [0] : [1, 0, 0, 0],
          colliders: input,
          extraOffset: undefined,
        };
  const targetFrame = {
    position: [fit.position[0]!, fit.position[1]!, fit.position[2] ?? 0],
    rotation: world.dims === 2 ? [1, 0, 0, 0] : fit.rotation,
  };
  const frame = stageMassFrame(world, body, targetFrame);
  const records = fit.colliders.map((d, i): ColliderRecord => {
    // Recompute the tensor directly in its new axes. Material and interaction
    // settings, chain turns and packed voxel ownership survive unchanged.
    const next = buildRecord(world, d);
    const { crossInertia: _oldCross, centroidOffset: _oldCentroid, ...part } = parts[i]!;
    return {
      ...part,
      inertia: next.inertia,
      offset: next.offset!,
      rotation: next.rotation!,
      ...(next.crossInertia && { crossInertia: next.crossInertia }),
      ...(next.centroidOffset && { centroidOffset: next.centroidOffset }),
    };
  });
  return {
    records,
    targetFrame,
    extraOffset: fit.extraOffset,
    commit: () => {
      frame();
      records.forEach((c, i) => sinks[i]!(c));
      invalidateGeometry(world, (h) => world.colliders.byHandle.get(h)?.body === body);
    },
  };
}

function tracksMass(world: World, body: BodyHandle) {
  const type = BODY_TYPES[world.bodies.typeIndex[requireSlot(world.bodies, body)]!]!;
  return (
    type.dynamic || (type.name === 'kinematic-position' && !!world.bodies.massFrames?.has(body))
  );
}

/** Validate the sum before changing the world, including when removing one part. */
function aggregate(
  world: World,
  body: BodyHandle,
  added: ColliderRecord[],
  removed: ReadonlySet<ColliderHandle>,
  replacements?: Map<ColliderHandle, ColliderRecord>,
  additional: number | ColliderMassProperties = world.bodies.additionalMass?.get(body) ?? 0,
  retainContacts = false
): () => void {
  const slot = requireSlot(world.bodies, body);
  if (!BODY_TYPES[world.bodies.typeIndex[slot]!]!.dynamic) {
    if (!tracksMass(world, body)) return () => {};
    // Kinematic mass affects the driven centre, never the inverse response.
    const current = recenter(
      world,
      body,
      added,
      removed,
      replacements,
      typeof additional === 'object' ? additional : undefined
    );
    return current.commit;
  }
  const inertia = [0, 0, 0];
  const first = [0, 0, 0];
  const cross = [0, 0, 0];
  let mass = 0;
  let magnitude = 0;
  function include(c: ColliderRecord) {
    if (c.body !== body || c.contributesMass === false) return;
    mass += c.mass;
    const centroid = centreOffset(c);
    for (let k = 0; k < 3; k++) {
      const moment = c.mass * centroid[k]!;
      first[k]! += moment;
      magnitude += Math.abs(moment);
      inertia[k]! += c.inertia[k]!;
      cross[k]! += c.crossInertia?.[k] ?? 0;
    }
  }
  const extra = typeof additional === 'object' ? additional : undefined;
  const refit = world.bodies.massFrames?.has(body)
    ? recenter(world, body, added, removed, replacements, extra)
    : undefined;
  if (refit) refit.records.forEach(include);
  else {
    for (const [h, c] of world.colliders.byHandle)
      if (!removed.has(h)) include(replacements?.get(h) ?? c);
    for (const c of added) include(c);
  }
  const start = world.dims === 2 ? 2 : 0;
  const scalarOnly = mass === 0 && typeof additional === 'number' && additional > 0;
  if (extra) {
    // No collision geometry or handles for the extra inertia. It contributes
    // about the same origin and axes as the transformed collider records.
    const frame = refit?.targetFrame;
    const d = refit?.extraOffset ?? extraCentre(extra);
    const tensor = shiftedInertia(extra, d);
    const arm = frame ? quaternionRotate(quaternionConjugate(frame.rotation), d) : d;
    if (frame && world.dims === 3)
      rotateTensor(tensor, quaternionToRotationMatrix(frame.rotation).flat(), tensor);
    mass += extra.mass;
    for (let i = 0; i < 3; i++) {
      const m = extra.mass * arm[i]!;
      first[i]! += m;
      magnitude += Math.abs(m);
      inertia[i]! += tensor[4 * i]!;
    }
    cross[0]! += tensor[3]!;
    cross[1]! += tensor[6]!;
    cross[2]! += tensor[7]!;
    if (world.dims === 2) inertia[0] = inertia[1] = Infinity;
  } else if (typeof additional === 'number' && additional > 0) {
    // A scalar preserves radius of gyration, centre and principal axes.
    // With no geometry the mass translates but has no angular response.
    if (mass > 0) {
      const ratio = 1 + additional / mass;
      for (let k = start; k < 3; k++) inertia[k]! *= ratio;
    }
    mass += additional;
  }
  if (
    !Number.isFinite(mass) ||
    !Number.isFinite(magnitude) ||
    !inertia.slice(world.dims === 2 ? 2 : 0).every(Number.isFinite)
  )
    throw new RangeError('compound mass properties overflow');
  if (first.some((x) => Math.abs(x) > 1e-12 * magnitude))
    throw new RangeError(
      'compound centre of mass must be the body origin; use addColliders or contributesMass: false'
    );
  if (world.dims === 3 && cross.some((x) => Math.abs(x) > 1e-12 * Math.max(...inertia)))
    throw new RangeError(
      'compound axes must be principal inertia axes; use contributesMass: false for explicit inertia'
    );
  return () => {
    refit?.commit();
    if (mass === 0)
      writeMassProperties(world, slot, BODY_FIELDS.mass.initial[0]!, BODY_FIELDS.inertia.initial);
    else writeMassProperties(world, slot, mass, scalarOnly ? BODY_FIELDS.inertia.initial : inertia);
    setRawInertia(world, body, undefined);
    refreshDerived(world, slot);
    if (!retainContacts) clearBodyImpulses(world, body);
  };
}

/** Body pose and shape descriptors in a common centre-of-mass, principal-axis frame. */
export interface PrincipalCompound {
  readonly position: number[];
  readonly rotation: number[];
  readonly colliders: ColliderDescriptor[];
}

/**
 * Fit a centre-of-mass frame to authored local transforms. Pass position and
 * rotation to addBody, then attach colliders with addColliders. World is read
 * only for dimensionality. Repeated principal moments have non-unique axes.
 */
export function principalCompound(
  world: World,
  descriptors: readonly ColliderDescriptor[]
): PrincipalCompound {
  const { position, rotation, colliders } = fitCompound(world, descriptors);
  return { position, rotation, colliders };
}

function extraCentre(extra: ColliderMassProperties) {
  return [extra.centroid?.[0] ?? 0, extra.centroid?.[1] ?? 0, extra.centroid?.[2] ?? 0];
}

function shiftedInertia(extra: ColliderMassProperties, offset: number[]) {
  const tensor = fixedTensor(extra);
  parallelAxis(tensor, tensor, extra.mass, offset);
  return tensor;
}

function fitCompound(
  world: World,
  descriptors: readonly ColliderDescriptor[],
  extra?: ColliderMassProperties
): PrincipalCompound & { extraOffset: number[] | undefined } {
  const parts = descriptors.map((d) => buildRecord(world, d));
  const zero = [0, 0, 0];
  const solid = parts.filter((c) => c.contributesMass !== false);
  const mass = solid.reduce((m, c) => m + c.mass, 0) + (extra?.mass ?? 0);
  if (!Number.isFinite(mass) || mass <= 0)
    throw new RangeError('compound needs finite positive mass');
  // Form first moments relative to a nearby point to retain local precision.
  const origin = solid[0]?.offset ?? (!solid.length && extra ? extraCentre(extra) : zero);
  const centre = [0, 0, 0];
  for (const c of solid) {
    const offset = centreOffset({ ...c, offset: sub(c.offset ?? zero, origin) });
    for (let k = 0; k < 3; k++) centre[k]! += offset[k]! * (c.mass / mass);
  }
  const arm = extra ? sub(extraCentre(extra), origin) : zero;
  if (extra) for (let k = 0; k < 3; k++) centre[k]! += arm[k]! * (extra.mass / mass);
  const extraOffset = extra ? sub(arm, centre) : undefined;
  const translated = parts.map((c) => sub(sub(c.offset ?? zero, origin), centre));
  const rotation = [1, 0, 0, 0];
  if (world.dims === 3) {
    const tensor = new Float64Array(9);
    parts.forEach((c, i) => {
      if (c.contributesMass === false) return;
      // Accumulate about the centroid directly. Shifting a large world
      // tensor back to the centroid would lose the intrinsic moments.
      const shifted = buildRecord(world, { ...descriptors[i]!, offset: translated[i]! });
      const [ix, iy, iz] = shifted.inertia;
      const [xy, xz, yz] = shifted.crossInertia ?? [0, 0, 0];
      const cells = [ix, xy, xz, xy, iy, yz, xz, yz, iz];
      for (let j = 0; j < 9; j++) tensor[j]! += cells[j]!;
    });
    if (extra && extraOffset) {
      const terms = shiftedInertia(extra, extraOffset);
      for (let j = 0; j < 9; j++) tensor[j]! += terms[j]!;
    }
    const axes = new Float64Array(9);
    // Keep MathTS eigSym3 inputs uniform. After many plain-array calls,
    // Bun 1.4.2 can return NaNs for even an identity Float64Array.
    eigSym3(new Float64Array(3), axes, [...tensor]);
    mat3ToQuat(rotation, axes);
    if (!rotation.every(Number.isFinite)) throw new RangeError('invalid principal axes');
  }
  const inverse = quaternionConjugate(rotation);
  return {
    position: add(origin, centre).slice(0, world.dims),
    extraOffset,
    rotation: world.dims === 3 ? rotation : [0],
    colliders: descriptors.map((d, i) => {
      const offset = translated[i]!;
      if (world.dims === 2) return { ...d, offset: offset.slice(0, 2) };
      const local = parts[i]!.rotation ?? [1, 0, 0, 0];
      return {
        ...d,
        offset: quaternionRotate(inverse, offset),
        rotation: quaternionMultiply(inverse, [...local]),
      };
    }),
  };
}

function requireHalfSpaceOwner(
  world: World,
  body: BodyHandle,
  { shape, massOverride }: Pick<ColliderRecord, 'shape' | 'massOverride'>
) {
  if (
    isHalfSpace(shape) &&
    typeof massOverride !== 'object' &&
    BODY_TYPES[world.bodies.typeIndex[requireSlot(world.bodies, body)]!]!.dynamic
  )
    throw new RangeError('a dynamic half-space requires explicit mass and inertia');
}

/** Options controlling whether collider edits immediately rebuild body mass properties. */
export interface MassUpdateOptions {
  /** Recompute the owning body's mass and inertia immediately. Default true. */
  readonly updateMass?: boolean;
}

const MASS_UPDATE_KEYS = new Set(['updateMass']);
function shouldUpdateMass(options?: MassUpdateOptions): boolean {
  if (options === undefined) return true;
  const raw: unknown = options;
  requireRecord('options', raw);
  rejectUnknownKeys('options', raw, MASS_UPDATE_KEYS);
  if (options.updateMass !== undefined && typeof options.updateMass !== 'boolean')
    throw new TypeError('updateMass must be boolean');
  return options.updateMass ?? true;
}

/** Attach a set of shapes atomically. Its combined mass must keep the body's centre and principal axes unless `updateMass` is false. */
export function addColliders(
  world: World,
  body: BodyHandle,
  descriptors: readonly ColliderDescriptor[],
  options?: MassUpdateOptions
): ColliderHandle[] {
  const updateMass = shouldUpdateMass(options);
  requireSlot(world.bodies, body);
  if (!Array.isArray(descriptors)) throw new TypeError('colliders must be an array');
  // A bare new support can reach the skin of a sleeping collider.
  const checkSleepers = world.bodies.fields.asleep.includes(1);
  const additions = new Map<ColliderHandle, ColliderRecord>();
  const records = Array.from(descriptors, (d, i) => {
    const record = { body, ...placedRecord(world, body, d) };
    requireHalfSpaceOwner(world, body, record);
    if (checkSleepers && physical(record))
      additions.set((world.colliders.next + i) as ColliderHandle, record);
    return record;
  });
  const wake = additions.size ? editWakeList(world, additions, 'activate') : [];
  if (updateMass && records.some((c) => c.contributesMass !== false))
    aggregate(world, body, records, new Set())();
  for (const other of wake) wakeBody(world, other);
  if (records.some((c) => c.enabled !== false && !c.sensor)) wakeBody(world, body);
  if (records.some((c) => c.shape.type === 'triangle' && c.fixInternalEdges))
    invalidateTriangleEdges(world, body);
  return records.map((c, i) => {
    const handle = world.colliders.next++ as ColliderHandle;
    world.colliders.byHandle.set(handle, c);
    const data = descriptors[i]!.userData;
    if (data !== undefined) setUserData(world, 'colliders', handle, data);
    markQueryColliderDirty(world, handle);
    return handle;
  });
}

/** List all live collider handles in the world, in insertion order. */
export function colliderHandles(world: World): ColliderHandle[] {
  return [...world.colliders.byHandle.keys()];
}

/** List all live collider handles attached to `body`, in insertion order. */
export function getBodyColliders(world: World, body: BodyHandle): ColliderHandle[] {
  requireSlot(world.bodies, body);
  const result: ColliderHandle[] = [];
  for (const [handle, record] of world.colliders.byHandle) {
    if (record.body === body) result.push(handle);
  }
  return result;
}

/** Read the application metadata associated with a live collider, or `undefined`. */
export function getColliderUserData(world: World, handle: ColliderHandle): unknown {
  live(world, handle);
  return getUserData(world, 'colliders', handle);
}

/** Set or clear (`undefined`) the application metadata associated with a live collider. */
export function setColliderUserData(world: World, handle: ColliderHandle, value: unknown): void {
  live(world, handle);
  setUserData(world, 'colliders', handle, value);
}

/** Attach one shape. A mass-bearing collider replaces explicit mass and inertia on a dynamic body. */
export function addCollider(
  world: World,
  body: BodyHandle,
  descriptor: ColliderDescriptor,
  options?: MassUpdateOptions
): ColliderHandle {
  return addColliders(world, body, [descriptor], options)[0]!;
}

function live(world: World, handle: ColliderHandle): ColliderRecord {
  const record = world.colliders.byHandle.get(handle);
  if (!record)
    throw new RangeError(`collider handle ${handle} is not a live collider in this world`);
  return record;
}

function editable(world: World, handle: ColliderHandle) {
  const c = live(world, handle);
  if (c.voxel) throw new RangeError('edit the parent voxel grid instead of its packed collider');
  return c;
}

/** Wake the existing support pair before disabling or removing a collision. */
function wakeDependents(world: World, handle: ColliderHandle, record: ColliderRecord): void {
  if (record.sensor || record.enabled === false) return;
  wakeBody(world, record.body);
  for (const pair of world.solver.touching.values()) {
    const other =
      pair.colliderA === handle
        ? pair.colliderB
        : pair.colliderB === handle
          ? pair.colliderA
          : undefined;
    if (other === undefined) continue;
    const collider = world.colliders.byHandle.get(other);
    if (collider && !collider.sensor) wakeBody(world, collider.body);
  }
}

/** Remove compound parts atomically, rejecting an unbalanced remainder unless `updateMass` is false. */
export function removeColliders(
  world: World,
  handles: readonly ColliderHandle[],
  options?: MassUpdateOptions
): void {
  const updateMass = shouldUpdateMass(options);
  const removed = new Set(handles);
  const bodies = new Set<BodyHandle>();
  for (const h of removed) {
    const c = editable(world, h);
    if (c.parentChain !== undefined)
      throw new RangeError('remove the parent chain instead of its segment');
    if (c.parentHeightfield !== undefined)
      throw new RangeError('remove the parent heightfield instead of its collider');
    if (c.contributesMass !== false) bodies.add(c.body);
  }
  if (updateMass) {
    const updates = Array.from(bodies, (body) => aggregate(world, body, [], removed));
    for (const update of updates) update();
  }
  if (removed.size) invalidateGeometry(world, (h) => removed.has(h));
  for (const h of removed) {
    const rec = live(world, h);
    wakeDependents(world, h, rec);
    if (rec.shape.type === 'triangle' && rec.fixInternalEdges)
      invalidateTriangleEdges(world, rec.body);
    world.colliders.byHandle.delete(h);
    deleteUserData(world, 'colliders', h);
    markQueryColliderDirty(world, h);
  }
}

/** Detach one collider. */
export function removeCollider(
  world: World,
  handle: ColliderHandle,
  options?: MassUpdateOptions
): void {
  removeColliders(world, [handle], options);
}

function replace(
  world: World,
  handle: ColliderHandle,
  patch: Partial<ColliderRecord>,
  omit?: readonly (keyof ColliderRecord)[]
): void {
  const record = editable(world, handle);
  const next = { ...record, ...patch };
  if (omit) for (const key of omit) delete (next as Record<string, unknown>)[key];
  const wake =
    physical(next) && !physical(record)
      ? editWakeList(world, new Map([[handle, next]]), 'activate')
      : [];
  wakeDependents(world, handle, record);
  world.colliders.byHandle.set(handle, next);
  if (record.shape.type === 'triangle' && (record.fixInternalEdges || next.fixInternalEdges))
    invalidateTriangleEdges(world, record.body);
  for (const other of wake) wakeBody(world, other);
  if (physical(next)) wakeBody(world, next.body);
  // A pair disabled and restored between solves must start cold. Retain
  // the touching pairs used to emit transitions at the next step.
  if (
    (next.enabled ?? true) !== (record.enabled ?? true) ||
    !!next.sensor !== !!record.sensor ||
    next.collisionGroups !== record.collisionGroups ||
    next.solverGroups !== record.solverGroups
  )
    clearContactImpulses(world, (h) => h === handle);
  if (
    (next.enabled ?? true) !== (record.enabled ?? true) ||
    !!next.sensor !== !!record.sensor ||
    next.collisionGroups !== record.collisionGroups
  ) {
    markQueryColliderDirty(world, handle);
    dropBoxProxies(world, (h) => h === handle);
  }
  // Sensor pairs ignore both skins and one-sided chain rules. Unpadded non-chain contacts remain reusable.
  const cache = world.solver.manifolds;
  if (cache && !!next.sensor !== !!record.sensor) {
    for (const [key, { manifold: m }] of cache) {
      if (m.colliderA !== handle && m.colliderB !== handle) continue;
      const other = world.colliders.byHandle.get(
        m.colliderA === handle ? m.colliderB : m.colliderA
      );
      if (
        other &&
        (pairSkin(record, other) !== pairSkin(next, other) ||
          record.oneSided ||
          other.oneSided ||
          record.cornerPolicy === 'box2d' ||
          other.cornerPolicy === 'box2d')
      )
        cache.delete(key);
    }
  }
}

/** Read the physical stand-off in metres. A sensor retains its setting for later use. */
export function getColliderContactSkin(world: World, handle: ColliderHandle): number {
  return live(world, handle).contactSkin ?? 0;
}

/** Set the physical stand-off in metres without changing geometry or mass.
 * Wake existing and newly supported bodies and retire only this collider's caches. */
export function setColliderContactSkin(
  world: World,
  handle: ColliderHandle,
  distance: number
): void {
  const record = editable(world, handle);
  const skin = readSkin(distance);
  if (skin === (record.contactSkin ?? 0)) return;
  const next = { ...record };
  if (skin === 0) delete next.contactSkin;
  else next.contactSkin = skin;
  const wake = editWakeList(world, new Map([[handle, next]]));
  world.colliders.byHandle.set(handle, next);
  if (record.shape.type === 'triangle' && record.fixInternalEdges)
    invalidateTriangleEdges(world, record.body);
  for (const body of wake) wakeBody(world, body);
  invalidateGeometry(world, (h) => h === handle);
}

/** Temporarily exclude a collider from contacts and queries, retaining its mass. */
export function setColliderEnabled(world: World, handle: ColliderHandle, enabled: boolean): void {
  replace(world, handle, { enabled: flag('enabled', enabled) });
}

/** Switch between contact and sensor events at the next step. */
export function setSensor(world: World, handle: ColliderHandle, sensor: boolean): void {
  replace(world, handle, { sensor: flag('sensor', sensor) });
}

/** Change the attached body pairs accepted by this collider. Pass undefined
 * to clear its explicit mask. Existing touching pairs transition on the next step. */
export function setActiveCollisionTypes(
  world: World,
  handle: ColliderHandle,
  mask: number | undefined
): void {
  setPairMask(world, handle, 'activeCollisionTypes', mask);
}

/** Change the pair filter subscriptions. A different decision can wake a resting contact. */
export function setActiveHooks(
  world: World,
  handle: ColliderHandle,
  mask: number | undefined
): void {
  setPairMask(world, handle, 'activeHooks', mask);
}
function setPairMask(
  world: World,
  handle: ColliderHandle,
  field: 'activeCollisionTypes' | 'activeHooks',
  mask: number | undefined
) {
  const current = editable(world, handle);
  if (mask === current[field]) return;
  const next = { ...current };
  if (mask === undefined) delete next[field];
  else next[field] = checkedMask(field, mask);
  const wake = editWakeList(world, new Map([[handle, next]]));
  world.colliders.byHandle.set(handle, next);
  if (current.shape.type === 'triangle' && current.fixInternalEdges)
    invalidateTriangleEdges(world, current.body);
  for (const body of wake) wakeBody(world, body);
  invalidateGeometry(world, (h) => h === handle);
}

/** Replace the collision and force event subscriptions without waking a
 * body or changing the current contacts. Pass undefined to restore defaults. */
export function setActiveEvents(
  world: World,
  handle: ColliderHandle,
  mask: number | undefined
): void {
  const current = editable(world, handle);
  if (mask === current.activeEvents) return;
  const next = { ...current };
  if (mask === undefined) delete next.activeEvents;
  else next.activeEvents = checkedMask('activeEvents', mask);
  world.colliders.byHandle.set(handle, next);
  if (current.shape.type === 'triangle' && current.fixInternalEdges)
    invalidateTriangleEdges(world, current.body);
}

/** Update detection masks. */
export function setCollisionGroups(
  world: World,
  handle: ColliderHandle,
  value: InteractionGroups
): void {
  replace(world, handle, { collisionGroups: groups('collisionGroups', value) });
}

/** Update impulse masks without changing contact detection. */
export function setSolverGroups(
  world: World,
  handle: ColliderHandle,
  value: InteractionGroups
): void {
  replace(world, handle, { solverGroups: groups('solverGroups', value) });
}

/** The stored collider record, or `undefined` for a handle that is not live. */
export function getCollider(world: World, handle: ColliderHandle): ColliderRecord | undefined {
  return world.colliders.byHandle.get(handle);
}

/** Removes every collider attached to `body` (used by `removeBody`). */
export function removeBodyColliders(world: World, body: BodyHandle): void {
  invalidateGeometry(world, (h) => world.colliders.byHandle.get(h)?.body === body);
  const grids = world.colliders.voxels?.byHandle;
  if (grids) {
    const removed = new Set<ColliderHandle>();
    for (const [id, grid] of grids) {
      if (grid.body !== body) continue;
      for (const h of grid.handles) removed.add(h);
      grids.delete(id);
    }
    if (removed.size) invalidateGeometry(world, (h) => removed.has(h));
  }
  const chains = world.colliders.chains?.byHandle;
  if (chains) {
    const removed = new Set<ColliderHandle>();
    for (const [handle, chain] of chains) {
      if (chain.body !== body) continue;
      for (const segment of chain.handles) removed.add(segment);
      chains.delete(handle);
    }
    if (removed.size) invalidateGeometry(world, (h) => removed.has(h));
  }
  const heightfields = world.colliders.heightfields?.byHandle;
  if (heightfields) {
    const removed = new Set<ColliderHandle>();
    for (const [handle, hf] of heightfields) {
      if (hf.body !== body) continue;
      for (const part of hf.handles) removed.add(part);
      heightfields.delete(handle);
    }
    if (removed.size) invalidateGeometry(world, (h) => removed.has(h));
  }
  for (const [handle, collider] of world.colliders.byHandle) {
    if (collider.body === body) {
      wakeDependents(world, handle, collider);
      world.colliders.byHandle.delete(handle);
      deleteUserData(world, 'colliders', handle);
      markQueryColliderDirty(world, handle);
    }
  }
  invalidateTriangleEdges(world, body);
}

/** Throws unless `shape`'s `SHAPES` row has the world's dimension. */
export function requireWorldShape(world: World, shape: ShapeDescriptor): void {
  const dims = SHAPE_DIMS.get(shape.type);
  if (dims !== world.dims) {
    throw new RangeError(`${shape.type} is a ${dims}-D shape; this world is ${world.dims}-D`);
  }
}

/** Add to collider-derived mass. Zero clears the addition. A number preserves
 * the radius of gyration. Full properties are in the authored body frame. */
export function setAdditionalMass(
  world: World,
  body: BodyHandle,
  value: number | ColliderMassProperties
) {
  const store = world.bodies;
  const slot = requireSlot(store, body);
  if (!BODY_TYPES[store.typeIndex[slot]!]!.dynamic) throw new RangeError('expected dynamic body');
  if (value === 0 && !store.additionalMass?.has(body)) return;
  const next = value === 0 ? 0 : readMassOverride(world, value);
  const commit = aggregate(world, body, [], new Set(), undefined, next);
  commit();
  if (next === 0) {
    if (store.additionalMass?.delete(body) && !store.additionalMass.size)
      delete store.additionalMass;
  } else (store.additionalMass ??= new Map()).set(body, next);
  wakeBody(world, body);
}

/** A detached copy, or zero when no mass was added. */
export function getAdditionalMass(world: World, body: BodyHandle): number | ColliderMassProperties {
  requireSlot(world.bodies, body);
  const value = world.bodies.additionalMass?.get(body) ?? 0;
  return typeof value === 'number' ? value : structuredClone(value);
}

/** Rebuild the mass properties of a newly dynamic body. */
export function recomputeMass(world: World, body: BodyHandle, retainContacts = false): void {
  for (const c of world.colliders.byHandle.values())
    if (c.body === body) requireHalfSpaceOwner(world, body, c);
  aggregate(world, body, [], new Set(), undefined, undefined, retainContacts)();
}

/** Recompute a body's mass properties (and automatic mass frame, if enabled) from its attached colliders. */
export function applyMassFromShapes(world: World, body: BodyHandle): void {
  requireSlot(world.bodies, body);
  recomputeMass(world, body);
  wakeBody(world, body);
}

/** Replace per-coefficient mixing rules. An empty object restores catalog defaults. */
export function setMaterialRules(world: World, handle: ColliderHandle, rules: MaterialRules) {
  replace(world, handle, { combine: materialRules(rules) });
}

/** Drive tangential friction without moving the collider's geometry. */
export function setSurfaceVelocity(world: World, handle: ColliderHandle, velocity: NumericInput) {
  replace(world, handle, { surfaceVelocity: surfaceVelocity(world, velocity) });
}

/** Change a single collider's material without recreating its handle. */
export function setColliderMaterial(
  world: World,
  handle: ColliderHandle,
  material: Partial<Record<MaterialFieldName, number>> & { readonly userMaterialId?: number }
): void {
  requireRecord('material', material);
  const hasId = 'userMaterialId' in material;
  const materialId = hasId ? readUserMaterialId(material.userMaterialId!) : undefined;
  const { userMaterialId: _id, ...coeffs } = material;
  const patch = readMaterial(coeffs);
  if (!hasId) {
    replace(world, handle, patch);
    return;
  }
  if (materialId! > 0) replace(world, handle, { ...patch, userMaterialId: materialId! });
  else replace(world, handle, patch, ['userMaterialId']);
}

/** Copy only validated coefficients for collider and chain material patches. */
export function readMaterial(material: Partial<Record<MaterialFieldName, number>>) {
  const patch: Partial<Record<MaterialFieldName, number>> = {};
  requireRecord('material', material);
  rejectUnknownKeys('material', material, new Set(MATERIAL_NAMES));
  for (const key of MATERIAL_NAMES)
    if (key in material)
      patch[key] = readValue(key, material[key], {
        components: 1,
        scalar: true,
        rule: MATERIAL_FIELDS[key].rule,
      })[0]!;
  return patch;
}

/** Recompute mass properties and reject edits that unbalance a compound unless `updateMass` is false. */
export function setDensity(
  world: World,
  handle: ColliderHandle,
  density: number,
  options?: MassUpdateOptions
): void {
  const updateMass = shouldUpdateMass(options);
  const old = editable(world, handle);
  readValue('density', density, { components: 1, scalar: true, rule: 'positive' });
  if (
    old.massOverride !== undefined ||
    (world.bodies.massFrames?.has(old.body) && old.contributesMass !== false)
  ) {
    if (!updateMass) {
      const next = editedRecord(world, { handle, shape: old.shape, density }, old);
      wakeDependents(world, handle, old);
      world.colliders.byHandle.set(handle, next);
      if (old.shape.type === 'triangle' && old.fixInternalEdges)
        invalidateTriangleEdges(world, old.body);
      wakeBody(world, old.body);
      return;
    }
    return changeMass(world, { handle, shape: old.shape, density }, old);
  }
  const ratio = density / old.density;
  const scaled = (values: readonly number[]) =>
    values.map((x) => x * ratio) as [number, number, number];
  const next = {
    ...old,
    density,
    mass: old.mass * ratio,
    inertia: scaled(old.inertia),
    ...(old.crossInertia && { crossInertia: scaled(old.crossInertia) }),
  };
  if (
    !Number.isFinite(next.mass) ||
    !next.inertia.slice(world.dims === 2 ? 2 : 0).every(Number.isFinite) ||
    (!next.mass && old.mass > 0)
  )
    throw new RangeError('density out of range');
  if (updateMass && old.contributesMass !== false)
    aggregate(world, old.body, [next], new Set([handle]))();
  replace(world, handle, next);
}

/**
 * Override a solid collider's mass. A number derives inertia from its geometry.
 * An object supplies the local centroid and principal moments as well.
 * Use setColliderShapes for simultaneous compound edits or setDensity to reset.
 */
export function setColliderMass(
  world: World,
  handle: ColliderHandle,
  value: NonNullable<ColliderDescriptor['massOverride']>
) {
  const old = editable(world, handle);
  if (value === undefined) throw new TypeError('massOverride is required');
  changeMass(world, { handle, shape: old.shape, massOverride: value }, old);
}

function changeMass(world: World, edit: ColliderShapeEdit, old: ColliderRecord) {
  if (world.bodies.massFrames?.has(old.body)) return setColliderShapes(world, [edit]);
  const next = editedRecord(world, edit, old);
  if (old.contributesMass !== false || next.contributesMass !== false)
    aggregate(world, old.body, [next], new Set([edit.handle]))();
  wakeDependents(world, edit.handle, old);
  // Replace the complete record so returning to density drops obsolete
  // centroid shifts and off-diagonal moments as well as the override itself.
  world.colliders.byHandle.set(edit.handle, next);
  if (old.shape.type === 'triangle' && old.fixInternalEdges)
    invalidateTriangleEdges(world, old.body);
  markQueryColliderDirty(world, edit.handle);
  wakeBody(world, old.body);
}

/** Replace geometry while retaining the handle, owner, material and interaction settings.
 * Omit offset or rotation to keep that component of the current local pose.
 * Set density to clear a mass override, including on multiple parts at once. */
export type ColliderShapeEdit = Pick<
  ColliderDescriptor,
  | 'shape'
  | 'offset'
  | 'rotation'
  | 'massModel'
  | 'massOverride'
  | 'fixInternalEdges'
  | 'contributesMass'
  | 'oneSided'
  | 'cornerPolicy'
  | 'ghostBefore'
  | 'ghostAfter'
> & { readonly handle: ColliderHandle; readonly density?: number };

const EDIT_KEYS = new Set([
  'handle',
  'density',
  'shape',
  'offset',
  'rotation',
  'massModel',
  'massOverride',
  'fixInternalEdges',
  'contributesMass',
  'oneSided',
  'cornerPolicy',
  'ghostBefore',
  'ghostAfter',
]);

function editedRecord(
  world: World,
  edit: ColliderShapeEdit,
  previous: ColliderRecord
): ColliderRecord {
  const { handle: _handle, ...geometry } = edit;
  if (geometry.density !== undefined && geometry.massOverride !== undefined)
    throw new RangeError('an edit must choose either density or massOverride');
  const segment = edit.shape?.type === 'segment2d';
  const triangle = edit.shape?.type === 'triangle';
  const oneSided =
    geometry.oneSided !== undefined
      ? flag('oneSided', geometry.oneSided)
      : segment || triangle
        ? previous.oneSided
        : undefined;
  // Stored ghost angles cannot reconstruct the neighbouring vertices. Never
  // attach an old turn to a new edge without recomputing its geometry.
  if (
    segment &&
    previous.oneSided &&
    geometry.oneSided === undefined &&
    ((previous.previousTurn !== undefined && geometry.ghostBefore === undefined) ||
      (previous.nextTurn !== undefined && geometry.ghostAfter === undefined))
  )
    throw new RangeError('supply updated ghost vertices or explicitly replace oneSided settings');
  const massModel =
    geometry.massModel !== undefined
      ? geometry.massModel
      : previous.massModel === 'firstVertex'
        ? edit.shape && planarTriangle(edit.shape)
          ? previous.massModel
          : undefined
        : edit.shape && 'borderRadius' in edit.shape
          ? previous.massModel
          : undefined;
  const masslessCore = massModel === 'core' && edit.shape.type === 'roundedTriangle';
  const massOverride =
    geometry.density !== undefined
      ? undefined
      : geometry.massOverride !== undefined
        ? geometry.massOverride
        : masslessCore ||
            (SURFACES.has(edit.shape?.type) &&
              !(isHalfSpace(edit.shape) && isHalfSpace(previous.shape)))
          ? undefined
          : previous.massOverride;
  const contributesMass =
    geometry.contributesMass !== undefined
      ? flag('contributesMass', geometry.contributesMass)
      : isHalfSpace(edit.shape) && typeof massOverride === 'object'
        ? true
        : masslessCore || SURFACES.has(edit.shape?.type)
          ? false
          : previous.contributesMass;
  const next = placedRecord(
    world,
    previous.body,
    {
      ...geometry,
      ...(geometry.fixInternalEdges === undefined &&
        previous.fixInternalEdges &&
        supportsInternalEdges(edit.shape.type) && { fixInternalEdges: true }),
      ...(massModel !== undefined && { massModel }),
      ...(massOverride !== undefined && { massOverride }),
      density: geometry.density === undefined ? previous.density : geometry.density,
      ...(contributesMass !== undefined && { contributesMass }),
      ...(oneSided !== undefined && { oneSided }),
      ...(oneSided &&
        previous.cornerPolicy &&
        geometry.oneSided === undefined &&
        geometry.cornerPolicy === undefined && { cornerPolicy: previous.cornerPolicy }),
    },
    previous
  );
  requireHalfSpaceOwner(world, previous.body, next);
  // The builder validates each roller against the pitch and both gear
  // profiles. Changing only one cylinder invalidates that shared geometry.
  if (
    (previous.trackPocket || previous.trackShoe?.roller) &&
    (previous.shape.type !== 'cylinder' ||
      next.shape.type !== 'cylinder' ||
      next.shape.radius !== previous.shape.radius ||
      next.shape.halfHeight !== previous.shape.halfHeight)
  )
    throw new RangeError('rebuild the track to change a pocket or roller shape');
  return {
    body: previous.body,
    ...next,
    ...(previous.trackPocket && { trackPocket: previous.trackPocket }),
    ...(previous.trackShoe && { trackShoe: previous.trackShoe }),
  };
}

const physical = (record: ColliderRecord) => record.enabled !== false && !record.sensor;

/** A stationary shape can grow into a sleeper without either body moving.
 * Stage the wake list against the complete new geometry before committing. */
function editWakeList(
  world: World,
  edits: ReadonlyMap<ColliderHandle, ColliderRecord>,
  mode: 'edit' | 'activate' | 'resume' = 'edit'
) {
  const ignored = (c: ColliderRecord) => mode !== 'resume' && world.bodies.disabled?.has(c.body);
  const wake = new Set<BodyHandle>();
  const { byHandle } = world.colliders;
  const after = (h: ColliderHandle) => edits.get(h) ?? byHandle.get(h)!;
  for (const [h, c] of edits) {
    if (ignored(c)) continue;
    const previous = byHandle.get(h);
    if (physical(c) || (previous && physical(previous))) wake.add(c.body);
  }
  if (!wake.size) return wake;
  for (const [key, pair] of world.solver.touching) {
    if (key.startsWith('sensor:')) continue;
    for (const [h, other] of [
      [pair.colliderA, pair.colliderB],
      [pair.colliderB, pair.colliderA],
    ] as const) {
      if (!edits.has(h)) continue;
      const dependent = byHandle.get(other);
      const prior = byHandle.get(h)!;
      if (
        dependent &&
        !ignored(prior) &&
        !world.bodies.disabled?.has(dependent.body) &&
        physical(dependent) &&
        physical(prior) &&
        groupsMatch(prior.solverGroups, dependent.solverGroups)
      )
        wake.add(dependent.body);
    }
  }
  if (!world.bodies.fields.asleep.includes(1)) return wake;
  // When installing bare finite solids, avoid indexing ordinary sleeping
  // shapes. Only an existing skin can cause an early wake in that case.
  const onlySkinned =
    mode === 'activate' &&
    [...edits.values()].every((c) => !c.contactSkin && !isHalfSpace(c.shape));
  const sleepers = createDynamicTree<ColliderHandle>();
  for (const h of byHandle.keys()) {
    const c = after(h);
    if (
      world.bodies.disabled?.has(c.body) ||
      (onlySkinned && !c.contactSkin) ||
      !physical(c) ||
      wake.has(c.body) ||
      !world.bodies.fields.asleep[requireSlot(world.bodies, c.body)]
    )
      continue;
    sleepers.upsert(h, contactAabb(world, c), treeMask(c.collisionGroups, 'membership'));
  }
  if (!sleepers.size) return wake;
  const pass: TriangleEdgePass = new Set();
  for (const c of edits.values()) {
    if (ignored(c) || !physical(c)) continue;
    const box = contactAabb(world, c);
    const a = shapeProxy(c.shape, colliderPose(world, c));
    const candidates = isHalfSpace(c.shape)
      ? byHandle.keys()
      : sleepers.query(box, treeMask(c.collisionGroups, 'filter'));
    for (const h of candidates) {
      const other = after(h);
      if (
        world.bodies.disabled?.has(other.body) ||
        !physical(other) ||
        !world.bodies.fields.asleep[requireSlot(world.bodies, other.body)] ||
        wake.has(other.body) ||
        !acceptsBodyTypes(world, c, other) ||
        trackPair(c, other) === 'skip' ||
        !groupsMatch(c.collisionGroups, other.collisionGroups) ||
        !groupsMatch(c.solverGroups, other.solverGroups) ||
        jointExcludes(world, c.body, other.body)
      )
        continue;
      const skin = pairSkin(c, other);
      // Ordinary unpadded finite insertions defer wake propagation to the
      // velocity phase. Retain that order unless a skin or plane is involved.
      if (mode === 'activate' && !skin && !isHalfSpace(c.shape)) continue;
      const b = shapeProxy(other.shape, colliderPose(world, other));
      const near = proximity(a, b);
      if (
        near.separation <= skin + skinRoundoff(skin) &&
        acceptSurfaceContact(
          contactFaces(world, c, other, undefined, undefined, pass),
          a,
          near,
          true
        ) &&
        acceptSurfaceContact(
          contactFaces(world, other, c, undefined, undefined, pass),
          b,
          near,
          false
        )
      )
        wake.add(other.body);
    }
  }
  return wake;
}

/** Change multiple shapes atomically, validating the final balance of each
 * affected body. Pair event history survives until the next step. */
export function setColliderShapes(world: World, edits: readonly ColliderShapeEdit[]): void {
  editColliderShapes(world, edits, 'geometry');
}

/** Internal mass-frame edits change the local representation, but leave
 * existing Box collision geometry and its allocated pair slots intact. */
export function reframeBoxColliders(
  world: World,
  edits: readonly ColliderShapeEdit[],
  shift = false
): void {
  editColliderShapes(world, edits, shift ? 'frame' : 'mass');
}

function editColliderShapes(
  world: World,
  edits: readonly ColliderShapeEdit[],
  mode: 'geometry' | 'mass' | 'frame'
) {
  if (!Array.isArray(edits)) throw new TypeError('collider edits must be an array');
  if (!edits.length) return;
  const replacements = new Map<ColliderHandle, ColliderRecord>();
  const massBodies = new Set<BodyHandle>();
  for (const index of edits.keys()) {
    const edit: ColliderShapeEdit = edits[index]!;
    requireRecord('collider edit', edit);
    rejectUnknownKeys('collider edit', edit, EDIT_KEYS);
    const previous = editable(world, edit.handle);
    if (previous.parentChain !== undefined)
      throw new RangeError('edit the parent chain instead of its segment');
    if (previous.parentHeightfield !== undefined)
      throw new RangeError('edit the parent heightfield instead of its collider');
    if (replacements.has(edit.handle)) throw new RangeError('duplicate collider edit');
    const next = editedRecord(world, edit, previous);
    if (
      (previous.contributesMass !== false || next.contributesMass !== false) &&
      tracksMass(world, previous.body)
    )
      massBodies.add(previous.body);
    replacements.set(edit.handle, next);
  }
  const retainContacts = mode === 'mass' && !!(world.solver.box3D || world.solver.box2D);
  const updates = Array.from(massBodies, (body) =>
    aggregate(world, body, [], new Set(), replacements, undefined, retainContacts)
  );
  const wake = editWakeList(world, replacements);

  // All validation and geometric queries have finished. Tree leaves refresh
  // from the live records before the next candidate search.
  for (const update of updates) update();
  for (const [h, c] of replacements) {
    const prev = world.colliders.byHandle.get(h);
    world.colliders.byHandle.set(h, c);
    if (
      (prev?.shape.type === 'triangle' && prev.fixInternalEdges) ||
      (c.shape.type === 'triangle' && c.fixInternalEdges)
    )
      invalidateTriangleEdges(world, c.body);
    markQueryColliderDirty(world, h);
  }
  for (const body of massBodies) markQueryBodyDirty(world, body);
  for (const body of wake) wakeBody(world, body);
  // A native mass-only update preserves the local anchors and warm
  // impulses of unaffected contacts. A frame change invalidates anchors.
  if (retainContacts) return;
  const stale = (h: ColliderHandle) => {
    const body = world.colliders.byHandle.get(h)?.body;
    return replacements.has(h) || (body !== undefined && massBodies.has(body));
  };
  invalidateGeometry(world, stale, (h) => replacements.has(h), mode === 'geometry');
}

/** Retire old inverse-mass responses after changing a body's mobility. */
export function clearBodyImpulses(world: World, body: BodyHandle) {
  clearContactImpulses(world, (h) => world.colliders.byHandle.get(h)?.body === body);
}

/** Discard impulses and contact search hints for stale collider pairs. */
export function clearContactImpulses(world: World, stale: (h: ColliderHandle) => boolean) {
  function discard(pairs: Map<string, unknown>) {
    for (const key of pairs.keys()) {
      const split = key.indexOf(':');
      if (
        stale(Number(key.slice(0, split)) as ColliderHandle) ||
        stale(Number(key.slice(split + 1)) as ColliderHandle)
      )
        pairs.delete(key);
    }
  }
  discard(world.solver.cache);
  if (world.solver.box3D?.footprints) discard(world.solver.box3D.footprints);
  if (world.solver.contactSimplices) discard(world.solver.contactSimplices.pairs);
}

/** Preserve pair history for end events but discard solver and geometric caches.
 * Re-evaluate supports even when a paused body moved into a sleeping island. */
export function refreshBodyCollisions(world: World, body: BodyHandle) {
  const edits = new Map<ColliderHandle, ColliderRecord>();
  for (const [h, c] of world.colliders.byHandle) if (c.body === body) edits.set(h, c);
  const wake = editWakeList(world, edits, world.bodies.disabled?.has(body) ? 'resume' : 'edit');
  for (const h of wake) if (!world.bodies.disabled?.has(h)) wakeBody(world, h);
  invalidateGeometry(world, (h) => edits.has(h));
}

function invalidateGeometry(
  world: World,
  stale: (h: ColliderHandle) => boolean,
  geometry = stale,
  dropProxies = true
) {
  clearContactImpulses(world, stale);
  if (dropProxies) dropBoxProxies(world, geometry);
  const cached = world.solver.manifolds;
  if (cached)
    for (const [key, { manifold }] of cached)
      if (geometry(manifold.colliderA) || geometry(manifold.colliderB)) cached.delete(key);
}

/** A detached world-space shape and transform for direct geometry queries. */
export function getColliderPose(world: World, handle: ColliderHandle) {
  const record = live(world, handle);
  const pose = colliderPose(world, record);
  return {
    shape: copyShape(record.shape),
    position: pose.position.slice(0, world.dims),
    rotation: world.dims === 2 ? PLANAR_VIEWS.angle.project(pose.rotation) : [...pose.rotation],
  };
}

/** Position or rotation update for one collider in a batch. */
export interface ColliderPoseEdit {
  readonly handle: ColliderHandle;
  /** World coordinates by default. Body coordinates use the authored origin. */
  readonly space?: 'world' | 'body';
  readonly position?: NumericInput;
  readonly rotation?: NumericInput;
}

const POSE_KEYS = new Set(['handle', 'space', 'position', 'rotation']);

/** Change collider poses together while retaining the current geometry.
 * Each transform refers to the world before any mass frame changes. */
export function setColliderPoses(world: World, edits: readonly ColliderPoseEdit[]) {
  if (!Array.isArray(edits)) throw new TypeError('collider poses must be an array');
  const changes = Array.from(edits, (edit: ColliderPoseEdit): ColliderShapeEdit => {
    requireRecord('collider pose', edit);
    rejectUnknownKeys('collider pose', edit, POSE_KEYS);
    const { handle, space = 'world', position, rotation } = edit;
    const { shape, body } = editable(world, handle);
    if (space !== 'body' && space !== 'world') throw new RangeError('invalid collider pose space');
    if (position === undefined && rotation === undefined)
      throw new RangeError('expected position or rotation');
    const parent = space === 'world' ? originPose(world, body) : undefined;
    const offset =
      position === undefined || !parent
        ? position
        : pointToLocal(parent, readWorldVector(world, 'position', position)).slice(0, world.dims);
    let orientation = rotation;
    if (rotation !== undefined && (parent || world.dims === 3)) {
      const values = readWorldRotation(world, 'rotation', rotation);
      const size = Math.max(...values.map(Math.abs));
      if (!size) throw new RangeError('rotation must be nonzero');
      const q = quaternionNormalize(values.map((x) => x / size));
      const local = parent ? quaternionNormalize(quaternionMultiply([...parent.inverse], q)) : q;
      orientation = world.dims === 2 ? PLANAR_VIEWS.angle.project(local) : local;
    }
    return {
      handle,
      shape,
      ...(offset !== undefined && { offset }),
      ...(orientation !== undefined && { rotation: orientation }),
    };
  });
  setColliderShapes(world, changes);
}

/** Replace just the shape of a live collider, preserving its local pose. */
export function setColliderShape(
  world: World,
  handle: ColliderHandle,
  shape: ShapeDescriptor
): void {
  setColliderShapes(world, [{ handle, shape }]);
}

// A distant splice need not disturb a sleeping body or its contact cache.
// Reused segment handles keep all settings except geometry and ghost angles.
function sameSegment(old: ColliderRecord, next: Omit<ColliderRecord, 'body'>) {
  const a = old.shape,
    b = next.shape;
  return (
    a.type === 'segment2d' &&
    b.type === 'segment2d' &&
    old.cornerPolicy === next.cornerPolicy &&
    old.previousTurn === next.previousTurn &&
    old.nextTurn === next.nextTurn &&
    old.offset?.every((v, k) => v === next.offset?.[k]) &&
    a.vertices.every((p, i) => p[0] === b.vertices[i]![0] && p[1] === b.vertices[i]![1])
  );
}

/** Stage an owned chain as a single surface edit, including inserted and deleted
 * segments. All geometric checks and queries finish before counters advance. */
export function commitChainSegments(
  world: World,
  body: BodyHandle,
  owner: ChainHandle,
  old: readonly ColliderHandle[],
  parts: readonly ColliderDescriptor[],
  keep: readonly (ColliderHandle | undefined)[]
): ColliderHandle[] {
  requireSlot(world.bodies, body);
  const { byHandle } = world.colliders;
  const removed = new Set(old);
  for (const h of removed) {
    const c = live(world, h);
    if (c.parentChain !== owner || c.body !== body || c.shape.type !== 'segment2d')
      throw new RangeError('invalid chain segment ownership');
  }
  let next = world.colliders.next;
  let source = old[0] === undefined ? undefined : byHandle.get(old[0]);
  const records = new Map<ColliderHandle, ColliderRecord>();
  const handles = parts.map((part, i) => {
    const prior = keep[i];
    if (prior !== undefined) {
      if (!removed.delete(prior)) throw new RangeError('invalid chain segment order');
      source = byHandle.get(prior);
    }
    const h = prior ?? (next++ as ColliderHandle);
    const record = placedRecord(
      world,
      body,
      source ? { ...part, density: source.density } : part,
      source
    );
    if (prior === undefined || !sameSegment(source!, record))
      records.set(h, { ...record, body, parentChain: owner });
    return h;
  });
  const wake = editWakeList(world, records);
  for (const h of removed) {
    wakeDependents(world, h, byHandle.get(h)!);
    byHandle.delete(h);
    deleteUserData(world, 'colliders', h);
    markQueryColliderDirty(world, h);
  }
  world.colliders.next = next;
  for (const [h, record] of records) {
    byHandle.set(h, record);
    markQueryColliderDirty(world, h);
  }
  for (const h of wake) wakeBody(world, h);
  if (old.length && (removed.size || records.size))
    invalidateGeometry(world, (h) => removed.has(h) || records.has(h));
  return handles;
}

function sameHeightfieldPart(old: ColliderRecord, next: Omit<ColliderRecord, 'body'>) {
  const a = old.shape;
  const b = next.shape;
  if (a.type !== b.type) return false;
  if (
    old.oneSided !== next.oneSided ||
    old.cornerPolicy !== next.cornerPolicy ||
    old.previousTurn !== next.previousTurn ||
    old.nextTurn !== next.nextTurn ||
    old.friction !== next.friction ||
    old.restitution !== next.restitution ||
    (old.rollingResistance ?? 0) !== (next.rollingResistance ?? 0) ||
    (old.rollingFriction ?? 0) !== (next.rollingFriction ?? 0) ||
    (old.spinningFriction ?? 0) !== (next.spinningFriction ?? 0)
  )
    return false;
  if (!old.offset?.every((v, k) => v === next.offset?.[k])) return false;
  if (a.type === 'segment2d' && b.type === 'segment2d') {
    return a.vertices.every((p, i) => p[0] === b.vertices[i]![0] && p[1] === b.vertices[i]![1]);
  }
  if (a.type === 'triangle' && b.type === 'triangle') {
    return a.vertices.every(
      (p, i) =>
        p[0] === b.vertices[i]![0] && p[1] === b.vertices[i]![1] && p[2] === b.vertices[i]![2]
    );
  }
  return false;
}

/**
 * Atomically stage an owned 2D or 3D heightfield edit, preserving existing per-cell
 * collider handles for cells that remain solid and only waking/invalidating changed parts.
 */
export function commitHeightfieldParts(
  world: World,
  body: BodyHandle,
  owner: HeightfieldHandle,
  old: readonly ColliderHandle[],
  slots: readonly (ColliderDescriptor | undefined)[],
  keep: Uint32Array
): { readonly handles: ColliderHandle[]; readonly cellHandles: Uint32Array } {
  requireSlot(world.bodies, body);
  const { byHandle } = world.colliders;
  const removed = new Set(old);
  for (const h of removed) {
    const c = live(world, h);
    if (
      c.parentHeightfield !== owner ||
      c.body !== body ||
      (c.shape.type !== 'segment2d' && c.shape.type !== 'triangle')
    )
      throw new RangeError('invalid heightfield collider ownership');
  }
  let next = world.colliders.next;
  const records = new Map<ColliderHandle, ColliderRecord>();
  const nextCellHandles = new Uint32Array(slots.length);
  const handles: ColliderHandle[] = [];
  for (let i = 0; i < slots.length; i++) {
    const part = slots[i];
    if (!part) continue;
    const prior = keep[i] ? (keep[i]! as ColliderHandle) : undefined;
    let source: ColliderRecord | undefined;
    if (prior !== undefined && removed.delete(prior)) source = byHandle.get(prior);
    const h = source ? prior! : (next++ as ColliderHandle);
    const record = placedRecord(
      world,
      body,
      source ? { ...part, density: source.density } : part,
      source
    );
    if (!source || !sameHeightfieldPart(source, record))
      records.set(h, { ...record, body, parentHeightfield: owner });
    nextCellHandles[i] = h;
    handles.push(h);
  }
  const wake = editWakeList(world, records);
  for (const h of removed) {
    wakeDependents(world, h, byHandle.get(h)!);
    byHandle.delete(h);
    deleteUserData(world, 'colliders', h);
  }
  world.colliders.next = next;
  for (const [h, record] of records) byHandle.set(h, record);
  for (const h of wake) wakeBody(world, h);
  if (old.length && (removed.size || records.size))
    invalidateGeometry(world, (h) => removed.has(h) || records.has(h));
  return { handles, cellHandles: nextCellHandles };
}

/** Check an empty grid's template before it can become live. */
export function validateVoxelTemplate(world: World, part: ColliderDescriptor) {
  buildRecord(world, part);
}

/** Atomically replace packed voxel boxes and all affected adjacency patches.
 * Handles are reserved by the caller without advancing the world's counter. */
export function commitVoxelBoxes(
  world: World,
  next: number,
  removed: ReadonlySet<ColliderHandle>,
  parts: ReadonlyMap<
    ColliderHandle,
    { body: BodyHandle; descriptor: ColliderDescriptor; voxel: VoxelBlock }
  >
) {
  const { byHandle } = world.colliders;
  const records = new Map<ColliderHandle, ColliderRecord>();
  const stale = new Set(removed);
  const massChanged = new Set<BodyHandle>();
  for (const h of removed) {
    const record = live(world, h);
    if (record.contributesMass !== false) massChanged.add(record.body);
  }
  for (const [h, { body, descriptor, voxel }] of parts) {
    const old = byHandle.get(h);
    const fresh = { ...placedRecord(world, body, descriptor), body, voxel };
    records.set(h, fresh);
    stale.add(h);
    if ((old && old.contributesMass !== false) || fresh.contributesMass !== false) {
      if (
        old?.mass !== fresh.mass ||
        old?.contributesMass !== fresh.contributesMass ||
        old?.voxel?.max.some((x, k) => x !== voxel.max[k])
      )
        massChanged.add(body);
    }
  }
  // Validate every owner's complete mass balance before mutating any of them.
  const dynamic = new Set([...massChanged].filter((b) => tracksMass(world, b)));
  const staged = [...records.values()];
  const mass = [...dynamic].map((body) => aggregate(world, body, staged, stale));
  const wake = editWakeList(world, records);
  for (const commit of mass) commit();
  for (const h of removed) {
    wakeDependents(world, h, live(world, h));
    byHandle.delete(h);
    deleteUserData(world, 'colliders', h);
    markQueryColliderDirty(world, h);
  }
  let index = 0;
  for (const h of records.keys()) {
    byHandle.set(h, staged[index++]!);
    markQueryColliderDirty(world, h);
  }
  world.colliders.next = next;
  for (const who of wake) wakeBody(world, who);
  invalidateGeometry(
    world,
    (h) => {
      const record = byHandle.get(h);
      return stale.has(h) || (!!record && dynamic.has(record.body));
    },
    (h) => stale.has(h)
  );
}

/**
 * Re-express a body's solver pose, attached joints and attached colliders in a
 * new manual mass frame without recomputing mass from collider densities.
 * Returns a commit thunk so callers can validate everything before mutating.
 */
export function reframeBodyForMass(
  world: World,
  body: BodyHandle,
  targetFrame: { position: number[]; rotation: number[] }
): () => void {
  const frame = stageMassFrame(world, body, targetFrame);
  const updated = new Map<ColliderHandle, ColliderRecord>();
  for (const [h, c] of world.colliders.byHandle) {
    if (c.body !== body) continue;
    const authored = c.authoredPose ?? {
      position: c.offset ? [...c.offset] : [0, 0, 0],
      rotation: c.rotation ? [...c.rotation] : [1, 0, 0, 0],
    };
    const placed = inMassFrame(world, targetFrame, authored);
    const next = buildRecord(world, {
      shape: c.shape,
      density: c.density,
      ...(c.massOverride !== undefined && { massOverride: c.massOverride }),
      ...(c.massModel && { massModel: c.massModel }),
      ...(c.contributesMass === false && { contributesMass: false }),
      offset: placed.offset,
      rotation: placed.rotation,
    });
    const { crossInertia: _oldCross, centroidOffset: _oldCentroid, ...part } = c;
    updated.set(h, {
      ...part,
      authoredPose: authored,
      inertia: next.inertia,
      offset: next.offset!,
      rotation: next.rotation!,
      ...(next.crossInertia && { crossInertia: next.crossInertia }),
      ...(next.centroidOffset && { centroidOffset: next.centroidOffset }),
    });
  }
  return () => {
    frame();
    for (const [h, c] of updated) world.colliders.byHandle.set(h, c);
    if (updated.size)
      invalidateGeometry(world, (h) => world.colliders.byHandle.get(h)?.body === body);
  };
}
