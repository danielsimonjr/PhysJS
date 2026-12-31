/** Catalog validation shared by joint construction and live control updates. */
import { quaternionNormalize } from '@danielsimonjr/mathts-functions';
import type {
  JointDescriptor,
  JointTypeRecord,
  NumericInput,
  World,
} from '@danielsimonjr/physjs-core';
import { unit } from '../collision/vector';
import { readWorldVector } from '../world/planar';
import { readValue, rejectUnknownKeys, requireRecord } from '../world/validate';

/** Reads parameter `name` of `row`, or `undefined` when it is optional and omitted. */
export function param(
  row: JointTypeRecord,
  descriptor: Partial<JointDescriptor>,
  name: string
): number[] | undefined {
  const schema = row.params[name];
  if (schema === undefined) return undefined;
  const value = (descriptor as unknown as Record<string, unknown>)[name];
  if (value === undefined && schema.optional === true) return undefined;
  return readValue(`${row.name}.${name}`, value, schema);
}

/** Resolve joint travel limits. */
export function stops(row: JointTypeRecord, values: NumericInput | undefined, continuous = false) {
  if (values === undefined) return {};
  const [lower, upper] = readValue('limits', values, row.params.limits!) as [number, number];
  if (row.linear === 'distance' && lower < 0)
    throw new RangeError('distance limits cannot be negative');
  if (lower > upper) throw new RangeError('lower joint limit must not exceed upper limit');
  if (!continuous && row.drive === 'angular' && (lower <= -Math.PI || upper >= Math.PI)) {
    throw new RangeError('angular limits must be strictly between -pi and pi');
  }
  return { limits: [lower, upper] as const };
}

/** Validate the motor settings for the joint. */
export function motor(
  row: JointTypeRecord,
  speed: number | undefined,
  maxEffort: number | undefined
) {
  if (speed === undefined && maxEffort === undefined) return {};
  const name =
    row.drive === 'linear' || row.drive === 'cylindrical' ? 'maxMotorForce' : 'maxMotorTorque';
  readValue('motorSpeed', speed, row.params.motorSpeed!);
  readValue(name, maxEffort, row.params[name]!);
  return { motor: { speed: speed!, maxEffort: maxEffort! } };
}

/** Resolve servo controls for the selected joint. */
export function servo(
  row: JointTypeRecord,
  target: number,
  stiffness: number,
  damping: number,
  maxEffort: number,
  continuous = false
) {
  if (!row.params.motorTarget) throw new RangeError('joint has no position drive');
  readValue('motorTarget', target, row.params.motorTarget);
  readValue('motorStiffness', stiffness, row.params.motorStiffness!);
  readValue('motorDamping', damping, row.params.motorDamping!);
  if (stiffness === 0 && damping === 0)
    throw new RangeError('zero stiffness requires positive damping');
  readValue('maxEffort', maxEffort, { components: 1, scalar: true, rule: 'nonNegative' });
  if (!continuous && row.drive === 'angular' && Math.abs(target) >= Math.PI)
    throw new RangeError('angular target must lie between -pi and pi');
  return { servo: { target, stiffness, damping, maxEffort } };
}

/** Build drive settings for multiple axes. */
export function vectorDrive(world: World, row: JointTypeRecord, d: MotorDrive) {
  const command = (angular: boolean) => {
    const value = angular ? d.angularVelocity : d.linearVelocity;
    const label = angular ? 'angularVelocity' : 'linearVelocity';
    const cap = param(row, d, angular ? 'maxMotorTorque' : 'maxMotorForce')?.[0];
    if (value === undefined && cap === undefined) return;
    if (value === undefined || cap === undefined)
      throw new TypeError(label + ' and its effort cap are both required');
    const velocity =
      angular && world.dims === 2
        ? [0, 0, readValue(label, value, { components: 1, rule: 'finite' })[0]!]
        : readWorldVector(world, label, value);
    return { velocity, cap };
  };
  const linearDrive = command(false),
    angularDrive = command(true);

  return { ...(linearDrive ? { linearDrive } : {}), ...(angularDrive ? { angularDrive } : {}) };
}

/** Resolve drive settings from a joint descriptor. */
export function drives(world: World, row: JointTypeRecord, d: JointDescriptor) {
  if (row.linear === 'motor') {
    const v = vectorDrive(world, row, d);
    if (
      !v.linearDrive &&
      !v.angularDrive &&
      d.linearHertz === undefined &&
      d.angularHertz === undefined
    )
      throw new TypeError('motor requires a velocity command or frame spring');
    return v;
  }
  if (!row.drive) return {};
  const cap =
    row.drive === 'linear' || row.drive === 'cylindrical' ? d.maxMotorForce : d.maxMotorTorque;
  if (
    d.motorTarget !== undefined ||
    d.motorStiffness !== undefined ||
    d.motorDamping !== undefined
  ) {
    if (d.motorSpeed !== undefined) throw new TypeError('choose one motor mode');
    return servo(
      row,
      d.motorTarget!,
      d.motorStiffness!,
      d.motorDamping === undefined ? 0 : d.motorDamping,
      cap!,
      d.continuousAngle
    );
  }
  return motor(row, d.motorSpeed, cap);
}

/** Check angular limits against the joint definition. */
export function angularLimits(
  row: JointTypeRecord,
  name: 'steeringLimits' | 'twistLimits',
  input?: NumericInput
) {
  if (input === undefined) return;
  const pair = readValue(name, input, row.params[name]!) as [number, number];
  const max = name === 'twistLimits' ? 0.99 * Math.PI : Math.PI;
  if (pair[0] > pair[1] || pair[0] < -max || pair[1] > max)
    throw new RangeError(name + ' must be ordered within [' + -max + ', ' + max + ']');
  return pair;
}

/** Target controls for a spherical joint. */
export type SphericalDrive = Pick<
  JointDescriptor,
  'hertz' | 'dampingRatio' | 'targetRotation' | 'motorVelocity' | 'maxMotorTorque'
>;
/** Bounds on spherical joint rotation. */
export type SphericalLimits = Pick<JointDescriptor, 'coneAngle' | 'twistLimits'>;
/** Controls for a steering joint. */
export type SteeringDrive = Pick<
  JointDescriptor,
  'steeringHertz' | 'steeringDampingRatio' | 'maxSteeringTorque'
>;

/** Resolve frequency settings for the joint. */
export function frequency(
  row: JointTypeRecord,
  d: Partial<JointDescriptor>,
  mode: 'spring' | 'steering' | 'suspension' | 'linear' | 'angular'
) {
  const hertz = param(row, d, mode === 'spring' ? 'hertz' : mode + 'Hertz')?.[0];
  const ratio = param(row, d, mode === 'spring' ? 'dampingRatio' : mode + 'DampingRatio')?.[0];
  if (hertz === undefined) {
    if (ratio !== undefined) throw new TypeError(mode + ' damping ratio requires a frequency');
    return;
  }
  return { hertz, dampingRatio: ratio ?? 0 };
}

/** Check the drive for a spherical joint. */
export function sphericalDrive(row: JointTypeRecord, d: SphericalDrive) {
  const velocity = param(row, d, 'motorVelocity');
  const cap = param(row, d, 'maxMotorTorque')?.[0];
  if ((velocity === undefined) !== (cap === undefined))
    throw new TypeError('motorVelocity and maxMotorTorque are both required');
  const spec = frequency(row, d, 'spring');
  const target = param(row, d, 'targetRotation');
  if (target && !spec) throw new TypeError('targetRotation requires hertz');
  if (target && Math.hypot(...target) === 0) throw new RangeError('targetRotation cannot be zero');
  return {
    ...(velocity ? { angularDrive: { velocity, cap: cap! } } : {}),
    ...(spec
      ? { rotationSpring: { ...spec, target: quaternionNormalize(target ?? [1, 0, 0, 0]) } }
      : {}),
  };
}

/** Resolve the rotation limits of a spherical joint. */
export function sphericalLimits(row: JointTypeRecord, d: SphericalLimits) {
  const coneAngle = param(row, d, 'coneAngle')?.[0];
  if (coneAngle !== undefined && coneAngle > Math.PI)
    throw new RangeError('coneAngle must be in [0, pi]');
  const twistLimits = angularLimits(row, 'twistLimits', d.twistLimits);
  return {
    ...(coneAngle !== undefined ? { coneAngle } : {}),
    ...(twistLimits ? { twistLimits } : {}),
  };
}

/** Validate the drive for a steering joint. */
export function steeringDrive(row: JointTypeRecord, d: SteeringDrive) {
  const steeringSpring = frequency(row, d, 'steering');
  const maxSteeringTorque = param(row, d, 'maxSteeringTorque')?.[0];
  return {
    ...(steeringSpring ? { steeringSpring } : {}),
    ...(maxSteeringTorque !== undefined ? { maxSteeringTorque } : {}),
  };
}

/** Resolve the controls of a mover joint. */
export function moverDrive(
  row: JointTypeRecord,
  d: Pick<JointDescriptor, 'linearVelocity' | 'maxVelocityForce'>
) {
  return { velocity: param(row, d, 'linearVelocity')!, cap: param(row, d, 'maxVelocityForce')! };
}

const springKeys = [
  'hertz',
  'dampingRatio',
  'targetTranslation',
  'targetAngle',
  'restLength',
  'stiffness',
  'damping',
  'springModel',
  'lowerSpringForce',
  'upperSpringForce',
  'linearHertz',
  'linearDampingRatio',
  'angularHertz',
  'angularDampingRatio',
  'maxSpringForce',
  'maxSpringTorque',
] as const;

const SPRING_MODELS = new Set(['explicit', 'force', 'acceleration']);

/** Validate an optional spring integration model. */
export function checkedSpringModel(
  value: unknown
): 'explicit' | 'force' | 'acceleration' | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !SPRING_MODELS.has(value))
    throw new RangeError("springModel must be 'explicit', 'force' or 'acceleration'");
  return value as 'explicit' | 'force' | 'acceleration';
}

/** Spring parameters for a joint. */
export type JointSpring = Pick<JointDescriptor, (typeof springKeys)[number]>;
/** Motor settings for a driven joint. */
export type MotorDrive = Pick<
  JointDescriptor,
  'linearVelocity' | 'angularVelocity' | 'maxMotorForce' | 'maxMotorTorque'
>;

/** Axial, alignment and frame springs are independent of velocity motors. */
export function springSettings(row: JointTypeRecord, d: JointSpring, continuous = false) {
  if (row.params.linearHertz) {
    const frame = (mode: 'linear' | 'angular') => {
      const spring = frequency(row, d, mode);
      const limit = mode === 'linear' ? 'maxSpringForce' : 'maxSpringTorque';
      const cap = param(row, d, limit)?.[0];
      if (row.linear === 'motor' && (spring === undefined) !== (cap === undefined))
        throw new TypeError(mode + 'Hertz and ' + limit + ' are both required');
      return spring && { ...spring, ...(cap === undefined ? {} : { cap }) };
    };
    const linearSpring = frame('linear');
    const angularSpring = frame('angular');
    return {
      ...(linearSpring ? { linearSpring } : {}),
      ...(angularSpring ? { angularSpring } : {}),
    };
  }
  const spec = frequency(row, d, 'spring');
  const target = param(row, d, row.drive === 'angular' ? 'targetAngle' : 'targetTranslation')?.[0];
  const lower = param(row, d, 'lowerSpringForce')?.[0];
  const upper = param(row, d, 'upperSpringForce')?.[0];
  if (!spec) {
    if (target !== undefined || lower !== undefined || upper !== undefined)
      throw new TypeError('spring targets and force bounds require hertz');
    return {};
  }
  if (!continuous && row.drive === 'angular' && target !== undefined && Math.abs(target) >= Math.PI)
    throw new RangeError('targetAngle must lie between -pi and pi');
  if (lower !== undefined && lower > 0)
    throw new RangeError('lowerSpringForce must be nonpositive');
  return {
    axisSpring: {
      ...spec,
      target: target ?? 0,
      ...(lower !== undefined ? { lower } : {}),
      ...(upper !== undefined ? { upper } : {}),
    },
  };
}

/** Validate runtime spring settings for `type: 'spring'` joints. */
export function checkedSpringJointSettings(row: JointTypeRecord, input: JointSpring) {
  const raw: unknown = input;
  requireRecord('spring settings', raw);
  rejectUnknownKeys(
    'spring settings',
    raw,
    new Set(['stiffness', 'damping', 'restLength', 'springModel'])
  );
  const stiffness =
    input.stiffness !== undefined
      ? readValue('spring.stiffness', input.stiffness, row.params.stiffness!)[0]!
      : undefined;
  const damping =
    input.damping !== undefined
      ? readValue('spring.damping', input.damping, row.params.damping!)[0]!
      : undefined;
  const restLength =
    input.restLength !== undefined
      ? readValue('spring.restLength', input.restLength, row.params.restLength!)[0]!
      : undefined;
  const springModel = checkedSpringModel(input.springModel);
  return {
    ...(stiffness !== undefined ? { stiffness } : {}),
    ...(damping !== undefined ? { damping } : {}),
    ...(restLength !== undefined ? { restLength } : {}),
    ...(springModel !== undefined ? { springModel } : {}),
  };
}

/** Validate spring settings against the joint definition. */
export function checkedSpringSettings(
  row: JointTypeRecord,
  input: JointSpring,
  continuous = false
) {
  if (
    !row.params.linearHertz &&
    (!row.params.hertz || row.linear === 'pogo' || row.angular === 'spherical')
  )
    throw new RangeError('setJointSpring does not apply to ' + row.name);
  const raw: unknown = input;
  requireRecord('spring settings', raw);
  const allowed =
    row.drive === 'cylindrical'
      ? new Set(['hertz', 'dampingRatio', 'targetTranslation'])
      : new Set(
          springKeys.filter(
            (key) =>
              key !== 'stiffness' && key !== 'damping' && key !== 'springModel' && row.params[key]
          )
        );
  rejectUnknownKeys('spring settings', raw, allowed);
  const restLength = param(row, input, 'restLength')?.[0];
  return {
    ...springSettings(row, input, continuous),
    ...(restLength !== undefined ? { restLength } : {}),
  };
}

/** Collect controls specific to the joint type. */
export function specialControls(row: JointTypeRecord, world: World, d: JointDescriptor) {
  if (row.linear === 'mover') return { mover: moverDrive(row, d) };
  if (row.linear === 'pogo') {
    const normal = unit([...param(row, d, 'normal')!, 0]);
    if (!normal) throw new RangeError('pogo.normal must be nonzero');
    return {
      pogo: {
        normal,
        ...frequency(row, d, 'spring')!,
        maxTensionForce: param(row, d, 'maxTensionForce')?.[0] ?? 0,
        maxCompressionForce: param(row, d, 'maxCompressionForce')![0]!,
        impulse: param(row, d, 'impulse')?.[0] ?? 0,
        velocity: param(row, d, 'velocity')?.[0] ?? 0,
      },
    };
  }
  if (row.angular === 'spherical') {
    if (world.dims === 2 && Object.keys(row.params).some((key) => Object.hasOwn(d, key)))
      throw new TypeError('spherical controls require a 3D world');
    return { ...sphericalLimits(row, d), ...sphericalDrive(row, d) };
  }
  if (row.params.hertz || row.params.linearHertz) {
    if (d.hertz !== undefined && (d.stiffness !== undefined || d.damping !== undefined))
      throw new TypeError('choose either hertz or stiffness and damping');
    return springSettings(row, d, d.continuousAngle);
  }
  if (row.drive === 'wheel') {
    const suspension = frequency(row, d, 'suspension');
    if (suspension && (d.stiffness !== undefined || d.damping !== undefined))
      throw new TypeError('choose either suspensionHertz or stiffness and damping');
    if (suspension) return { suspension };
  }
  return {};
}

/** Validate cylindrical rotary stops. */
export function cylindricalAngularStops(
  row: JointTypeRecord,
  values: NumericInput | undefined,
  continuous = false
) {
  if (values === undefined) return {};
  const [lower, upper] = readValue('angularLimits', values, row.params.angularLimits!) as [
    number,
    number,
  ];
  if (lower > upper) throw new RangeError('lower joint limit must not exceed upper limit');
  if (!continuous && (lower <= -Math.PI || upper >= Math.PI))
    throw new RangeError('angular limits must be strictly between -pi and pi');
  return { limits: [lower, upper] as const };
}

/** Validate cylindrical rotary motor command. */
export function cylindricalAngularMotor(
  row: JointTypeRecord,
  speed: number | undefined,
  maxTorque: number | undefined
) {
  if (speed === undefined && maxTorque === undefined) return {};
  readValue('angularMotorSpeed', speed, row.params.angularMotorSpeed!);
  readValue('maxMotorTorque', maxTorque, row.params.maxMotorTorque!);
  return { motor: { speed: speed!, maxEffort: maxTorque! } };
}

/** Validate cylindrical rotary servo command. */
export function cylindricalAngularServo(
  row: JointTypeRecord,
  target: number,
  stiffness: number,
  damping: number,
  maxTorque: number,
  continuous = false
) {
  readValue('angularMotorTarget', target, row.params.angularMotorTarget!);
  readValue('angularMotorStiffness', stiffness, row.params.angularMotorStiffness!);
  readValue('angularMotorDamping', damping, row.params.angularMotorDamping!);
  if (stiffness === 0 && damping === 0)
    throw new RangeError('zero stiffness requires positive damping');
  readValue('maxMotorTorque', maxTorque, row.params.maxMotorTorque!);
  if (!continuous && Math.abs(target) >= Math.PI)
    throw new RangeError('angular target must lie between -pi and pi');
  return { servo: { target, stiffness, damping, maxEffort: maxTorque } };
}

const cylindricalSpringKeys = new Set(['angularHertz', 'angularDampingRatio', 'targetAngle']);

/** Validate cylindrical rotary spring settings. */
export function cylindricalAngularSpring(
  row: JointTypeRecord,
  input: Pick<JointDescriptor, 'angularHertz' | 'angularDampingRatio' | 'targetAngle'>,
  continuous = false
) {
  requireRecord('cylindrical angular spring', input);
  rejectUnknownKeys('cylindrical angular spring', input, cylindricalSpringKeys);
  const spec = frequency(row, input, 'angular');
  const target = param(row, input, 'targetAngle')?.[0];
  if (!spec) {
    if (target !== undefined) throw new TypeError('targetAngle requires angularHertz');
    return {};
  }
  if (!continuous && target !== undefined && Math.abs(target) >= Math.PI)
    throw new RangeError('targetAngle must lie between -pi and pi');
  return { spring: { ...spec, target: target ?? 0 } };
}

/** Extract optional rotary controls from a `cylindrical` joint descriptor. */
export function cylindricalRotaryControls(row: JointTypeRecord, d: JointDescriptor) {
  if (row.drive !== 'cylindrical') return {};
  const continuous = d.continuousAngle ?? false;
  const limits = cylindricalAngularStops(row, d.angularLimits, continuous);
  let drivePart: Record<string, unknown> = {};
  if (
    d.angularMotorTarget !== undefined ||
    d.angularMotorStiffness !== undefined ||
    d.angularMotorDamping !== undefined
  ) {
    if (d.angularMotorSpeed !== undefined) throw new TypeError('choose one motor mode');
    drivePart = cylindricalAngularServo(
      row,
      d.angularMotorTarget!,
      d.angularMotorStiffness!,
      d.angularMotorDamping === undefined ? 0 : d.angularMotorDamping,
      d.maxMotorTorque!,
      continuous
    );
  } else {
    drivePart = cylindricalAngularMotor(row, d.angularMotorSpeed, d.maxMotorTorque);
  }
  const spring = cylindricalAngularSpring(
    row,
    {
      ...(d.angularHertz !== undefined && { angularHertz: d.angularHertz }),
      ...(d.angularDampingRatio !== undefined && { angularDampingRatio: d.angularDampingRatio }),
      ...(d.targetAngle !== undefined && { targetAngle: d.targetAngle }),
    },
    continuous
  );
  const rotary = { ...limits, ...drivePart, ...spring };
  return Object.keys(rotary).length ? { rotary } : {};
}
