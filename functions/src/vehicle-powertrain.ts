/** A speed-mapped engine and automatic or manually held transmission. */
import { fields, scalar } from './continuum/common';
import { readValue } from './world/validate';

type Curve = readonly (readonly number[])[];
export interface AutomaticTransmissionOptions {
  /** [engine rpm, torque in N m] at zero throttle. Signed engine braking is allowed. */
  readonly closedThrottle: Curve;
  /** [downshift rpm, upshift rpm] per forward gear. Empty for a normalized CVT. */
  readonly shiftBands: Curve;
  /** Continuous ratio range instead of shift bands. */
  readonly cvt?: CVTRange;
  /** Maximum map sampling speed in rpm. Also the cutoff with maxPower. Defaults to the last full-throttle knot. */
  readonly maxRpm?: number;
  /** Limit full-throttle power (W) and cut positive torque at maxRpm. */
  readonly maxPower?: number;
  /** Torque interruption per shift between engaged ratios, seconds. Default zero. */
  readonly shiftTime?: number;
  /** Select a physical engine rotor and this clutch capacity in N m. */
  readonly clutchTorque?: number;
  /** Initial physical rotor speed, rad/s. Defaults to zero. */
  readonly initialSpeed?: number;
}

/** Vehicle-side speeds at the gearbox output before the final drive.
 * The sole forward gear supplies the starting reduction. */
export interface CVTRange {
  /** Start and end of variation, in rad/s. */
  readonly startSpeed: number;
  readonly endSpeed: number;
  /** Positive end reduction, smaller than the starting reduction. */
  readonly endReduction: number;
}

/** Compact CVT input. The created controller always exposes a shiftBands array. */
export interface CVTTransmissionOptions extends Omit<AutomaticTransmissionOptions, 'shiftBands'> {
  readonly cvt: CVTRange;
  readonly shiftBands?: never;
}

/** Current unsigned variable ratio and speed before the final drive. */
export interface CVTState {
  readonly speed: number;
  /** Fraction through the range, from zero at low speed to one at high speed. */
  readonly progress: number;
  /** Engine speed divided by gearbox output speed, before final reduction. */
  readonly reduction: number;
}

/** Reduction ratios are input speed divided by output speed. */
export interface MappedPowertrainOptions {
  /** [engine rpm, torque in N m] at full throttle. */
  readonly torqueCurve: Curve;
  readonly gears: readonly number[];
  readonly reverseRatio: number;
  readonly finalDrive: number;
  readonly efficiency: number;
  readonly automatic: AutomaticTransmissionOptions;
  /** Physical rotor inertia and equivalent driven inertia (kg m²), required with a clutch. */
  readonly drivetrainInertia?: number;
  readonly outputInertia?: number;
}

/** Compact creation options which omit the empty CVT shift schedule. */
export interface CVTPowertrainOptions extends Omit<MappedPowertrainOptions, 'automatic'> {
  readonly automatic: CVTTransmissionOptions;
}

export interface PowertrainState {
  /** Current gear and remaining torque interruption (s). */
  readonly gear: number;
  readonly shiftRemaining: number;
  /** Last gearbox input speed in rad/s and last mapped engine torque in N m. */
  readonly shaftSpeed: number;
  readonly engineTorque: number;
  /** Physical flywheel speed in rad/s and accumulated ideal clutch dissipation in J. */
  readonly rotorSpeed?: number;
  readonly clutchHeat?: number;
}

/** Reusable controller. All evolving fields are contained in the serializable state. */
export interface MappedPowertrain {
  readonly options: MappedPowertrainOptions;
  state: PowertrainState;
}

export interface PowertrainInput {
  /** Signed output speed after final reduction, in rad/s. */
  readonly speed: number;
  readonly throttle: number;
  /** Automatic forward, or a requested gear. Reverse is −1 and neutral is zero. */
  readonly gear: 'auto' | number;
  /** Physical clutch pressure fraction, from released (0) to engaged (1, default). */
  readonly clutch?: number;
}

export interface PowertrainTelemetry {
  readonly gear: number;
  readonly shifted: boolean;
  /** Present only for a continuously variable transmission. */
  readonly cvt?: CVTState;
  readonly ratio: number;
  /** Effective clutch fraction this step, including timed interruptions. */
  readonly engagement: number;
  /** Map sample rpm (actual rpm with maxPower) and engine torque in N m. */
  readonly rpm: number;
  readonly engineTorque: number;
  /** Torque reaching the gearbox input and signed output torque after reduction, N m. */
  readonly inputTorque: number;
  readonly outputTorque: number;
  /** Slip work converted to heat during this step only, J. */
  readonly slipWork: number;
  /** Physical mode only. Gear losses during the free clutch impulse in J. */
  readonly gearLoss?: number;
  /** Detached update returned by previewPowertrain and recorded by advancePowertrain. */
  readonly state: PowertrainState;
}

function curve(name: string, data: Curve) {
  if (!Array.isArray(data) || data.length < 2)
    throw new TypeError(name + ' needs at least two samples');
  let last = -1;
  return Object.freeze(
    Array.from(data, (row) => {
      const sample = readValue(name, row, { components: 2, rule: 'finite' });
      if (sample[0]! < 0 || sample[0]! <= last)
        throw new RangeError(name + ' needs increasing nonnegative rpm');
      last = sample[0]!;
      return Object.freeze(sample);
    })
  );
}

function sample(map: Curve, rpm: number) {
  if (rpm <= map[0]![0]!) return map[0]![1]!;
  for (let i = 1; i < map.length; i++) {
    const a = map[i - 1]!,
      b = map[i]!;
    if (rpm <= b[0]!) {
      const u = (rpm - a[0]!) / (b[0]! - a[0]!);
      return a[1]! + u * (b[1]! - a[1]!);
    }
  }
  return map.at(-1)![1]!;
}

function transmission(
  a: AutomaticTransmissionOptions | CVTTransmissionOptions,
  gears: readonly number[],
  closedThrottle: Curve
) {
  if (a.cvt !== undefined) {
    if (
      (a.shiftBands !== undefined && (!Array.isArray(a.shiftBands) || a.shiftBands.length !== 0)) ||
      gears.length !== 1
    )
      throw new RangeError('CVT requires one starting gear and no shift bands');
    fields('cvt', a.cvt, ['startSpeed', 'endSpeed', 'endReduction']);
    const { startSpeed, endSpeed, endReduction } = a.cvt;
    scalar('CVT start speed', startSpeed, 'nonNegative');
    scalar('CVT end speed', endSpeed);
    scalar('CVT end reduction', endReduction);
    if (startSpeed >= endSpeed || endReduction >= gears[0]!)
      throw new RangeError('CVT speed must increase and reduction must decrease');
    return Object.freeze({
      ...a,
      closedThrottle,
      shiftBands: Object.freeze([]),
      cvt: Object.freeze({ ...a.cvt }),
    });
  }
  if (!Array.isArray(a.shiftBands) || a.shiftBands.length !== gears.length)
    throw new RangeError('expected a shift band for each forward gear');
  const shiftBands = Object.freeze(
    Array.from(a.shiftBands, (row) => {
      const pair = readValue('shift band', row, { components: 2, rule: 'nonNegative' });
      if (pair[0]! >= pair[1]!) throw new RangeError('shift band must increase');
      return Object.freeze(pair);
    })
  );
  return Object.freeze({ ...a, closedThrottle, shiftBands });
}

/** Validate and detach maps and ratios. Initial gear is first, with no previous exchange. */
export function createMappedPowertrain(
  options: MappedPowertrainOptions | CVTPowertrainOptions
): MappedPowertrain;
export function createMappedPowertrain(options: MappedPowertrainOptions): MappedPowertrain;
export function createMappedPowertrain(
  options: MappedPowertrainOptions | CVTPowertrainOptions
): MappedPowertrain {
  fields('mapped powertrain', options, [
    'torqueCurve',
    'gears',
    'reverseRatio',
    'finalDrive',
    'efficiency',
    'automatic',
    'drivetrainInertia',
    'outputInertia',
  ]);
  const a = options.automatic;
  fields('automatic transmission', a, [
    'closedThrottle',
    'shiftBands',
    'cvt',
    'maxRpm',
    'maxPower',
    'shiftTime',
    'clutchTorque',
    'initialSpeed',
  ]);
  const torqueCurve = curve('torqueCurve', options.torqueCurve);
  const closedThrottle = curve('closedThrottle', a.closedThrottle);
  if (!Array.isArray(options.gears) || !options.gears.length)
    throw new TypeError('expected forward gears');
  const gears = Object.freeze(Array.from(options.gears, (r) => scalar('gear', r)));
  scalar('reverseRatio', options.reverseRatio);
  scalar('finalDrive', options.finalDrive);
  scalar('efficiency', options.efficiency, 'unitInterval');
  const automatic = transmission(a, gears, closedThrottle);
  if (a.maxPower !== undefined) scalar('maximum engine power', a.maxPower);
  if (a.maxRpm !== undefined) scalar('maximum rpm', a.maxRpm);
  if (a.shiftTime !== undefined) scalar('shift time', a.shiftTime, 'nonNegative');
  const physical = a.clutchTorque !== undefined;
  if (physical) {
    scalar('clutch torque', a.clutchTorque);
    scalar('drivetrainInertia', options.drivetrainInertia);
    scalar('outputInertia', options.outputInertia);
    scalar('transmission efficiency', options.efficiency);
    if (a.initialSpeed !== undefined) scalar('initial speed', a.initialSpeed, 'finite');
  } else if (
    a.initialSpeed !== undefined ||
    options.outputInertia !== undefined ||
    (options.drivetrainInertia !== undefined && options.drivetrainInertia !== 0)
  ) {
    throw new RangeError('rotor speed and inertia require clutchTorque');
  }
  return {
    options: Object.freeze({ ...options, torqueCurve, gears, automatic }),
    state: Object.freeze({
      gear: 1,
      shiftRemaining: 0,
      shaftSpeed: 0,
      engineTorque: 0,
      ...(physical && { rotorSpeed: a.initialSpeed ?? 0, clutchHeat: 0 }),
    }),
  };
}

function validGear(o: MappedPowertrainOptions, gear: number) {
  if (!Number.isInteger(gear) || gear < -1 || gear > o.gears.length)
    throw new RangeError('Unavailable gear');
  return gear;
}

/** Restore the entire controller without changing its configuration. */
export function setPowertrainState(p: MappedPowertrain, state: PowertrainState): void {
  const a = p.options.automatic;
  const physical = a.clutchTorque !== undefined;
  fields('powertrain state', state, [
    'gear',
    'shiftRemaining',
    'shaftSpeed',
    'engineTorque',
    ...(physical ? ['rotorSpeed', 'clutchHeat'] : []),
  ]);
  validGear(p.options, state.gear);
  scalar('shaft speed', state.shaftSpeed, 'finite');
  scalar('engine torque', state.engineTorque, 'finite');
  if (physical) {
    scalar('rotor speed', state.rotorSpeed, 'finite');
    scalar('clutch heat', state.clutchHeat, 'nonNegative');
  }
  if (
    scalar('remaining shift', state.shiftRemaining, 'nonNegative') > (a.shiftTime ?? 0) ||
    (state.gear === 0 &&
      (state.shiftRemaining !== 0 || ((physical || !a.cvt) && state.shaftSpeed !== 0))) ||
    (a.cvt && !physical && state.shaftSpeed < 0)
  )
    throw new RangeError('inconsistent powertrain state');
  p.state = Object.freeze({ ...state });
}

const rpmFactor = 30 / Math.PI;

function select(
  o: MappedPowertrainOptions,
  s: PowertrainState,
  requested: PowertrainInput['gear']
) {
  if (requested !== 'auto') return validGear(o, requested);
  if (o.automatic.cvt || s.gear <= 0) return 1;
  if (s.shiftRemaining > 0) return s.gear;
  // Shift on the previous transmission speed, one ratio per synchronization.
  const rpm = Math.abs(s.shaftSpeed) * rpmFactor;
  const band = o.automatic.shiftBands[s.gear - 1]!;
  if (rpm > band[1]! && s.gear < o.gears.length) return s.gear + 1;
  if (rpm < band[0]! && s.gear > 1) return s.gear - 1;
  return s.gear;
}

// Chrono interpolates output/input, the reciprocal of a PhysJS reduction.
// The ratio follows current shaft speed, with no timing or stored gear phase.
function variator(
  o: MappedPowertrainOptions,
  range: CVTRange,
  output: number,
  gear: number
): CVTState {
  const speed = scalar('CVT speed', Math.abs(output) * o.finalDrive, 'finite');
  const progress = Math.max(
    0,
    Math.min(1, (speed - range.startSpeed) / (range.endSpeed - range.startSpeed))
  );
  const start = o.gears[0]!;
  const reduction =
    progress === 0
      ? start
      : progress === 1
        ? range.endReduction
        : 1 / ((1 - progress) / start + progress / range.endReduction);
  // A distinct final reverse range scales both end reductions equally.
  return {
    speed,
    progress,
    reduction: scalar('CVT reduction', gear < 0 ? reduction * (o.reverseRatio / start) : reduction),
  };
}

/** Preview one synchronization with no mutation, including any clutch impulse. */
export function previewPowertrain(
  p: MappedPowertrain,
  input: PowertrainInput,
  dt: number
): PowertrainTelemetry {
  fields('powertrain command', input, ['throttle', 'speed', 'gear', 'clutch']);
  const { options: o, state: s } = p,
    a = o.automatic;
  const throttle = scalar('throttle', input.throttle, 'unitInterval');
  const speed = scalar('output speed', input.speed, 'finite');
  scalar('step', dt);
  const physical = a.clutchTorque !== undefined;
  if (!physical && input.clutch !== undefined)
    throw new RangeError('clutch command requires clutchTorque');
  const pressure = input.clutch === undefined ? 1 : scalar('clutch', input.clutch, 'unitInterval');
  const gear = select(o, s, input.gear);
  const cvt = a.cvt ? variator(o, a.cvt, speed, gear) : undefined;
  const ratio = scalar(
    'drive ratio',
    o.finalDrive *
      (gear === 0
        ? 0
        : gear < 0
          ? -(cvt?.reduction ?? o.reverseRatio)
          : (cvt?.reduction ?? o.gears[gear - 1]!)),
    'finite'
  );
  const shifted = gear !== s.gear;
  const wait = shifted ? (gear && s.gear ? (a.shiftTime ?? 0) : 0) : s.shiftRemaining;
  const remaining = wait - dt;
  const shiftRemaining = remaining > Number.EPSILON * 8 * (a.shiftTime ?? 0) ? remaining : 0;
  const engagement = gear === 0 ? 0 : pressure * (1 - Math.min(1, wait / dt));
  // The native simple CVT samples positive motor speed in every drive
  // mode, including neutral. Physical clutches use signed slip instead.
  const shaftSpeed = scalar(
    'shaft speed',
    cvt && !physical
      ? cvt.speed * cvt.reduction
      : gear === 0
        ? 0
        : (physical ? speed : Math.abs(speed)) * ratio,
    'finite'
  );
  const motorSpeed = Math.max(0, s.rotorSpeed ?? s.shaftSpeed);
  const limit = a.maxRpm ?? o.torqueCurve.at(-1)![0]!;
  const actual = motorSpeed * rpmFactor;
  const rpm =
    a.maxPower === undefined ? Math.min(actual, limit) : scalar('powertrain rpm', actual, 'finite');
  const point = Math.min(rpm, limit);
  const closed = sample(a.closedThrottle, point);
  let full = sample(o.torqueCurve, point);
  // Clip the full-throttle envelope before blending. Above cutoff only
  // the signed braking portion can remain. Avoid division at rest.
  if (a.maxPower !== undefined) {
    if (rpm >= limit) full = Math.min(full, 0);
    else if (motorSpeed > 0) full = Math.min(full, a.maxPower / motorSpeed);
  }
  const engineTorque = scalar('mapped torque', closed + throttle * (full - closed), 'finite');
  // A massless mapped gearbox exchanges the last computed engine torque.
  let inputTorque = engagement * s.engineTorque,
    slipWork = 0,
    efficiency = o.efficiency;
  let gearLoss: number | undefined;
  let rotor: Pick<PowertrainState, 'rotorSpeed' | 'clutchHeat'> = {};
  if (physical) {
    const J = o.drivetrainInertia!;
    const free = scalar('free rotor speed', s.rotorSpeed! + (engineTorque * dt) / J, 'finite');
    const slip = scalar('clutch slip', free - shaftSpeed, 'finite');
    const limit = a.clutchTorque! * engagement;
    // Choose losses using the mean speed through the impulse. Multiplying
    // by efficiency on back-drive would supply energy to the combined system.
    function solve(factor: number) {
      const reflected = (ratio * ratio * factor) / o.outputInertia!;
      const inverse = scalar('relative inverse inertia', 1 / J + reflected);
      const demand = slip / scalar('clutch response', dt * inverse);
      const torque = Math.max(-limit, Math.min(limit, demand));
      const impulse = dt * torque;
      const work = impulse * (shaftSpeed + 0.5 * reflected * impulse);
      return { factor, torque, impulse, inverse, work };
    }
    let result = solve(efficiency);
    if (efficiency < 1 && result.work < 0) {
      const reverse = solve(1 / efficiency);
      // A step spanning a reversal can have no consistent loss direction.
      // The lossless impulse is passive and preserves the lock condition.
      result = reverse.work <= 0 ? reverse : solve(1);
    }
    const { inverse, impulse } = result;
    inputTorque = result.torque;
    efficiency = result.factor;
    gearLoss = scalar('gear loss', Math.max(0, (1 - efficiency) * result.work), 'nonNegative');
    const rotorSpeed = scalar('flywheel speed', free - impulse / J, 'finite');
    // Integral of the slip during the projected impulse, including lock-up.
    slipWork = scalar(
      'clutch work',
      Math.max(0, impulse * (slip - 0.5 * inverse * impulse)),
      'nonNegative'
    );
    rotor = {
      rotorSpeed,
      clutchHeat: scalar('clutch heat', s.clutchHeat! + slipWork, 'nonNegative'),
    };
  }
  const outputTorque = scalar('powertrain torque', inputTorque * ratio * efficiency, 'finite');
  const state = Object.freeze({ gear, shiftRemaining, shaftSpeed, engineTorque, ...rotor });
  return {
    gear,
    shifted,
    ...(cvt && { cvt }),
    ratio,
    engagement,
    rpm,
    engineTorque,
    inputTorque,
    outputTorque,
    slipWork,
    ...(gearLoss !== undefined && { gearLoss }),
    state,
  };
}

/** Advance a standalone transmission, for example at a tracked vehicle's carrier. */
export function advancePowertrain(
  p: MappedPowertrain,
  input: PowertrainInput,
  dt: number
): PowertrainTelemetry {
  const result = previewPowertrain(p, input, dt);
  p.state = result.state;
  return result;
}
