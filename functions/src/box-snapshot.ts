/** Import the initial world embedded in a native Box recording. Layouts are deliberately
 * narrow. The nested solver and broadphase arrays delimit the image, but their private
 * caches are never installed in PhysJS. All offsets are relative to the image or struct. */
import type {
  BodyHandle,
  ColliderDescriptor,
  ColliderHandle,
  World,
} from '@danielsimonjr/physjs-core';
import { boxGeometry, boxRegistry } from './box-geometry';
import {
  boxGroups,
  boxMaterial,
  openBoxFile,
  Payload,
  replayBoxCommands,
  type BoxReplayOptions,
} from './box-recording';
import { setBodyContactRecycling } from './collision/recycle';
import { addBody, refreshDerived, writeMassProperties } from './world/bodies';
import { setBodySolverOptions } from './world/body-solver';
import { addColliders } from './world/colliders';
import { createWorld } from './world/create-world';
import { requireSlot } from './world/handles';
import { setAxisLocks } from './world/mobility';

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
  },
};

class Image extends Payload {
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
  r.skip(16 + layout.capacitySize); // Split island, inverse step lengths, end event buffer, allocator capacities.
  const flags = r.view.getUint8(r.skip(1));
  if (
    flags & ~(r.planar ? 0x1b : 0x0f) ||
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
    if (index === 1 && sims.count) throw new RangeError('disabled body');
    r.array(r.planar ? 252 : 444, 0); // Joint simulations.
    r.array(r.planar ? 200 : 4); // Contact simulations or contact indices.
    r.array(4); // Island indices.
    return { sims, states };
  });
  if (total !== bodies.live) throw new RangeError('invalid solver body count');
  return sets;
}

function storedId(worldIndex: number, index: number, generation: number) {
  return (BigInt(index + 1) << 32n) | BigInt(worldIndex * 65536 + generation);
}

function bodyState(r: Image, sets: ReturnType<typeof solverSets>, index: number, base: number) {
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
  if (flags & ~(r.planar ? 0x1fff : 0x7fff) || (r.planar && flags & 0x400))
    throw new RangeError('unknown body flags or deferred mass update');
  if ((type === 'static') !== (setIndex === 0) || (setIndex >= 3 && type !== 'dynamic'))
    throw new RangeError('unsupported body solver set');
  if (type !== 'dynamic' && flags & (r.planar ? 0x7 : 0x3f))
    throw new RangeError('axis locks on a non-dynamic body');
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
  if (type === 'dynamic' && Math.hypot(...localCenter) > 1e-6)
    throw new RangeError('dynamic body has an off-centre mass');
  const damping = r.atOffset(sim + l.damping);
  const sleep = r.atOffset(base + l.sleep);
  const sleepThreshold = sleep.number(),
    sleepTimer = sleep.number();
  if (sleepThreshold < 0 || sleepTimer < 0)
    throw new RangeError('invalid sleep timer or threshold');
  const massData = r.atOffset(base + l.mass);
  const mass = massData.number();
  const inverseMass = loads.number();
  if (type === 'dynamic' && Math.abs(mass * inverseMass - 1) > 1e-6)
    throw new RangeError('inconsistent dynamic mass');
  const tensor = Array.from({ length: r.planar ? 1 : 9 }, () => massData.number());
  const inertia = r.planar ? tensor : [tensor[0]!, tensor[4]!, tensor[8]!];
  // Relative to both affected axes, so a large third moment cannot mask a
  // substantial coupling between two small moments.
  if (
    tensor.some(
      (x, k) =>
        k % 4 !== 0 && Math.abs(x) > 1e-6 * Math.sqrt(inertia[k % 3]! * inertia[Math.floor(k / 3)]!)
    )
  )
    throw new RangeError('non-principal inertia');
  const translation = Array.from({ length: r.dims }, (_, i) => !!(flags & (1 << i)));
  const angular = inertia.map((_, i) => !!(flags & (1 << (r.dims + i))));
  const fixed = angular.every(Boolean) && inertia.every((x) => x === 0);
  if (type === 'dynamic' && (mass <= 0 || (!fixed && inertia.some((x) => x <= 0))))
    throw new RangeError('unsupported dynamic mass or inertia');
  return {
    descriptor: {
      type,
      position,
      rotation,
      ...(state && { linearVelocity: state.vec(), angularVelocity: state.angular() }),
      linearDamping: damping.number(),
      angularDamping: damping.number(),
      gravityScale: damping.number(),
    },
    force,
    torque,
    translation,
    angular,
    mass,
    inertia,
    fixed,
    canSleep: !!(flags & (r.planar ? 0x800 : 0x2000)),
    sleepThreshold,
    sleepTimer,
    asleep: setIndex >= 3,
    bullet: !!(flags & (r.planar ? 0x10 : 0x80)),
    recycle: !!(flags & (r.planar ? 0x1000 : 0x4000)),
    firstShape: r.i32(base + 24),
    shapeCount: r.i32(base + 28),
  };
}

interface SnapshotShape {
  id: bigint;
  owner: number;
  previous: number;
  next: number;
  parts: ColliderDescriptor[];
}

function readShapes(
  r: Image,
  pool: Pool,
  worldIndex: number,
  registry: Registry,
  hitSpeedThreshold: number
) {
  const l = r.layout;
  const shapes = new Map<number, SnapshotShape>();
  const sensors = new Map<number, number>();
  const count = r.count(l.shapeSize, pool.size);
  for (let i = 0; i < count; i++) {
    const base = r.skip(l.shapeSize);
    const live = pool.check(i, r.i32(base));
    const palette = r.planar ? undefined : r.array(40);
    const kind = r.planar ? r.i32(base + l.shapeType) : r.int();
    if (!live) {
      if (!r.planar && (palette!.count || kind !== -1)) throw new RangeError('invalid free shape');
      continue;
    }
    const generation = r.u16(base + l.generation);
    const report = r.atOffset(base + l.generation + 4);
    if (report.flag()) throw new RangeError('custom shape filtering');
    const hits = report.flag();
    const density = r.atOffset(base + l.density).number();
    if (density < 0) throw new RangeError('negative density');
    const collisionGroups = boxGroups(r.atOffset(base + l.filter));
    const sensor = r.i32(base + 16);
    if (sensor < -1 || sensors.has(sensor)) throw new RangeError('invalid sensor index');
    if (sensor !== -1) sensors.set(sensor, i);
    const materials = palette
      ? Array.from({ length: palette.count }, (_, k) =>
          boxMaterial(r.atOffset(palette.start + 40 * k))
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
    if (r.planar && kind === 4 && r.i32(base + 160) !== -1) throw new RangeError('initial chain');
    const geometry = boxGeometry(r.planar ? r.atOffset(base + 128) : r, op, registry, materials);
    shapes.set(i, {
      id: storedId(worldIndex, i, generation),
      owner: r.i32(base + 4),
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
  return { shapes, sensors };
}

// Check even the arrays that PhysJS regenerates. A corrupt count must never move the
// cursor into the first command or leave unrecognized data at the end of the image.
function tail(
  r: Image,
  contacts: Pool,
  joints: Pool,
  chains: Pool | undefined,
  islands: Pool,
  sensors: Map<number, number>
) {
  const stride = r.planar ? 64 : 216;
  r.count(stride, contacts.size);
  for (let i = 0; i < contacts.size; i++) {
    const base = r.skip(stride);
    const live = contacts.check(i, r.i32(base + (r.planar ? 52 : 56)));
    if (!r.planar) {
      r.array(268, live ? r.i32(base + 80) : 0); // Manifolds.
      if (live && r.i32(base + 68) & 0x400000) r.array(20); // Triangle cache.
    }
  }
  r.array(72, joints.size);
  if (chains) {
    r.count(18, chains.size);
    for (let i = 0; i < chains.size; i++) {
      chains.check(i, r.int());
      r.skip(14);
    }
  }
  const sensorCount = r.count(16, sensors.size);
  for (let i = 0; i < sensorCount; i++) {
    if (sensors.get(i) !== r.int()) throw new RangeError('invalid sensor shape');
    for (let v = 0; v < 3; v++) r.array(8);
  }
  r.count(28, islands.size);
  for (let i = 0; i < islands.size; i++) {
    const base = r.skip(16);
    islands.check(i, r.i32(base + 8));
    r.array(4);
    r.array(12);
    r.array(12, 0);
  }
  for (let t = 0; t < 3; t++) {
    const start = r.skip(28);
    const count = r.i32(start + (r.planar ? 0 : 12));
    const capacity = r.i32(start + (r.planar ? 4 : 16));
    const proxies = r.i32(start + (r.planar ? 12 : 24));
    const proxyCapacity = r.planar ? r.i32(start + 16) : capacity;
    if (count < 0 || count > capacity || proxies < 0 || proxies > proxyCapacity)
      throw new RangeError('invalid broadphase tree');
    r.skip(r.planar ? count * 36 + proxyCapacity * 24 : capacity * 48);
  }
  if (!r.planar) {
    for (let t = 0; t < 3; t++) r.array(8); // Moved proxy bitsets.
    r.array(4);
  }
  const capacity = r.int(),
    count = r.int();
  if (count < 0 || capacity < count || capacity & (capacity - 1))
    throw new RangeError('invalid pair set');
  r.skip(capacity * (r.planar ? 8 : 16));
  for (let color = 0; color < 24; color++) {
    if (color !== 23) r.array(8);
    if (r.planar) {
      r.array(200);
      r.array(252, 0);
    } else {
      r.array(444, 0);
      r.array(4);
      r.array(12);
    }
  }
  if (r.at !== r.view.byteLength) throw new RangeError('unexpected trailing bytes');
}

function attachBody(
  world: World,
  handle: BodyHandle,
  index: number,
  body: ReturnType<typeof bodyState>,
  shapes: Map<number, SnapshotShape>,
  parts: Map<bigint, ColliderHandle[]>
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
  ordered.reverse();
  const descriptors = ordered.flatMap((s) => s.parts);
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
  const handles = addColliders(world, handle, descriptors);
  let start = 0;
  for (const item of ordered) {
    parts.set(item.id, handles.slice(start, start + item.parts.length));
    start += item.parts.length;
  }
  if (!body.recycle) setBodyContactRecycling(world, handle, false);
  if (body.descriptor.type !== 'dynamic') return;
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
    setAxisLocks(world, handle, { translation: body.translation, rotation: body.angular });
  fields.force.set(body.force, slot * 3);
  fields.torque.set(body.torque, slot * 3 + (world.dims === 2 ? 2 : 0));
  fields.sleepTimer[slot] = body.sleepTimer;
  fields.asleep[slot] = Number(body.asleep);
}

function restore(r: Image, worldIndex: number, registry: Registry) {
  const config = configuration(r);
  const bodyPool = r.pool(),
    shapePool = r.pool(),
    chainPool = r.planar ? r.pool() : undefined;
  const contactPool = r.pool(),
    jointPool = r.pool(),
    islandPool = r.pool(),
    setPool = r.pool();
  if (jointPool.live || chainPool?.live)
    throw new RangeError('initial joints and chains are unsupported');
  const sets = solverSets(r, setPool, bodyPool);
  const rows = r.array(r.layout.bodySize, bodyPool.size);
  const { shapes, sensors } = readShapes(
    r,
    shapePool,
    worldIndex,
    registry,
    config.hitSpeedThreshold
  );
  if (r.planar) r.array(16, shapePool.size); // Fat shape AABBs.
  tail(r, contactPool, jointPool, chainPool, islandPool, sensors);

  const { gravity, sleeping, warmStart, restitutionThreshold, contactRecycleDistance } = config;
  const world = createWorld({
    dims: r.dims,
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
  const shapeParts = new Map<bigint, ColliderHandle[]>();
  for (let i = 0; i < rows.count; i++) {
    const base = rows.start + i * r.layout.bodySize;
    const idAt = base + r.layout.bodyId;
    if (!bodyPool.check(i, r.i32(idAt))) continue;
    const body = bodyState(r, sets, i, base);
    const handle = addBody(world, body.descriptor);
    bodies.set(storedId(worldIndex, i, r.u16(idAt + 12)), handle);
    attachBody(world, handle, i, body, shapes, shapeParts);
  }
  if (shapes.size) throw new RangeError('orphaned shape');
  return {
    world,
    bodies,
    shapeParts,
    shapes: new Map([...shapeParts].map(([key, value]) => [key, value[0]!] as const)),
    continuous: config.continuous,
    hitSpeedThreshold: config.hitSpeedThreshold,
    config,
  };
}

/** Import the initial image of a trusted B2RC 3.13 or B3RC 2.2 recording.
 * Time and step count start at zero. config.stepIndex records the native counter.
 * Pass the result as options to replayBoxCommands to reuse all native bindings. */
export function decodeBoxSnapshot(source: Source) {
  const { data, begin, end, dims, snapshotBytes } = openBoxFile(source);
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
    return restore(r, worldIndex, boxRegistry(data, end));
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
  options: Pick<BoxReplayOptions, 'capacity' | 'advance'> = {}
) {
  const initial = decodeBoxSnapshot(source);
  const { world, bodies, shapeParts, continuous, hitSpeedThreshold } = initial;
  return replayBoxCommands(source, world, {
    ...options,
    bodies,
    shapeParts,
    continuous,
    hitSpeedThreshold,
  });
}
