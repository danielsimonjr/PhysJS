/** Laterally resolved force elements on one spindle. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import type { QueryFilter } from './collision/queries';
import { add, cross, dot, scale, sub, type Vec } from './collision/vector';
import { velocityAtPoint } from './dynamics/actions';
import { soilUnloadedHeight, type Soil } from './soil';
import {
  terrain,
  treadContact,
  type TireEnvelopeContact,
  type TireTreadSample,
} from './tire-envelope';
import { pac02Transport } from './pac02';
import { pac89RollingLimit } from './pac89';
import { prepareTread, radialForce, type TreadModel } from './tmeasy';
import type { TireForces } from './tires';
import type { VehicleOptions } from './vehicle';

/** Wrench from one loaded strip. All forces and moments include its width fraction. */
export interface VehicleTreadStrip extends TireTreadSample {
  readonly normalLoad: number;
  /** Mixed tyre and road coefficient before road clamping. */
  readonly friction: number;
  /** World force (N) and free couple (N m) applied over the strip's supports. */
  readonly force: readonly number[];
  readonly couple: readonly number[];
  readonly tire: TireForces;
  readonly rollingTorque: number;
}

/** Width-resolved wheel load. Strips absent from the array carry no load. */
export interface VehicleTreadState {
  readonly center: readonly number[];
  readonly strips: readonly VehicleTreadStrip[];
  /** Total moment of contact forces and couples about the hub in world axes (N m). */
  readonly moment: readonly number[];
  /** Torque on the scalar wheel spin from longitudinal slip and rolling resistance (N m). */
  readonly axleTorque: number;
  /** Width-averaged deflection in metres, including zero for unloaded strips. */
  readonly meanDepth: number;
}

interface TreadInput {
  world: World;
  options: VehicleOptions;
  model: TreadModel;
  side: 'left' | 'right';
  body: BodyHandle;
  /** Resolved values of this wheel's axle. */
  spring: { radius: number; restLength: number; stiffness: number; damping: number };
  /** A hub carried by a physical body without a strut: no massless spring in series. */
  carrier?: { tireDamping: number };
  center: Vec;
  axle: Vec;
  down: Vec;
  /** Omit for a massless suspension. */
  compression?: number;
  initial: number;
  dt: number;
  memory: Float64Array | undefined;
  relaxedSlip: Float64Array | undefined;
  filter: QueryFilter;
  exposed?: ReturnType<typeof terrain>;
  surface: (profile: TireEnvelopeContact) => {
    road: Vec;
    conveyor: Vec | undefined;
    friction: number;
  };
}

/** Use a full-width normal load and calibration internally, dividing each
 * resulting wrench by strip count. The overturning stiffness accounts only
 * for width within a strip. Offset normal forces supply the rest. */
export function solveTread({
  world,
  options: o,
  model,
  side,
  body,
  spring,
  carrier,
  center,
  axle,
  down,
  compression,
  initial,
  dt,
  memory,
  relaxedSlip,
  filter,
  exposed,
  surface,
}: TreadInput) {
  const count = o.treadStrips!,
    weight = 1 / count;
  // The Fiala aligning moment uses the complete brush width. Divide
  // its wrench once, along with the other full-width forces.
  const local = model.model === 'chronoFiala' ? model : { ...model, width: model.width! * weight };
  const suspension =
    compression === undefined && !carrier
      ? { travel: spring.restLength, stiffness: spring.stiffness, tire: model }
      : undefined;
  const tread =
    down[1]! < -1e-6
      ? treadContact(
          world,
          center,
          axle,
          spring.radius,
          model.width!,
          count,
          filter,
          suspension,
          exposed
        )
      : { center, compression: 0, samples: [] };
  const damping = suspension
    ? spring.damping
    : (carrier?.tireDamping ?? o.suspension?.tireDamping ?? 0);
  const bristles = new Float64Array(2 * count);
  let normalLoad = 0,
    force = [0, 0, 0],
    moment = [0, 0, 0],
    couple = [0, 0, 0],
    meanDepth = 0,
    rollingTorque = 0,
    axleTorque = 0;
  let peak: VehicleTreadStrip | undefined;
  const strips: VehicleTreadStrip[] = [];
  for (const sample of tread.samples) {
    const { index, envelope: e } = sample;
    const { normal } = e.hit;
    if (dot(normal, down) >= -1e-6) continue;
    const { road, conveyor, friction } = surface(e);
    const relative = sub(velocityAtPoint(world, body, e.center), road);
    const load = radialForce(model, spring.radius, e.depth) - damping * dot(relative, normal);
    if (!Number.isFinite(load)) throw new RangeError('tread load overflow');
    if (load <= 0) continue;
    const velocity = conveyor ? sub(relative, conveyor) : relative;
    const input = {
      radius: spring.radius,
      normalLoad: load,
      friction,
      longitudinalSpeed: dot(velocity, e.forward),
      lateralSpeed: dot(velocity, e.lateral),
      angularSpeed: initial,
      camber: e.camber,
      side,
      deflection: e.depth,
      time: world.time,
    };
    const law = prepareTread(
      local,
      input,
      memory ? [memory[2 * index]!, memory[2 * index + 1]!] : undefined,
      pac02Transport(relaxedSlip, 2 * index, dt)
    );
    const full = law.evaluate(input);
    const tire = {
      ...full,
      ...(full.rollingTorque !== undefined && { rollingTorque: full.rollingTorque * weight }),
      longitudinalForce: full.longitudinalForce * weight,
      lateralForce: full.lateralForce * weight,
      aligningMoment: full.aligningMoment * weight,
      overturningMoment: full.overturningMoment! * weight,
    };
    bristles.set(law.advance(input, dt), 2 * index);
    const share = load * weight;
    const rolling =
      model.model === 'pac02' || model.model === 'chronoFiala'
        ? tire.rollingTorque!
        : model.model === 'pac89'
          ? -pac89RollingLimit(model, share, law.effectiveRadius, input.longitudinalSpeed) *
            Math.sign(initial)
          : -(model.rollingResistance ?? 0) *
            share *
            spring.radius *
            Math.tanh(initial) *
            law.startup;
    const f = add(
      scale(normal, share),
      add(scale(e.forward, tire.longitudinalForce), scale(e.lateral, tire.lateralForce))
    );
    const m = add(
      scale(e.forward, tire.overturningMoment),
      add(scale(normal, tire.aligningMoment), scale(e.lateral, rolling))
    );
    const strip = {
      ...sample,
      normalLoad: share,
      friction,
      force: f,
      couple: m,
      tire,
      rollingTorque: rolling,
    };
    if (!Object.values(tire).every(Number.isFinite)) throw new RangeError('tread force overflow');
    strips.push(strip);
    if (!peak || share > peak.normalLoad) peak = strip;
    normalLoad += share;
    force = add(force, f);
    couple = add(couple, m);
    moment = add(moment, m);
    for (const support of e.supports)
      moment = add(moment, scale(cross(sub(support.hit.point, tread.center), f), support.weight));
    meanDepth += e.depth * weight;
    rollingTorque += rolling;
    axleTorque += rolling - law.effectiveRadius * tire.longitudinalForce;
  }
  const contact = peak && {
    hit: peak.envelope.hit,
    normalLoad,
    force,
    compression: compression ?? tread.compression,
  };
  const total = (key: keyof TireForces, average = false) =>
    strips.reduce(
      (sum, strip) => sum + strip.tire[key]! * (average ? strip.normalLoad / normalLoad : 1),
      0
    );
  const tire = peak && {
    longitudinalForce: total('longitudinalForce'),
    lateralForce: total('lateralForce'),
    aligningMoment: total('aligningMoment'),
    overturningMoment: total('overturningMoment'),
    ...((model.model === 'pac02' || model.model === 'chronoFiala') && { rollingTorque }),
    ...(model.model === 'pac02' && {
      longitudinalSaturation: total('longitudinalSaturation', true),
      lateralSaturation: total('lateralSaturation', true),
    }),
    ...(relaxedSlip && {
      relaxedSlipRatio: total('relaxedSlipRatio', true),
      relaxedSlipAngle: total('relaxedSlipAngle', true),
      longitudinalRelaxationLength: total('longitudinalRelaxationLength', true),
      lateralRelaxationLength: total('lateralRelaxationLength', true),
    }),
    slipRatio: total('slipRatio', true),
    slipAngle: total('slipAngle', true),
    effectiveRadius: total('effectiveRadius', true),
    camber: total('camber', true),
    utilization: total('utilization', true),
    deflection: meanDepth,
  };
  if (
    ![
      ...force,
      ...moment,
      ...couple,
      ...bristles,
      normalLoad,
      rollingTorque,
      axleTorque,
      meanDepth,
      ...Object.values(tire ?? {}),
    ].every(Number.isFinite)
  )
    throw new RangeError('tread dynamics overflow');
  return {
    bristles,
    contact,
    tire,
    couple,
    rollingTorque,
    tread: {
      center: tread.center,
      moment,
      axleTorque,
      meanDepth,
      strips,
    } satisfies VehicleTreadState,
  };
}

/** One set of road candidates and one height comparison for both solvers.
 * Rebound the column before testing for exposure. Comparing a loaded soil
 * level would uncover buried pavement, then re-bury it on the next step. */
export function mixedTread(
  world: World,
  soil: Soil,
  center: Vec,
  axle: Vec,
  radius: number,
  width: number,
  filter: QueryFilter
) {
  const cast = terrain(world, center, radius, 0, filter, scale(axle, width / 2));
  const exposed = (origin: Vec) => {
    const ray = cast(origin);
    return (u: number, v: number) => {
      const hit = ray(u, v);
      if (!hit) return;
      const [x, y, z] = hit.point;
      const top = soilUnloadedHeight(soil, x, z);
      const roundoff = 32 * Number.EPSILON * Math.max(radius, Math.abs(origin[1]!), Math.abs(y));
      if (top === undefined || y >= top - roundoff) return hit;
      return;
    };
  };
  const atHub = exposed(center);
  const covered = (x: number, z: number) => atHub(x - center[0]!, z - center[2]!) !== undefined;
  return { exposed, covered };
}
