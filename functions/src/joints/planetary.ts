/** Three-shaft ideal epicyclic gears and open differentials. */
import type { JointHandle, NumericInput, PlanetaryRecord, World } from '@danielsimonjr/physjs-core';
import { dot } from '../collision/vector';
import { fields, scalar, vector } from '../continuum/common';
import { rotaryPort, shaftPorts, wakeShafts } from './shafts';
import { getJointCoordinate } from './joints';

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
}

export function compilePlanetary<T extends string | number, P extends string | number>(
  spec: PlanetaryDescriptor<T>,
  resolve: (id: T) => { port: P; position: number }
): PlanetaryRecord<P> {
  fields('planetary', spec, ['id', 'ports', 'ratios', 'ordinaryRatio', 'avoidPhaseDrift']);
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
    stabilization: avoidPhaseDrift ? 1 : 0,
    impulse: new Float64Array(3),
    force: new Float64Array(3),
  };
}

export function planetaryState<P>(
  p: PlanetaryRecord<P>,
  sample: (port: P) => { position: number; speed: number }
): PlanetaryState {
  const values = p.ports.map((port) => (port === false ? { position: 0, speed: 0 } : sample(port)));
  const positions = values.map((v) => v.position),
    speeds = values.map((v) => v.speed);
  const factor = Math.max(...p.ratios.map(Math.abs));
  return {
    ratios: [...p.ratios],
    phase: p.phase * factor,
    error: (dot(p.coefficients, positions) - p.phase) * factor,
    speed: dot(p.ratios, speeds),
    positions,
    speeds,
    impulses: Array.from(p.impulse),
    torques: Array.from(p.force),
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
  return planetaryState(p, (h) => getJointCoordinate(world, h));
}
