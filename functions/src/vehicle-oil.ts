/** Oil cooling and parallel, equally supplied wet plate packs. */
import { fields, scalar } from './continuum/common';
import { gearboxPack, packCount } from './joints/clutch-thermal';
import { checkGearboxHistory } from './joints/shaft-gearbox';
import { checkOilHistory } from './joints/torque-converter';
import type { Multibody } from './multibody/model';

export interface OilCirculation {
  /** Total circulating mass rate in kg/s across all gear packs. */
  readonly massFlow: number;
  /** Oil specific heat in J/(kg K). */
  readonly specificHeat: number;
  /** Fraction of the maximum heat transfer, in [0,1], default 1. */
  readonly effectiveness?: number;
}

export function circulationRate(config: OilCirculation, m: Multibody) {
  fields('oilCirculation', config, ['massFlow', 'specificHeat', 'effectiveness']);
  if (!m.shaftGearboxes![0]!.thermal || !m.torqueConverters![0]!.thermal)
    throw new RangeError('oilCirculation requires converter and gearbox thermal settings');
  const flow = scalar('massFlow', config.massFlow, 'nonNegative');
  const cp = scalar('specificHeat', config.specificHeat);
  const efficiency = scalar(
    'effectiveness',
    config.effectiveness === undefined ? 1 : config.effectiveness,
    'unitInterval'
  );
  return scalar('oil heat capacity rate', flow * cp * efficiency, 'nonNegative');
}

// End and interval-mean temperature increments for a scalar decay mode
// with constant input. Taylor expansion avoids cancellation near zero.
const end = (x: number) => (x === 0 ? 1 : -Math.expm1(-x) / x);
const mean = (x: number) =>
  x < 1e-4 ? 0.5 - x * (1 / 6 - x * (1 / 24 - x / 120)) : (1 - end(x)) / x;

/** Replace the separate cooler updates by the simultaneous solution for
 * the same accepted mechanical work. The common oil temperature couples
 * only to the mean pack. Differences from that mean decay independently. */
export function circulateOil(before: Multibody, after: Multibody, k: number, h: number) {
  const oil = before.torqueConverters![0]!.thermal!,
    next = after.torqueConverters![0]!.thermal!;
  const box = before.shaftGearboxes![0]!,
    updated = after.shaftGearboxes![0]!;
  const n = packCount(box),
    plates = box.thermal!;
  const co = oil.heatCapacity,
    cp = plates.heatCapacity;
  const to = oil.ambientTemperature + oil.state[0]! / co;
  const packs = Array.from({ length: n }, (_, i) => {
    const input = gearboxPack(box, i).state,
      output = gearboxPack(updated, i).state;
    return {
      input,
      output,
      t: plates.ambientTemperature + input[0]! / cp,
      q: output[1]! - input[1]!,
    };
  });
  const tp = packs.reduce((sum, p) => sum + p.t / n, 0),
    qp = packs.reduce((sum, p) => sum + p.q / n, 0);
  const qo = next.state[1]! - oil.state[1]!;
  // Dimensionless decay matrix [[a,-c],[-b,d]]. Compute the slow
  // eigenvalue from the determinant even when the cooler is insulated.
  const r = (h * oil.cooling) / co,
    s = (h * plates.cooling) / cp,
    c = (h * k) / co,
    b = (h * k) / n / cp;
  const a = r + c,
    d = s + b;
  const gap = Math.hypot(a - d, 2 * Math.sqrt(c) * Math.sqrt(b));
  const fast = scalar('oil decay', 0.5 * a + 0.5 * d + 0.5 * gap, 'nonNegative');
  if (!fast || (!c && !b)) return;
  const slow = (r / fast) * d + (c / fast) * s;
  const delta = to - tp;
  const u = qo / co - r * (to - oil.ambientTemperature);
  const v = qp / cp - s * (tp - plates.ambientTemperature);
  // Apply f(A) = f(fast) I + (f(slow)-f(fast)) (fast I - A) / gap.
  function modes(f: (x: number) => number) {
    const hi = f(fast),
      scale = gap ? (f(slow) - hi) / gap : 0;
    return [
      // Separate the initial oil-to-pack difference so a high circulation
      // rate cannot erase the small common heating rate by cancellation.
      hi * (u - c * delta) + scale * ((d - slow) * u + c * (v + (slow - s) * delta)),
      hi * (v + b * delta) + scale * ((a - slow) * v + b * (u + (r - slow) * delta)),
    ] as const;
  }
  const [oilRise, plateRise] = modes(end);
  const [oilMean, plateMean] = modes(mean);
  next.state[0] = oil.state[0]! + co * oilRise;
  const cooler = h * oil.cooling * (to - oil.ambientTemperature + oilMean);
  // During fast mixing the two means can be nearly equal. In that limit
  // the reservoir energy balance gives the better conditioned transfer.
  const transfer = c + b > 1 ? qo - co * oilRise - cooler : h * k * (delta + oilMean - plateMean);
  next.state[2] = oil.state[2]! + cooler;
  next.state[3] = oil.state[3]! + transfer;
  checkOilHistory(next, next.state, true);
  for (const { input, output, t, q } of packs) {
    const change = cp * (plateRise + end(d) * ((q - qp) / cp - d * (t - tp)));
    output[0] = input[0]! + change;
    output[2] = input[2]! + (q - change);
  }
  checkGearboxHistory(updated, updated.selector, updated.state);
}
