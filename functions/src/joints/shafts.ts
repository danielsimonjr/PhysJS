/** Shared validation and lifecycle of physical rotary ports. */
import type {
  BodyHandle,
  ClutchRecord,
  TorqueConverterRecord,
  ShaftEngineRecord,
  ShaftGearboxRecord,
  JointHandle,
  JointRecord,
  PlanetaryRecord,
  World,
} from '@danielsimonjr/physjs-core';
import { fields } from '../continuum/common';
import { wakeSlot } from '../dynamics/sleep';
import { requireSlot } from '../world/handles';
import { getJointCoordinate } from './joints';

type Device =
  PlanetaryRecord | ClutchRecord | TorqueConverterRecord | ShaftEngineRecord | ShaftGearboxRecord;

export function shaftPorts<T extends string | number, P extends string | number>(
  kind: 'planetary' | 'clutch' | 'torque converter' | 'shaft engine' | 'shaft gearbox',
  spec: { id: string; ports: readonly (T | { readonly fixed: true })[] },
  resolve: (id: T) => { port: P; position: number }
) {
  const { id, ports } = spec;
  if (typeof id !== 'string' || !id.trim())
    throw new TypeError('expected a nonempty ' + kind + ' id');
  const count = kind === 'clutch' || kind === 'shaft engine' ? 2 : 3;
  const error = kind + ' needs ' + count + ' distinct ports including at most one ground';
  if (!Array.isArray(ports) || ports.length !== count) throw new TypeError(error);
  const endpoints = Array.from(spec.ports, (p) => {
    if (typeof p === 'object') {
      fields('fixed port', p, ['fixed']);
      if (p.fixed !== true) throw new TypeError('expected fixed ' + kind + ' port');
      return { port: false as const, position: 0 };
    }
    return resolve(p);
  });
  if (new Set(endpoints.map((e) => e.port)).size !== count) throw new RangeError(error);
  return endpoints;
}

export function rotaryPort(world: World, handle: JointHandle) {
  const joint = world.joints.byHandle.get(handle);
  if (
    !joint ||
    (joint.type !== 'hinge' && joint.type !== 'revolute') ||
    joint.unwrappedAngle === undefined
  )
    throw new RangeError('shaft requires live rotary joints with continuousAngle');
  return { port: handle, position: getJointCoordinate(world, handle).position };
}

/** Disabled branches suspend the entire coupling. A grounded port needs no row. */
export function shaftJoints(world: World, p: Device) {
  const parts: { handle: JointHandle; joint: JointRecord; index: number }[] = [];
  for (const [index, handle] of p.ports.entries()) {
    if (handle === false) continue;
    const joint = world.joints.byHandle.get(handle);
    if (
      !joint ||
      joint.enabled === false ||
      world.bodies.disabled?.has(joint.bodyA) ||
      world.bodies.disabled?.has(joint.bodyB)
    )
      return [];
    parts.push({ handle, joint, index });
  }
  return parts;
}

export function activeClutch(c: ClutchRecord<unknown>) {
  return c.modulation > 0 && (c.limits[0] < 0 || c.limits[1] > 0);
}

export function* shaftDevices(world: World) {
  if (world.joints.shaftGearboxes) yield* world.joints.shaftGearboxes.values();
  if (world.joints.shaftEngines) yield* world.joints.shaftEngines.values();
  if (world.joints.torqueConverters) yield* world.joints.torqueConverters.values();
  if (world.joints.planetaries) yield* world.joints.planetaries.values();
  for (const c of world.joints.clutches?.values() ?? []) if (activeClutch(c)) yield c;
}

export function resetBodyShafts(world: World, body: BodyHandle) {
  for (const p of shaftDevices(world)) {
    if (
      !p.ports.some((h) => {
        const j = h === false ? undefined : world.joints.byHandle.get(h);
        return j?.bodyA === body || j?.bodyB === body;
      })
    )
      continue;
    p.impulse.fill(0);
    p.force.fill(0);
    if ('loads' in p) {
      p.loads.impulse.fill(0);
      p.loads.force.fill(0);
    }
    if ('bearings' in p && p.bearings) {
      p.bearings.impulse.fill(0);
      p.bearings.force.fill(0);
    }
    wakeShafts(world, p);
  }
}

/** Channel names are part of saved bearing reactions. Keep each device's
 * contribution separately so releasing it preserves the remaining loads. */
export const shaftChannels = {
  planetary: 'gears',
  clutch: 'packs',
  torqueConverter: 'converters',
  shaftEngine: 'engines',
  shaftGearbox: 'gearboxes',
} as const;
export type ShaftKind = keyof typeof shaftChannels;
export type ShaftContributions<T> = Partial<Record<(typeof shaftChannels)[ShaftKind], T>>;

function shaftKind(p: Device): ShaftKind {
  if ('gears' in p) return 'shaftGearbox';
  if ('torqueCurve' in p) return 'shaftEngine';
  if ('limits' in p) return 'clutch';
  if ('capacityFactor' in p) return 'torqueConverter';
  return 'planetary';
}

export function wakeShafts(world: World, p: Device) {
  const kind = shaftKind(p),
    key = shaftChannels[kind];
  for (const handle of p.ports) {
    const joint = handle === false ? undefined : world.joints.byHandle.get(handle);
    if (handle === false || !joint) continue;
    // Preserve independent bearing, motor and other transmission channels.
    const channel = joint.reaction?.[kind];
    if (joint.reaction && channel) {
      const map: ShaftContributions<ReadonlyMap<string, readonly number[]>> = channel;
      const devices = map[key];
      const contribution = devices ? devices.get(p.id) : channel.torque;
      if (contribution) {
        const { [kind]: _, ...reaction } = joint.reaction;
        const subtract = (t: number, i: number) => t - contribution[i]!;
        const torque = reaction.torque.map(subtract);
        if (devices && devices.size > 1) {
          const remaining = new Map(devices);
          remaining.delete(p.id);
          world.joints.byHandle.set(handle, {
            ...joint,
            reaction: {
              ...reaction,
              torque,
              [kind]: {
                ...channel,
                torque: channel.torque.map(subtract),
                [key]: remaining,
              },
            },
          });
        } else world.joints.byHandle.set(handle, { ...joint, reaction: { ...reaction, torque } });
      }
    }
    for (const body of [joint.bodyA, joint.bodyB])
      if (!world.bodies.disabled?.has(body)) wakeSlot(world, requireSlot(world.bodies, body));
  }
}
