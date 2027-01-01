/** Passive hydraulic ports. One signed flow and one pressure drop per connection. */
import { lusolve } from '@danielsimonjr/mathts-functions';
import { fields, scalar } from './continuum/common';
import type { LineResponse } from './hydraulic-hose-network';
import { mixtureRate, type MixtureStorage } from './hydraulic-mixture';

interface ThrottleOptions {
  /** Orifice diameter in m at full opening. Default 0.006. */
  readonly diameter?: number;
  /** Oil density in kg/m³. Default 850. */
  readonly density?: number;
  /** Discharge coefficient. Default 0.8. */
  readonly discharge?: number;
  /** Pressure drop separating linear and square-root flow in Pa. Default 200000. */
  readonly transition?: number;
}

/** A bidirectional restriction. Positive flow goes from A to B.
 * Use zero-based drive indices, or hydraulic IDs in a scenario. */
export interface HydraulicLink<Drive extends number | string = number> extends ThrottleOptions {
  readonly driveA: Drive;
  readonly chamberA: 'piston' | 'rod';
  readonly driveB: Drive;
  readonly chamberB: 'piston' | 'rod';
  /** Fraction of the full orifice area exposed, from 0 to 1. Default 1. */
  readonly opening?: number;
}

export interface HydraulicLinkReport {
  /** End pressure at A minus that at B, Pa. */
  pressureDrop: number;
  /** Signed volume rate from A toward B, m³/s. */
  flow: number;
  /** Hydraulic power dissipated in the restriction, W. */
  power: number;
}

export interface Orifice {
  coefficient: number;
  transition: number;
}

export function throttlePort({
  diameter = 0.006,
  density = 850,
  discharge = 0.8,
  transition = 2e5,
}: ThrottleOptions): Orifice {
  const area = (Math.PI * scalar('throttle diameter', diameter) ** 2) / 4;
  return {
    coefficient: scalar(
      'throttle coefficient',
      scalar('throttle discharge', discharge) * area * Math.sqrt(2 / scalar('oil density', density))
    ),
    transition: scalar('throttle transition', transition),
  };
}

export function flow(dp: number, port: Orifice) {
  return (port.coefficient * dp) / Math.sqrt(Math.max(Math.abs(dp), port.transition));
}

function slope(dp: number, port: Orifice) {
  const magnitude = Math.abs(dp);
  return magnitude <= port.transition
    ? port.coefficient / Math.sqrt(port.transition)
    : (0.5 * port.coefficient) / Math.sqrt(magnitude);
}

export interface Edge {
  a: number;
  b: number;
  port: Orifice;
}

export function linkEdges(links: readonly HydraulicLink[], count: number): Edge[] {
  if (!Array.isArray(links)) throw new TypeError('expected hydraulic links array');
  function portIndex(drive: number, chamber: string) {
    if (!Number.isSafeInteger(drive) || drive < 0 || drive >= count)
      throw new RangeError('unknown hydraulic drive');
    if (chamber !== 'piston' && chamber !== 'rod')
      throw new RangeError('unknown hydraulic chamber');
    return drive * 2 + (chamber === 'piston' ? 0 : 1);
  }
  return Array.from(links, (link: HydraulicLink) => {
    fields('hydraulic link', link, [
      'driveA',
      'driveB',
      'chamberA',
      'chamberB',
      'diameter',
      'density',
      'discharge',
      'transition',
      'opening',
    ]);
    const a = portIndex(link.driveA, link.chamberA),
      b = portIndex(link.driveB, link.chamberB);
    if (a === b) throw new RangeError('hydraulic link needs distinct chambers');
    const { opening = 1 } = link;
    if (scalar('hydraulic opening', opening, 'nonNegative') > 1)
      throw new RangeError('hydraulic opening exceeds 1');
    const port = throttlePort(link);
    port.coefficient *= opening;
    return { a, b, port };
  });
}

export function resolveHydraulicLinks(
  links: readonly HydraulicLink<string>[],
  ids: readonly string[]
) {
  if (!Array.isArray(links)) throw new TypeError('expected hydraulic links array');
  const index = new Map(ids.map((id, i) => [id, i]));
  function resolve(id: string) {
    const i = index.get(id);
    if (i === undefined) throw new RangeError('unknown hydraulic link drive ' + id);
    return i;
  }
  return Array.from(links, (l: HydraulicLink<string>) => ({
    ...l,
    driveA: resolve(l.driveA),
    driveB: resolve(l.driveB),
  }));
}

/** One pressure unknown per chamber. The isolated port solution starts Newton. */
export interface ChamberEquation {
  isolated: number;
  base: number;
  factor: number;
  head: number;
  valve: Orifice;
  /** An inlet spool can expose both reservoirs in one reversal step. */
  drain?: { head: number; port: Orifice };
  /** Off-diagonal term retained after eliminating a delivery hose. */
  peer?: { node: number; reference: number; conductance: number };
  relief: { threshold: number; conductance: number } | undefined;
  /** Air and vapor volumes that store oil in addition to the linear compliance. */
  mixtures?: readonly MixtureStorage[];
}

/** A delivery hose eliminated between two nodes, with flows that depend nonlinearly on both. */
export interface LineElement {
  inlet: number;
  outlet: number;
  respond(inlet: number, outlet: number): LineResponse;
}

export function solveLinks(
  nodes: ChamberEquation[],
  edges: Edge[],
  hasRail = false,
  line?: LineElement
): {
  p: number[];
  inflows: number[];
  links: HydraulicLinkReport[];
} {
  const initialPressures = nodes.map((n) => n.isolated);
  if (!edges.length && !hasRail)
    return { p: initialPressures, inflows: nodes.map(() => 0), links: [] };
  // Write the backward Euler residuals as *volume rates*. An open edge adds
  // its differential conductance to both diagonals and the negative of that
  // conductance to both off-diagonals. Storage makes the system definite even
  // when all the directional valves are closed.
  function evaluate(p: number[]) {
    const jacobian = nodes.map(() => new Array<number>(nodes.length).fill(0));
    const inflows = p.map(() => 0);
    const terms = nodes.map(({ base, factor, head, valve, drain, relief, mixtures, peer }, i) => {
      const pressure = p[i]!,
        dp = pressure - head;
      const open = relief && pressure > relief.threshold;
      const vent = open ? relief.conductance : 0;
      const gas = (mixtures ?? []).map((m) => mixtureRate(m, pressure));
      const derivative = slope(dp, valve);
      jacobian[i]![i] = 1 / factor + derivative + vent;
      const directional = flow(dp, valve);
      const discharge = open ? vent * (pressure - relief.threshold) : 0;
      let residual = (pressure - base) / factor + directional + discharge;
      // Quantities close to equal pressure can lose digits in the subtraction.
      let scale =
        (Math.abs(pressure) + Math.abs(base)) / factor +
        derivative * (Math.abs(pressure) + Math.abs(head)) +
        vent * Math.abs(pressure);
      for (const m of gas) {
        jacobian[i]![i]! += m.slope;
        residual += m.flow;
        scale += m.scale;
      }
      if (peer) {
        const other = p[peer.node]!;
        jacobian[i]![peer.node]! -= peer.conductance;
        residual -= peer.conductance * (other - peer.reference);
        scale += peer.conductance * (Math.abs(other) + Math.abs(peer.reference));
      }
      if (drain) {
        const drop = pressure - drain.head;
        const gain = slope(drop, drain.port);
        jacobian[i]![i]! += gain;
        residual += flow(drop, drain.port);
        scale += gain * (Math.abs(pressure) + Math.abs(drain.head));
      }
      return { residual, scale };
    });
    if (line) {
      const { inlet: a, outlet: b } = line;
      const r = line.respond(p[a]!, p[b]!);
      terms[a]!.residual += r.inletFlow;
      terms[b]!.residual -= r.outletFlow;
      terms[a]!.scale += r.scale;
      terms[b]!.scale += r.scale;
      jacobian[a]![a]! += r.inletSlope;
      jacobian[b]![b]! += r.outletSlope;
      jacobian[a]![b]! -= r.cross;
      jacobian[b]![a]! -= r.cross;
    }
    const links = edges.map(({ a, b, port }) => {
      const pressureDrop = p[a]! - p[b]!,
        q = flow(pressureDrop, port);
      const gain = slope(pressureDrop, port);
      const scale = gain * (Math.abs(p[a]!) + Math.abs(p[b]!));
      for (const i of [a, b]) {
        const j = i === a ? b : a;
        inflows[i]! += i === a ? -q : q;
        terms[i]!.scale += scale;
        jacobian[i]![i]! += gain;
        jacobian[i]![j]! -= gain;
      }
      return {
        pressureDrop,
        flow: q,
        power: scalar('hydraulic link power', pressureDrop * q, 'nonNegative'),
      };
    });
    const residuals = terms.map((term, i) => term.residual - inflows[i]!);
    let converged = true;
    for (const [i, r] of residuals.entries()) {
      const tolerance = 64 * Number.EPSILON * terms[i]!.scale;
      if (!Number.isFinite(r) || !Number.isFinite(tolerance))
        throw new RangeError('nonfinite hydraulic link residual');
      if (Math.abs(r) > tolerance) converged = false;
    }
    return { p, links, inflows, jacobian, residuals, converged };
  }
  let current = evaluate(initialPressures);
  for (let k = 0; !current.converged; k++) {
    if (k >= 32) throw new RangeError('hydraulic link iteration limit exceeded');
    // Scale each row by the local pressure response before the dense solve.
    const d = current.jacobian.map((r, i) => r[i]!);
    const correction =
      nodes.length === 1
        ? [[current.residuals[0]! / d[0]!]]
        : (lusolve(
            current.jacobian.map((r, i) => r.map((x) => x / d[i]!)),
            current.residuals.map((r, i) => r / d[i]!)
          ) as number[][]);
    // Along the Newton direction the derivative of the convex pressure
    // potential increases monotonically. Limit the overshoot, especially
    // when several restrictions reverse across the square-root branch.
    const descent = (residuals: number[]) =>
      residuals.reduce((s, r, i) => s + r * correction[i]![0]!, 0);
    const initial = descent(current.residuals);
    if (!Number.isFinite(initial) || initial <= 0)
      throw new RangeError('singular hydraulic link system');
    let accepted;
    for (let scale = 1; scale >= 2 ** -20; scale *= 0.5) {
      const trial = evaluate(current.p.map((x, i) => x - scale * correction[i]![0]!));
      if (trial.converged || descent(trial.residuals) >= -0.25 * initial) {
        accepted = trial;
        break;
      }
    }
    if (!accepted) throw new RangeError('hydraulic link step failed to reduce residual');
    current = accepted;
  }
  return current;
}
