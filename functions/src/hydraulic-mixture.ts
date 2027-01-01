/** Oil stored by compression of a liquid, air and vapor mixture, as an exact function of pressure. */
import { VAPOR_BAND, mixtureModulus, type ResolvedCavitation } from './hydraulic-fluid';

/**
 * Compression of the mixture beyond that of the pure liquid, per unit volume.
 * A step that stores `strain(end) - strain(start)` returns all its oil when the pressure returns.
 */
export interface MixtureLaw {
  /** Excess compliance 1/K(p) - 1/liquidBulk in 1/Pa. This is the derivative of strain. */
  slope(pressure: number): number;
  /** Excess volume strain, zero at infinite pressure when air is present. */
  strain(pressure: number): number;
  /** Integral of pressure times slope in Pa. Only differences have a meaning. */
  work(pressure: number): number;
}

/** One mixture volume in a backward Euler pressure equation. */
export interface MixtureStorage {
  law: MixtureLaw;
  /** Volume divided by the timestep, m³/s. */
  rate: number;
  /** Pressure at the start of the step, Pa. */
  start: number;
}

/** Storage rate in m³/s, its pressure derivative and the magnitude of its rounding terms. */
export function mixtureRate({ law, rate, start }: MixtureStorage, pressure: number) {
  const slope = law.slope(pressure);
  const end = law.strain(pressure),
    initial = law.strain(start);
  return {
    flow: rate * (end - initial),
    slope: rate * slope,
    scale: rate * (Math.abs(end) + Math.abs(initial) + slope * Math.abs(pressure)),
  };
}

/** Energy in J relative to tank pressure, and the backward Euler loss of a step to `pressure`. */
export function mixtureEnergy(
  { law, rate, start }: MixtureStorage,
  pressure: number,
  tank: number,
  dt: number
) {
  const energy = (p: number) => law.work(p) - tank * law.strain(p);
  const end = energy(pressure);
  return {
    stored: rate * dt * (end - energy(tank)),
    loss:
      rate *
      dt *
      ((pressure - tank) * (law.strain(pressure) - law.strain(start)) - (end - energy(start))),
  };
}

// Gauss-Legendre rule on [-1, 1] from Newton iteration on the Legendre recurrence.
const ORDER = 12;
const RULE = Array.from({ length: ORDER }, (_, i) => {
  let x = Math.cos((Math.PI * (i + 0.75)) / (ORDER + 0.5)),
    derivative = 1;
  for (let k = 0; k < 8; k++) {
    let previous = 1,
      value = x;
    for (let n = 2; n <= ORDER; n++)
      [previous, value] = [value, ((2 * n - 1) * x * value - (n - 1) * previous) / n];
    derivative = (ORDER * (x * value - previous)) / (x * x - 1);
    x -= value / derivative;
  }
  return { x, weight: 2 / ((1 - x * x) * derivative * derivative) };
});

/** Storage law whose slope agrees with effectiveBulkModulus at every pressure. */
export function mixtureLaw(c: ResolvedCavitation, liquidBulk: number): MixtureLaw {
  const { vaporPressure, atmosphericPressure, airFraction, polytropic, minBulk } = c;
  const soft = Math.max(0, 1 / minBulk - 1 / liquidBulk);
  if (soft === 0) return { slope: () => 0, strain: () => 0, work: () => 0 };
  const top = vaporPressure + VAPOR_BAND;
  // Free air follows p V^n = const, so the antiderivatives of its compliance are elementary.
  const airStrain = (p: number) =>
    airFraction === 0 ? 0 : -airFraction * (atmosphericPressure / p) ** (1 / polytropic);
  const airSlope = (p: number) => -airStrain(p) / (polytropic * p);
  const exponent = 1 - 1 / polytropic;
  const airWork = (p: number) => {
    if (airFraction === 0) return 0;
    const ratio = Math.log(p / atmosphericPressure);
    const growth = exponent === 0 ? ratio : Math.expm1(exponent * ratio) / exponent;
    return (airFraction * atmosphericPressure * growth) / polytropic;
  };
  // Below the knee the modulus is minBulk: under the vapor pressure, or where the air alone is softer.
  const clamp =
    airFraction === 0
      ? 0
      : atmosphericPressure *
        (airFraction / (polytropic * soft * atmosphericPressure)) **
          (polytropic / (polytropic + 1));
  const knee = Math.max(vaporPressure, clamp);
  const slope = (p: number) => {
    if (p <= knee) return soft;
    if (p >= top) return airSlope(p);
    return 1 / mixtureModulus(p, liquidBulk, c) - 1 / liquidBulk;
  };
  const integrate = (a: number, b: number) => {
    const middle = 0.5 * (a + b),
      half = 0.5 * (b - a);
    let strain = 0,
      work = 0;
    for (const { x, weight } of RULE) {
      const p = middle + half * x;
      const term = half * weight * slope(p);
      strain += term;
      work += term * p;
    }
    return { strain, work };
  };
  // The ramp has no elementary integral. Panels grow with the distance to its nearest
  // singular point: the vapor pressure, where the modulus is small, and zero pressure.
  interface Panel {
    from: number;
    to: number;
    strain: number;
    work: number;
  }
  let table: Panel[] | undefined;
  function panels() {
    if (table) return table;
    const result: Panel[] = [];
    const width = VAPOR_BAND * Math.sqrt(minBulk / (3 * liquidBulk));
    for (let from = knee; from < top;) {
      const reach = Math.hypot(from - vaporPressure, width);
      const next = from + (airFraction === 0 ? reach : Math.min(reach, from));
      const to = next < top ? next : top;
      if (to <= from) throw new RangeError('minBulk is too small for the vapor pressure interval');
      result.push({ from, to, ...integrate(from, to) });
      from = to;
    }
    // Store the integral from the start of each panel to infinity.
    let strain = airStrain(top),
      work = airWork(top);
    for (const panel of result.reverse()) {
      strain = panel.strain = strain - panel.strain;
      work = panel.work = work - panel.work;
    }
    return (table = result.reverse());
  }
  function evaluate(p: number) {
    if (p >= top && p >= knee) return { strain: airStrain(p), work: airWork(p) };
    const origin = knee >= top ? { strain: airStrain(knee), work: airWork(knee) } : panels()[0]!;
    if (p <= knee)
      return {
        strain: origin.strain + soft * (p - knee),
        work: origin.work + 0.5 * soft * (p - knee) * (p + knee),
      };
    const panel = table!.find((x) => p <= x.to)!;
    const part = integrate(panel.from, p);
    return { strain: panel.strain + part.strain, work: panel.work + part.work };
  }
  return { slope, strain: (p) => evaluate(p).strain, work: (p) => evaluate(p).work };
}
