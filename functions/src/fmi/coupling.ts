import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { applyForce, applyTorque } from '../dynamics/loads';
import {
  getPosition,
  getRotation,
  getLinearVelocity,
  getAngularVelocity,
  getBodyType,
  isBodyEnabled,
} from '../world/bodies';
import { snapshot, restore } from '../world/snapshot';
import { step } from '../world/step';
import type { Fmi3Session } from './session';
import type { Fmi3Value, Fmi3Values } from './instance';

/** y = scale * x + offset. A null axis is unconnected. */
export type Fmi3Axis =
  null | string | { readonly name: string; readonly scale?: number; readonly offset?: number };
export interface Fmi3BodyPort {
  readonly body: BodyHandle;
  readonly position?: readonly Fmi3Axis[];
  readonly rotation?: readonly Fmi3Axis[];
  readonly linearVelocity?: readonly Fmi3Axis[];
  readonly angularVelocity?: readonly Fmi3Axis[];
  readonly force?: readonly Fmi3Axis[];
  readonly torque?: readonly Fmi3Axis[];
}
export interface Fmi3Coupling {
  readonly session: Fmi3Session;
  readonly bodies: readonly Fmi3BodyPort[];
  readonly inputs?: Fmi3Values;
}

function transform(axis: Exclude<Fmi3Axis, null>, x: number) {
  const y = typeof axis === 'string' ? x : x * (axis.scale ?? 1) + (axis.offset ?? 0);
  if (!Number.isFinite(y)) throw new RangeError('non-finite FMI port value');
  return y;
}

function prepare(world: World, { session, bodies, inputs }: Fmi3Coupling) {
  if (!session.canRestore) throw new Error('coupled stepping requires serialized FMU state');
  const rounding =
    8 * Number.EPSILON * Math.max(1, Math.abs(world.time)) * Math.max(1, world.steps);
  if (Math.abs(session.time - world.time) > rounding)
    throw new RangeError('FMI and rigid times differ');
  const values: Record<string, Fmi3Value> = Object.assign(Object.create(null), inputs);
  const actions = bodies.map((port) => {
    const { body } = port;
    if (!isBodyEnabled(world, body)) throw new RangeError('disabled FMI body');
    if ((port.force || port.torque) && getBodyType(world, body) !== 'dynamic')
      throw new TypeError('FMI loads require a dynamic body');
    function expose(axes: readonly Fmi3Axis[] | undefined, data: ArrayLike<number>) {
      if (!axes) return;
      if (axes.length !== data.length)
        throw new RangeError('invalid FMI pose or velocity port length');
      for (const [i, axis] of axes.entries())
        if (axis !== null) {
          const name = typeof axis === 'string' ? axis : axis.name;
          session.checkScalar(name, 'input');
          if (Object.hasOwn(values, name)) throw new RangeError('duplicate FMI input ' + name);
          values[name] = transform(axis, data[i]!);
        }
    }
    expose(port.position, getPosition(world, body));
    expose(port.rotation, getRotation(world, body));
    expose(port.linearVelocity, getLinearVelocity(world, body));
    expose(port.angularVelocity, getAngularVelocity(world, body));
    function load(axes: readonly Fmi3Axis[] | undefined, size: number) {
      if (!axes) return;
      if (axes.length !== size) throw new RangeError('invalid FMI force or moment port length');
      const read = Array.from(axes, (a) => {
        if (a === null) return () => 0;
        const name = typeof a === 'string' ? a : a.name;
        session.checkScalar(name, 'output');
        return () => transform(a, session.real(name));
      });
      return () => read.map((get) => get());
    }
    const force = load(port.force, world.dims),
      torque = load(port.torque, world.dims === 2 ? 1 : 3);
    return () => {
      const f = force?.(),
        m = torque?.();
      if (f) applyForce(world, body, f);
      if (m) applyTorque(world, body, m);
      return { body, force: f, torque: m };
    };
  });
  return { values, actions, session };
}

/** Advance FMUs from the initial pose, then integrate their loads over one rigid step. */
export function stepFmi3World(
  world: World,
  dt: number,
  links: readonly Fmi3Coupling[],
  advance: typeof step = step
) {
  if (!Number.isFinite(dt) || dt <= 0) throw new RangeError('invalid communication step');
  if (!links.length || new Set(links.map((l) => l.session)).size !== links.length)
    throw new RangeError('each FMU must have a single coupling');
  const work = structuredClone(world);
  const batch = links.map((link) => prepare(work, link));
  const history = batch.map(({ session }) => session.snapshot());
  let advanced = 0;
  try {
    const reports = batch.map(({ values, actions, session }) => {
      const result = session.advance(dt, values);
      advanced++;
      return { ...result, loads: actions.map((apply) => apply()) };
    });
    advance(work, dt);
    if (work.time !== world.time + dt || work.steps !== world.steps + 1)
      throw new Error('expected one synchronous rigid step');
    restore(world, snapshot(work));
    return reports;
  } catch (error) {
    const failures: unknown[] = [];
    while (advanced) {
      --advanced;
      try {
        batch[advanced]!.session.restore(history[advanced]!);
      } catch (failure) {
        failures.push(failure);
      }
    }
    if (failures.length) throw new AggregateError([error, ...failures], 'FMI rollback failed');
    throw error;
  }
}
