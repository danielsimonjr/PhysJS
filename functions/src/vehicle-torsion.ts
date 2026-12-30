/** Torsional spring-dampers between coaxial driveline rotors. */
import { fields, scalar } from './continuum/common';
import { forwardKinematics, jointValues } from './multibody/dynamics';
import type { Multibody } from './multibody/model';
import {
  commitStep,
  prepareGroupMotion,
  stepMultibody,
  trialState,
  type SceneRows,
} from './multibody/step';

export interface ShaftFlexOptions {
  /** Additional rotor inertia at the driven end of the coupling, kg m². */
  readonly drivenInertia: number;
  /** Torsional stiffness, N m/rad. */
  readonly stiffness: number;
  /** Viscous damping, N m s/rad. Defaults to zero. */
  readonly damping?: number;
}

/** Relative coordinates measured from the driven end toward the driving end. */
export interface ShaftTwist {
  readonly twist: number;
  readonly rate: number;
}

export interface ShaftFlexState {
  readonly input?: ShaftTwist;
  readonly front?: ShaftTwist;
  readonly rear?: ShaftTwist;
  readonly frontLeft?: ShaftTwist;
  readonly frontRight?: ShaftTwist;
  readonly rearLeft?: ShaftTwist;
  readonly rearRight?: ShaftTwist;
}

export interface ShaftFlexReaction {
  /** End angular speeds in rad/s immediately upstream and downstream of the spring. */
  readonly drivingSpeed: number;
  readonly drivenSpeed: number;
  /** Mean applied torque on the driven rotor, N m. */
  readonly torque: number;
  /** Constitutive torque at the end of the step. Equals torque for implicit integration. */
  readonly endTorque: number;
  /** Recoverable spring energy at the end of the step, J. */
  readonly energy: number;
  /** Physical damping loss in J using the rate sampled by the selected scheme. */
  readonly dampingLoss: number;
  /** Signed integration loss in J, excluding rotor integration losses. Negative means energy injection. */
  readonly integrationLoss: number;
}

export interface ShaftFlexTelemetry {
  readonly input?: ShaftFlexReaction;
  readonly front?: ShaftFlexReaction;
  readonly rear?: ShaftFlexReaction;
  readonly frontLeft?: ShaftFlexReaction;
  readonly frontRight?: ShaftFlexReaction;
  readonly rearLeft?: ShaftFlexReaction;
  readonly rearRight?: ShaftFlexReaction;
}

type Location = keyof ShaftFlexState;
export interface TorsionalLink {
  readonly location: Location;
  readonly driving: number;
  readonly driven: number;
  readonly stiffness: number;
  readonly damping: number;
}

/** Stand state contains only the coordinates unconstrained by ideal gears.
 * Omit the entire record for an initially stress-free, synchronized drive. */
export function initialTwist(state: ShaftFlexState | undefined, name: Location) {
  if (state === undefined) return { twist: 0, rate: 0 };
  const value = state[name];
  fields(name + ' flex state', value, ['twist', 'rate']);
  return {
    twist: scalar('shaft twist', value!.twist, 'finite'),
    rate: scalar('shaft twist rate', value!.rate, 'finite'),
  };
}

export function addFlex(
  links: TorsionalLink[],
  location: Location,
  setting: ShaftFlexOptions,
  driving: number,
  driven: number
) {
  fields(location + ' flex', setting, ['drivenInertia', 'stiffness', 'damping']);
  const { damping = 0 } = setting;
  links.push({
    location,
    driving,
    driven,
    stiffness: scalar('shaft stiffness', setting.stiffness),
    damping: scalar('shaft damping', damping, 'nonNegative'),
  });
  return scalar('shaft drivenInertia', setting.drivenInertia);
}

/** Implicit end torque on the driving shaft is
 * -k * enteringTwist - (c + h*k) * endRate.
 * The row shares the full constrained mass solve with all brake, gearbox,
 * engine, converter and differential impulses, including clutch saturation. */
export function advanceShafts(
  model: Multibody,
  dt: number,
  loads: number[],
  links?: readonly TorsionalLink[],
  sampled = false,
  mass?: number[][]
): { flex?: ShaftFlexTelemetry; flexState?: ShaftFlexState } {
  if (!links?.length && !mass) {
    stepMultibody(model, dt, loads);
    return {};
  }
  const m = trialState(model),
    frames = forwardKinematics(m),
    effort = jointValues(m, 'efforts', loads);
  const flex: Partial<Record<Location, ShaftFlexReaction>> = {};
  const flexState: Partial<Record<Location, ShaftTwist>> = {};
  const controls: SceneRows['controls'] = [];
  const sections = (links ?? []).map(({ location, driving, driven, stiffness: k, damping: c }) => {
    const twist = m.position[driving]! - m.position[driven]!;
    const rate0 = m.velocity[driving]! - m.velocity[driven]!;
    let torque = 0;
    if (sampled) {
      // Chrono's linearized Euler mode loads a ChShaftsTorsionSpring
      // once, before solving the rigid gears and bounded clutches.
      torque = scalar('sampled shaft torque', k * twist + c * rate0, 'finite');
      effort[driving]! -= torque;
      effort[driven]! += torque;
    } else {
      const direction = Array<number>(m.velocity.length).fill(0);
      direction[driving] = 1;
      direction[driven] = -1;
      const gain = scalar('shaft impedance', c + dt * k);
      controls.push({
        direction,
        target: scalar('shaft target', (-k * twist) / gain, 'finite'),
        compliance: scalar('shaft compliance', 1 / (dt * gain)),
        lower: -Infinity,
        upper: Infinity,
        record(impulse) {
          torque = scalar('shaft torque', -impulse / dt, 'finite');
        },
      });
    }
    return () => {
      const drivingSpeed = m.velocity[driving]!,
        drivenSpeed = m.velocity[driven]!;
      const rate = scalar('shaft rate', drivingSpeed - drivenSpeed, 'finite');
      const increment = dt * rate,
        next = scalar('shaft twist', twist + increment, 'finite');
      const sampledRate = sampled ? rate0 : rate;
      // torque * increment = change in stored energy + damping + integration loss.
      const defect = 0.5 * k * increment * increment;
      const loss = sampled ? dt * c * rate0 * (rate - rate0) - defect : defect;
      flexState[location] = { twist: next, rate };
      flex[location] = {
        drivingSpeed,
        drivenSpeed,
        torque,
        endTorque: scalar('end shaft torque', k * next + c * rate, 'finite'),
        energy: scalar('shaft energy', 0.5 * k * next * next, 'nonNegative'),
        dampingLoss: scalar(
          'shaft damping loss',
          dt * c * sampledRate * sampledRate,
          'nonNegative'
        ),
        integrationLoss: scalar('shaft integration loss', loss, 'finite'),
      };
    };
  });
  const motion = prepareGroupMotion(
    m,
    dt,
    frames,
    [{ model: m, frames, effort, ...(mass && { mass }) }],
    {
      bilateral: [],
      controls,
    }
  );
  motion.commit(motion.project(motion.free));
  for (const record of sections) record();
  commitStep(model, m, dt);
  return sections.length ? { flex, flexState } : {};
}
