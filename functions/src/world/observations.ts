/** Read the pairs accepted by collision detection without running a second query. */
import type {
  BodyHandle,
  CachedImpulse,
  ColliderHandle,
  PhysicsEvent,
  TouchingPair,
  World,
} from '@danielsimonjr/physjs-core';
import { eligiblePair, groupsMatch, contactAabb, aabbOverlap } from '../collision/broadphase';
import { acceptsBodyTypes } from '../collision/interaction';
import { planContacts } from '../collision/contacts';
import { bodyHandles } from '../dynamics/actions';
import { isSleeping } from '../dynamics/sleep';
import type { SolvedContact, StepHooks } from '../dynamics/solver';
import { getBodyType, getPosition, getRotation } from './bodies';
import { activeCollider, requireSlot } from './handles';
import { step } from './step';

/** Final pose and sleep transition of a body in a rigid step. */
export interface BodyMoveEvent {
  readonly body: BodyHandle;
  readonly position: readonly number[];
  readonly rotation: readonly number[];
  readonly fellAsleep: boolean;
}

/** Body motion and event data from one rigid step. */
export interface RigidStepReport {
  /** Final poses of enabled awake non-static bodies, including bodies just put to sleep. */
  readonly moves: readonly BodyMoveEvent[];
  /** Newly queued events, also available to drainEvents. */
  readonly events: readonly PhysicsEvent[];
  /** Each solved point, including substeps. Independent of warm starting. */
  readonly contacts: readonly SolvedContact[];
}

type AsyncStep = (world: World, dt: number, hooks?: StepHooks) => Promise<unknown>;

/** Run a rigid step and copy the frame's notifications. Pass a WASM or worker stepper
 * as the third argument to collect the same information on other backends. */
export function stepWithReports(
  world: World,
  dt: number,
  advance: AsyncStep,
  hooks?: StepHooks
): Promise<RigidStepReport>;
export function stepWithReports(
  world: World,
  dt: number,
  advance?: typeof step,
  hooks?: StepHooks
): RigidStepReport;
export function stepWithReports(
  world: World,
  dt: number,
  advance: typeof step | AsyncStep = step,
  hooks?: StepHooks
) {
  const first = world.events.length;
  const contacts: SolvedContact[] = [];
  const run = advance(world, dt, {
    ...hooks,
    postSolve(result) {
      contacts.push(structuredClone(result));
      hooks?.postSolve?.(result);
    },
  });
  const finish = (): RigidStepReport => {
    const events = structuredClone(world.events.slice(first));
    const slept = new Set<BodyHandle>();
    for (const e of events) if (e.type === 'sleep') slept.add(e.body);
    const moves: BodyMoveEvent[] = [];
    for (const body of bodyHandles(world)) {
      if (world.bodies.disabled?.has(body) || getBodyType(world, body) === 'static') continue;
      const fellAsleep = isSleeping(world, body);
      if (fellAsleep && !slept.has(body)) continue;
      moves.push({
        body,
        position: getPosition(world, body),
        rotation: getRotation(world, body),
        fellAsleep,
      });
    }
    return { moves, events, contacts };
  };
  return run && typeof run.then === 'function' ? run.then(finish) : finish();
}

/** Contact pair and solver data from the last detection pass. */
export interface ActiveContact extends TouchingPair {
  /** Pair key used by the solver. Reused if the same colliders meet again. */
  readonly key: string;
  /** Last warm-start data if present. A filtered response may have no impulses. */
  readonly impulses: readonly CachedImpulse[];
}

function live(world: World, collider: ColliderHandle) {
  const record = world.colliders.byHandle.get(collider);
  if (!record) throw new RangeError('unknown collider ' + collider);
  return record;
}

function* pairs(world: World, sensor: boolean) {
  for (const [key, pair] of world.solver.touching) {
    if (key.startsWith('sensor:') !== sensor) continue;
    const a = world.colliders.byHandle.get(pair.colliderA);
    const b = world.colliders.byHandle.get(pair.colliderB);
    if (!a || !b || !activeCollider(world, a) || !activeCollider(world, b)) continue;
    if (!!(a.sensor || b.sensor) !== sensor) continue;
    yield { key, pair };
  }
}

function contactsFor(world: World, accept: (pair: TouchingPair) => boolean): ActiveContact[] {
  const list: ActiveContact[] = [];
  for (const { key, pair } of pairs(world, false)) {
    if (accept(pair))
      list.push({ ...pair, key, impulses: structuredClone(world.solver.cache.get(key) ?? []) });
  }
  return list;
}

/** Non-sensor pairs accepted at the last detection pass. Removed and disabled shapes are omitted. */
export function getBodyContacts(world: World, body: BodyHandle) {
  requireSlot(world.bodies, body);
  return contactsFor(world, (p) => p.bodyA === body || p.bodyB === body);
}

/** List active contacts for the specified live collider. */
export function getColliderContacts(world: World, collider: ColliderHandle) {
  live(world, collider);
  return contactsFor(world, (p) => p.colliderA === collider || p.colliderB === collider);
}

/** Active sensor overlap pair involving a queried body. */
export interface BodySensorOverlap {
  readonly sensor: ColliderHandle;
  readonly sensorBody: BodyHandle;
  readonly visitor: ColliderHandle;
  readonly visitorBody: BodyHandle;
}

/** Live visitors observed in the last sensor pass. This does not re-run the application filter. */
export function getSensorOverlaps(world: World, sensor: ColliderHandle): ColliderHandle[] {
  if (!live(world, sensor).sensor) throw new RangeError('expected a sensor collider');
  const visitors: ColliderHandle[] = [];
  for (const { pair } of pairs(world, true)) {
    if (pair.colliderA === sensor) visitors.push(pair.colliderB);
    else if (pair.colliderB === sensor) visitors.push(pair.colliderA);
  }
  return visitors;
}

/** All active sensor overlap pairs involving any collider owned by `body` from the last sensor pass. */
export function getBodySensorOverlaps(world: World, body: BodyHandle): BodySensorOverlap[] {
  requireSlot(world.bodies, body);
  const out: BodySensorOverlap[] = [];
  for (const { pair } of pairs(world, true)) {
    if (pair.bodyA !== body && pair.bodyB !== body) continue;
    const a = world.colliders.byHandle.get(pair.colliderA)!;
    const b = world.colliders.byHandle.get(pair.colliderB)!;
    const aIsSensor = a.sensor === true || b.sensor !== true;
    out.push(
      aIsSensor
        ? {
            sensor: pair.colliderA,
            sensorBody: pair.bodyA,
            visitor: pair.colliderB,
            visitorBody: pair.bodyB,
          }
        : {
            sensor: pair.colliderB,
            sensorBody: pair.bodyB,
            visitor: pair.colliderA,
            visitorBody: pair.bodyA,
          }
    );
  }
  return out.sort((x, y) => x.sensor - y.sensor || x.visitor - y.visitor);
}

/** Re-test a sensor at the current poses, after integration or a teleport.
 * Supply the same filter as the step to reproduce application exclusions.
 * Use includeJointExcluded to check sensors on joined bodies as in Box frame-end sampling. */
export function querySensorOverlaps(
  world: World,
  sensor: ColliderHandle,
  filter?: StepHooks['filter'],
  options: { readonly includeJointExcluded?: boolean } = {}
) {
  const a = live(world, sensor);
  if (!a.sensor) throw new RangeError('expected a sensor collider');
  if (filter !== undefined && typeof filter !== 'function')
    throw new TypeError('expected a sensor filter');
  if (
    options.includeJointExcluded !== undefined &&
    typeof options.includeJointExcluded !== 'boolean'
  )
    throw new TypeError('invalid sensor joint policy');
  if (!activeCollider(world, a)) return [];
  const bounds = contactAabb(world, a);
  const candidates: [ColliderHandle, ColliderHandle][] = [];
  for (const [other, b] of world.colliders.byHandle) {
    if (
      !activeCollider(world, b) ||
      (options.includeJointExcluded
        ? a.body === b.body ||
          !acceptsBodyTypes(world, a, b) ||
          !groupsMatch(a.collisionGroups, b.collisionGroups)
        : !eligiblePair(world, a, b)) ||
      !aabbOverlap(bounds, contactAabb(world, b))
    )
      continue;
    candidates.push(sensor < other ? [sensor, other] : [other, sensor]);
  }
  const { manifolds } = planContacts(world, 0, false, undefined, false, candidates).finish();
  return manifolds
    .filter((m) => m.points.some((p) => p.depth >= 0) && (!filter || filter(m)))
    .map((m) => (m.colliderA === sensor ? m.colliderB : m.colliderA));
}
