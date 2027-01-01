/** A compliant delivery line between the source valve and all cylinder valves. */
import {
  machineInlet,
  hydraulicMachineResponse,
  type HydraulicMachineMotion,
  type HydraulicMachineReport,
} from './hydraulic-machine';
import {
  prepareHose,
  reduceHose,
  type HydraulicHoseOptions,
  type HydraulicHoseState,
  type HydraulicHoseReport,
} from './hydraulic-hose';
import { fields, scalar } from './continuum/common';
import {
  checkCavitation,
  checkThermalOptions,
  checkThermalState,
  effectiveViscosity,
  stepHydraulicThermal,
  type HydraulicCavitationOptions,
  type HydraulicThermalOptions,
  type HydraulicThermalReport,
  type HydraulicThermalState,
} from './hydraulic-fluid';
import { solveHose } from './hydraulic-hose-network';
import {
  flow,
  type Edge,
  type ChamberEquation,
  type HydraulicLinkReport,
  type LineElement,
} from './hydraulic-links';
import { mixtureLaw } from './hydraulic-mixture';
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
  /** Distributed hose between the inlet spool and cylinder rail. */
  readonly hose?: HydraulicHoseOptions;
  /** Optional one-way pressure relief from rail to tank. */
  readonly relief?: HydraulicReliefValve;
  /** Optional cavitation and entrained-air bulk-modulus model. */
  readonly cavitation?: HydraulicCavitationOptions;
  /** Optional lumped fluid thermal balance and viscosity-temperature feedback. */
  readonly thermal?: HydraulicThermalOptions;
}

export interface HydraulicRailState {
  /** Signed position of the inlet valve in [-1,1]. */
  readonly spool: number;
  /** Instantaneous supply-line pressure in Pa. */
  readonly pressure: number;
  /** Initial default is uniform rail pressure and zero hose flow. */
  readonly hose?: HydraulicHoseState;
  /** Restartable lumped fluid thermal state (present when thermal options are configured). */
  readonly thermal?: HydraulicThermalState;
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
  /** Distributed line response including compression of the end volumes. */
  hose?: HydraulicHoseReport;
  /** Results in machine input order when rotary machines are attached. */
  machines?: HydraulicMachineReport[];
  /** Net machine flow at both ends in m³/s, separate from metered flow. */
  machineFlow?: number;
  /** Net metered inlet flow, pumpFlow minus drainFlow in m³/s. */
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
  /** Present when rail cavitation is configured: whether final rail pressure is below vaporPressure. */
  cavitating?: boolean;
  /** Present when rail thermal options are configured: fluid temperature and heat balance. */
  thermal?: HydraulicThermalReport;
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

type CavitationPart = { readonly cavitation?: HydraulicCavitationOptions };

const pressureConvention = (name: string, { cavitation }: CavitationPart) =>
  `${name} ${cavitation ? 'with cavitation (absolute pressures)' : 'without cavitation (gauge pressures)'}`;

/** Refuse two connected parts when only one has cavitation, because their pressures differ in reference. */
function checkPressureConvention(
  nameA: string,
  a: CavitationPart,
  nameB: string,
  b: CavitationPart
) {
  if ((a.cavitation === undefined) !== (b.cavitation === undefined))
    throw new RangeError(
      `cannot connect a ${pressureConvention(nameA, a)} to a ${pressureConvention(nameB, b)}`
    );
}

/** Apply the same rule to both cylinders of each link. */
export function checkLinkedCavitation(
  cylinders: readonly { options: HydraulicOptions }[],
  links: readonly Edge[]
) {
  for (const { a, b } of links)
    checkPressureConvention(
      'cylinder',
      cylinders[Math.floor(a / 2)]!.options,
      'cylinder',
      cylinders[Math.floor(b / 2)]!.options
    );
}

export function checkRail(
  cylinders: readonly { options: HydraulicOptions }[],
  rail: HydraulicRail,
  machineCount = 0
) {
  if (!cylinders.length && !machineCount && !rail.options.hose)
    throw new RangeError('a hydraulic rail needs a cylinder or machine');
  const { options, state } = rail;
  fields('hydraulic rail options', options, [
    'supply',
    'tank',
    'volume',
    'hose',
    'bulk',
    'relief',
    'cavitation',
    'thermal',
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
  for (const c of cylinders) {
    checkPressureConvention('rail', options, 'cylinder', c.options);
    if (options.hose?.cavitation)
      checkPressureConvention('hose', options.hose, 'cylinder', c.options);
  }
  fields('hydraulic rail state', state, ['pressure', 'spool', 'hose', 'thermal']);
  if (Math.abs(scalar('rail spool', state.spool, 'finite')) > 1)
    throw new RangeError('rail spool out of range');
  scalar('rail pressure', state.pressure, 'finite');
  const { bulk = 1.5e9 } = options;
  const cavitation =
    options.cavitation !== undefined ? checkCavitation(options.cavitation, bulk, tank) : undefined;
  const thermal = options.thermal !== undefined ? checkThermalOptions(options.thermal) : undefined;
  const thermalState = checkThermalState(state.thermal, thermal);
  const compliance = scalar(
    'rail compliance',
    scalar('rail volume', options.volume) / scalar('rail bulk modulus', bulk)
  );
  const mixture = cavitation && { law: mixtureLaw(cavitation, bulk), volume: options.volume };
  const viscosityUsed =
    options.hose !== undefined && thermal !== undefined && thermalState !== undefined
      ? effectiveViscosity(options.hose.viscosity ?? 0, thermalState.temperature, thermal)
      : undefined;
  const { spoolIntegration = 'implicit', ...controls } = options;
  const average = spoolIntegration === 'average';
  const endpoint: ValveOptions = {
    ...controls,
    spoolIntegration: average ? 'exact' : spoolIntegration,
  };
  return {
    ...valveSettings(endpoint),
    hose: prepareHose(options.hose, state.hose, state.pressure, viscosityUsed, cavitation, tank),
    endpoint,
    average,
    supply,
    tank,
    compliance,
    cavitation,
    mixture,
    thermal,
    thermalState,
    viscosityUsed,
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
  const { pressure: start } = rail.state;
  // Linear hoses condense once. Turbulent drag and mixtures need the end-of-step state.
  const curved =
    c.hose && (c.hose.turbulent || c.hose.mixture)
      ? solveHose(c.hose, start, c.compliance, c.mixture, c.tank, dt)
      : undefined;
  const linear =
    c.hose && !curved ? reduceHose(c.hose, start, c.compliance, c.tank, dt) : undefined;
  const line = curved ?? linear;
  const inletDevice = (m: HydraulicMachineMotion) => line !== undefined && m.port === 'inlet';
  const drain = returnPort.coefficient > 0 ? { head: c.tank, port: returnPort } : undefined;
  // Fold machine leakage and the hose end admittances into the local
  // compliance. The two retained rows still exchange pressure increments.
  if (line) {
    const local = machineInlet(motions.filter(inletDevice), line.inletPressure - c.tank);
    const factor = dt / (line.inletCompliance + dt * (local.conductance + (linear?.diagonal ?? 0)));
    const base = line.inletPressure + factor * (local.inflow - (linear?.inletFlow ?? 0));
    nodes.push({
      isolated: base,
      base,
      factor,
      head: c.supply,
      valve,
      relief: undefined,
      ...(curved && { mixtures: curved.inletMixtures }),
      ...(drain && { drain }),
      ...(linear && {
        peer: { node: nodes.length + 1, reference: start, conductance: linear.cross },
      }),
    });
  }
  const local = machineInlet(
    line ? motions.filter((m) => !inletDevice(m)) : motions,
    rail.state.pressure - c.tank
  );
  const index = nodes.length;
  const factor =
    dt /
    ((line?.outletCompliance ?? c.compliance) + dt * (local.conductance + (linear?.diagonal ?? 0)));
  const base = rail.state.pressure + factor * (local.inflow + (linear?.outletFlow ?? 0));
  const mixtures =
    curved?.outletMixtures ??
    (c.mixture ? [{ law: c.mixture.law, rate: c.mixture.volume / dt, start }] : undefined);
  nodes.push({
    isolated: base,
    base,
    factor,
    head: c.supply,
    valve: line ? { ...valve, coefficient: 0 } : valve,
    relief: c.relief,
    ...(mixtures && { mixtures }),
    ...(linear && {
      peer: { node: index - 1, reference: linear.inletPressure, conductance: linear.cross },
    }),
    ...(!line && drain && { drain }),
  });
  for (const b of supplyPorts) {
    const node = nodes[b]!;
    edges.push({ a: index, b, port: node.valve });
    node.valve = { ...node.valve, coefficient: 0 };
  }
  const finish = (
    pressure: number,
    deliveries: HydraulicLinkReport[],
    upstream?: number,
    extraHeatPower = 0
  ): HydraulicRailReport => {
    const inlet = line ? upstream! : pressure;
    const pumpFlow = flow(c.supply - inlet, valve);
    const drainFlow = flow(inlet - c.tank, returnPort);
    const q = pumpFlow - drainFlow;
    const demandFlows = deliveries.map((d) => d.flow);
    const demand = demandFlows.reduce((s, x) => s + x, 0);
    const reliefFlow = c.relief
      ? c.relief.conductance * Math.max(0, pressure - c.relief.threshold)
      : 0;
    let inletMachineFlow = 0,
      railMachineFlow = 0;
    const machines = motions.map((m) => {
      const atInlet = inletDevice(m);
      const report = hydraulicMachineResponse(
        m.options,
        m.speed,
        (atInlet ? inlet : pressure) - c.tank
      );
      if (atInlet) inletMachineFlow += report.flow;
      else railMachineFlow += report.flow;
      return report;
    });
    const hose = line?.finish(inlet, pressure, inletMachineFlow, railMachineFlow);
    const machineFlow = machines.reduce((total, m) => total + m.flow, 0);
    const rates = {
      flow: q,
      pumpFlow,
      drainFlow,
      demand,
      reliefFlow,
      pumpPower: (c.supply - c.tank) * pumpFlow,
      deliveryPower: (pressure - c.tank) * demand,
      valvePower: (c.supply - inlet) * pumpFlow + (inlet - c.tank) * drainFlow,
      reliefPower: (pressure - c.tank) * reliefFlow,
      spoolRate: (c.command - spool) * c.rate,
      // With a hose or a mixture this is the mean rate over the step.
      pressureRate:
        line || c.mixture
          ? (pressure - rail.state.pressure) / dt
          : (q + machineFlow - demand - reliefFlow) / c.compliance,
    };
    if (![pressure, spool, ...Object.values(rates)].every(Number.isFinite))
      throw new RangeError('nonfinite hydraulic rail response');
    const thermalStep =
      c.thermal && c.thermalState
        ? stepHydraulicThermal(
            c.thermalState,
            c.thermal,
            rates.valvePower + rates.reliefPower + (hose?.report.lossPower ?? 0) + extraHeatPower,
            dt,
            c.viscosityUsed
          )
        : undefined;
    return {
      next: {
        pressure,
        spool,
        ...(hose && { hose: hose.next }),
        ...(thermalStep && { thermal: thermalStep.next }),
      },
      ...(hose && { hose: hose.report }),
      demandFlows,
      ...rates,
      ...(c.cavitation && { cavitating: pressure < c.cavitation.vaporPressure }),
      ...(thermalStep && { thermal: thermalStep.report }),
      ...(machines.length > 0 && { machines, machineFlow }),
    };
  };
  const element: LineElement | undefined = curved && {
    inlet: index - 1,
    outlet: index,
    respond: curved.respond,
  };
  return { finish, element };
}
