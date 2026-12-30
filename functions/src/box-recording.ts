/** Decode the framed command sections of local Box2D and Box3D recordings. */
import { SOLVER_DEFAULTS } from '@danielsimonjr/physjs-core';
import { setBodySolverOptions } from './world/body-solver';
import { stepContinuous } from './world/continuous';
import { wakeSlot } from './dynamics/sleep';
import { addChain, hasChain, removeChain, setChainMaterial } from './world/chains';
import type { BodyHandle, ChainHandle, ColliderHandle, World } from '@danielsimonjr/physjs-core';
import { setBodyContactRecycling, setContactRecycleDistance } from './collision/recycle';
import { createRecording, recordFrame } from './diagnostics';
import { applyAngularImpulse, applyForceAtPoint, applyImpulse } from './dynamics/actions';
import { applyForce, applyTorque } from './dynamics/loads';
import { isSleeping, wakeBody } from './dynamics/sleep';
import {
  addBody,
  isBodyEnabled,
  removeBody,
  setBodyEnabled,
  setAngularVelocity,
  setLinearVelocity,
  setPosition,
  setRotation,
} from './world/bodies';
import {
  addColliders,
  removeColliders,
  setColliderEventThresholds,
  setDensity,
  setColliderMaterial,
  setCollisionGroups,
} from './world/colliders';
import { boxGeometry, boxRegistry } from './box-geometry';
import type { BoxJointState } from './box-joint-image';
import { BoxJoints } from './box-joints';
import { requireSlot } from './world/handles';
import {
  setAxisLocks,
  setBodyType,
  setDamping,
  setGravity,
  setGravityScale,
  sleepBody,
} from './world/mobility';
import { step } from './world/step';

/** Settings for replaying a box recording. */
export interface BoxReplayOptions {
  /** Native stored IDs for bodies present when recording started. */
  readonly bodies?: ReadonlyMap<bigint, BodyHandle>;
  /** Dormant settings and IDs of pre-existing joints returned by decodeBoxSnapshot. */
  readonly jointState?: ReadonlyMap<bigint, BoxJointState>;
  /** Native chain IDs already present in the planar world. */
  readonly chains?: ReadonlyMap<bigint, ChainHandle>;
  /** IDs for native shapes already in the initial world, including multi-collider surfaces. */
  readonly shapeParts?: ReadonlyMap<bigint, readonly ColliderHandle[]>;
  /** Speed above which enabled shapes report hit events. Default 1 m/s. */
  readonly hitSpeedThreshold?: number;
  /** Initial native continuous-motion switch. Replay sweeps bodies marked as bullets. */
  readonly continuous?: boolean;
  /** Maximum retained frames, including the starting state. Default 600. */
  readonly capacity?: number;
  /** PhysJS stepper for each substep, for example createWasmStepper(). */
  readonly advance?: typeof step;
}

type Source = Uint8Array | ArrayBuffer;
function open(source: Source) {
  const data =
    source instanceof Uint8Array
      ? new DataView(source.buffer, source.byteOffset, source.byteLength)
      : new DataView(source);
  const magic = data.getUint32(0, true);
  const planar = magic === 0x43523242;
  if (!planar && magic !== 0x43523342) throw new RangeError('expected B2RC or B3RC recording');
  const version = data.getUint16(4, true) + '.' + data.getUint16(6, true);
  if (
    version !== (planar ? '3.13' : '2.2') ||
    data.getUint8(planar ? 18 : 9) !== 0 ||
    data.getFloat32(12, true) !== 1
  )
    throw new RangeError('unsupported Box recording version, byte order or length scale');
  const snapshotBytes = Number(data.getBigUint64(24, true));
  const begin = (planar ? 32 : 48) + snapshotBytes;
  const end = planar ? data.byteLength : Number(data.getBigUint64(32, true));
  const registryBytes = planar ? 0 : Number(data.getBigUint64(40, true));
  if (begin > end || end + registryBytes !== data.byteLength)
    throw new RangeError('invalid Box recording bounds');
  const dims = planar ? 2 : 3;
  return { data, begin, end, dims, version, snapshotBytes, registryBytes } as const;
}

function* records(file: ReturnType<typeof open>) {
  const { data, begin, end } = file;
  let offset = begin;
  while (offset < end) {
    if (offset + 4 > end) throw new RangeError('truncated Box record header');
    const header = data.getUint32(offset, true);
    const opcode = header & 255;
    const size = header >>> 8;
    const next = offset + 4 + size;
    if (next > end) throw new RangeError('truncated Box record payload');
    yield {
      opcode,
      offset,
      payload: new DataView(data.buffer, data.byteOffset + offset + 4, size),
    };
    offset = next;
  }
}

/** Inspect framing without executing commands or interpreting native world memory. */
export function inspectBoxRecording(source: Source) {
  const file = open(source);
  const { dims, version, snapshotBytes, registryBytes } = file;
  const geometryKinds = boxRegistry(file.data, file.end).map((entry) => entry.kind);
  const operations = new Map<number, number>();
  let frames = 0;
  for (const { opcode } of records(file)) {
    operations.set(opcode, (operations.get(opcode) ?? 0) + 1);
    if (opcode === 0x80) frames++;
  }
  return { dims, version, snapshotBytes, registryBytes, frames, operations, geometryKinds };
}

class Payload {
  at = 0;
  constructor(
    readonly view: DataView,
    readonly dims: 2 | 3
  ) {}
  skip(size: number) {
    const start = this.at;
    this.at += size;
    if (this.at > this.view.byteLength) throw new RangeError('short command');
    return start;
  }
  id() {
    return this.view.getBigUint64(this.skip(8), true);
  }
  int() {
    return this.view.getInt32(this.skip(4), true);
  }
  flag() {
    const x = this.view.getUint8(this.skip(1));
    if (x > 1) throw new RangeError('invalid flag');
    return x === 1;
  }
  number() {
    const value = this.view.getFloat32(this.skip(4), true);
    if (!Number.isFinite(value)) throw new RangeError('non-finite value');
    return value;
  }
  vec() {
    return Array.from({ length: this.dims }, () => this.number());
  }
  angular() {
    return this.dims === 2 ? [this.number()] : this.vec();
  }
  rotation() {
    const v = this.vec();
    if (this.dims === 3) return [this.number(), ...v];
    if (!v[0] && !v[1]) throw new RangeError('invalid rotation');
    return [Math.atan2(v[1]!, v[0]!)];
  }
  skipName() {
    const length = this.view.getUint16(this.skip(2), true);
    if (length !== 65535) this.skip(length);
  }
  bodyType() {
    const type = (['static', 'kinematic-velocity', 'dynamic'] as const)[this.int()];
    if (!type) throw new RangeError('invalid body type');
    return type;
  }
}

function newBody(world: World, r: Payload, bodies: Map<bigint, BodyHandle>) {
  const type = r.bodyType();
  const position = r.vec(),
    rotation = r.rotation(),
    linearVelocity = r.vec(),
    angularVelocity = r.angular();
  const linearDamping = r.number(),
    angularDamping = r.number(),
    gravityScale = r.number();
  const sleepThreshold = r.number();
  if (world.dims === 2) r.skip(4); // Native safety factor.
  r.skipName();
  r.skip(8); // Native user data.
  const translation = Array.from({ length: world.dims }, () => r.flag());
  const angular = Array.from({ length: world.dims === 2 ? 1 : 3 }, () => r.flag());
  const canSleep = r.flag();
  const awake = r.flag(),
    bullet = r.flag(),
    enabled = r.flag();
  r.flag(); // Native fast rotation flag.
  const recycle = r.flag();
  const id = r.id();
  if (bodies.has(id) || !id) throw new RangeError('invalid new body ID');
  const handle = addBody(world, {
    type,
    position,
    rotation,
    // Native disabled bodies have no velocity state, even if the
    // creation command supplied a nonzero initial velocity.
    enabled,
    ...(enabled && { linearVelocity, angularVelocity }),
    linearDamping,
    angularDamping,
    gravityScale,
  });
  if (translation.some(Boolean) || angular.some(Boolean))
    setAxisLocks(world, handle, { translation, rotation: angular });
  if (type === 'dynamic')
    setBodySolverOptions(world, handle, {
      ccdEnabled: bullet,
      canSleep,
      sleepLinearSpeed: sleepThreshold,
      sleepAngularSpeed: sleepThreshold,
    });
  if (enabled && !awake && canSleep) sleepBody(world, handle);
  if (!recycle) setBodyContactRecycling(world, handle, false);
  bodies.set(id, handle);
}

function material(r: Payload) {
  const friction = r.number(),
    restitution = r.number(),
    rollingResistance = r.number();
  if (r.angular().some(Boolean)) throw new RangeError('moving native material');
  r.skip(12); // User material ID and display colour.

  return { friction, restitution, rollingResistance };
}

function groups(r: Payload) {
  const membership = r.id(),
    filter = r.id();
  if (
    (membership !== 0xffffffffffffffffn && membership > 0xffffffffn) ||
    (filter !== 0xffffffffffffffffn && filter > 0xffffffffn) ||
    r.int() !== 0
  )
    throw new RangeError('unsupported shape filter');
  return { membership: Number(membership & 0xffffffffn), filter: Number(filter & 0xffffffffn) };
}

// Shared binary readers for the embedded snapshot. Not part of the public barrel.
export { open as openBoxFile, Payload, groups as boxGroups, material as boxMaterial };

function newChain(world: World, body: BodyHandle, r: Payload, chains: Map<bigint, ChainHandle>) {
  r.skip(8);
  const count = r.int();
  if (count < 2 || count > (r.view.byteLength - r.at) / 8)
    throw new RangeError('invalid chain point count');
  const points = Array.from({ length: count }, () => r.vec());
  const ghostBefore = r.vec(),
    ghostAfter = r.vec();
  const n = r.int();
  if (n !== 1 && n !== count && n !== count - 1)
    throw new RangeError('invalid chain material count');
  const materials = Array.from({ length: n }, () => material(r));
  const collisionGroups = groups(r),
    closed = r.flag();
  r.flag(); // Native sensor subscription.
  const id = r.id();
  if (!id || chains.has(id)) throw new RangeError('invalid native chain ID');
  chains.set(
    id,
    addChain(world, body, points, {
      materials,
      collisionGroups,
      closed,
      ...(!closed && { ghostBefore, ghostAfter }),
    })
  );
}

function newShape(
  world: World,
  body: BodyHandle,
  r: Payload,
  op: number,
  registry: ReturnType<typeof boxRegistry>,
  parts: Map<bigint, ColliderHandle[]>,
  hitSpeedThreshold: number
) {
  r.skip(8);
  const count = world.dims === 3 ? r.int() : 0;
  if (count < 0 || count > (r.view.byteLength - r.at) / 36)
    throw new RangeError('invalid material count');
  const palette = Array.from({ length: count }, () => material(r));
  const base = material(r);
  const properties = palette[0] ?? base;
  const density = r.number();
  if (world.dims === 3) r.skip(4); // Explosion multiplier.
  const collisionGroups = groups(r);
  if (r.flag()) throw new RangeError('unsupported shape filter');
  const sensor = r.flag();
  r.skip(2); // Native sensor and overlap subscriptions.
  const hits = r.flag();
  r.skip(2); // Pre-solve and contact initialization flags.
  if (!r.flag()) throw new RangeError('deferred mass update');
  const geometry = boxGeometry(r, op, registry, palette);
  const id = r.id();
  if (parts.has(id) || !id) throw new RangeError('invalid new shape ID');
  const handles = addColliders(
    world,
    body,
    geometry.map((part) => ({
      ...properties,
      ...part,
      density: density === 0 ? 1 : density,
      contributesMass:
        density !== 0 && part.shape.type !== 'segment2d' && part.shape.type !== 'triangle',
      sensor,
      ...(hits && { hitSpeedThreshold }),
      collisionGroups,
    }))
  );
  parts.set(id, handles);
}

function shapeCommand(
  world: World,
  handles: ColliderHandle[],
  op: number,
  r: Payload,
  hitSpeedThreshold: number
) {
  const planar = world.dims === 2;
  if (op === 0x50) {
    const density = r.number();
    if (!r.flag()) throw new RangeError('deferred mass update');
    for (const h of handles) {
      const record = world.colliders.byHandle.get(h)!;
      if (
        record.contributesMass === false &&
        record.shape.type !== 'triangle' &&
        record.shape.type !== 'segment2d'
      )
        throw new RangeError('cannot change a massless solid to a massive one');
      setDensity(world, h, density);
    }
  } else if (op === 0x51 || op === 0x52) {
    const value = r.number();
    for (const h of handles)
      setColliderMaterial(world, h, op === 0x51 ? { friction: value } : { restitution: value });
  } else if (planar && op === 0x53) {
    r.skip(8); // Application material ID.
  } else if (op === (planar ? 0x54 : 0x53)) {
    const settings = material(r);
    for (const h of handles) setColliderMaterial(world, h, settings);
  } else if (op === (planar ? 0x55 : 0x54)) {
    const filter = groups(r);
    if (!planar) r.flag(); // Native contact callback policy.
    for (const h of handles) setCollisionGroups(world, h, filter);
  } else if (op === (planar ? 0x59 : 0x58)) {
    const hits = r.flag();
    for (const h of handles) {
      const { contactForceThreshold } = world.colliders.byHandle.get(h)!;
      setColliderEventThresholds(world, h, {
        ...(hits && { hitSpeedThreshold }),
        ...(contactForceThreshold !== undefined && { contactForceThreshold }),
      });
    }
  } else throw new RangeError('unsupported shape command');
}

// PhysJS resets accumulators each step. The recorded force acts over the whole frame.
function frame(world: World, dt: number, count: number, advance: typeof step, continuous: boolean) {
  if (dt <= 0 || count < 1 || count > 1024)
    throw new RangeError('invalid frame time or substep count');
  const { force, torque } = world.bodies.fields;
  const bullets =
    continuous && [...(world.solver.bodyOptions?.values() ?? [])].some((b) => b.ccdEnabled);
  const loads = count > 1 ? ([force.slice(), torque.slice()] as const) : undefined;
  for (let i = 0; i < count; i++) {
    if (i && loads) {
      force.set(loads[0]);
      torque.set(loads[1]);
    }
    if (bullets) stepContinuous(world, dt / count, { onlyEnabled: true, advance });
    else advance(world, dt / count);
  }
}

function bodyCommand(world: World, body: BodyHandle, op: number, r: Payload) {
  const planar = world.dims === 2;
  const slot = requireSlot(world.bodies, body);
  const fields = world.bodies.fields;
  const enabled = isBodyEnabled(world, body);
  const disable = planar ? 0x36 : 0x34;
  if (op === disable || op === disable + 1) {
    const next = op !== disable;
    if (next === enabled) return;
    // Box discards its velocity state on disable and creates a zero
    // state on enable. The simulation record retains pending loads.
    setBodyEnabled(world, body, next);
    fields.linearVelocity.fill(0, 3 * slot, 3 * slot + 3);
    fields.angularVelocity.fill(0, 3 * slot, 3 * slot + 3);
    return;
  }
  if (op === (planar ? 0x38 : 0x36))
    return setAxisLocks(world, body, {
      translation: Array.from({ length: world.dims }, () => r.flag()),
      rotation: Array.from({ length: planar ? 1 : 3 }, () => r.flag()),
    });
  if (op === (planar ? 0x39 : 0x37))
    return setBodySolverOptions(world, body, { ccdEnabled: r.flag() });
  if (op === (planar ? 0x34 : 0x32))
    return setBodySolverOptions(world, body, { canSleep: r.flag() });
  if (op === (planar ? 0x35 : 0x33)) {
    const value = r.number();
    return setBodySolverOptions(world, body, { sleepLinearSpeed: value, sleepAngularSpeed: value });
  }
  if (op === (planar ? 0x3a : 0x38)) return setBodyContactRecycling(world, body, r.flag());
  if (op === 0x20) {
    setPosition(world, body, r.vec());
    return setRotation(world, body, r.rotation());
  }
  if (op === 0x21) {
    const velocity = r.vec();
    if (enabled) setLinearVelocity(world, body, velocity);
    return;
  }
  if (op === 0x22) return setBodyType(world, body, r.bodyType());
  if (op === 0x23) return r.skipName();
  if (op === 0x24) {
    const velocity = r.angular();
    if (enabled) setAngularVelocity(world, body, velocity);
    return;
  }
  if (planar && op === 0x29) {
    fields.force.fill(0, 3 * slot, 3 * slot + 3);
    fields.torque.fill(0, 3 * slot, 3 * slot + 3);
    return;
  }
  const code = planar && op >= 0x2a ? op - 1 : op;
  if (code >= 0x26 && code <= 0x2b) {
    const value = code === 0x28 || code === 0x2b ? r.angular() : r.vec();
    const point = code === 0x26 || code === 0x29 ? r.vec() : undefined;
    const wake = r.flag();
    if (!enabled || (!wake && isSleeping(world, body))) return;
    if (code === 0x26) return applyForceAtPoint(world, body, value, point!);
    if (code === 0x27) return applyForce(world, body, value);
    if (code === 0x28) return applyTorque(world, body, value);
    if (code === 0x2b) return applyAngularImpulse(world, body, value);
    return applyImpulse(world, body, value, point);
  }
  if (code === 0x2e) return setDamping(world, body, r.number(), fields.angularDamping[slot]!);
  if (code === 0x2f) return setDamping(world, body, fields.linearDamping[slot]!, r.number());
  if (code === 0x30) return setGravityScale(world, body, r.number());
  if (code === 0x31) {
    const awake = r.flag();
    if (!enabled) return;
    return awake ? wakeBody(world, body) : sleepBody(world, body);
  }
  throw new RangeError('unsupported body command');
}

/** Replay supported native commands on a private copy of the matching initial PhysJS world.
 * Only use trusted recordings. Native solver snapshots and state hashes stay opaque.
 */
export function replayBoxCommands(source: Source, initial: World, options: BoxReplayOptions = {}) {
  const file = open(source);
  if (file.dims !== initial.dims) throw new RangeError('wrong Box recording dimension');
  const world = structuredClone(initial);
  const bodies = new Map(options.bodies);
  const joints = new BoxJoints(world);
  if (options.jointState) joints.restore(options.jointState, false);
  const chains = new Map(options.chains);
  if (new Set(chains.values()).size !== chains.size)
    throw new RangeError('duplicate chain binding');
  for (const [key, handle] of chains)
    if (world.dims !== 2 || !key || !hasChain(world, handle))
      throw new RangeError('invalid chain binding');
  const registry = boxRegistry(file.data, file.end);
  const shapeParts = new Map<bigint, ColliderHandle[]>();
  const bound = new Set<ColliderHandle>();
  for (const [key, handles] of options.shapeParts ?? []) {
    if (!key || !handles.length) throw new RangeError('invalid shape binding');
    const body = world.colliders.byHandle.get(handles[0]!)?.body;
    for (const h of handles) {
      if (body === undefined || world.colliders.byHandle.get(h)?.body !== body || bound.has(h))
        throw new RangeError('invalid shape binding');
      bound.add(h);
    }
    shapeParts.set(key, [...handles]);
  }
  const history = createRecording(world, options.capacity);
  for (const handle of bodies.values()) requireSlot(world.bodies, handle);
  if (new Set(bodies.values()).size !== bodies.size) throw new RangeError('duplicate body binding');
  const hashes: bigint[] = [];
  let hitSpeedThreshold = options.hitSpeedThreshold ?? 1;
  if (!Number.isFinite(hitSpeedThreshold) || hitSpeedThreshold < 0)
    throw new RangeError('invalid hit threshold');
  let continuous = options.continuous ?? true;
  if (typeof continuous !== 'boolean') throw new TypeError('expected a boolean continuous flag');
  function tune(
    patch: Partial<
      Pick<typeof SOLVER_DEFAULTS, 'restitutionThreshold'> & {
        warmStart: boolean;
        sleeping: boolean;
      }
    >
  ) {
    const current = world.solver.options ?? { ...SOLVER_DEFAULTS, warmStart: true, sleeping: true };
    Object.assign(world.solver, { options: { ...current, ...patch } });
    if (patch.warmStart === false) world.solver.cache.clear();
    if (patch.sleeping === false)
      for (let slot = 0; slot < world.bodies.size; slot++)
        if (world.bodies.alive[slot] && world.bodies.fields.asleep[slot]) wakeSlot(world, slot);
  }
  let closed = false;
  let worldId: number | undefined;
  for (const { opcode: op, offset, payload } of records(file)) {
    const r = new Payload(payload, world.dims);
    try {
      if (closed) throw new RangeError('operation after end marker');
      if (op === 0xf2) {
        r.vec();
        r.vec();
      } else if (op <= 0x10 || joints.creates(op) || op === 0x80 || op === 0xf1) {
        const id = r.int();
        worldId ??= id;
        if (worldId !== id) throw new RangeError('multiple native worlds');
        if (op === 0x01) closed = true;
        else if (op === 0x02) tune({ sleeping: r.flag() });
        else if (op === 0x03) continuous = r.flag();
        else if (op === 0x04) {
          const restitutionThreshold = r.number();
          if (restitutionThreshold < 0) throw new RangeError('invalid restitution threshold');
          tune({ restitutionThreshold });
        } else if (op === 0x0b) tune({ warmStart: r.flag() });
        else if (op === 0x05) {
          hitSpeedThreshold = r.number();
          if (hitSpeedThreshold < 0) throw new RangeError('invalid hit threshold');
          for (const [handle, collider] of world.colliders.byHandle) {
            if (collider.hitSpeedThreshold === undefined) continue;
            const { contactForceThreshold } = collider;
            setColliderEventThresholds(world, handle, {
              hitSpeedThreshold,
              ...(contactForceThreshold !== undefined && { contactForceThreshold }),
            });
          }
        } else if (op === 0x06) setGravity(world, r.vec());
        else if (op === 0x09) setContactRecycleDistance(world, r.number());
        else if (op === 0x10) newBody(world, r, bodies);
        else if (joints.creates(op)) joints.create(op, r, bodies);
        else if (op === 0x80) {
          frame(world, r.number(), r.int(), options.advance ?? step, continuous);
          recordFrame(world, history);
        } else if (op === 0xf1) hashes.push(r.id());
        else throw new RangeError('unsupported world command');
      } else if (op >= 0x90 && op <= 0xe7) joints.command(op, r);
      else if (op === (world.dims === 2 ? 0x45 : 0x46) || (op >= 0x50 && op < 0x70)) {
        const id = r.id(),
          handles = shapeParts.get(id);
        if (!handles) throw new RangeError('unbound native shape ' + id);
        if (op < 0x50) {
          if (!r.flag()) throw new RangeError('deferred mass update');
          removeColliders(world, handles);
          shapeParts.delete(id);
        } else shapeCommand(world, handles, op, r, hitSpeedThreshold);
      } else if (world.dims === 2 && op >= 0x71 && op <= 0x73) {
        const id = r.id(),
          chain = chains.get(id);
        if (chain === undefined) throw new RangeError('unbound native chain ' + id);
        if (op === 0x71) {
          removeChain(world, chain);
          chains.delete(id);
          // An initial chain also has native bindings for its individual segments.
          for (const [key, handles] of shapeParts)
            if (!world.colliders.byHandle.has(handles[0]!)) shapeParts.delete(key);
        } else setChainMaterial(world, chain, material(r), op === 0x72 ? r.int() : undefined);
      } else {
        const id = r.id(),
          body = bodies.get(id);
        if (body === undefined) throw new RangeError('unbound native body ' + id);
        if (op === 0x11) {
          removeBody(world, body);
          bodies.delete(id);
          joints.prune();
          for (const [key, h] of chains) if (!hasChain(world, h)) chains.delete(key);
          for (const [key, handles] of shapeParts)
            if (!world.colliders.byHandle.has(handles[0]!)) shapeParts.delete(key);
        } else if (op >= 0x40 && op <= 0x45)
          newShape(world, body, r, op, registry, shapeParts, hitSpeedThreshold);
        else if (world.dims === 2 && op === 0x70) newChain(world, body, r, chains);
        else bodyCommand(world, body, op, r);
      }
      if (r.at !== payload.byteLength) throw new RangeError('unexpected payload length');
    } catch (cause) {
      throw new RangeError(
        `Box opcode 0x${op.toString(16)} at byte ${offset}: ${cause instanceof Error ? cause.message : String(cause)}`,
        { cause }
      );
    }
  }
  if (!closed) throw new RangeError('missing Box end marker');
  // Preserve the single-collider lookup. Use shapeParts for a complete surface.
  const shapes = new Map([...shapeParts].map(([key, handles]) => [key, handles[0]!] as const));
  return {
    world,
    bodies,
    shapes,
    shapeParts,
    chains,
    joints: joints.handles,
    history,
    hashes,
    continuous,
  };
}
