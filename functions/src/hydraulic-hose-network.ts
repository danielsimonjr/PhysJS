/** Delivery hose with turbulent drag or mixture storage, solved at the end-of-step state. */
import { scalar } from './continuum/common';
import { hoseSectionLoss } from './hydraulic-fluid';
import type { HydraulicHoseReport, PreparedHose } from './hydraulic-hose';
import {
  mixtureEnergy,
  mixtureRate,
  type MixtureLaw,
  type MixtureStorage,
} from './hydraulic-mixture';

/** End flows of an eliminated line and their derivatives with respect to the end pressures. */
export interface LineResponse {
  inletFlow: number;
  outletFlow: number;
  /** d(inletFlow)/d(inlet), -d(outletFlow)/d(outlet) and the common cross derivative. */
  inletSlope: number;
  outletSlope: number;
  cross: number;
  /** Magnitude of the rounding terms in the two flows. */
  scale: number;
}

const ITERATIONS = 64;

/**
 * Nonlinear counterpart of reduceHose. For given end pressures the interior pressures minimize
 * a convex potential: every storage rate and section flow increases with its pressure. Damped Newton
 * steps with a tridiagonal solve keep the work linear in the number of sections.
 */
export function solveHose(
  line: PreparedHose,
  railPressure: number,
  railCompliance: number,
  railMixture: { law: MixtureLaw; volume: number } | undefined,
  tank: number,
  dt: number
) {
  const { p, q, compliance, inletCompliance, inertance, resistance, mixture, turbulent } = line;
  const n = q.length;
  const momentum = inertance / dt;
  const sectionVolume = line.area * line.dx;
  const outletCompliance = railCompliance + 0.5 * compliance;
  const storage = (volume: number, start: number): MixtureStorage[] =>
    mixture ? [{ law: mixture, rate: volume / dt, start }] : [];
  const inletMixtures = storage(line.inletVolume + 0.5 * sectionVolume, p[0]!);
  const interior = p.map((start, i) => (i === 0 ? [] : storage(sectionVolume, start)));
  const outletMixtures = [
    ...storage(0.5 * sectionVolume, railPressure),
    ...(railMixture
      ? [{ law: railMixture.law, rate: railMixture.volume / dt, start: railPressure }]
      : []),
  ];
  const loss = (flow: number) =>
    turbulent
      ? hoseSectionLoss(
          flow,
          line.dx,
          line.diameter,
          line.area,
          line.density,
          line.viscosity,
          true,
          line.roughness
        )
      : { drop: resistance * flow, tangent: resistance };

  // Root of momentum q' + drop(q') = momentum q + dp. The left side is odd and increasing.
  function sectionFlow(start: number, head: number) {
    const drive = momentum * start + head;
    const target = Math.abs(drive);
    let low = 0,
      high = target / (momentum + resistance);
    let flow = Math.min(high, Math.abs(start) || high);
    let { drop, tangent } = loss(flow);
    for (let k = 0; turbulent && k < 2 * ITERATIONS; k++) {
      const residual = momentum * flow + drop - target;
      if (Math.abs(residual) <= 2 * Number.EPSILON * target) break;
      if (residual > 0) high = flow;
      else low = flow;
      const newton = flow - residual / (momentum + tangent);
      const next = newton > low && newton < high ? newton : 0.5 * (low + high);
      if (next === flow || next === low || next === high) break;
      flow = next;
      ({ drop, tangent } = loss(flow));
    }
    if (!turbulent) flow = high;
    return { flow: Math.sign(drive) * flow, slope: 1 / (momentum + tangent) };
  }

  function evaluate(x: Float64Array) {
    const flows = new Float64Array(n),
      slopes = new Float64Array(n),
      scales = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const s = sectionFlow(q[i]!, x[i]! - x[i + 1]!);
      flows[i] = s.flow;
      slopes[i] = s.slope;
      scales[i] =
        s.slope * (Math.abs(x[i]!) + Math.abs(x[i + 1]!) + Math.abs(momentum * q[i]!)) +
        Math.abs(s.flow);
    }
    const residuals = new Float64Array(n),
      diagonal = new Float64Array(n);
    let converged = true;
    for (let i = 1; i < n; i++) {
      const c = compliance / dt;
      let scale = c * (Math.abs(x[i]!) + Math.abs(p[i]!)) + scales[i - 1]! + scales[i]!;
      residuals[i] = c * (x[i]! - p[i]!) + flows[i]! - flows[i - 1]!;
      diagonal[i] = c + slopes[i - 1]! + slopes[i]!;
      for (const m of interior[i]!) {
        const r = mixtureRate(m, x[i]!);
        residuals[i]! += r.flow;
        diagonal[i]! += r.slope;
        scale += r.scale;
      }
      if (!Number.isFinite(residuals[i]!) || !Number.isFinite(scale))
        throw new RangeError('nonfinite hydraulic hose residual');
      if (Math.abs(residuals[i]!) > 32 * Number.EPSILON * scale) converged = false;
    }
    return { x, flows, slopes, scales, residuals, diagonal, converged };
  }
  type Trial = ReturnType<typeof evaluate>;

  // Interior rows: diagonal[i] and off diagonals -slopes[i - 1], -slopes[i].
  function tridiagonal({ diagonal, slopes }: Trial, rhs: Float64Array) {
    const upper = new Float64Array(n + 1),
      y = new Float64Array(n + 1);
    for (let i = 1; i < n; i++) {
      const pivot = diagonal[i]! - (i > 1 ? slopes[i - 1]! * upper[i - 1]! : 0);
      upper[i] = slopes[i]! / pivot;
      y[i] = (rhs[i]! + (i > 1 ? slopes[i - 1]! * y[i - 1]! : 0)) / pivot;
    }
    for (let i = n - 2; i > 0; i--) y[i]! += upper[i]! * y[i + 1]!;
    return y;
  }

  let guess: Float64Array = Float64Array.from([...p, railPressure]);
  function relax(inlet: number, outlet: number) {
    const start = guess.slice();
    start[0] = inlet;
    start[n] = outlet;
    let current = evaluate(start);
    for (let k = 0; !current.converged; k++) {
      if (k >= ITERATIONS) throw new RangeError('hydraulic hose iteration limit exceeded');
      const { residuals } = current;
      const correction = tridiagonal(current, residuals);
      const descent = (r: Float64Array) => r.reduce((sum, v, i) => sum + v * correction[i]!, 0);
      const initial = descent(residuals);
      let accepted: Trial | undefined;
      for (let scale = 1; scale >= 2 ** -30; scale *= 0.5) {
        const trial = evaluate(current.x.map((v, i) => v - scale * correction[i]!));
        if (trial.converged || descent(trial.residuals) >= -0.25 * initial) {
          accepted = trial;
          break;
        }
      }
      if (!accepted) throw new RangeError('hydraulic hose step failed to reduce residual');
      current = accepted;
    }
    guess = current.x;
    return current;
  }

  function respond(inlet: number, outlet: number): LineResponse {
    const state = relax(inlet, outlet);
    const { flows, slopes, scales } = state;
    const first = slopes[0]!,
      last = slopes[n - 1]!;
    const scale = Math.max(scales[0]!, scales[n - 1]!);
    const ends = { inletFlow: flows[0]!, outletFlow: flows[n - 1]!, scale };
    if (n === 1) return { ...ends, inletSlope: first, outletSlope: first, cross: first };
    const unit = (i: number, value: number) => {
      const rhs = new Float64Array(n);
      rhs[i] = value;
      return tridiagonal(state, rhs);
    };
    const left = unit(1, first),
      right = unit(n - 1, last);
    return {
      ...ends,
      inletSlope: first * (1 - left[1]!),
      outletSlope: last * (1 - right[n - 1]!),
      cross: last * left[n - 1]!,
    };
  }

  function finish(
    inlet: number,
    outlet: number,
    inletMachineFlow: number,
    railMachineFlow: number
  ) {
    const { x, flows } = relax(inlet, outlet);
    let storedEnergy = 0,
      numericalLoss = 0,
      lossPower = 0;
    const store = (c: number, mixtures: MixtureStorage[], start: number, end: number) => {
      storedEnergy += 0.5 * c * (end - tank) ** 2;
      numericalLoss += 0.5 * c * (end - start) ** 2;
      for (const m of mixtures) {
        const e = mixtureEnergy(m, end, tank, dt);
        storedEnergy += e.stored;
        numericalLoss += e.loss;
      }
    };
    store(inletCompliance, inletMixtures, p[0]!, inlet);
    store(outletCompliance, outletMixtures, railPressure, outlet);
    for (let i = 0; i < n; i++) {
      if (i > 0) store(compliance, interior[i]!, p[i]!, x[i]!);
      const flow = flows[i]!;
      storedEnergy += 0.5 * inertance * flow ** 2;
      numericalLoss += 0.5 * inertance * (flow - q[i]!) ** 2;
      lossPower += loss(flow).drop * flow;
    }
    const report: HydraulicHoseReport = {
      inletPressure: inlet,
      inletFlow: flows[0]!,
      outletFlow: flows[n - 1]!,
      inletMachineFlow,
      railMachineFlow,
      storedEnergy,
      numericalLoss,
      lossPower,
    };
    for (const [key, value] of Object.entries(report)) scalar('hose ' + key, value, 'finite');
    return { next: { pressures: Array.from(x.subarray(0, n)), flows: Array.from(flows) }, report };
  }
  return {
    inletPressure: p[0]!,
    inletCompliance,
    outletCompliance,
    inletMixtures,
    outletMixtures,
    respond,
    finish,
  };
}
