/** Positive-displacement machines between the delivery rail and return reservoir. */
import type { JointHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld } from './collision/pose';
import { fields, scalar } from './continuum/common';
import { rotaryPort } from './joints/shafts';
import { isBodyEnabled } from './world/bodies';

/** Reversible pump/motor. The rotating bodies supply all inertia. */
export interface HydraulicMachineOptions {
  /** Maximum volume displacement per radian, m³/rad, strictly positive. */
  readonly displacement: number;
  /** Signed fraction of full displacement in [-1,1]. Default +1. Positive
   * speed and positive displacement pump oil into the rail. */
  readonly setting?: number;
  /** Internal flow from rail to tank per Pa, m³/(s Pa). Default 0. */
  readonly leakage?: number;
  /** Viscous resistance to relative shaft motion, N m s/rad. Default 0. */
  readonly damping?: number;
}

/** Prescribed shaft motion for stepHydraulicNetwork. */
export interface HydraulicMachineMotion {
  readonly options: HydraulicMachineOptions;
  /** Metered hose inlet or cylinder rail (default). Coincident without a hose. */
  readonly port?: 'inlet' | 'rail';
  /** Speed of the rotor relative to its housing in rad/s. */
  readonly speed: number;
}

/** Mechanical port for stepHydraulicWorld. */
export interface HydraulicMachine {
  /** Continuous hinge or revolute, with body A the housing and B the rotor. */
  readonly shaft: JointHandle;
  readonly options: HydraulicMachineOptions;
  /** Metered hose inlet or cylinder rail (default). Coincident without a hose. */
  readonly port?: 'inlet' | 'rail';
}

/** A machine bound to a named rotary joint in a scenario. */
export interface ScenarioHydraulicMachine {
  readonly id: string;
  readonly shaft: string;
  readonly options: HydraulicMachineOptions;
  /** Metered hose inlet or cylinder rail (default). Coincident without a hose. */
  readonly port?: 'inlet' | 'rail';
}

export interface HydraulicMachineReport {
  /** Relative angular speed, rad/s, and signed displacement, m³/rad. */
  speed: number;
  displacement: number;
  /** Local port pressure minus tank pressure, Pa. */
  pressureDrop: number;
  /** Net flow into rail, and internal leakage toward tank, m³/s. */
  flow: number;
  leakageFlow: number;
  /** Torque applied to the rotor along the hinge axis, N m. */
  torque: number;
  /** Mechanical input from shaft and net output to fluid, W. */
  shaftPower: number;
  hydraulicPower: number;
  /** Leakage and viscous dissipation, W. */
  leakagePower: number;
  dragPower: number;
}

function machineSettings(o: HydraulicMachineOptions) {
  fields('hydraulic machine options', o, ['displacement', 'setting', 'leakage', 'damping']);
  const { setting = 1, leakage = 0, damping = 0 } = o;
  if (Math.abs(scalar('machine setting', setting, 'finite')) > 1)
    throw new RangeError('machine setting out of range');
  return {
    displacement: scalar('machine displacement', o.displacement) * setting,
    leakage: scalar('machine leakage', leakage, 'nonNegative'),
    damping: scalar('machine damping', damping, 'nonNegative'),
  };
}

/** Signed flow into the rail and reaction on the rotor at a prescribed
 * relative speed and rail pressure above tank. No state is changed. */
export function hydraulicMachineResponse(
  options: HydraulicMachineOptions,
  speed: number,
  pressureDrop: number
): HydraulicMachineReport {
  const { displacement, leakage, damping } = machineSettings(options);
  scalar('machine speed', speed, 'finite');
  scalar('machine pressure drop', pressureDrop, 'finite');
  const leakageFlow = leakage * pressureDrop;
  const flow = displacement * speed - leakageFlow;
  const torque = -displacement * pressureDrop - damping * speed;
  const report = {
    speed,
    displacement,
    pressureDrop,
    flow,
    leakageFlow,
    torque,
    shaftPower: -torque * speed,
    hydraulicPower: pressureDrop * flow,
    leakagePower: leakageFlow * pressureDrop,
    dragPower: damping * speed * speed,
  };
  if (!Object.values(report).every(Number.isFinite))
    throw new RangeError('nonfinite hydraulic machine response');
  return report;
}

function checkPort(port: HydraulicMachine['port']) {
  if (port !== undefined && port !== 'inlet' && port !== 'rail')
    throw new RangeError('invalid hydraulic machine port');
}

/** Absorb the linear leakage into the implicit pressure equation. */
export function machineInlet(motions: readonly HydraulicMachineMotion[], pressureDrop: number) {
  let inflow = 0,
    conductance = 0;
  for (const motion of motions) {
    fields('hydraulic machine motion', motion, ['options', 'speed', 'port']);
    checkPort(motion.port);
    const { displacement, leakage } = machineSettings(motion.options);
    conductance += leakage;
    inflow +=
      displacement * scalar('machine speed', motion.speed, 'finite') - leakage * pressureDrop;
  }
  return { inflow, conductance };
}

export function bindMachine(world: World, machine: HydraulicMachine, active = true) {
  fields('hydraulic machine', machine, ['shaft', 'options', 'port']);
  checkPort(machine.port);
  const { shaft, options } = machine;
  machineSettings(options);
  const { position } = rotaryPort(world, shaft);
  const { bodyA, bodyB, localAxisA } = world.joints.byHandle.get(shaft)!;
  if (active && (!isBodyEnabled(world, bodyA) || !isBodyEnabled(world, bodyB)))
    throw new RangeError('disabled hydraulic machine body');
  const axis = directionToWorld(bodyPose(world, bodyA), localAxisA);
  return { shaft, options, port: machine.port ?? 'rail', bodyA, bodyB, axis, position };
}

export function resolveMachines(
  joints: ReadonlyMap<string, JointHandle>,
  specs: readonly ScenarioHydraulicMachine[] = [],
  settings: Readonly<Record<string, number>> = {}
) {
  fields(
    'machine settings',
    settings,
    specs.map((s) => s.id)
  );
  return specs.map(({ id, shaft, options, port = 'rail', ...extra }) => {
    fields('scenario hydraulic machine', extra, []);
    const handle = joints.get(shaft);
    if (handle === undefined) throw new RangeError('unknown hydraulic machine shaft ' + shaft);
    if (Object.hasOwn(settings, id)) {
      const setting = scalar('machine setting', settings[id], 'finite');
      return { shaft: handle, port, options: { ...options, setting } };
    }
    return { shaft: handle, port, options };
  });
}
