/** Tire forces in a road tangent frame. No external engine state. */
import {
  checkTireRadius,
  checkedTread,
  hasTread,
  prepareTread,
  type TMeasyModel,
  type TMsimpleModel,
  type TreadModel,
} from './tmeasy';
import { type Pac02Model, pac02Transport, readRelaxedSlip } from './pac02';
import { pac89RollingLimit, type Pac89Model } from './pac89';
import { readValue } from './world/validate';
import { fields, scalar } from './continuum/common';

interface TireParameters {
  /** Initial driving force gradient in N per unit slip ratio. */
  readonly longitudinalStiffness: number;
  /** Initial cornering stiffness in N/rad. */
  readonly lateralStiffness: number;
  /** Low-speed denominator in m/s, default 0.5. */
  readonly slipSpeed?: number;
  /** Dimensionless coefficient of rolling resistance, default zero. */
  readonly rollingResistance?: number;
}

/** Model parameters for tire response. */
export type TireModel =
  | TreadModel
  | (TireParameters &
      (
        | {
            readonly model: 'fiala';
            /** Contact width in metres for the aligning moment. Defaults to zero. */
            readonly width?: number;
            /** Sliding grip as a fraction of static grip. Defaults to one. */
            readonly slidingFraction?: number;
          }
        | {
            readonly model: 'pacejka';
            /** Magic Formula C and E factors for the two pure-slip curves. */
            readonly longitudinalShape?: number;
            readonly longitudinalCurvature?: number;
            readonly lateralShape?: number;
            readonly lateralCurvature?: number;
            /** Small-slip pneumatic trail in metres, default zero. */
            readonly trail?: number;
          }
      ));

/** Operating conditions for a tire evaluation. */
export interface TireInput {
  /** Positive normal force in N and coefficient of friction. */
  readonly normalLoad: number;
  readonly friction: number;
  readonly radius: number;
  /** Forward and rightward speeds relative to the road, m/s. */
  readonly longitudinalSpeed: number;
  readonly lateralSpeed: number;
  /** Positive when rolling forward, rad/s. */
  readonly angularSpeed: number;
  /** TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala axle tilt relative to the contact plane (rad). Requires tread width. */
  readonly camber?: number;
  /** TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala geometric compression in metres. Otherwise inferred from load. */
  readonly deflection?: number;
  /** Absolute time for the optional tread startup ramp, seconds. Defaults to zero. */
  readonly time?: number;
  /** PAC02 mounted side. Defaults to the measured side on prescribed wheels. */
  readonly side?: 'left' | 'right';
}

/** Forces returned by the tire model. */
export interface TireForces {
  readonly slipRatio: number;
  /** Radians. Positive for rightward slip. */
  readonly slipAngle: number;
  /** Force on the vehicle in the forward and right directions, N. */
  readonly longitudinalForce: number;
  readonly lateralForce: number;
  /** Moment about the road normal, N m. */
  readonly aligningMoment: number;
  /** Fraction of the available tangential force used, [0,1]. */
  readonly utilization: number;
  /** Loaded rolling radius, m, for TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala. */
  readonly effectiveRadius?: number;
  /** Geometric or estimated radial compression (m). */
  readonly deflection?: number;
  /** Axle tilt above the road (rad), with TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tread width. */
  readonly camber?: number;
  /** Couple about the forward contact axis (N m). */
  readonly overturningMoment?: number;
  /** Signed PAC02 or Chrono Fiala rolling moment (N m). */
  readonly rollingTorque?: number;
  /** PAC02 pure-slip force fractions before combined-slip weighting. */
  readonly longitudinalSaturation?: number;
  readonly lateralSaturation?: number;
  /** PAC02 fitted relaxation lengths at this load and tilt, m. */
  readonly longitudinalRelaxationLength?: number;
  readonly lateralRelaxationLength?: number;
  /** Transported PAC02 ratio and angle (rad) used in the force law.
   * slipRatio and slipAngle remain the kinematic commands. */
  readonly relaxedSlipRatio?: number;
  readonly relaxedSlipAngle?: number;
}

/** Validate once when attaching a tire to a driveline. */
export function checkedTire(tire: TireModel): TireModel {
  if (hasTread(tire)) return checkedTread(tire);
  const common = [
    'model',
    'longitudinalStiffness',
    'lateralStiffness',
    'rollingResistance',
    'slipSpeed',
  ];
  if (tire?.model === 'fiala') {
    fields('tire', tire, [...common, 'width', 'slidingFraction']);
    if (tire.width !== undefined) scalar('width', tire.width, 'nonNegative');
    if (tire.slidingFraction !== undefined)
      scalar('slidingFraction', tire.slidingFraction, 'unitInterval');
  } else if (tire?.model === 'pacejka') {
    fields('tire', tire, [
      ...common,
      'longitudinalShape',
      'longitudinalCurvature',
      'lateralShape',
      'lateralCurvature',
      'trail',
    ]);
    if (tire.trail !== undefined) scalar('trail', tire.trail, 'nonNegative');
    for (const key of ['longitudinalShape', 'lateralShape'] as const) {
      if (tire[key] !== undefined && scalar(key, tire[key]) > 2)
        throw new RangeError(key + ' must not exceed 2');
    }
    for (const key of ['longitudinalCurvature', 'lateralCurvature'] as const) {
      if (tire[key] !== undefined && scalar(key, tire[key], 'finite') > 1)
        throw new RangeError(key + ' must not exceed 1');
    }
  } else
    throw new RangeError(
      'tire model must be fiala, pacejka, tmeasy, tmsimple, pac89, pac02 or chronoFiala'
    );
  scalar('longitudinalStiffness', tire.longitudinalStiffness);
  scalar('lateralStiffness', tire.lateralStiffness);
  if (tire.rollingResistance !== undefined)
    scalar('rollingResistance', tire.rollingResistance, 'nonNegative');
  if (tire.slipSpeed !== undefined) scalar('slipSpeed', tire.slipSpeed);
  return Object.freeze({ ...tire });
}

/** B is determined from dF/ds at zero = B*C*D. */
function magic(slip: number, stiffness: number, peak: number, shape: number, curvature: number) {
  const z = (stiffness * slip) / (shape * peak);
  return peak * Math.sin(shape * Math.atan((1 - curvature) * z + curvature * Math.atan(z)));
}

/** Internal evaluation with detached parameters and validated input. */
export function patchForces(tire: TireModel, input: TireInput): TireForces {
  if (hasTread(tire)) return prepareTread(tire, input).evaluate(input);
  const { longitudinalSpeed: vx, lateralSpeed: vy, angularSpeed, radius } = input;
  const denominator = Math.max(Math.abs(vx), tire.slipSpeed ?? 0.5);
  const slipRatio = (radius * angularSpeed - vx) / denominator;
  const slope = vy / denominator;
  const slipAngle = Math.atan2(vy, denominator);
  let peak = input.normalLoad * input.friction;
  let fx = 0,
    fy = 0,
    moment = 0;
  if (peak > 0 && tire.model === 'fiala') {
    peak *= 1 - (1 - (tire.slidingFraction ?? 1)) * Math.min(1, Math.hypot(slipRatio, slope));
    const grip = peak;
    if (grip > 0) {
      // The longitudinal branch joins its linear tangent at half the limiting force.
      const demand = tire.longitudinalStiffness * slipRatio;
      fx =
        Math.abs(demand) <= grip / 2
          ? demand
          : Math.sign(demand) * grip * (1 - grip / (4 * Math.abs(demand)));
      // Fraction of the contact patch still adhering to the road.
      const h = Math.max(0, 1 - (tire.lateralStiffness * Math.abs(slope)) / (3 * grip));
      fy = -Math.sign(slope) * grip * (1 - h * h * h);
      moment = Math.sign(slope) * grip * (tire.width ?? 0) * (1 - h) * h * h * h;
    }
  } else if (peak > 0 && tire.model === 'pacejka') {
    fx = magic(
      slipRatio,
      tire.longitudinalStiffness,
      peak,
      tire.longitudinalShape ?? 1.65,
      tire.longitudinalCurvature ?? 0.97
    );
    fy = -magic(
      slipAngle,
      tire.lateralStiffness,
      peak,
      tire.lateralShape ?? 1.3,
      tire.lateralCurvature ?? 0.9
    );
    moment = -fy * (tire.trail ?? 0) * (1 - Math.abs(fy) / peak);
  }
  // Share a single Coulomb disk. Projecting both forces by the same ratio
  // preserves their direction and reduces the aligning moment consistently.
  const demand = Math.hypot(fx, fy);
  const scale = demand > peak ? peak / demand : 1;
  return {
    slipRatio,
    slipAngle,
    longitudinalForce: fx * scale,
    lateralForce: fy * scale,
    aligningMoment: moment * scale,
    utilization: peak > 0 ? Math.min(1, demand / peak) : 0,
  };
}

function validateInput(input: TireInput, model: TireModel) {
  fields('tire input', input, [
    'radius',
    'normalLoad',
    'friction',
    'angularSpeed',
    'longitudinalSpeed',
    'lateralSpeed',
    'camber',
    'deflection',
    'time',
    'side',
  ]);
  scalar('radius', input.radius);
  if (hasTread(model)) checkTireRadius(model, input.radius);
  if (input.time !== undefined) {
    if (model.model !== 'tmeasy' && model.model !== 'tmsimple')
      throw new RangeError('time requires TMeasy or TMsimple');
    scalar('time', input.time, 'nonNegative');
  }
  if (
    input.side !== undefined &&
    (model.model !== 'pac02' || (input.side !== 'left' && input.side !== 'right'))
  )
    throw new RangeError('mounted side requires a PAC02 tire and left or right');
  if (input.camber !== undefined) {
    if (!hasTread(model) || !model.width)
      throw new RangeError(
        'camber requires TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala tire width'
      );
    if (Math.abs(scalar('camber', input.camber, 'finite')) >= Math.PI / 2)
      throw new RangeError('camber outside upright range');
  }
  if (input.deflection !== undefined) {
    if (!hasTread(model))
      throw new RangeError('deflection requires TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala');
    if (scalar('deflection', input.deflection, 'nonNegative') > input.radius)
      throw new RangeError('deflection exceeds radius');
  }
  for (const key of ['normalLoad', 'friction'] as const) scalar(key, input[key], 'nonNegative');
  for (const key of ['angularSpeed', 'longitudinalSpeed', 'lateralSpeed'] as const)
    scalar(key, input[key], 'finite');
  scalar('peak traction', input.normalLoad * input.friction, 'nonNegative');
}

/** Evaluate one prescribed wheel state, using an initially relaxed tread.
 * Transient PAC02 requires stepPac02Tire with both histories and a timestep. */
export function evaluateTire(tire: TireModel, input: TireInput): TireForces {
  const model = checkedTire(tire);
  validateInput(input, model);
  const result = patchForces(model, input);
  if (!Object.values(result).every(Number.isFinite)) throw new RangeError('tire force overflow');
  return result;
}

/** Prescribed TMeasy wheel. Carry next into the next call as longitudinal
 * and lateral tread displacement, in metres. The input is never modified. */
export function stepTMeasyTire(
  tire: TMeasyModel,
  input: TireInput,
  bristles: readonly number[],
  dt: number
) {
  if (tire.model !== 'tmeasy') throw new RangeError('expected a TMeasy tire');
  return stepTread(tire, input, bristles, dt);
}

/** One TMsimple tire update. Feed next back as the two tread displacements in metres. */
export function stepTMsimpleTire(
  tire: TMsimpleModel,
  input: TireInput,
  bristles: readonly number[],
  dt: number
) {
  if (tire.model !== 'tmsimple') throw new RangeError('expected a TMsimple tire');
  return stepTread(tire, input, bristles, dt);
}
/** One PAC89 step. Carry next as longitudinal and lateral road-frame
 * displacements in metres, including during reverse and standstill. */
export function stepPac89Tire(
  tire: Pac89Model,
  input: TireInput,
  bristles: readonly number[],
  dt: number
) {
  if (tire.model !== 'pac89') throw new RangeError('expected a PAC89 tire');
  return stepTread(tire, input, bristles, dt);
}

/** One PAC02 exchange with longitudinal and lateral road-frame displacement memory in metres.
 * For a transient tire, pass [0,0] as the fifth argument initially and
 * nextSlip thereafter. Carry next as the independent bristle memory. */
export function stepPac02Tire(
  tire: Pac02Model,
  input: TireInput,
  bristles: readonly number[],
  dt: number,
  previousSlip?: readonly number[]
) {
  if (tire.model !== 'pac02') throw new RangeError('expected a PAC02 tire');
  if (tire.relaxation === undefined && previousSlip !== undefined)
    throw new RangeError('slip memory requires PAC02 relaxation');
  const transport =
    tire.relaxation !== undefined
      ? pac02Transport(readRelaxedSlip(previousSlip, 2), 0, dt)
      : undefined;
  const result = stepTread(tire, input, bristles, dt, transport);
  return {
    ...result,
    ...(transport && { nextSlip: [result.relaxedSlipRatio!, result.relaxedSlipAngle!] as const }),
  };
}
function stepTread(
  tire: TreadModel,
  input: TireInput,
  bristles: readonly number[],
  dt: number,
  transport?: ReturnType<typeof pac02Transport>
) {
  const model = checkedTread(tire);
  validateInput(input, model);
  scalar('tire timestep', dt);
  const state = readValue('bristles', bristles, { components: 2, rule: 'finite' }) as [
    number,
    number,
  ];
  const law = prepareTread(model, input, state, transport);
  const result = law.evaluate(input);
  const next = law.advance(input, dt);
  const rollingTorque =
    model.model === 'pac02' || model.model === 'chronoFiala'
      ? result.rollingTorque!
      : model.model === 'pac89'
        ? -pac89RollingLimit(
            model,
            input.normalLoad,
            law.effectiveRadius,
            input.longitudinalSpeed
          ) * Math.sign(input.angularSpeed)
        : -(model.rollingResistance ?? 0) *
          input.radius *
          input.normalLoad *
          Math.tanh(input.angularSpeed) *
          law.startup;
  if (![...Object.values(result), ...next, rollingTorque].every(Number.isFinite))
    throw new RangeError('tire force overflow');
  return { ...result, rollingTorque, next };
}
