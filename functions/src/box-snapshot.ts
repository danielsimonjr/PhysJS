import { pairKey } from './dynamics/solver';
import { initialShapeSlots } from './box-chain-slots';
import type { BoxIslandState } from './box-islands';
import type { BoxSensorState, BoxSweepState } from './box-sensors';
import { readDiscovery, readPlanarDiscovery } from './box-discovery';
import { overflow } from './dynamics/box-topology';
import { compoundEventBounds, type BoxContactState } from './box-contact-events';
import type { BoxProxy, BoxProxyState } from './box-proxies';
/** Import the initial world embedded in a native Box recording. Translate
 * selected caches for ordered replay. All offsets are relative to the image or struct. */
import type {
  Aabb,
  BodyHandle,
  ChainHandle,
  JointHandle,
  ColliderDescriptor,
  ColliderHandle,
  World,
} from '@danielsimonjr/physjs-core';
import { coefficients, type BoxSurface } from './box-material';
import { readBoxFilter, projected, type BoxShapeFilter } from './box-filters';
import { restoreContacts, type ContactParts } from './box-contacts';
import type { BoxSubscriptions } from './box-events';
import { jointImage, type BoxJointState } from './box-joint-image';
import {
  boxGravity,
  chainTranslation,
  nativeMass,
  massPose,
  localGeometry,
  type BoxBodyFrame,
} from './box-mass';
import { hasPendingInertia } from './box-inertia';
import { BoxJoints } from './box-joints';
import { addChain, getChainSegments } from './world/chains';
import { boxGeometry, boxPartFilters, boxRegistry, type BoxSensorGeometry } from './box-geometry';
import {
  boxMaterial,
  openBoxFile,
  checkBoxCorners,
  checkBoxWeldSolver,
  checkBoxOrder,
  checkSensorTiming,
  checkSensorMissReplay,
  checkSweepOrder,
  checkBoxContactSubscriptions,
  checkContactCallbacks,
  checkBoxRecycling,
  Payload,
  replayBoxCommands,
  type BoxReplayOptions,
} from './box-recording';
import { setBodyContactRecycling } from './collision/recycle';
import { addBody, isBodyEnabled, refreshDerived, writeMassProperties } from './world/bodies';
import { setBodySolverOptions } from './world/body-solver';
import { addColliders, setCollisionGroups, setColliderEventThresholds } from './world/colliders';
import { createWorld } from './world/create-world';
import { requireSlot } from './world/handles';
import { installAxisLocks } from './world/mobility';

type Source = Uint8Array | ArrayBuffer;
type Registry = ReturnType<typeof boxRegistry>;

// Measured with sizeof and offsetof on the 64-bit, single-precision release builds.
// Neither a matching outer recording version nor an equal struct size suffices.
const layouts = {
  2: {
    magic: 0x32534e42,
    version: 13,
    hash: 0x8ed8d0ce,
    simSize: 96,
    stateSize: 32,
    bodySize: 104,
    shapeSize: 280,
    capacitySize: 24,
    bodyId: 76,
    mass: 52,
    sleep: 60,
    localCenter: 40,
    damping: 76,
    material: 24,
    filter: 96,
    density: 56,
    generation: 272,
    shapeType: 20,
    shapeBounds: 64,
    proxyKey: 88,
  },
  3: {
    magic: 0x33534e42,
    version: 1,
    hash: 0x8d583da6,
    simSize: 220,
    stateSize: 56,
    bodySize: 144,
    shapeSize: 240,
    capacitySize: 20,
    bodyId: 104,
    mass: 60,
    sleep: 52,
    localCenter: 68,
    damping: 200,
    material: 104,
    filter: 160,
    density: 28,
    generation: 200,
    shapeType: 24,
    shapeBounds: 40,
    proxyKey: 20,
  },
};

/** Read snapshot records with the layout for the Box world dimension. */
export class Image extends Payload {
  get layout() {
    return layouts[this.dims];
  }
  get planar() {
    return this.dims === 2;
  }
  atOffset(at: number) {
    const p = new Payload(this.view, this.dims);
    p.at = at;
    return p;
  }
  u16(at: number) {
    return this.view.getUint16(at, true);
  }
  i32(at: number) {
    return this.view.getInt32(at, true);
  }
  count(stride: number, expected?: number) {
    const count = this.int();
    if (
      count < 0 ||
      count > (this.view.byteLength - this.at) / stride ||
      (expected !== undefined && count !== expected)
    )
      throw new RangeError('invalid array count at ' + (this.at - 4));
    return count;
  }
  array(stride: number, expected?: number) {
    const count = this.count(stride, expected);
    const start = this.skip(count * stride);
    return { start, count };
  }
  pool() {
    const size = this.count(1);
    const n = this.count(4);
    const free = new Set<number>();
    for (let i = 0; i < n; i++) {
      const value = this.int();
      if (value < 0 || value >= size || free.has(value)) throw new RangeError('invalid free ID');
      free.add(value);
    }
    return {
      size,
      live: size - n,
      free,
      check(index: number, id: number) {
        if (id !== (free.has(index) ? -1 : index)) throw new RangeError('invalid sparse ID');
        return id !== -1;
      },
    };
  }
}
type Pool = ReturnType<Image['pool']>;

function configuration(r: Image) {
  const layout = r.layout;
  if (
    r.int() !== layout.magic ||
    r.int() !== layout.version ||
    r.int() >>> 0 !== layout.hash ||
    (r.int() & ~1) !== 0
  )
    throw new RangeError('unsupported image version, precision or layout');
  const gravity = r.vec(),
    hitSpeedThreshold = r.number(),
    restitutionThreshold = r.number();
  const restitutionIterations = r.planar ? r.int() : undefined;
  const maxLinearSpeed = r.number(),
    contactSpeed = r.number(),
    contactHertz = r.number(),
    contactDampingRatio = r.number(),
    contactRecycleDistance = r.number();
  const stepIndex = r.id();
  const pendingSplit = r.int();
  const inverseSubstep = r.number();
  r.skip(8 + layout.capacitySize); // Inverse step length, end event buffer, allocator capacities.
  const flags = r.view.getUint8(r.skip(1));
  if (
    flags & ~(r.planar ? 0x1b : 0x0f) ||
    inverseSubstep < 0 ||
    hitSpeedThreshold < 0 ||
    (restitutionIterations ?? 0) < 0 ||
    maxLinearSpeed < 0 ||
    contactSpeed < 0 ||
    contactHertz < 0 ||
    contactDampingRatio < 0
  )
    throw new RangeError('invalid world settings');
  return {
    gravity,
    hitSpeedThreshold,
    restitutionThreshold,
    restitutionIterations,
    maxLinearSpeed,
    contactSpeed,
    contactHertz,
    contactDampingRatio,
    contactRecycleDistance,
    stepIndex,
    pendingSplit,
    inverseSubstep,
    sleeping: !!(flags & 1),
    warmStart: !!(flags & 2),
    continuous: !!(flags & (r.planar ? 8 : 4)),
    speculative: r.planar ? undefined : !!(flags & 8),
    restitutionPropagation: r.planar ? !!(flags & 16) : undefined,
  };
}

function solverSets(r: Image, pool: Pool, bodies: Pool) {
  const { simSize, stateSize } = r.layout;
  const count = r.count(24, pool.size);
  if (count < 3) throw new RangeError('missing solver sets');
  let total = 0;
  const sets = Array.from({ length: count }, (_, index) => {
    const live = pool.check(index, r.int());
    if (!live && index < 3) throw new RangeError('missing default solver set');
    const sims = r.array(simSize);
    total += sims.count;
    const states = r.array(stateSize, index === 2 ? sims.count : 0);
    if (!live && sims.count) throw new RangeError('inactive solver set has bodies');
    const joints = r.array(r.planar ? 252 : 444, live && index !== 2 ? undefined : 0);
    const contacts = r.array(r.planar ? 200 : 4); // Contact simulations or contact indices.
    const islandSlots = r.array(4); // Island indices.
    return { sims, states, joints, contacts, islandSlots };
  });
  if (total !== bodies.live) throw new RangeError('invalid solver body count');
  return sets;
}

function storedId(worldIndex: number, index: number, generation: number) {
  return (BigInt(index + 1) << 32n) | BigInt(worldIndex * 65536 + generation);
}

function bodyState(
  r: Image,
  sets: ReturnType<typeof solverSets>,
  index: number,
  base: number,
  orderedSleep = false
) {
  const l = r.layout;
  const setIndex = r.i32(base + 8),
    local = r.i32(base + 12);
  const set = sets[setIndex];
  if (!set || local < 0 || local >= set.sims.count)
    throw new RangeError('invalid body solver index');
  const sim = set.sims.start + local * l.simSize;
  if (r.i32(sim + l.damping + 12) !== index) throw new RangeError('inconsistent body solver ID');
  const b = r.atOffset(base + l.bodyId + 4);
  const flags = b.int(),
    type = b.bodyType();
  if (flags & ~(r.planar ? 0x1fff : 0x7fff)) throw new RangeError('unknown body flags');
  // Box2D marks a deferred shape insertion in the body flags. Box3D
  // has no dirty-mass bit. In either format the stored response is current.
  const deferred = r.planar && !!(flags & 0x400);
  // Set 1 holds disabled bodies of every type. Only awake set 2 has
  // velocity states. Native island replay also restores sleeping kinematics.
  if (
    setIndex !== 1 &&
    ((type === 'static') !== (setIndex === 0) ||
      (setIndex >= 3 && type !== 'dynamic' && !orderedSleep))
  )
    throw new RangeError('unsupported body solver set');
  const pose = r.atOffset(sim);
  const position = pose.vec(),
    rawRotation = pose.vec();
  if (!r.planar) rawRotation.unshift(pose.number());
  if (Math.abs(Math.hypot(...rawRotation) - 1) > 1e-4) throw new RangeError('invalid rotation');
  const rotation = r.planar ? [Math.atan2(rawRotation[1]!, rawRotation[0]!)] : rawRotation;
  const state = setIndex === 2 ? r.atOffset(set.states.start + local * l.stateSize) : undefined;
  const loads = r.atOffset(sim + l.localCenter);
  const localCenter = loads.vec(),
    force = loads.vec(),
    torque = loads.angular();
  const worldCenter = pose.vec();
  const damping = r.atOffset(sim + l.damping);
  // maxExtent precedes damping in Box2D. The spatial layout also
  // has a separate angular speed limit after the three components.
  let sleepExtent: number[] | undefined;
  if (orderedSleep) {
    const extent = r.atOffset(sim + l.damping - (r.planar ? 4 : 16));
    sleepExtent = r.planar ? [extent.number()] : extent.vec();
    if (sleepExtent.some((x) => x < 0)) throw new RangeError('invalid Box sleep extents');
  }
  const sleep = r.atOffset(base + l.sleep);
  const sleepThreshold = sleep.number(),
    sleepTimer = sleep.number();
  const safetyFactor = r.planar ? sleep.number() : undefined;
  if (safetyFactor !== undefined && safetyFactor < 0) throw new RangeError('invalid safety factor');
  if (sleepThreshold < 0 || sleepTimer < 0)
    throw new RangeError('invalid sleep timer or threshold');
  const massData = r.atOffset(base + l.mass);
  const mass = massData.number();
  const inverseMass = loads.number();
  if (
    type === 'dynamic' &&
    (mass === 0 ? inverseMass !== 0 : Math.abs(mass * inverseMass - 1) > 1e-6)
  )
    throw new RangeError('inconsistent dynamic mass');
  const tensor = Array.from({ length: r.planar ? 1 : 9 }, () => massData.number());
  const { frame, inertia } = nativeMass(localCenter, tensor);
  const centered = massPose(frame, position, rotation);
  if (
    type === 'dynamic' &&
    worldCenter.some(
      (x, i) =>
        Math.abs(x - centered.position[i]!) >
        1e-5 * Math.max(1, Math.abs(x), Math.abs(position[i]!), Math.hypot(...localCenter))
    )
  )
    throw new RangeError('inconsistent off-centre mass in body image');
  const translation = Array.from({ length: r.dims }, (_, i) => !!(flags & (1 << i)));
  const angular = inertia.map((_, i) => !!(flags & (1 << (r.dims + i))));
  const zeroInertia = inertia.every((x) => x === 0);
  const fixed = angular.every(Boolean) && zeroInertia;
  if (type === 'dynamic' && (mass < 0 || (!zeroInertia && inertia.some((x) => !(x > 0)))))
    throw new RangeError('unsupported dynamic mass or inertia');
  const inverseLocal = Array.from({ length: r.planar ? 1 : 9 }, () => loads.number());
  if (type === 'dynamic' && zeroInertia && inverseLocal.some((x) => x !== 0))
    throw new RangeError('inconsistent zero inertia');
  const inverseWorld =
    type === 'dynamic' && !r.planar && !fixed
      ? Array.from({ length: 9 }, () => loads.number())
      : undefined;
  return {
    descriptor: {
      type,
      enabled: setIndex !== 1,
      ...(type === 'dynamic' ? centered : { position, rotation }),
      ...(state && { linearVelocity: state.vec(), angularVelocity: state.angular() }),
      linearDamping: damping.number(),
      angularDamping: damping.number(),
      gravityScale: damping.number(),
    },
    force,
    torque,
    translation,
    angular,
    mass: mass === 0 ? Infinity : mass,
    inertia: zeroInertia ? inertia.map(() => Infinity) : inertia,
    deferred: type === 'dynamic' && (deferred || mass === 0),
    inverseWorld,
    frame: type === 'dynamic' ? frame : undefined,
    fixed,
    canSleep: !!(flags & (r.planar ? 0x800 : 0x2000)),
    sleepThreshold,
    sleepTimer,
    sleepExtent,
    safetyFactor,
    asleep: setIndex >= 3,
    awakeIndex: setIndex === 2 ? local : undefined,
    fastRotation: !!(flags & (r.planar ? 0x80 : 0x400)),
    bullet: !!(flags & (r.planar ? 0x10 : 0x80)),
    recycle: !!(flags & (r.planar ? 0x1000 : 0x4000)),
    firstShape: r.i32(base + 24),
    shapeCount: r.i32(base + 28),
  };
}

interface ChainSegment {
  id: bigint;
  owner: number;
  chain: number;
  a: number[];
  b: number[];
  before: number[];
  after: number[];
  material: ReturnType<typeof boxMaterial>;
  collisionGroups: ReturnType<typeof projected>;
  hitSpeedThreshold?: number;
}

interface SnapshotShape {
  id: bigint;
  owner: number;
  previous: number;
  next: number;
  parts: (ColliderDescriptor & { surface: BoxSurface })[];
  contactParts?: ContactParts;
}

function readShapes(
  r: Image,
  pool: Pool,
  worldIndex: number,
  registry: Registry,
  hitSpeedThreshold: number,
  refine: boolean,
  directed: boolean,
  admission: boolean
) {
  const l = r.layout;
  const proxySlots = new Map<bigint, number>();
  const nativeFilters = new Map<bigint, BoxShapeFilter[]>();
  const explosionScales = new Map<bigint, number>();
  const shapes = new Map<number, SnapshotShape>();
  const sensors = new Map<number, number>();
  const subscriptions = new Map<bigint, BoxSubscriptions>();
  const segments = new Map<number, ChainSegment>();
  const retired = new Map<number, bigint>();
  const count = r.count(l.shapeSize, pool.size);
  for (let i = 0; i < count; i++) {
    const base = r.skip(l.shapeSize);
    const live = pool.check(i, r.i32(base));
    const palette = r.planar ? undefined : r.array(40);
    const kind = r.planar ? r.i32(base + l.shapeType) : r.int();
    if (!live) {
      if (r.planar) retired.set(i, storedId(worldIndex, i, r.u16(base + l.generation)));
      if (!r.planar && (palette!.count || kind !== -1)) throw new RangeError('invalid free shape');
      continue;
    }
    const generation = r.u16(base + l.generation);
    const report = r.atOffset(base + l.generation + 2);
    const sensorEvents = report.flag(),
      contactEvents = report.flag();
    const enableCustomFiltering = report.flag();
    const hits = report.flag(),
      preSolve = report.flag();
    const density = r.atOffset(base + l.density).number();
    if (density < 0) throw new RangeError('negative density');
    const bits = readBoxFilter(r.atOffset(base + l.filter));
    const collisionGroups = projected(bits);
    const sensor = r.i32(base + 16);
    if (sensor < -1 || sensors.has(sensor)) throw new RangeError('invalid sensor index');
    if (sensor !== -1) sensors.set(sensor, i);
    const materials = palette
      ? Array.from({ length: palette.count }, (_, k) =>
          boxMaterial(r.atOffset(palette.start + 40 * k), k)
        )
      : [];
    if (palette && r.i32(base + 144) !== (palette.count || 1))
      throw new RangeError('invalid material count');
    const material = materials[0] ?? boxMaterial(r.atOffset(base + l.material));
    // Snapshot type enums and creation opcodes use different orders.
    const op = (r.planar ? [0x40, 0x41, 0x42, 0x43, 0x44] : [0x41, 0x45, 0x44, 0x42, 0x43, 0x40])[
      kind
    ];
    if (op === undefined || kind !== r.i32(base + l.shapeType))
      throw new RangeError('invalid shape geometry kind');
    const id = storedId(worldIndex, i, generation);
    if ((!r.planar || directed) && r.i32(base + l.proxyKey) >= 0) proxySlots.set(id, base);
    const filter: BoxShapeFilter = {
      ...bits,
      shapeId: id,
      enableCustomFiltering,
      ...(op === 0x45 && { compound: true }),
      ...(refine && !r.planar && op === 0x43 && { meshFace: true as const }),
    };
    subscriptions.set(id, { sensor: sensorEvents, contact: contactEvents, preSolve });
    if (!r.planar) {
      const multiplier = r.atOffset(base + l.density + 4).number();
      if (multiplier !== 1) explosionScales.set(id, multiplier);
    }
    const owner = r.i32(base + 4);
    const chain = r.planar && kind === 4 ? r.i32(base + 160) : -1;
    if (chain !== -1) {
      if (sensor !== -1) throw new RangeError('chain segment marked as a sensor');
      const segment = r.atOffset(base + 128);
      segments.set(i, {
        id,
        owner,
        chain,
        before: segment.vec(),
        a: segment.vec(),
        b: segment.vec(),
        after: segment.vec(),
        material,
        collisionGroups,
        ...(hits && { hitSpeedThreshold }),
      });
    }
    const heightTriangles: number[] | undefined = !r.planar && op === 0x44 ? [] : undefined;
    const order: number[] | undefined = (refine || admission) && op === 0x45 ? [] : undefined;
    const outer: BoxSensorGeometry | undefined =
      admission && op === 0x45 ? { children: [] } : directed && !r.planar ? {} : undefined;
    const geometry =
      chain !== -1
        ? []
        : boxGeometry(
            r.planar ? r.atOffset(base + 128) : r,
            op,
            registry,
            materials,
            true,
            heightTriangles,
            order,
            outer
          );
    nativeFilters.set(id, boxPartFilters(filter, geometry, heightTriangles, order, outer));
    // Native compound children are ordered capsules, hulls, meshes, spheres.
    // Each mesh child has its own triangle numbering, even for shared blobs.
    const contactParts: ContactParts = [];
    if (!r.planar && op >= 0x43) {
      for (const [slot, part] of geometry.entries()) {
        const child =
          op === 0x45 ? (part.surface?.compoundChild?.ordinal ?? contactParts.length) : 0;
        const range = (contactParts[child] ??= {
          first: slot,
          count: 0,
          mesh: part.shape.type === 'triangle',
          ...(heightTriangles && { heightTriangles }),
        });
        range.count++;
      }
    }
    shapes.set(i, {
      ...(contactParts.length && { contactParts }),
      id,
      owner,
      previous: r.i32(base + 8),
      next: r.i32(base + 12),
      parts: geometry.map((part) => ({
        ...material,
        ...part,
        collisionGroups,
        sensor: sensor !== -1,
        ...(hits && { hitSpeedThreshold }),
        density: density || 1,
        contributesMass:
          density > 0 && part.shape.type !== 'triangle' && part.shape.type !== 'segment2d',
      })),
    });
  }
  return {
    shapes,
    sensors,
    segments,
    explosionScales,
    subscriptions,
    nativeFilters,
    proxySlots,
    retired,
  };
}

// Check even the arrays that PhysJS regenerates. A corrupt count must never move the
// cursor into the first command or leave unrecognized data at the end of the image.
function tail(
  r: Image,
  contacts: Pool,
  joints: Pool,
  chains: Pool | undefined,
  islands: Pool,
  sensors: Map<number, number>,
  trackSubscriptions: boolean
) {
  const contactRows: { index: number; base: number; start: number; count: number }[] = [];
  const stride = r.planar ? 64 : 216;
  r.count(stride, contacts.size);
  for (let i = 0; i < contacts.size; i++) {
    const base = r.skip(stride);
    const live = contacts.check(i, r.i32(base + (r.planar ? 52 : 56)));
    const manifolds = r.planar ? { start: 0, count: 1 } : r.array(268, live ? r.i32(base + 80) : 0);
    const flags = r.i32(base + (r.planar ? 56 : 68));
    if (live && (trackSubscriptions || flags & 1))
      contactRows.push({ index: i, base, ...manifolds });
    if (!r.planar && live && flags & 0x400000) r.array(20); // Triangle cache.
  }
  const jointRows = r.array(72, joints.size);
  const chainRows = chains ? readChains(r, chains) : [];
  const visitors: { sensor: number; start: number; count: number }[] = [];
  const sensorCount = r.count(16, sensors.size);
  for (let i = 0; i < sensorCount; i++) {
    const sensor = r.int();
    if (sensors.get(i) !== sensor) throw new RangeError('invalid sensor shape');
    r.array(8); // Transient swept hits.
    r.array(8); // Previous overlap buffer.
    visitors.push({ sensor, ...r.array(8) }); // Current visitors with generations.
  }
  const islandRows = new Map<number, { base: number; start: number; count: number }>();
  r.count(28, islands.size);
  for (let i = 0; i < islands.size; i++) {
    const base = r.skip(16);
    const live = islands.check(i, r.i32(base + 8));
    const entries = r.array(4);
    if (live) islandRows.set(i, { base, ...entries });
    r.array(12);
    r.array(12); // Joint island links.
  }
  const treeOffsets: number[] = [];
  for (let t = 0; t < 3; t++) {
    const start = r.skip(28);
    treeOffsets.push(start);
    const count = r.i32(start + (r.planar ? 0 : 12));
    const capacity = r.i32(start + (r.planar ? 4 : 16));
    const proxies = r.i32(start + (r.planar ? 12 : 24));
    const proxyCapacity = r.planar ? r.i32(start + 16) : capacity;
    if (count < 0 || count > capacity || proxies < 0 || proxies > proxyCapacity)
      throw new RangeError('invalid broadphase tree');
    r.skip(r.planar ? count * 36 + proxyCapacity * 24 : capacity * 48);
  }
  const moved: ReturnType<Image['array']>[] = [];
  let moveQueue: ReturnType<Image['array']> | undefined;
  if (!r.planar) {
    for (let t = 0; t < 3; t++) moved.push(r.array(8)); // Moved proxy bitsets.
    moveQueue = r.array(4);
  }
  const capacity = r.int(),
    count = r.int();
  if (count < 0 || capacity < count || capacity & (capacity - 1))
    throw new RangeError('invalid pair set');
  const pairTable = { start: r.skip(capacity * (r.planar ? 8 : 16)), capacity };
  const contactColors: ReturnType<Image['array']>[] = [];
  const colors: ReturnType<Image['array']>[] = [];
  for (let color = 0; color < 24; color++) {
    if (color !== 23) r.array(8);
    if (r.planar) {
      contactColors.push(r.array(200));
      colors.push(r.array(252));
    } else {
      colors.push(r.array(444));
      r.array(4);
      // Spatial mesh contacts and every overflow contact use scalar specifications.
      contactColors.push(r.array(12));
    }
  }
  if (r.at !== r.view.byteLength) throw new RangeError('unexpected trailing bytes');
  return {
    jointRows,
    colors,
    chainRows,
    moved,
    moveQueue,
    treeOffsets,
    pairTable,
    liveJoints: joints.live,
    islandRows,
    contactRows,
    visitors,
    contactColors,
  };
}

/** Recover broadphase leaves from a Box3D image before replay modifies the shapes. */
function readProxies(
  r: Image,
  slots: Map<bigint, number>,
  shapes: ReadonlyMap<number, { id: bigint }>,
  data: ReturnType<typeof tail>
): BoxProxyState {
  const leaves = new Map<bigint, BoxProxy>();
  for (const [id, base] of slots) {
    const key = r.i32(base + 20),
      type = key & 3,
      order = key >>> 2;
    const bits = data.moved[type];
    if (!bits) throw new RangeError('invalid native proxy type');
    const moved =
      order >>> 6 < bits.count &&
      !!(r.view.getUint8(bits.start + (order >>> 3)) & (1 << (order & 7)));
    const bounds = r.atOffset(base + 64);
    const triple = (): [number, number, number] => [
      bounds.number(),
      bounds.number(),
      bounds.number(),
    ];
    leaves.set(id, {
      moved,
      order,
      margin: r.atOffset(base + 36).number(),
      bounds: { min: triple(), max: triple() },
    });
  }
  // The high 44 bits of each nonempty hash slot are two sorted 22-bit shape indices.
  const pairs = new Map<bigint, Set<bigint>>();
  for (let i = 0; i < data.pairTable.capacity; i++) {
    const at = data.pairTable.start + 16 * i;
    if (!r.i32(at + 8)) continue;
    const key = r.view.getBigUint64(at, true);
    const a = shapes.get(Number(key >> 42n))?.id,
      b = shapes.get(Number((key >> 20n) & 0x3fffffn))?.id;
    if (a === undefined || b === undefined || !leaves.has(a) || !leaves.has(b) || a >= b) continue;
    let saved = pairs.get(a);
    if (!saved) pairs.set(a, (saved = new Set()));
    saved.add(b);
  }
  return { shapes: leaves, pairs };
}

/** Recover oldest-first pair order from the two contact lists. Each
 * endpoint points to its older neighbor. Reused slots alone cannot
 * recover the free stack when a body loses all its contacts at once. */
function byAge(
  r: Image,
  rows: { index: number; base: number }[],
  pairs: BoxContactState['pairs'],
  world: World,
  bodySlots: ReadonlyMap<number, BodyHandle>
) {
  const edges = new Map(
    rows.map(({ index, base }, i) => [index, { at: base + (r.planar ? 0 : 12), i }])
  );
  const after = rows.map(() => [] as number[]);
  const pending = new Uint8Array(rows.length);
  const ready: number[] = [];
  for (const { at, i } of edges.values()) {
    for (const side of [0, 1]) {
      const edge = at + 12 * side;
      for (const delta of [4, 8]) {
        const link = r.i32(edge + delta);
        if (link === -1) continue;
        const neighbor = edges.get(link >> 1);
        if (!neighbor) throw new RangeError('invalid contact link');
        const other = neighbor.at + 12 * (link & 1);
        if (r.i32(other) !== r.i32(edge) || r.i32(other + 12 - delta) !== 2 * rows[i]!.index + side)
          throw new RangeError('invalid contact list');
        if (delta === 8) {
          after[neighbor.i]!.push(i);
          pending[i]!++;
        }
      }
    }
    if (!pending[i]) ready.push(i);
  }
  const sorted = [];
  for (const i of ready) {
    const { colliderA, colliderB } = pairs[i]!;
    // Body edge zero names the original first endpoint. The PhysJS pair
    // itself remains sorted for the solver, including across slot reuse.
    const reversed =
      !r.planar &&
      bodySlots.get(r.i32(rows[i]!.base + 12)) === world.colliders.byHandle.get(colliderB)!.body;
    sorted.push({
      colliderA,
      colliderB,
      slot: rows[i]!.index,
      ...(reversed && { reversed: true as const }),
    });
    for (const j of after[i]!) if (--pending[j]! === 0) ready.push(j);
  }
  if (sorted.length !== rows.length) throw new RangeError('cyclic contact list');
  return sorted;
}

// The planar image stores padded bounds in a parallel array, while the
// spatial image stores them on each shape. One proxy per compound child.
function contactBounds(
  r: Image,
  world: World,
  planarBounds: number | undefined,
  spatial: BoxProxyState | undefined,
  ids: ReadonlyMap<number, { id: bigint; contactParts?: ContactParts }>,
  parts: ReadonlyMap<bigint, ColliderHandle[]>
) {
  const bounds = new Map<ColliderHandle, Aabb>();
  for (const [slot, shape] of ids) {
    const handles = parts.get(shape.id)!;
    const c = world.colliders.byHandle.get(handles[0]!)!;
    if (c.sensor || !isBodyEnabled(world, c.body)) continue;
    if (planarBounds !== undefined) {
      const box = r.atOffset(planarBounds + slot * 16);
      bounds.set(handles[0]!, {
        min: [box.number(), box.number(), 0],
        max: [box.number(), box.number(), 0],
      });
    } else {
      const box = spatial?.shapes.get(shape.id)?.bounds;
      if (!box) continue;
      if (shape.contactParts && shape.contactParts.length > 1) {
        for (const child of shape.contactParts) {
          const childBounds = compoundEventBounds(
            world,
            handles.slice(child.first, child.first + child.count)
          );
          bounds.set(handles[child.first]!, childBounds);
        }
      } else bounds.set(handles[0]!, box);
    }
  }
  return bounds;
}

function attachBody(
  world: World,
  handle: BodyHandle,
  index: number,
  body: ReturnType<typeof bodyState>,
  pending: Set<ColliderHandle>,
  shapes: Map<number, SnapshotShape>,
  parts: Map<bigint, ColliderHandle[]>,
  surfaces: Map<ColliderHandle, BoxSurface>,
  bodyShapes?: Map<BodyHandle, readonly bigint[]>,
  deferLocks = false
) {
  const ordered: SnapshotShape[] = [];
  let key = body.firstShape,
    previous = -1;
  while (key !== -1) {
    const shape = shapes.get(key);
    if (!shape || shape.owner !== index || shape.previous !== previous)
      throw new RangeError('invalid body shape list');
    shapes.delete(key);
    ordered.push(shape);
    previous = key;
    key = shape.next;
  }
  if (ordered.length !== body.shapeCount) throw new RangeError('invalid body shape count');
  // Native lists are newest first. Attach the complete compound in one operation so
  // individually offset shapes can have a centred combined mass.
  if (ordered.length > 1)
    bodyShapes?.set(
      handle,
      ordered.map((item) => item.id)
    );
  ordered.reverse();
  const descriptors = ordered
    .flatMap((s) => s.parts)
    .map(({ surface: _, ...d }) => localGeometry(body.frame, world.dims, d));
  // Recentring a rounded polygon can add a tiny residual to a nominally zero
  // offset. Use the measured native centre for a single centred solid.
  const solids = descriptors.filter((d) => d.contributesMass);
  const solid = solids[0];
  if (
    body.descriptor.type === 'dynamic' &&
    solids.length === 1 &&
    solid?.offset &&
    Math.hypot(...Array.from(solid.offset)) <= 1e-6
  )
    descriptors[descriptors.indexOf(solid)] = { ...solid, offset: Array(world.dims).fill(0) };
  function defer() {
    const handles = addColliders(
      world,
      handle,
      descriptors.map((d) => ({ ...d, contributesMass: false }))
    );
    handles.forEach((h, i) => {
      if (descriptors[i]!.contributesMass) pending.add(h);
    });
    return handles;
  }
  let handles: ColliderHandle[];
  if (body.deferred) handles = defer();
  else {
    try {
      handles = addColliders(world, handle, descriptors);
    } catch (error) {
      // Native overrides and float-rounding can both move the measured centre
      // away from the exact geometric centroid. Honour the stored mass until
      // the next explicit or automatic recomputation.
      if (!(error instanceof RangeError) || !/^compound (centre of mass|axes)/.test(error.message))
        throw error;
      handles = defer();
    }
  }
  let start = 0;
  for (const item of ordered) {
    if (item.parts.length) parts.set(item.id, handles.slice(start, start + item.parts.length));
    for (const [i, part] of item.parts.entries()) surfaces.set(handles[start + i]!, part.surface);
    start += item.parts.length;
  }
  if (!body.recycle) setBodyContactRecycling(world, handle, false);
  if (body.descriptor.type !== 'dynamic') {
    if (body.angular.some(Boolean) || body.translation.some(Boolean))
      installAxisLocks(
        world,
        handle,
        { translation: body.translation, rotation: body.angular },
        deferLocks
      );
    return;
  }
  const slot = requireSlot(world.bodies, handle);
  const fields = world.bodies.fields;
  // Native mass can include explicit overrides and rounded geometry corrections.
  // A fully locked Box body stores zero inertia. Keep the geometric inertia so
  // that a later unlock can still rotate it.
  const inertia = body.fixed
    ? Array.from(fields.inertia.subarray(slot * 3, slot * 3 + 3))
    : world.dims === 2
      ? [Infinity, Infinity, body.inertia[0]!]
      : body.inertia;
  writeMassProperties(world, slot, body.mass, inertia);
  refreshDerived(world, slot);
  setBodySolverOptions(world, handle, {
    canSleep: body.canSleep,
    sleepLinearSpeed: body.sleepThreshold,
    sleepAngularSpeed: body.sleepThreshold,
    ccdEnabled: body.bullet,
  });
  if (body.angular.some(Boolean) || body.translation.some(Boolean))
    installAxisLocks(
      world,
      handle,
      { translation: body.translation, rotation: body.angular },
      deferLocks
    );
  fields.force.set(body.force, slot * 3);
  fields.torque.set(body.torque, slot * 3 + (world.dims === 2 ? 2 : 0));
}

// Cross-check both directions of the intrusive per-body lists. A corrupt
// handle must not silently transfer a valid joint or chain to another body.
function checkLinks(
  r: Image,
  bodies: Map<number, BodyHandle>,
  start: number,
  data: ReturnType<typeof tail>,
  attachments?: Map<BodyHandle, number[]>
) {
  const chains = new Map(data.chainRows.map((row) => [row.index, row]));
  const { jointRows } = data;
  let seen = 0;
  for (const i of bodies.keys()) {
    const body = start + i * r.layout.bodySize;
    for (let chain = r.i32(body + 32); chain !== -1;) {
      const row = chains.get(chain);
      if (!row || row.owner !== i) throw new RangeError('invalid body chain list');
      chains.delete(chain);
      chain = row.next;
    }
    const order = attachments ? ([] as number[]) : undefined;
    let key = r.i32(body + 36),
      prior = -1,
      count = 0;
    while (key !== -1) {
      const joint = key >>> 1,
        base = jointRows.start + joint * 72;
      const edge = base + 20 + 12 * (key & 1);
      if (
        joint >= jointRows.count ||
        r.i32(base + 44) !== joint ||
        r.i32(edge) !== i ||
        r.i32(edge + 4) !== prior
      )
        throw new RangeError('invalid body joint list');
      order?.push(joint);
      prior = key;
      key = r.i32(edge + 8);
      count++;
    }
    if (count !== r.i32(body + 40)) throw new RangeError('invalid attached joint count');
    // Slot reuse can put a newer attachment in a lower numbered slot.
    if (order?.some((id, n) => n > 0 && id > order[n - 1]!))
      attachments!.set(bodies.get(i)!, order);
    seen += count;
  }
  if (chains.size || seen !== 2 * data.liveJoints) throw new RangeError('unclaimed chain or joint');
}

/** Rejoin the sparse joint table with the appropriate simulation array. Sleeping,
 * static and disabled joints live in solver sets, awake joints in graph colors. */
function restoreJoints(
  r: Image,
  world: World,
  frames: ReadonlyMap<BodyHandle, BoxBodyFrame>,
  worldIndex: number,
  bodies: Map<number, BodyHandle>,
  pool: Pool,
  sets: ReturnType<typeof solverSets>,
  data: ReturnType<typeof tail>,
  inverseSubstep?: number,
  graphColors?: Map<string, number>,
  overflowJoints?: JointHandle[],
  reportJointReactions = false
) {
  const { jointRows, colors } = data;
  const total =
    sets.reduce((n, s) => n + s.joints.count, 0) + colors.reduce((n, c) => n + c.count, 0);
  if (total !== pool.live) throw new RangeError('inconsistent initial joint count');
  const jointState = new Map<bigint, BoxJointState>();
  for (let i = 0; i < jointRows.count; i++) {
    const row = jointRows.start + 72 * i;
    if (!pool.check(i, r.i32(row + 44))) continue;
    const set = r.i32(row + 8),
      color = r.i32(row + 12),
      local = r.i32(row + 16);
    const sims = set === 2 ? colors[color] : color === -1 ? sets[set]?.joints : undefined;
    if (!sims || local < 0 || local >= sims.count)
      throw new RangeError('invalid joint solver index');
    const sim = sims.start + local * (r.planar ? 252 : 444);
    const a = r.i32(row + 20),
      b = r.i32(row + 32);
    const bodyA = bodies.get(a),
      bodyB = bodies.get(b);
    if (
      bodyA === undefined ||
      bodyB === undefined ||
      a === b ||
      r.i32(sim) !== i ||
      r.i32(sim + 4) !== a ||
      r.i32(sim + 8) !== b ||
      r.i32(sim + 12) !== r.i32(row + 60)
    )
      throw new RangeError('inconsistent joint or body IDs');
    const disabled = !isBodyEnabled(world, bodyA) || !isBodyEnabled(world, bodyB);
    if ((set === 1) !== disabled) throw new RangeError('inconsistent disabled joint set');
    const id = storedId(worldIndex, i, r.u16(row + 64));
    const handle = (world.joints.next + jointState.size) as JointHandle;
    if (set === 2) graphColors?.set('j' + handle, color);
    if (set === 2 && color === overflow && overflowJoints) overflowJoints[local] = handle;
    jointState.set(id, {
      handle,
      bodyA,
      bodyB,
      collideConnected: r.atOffset(row + 66).flag(),
      ...jointImage(
        r.view,
        sim,
        r.dims,
        inverseSubstep !== undefined,
        graphColors !== undefined,
        reportJointReactions
      ),
    });
  }
  const bindings = new BoxJoints(world, frames, false, reportJointReactions);
  bindings.restore(jointState, true, inverseSubstep, graphColors !== undefined);
  if (reportJointReactions) {
    bindings.sampleReactions(inverseSubstep ?? 0);
    for (const [id, state] of bindings.checkpoint()) {
      jointState.set(id, { ...jointState.get(id)!, nativeReaction: state.nativeReaction! });
    }
  }
  return { joints: bindings.handles, jointState };
}

interface ChainRow {
  index: number;
  owner: number;
  next: number;
  generation: number;
  segments: number[];
}
function readChains(r: Image, pool: Pool) {
  const rows: ChainRow[] = [];
  r.count(18, pool.size);
  for (let i = 0; i < pool.size; i++) {
    const row = r.skip(18);
    if (!pool.check(i, r.i32(row))) continue;
    const count = r.i32(row + 12);
    if (count < 1 || count > (r.view.byteLength - r.at) / 4)
      throw new RangeError('invalid chain segment count');
    const segments = Array.from({ length: count }, () => r.int());
    rows.push({
      index: i,
      owner: r.i32(row + 4),
      next: r.i32(row + 8),
      generation: r.u16(row + 16),
      segments,
    });
  }
  return rows;
}

/** A native chain stores a list of shape indices. Endpoints and ghost neighbours
 * are recoverable from those segment shapes even though no loop bit is stored. */
function restoreChains(
  world: World,
  worldIndex: number,
  frames: ReadonlyMap<BodyHandle, BoxBodyFrame>,
  bodies: Map<number, BodyHandle>,
  rows: ChainRow[],
  segments: Map<number, ChainSegment>,
  shapeParts: Map<bigint, ColliderHandle[]>,
  surfaces: Map<ColliderHandle, BoxSurface>,
  cornerPolicy?: BoxReplayOptions['cornerPolicy']
) {
  const bindings = new Map<bigint, ChainHandle>();
  const same = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1];
  for (const row of rows) {
    const owner = bodies.get(row.owner);
    if (owner === undefined) throw new RangeError('invalid chain body');
    const list = row.segments.map((index) => {
      const segment = segments.get(index);
      if (!segment || segment.chain !== row.index || segment.owner !== row.owner)
        throw new RangeError('invalid chain segment ownership');
      segments.delete(index);
      return segment;
    });
    const first = list[0]!,
      last = list[list.length - 1]!;
    const closed = same(first.a, last.b);
    const vertices = list.map((s) => s.a);
    if (!closed) vertices.push(last.b);
    for (const [i, s] of list.entries()) {
      const prev = list[i - 1] ?? (closed ? last : undefined);
      const next = list[i + 1] ?? (closed ? first : undefined);
      if (
        (prev && (!same(prev.b, s.a) || !same(prev.a, s.before))) ||
        (next && !same(next.b, s.after))
      )
        throw new RangeError('inconsistent chain vertices or ghosts');
    }
    const local = chainTranslation(frames.get(owner));
    const chain = addChain(world, owner, vertices.map(local), {
      closed,
      ...(!closed && { ghostBefore: local(first.before), ghostAfter: local(last.after) }),
      ...(cornerPolicy !== undefined && { cornerPolicy }),
      materials: list.map((s) => coefficients(s.material)),
      collisionGroups: first.collisionGroups,
    });
    const handles = getChainSegments(world, chain);
    for (const [i, s] of list.entries()) {
      const handle = handles[i]!;
      if (
        s.collisionGroups.membership !== first.collisionGroups.membership ||
        s.collisionGroups.filter !== first.collisionGroups.filter
      )
        setCollisionGroups(world, handle, s.collisionGroups);
      if (s.hitSpeedThreshold !== undefined)
        setColliderEventThresholds(world, handle, { hitSpeedThreshold: s.hitSpeedThreshold });
      shapeParts.set(s.id, [handle]);
      surfaces.set(handle, s.material.surface);
    }
    bindings.set(storedId(worldIndex, row.index, row.generation), chain);
  }
  if (segments.size) throw new RangeError('unclaimed chain segments');
  return bindings;
}

function readIslands(
  r: Image,
  data: ReturnType<typeof tail>,
  sets: ReturnType<typeof solverSets>,
  pool: Pool,
  bodies: ReadonlyMap<number, BodyHandle>,
  kinematics: BoxIslandState['kinematics'],
  statics: BoxIslandState['kinematics'],
  islandPool: Pool,
  pending: number
): BoxIslandState {
  const islands: BodyHandle[][] = [];
  const sleeping = new Map<number, BodyHandle[]>();
  function bound(index: number) {
    const b = bodies.get(index);
    if (b === undefined) throw new RangeError('invalid island body');
    return b;
  }
  const ids = new Map<BodyHandle, number>();
  const dirty: number[] = [];
  function assign(group: BodyHandle[], set: number, index: number) {
    const table = sets[set]!.islandSlots;
    if (!group.length || index >= table.count) throw new RangeError('invalid island slot');
    const key = r.i32(table.start + 4 * index);
    const row = data.islandRows.get(key);
    if (
      !row ||
      r.i32(row.base) !== set ||
      r.i32(row.base + 4) !== index ||
      row.count !== group.length
    )
      throw new RangeError('invalid island metadata');
    const removed = r.i32(row.base + 12);
    if (removed < 0) throw new RangeError('invalid island removals');
    if (removed) dirty.push(key);
    ids.set(group[0]!, key);
    return group;
  }
  const slots = sets[2]!.islandSlots;
  for (let i = 0; i < slots.count; i++) {
    const item = data.islandRows.get(r.i32(slots.start + 4 * i));
    if (!item || r.i32(item.base) !== 2 || r.i32(item.base + 4) !== i)
      throw new RangeError('invalid awake island slot');
    islands.push(
      assign(
        Array.from({ length: item.count }, (_, j) => bound(r.i32(item.start + 4 * j))),
        2,
        i
      )
    );
  }
  for (let i = 3; i < sets.length; i++) {
    if (pool.free.has(i)) continue;
    const sims = sets[i]!.sims;
    sleeping.set(
      i,
      assign(
        Array.from({ length: sims.count }, (_, j) =>
          bound(r.i32(sims.start + j * r.layout.simSize + r.layout.damping + 12))
        ),
        i,
        0
      )
    );
  }
  if (ids.size !== islandPool.live || (pending !== -1 && !dirty.includes(pending)))
    throw new RangeError('invalid island bindings');
  return {
    islands,
    sleeping,
    kinematics,
    statics,
    free: [...pool.free],
    topology: { slots: ids, free: [...islandPool.free], dirty, ...(pending !== -1 && { pending }) },
  };
}

function restore(
  r: Image,
  worldIndex: number,
  registry: Registry,
  integrator?: World['integrator'],
  cornerPolicy?: BoxReplayOptions['cornerPolicy'],
  contactSubscriptions?: BoxReplayOptions['contactSubscriptions'],
  weldSolver?: BoxReplayOptions['weldSolver'],
  constraintOrder?: BoxReplayOptions['constraintOrder'],
  sensorTiming?: BoxReplayOptions['sensorTiming'],
  sweepOrder?: BoxReplayOptions['sweepOrder'],
  sleepOrder?: BoxReplayOptions['sleepOrder'],
  reportJointReactions = false,
  reportContactEvents = false,
  refine = false,
  directed = false,
  sweepCallbacks = false,
  historicalMisses = false,
  admission = false,
  recycling = false,
  deferLocks = false,
  proxyTraversal = false
) {
  const { pendingSplit, ...config } = configuration(r);
  const bodyPool = r.pool(),
    shapePool = r.pool(),
    chainPool = r.planar ? r.pool() : undefined;
  const contactPool = r.pool(),
    jointPool = r.pool(),
    islandPool = r.pool(),
    setPool = r.pool();
  const sets = solverSets(r, setPool, bodyPool);
  const rows = r.array(r.layout.bodySize, bodyPool.size);
  const {
    shapes,
    sensors,
    segments,
    explosionScales,
    subscriptions,
    nativeFilters,
    proxySlots,
    retired,
  } = readShapes(
    r,
    shapePool,
    worldIndex,
    registry,
    config.hitSpeedThreshold,
    refine,
    directed || sweepCallbacks,
    admission
  );
  const planarBounds = r.planar ? r.array(16, shapePool.size).start : undefined;
  const wakeList = r.planar && sleepOrder === 'box' && constraintOrder !== 'box';
  const trackSubscriptions =
    wakeList || contactSubscriptions === 'creation' || constraintOrder === 'box';
  const data = tail(r, contactPool, jointPool, chainPool, islandPool, sensors, trackSubscriptions);
  const shapeIds = new Map(
    [...shapes].map(
      ([i, { id, owner, contactParts }]) =>
        [i, { id, owner, ...(contactParts && { contactParts }) }] as const
    )
  );

  const { gravity, sleeping, warmStart, restitutionThreshold, contactRecycleDistance } = config;
  const world = createWorld({
    dims: r.dims,
    ...(integrator !== undefined && { integrator }),
    gravity,
    solver: {
      sleeping,
      warmStart,
      restitutionThreshold,
      contactRecycleDistance,
      recycleContacts: contactRecycleDistance > 0,
    },
  });
  const bodies = new Map<bigint, BodyHandle>();
  const bodyFrames = new Map<BodyHandle, BoxBodyFrame>();
  const pendingMass = new Set<ColliderHandle>();
  const inactiveGravityScales = new Map<BodyHandle, number>();
  const pendingWorldInertia = new Map<BodyHandle, readonly number[]>();
  const fastRotation = new Set<bigint>();
  const safetyFactors = new Map<bigint, number>();
  const bodySlots = new Map<number, BodyHandle>();
  const extents = new Map<BodyHandle, readonly number[]>();
  const sleepStates: { slot: number; timer: number; asleep: boolean }[] = [];
  const shapeParts = new Map<bigint, ColliderHandle[]>();
  const orderedSweeps = sensorTiming === 'box' || sweepOrder === 'box' || sleepOrder === 'box';
  const kinematics = new Map<BodyHandle, { canSleep: boolean; threshold: number }>();
  const statics = new Map<BodyHandle, { canSleep: boolean; threshold: number }>();
  const admissionOrder = admission && !r.planar;
  const awakeBodies =
    orderedSweeps || admissionOrder ? new Array<BodyHandle>(sets[2]!.sims.count) : undefined;
  const bodyShapes =
    orderedSweeps || proxyTraversal || r.planar
      ? new Map<BodyHandle, readonly bigint[]>()
      : undefined;
  const surfaces = new Map<ColliderHandle, BoxSurface>();
  for (let i = 0; i < rows.count; i++) {
    const base = rows.start + i * r.layout.bodySize;
    const idAt = base + r.layout.bodyId;
    if (!bodyPool.check(i, r.i32(idAt))) continue;
    const body = bodyState(r, sets, i, base, sleepOrder === 'box');
    const handle = addBody(world, body.descriptor);
    bodySlots.set(i, handle);
    if (body.sleepExtent) extents.set(handle, body.sleepExtent);
    if (awakeBodies && body.awakeIndex !== undefined) awakeBodies[body.awakeIndex] = handle;
    const kinematic = sleepOrder === 'box' && body.descriptor.type === 'kinematic-velocity';
    if (sleepOrder === 'box' && body.descriptor.type === 'static')
      statics.set(handle, { canSleep: body.canSleep, threshold: body.sleepThreshold });
    if (kinematic)
      kinematics.set(handle, { canSleep: body.canSleep, threshold: body.sleepThreshold });
    if (body.descriptor.type === 'dynamic' || sleepOrder === 'box')
      sleepStates.push({
        slot: requireSlot(world.bodies, handle),
        timer: body.sleepTimer,
        asleep: body.asleep,
      });
    const id = storedId(worldIndex, i, r.u16(idAt + 12));
    bodies.set(id, handle);
    if (body.fastRotation) fastRotation.add(id);
    if (body.safetyFactor !== undefined) safetyFactors.set(id, body.safetyFactor);
    if (body.frame) bodyFrames.set(handle, body.frame);
    attachBody(
      world,
      handle,
      i,
      body,
      pendingMass,
      shapes,
      shapeParts,
      surfaces,
      bodyShapes,
      deferLocks
    );
    boxGravity(world, handle, inactiveGravityScales);
    if (body.inverseWorld && hasPendingInertia(world, handle, body.inverseWorld))
      pendingWorldInertia.set(handle, body.inverseWorld);
  }
  if (shapes.size) throw new RangeError('orphaned shape');
  const chains = restoreChains(
    world,
    worldIndex,
    bodyFrames,
    bodySlots,
    data.chainRows,
    segments,
    shapeParts,
    surfaces,
    cornerPolicy
  );
  const shapeFilters = new Map<ColliderHandle, BoxShapeFilter>();
  for (const [id, handles] of shapeParts)
    for (const [i, h] of handles.entries()) shapeFilters.set(h, nativeFilters.get(id)![i]!);
  const graphColors = constraintOrder === 'box' ? new Map<string, number>() : undefined;
  const attachments = graphColors ? new Map<BodyHandle, number[]>() : undefined;
  checkLinks(r, bodySlots, rows.start, data, attachments);
  const overflowJoints: JointHandle[] = [];
  const jointData = restoreJoints(
    r,
    world,
    bodyFrames,
    worldIndex,
    bodySlots,
    jointPool,
    sets,
    data,
    weldSolver === 'box' || graphColors ? config.inverseSubstep : undefined,
    graphColors,
    overflowJoints,
    reportJointReactions
  );
  const meshPairs = new Map<string, readonly [ColliderHandle, ColliderHandle]>();
  const overflowContacts: string[] = [];
  const pairs = restoreContacts(
    r,
    world,
    shapeIds,
    shapeParts,
    sets,
    data,
    config.inverseSubstep,
    shapePool.size,
    bodyFrames,
    trackSubscriptions,
    graphColors,
    meshPairs,
    overflowContacts,
    reportContactEvents,
    recycling,
    admission
  );
  if (graphColors)
    world.solver[r.planar ? 'box2D' : 'box3D'] = {
      step: world.steps,
      colors: graphColors,
      joints: new Map(),
    };
  let proxyState = r.planar ? undefined : readProxies(r, proxySlots, shapeIds, data);
  const planar =
    r.planar && (admission || orderedSweeps)
      ? readPlanarDiscovery(r, data.treeOffsets, shapeIds, shapeParts)
      : undefined;
  // Contact rows are in pool-slot order. Native WakeTouching starts at
  // the head of a body's list, so recover allocation age from its links.
  if (wakeList && pairs.length) {
    const byKey = new Map(pairs.map((p) => [pairKey(p), p]));
    const sorted = byAge(r, data.contactRows, pairs, world, bodySlots);
    for (const [i, pair] of sorted.entries()) pairs[i] = byKey.get(pairKey(pair))!;
  }
  const contactState: BoxContactState | undefined = trackSubscriptions
    ? {
        pairs,
        bounds: contactBounds(r, world, planarBounds, proxyState, shapeIds, shapeParts),
        ...(admissionOrder && { awakeBodies: awakeBodies! }),
        ...(recycling && { contactRecycling: 'box' as const }),
      }
    : undefined;
  const discovery =
    (world.solver.box3D || orderedSweeps || proxyTraversal) && data.moveQueue
      ? readDiscovery(
          r,
          data.treeOffsets,
          data.moveQueue,
          proxySlots,
          shapeParts,
          proxyState!,
          admission || directed || proxyTraversal ? shapeFilters : undefined
        )
      : undefined;
  if (proxyTraversal && proxyState && discovery)
    proxyState = { ...proxyState, traversal: { dims: 3, discovery, bodyShapes: bodyShapes! } };
  if (world.solver.box3D && discovery) world.solver.box3D.discovery = discovery;
  // A populated image may contain newly inserted solids that still
  // need filtering, as well as stationary pairs vetoed before recording.
  const filterMoves =
    admission && contactState
      ? (
          discovery?.moves ??
          planar!.trees.flatMap((t) =>
            Array.from(t.nodes.values()).flatMap((n) =>
              n.enlarged && n.collider !== undefined ? [n.collider] : []
            )
          )
        ).filter((h) => contactState.bounds.has(h))
      : undefined;
  const shapeSlots = r.planar
    ? initialShapeSlots(
        worldIndex,
        [...shapePool.free].map((i) => retired.get(i)!),
        shapeParts,
        chains,
        bodyShapes!
      )
    : undefined;
  // The speculative box stored next to the tree's larger proxy may instead
  // be the unexpanded endpoint of a fast body in the preceding native step.
  const launchBounds = new Map<ColliderHandle, Aabb>();
  if (sweepCallbacks)
    for (const [id, base] of proxySlots) {
      if ((r.i32(base + r.layout.proxyKey) & 3) !== 2) continue;
      const b = r.atOffset(base + r.layout.shapeBounds);
      const triple = (): [number, number, number] => [
        b.number(),
        b.number(),
        r.planar ? 0 : b.number(),
      ];
      const min = triple(),
        max = triple();
      if (min.some((x, k) => x > max[k]!)) throw new RangeError('invalid Box sweep launch bounds');
      launchBounds.set(shapeParts.get(id)![0]!, { min, max });
    }
  const sweepState: BoxSweepState | undefined = orderedSweeps
    ? {
        dims: r.dims,
        ...(sleepOrder === 'box' && {
          sleep: {
            ...(wakeList &&
              contactState &&
              contactSubscriptions !== 'creation' && { wakeContacts: contactState }),
            extents,
            ...readIslands(
              r,
              data,
              sets,
              setPool,
              bodySlots,
              kinematics,
              statics,
              islandPool,
              pendingSplit
            ),
          },
        }),
        bodyShapes: bodyShapes!,
        ...(launchBounds.size && { launchBounds }),
        ...(shapeSlots && { shapeSlots }),
        bodies: new Map(bodies),
        awakeBodies: awakeBodies!,
        safetyFactors: new Map(safetyFactors),
        fastRotation: new Set(fastRotation),
        discovery: discovery ?? planar!,
      }
    : undefined;
  let sensorState: BoxSensorState | undefined;
  if (sensorTiming === 'box') {
    const visitors = new Map<bigint, bigint[]>();
    for (const { sensor, start, count } of data.visitors) {
      const id = shapeIds.get(sensor)!.id;
      // Keep recycled generations even if they no longer map to a live
      // collider. The native queue can still report an exit for that ID.
      const list = [];
      for (let i = 0; i < count; i++) {
        const at = start + 8 * i;
        const key = storedId(worldIndex, r.i32(at), r.u16(at + 4));
        if (i && key <= list[i - 1]!) throw new RangeError('unordered sensor visitors');
        list.push(key);
      }
      visitors.set(id, list);
    }
    sensorState = {
      ...sweepState!,
      visitors,
      ...(historicalMisses && { sensorMissReplay: 'box3d-0.1.0' as const }),
    };
  }
  const graph = world.solver.box2D ?? world.solver.box3D;
  if (graph && overflowContacts.length) graph.overflowContacts = overflowContacts;
  if (graph && overflowJoints.length) graph.overflowJoints = overflowJoints;
  if (graph && attachments?.size) {
    const ids = new Map<number, JointHandle>();
    for (const [key, h] of jointData.joints) ids.set(Number(key >> 32n) - 1, h);
    graph.attachments = new Map(
      [...attachments].map(([body, slots]) => [body, slots.map((slot) => ids.get(slot)!)])
    );
  }
  if (contactState && graph)
    graph.allocated = {
      bounds: structuredClone(contactState.bounds),
      ...(contactPool.free.size && { free: [...contactPool.free] }),
      pairs: byAge(r, data.contactRows, contactState.pairs, world, bodySlots),
    };
  if (meshPairs.size && world.solver.box3D) world.solver.box3D.meshPairs = meshPairs;
  // Geometry edits, especially chain insertion, can wake neighbouring bodies.
  // Apply the original sleep state once all topology has been installed.
  for (const { slot, timer, asleep } of sleepStates) {
    world.bodies.fields.sleepTimer[slot] = timer;
    world.bodies.fields.asleep[slot] = Number(asleep);
  }
  return {
    world,
    bodies,
    chains,
    ...(cornerPolicy !== undefined && { cornerPolicy }),
    ...jointData,
    ...(weldSolver !== undefined && { weldSolver }),
    ...(constraintOrder !== undefined && { constraintOrder }),
    bodyFrames,
    pendingMass,
    inactiveGravityScales,
    pendingWorldInertia,
    shapeFilters,
    shapeParts,
    ...(shapeSlots && { shapeSlots }),
    surfaces,
    ...(proxyState && { proxyState }),
    ...(sleepOrder === 'box' && { sleepOrder: 'box' as const }),
    ...(sensorState && { sensorState, sensorTiming: 'box' as const }),
    ...(!sensorState && sweepState && { sweepState, sweepOrder: 'box' as const }),
    ...(contactSubscriptions === 'creation' &&
      contactState && {
        contactState: filterMoves
          ? { ...contactState, filterFrame: 0, ...(filterMoves.length && { filterMoves }) }
          : contactState,
        contactSubscriptions: 'creation' as const,
      }),
    shapes: new Map([...shapeParts].map(([key, value]) => [key, value[0]!] as const)),
    explosionScales,
    subscriptions,
    fastRotation,
    safetyFactors,
    continuous: config.continuous,
    hitSpeedThreshold: config.hitSpeedThreshold,
    config,
  };
}

/** Import the initial image of a trusted B2RC 3.13 or B3RC 2.2 recording.
 * Time and step count start at zero. config.stepIndex records the native counter.
 * Pass the result as options to replayBoxCommands to reuse all native bindings. */
export function decodeBoxSnapshot(
  source: Source,
  options: Pick<
    BoxReplayOptions,
    | 'cornerPolicy'
    | 'contactSubscriptions'
    | 'contactCallbacks'
    | 'contactRecycling'
    | 'weldSolver'
    | 'constraintOrder'
    | 'motionLockTiming'
    | 'wheelReplay'
    | 'distanceReplay'
    | 'reportJointReactions'
    | 'reportHitEvents'
    | 'reportContactEvents'
    | 'pairDiscovery'
    | 'sensorTiming'
    | 'sensorCallbacks'
    | 'sensorMissReplay'
    | 'sweepOrder'
    | 'sweepCallbacks'
    | 'toiRefinement'
    | 'sleepOrder'
  > & {
    readonly integrator?: World['integrator'];
  } = {}
) {
  const { data, begin, end, dims, snapshotBytes } = openBoxFile(source);
  checkBoxCorners(options.cornerPolicy);
  checkBoxWeldSolver(options.weldSolver);
  if (
    checkBoxOrder(options, dims) &&
    options.integrator !== undefined &&
    options.integrator !== 'semi-implicit-euler'
  )
    throw new RangeError('Box rotation integration requires semi-implicit Euler');
  checkBoxContactSubscriptions(options.contactSubscriptions);
  const admission = checkContactCallbacks(options);
  const recycling = checkBoxRecycling(options);
  checkSensorTiming(options.sensorTiming, options.sensorCallbacks);
  const historicalMisses = checkSensorMissReplay(options, dims);
  checkSweepOrder(options);
  if (data.getUint8(dims === 2 ? 17 : 8) !== 8 || snapshotBytes < 16)
    throw new RangeError('expected a 64-bit Box snapshot');
  // The snapshot lacks a world slot. Both formats start with a StateHash record
  // containing the packed world ID, with a one-based slot in its upper half.
  if (end - begin < 16 || data.getUint32(begin, true) !== 0x0cf1)
    throw new RangeError('missing initial Box state hash');
  const worldIndex = data.getUint16(begin + 6, true) - 1;
  if (worldIndex < 0) throw new RangeError('invalid native world ID');
  const r = new Image(
    new DataView(data.buffer, data.byteOffset + begin - snapshotBytes, snapshotBytes),
    dims
  );
  try {
    const initial = restore(
      r,
      worldIndex,
      boxRegistry(data, end),
      options.integrator,
      options.cornerPolicy,
      options.contactSubscriptions,
      options.weldSolver,
      options.constraintOrder,
      options.sensorTiming,
      options.sweepCallbacks === 'box' ? 'box' : options.sweepOrder,
      options.sleepOrder,
      options.reportJointReactions,
      options.reportContactEvents,
      options.toiRefinement === 'box',
      options.sensorCallbacks === 'box',
      options.sweepCallbacks === 'box' || historicalMisses,
      historicalMisses,
      admission,
      recycling,
      options.motionLockTiming === 'box',
      dims === 3 && options.pairDiscovery !== 'groups'
    );
    return {
      ...initial,
      ...(options.pairDiscovery !== undefined && { pairDiscovery: options.pairDiscovery }),
      ...(options.toiRefinement !== undefined && { toiRefinement: options.toiRefinement }),
      ...(admission && { contactCallbacks: 'box' as const }),
      ...(recycling && { contactRecycling: 'box' as const }),
      ...(options.sensorCallbacks !== undefined && { sensorCallbacks: options.sensorCallbacks }),
      ...(options.sensorMissReplay !== undefined && { sensorMissReplay: options.sensorMissReplay }),
      ...(options.sweepCallbacks !== undefined && { sweepCallbacks: options.sweepCallbacks }),
      ...(options.reportContactEvents !== undefined && {
        reportContactEvents: options.reportContactEvents,
      }),
      ...(options.reportHitEvents !== undefined && { reportHitEvents: options.reportHitEvents }),
      ...(options.reportJointReactions !== undefined && {
        reportJointReactions: options.reportJointReactions,
      }),
      ...(options.motionLockTiming !== undefined && { motionLockTiming: options.motionLockTiming }),
      ...(options.wheelReplay !== undefined && { wheelReplay: options.wheelReplay }),
      ...(options.distanceReplay !== undefined && { distanceReplay: options.distanceReplay }),
    };
  } catch (cause) {
    throw new RangeError(
      'Box snapshot: ' + (cause instanceof Error ? cause.message : String(cause)),
      { cause }
    );
  }
}

/** Decode and replay a complete, trusted recording without a caller-supplied world. */
export function replayBoxRecording(
  source: Source,
  options: Pick<
    BoxReplayOptions,
    | 'capacity'
    | 'advance'
    | 'preSolve'
    | 'preContinuous'
    | 'continuousResponse'
    | 'toiRefinement'
    | 'useContactDefaults'
    | 'simplexCache'
    | 'rotationIntegration'
    | 'weldSolver'
    | 'constraintOrder'
    | 'motionLockTiming'
    | 'wheelReplay'
    | 'distanceReplay'
    | 'reportJointReactions'
    | 'reportHitEvents'
    | 'reportContactEvents'
    | 'reportContactImpulses'
    | 'cornerPolicy'
    | 'pairDiscovery'
    | 'materialEdits'
    | 'geometryEdits'
    | 'sensorTiming'
    | 'sensorCallbacks'
    | 'sensorMissReplay'
    | 'sweepOrder'
    | 'sweepCallbacks'
    | 'sleepOrder'
    | 'contactSubscriptions'
    | 'contactCallbacks'
    | 'contactRecycling'
    | 'customFilter'
    | 'frictionCallback'
    | 'restitutionCallback'
  > & {
    readonly integrator?: World['integrator'];
  } = {}
) {
  // A standalone decoder can later be paired with either discovery mode.
  // Ordinary end-to-end playback has no need to import a second broadphase.
  const initial = decodeBoxSnapshot(source, {
    ...options,
    pairDiscovery: options.pairDiscovery ?? 'groups',
  });
  const { world, bodies, chains, jointState, shapeParts, continuous, hitSpeedThreshold } = initial;
  return replayBoxCommands(source, world, {
    ...options,
    config: initial.config,
    ...(initial.shapeSlots && { shapeSlots: initial.shapeSlots }),
    ...(initial.proxyState && { proxyState: initial.proxyState }),
    ...(initial.sensorState && { sensorState: initial.sensorState }),
    ...(initial.sweepState && { sweepState: initial.sweepState }),
    ...(initial.contactState && { contactState: initial.contactState }),
    shapeFilters: initial.shapeFilters,
    surfaces: initial.surfaces,
    bodyFrames: initial.bodyFrames,
    pendingMass: initial.pendingMass,
    inactiveGravityScales: initial.inactiveGravityScales,
    pendingWorldInertia: initial.pendingWorldInertia,
    explosionScales: initial.explosionScales,
    subscriptions: initial.subscriptions,
    fastRotation: initial.fastRotation,
    safetyFactors: initial.safetyFactors,
    bodies,
    chains,
    jointState,
    shapeParts,
    continuous,
    hitSpeedThreshold,
  });
}
