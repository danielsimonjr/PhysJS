/** A compliant delivery line between the source valve and all cylinder valves. */
import {
  machineInlet,
  hydraulicMachineResponse,
  type HydraulicMachineMotion,
  type HydraulicMachineReport,
} from './hydraulic-machine';
import { fields, scalar } from './continuum/common';
import { flow, type Edge, type ChamberEquation, type HydraulicLinkReport } from './hydraulic-links';
import type { HydraulicOptions, HydraulicReliefValve } from './hydraulics';

type ValveOptions = Pick<
  HydraulicOptions,
  'frequency' | 'deadZone' | 'transition' | 'spoolIntegration' | 'ratedFlow' | 'ratedPressure'
>;

/** The inlet spool selects source, hold or return. Cylinder options specify
 * the common source and return pressures. */
export interface HydraulicRailOptions extends Omit<ValveOptions, 'spoolIntegration'> {
  /** Reservoir pressures in Pa. Required for a machine-only circuit.
   * Otherwise inferred from the cylinders and checked for agreement. */
  readonly supply?: number;
  readonly tank?: number;
  /** Implicit (default) or exact endpoint lag. 'average' integrates the
   * valve area over the interval using exact first-order spool motion. */
  readonly spoolIntegration?: 'implicit' | 'exact' | 'average';
  /** Oil volume in m³ at the reference state. */
  readonly volume: number;
  /** Effective bulk modulus in Pa, including wall compliance. Default 1.5e9. */
  readonly bulk?: number;
  /** Optional one-way pressure relief from rail to tank. */
  readonly relief?: HydraulicReliefValve;
}

export interface HydraulicRailState {
  /** Signed position of the inlet valve in [-1,1]. */
  readonly spool: number;
  /** Instantaneous supply-line pressure in Pa. */
  readonly pressure: number;
}

/** Configuration and initial state of a common supply line. */
export interface HydraulicRail {
  readonly options: HydraulicRailOptions;
  readonly state: HydraulicRailState;
}

/** Direct calls take the same signed valve command as each actuator. */
export interface HydraulicRailDrive extends HydraulicRail {
  readonly command: number;
}

/** Effective flow and power at final pressure. When the inlet integrates
 * valve exposure, these values account for the open fraction of the step. */
export interface HydraulicRailReport {
  next: HydraulicRailState;
  /** Results in machine input order when rotary machines are attached. */
  machines?: HydraulicMachineReport[];
  /** Net machine flow into the rail in m³/s, separate from metered flow. */
  machineFlow?: number;
  /** Net metered flow into the rail, pumpFlow minus drainFlow in m³/s. */
  flow: number;
  /** Signed metered volume rates from pump and toward tank in m³/s. */
  pumpFlow: number;
  drainFlow: number;
  /** Signed delivery to each directional valve in drive order, m³/s. */
  demandFlows: number[];
  /** Total demand from cylinders, m³/s. Negative during regeneration. */
  demand: number;
  /** Loss to the return reservoir through the rail relief, m³/s. */
  reliefFlow: number;
  /** Hydraulic input power from the pump, relative to tank, W. */
  pumpPower: number;
  /** Signed hydraulic power into the cylinder valves, relative to tank, W. */
  deliveryPower: number;
  /** Losses in the inlet spool and rail relief, W. */
  valvePower: number;
  reliefPower: number;
  /** End spool derivative and effective pressure rate in 1/s and Pa/s. */
  spoolRate: number;
  pressureRate: number;
}

export function valveSettings(o: ValveOptions) {
  if (
    o.spoolIntegration !== undefined &&
    o.spoolIntegration !== 'implicit' &&
    o.spoolIntegration !== 'exact'
  )
    throw new RangeError('invalid spool integration');
  const {
    frequency = 35,
    deadZone = 1e-6,
    transition = 2e5,
    ratedFlow = 0.0004,
    ratedPressure = 3.5e6,
  } = o;
  scalar('deadZone', deadZone, 'nonNegative');
  if (deadZone >= 1) throw new RangeError('invalid valve dead zone');
  const coefficient =
    scalar('ratedFlow', ratedFlow) / Math.sqrt(scalar('ratedPressure', ratedPressure));
  return {
    deadZone,
    rate: 2 * Math.PI * scalar('frequency', frequency),
    valve: { coefficient, transition: scalar('transition', transition) },
  };
}

export function valvePort(c: ReturnType<typeof valveSettings>, spool: number) {
  return {
    ...c.valve,
    coefficient: Math.abs(spool) < c.deadZone ? 0 : c.valve.coefficient * Math.abs(spool),
  };
}

export function stepSpool(
  o: ValveOptions,
  spool: number,
  command: number,
  rate: number,
  dt: number
) {
  const fraction =
    o.spoolIntegration === 'exact' ? -Math.expm1(-dt * rate) : 1 / (1 + 1 / (dt * rate));
  return spool + (command - spool) * fraction;
}

export function reliefValve(tank: number, settings?: HydraulicReliefValve) {
  if (settings === undefined) return;
  fields('hydraulic relief valve', settings, ['crackingPressure', 'conductance']);
  const threshold =
    tank + scalar('relief cracking pressure', settings.crackingPressure, 'nonNegative');
  return {
    threshold: scalar('relief threshold', threshold, 'finite'),
    conductance: scalar('relief conductance', settings.conductance),
  };
}

export function checkRail(
  cylinders: readonly { options: HydraulicOptions }[],
  rail: HydraulicRail,
  machineCount = 0
) {
  if (!cylinders.length && !machineCount)
    throw new RangeError('a hydraulic rail needs a cylinder or machine');
  const { options, state } = rail;
  fields('hydraulic rail options', options, [
    'supply',
    'tank',
    'volume',
    'bulk',
    'relief',
    'frequency',
    'deadZone',
    'transition',
    'ratedFlow',
    'ratedPressure',
    'spoolIntegration',
  ]);
  const { supply = cylinders[0]?.options.supply, tank = cylinders[0]?.options.tank } = options;
  if (
    supply === undefined ||
    tank === undefined ||
    scalar('rail supply', supply, 'finite') <= scalar('rail tank', tank, 'finite')
  )
    throw new RangeError('expected rail supply above tank');
  if (cylinders.some((c) => c.options.supply !== supply || c.options.tank !== tank))
    throw new RangeError('all hydraulic rail cylinders must share supply and tank pressures');
  fields('hydraulic rail state', state, ['pressure', 'spool']);
  if (Math.abs(scalar('rail spool', state.spool, 'finite')) > 1)
    throw new RangeError('rail spool out of range');
  scalar('rail pressure', state.pressure, 'finite');
  const { bulk = 1.5e9 } = options;
  const compliance = scalar(
    'rail compliance',
    scalar('rail volume', options.volume) / scalar('rail bulk modulus', bulk)
  );
  const { spoolIntegration = 'implicit', ...controls } = options;
  const average = spoolIntegration === 'average';
  const endpoint: ValveOptions = {
    ...controls,
    spoolIntegration: average ? 'exact' : spoolIntegration,
  };
  return {
    ...valveSettings(endpoint),
    endpoint,
    average,
    supply,
    tank,
    compliance,
    relief: reliefValve(tank, options.relief),
  };
}

export function checkRailDrive(
  cylinders: readonly { options: HydraulicOptions }[],
  rail: HydraulicRailDrive,
  machineCount = 0
) {
  fields('hydraulic rail drive', rail, ['options', 'state', 'command']);
  const command = Math.max(-1, Math.min(1, scalar('rail command', rail.command, 'finite')));
  return { ...checkRail(cylinders, rail, machineCount), command };
}

// Mean positive opening for u(t) = target + (start-target) exp(-t/tau).
// Reflect the spool to integrate the return port. On each side of the
// deadband there is at most one connected interval of positive area.
function opening(start: number, target: number, dead: number, z: number) {
  let duration = z;
  if (start < dead) {
    if (target <= dead) return 0;
    const crossing = Math.log1p((dead - start) / (target - dead));
    if (crossing >= z) return 0;
    duration = z - crossing;
    start = dead;
  } else if (target < dead) {
    duration = Math.min(z, Math.log1p((start - dead) / (dead - target)));
  }
  if (duration === 0) return 0;
  const mean =
    duration < 1e-4
      ? start + (target - start) * duration * (0.5 - duration / 6 + (duration * duration) / 24)
      : target - ((start - target) * Math.expm1(-duration)) / duration;
  return Math.max(0, Math.min(1, (mean * duration) / z));
}

/** Replace just the supply side of each directional valve by a moving
 * pressure boundary. The return side remains tied to the tank. */
export function connectRail(
  cylinders: readonly { options: HydraulicOptions }[],
  rail: HydraulicRailDrive,
  dt: number,
  supplyPorts: number[],
  nodes: ChamberEquation[],
  edges: Edge[],
  motions: readonly HydraulicMachineMotion[]
) {
  const c = checkRailDrive(cylinders, rail, motions.length);
  const spool = stepSpool(c.endpoint, rail.state.spool, c.command, c.rate, dt);
  function meter(sign: number) {
    if (!c.average) return valvePort(c, Math.max(sign * spool, 0));
    const area = opening(sign * rail.state.spool, sign * c.command, c.deadZone, c.rate * dt);
    return { ...c.valve, coefficient: area * c.valve.coefficient };
  }
  const valve = meter(1),
    returnPort = meter(-1);
  // C(P-P0)/dt = sum(D*w-G*(P-tank)) + inlet - delivery - relief.
  // Absorb G into the pressure diagonal before solving for all ports.
  const { inflow, conductance } = machineInlet(motions, rail.state.pressure - c.tank);
  const index = nodes.length,
    factor = dt / (c.compliance + dt * conductance),
    base = rail.state.pressure + factor * inflow;
  nodes.push({
    isolated: base,
    base,
    factor,
    head: c.supply,
    valve,
    relief: c.relief,
    ...(returnPort.coefficient > 0 && { drain: { head: c.tank, port: returnPort } }),
  });
  for (const b of supplyPorts) {
    const node = nodes[b]!;
    edges.push({ a: index, b, port: node.valve });
    node.valve = { ...node.valve, coefficient: 0 };
  }
  return (pressure: number, deliveries: HydraulicLinkReport[]): HydraulicRailReport => {
    const pumpFlow = flow(c.supply - pressure, valve);
    const drainFlow = flow(pressure - c.tank, returnPort);
    const q = pumpFlow - drainFlow;
    const demandFlows = deliveries.map((d) => d.flow);
    const demand = demandFlows.reduce((s, x) => s + x, 0);
    const reliefFlow = c.relief
      ? c.relief.conductance * Math.max(0, pressure - c.relief.threshold)
      : 0;
    const machines = motions.map(({ options, speed }) =>
      hydraulicMachineResponse(options, speed, pressure - c.tank)
    );
    const machineFlow = machines.reduce((total, m) => total + m.flow, 0);
    const rates = {
      flow: q,
      pumpFlow,
      drainFlow,
      demand,
      reliefFlow,
      pumpPower: (c.supply - c.tank) * pumpFlow,
      deliveryPower: (pressure - c.tank) * demand,
      valvePower: (c.supply - pressure) * pumpFlow + (pressure - c.tank) * drainFlow,
      reliefPower: (pressure - c.tank) * reliefFlow,
      spoolRate: (c.command - spool) * c.rate,
      pressureRate: (q + machineFlow - demand - reliefFlow) / c.compliance,
    };
    if (![pressure, spool, ...Object.values(rates)].every(Number.isFinite))
      throw new RangeError('nonfinite hydraulic rail response');
    return {
      next: { pressure, spool },
      demandFlows,
      ...rates,
      ...(machines.length > 0 && { machines, machineFlow }),
    };
  };
}
