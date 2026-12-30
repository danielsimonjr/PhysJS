/** Three-shaft epicyclic gears and open differentials. */
import type { JointHandle, NumericInput, PlanetaryRecord, World } from '@danielsimonjr/physjs-core';
import { readValue } from '../world/validate';
import { dot } from '../collision/vector';
import { fields, scalar, vector } from '../continuum/common';
import { rotaryPort, shaftPorts, shaftJoints, wakeShafts } from './shafts';
import { getJointCoordinate } from './joints';

/** Tooth law referred to the second wheel (last port). */
export interface PlanetaryMesh {
  /** Torsional stiffness in N m/rad. Omit for hard flanks with clearance. */
  readonly stiffness?: number;
  /** Viscous damping in N m s/rad for compliant teeth. Default zero. */
  readonly damping?: number;
  /** Angular clearance on either side of the assembly phase, in radians. */
  readonly backlash?: number;
  /** Optional pitch radius in metres for tangential force readback. */
  readonly pitchRadius?: number;
}

export interface PlanetaryMeshState {
  /** Relative angle (rad) and speed (rad/s), referred to the last port. */
  readonly displacement: number;
  readonly speed: number;
  /** Signed compression beyond the clearance in radians. */
  readonly deflection: number;
  readonly elasticEnergy: number;
  /** Instantaneous constitutive dissipation in W, excluding impacts and integration losses. */
  readonly dampingPower: number;
  /** Signed force on the mating tooth in N, when pitchRadius is specified. */
  readonly tangentialForce?: number;
}

export interface PlanetaryDescriptor<Port = string> {
  readonly id: string;
  /** Carrier, first wheel and second wheel. Ground at most one port with { fixed:true }. */
  readonly ports: readonly (Port | { readonly fixed: true })[];
  /** Balanced coefficients of the velocity equation. Defaults to [-2,1,1]. */
  readonly ratios?: NumericInput;
  /** Alternative second/first wheel speed ratio with stationary carrier. */
  readonly ordinaryRatio?: number;
  /** Preserve the phase at assembly as well as the speed relation. Default true. */
  readonly avoidPhaseDrift?: boolean;
  /** Two viscous bearing coefficients in N m s/rad, one per wheel
   * relative to the carrier. Drag acts even during free tooth travel. */
  readonly bearingDamping?: NumericInput;
  /** Optional clearance and tooth compliance. Requires assembly phase tracking. */
  readonly mesh?: PlanetaryMesh;
}

export interface PlanetaryState {
  readonly ratios: number[];
  /** Assembly phase, current phase error and speed error in the authored equation. */
  readonly phase: number;
  readonly error: number;
  readonly speed: number;
  readonly positions: number[];
  readonly speeds: number[];
  /** Signed port angular impulses (N m s) and torques (N m), including any grounded port. */
  readonly impulses: number[];
  readonly torques: number[];
  /** Bearing-only part of total port reactions and instantaneous loss in W. */
  readonly bearings?: {
    readonly impulses: number[];
    readonly torques: number[];
    readonly power: number;
  };
  readonly mesh?: PlanetaryMeshState;
}

export function compilePlanetary<T extends string | number, P extends string | number>(
  spec: PlanetaryDescriptor<T>,
  resolve: (id: T) => { port: P; position: number }
): PlanetaryRecord<P> {
  fields('planetary', spec, [
    'id',
    'ports',
    'ratios',
    'ordinaryRatio',
    'avoidPhaseDrift',
    'mesh',
    'bearingDamping',
  ]);
  const { id, ordinaryRatio, avoidPhaseDrift = true } = spec;
  const endpoints = shaftPorts('planetary', spec, resolve);
  if (typeof avoidPhaseDrift !== 'boolean') throw new TypeError('expected boolean avoidPhaseDrift');
  if (ordinaryRatio !== undefined && spec.ratios !== undefined)
    throw new RangeError('choose ratios or ordinaryRatio');
  if (ordinaryRatio !== undefined) scalar('ordinaryRatio', ordinaryRatio, 'finite');
  const ratios =
    ordinaryRatio !== undefined
      ? [1 - ordinaryRatio, ordinaryRatio, -1]
      : spec.ratios === undefined
        ? [-2, 1, 1]
        : vector('ratios', spec.ratios);
  const largest = Math.max(...ratios.map(Math.abs));
  const coefficients = ratios.map((x) => x / largest);
  if (
    coefficients.some((r) => !Number.isFinite(r) || r === 0) ||
    Math.abs(coefficients.reduce((s, x) => s + x, 0)) > 1e-12
  )
    throw new RangeError('planetary ratios must be finite and nonzero and sum to zero');
  const bearings =
    spec.bearingDamping === undefined
      ? undefined
      : {
          damping: readValue('bearingDamping', spec.bearingDamping, {
            components: 2,
            rule: 'nonNegative',
          }),
          impulse: new Float64Array(3),
          force: new Float64Array(3),
        };
  let mesh: PlanetaryRecord['mesh'];
  if (spec.mesh !== undefined) {
    fields('planetary mesh', spec.mesh, ['stiffness', 'damping', 'backlash', 'pitchRadius']);
    if (!avoidPhaseDrift) throw new RangeError('planetary mesh requires phase tracking');
    const { stiffness, damping = 0, backlash = 0, pitchRadius } = spec.mesh;
    if (stiffness !== undefined) scalar('mesh stiffness', stiffness);
    if (pitchRadius !== undefined) scalar('pitchRadius', pitchRadius);
    scalar('mesh damping', damping, 'nonNegative');
    scalar('mesh backlash', backlash, 'nonNegative');
    if (damping && !stiffness) throw new RangeError('mesh damping requires stiffness');
    if (!stiffness && !backlash) throw new RangeError('mesh needs stiffness or backlash');
    mesh = {
      damping,
      backlash,
      ...(stiffness && { stiffness }),
      ...(pitchRadius && { pitchRadius }),
    };
  }
  const phase = scalar(
    'planetary phase',
    dot(
      coefficients,
      endpoints.map((e) => e.position)
    ),
    'finite'
  );
  return {
    id,
    ports: endpoints.map((e) => e.port),
    ratios,
    coefficients,
    phase,
    ...(mesh && { mesh }),
    ...(bearings && { bearings }),
    stabilization: avoidPhaseDrift ? 1 : 0,
    impulse: new Float64Array(3),
    force: new Float64Array(3),
  };
}

// A wheel's own bearing sees only its speed relative to the carrier.
// These rows can dissipate energy while the tooth constraint is at rest.
export function planetaryBearingRows<P>(p: PlanetaryRecord<P>, h: number, mean = false) {
  return (
    p.bearings?.damping.flatMap((b, i) =>
      b
        ? [
            {
              wheel: i + 1,
              compliance: scalar('bearing compliance', (mean ? 2 : 1) / (h * b)),
            },
          ]
        : []
    ) ?? []
  );
}

/** Normalized angular equation y = coefficient[2] * displacement. Use
 * compliance scaled by coefficient[2]^2 to preserve the physical spring
 * and damping torques under any common rescaling of the authored ratios. */
export function planetaryMeshRows<P>(
  p: PlanetaryRecord<P>,
  error: number,
  h: number,
  correction: number,
  initialSpeed?: number
) {
  const { stiffness: k = 0, damping, backlash } = p.mesh!;
  const scale = p.coefficients[2]!;
  const gap = Math.abs(scale) * backlash;
  const gain = k * h + damping;
  // Smooth CCD slices integrate mean velocity. Evaluate both the spring
  // displacement and damper travel with that same quadrature.
  const factor = initialSpeed === undefined ? 1 : 2;
  const compliance = k ? scalar('mesh compliance', (factor * scale ** 2) / (h * gain)) : 0;
  function flank(side: -1 | 0 | 1) {
    const distance = side * gap - error;
    // From inside the gap, charge only travel beyond the engaged tooth.
    // On release the unilateral impulse bound clips any tensile load.
    const rate = side * distance > 0 ? 1 / h : k ? k / gain : correction / h;
    const target = scalar('mesh target', factor * rate * distance - (initialSpeed ?? 0), 'finite');
    return { target, compliance, lower: side < 0 ? 0 : -Infinity, upper: side > 0 ? 0 : Infinity };
  }
  return gap ? [flank(-1), flank(1)] : [flank(0)];
}

export function toothDeflection(x: number, gap: number) {
  return x < -gap ? x + gap : x > gap ? x - gap : 0;
}

function meshState<P>(p: PlanetaryRecord<P>, error: number, rate: number): PlanetaryMeshState {
  const { stiffness = 0, damping, backlash, pitchRadius } = p.mesh!;
  const displacement = error / p.coefficients[2]!;
  const speed = rate / p.coefficients[2]!;
  const deflection = toothDeflection(displacement, backlash);
  const outputTorque = p.force[2]!;
  const elasticTorque = stiffness * deflection;
  const lossTorque = !backlash
    ? damping * speed
    : displacement >= backlash
      ? Math.max(-elasticTorque, damping * speed)
      : displacement <= -backlash
        ? Math.min(-elasticTorque, damping * speed)
        : 0;
  return {
    displacement,
    speed,
    deflection,
    elasticEnergy: 0.5 * elasticTorque * deflection,
    dampingPower: Math.max(0, lossTorque * speed),
    ...(pitchRadius && { tangentialForce: -outputTorque / pitchRadius }),
  };
}

export function planetaryState<P>(
  p: PlanetaryRecord<P>,
  sample: (port: P) => { position: number; speed: number },
  enabled = true
): PlanetaryState {
  const values = p.ports.map((port) => (port === false ? { position: 0, speed: 0 } : sample(port)));
  const positions = values.map((v) => v.position),
    speeds = values.map((v) => v.speed);
  const factor = Math.max(...p.ratios.map(Math.abs));
  const error = dot(p.coefficients, positions) - p.phase;
  return {
    ...(p.mesh && { mesh: meshState(p, error, dot(p.coefficients, speeds)) }),
    ratios: [...p.ratios],
    phase: p.phase * factor,
    error: error * factor,
    speed: dot(p.ratios, speeds),
    positions,
    speeds,
    impulses: Array.from(p.impulse, (x, i) => (p.bearings ? x + p.bearings.impulse[i]! : x)),
    torques: Array.from(p.force, (x, i) => (p.bearings ? x + p.bearings.force[i]! : x)),
    ...(p.bearings && {
      bearings: {
        impulses: Array.from(p.bearings.impulse),
        torques: Array.from(p.bearings.force),
        power: !enabled
          ? 0
          : p.bearings.damping.reduce(
              (power, b, i) => power + b * (speeds[i + 1]! - speeds[0]!) ** 2,
              0
            ),
      },
    }),
  };
}

/** Connect live continuous-angle hinges or revolutes. Positions at assembly set the phase. */
export function addPlanetary(world: World, spec: PlanetaryDescriptor<JointHandle>): void {
  const record = compilePlanetary(spec, (handle) => rotaryPort(world, handle));
  if (world.joints.planetaries?.has(record.id)) throw new RangeError('duplicate planetary id');
  (world.joints.planetaries ??= new Map()).set(record.id, record);
  wakeShafts(world, record);
}
export function removePlanetary(world: World, id: string): void {
  const p = world.joints.planetaries?.get(id);
  if (!p) throw new RangeError('unknown planetary ' + id);
  world.joints.planetaries!.delete(id);
  if (!world.joints.planetaries!.size) delete world.joints.planetaries;
  wakeShafts(world, p);
}
export function getPlanetaryState(world: World, id: string): PlanetaryState {
  const p = world.joints.planetaries?.get(id);
  if (!p) throw new RangeError('unknown planetary ' + id);
  return planetaryState(
    p,
    (h) => getJointCoordinate(world, h),
    !p.bearings || shaftJoints(world, p).length > 0
  );
}
