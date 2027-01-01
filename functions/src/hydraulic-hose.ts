/** Staggered pressure and flow control volumes for a straight delivery hose. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar } from './continuum/common';
import {
  checkCavitation,
  type HydraulicCavitationOptions,
  type ResolvedCavitation,
} from './hydraulic-fluid';
import { mixtureLaw } from './hydraulic-mixture';
import { readValue } from './world/validate';

/** Uniform line. Effective bulk modulus includes the wall compliance. */
export interface HydraulicHoseOptions {
  /** Length and internal diameter, m. */
  readonly length: number;
  readonly diameter: number;
  /** Number of sections of fluid with independent axial momentum. */
  readonly sections: number;
  /** Density in kg/m³. Default 850. */
  readonly density?: number;
  /** Dynamic viscosity in Pa s for laminar/turbulent losses. Default 0. */
  readonly viscosity?: number;
  /** Effective hose bulk modulus in Pa. Default 1.5e9. */
  readonly bulk?: number;
  /** Extra volume at the metering inlet, m³, at hose bulk modulus. Default 0. */
  readonly inletVolume?: number;
  /** Enable laminar-to-turbulent Darcy-Weisbach friction (Haaland formula). Default false. */
  readonly turbulent?: boolean;
  /** Internal pipe wall roughness in m for turbulent friction. Default 0 (smooth). */
  readonly roughness?: number;
  /** Optional cavitation and entrained-air bulk-modulus model. Default: that of the rail. */
  readonly cavitation?: HydraulicCavitationOptions;
}

/** Restart buffers ordered from metering inlet to the delivery rail. */
export interface HydraulicHoseState {
  /** Inlet followed by the interior pressures, Pa. Rail pressure is stored separately. */
  readonly pressures: NumericInput;
  /** Flow in each section toward the rail in m³/s, signed. */
  readonly flows: NumericInput;
}

export interface HydraulicHoseReport {
  /** Pressure after inlet metering, Pa. */
  inletPressure: number;
  /** Signed flow in the first and last sections, m³/s. */
  inletFlow: number;
  outletFlow: number;
  /** Net machine flows at the two ends, positive into the fluid in m³/s. */
  inletMachineFlow: number;
  railMachineFlow: number;
  /** Final kinetic and tank-referenced compression energy in J, including both terminal volumes. */
  storedEnergy: number;
  /** Viscous dissipation at the final flow rates, W. */
  lossPower: number;
  /** Backward Euler dissipation over this step in J, excluding external devices. */
  numericalLoss: number;
}

/** Characteristic speed in m/s, impedance in Pa s/m³, one-way time in s,
 * section compliance in m³/Pa, inertance in Pa s²/m³ and resistance in Pa s/m³. */
export function hydraulicHoseProperties(o: HydraulicHoseOptions) {
  fields('hydraulic hose options', o, [
    'length',
    'diameter',
    'density',
    'viscosity',
    'bulk',
    'sections',
    'inletVolume',
    'turbulent',
    'roughness',
    'cavitation',
  ]);
  const {
    sections,
    density = 850,
    viscosity = 0,
    bulk = 1.5e9,
    inletVolume = 0,
    turbulent = false,
    roughness = 0,
  } = o;
  if (!Number.isSafeInteger(sections) || sections < 1 || sections > 65536)
    throw new RangeError('expected 1 to 65536 hose sections');
  if (typeof turbulent !== 'boolean') throw new TypeError('hose turbulent must be boolean');
  const diameter = scalar('hose diameter', o.diameter);
  const dx = scalar('hose length', o.length) / sections;
  const area = Math.PI * (diameter / 2) ** 2;
  scalar('hose viscosity', viscosity, 'nonNegative');
  scalar('hose inlet volume', inletVolume, 'nonNegative');
  scalar('hose roughness', roughness, 'nonNegative');
  if (roughness >= 0.5 * diameter)
    throw new RangeError('hose roughness must be smaller than pipe radius');
  if (o.cavitation !== undefined) checkCavitation(o.cavitation, bulk);
  const waveSpeed = Math.sqrt(scalar('hose bulk modulus', bulk) / scalar('hose density', density));
  const compliance = (area * dx) / bulk;
  const properties = {
    waveSpeed,
    impedance: (density * waveSpeed) / area,
    transitTime: o.length / waveSpeed,
    compliance,
    inertance: (density * dx) / area,
    resistance: (8 * Math.PI * viscosity * dx) / (area * area),
    inletCompliance: inletVolume / bulk + 0.5 * compliance,
  };
  for (const [key, value] of Object.entries(properties))
    scalar('hose ' + key, value, key === 'resistance' ? 'nonNegative' : 'positive');
  return properties;
}

export function prepareHose(
  options: HydraulicHoseOptions | undefined,
  state: HydraulicHoseState | undefined,
  pressure: number,
  viscosityOverride?: number,
  fallbackCavitation?: ResolvedCavitation,
  tank?: number
) {
  if (options === undefined) {
    if (state !== undefined) throw new RangeError('hose state without hose options');
    return;
  }
  const effectiveOptions =
    viscosityOverride !== undefined ? { ...options, viscosity: viscosityOverride } : options;
  const properties = hydraulicHoseProperties(effectiveOptions);
  const n = options.sections;
  if (state !== undefined) fields('hydraulic hose state', state, ['pressures', 'flows']);
  const read = (name: keyof HydraulicHoseState, initial: number) =>
    state === undefined
      ? new Array<number>(n).fill(initial)
      : readValue('hose ' + name, state[name], { components: n, rule: 'finite' });
  const bulk = options.bulk ?? 1.5e9;
  const cavitation = options.cavitation ?? fallbackCavitation;
  const mixture = cavitation && mixtureLaw(checkCavitation(cavitation, bulk, tank), bulk);
  const dx = options.length / n;
  const diameter = options.diameter;
  const area = Math.PI * (diameter / 2) ** 2;
  return {
    ...properties,
    dx,
    diameter,
    area,
    density: options.density ?? 850,
    viscosity: viscosityOverride ?? options.viscosity ?? 0,
    inletVolume: options.inletVolume ?? 0,
    turbulent: options.turbulent ?? false,
    roughness: options.roughness ?? 0,
    mixture,
    p: read('pressures', pressure),
    q: read('flows', 0),
  };
}

export type PreparedHose = NonNullable<ReturnType<typeof prepareHose>>;

/** Condense the hose into two pressure rows. Interior elimination and
 * recovery are linear in the number of sections regardless of how many
 * other actuator, link, valve and shaft unknowns exist. */
export function reduceHose(
  line: PreparedHose,
  railPressure: number,
  railCompliance: number,
  tank: number,
  dt: number
) {
  const { p, q, compliance, inertance, resistance, inletCompliance } = line;
  const n = q.length;
  const outletCompliance = railCompliance + 0.5 * compliance;
  // m(q'-q)/dt + r q' = p'_left - p'_right. Keep pressure
  // increments as the unknowns to avoid subtracting large heads twice.
  const g = scalar('hose conductance', dt / (inertance + dt * resistance));
  const carry = inertance / (inertance + dt * resistance);
  const predicted = q.map((flow, i) => carry * flow + g * (p[i]! - (p[i + 1] ?? railPressure)));
  // Interior rows have diagonal C/dt + 2g and off diagonals -g.
  // The forward sweep retains inlet dependence in gain and a constant
  // in shift. Symmetry gives equal end admittances for a uniform tube.
  const e = new Float64Array(n),
    gain = new Float64Array(n),
    shift = new Float64Array(n);
  gain[0] = 1;
  for (let i = 1; i < n; i++) {
    const pivot = compliance / dt + g * (2 - e[i - 1]!);
    e[i] = g / pivot;
    gain[i] = e[i]! * gain[i - 1]!;
    shift[i] = (predicted[i - 1]! - predicted[i]! + g * shift[i - 1]!) / pivot;
  }
  let first = 0;
  for (let i = n - 1; i > 0; i--) first = shift[i]! + e[i]! * first;
  const diagonal = g * (1 - e[n - 1]!);
  const cross = g * gain[n - 1]!;
  function finish(
    inlet: number,
    outlet: number,
    inletMachineFlow: number,
    railMachineFlow: number
  ) {
    const delta = new Float64Array(n + 1);
    delta[0] = inlet - p[0]!;
    delta[n] = outlet - railPressure;
    for (let i = n - 1; i > 0; i--)
      delta[i] = shift[i]! + gain[i]! * delta[0]! + e[i]! * delta[i + 1]!;
    const pressures = p.map((pressure, i) => (i === 0 ? inlet : pressure + delta[i]!));
    const flows = predicted.map((flow, i) => flow + g * (delta[i]! - delta[i + 1]!));
    let storedEnergy = 0.5 * outletCompliance * (outlet - tank) ** 2;
    let numericalLoss = 0.5 * outletCompliance * delta[n]! ** 2;
    let lossPower = 0;
    for (let i = 0; i < n; i++) {
      const c = i === 0 ? inletCompliance : compliance;
      storedEnergy += 0.5 * (c * (pressures[i]! - tank) ** 2 + inertance * flows[i]! ** 2);
      numericalLoss += 0.5 * (c * delta[i]! ** 2 + inertance * (flows[i]! - q[i]!) ** 2);
      lossPower += resistance * flows[i]! ** 2;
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
    if (!Object.values(report).every(Number.isFinite))
      throw new RangeError('nonfinite hydraulic hose response');
    return { next: { pressures, flows }, report };
  }
  return {
    inletPressure: p[0]!,
    inletCompliance,
    outletCompliance,
    inletFlow: predicted[0]! - g * first,
    outletFlow: predicted[n - 1]! + g * shift[n - 1]!,
    diagonal,
    cross,
    finish,
  };
}
