/** Double-acting differential hydraulic cylinder driven by a four-way, three-position valve. */
import type { BodyHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import { bodyPose, pointToWorld } from './collision/pose';
import { dot, length, neg, scale, sub } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { velocityAtPoint } from './dynamics/actions';
import { PendingLoads } from './dynamics/pending-loads';
import { getBodyType, isBodyEnabled } from './world/bodies';
import {
  flow,
  linkEdges,
  solveLinks,
  throttlePort,
  type HydraulicLink,
  type ChamberEquation,
  type Orifice,
  type VaporCavity,
} from './hydraulic-links';
import {
  connectRail,
  reliefValve,
  stepSpool,
  valvePort,
  valveSettings,
  type HydraulicRailDrive,
} from './hydraulic-rail';
export {
  hydraulicHoseProperties,
  type HydraulicHoseOptions,
  type HydraulicHoseState,
  type HydraulicHoseReport,
} from './hydraulic-hose';
import {
  checkCavitation,
  effectiveBulkModulus,
  type HydraulicCavitationOptions,
} from './hydraulic-fluid';
export {
  darcyFrictionFactor,
  effectiveBulkModulus,
  effectiveViscosity,
  stepHydraulicThermal,
  type HydraulicCavitationOptions,
  type HydraulicThermalOptions,
  type HydraulicThermalState,
  type HydraulicThermalReport,
} from './hydraulic-fluid';
import type { HydraulicMachineMotion } from './hydraulic-machine';
export {
  hydraulicMachineResponse,
  type HydraulicMachineMotion,
  type HydraulicMachineOptions,
  type HydraulicMachine,
  type ScenarioHydraulicMachine,
  type HydraulicMachineReport,
} from './hydraulic-machine';
import { readWorldVector } from './world/planar';
import { readValue } from './world/validate';
export type {
  HydraulicRail,
  HydraulicRailOptions,
  HydraulicRailState,
  HydraulicRailDrive,
  HydraulicRailReport,
} from './hydraulic-rail';
export type { HydraulicLink, HydraulicLinkReport } from './hydraulic-links';

/** One-way spring relief to the tank, linear above the cracking threshold. */
export interface HydraulicReliefValve {
  /** Differential pressure above the tank at which venting begins, Pa. */
  readonly crackingPressure: number;
  /** Slope of discharge versus pressure above the threshold, m³/(s Pa). */
  readonly conductance: number;
}

/** Fluid, chamber and valve parameters for a hydraulic actuator. */
export interface HydraulicOptions {
  /** Pump and return pressures in Pa, in the same gauge as the state. */
  readonly supply: number;
  readonly tank: number;
  /** Cylinder bore and rod diameters, m. */
  readonly bore?: number;
  readonly rod?: number;
  /** Initial oil lengths in metres and flexible line volumes in m³, piston first. */
  readonly lengths?: NumericInput;
  readonly hoses?: NumericInput;
  /** Bulk moduli of oil, hose walls and cylinder walls respectively, Pa. */
  readonly bulk?: NumericInput;
  /** Viscous piston resistance in N s/m. */
  readonly damping?: number;
  /** End cushion clearance (m), spring (N/m) and damping (N s/m). */
  readonly cushion?: NumericInput;
  /** Valve bandwidth in Hz, dimensionless spool dead zone, and linear transition pressure in Pa. */
  readonly frequency?: number;
  /** Use backward Euler with both pressure equations (default), or exact spool relaxation. */
  readonly spoolIntegration?: 'implicit' | 'exact';
  readonly deadZone?: number;
  readonly transition?: number;
  /** Volume flow in m³/s at full opening and the rated pressure difference in Pa. */
  readonly ratedFlow?: number;
  readonly ratedPressure?: number;
  /** Optional independent relief valves on the two cylinder chambers. */
  readonly relief?: {
    readonly piston?: HydraulicReliefValve;
    readonly rod?: HydraulicReliefValve;
  };
  /** Optional third pressure on the piston delivery line. */
  readonly throttle?: {
    readonly volume: number;
    readonly diameter?: number;
    readonly density?: number;
    readonly discharge?: number;
    readonly transition?: number;
  };
  /** Optional cavitation and entrained-air bulk-modulus model. */
  readonly cavitation?: HydraulicCavitationOptions;
}

/** Plain restart data. The optional third pressure belongs to the throttle hose. */
export interface HydraulicState {
  readonly spool: number;
  readonly pressures: NumericInput;
}

/** Actuator extension, extension rate and valve command. */
export interface HydraulicMotion {
  /** Extension from the initial chamber lengths (m), extension rate (m/s) and valve command. */
  readonly stroke: number;
  readonly speed: number;
  readonly command: number;
}

/** Bodies and local anchors at the ends of a hydraulic actuator. */
export interface HydraulicAttachment {
  readonly bodyA: BodyHandle;
  readonly bodyB: BodyHandle;
  /** Pivots in each body's local frame, metres. */
  readonly anchorA: NumericInput;
  readonly anchorB: NumericInput;
  /** Anchor separation at zero stroke, m. */
  readonly referenceLength: number;
}

function list(
  name: string,
  values: unknown,
  components: number,
  rule: 'positive' | 'nonNegative' | 'finite'
) {
  return readValue(name, values, { components, rule });
}

function circuit(o: HydraulicOptions) {
  fields('hydraulic circuit', o, [
    'supply',
    'tank',
    'bore',
    'rod',
    'lengths',
    'hoses',
    'bulk',
    'damping',
    'cushion',
    'frequency',
    'spoolIntegration',
    'deadZone',
    'transition',
    'ratedFlow',
    'ratedPressure',
    'throttle',
    'relief',
    'cavitation',
  ]);
  const {
    supply,
    tank,
    bore = 0.08,
    rod = 0.035,
    lengths = [0.15, 0.15],
    hoses = [3.14e-5, 7.85e-5],
    bulk = [1.5e9, 1.5e8, 3.15e10],
    damping = 1e5,
    cushion = [0.008, 1e7, 5e3],
    throttle,
  } = o;
  scalar('supply', supply, 'finite');
  scalar('tank', tank, 'finite');
  scalar('bore', bore);
  scalar('rod', rod, 'nonNegative');
  if (supply <= tank || rod >= bore)
    throw new RangeError('expected supply above tank and rod smaller than bore');
  const area = (Math.PI * bore ** 2) / 4;
  const areas = [area, (Math.PI * (bore - rod) * (bore + rod)) / 4];
  const chambers = list('lengths', lengths, 2, 'positive');
  const lines = list('hoses', hoses, 2, 'nonNegative');
  const moduli = list('bulk', bulk, 3, 'positive');
  const stop = list('cushion', cushion, 3, 'nonNegative');
  if (2 * stop[0]! >= chambers[0]! + chambers[1]!)
    throw new RangeError('overlapping hydraulic cushions');
  if (o.relief !== undefined) {
    fields('hydraulic relief', o.relief, ['piston', 'rod']);
    if (o.relief.piston === undefined && o.relief.rod === undefined)
      throw new RangeError('expected a piston or rod relief valve');
  }
  const relief = [reliefValve(tank, o.relief?.piston), reliefValve(tank, o.relief?.rod)];
  const cavitation =
    o.cavitation !== undefined ? checkCavitation(o.cavitation, moduli[0]!, tank) : undefined;
  let restriction;
  if (throttle !== undefined) {
    fields('hydraulic throttle', throttle, [
      'volume',
      'diameter',
      'density',
      'discharge',
      'transition',
    ]);
    restriction = {
      volume: scalar('throttle volume', throttle.volume),
      ...throttlePort(throttle),
    };
  }
  return {
    supply,
    tank,
    areas,
    chambers,
    lines,
    moduli,
    stop,
    damping: scalar('damping', damping, 'nonNegative'),
    ...valveSettings(o),
    restriction,
    relief,
    cavitation,
  };
}

// Implicit end pressure for one port. With no valve flow the pressure would
// be base. The pressure drop to the reservoir has a linear branch near zero
// and a quadratic in sqrt(drop) outside it. Both are monotone.
function equilibrate(base: number, reservoir: number, port: Orifice, factor: number) {
  const head = reservoir - base;
  const gain = port.coefficient * factor;
  const slope = gain / Math.sqrt(port.transition);
  const magnitude = Math.abs(head);
  if (magnitude <= port.transition * (1 + slope)) return base + head * (slope / (1 + slope));
  const root = (2 * magnitude) / (Math.hypot(gain, 2 * Math.sqrt(magnitude)) + gain);
  return base + Math.sign(head) * gain * root;
}

function hydraulics(
  options: HydraulicOptions,
  state: HydraulicState,
  motion: HydraulicMotion,
  railPressure?: number
) {
  const c = circuit(options);
  fields('hydraulic state', state, ['spool', 'pressures']);
  fields('hydraulic motion', motion, ['stroke', 'speed', 'command']);
  const u = scalar('spool', state.spool, 'finite');
  if (Math.abs(u) > 1) throw new RangeError('valve spool out of range');
  const p = list('pressures', state.pressures, c.restriction ? 3 : 2, 'finite');
  const stroke = scalar('stroke', motion.stroke, 'finite'),
    speed = scalar('speed', motion.speed, 'finite');
  const command = Math.max(-1, Math.min(1, scalar('command', motion.command, 'finite')));
  const depths = [c.chambers[0]! + stroke, c.chambers[1]! - stroke];
  const [oil, hose, wall] = c.moduli as [number, number, number];
  const compliance = depths.map((depth, i) => {
    const chamber = scalar('chamber volume', depth * c.areas[i]!);
    const oilBulk = c.cavitation ? effectiveBulkModulus(p[i]!, oil, c.cavitation) : oil;
    return scalar(
      'hydraulic compliance',
      chamber * (1 / oilBulk + 1 / wall) + c.lines[i]! * (1 / oilBulk + 1 / hose)
    );
  });
  const cavCompliance = c.cavitation
    ? depths.map((depth, i) => {
        const chamber = depth * c.areas[i]!;
        const minB = c.cavitation!.minBulk;
        return chamber * (1 / minB + 1 / wall) + c.lines[i]! * (1 / minB + 1 / hose);
      })
    : undefined;
  const [clearance, spring, damper] = c.stop as [number, number, number];
  const side = depths.findIndex((d) => d <= clearance);
  const cushion =
    side === -1 ? 0 : (side === 0 ? 1 : -1) * spring * (clearance - depths[side]!) - damper * speed;
  const force = scalar(
    'hydraulic force',
    dot(c.areas, [p[0]!, -p[1]!]) - c.damping * speed + cushion,
    'finite'
  );
  function ports(spool: number) {
    const supply = railPressure ?? c.supply;
    return { valve: valvePort(c, spool), heads: spool >= 0 ? [supply, c.tank] : [c.tank, supply] };
  }
  const { heads, valve } = ports(u);
  const flows = [flow(heads[0]! - p[0]!, valve), flow(p[1]! - heads[1]!, valve)];
  const swept = [-c.areas[0]! * speed, c.areas[1]! * speed];
  const reliefFlows = c.relief.map((v, i) =>
    v ? v.conductance * Math.max(0, p[i]! - v.threshold) : 0
  );
  const reliefPower = reliefFlows.reduce((sum, q, i) => (q ? sum + q * (p[i]! - c.tank) : sum), 0);
  const pressureRates = [
    (flows[0]! + swept[0]! - reliefFlows[0]!) / compliance[0]!,
    (-flows[1]! + swept[1]! - reliefFlows[1]!) / compliance[1]!,
  ];
  if (c.restriction) {
    // The Chrono three-hose circuit measures line pressure separately.
    // The piston equation still uses the first directional valve flow.
    const lineBulk = c.cavitation ? effectiveBulkModulus(p[2]!, oil, c.cavitation) : oil;
    compliance.push(scalar('line compliance', c.restriction.volume * (1 / lineBulk + 1 / hose)));
    if (c.cavitation)
      cavCompliance!.push(c.restriction.volume * (1 / c.cavitation.minBulk + 1 / hose));
    flows.push(flow(p[2]! - p[0]!, c.restriction));
    pressureRates.push((flows[0]! - flows[2]!) / compliance[2]!);
  }
  const spoolRate = (command - u) * c.rate;
  if (![spoolRate, reliefPower, ...pressureRates, ...flows].every(Number.isFinite))
    throw new RangeError('nonfinite hydraulic response');
  const cavitating = c.cavitation
    ? [p[0]! < c.cavitation.vaporPressure, p[1]! < c.cavitation.vaporPressure]
    : undefined;
  const valveHeatPower =
    Math.abs((heads[0]! - p[0]!) * flows[0]!) +
    Math.abs((p[1]! - heads[1]!) * flows[1]!) +
    (c.restriction ? Math.abs((p[2]! - p[0]!) * flows[2]!) : 0);
  const report = {
    force,
    cushion,
    flows,
    reliefFlows,
    reliefPower,
    pressureRates,
    spoolRate,
    ...(cavitating && { cavitating }),
  };
  return { c, ports, p, u, command, swept, compliance, cavCompliance, valveHeatPower, report };
}

/** Instantaneous N, m³/s, Pa/s and normalized spool speed. Positive flows
 * enter the piston chamber, leave the rod chamber and leave the third hose. */
export function hydraulicResponse(
  options: HydraulicOptions,
  state: HydraulicState,
  motion: HydraulicMotion
) {
  return hydraulics(options, state, motion).report;
}

/** Backward Euler port flows at the given piston kinematics.
 * Returns a fresh state. The caller can commit it with its mechanical step. */
export function stepHydraulicActuator(
  options: HydraulicOptions,
  state: HydraulicState,
  motion: HydraulicMotion,
  dt: number
) {
  const { report, nodes, finish, c } = pressureStep(options, state, motion, dt);
  const next = finish(nodes.map((n) => n.isolated));
  return {
    ...report,
    ...(c.cavitation && {
      cavitating: [
        next.pressures[0]! < c.cavitation.vaporPressure,
        next.pressures[1]! < c.cavitation.vaporPressure,
      ],
    }),
    next,
  };
}

function pressureStep(
  options: HydraulicOptions,
  state: HydraulicState,
  motion: HydraulicMotion,
  dt: number
) {
  scalar('hydraulic timestep', dt);
  const { c, ports, p, u, command, swept, compliance, cavCompliance, report } = hydraulics(
    options,
    state,
    motion
  );
  const spool = stepSpool(options, u, command, c.rate, dt);
  const { heads, valve } = ports(spool);
  const cavityOf = (i: number): VaporCavity | undefined =>
    c.cavitation && cavCompliance && cavCompliance[i]! > compliance[i]!
      ? {
          vaporPressure: c.cavitation.vaporPressure,
          conductance: (cavCompliance[i]! - compliance[i]!) / dt,
        }
      : undefined;
  // Exact mirror of relief below vaporPressure: soft vapor-cavity compliance.
  const cavitate = (
    { vaporPressure, conductance }: VaporCavity,
    base: number,
    head: number,
    port: Orifice,
    factor: number
  ) => {
    const weight = 1 / (1 + factor * conductance);
    return equilibrate(
      vaporPressure + (base - vaporPressure) * weight,
      head,
      port,
      factor * weight
    );
  };
  const nodes = swept.map((q, i): ChamberEquation => {
    const factor = dt / compliance[i]!;
    const base = p[i]! + q * factor;
    const closed = equilibrate(base, heads[i]!, valve, factor);
    const relief = c.relief[i];
    const cavity = cavityOf(i);
    const node: ChamberEquation = {
      isolated: closed,
      base,
      factor,
      head: heads[i]!,
      valve,
      relief,
      ...(cavity && { cavities: [cavity] }),
    };
    if (relief && closed > relief.threshold) {
      // At cracking pressure both residuals coincide. The unique root remains
      // on the open branch. Absorb the linear vent into the same implicit solve.
      const weight = 1 / (1 + factor * relief.conductance);
      node.isolated = equilibrate(
        relief.threshold + (base - relief.threshold) * weight,
        heads[i]!,
        valve,
        factor * weight
      );
    } else if (cavity && closed < cavity.vaporPressure)
      node.isolated = cavitate(cavity, base, heads[i]!, valve, factor);
    return node;
  });
  function finish(pressures: number[], railPressure?: number) {
    if (c.restriction) {
      const head = spool >= 0 && railPressure !== undefined ? railPressure : heads[0]!;
      const source = flow(head - pressures[0]!, valve);
      const factor = dt / compliance[2]!;
      const base = p[2]! + source * factor;
      const closed = equilibrate(base, pressures[0]!, c.restriction, factor);
      const cavity = cavityOf(2);
      pressures.push(
        cavity && closed < cavity.vaporPressure
          ? cavitate(cavity, base, pressures[0]!, c.restriction, factor)
          : closed
      );
    }
    if (!pressures.every(Number.isFinite)) throw new RangeError('nonfinite hydraulic pressure');
    return { spool, pressures };
  }
  return { report, nodes, finish, compliance, c, supplyPort: spool >= 0 ? 0 : 1 };
}

/** One cylinder with prescribed motion for stepHydraulicNetwork. */
export interface HydraulicCircuit {
  readonly options: HydraulicOptions;
  readonly state: HydraulicState;
  readonly motion: HydraulicMotion;
}

/** Simultaneous backward Euler step on a network of hydraulic cylinders at
 * supplied piston kinematics. Cylinder and link flows use final pressures.
 * linkInflows is positive INTO each chamber, piston first. The optional rail
 * supplies every cylinder. Pass prescribed machine motions as the fifth
 * argument. With no cylinders the rail itself must specify supply and tank.
 * Retain rail.next with each results[i].next. */
export function stepHydraulicNetwork(
  cylinders: readonly HydraulicCircuit[],
  links: readonly HydraulicLink[],
  dt: number,
  rail?: HydraulicRailDrive,
  machines: readonly HydraulicMachineMotion[] = []
) {
  if (!Array.isArray(machines)) throw new TypeError('expected hydraulic machine motions array');
  if (machines.length && rail === undefined)
    throw new RangeError('hydraulic machines require a rail');
  if (!Array.isArray(cylinders) || (!cylinders.length && !machines.length && !rail?.options.hose))
    throw new RangeError('expected hydraulic cylinders');
  scalar('hydraulic timestep', dt);
  const edges = linkEdges(links, cylinders.length);
  const ports = Array.from(cylinders, (c: HydraulicCircuit) => {
    fields('hydraulic cylinder', c, ['options', 'state', 'motion']);
    return pressureStep(c.options, c.state, c.motion, dt);
  });
  const nodes = ports.flatMap((p) => p.nodes);
  const supplyPorts = ports.map((port, i) => i * 2 + port.supplyPort);
  const solve = (cavities?: readonly boolean[]) => {
    const unknowns = nodes.map((node) => ({ ...node }));
    const connections = [...edges];
    const connected =
      rail &&
      connectRail(cylinders, rail, dt, supplyPorts, unknowns, connections, machines, cavities);
    return {
      connected,
      connections,
      solution: solveLinks(unknowns, connections, rail !== undefined),
    };
  };
  let pass = solve();
  // Interior hose sections are eliminated, so their vapor branches are chosen here. Pressures
  // can only rise after the first pass. A section leaves the cavity set once and never returns.
  for (let k = 0; pass.connected?.cavities; k++) {
    const { p } = pass.solution;
    const next = pass.connected.cavities(p[p.length - 2]!, p[p.length - 1]!);
    if (!next) break;
    if (k > next.length + 1) throw new RangeError('hose cavitation iteration limit exceeded');
    pass = solve(next);
  }
  const finishRail = pass.connected?.finish;
  const { p, links: transfers, inflows } = pass.solution;
  // Internal rail edges are directional valve flows. Keep user connections
  // separate even when a chamber is fed from both sources in the same step.
  const railDeliveries = finishRail ? transfers.splice(links.length) : [];
  const railPressure = finishRail ? p[p.length - 1]! : undefined;
  if (finishRail) {
    inflows.fill(0);
    for (const [i, l] of transfers.entries()) {
      const { a, b } = pass.connections[i]!;
      inflows[a]! -= l.flow;
      inflows[b]! += l.flow;
    }
  }
  let extraHeatPower = transfers.reduce((sum, l) => sum + l.power, 0);
  const results = ports.map(({ finish, compliance }, i) => {
    const { options, motion } = cylinders[i]!;
    const next = finish(p.slice(2 * i, 2 * i + 2), railPressure);
    const { report, valveHeatPower } = hydraulics(options, next, motion, railPressure);
    extraHeatPower += valveHeatPower + report.reliefPower;
    const linkInflows = inflows.slice(2 * i, 2 * i + 2);
    for (const [j, q] of linkInflows.entries())
      if (q !== 0)
        report.pressureRates[j] = scalar(
          'linked pressure rate',
          report.pressureRates[j]! + q / compliance[j]!,
          'finite'
        );
    return { ...report, linkInflows, next };
  });
  const supply = finishRail?.(railPressure!, railDeliveries, p[p.length - 2], extraHeatPower);
  return { results, links: transfers, ...(supply && { rail: supply }) };
}

/** Current actuator travel and speed using the velocities at both pins. */
export function getHydraulicMotion(world: World, attachment: HydraulicAttachment) {
  fields('hydraulic attachment', attachment, [
    'bodyA',
    'bodyB',
    'anchorA',
    'anchorB',
    'referenceLength',
  ]);
  const { bodyA, bodyB, anchorA, anchorB, referenceLength } = attachment;
  if (bodyA === bodyB) throw new RangeError('hydraulic actuator needs two distinct bodies');
  const pointA = pointToWorld(bodyPose(world, bodyA), readWorldVector(world, 'anchorA', anchorA));
  const pointB = pointToWorld(bodyPose(world, bodyB), readWorldVector(world, 'anchorB', anchorB));
  const delta = sub(pointB, pointA);
  const distance = scalar('hydraulic actuator length', length(delta));
  const axis = scale(delta, 1 / distance);
  const velocity = (body: BodyHandle, point: number[]) =>
    readWorldVector(
      world,
      'anchor velocity',
      velocityAtPoint(world, body, point.slice(0, world.dims))
    );
  const speed = dot(axis, sub(velocity(bodyB, pointB), velocity(bodyA, pointA)));
  const stroke = distance - scalar('hydraulic reference length', referenceLength);
  return { pointA, pointB, axis, stroke, speed };
}

/** Sample two local anchors and queue the equal and opposite start-of-step
 * cylinder loads. Call once per mechanical timestep, then retain result.next. */
export function applyHydraulicActuator(
  world: World,
  attachment: HydraulicAttachment,
  options: HydraulicOptions,
  state: HydraulicState,
  command: number,
  dt: number
) {
  const { pointA, pointB, axis, stroke, speed } = getHydraulicMotion(world, attachment);
  const { bodyA, bodyB } = attachment;
  if (!isBodyEnabled(world, bodyA) || !isBodyEnabled(world, bodyB))
    throw new RangeError('disabled hydraulic actuator body');
  const result = stepHydraulicActuator(options, state, { stroke, speed, command }, dt);
  const force = scale(axis, result.force);
  const loads = new PendingLoads(world, { planar: true });
  if (getBodyType(world, bodyA) === 'dynamic') loads.atPoint(bodyA, neg(force), pointA);
  if (getBodyType(world, bodyB) === 'dynamic') loads.atPoint(bodyB, force, pointB);
  loads.commit();
  return { ...result, stroke, speed, forceOnB: force.slice(0, world.dims) };
}
