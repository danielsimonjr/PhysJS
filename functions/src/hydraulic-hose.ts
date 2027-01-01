/** Staggered pressure and flow control volumes for a straight delivery hose. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar } from './continuum/common';
import {
  checkCavitation,
  effectiveBulkModulus,
  hoseSectionLoss,
  type HydraulicCavitationOptions,
  type ResolvedCavitation,
} from './hydraulic-fluid';
import type { VaporCavity } from './hydraulic-links';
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
  /** Optional cavitation and entrained-air bulk-modulus model. */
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
  const cavitation =
    options.cavitation !== undefined
      ? checkCavitation(options.cavitation, bulk, tank)
      : fallbackCavitation;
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
    bulk,
    inletVolume: options.inletVolume ?? 0,
    turbulent: options.turbulent ?? false,
    roughness: options.roughness ?? 0,
    cavitation,
    p: read('pressures', pressure),
    q: read('flows', 0),
  };
}

/** Condense the hose into two pressure rows. Interior elimination and
 * recovery are linear in the number of sections regardless of how many
 * other actuator, link, valve and shaft unknowns exist. */
export function reduceHose(
  line: NonNullable<ReturnType<typeof prepareHose>>,
  railPressure: number,
  railCompliance: number,
  tank: number,
  dt: number,
  active?: readonly boolean[]
) {
  const {
    p,
    q,
    compliance,
    inertance,
    resistance,
    inletCompliance,
    dx,
    diameter,
    area,
    density,
    viscosity,
    bulk,
    inletVolume,
    turbulent,
    roughness,
    cavitation,
  } = line;
  const n = q.length;
  const nodeBulk = (pressure: number) =>
    cavitation ? effectiveBulkModulus(pressure, bulk, cavitation) : bulk;
  const nodeComp = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const b = nodeBulk(p[i]!);
    const cSec = (area * dx) / b;
    nodeComp[i] = i === 0 ? inletVolume / b + 0.5 * cSec : cSec;
  }
  const outletBulk = nodeBulk(railPressure);
  const outletCompliance = cavitation
    ? railCompliance + (0.5 * area * dx) / outletBulk
    : railCompliance + 0.5 * compliance;
  const effInletCompliance = cavitation ? nodeComp[0]! : inletCompliance;
  // Below the vapor pressure each section gets the rest of its minimum-modulus compliance.
  const vapor = cavitation?.vaporPressure ?? 0;
  const cavityRate = (volume: number, modulus: number) =>
    cavitation ? Math.max(0, volume / cavitation.minBulk - volume / modulus) / dt : 0;
  const sectionRates = p.map((pressure, i) =>
    cavityRate(i === 0 ? inletVolume + 0.5 * area * dx : area * dx, nodeBulk(pressure))
  );
  const cavity = (conductance: number): VaporCavity | undefined =>
    conductance > 0 ? { vaporPressure: vapor, conductance } : undefined;

  // m(q'-q)/dt + drop(q') = p'_left - p'_right, linearized via exact tangent d(drop)/dq.
  const gArr = new Float64Array(n);
  const predicted = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const flow = q[i]!;
    const dpEnd = p[i]! - (p[i + 1] ?? railPressure);
    if (!turbulent) {
      const g = scalar('hose conductance', dt / (inertance + dt * resistance));
      const carry = inertance / (inertance + dt * resistance);
      gArr[i] = g;
      predicted[i] = carry * flow + g * dpEnd;
    } else {
      const { drop, tangent } = hoseSectionLoss(
        flow,
        dx,
        diameter,
        area,
        density,
        viscosity,
        true,
        roughness
      );
      const g = scalar('hose conductance', dt / (inertance + dt * tangent));
      gArr[i] = g;
      predicted[i] = g * ((inertance / dt) * flow + tangent * flow - drop + dpEnd);
    }
  }
  // Interior rows have diagonal C_i/dt + g_{i-1} + g_i and off diagonals -g_{i-1}, -g_i.
  // Forward sweep retains inlet dependence in gain and constant forcing in shift.
  const e = new Float64Array(n),
    gain = new Float64Array(n),
    shift = new Float64Array(n);
  gain[0] = 1;
  for (let i = 1; i < n; i++) {
    const gL = gArr[i - 1]!;
    const gR = gArr[i]!;
    const cI = cavitation ? nodeComp[i]! : compliance;
    const open = active?.[i] ? sectionRates[i]! : 0;
    const pivot = cI / dt + gL * (1 - e[i - 1]!) + gR + open;
    e[i] = gR / pivot;
    gain[i] = (gL * gain[i - 1]!) / pivot;
    shift[i] =
      (predicted[i - 1]! - predicted[i]! + gL * shift[i - 1]! - open * (p[i]! - vapor)) / pivot;
  }
  let first = 0;
  let inletGain = 1;
  let inletCrossGain = 0;
  if (n > 1) {
    // Express delta[1] = first + inletGain1 * delta[0] + inletCross1 * delta[n]
    let fVal = 0;
    let g0Val = 0;
    let gnVal = 1;
    for (let i = n - 1; i > 0; i--) {
      fVal = shift[i]! + e[i]! * fVal;
      g0Val = gain[i]! + e[i]! * g0Val;
      gnVal = e[i]! * gnVal;
    }
    first = fVal;
    inletGain = 1 - g0Val;
    inletCrossGain = gnVal;
  } else {
    inletGain = 1;
    inletCrossGain = 1;
  }
  const g0 = gArr[0]!;
  const gLast = gArr[n - 1]!;
  const inletDiagonal = g0 * inletGain;
  const outletDiagonal = gLast * (1 - e[n - 1]!);
  const cross = gLast * gain[n - 1]!;
  const inletCross = g0 * inletCrossGain;
  function increments(inlet: number, outlet: number) {
    const delta = new Float64Array(n + 1);
    delta[0] = inlet - p[0]!;
    delta[n] = outlet - railPressure;
    for (let i = n - 1; i > 0; i--)
      delta[i] = shift[i]! + gain[i]! * delta[0]! + e[i]! * delta[i + 1]!;
    return delta;
  }
  /** The interior vapor branches at these end pressures, or undefined when they already hold. */
  function cavities(inlet: number, outlet: number) {
    const delta = increments(inlet, outlet);
    // After the first pass the set only shrinks, so the choice always ends.
    const next = p.map(
      (x, i) => i > 0 && (active?.[i] ?? true) && sectionRates[i]! > 0 && x + delta[i]! < vapor
    );
    return next.some((x, i) => x !== (active?.[i] ?? false)) ? next : undefined;
  }
  function finish(
    inlet: number,
    outlet: number,
    inletMachineFlow: number,
    railMachineFlow: number
  ) {
    const delta = increments(inlet, outlet);
    const pressures = p.map((pressure, i) => (i === 0 ? inlet : pressure + delta[i]!));
    const flows = predicted.map((flow, i) => flow + gArr[i]! * (delta[i]! - delta[i + 1]!));
    let storedEnergy = 0.5 * outletCompliance * (outlet - tank) ** 2;
    let numericalLoss = 0.5 * outletCompliance * delta[n]! ** 2;
    let lossPower = 0;
    for (let i = 0; i < n; i++) {
      const c = i === 0 ? effInletCompliance : cavitation ? nodeComp[i]! : compliance;
      storedEnergy += 0.5 * (c * (pressures[i]! - tank) ** 2 + inertance * flows[i]! ** 2);
      numericalLoss += 0.5 * (c * delta[i]! ** 2 + inertance * (flows[i]! - q[i]!) ** 2);
      if (!turbulent) {
        lossPower += resistance * flows[i]! ** 2;
      } else {
        const { drop } = hoseSectionLoss(
          flows[i]!,
          dx,
          diameter,
          area,
          density,
          viscosity,
          true,
          roughness
        );
        lossPower += Math.abs(drop * flows[i]!);
      }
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
    inletCompliance: effInletCompliance,
    outletCompliance,
    inletFlow: predicted[0]! - g0 * first,
    outletFlow: predicted[n - 1]! + gLast * shift[n - 1]!,
    inletDiagonal,
    outletDiagonal,
    diagonal: outletDiagonal,
    cross,
    inletCross,
    inletCavity: cavity(sectionRates[0]!),
    outletCavity: cavity(cavityRate(0.5 * area * dx, outletBulk)),
    ...(cavitation && n > 1 && { cavities }),
    finish,
  };
}
