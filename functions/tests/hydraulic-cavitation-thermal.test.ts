import { describe, expect, it, spyOn } from 'bun:test';
import {
  createWasmStepper,
  darcyFrictionFactor,
  effectiveBulkModulus,
  effectiveViscosity,
  loadScenario,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  stepHydraulicActuator,
  stepHydraulicNetwork,
  stepHydraulicThermal,
  stepScenarioHydraulics,
  type HydraulicCavitationOptions,
  type HydraulicCircuit,
  type HydraulicHoseOptions,
  type HydraulicMachineMotion,
  type HydraulicOptions,
  type HydraulicRailOptions,
  type HydraulicRailState,
  type HydraulicState,
} from '../src/index';
import { mixtureLaw } from '../src/hydraulic-mixture';

/** Volume strain between two pressures by Simpson's rule on dp / K, independent of the solver. */
function strain(
  from: number,
  to: number,
  bulk: number,
  cavitation: HydraulicCavitationOptions
): number {
  if (to < from) return -strain(to, from, bulk, cavitation);
  const pv = cavitation.vaporPressure ?? 0;
  // Split at the joints of the law and refine toward the steep start of its ramp.
  const joints = [from, to, pv, pv + 1e4];
  for (let h = 1e4; h > 1e-3; h /= 2) joints.push(pv + h);
  for (let h = 2e4; h < to; h *= 1.3) joints.push(pv + h);
  const points = joints.filter((p) => p >= from && p <= to).sort((a, b) => a - b);
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      h = (points[i]! - a) / 256;
    if (h === 0) continue;
    for (let k = 0; k <= 256; k++) {
      const weight = k === 0 || k === 256 ? 1 : k % 2 ? 4 : 2;
      total += (weight * h) / 3 / effectiveBulkModulus(a + k * h, bulk, cavitation);
    }
  }
  return total;
}

describe('hydraulic cavitation, turbulent hose flow and valve/circuit heating', () => {
  it('computes Cho-Merritt entrained-air and pure-vapor effective bulk modulus', () => {
    const bulk = 1.5e9;
    const cav = {
      vaporPressure: 0,
      atmosphericPressure: 101325,
      airFraction: 0.01,
      polytropic: 1.4,
      minBulk: 1e6,
    };
    const bLow = effectiveBulkModulus(0, bulk, cav);
    const bAtm = effectiveBulkModulus(101325, bulk, cav);
    const bMid = effectiveBulkModulus(2e6, bulk, cav);
    const bHigh = effectiveBulkModulus(5e7, bulk, cav);

    expect(bLow).toBeCloseTo(1e6, 6);
    // Exact Cho-Merritt at atmospheric pressure: (1/bulk + alpha0 / (gamma * patm))^-1
    const expectedAtm = 1 / (1 / bulk + 0.01 / (1.4 * 101325));
    expect(bAtm).toBeCloseTo(expectedAtm, 4);
    expect(bAtm).toBeLessThan(bMid);
    expect(bMid).toBeLessThan(bHigh);
    expect(bHigh).toBeGreaterThan(0.99 * bulk);
    expect(bHigh).toBeLessThanOrEqual(bulk);

    // Pure vapor cavitation (airFraction = 0): smooth transition over vapor band.
    const pure = { vaporPressure: 2000, airFraction: 0, minBulk: 2e6 };
    expect(effectiveBulkModulus(1000, bulk, pure)).toBe(2e6);
    expect(effectiveBulkModulus(2000, bulk, pure)).toBe(2e6);
    const bBand = effectiveBulkModulus(7000, bulk, pure);
    expect(bBand).toBeGreaterThan(2e6);
    expect(bBand).toBeLessThan(bulk);
    expect(effectiveBulkModulus(1e6, bulk, pure)).toBe(bulk);
  });

  it('compresses entrained air with the absolute pressure above the vapor pressure', () => {
    const bulk = 1.5e9;
    const air = { vaporPressure: 2000, airFraction: 1e-4, polytropic: 1.4, minBulk: 1e6 };
    for (const p of [12000, 20000, 101325]) {
      const gas = (1e-4 * (101325 / p) ** (1 / 1.4)) / (1.4 * p);
      expect(effectiveBulkModulus(p, bulk, air) * (1 / bulk + gas)).toBeCloseTo(1, 12);
    }
    expect(effectiveBulkModulus(2000, bulk, air)).toBe(1e6);
    for (const airFraction of [0, 1e-8, 1e-4, 0.005])
      expect(effectiveBulkModulus(2000.01, bulk, { ...air, airFraction })).toBeCloseTo(1e6, -1);
    expect(() => effectiveBulkModulus(5000, bulk, { ...air, vaporPressure: -1000 })).toThrow(
      'vaporPressure'
    );
  });

  it('rejects a cavitation interval below pressure resolution', () => {
    const vaporPressure = 2000;
    const law = mixtureLaw(
      {
        vaporPressure,
        atmosphericPressure: 101325,
        airFraction: 0,
        polytropic: 1.4,
        minBulk: 1e-26,
      },
      1.5e9
    );
    const hypot = Math.hypot;
    let panels = 0;
    const panelLimit = spyOn(Math, 'hypot').mockImplementation((...args) => {
      if (++panels > 64) throw new Error('Cavitation panel limit reached');
      return hypot(...args);
    });
    try {
      expect(() => law.strain(vaporPressure + 1)).toThrow('minBulk');
    } finally {
      panelLimit.mockRestore();
    }
  });

  it('exposes the viscosity and heat balance laws with default options', () => {
    const oil = { heatCapacity: 2000, ambientTemperature: 300 };
    expect(effectiveViscosity(0.04, 350, oil)).toBe(0.04);
    expect(effectiveViscosity(0.04, 350, { ...oil, viscositySensitivity: 0.02 })).toBeCloseTo(
      0.04 * Math.exp(-1),
      12
    );
    const state = { temperature: 320, generatedHeat: 0, rejectedHeat: 0 };
    const { next } = stepHydraulicThermal(state, { ...oil, coolingConductance: 50 }, 4000, 0.5);
    expect(next.generatedHeat).toBe(2000);
    expect(2000 * (next.temperature - 320)).toBeCloseTo(2000 - next.rejectedHeat, 8);
    expect(next.rejectedHeat).toBeCloseTo(0.5 * 50 * (next.temperature - 300), 8);
    expect(() => stepHydraulicThermal(state, { ...oil, heatCapacity: 0 }, 1, 0.5)).toThrow();
  });

  it('rejects negative hydraulic heat power', () => {
    const state = { temperature: 320, generatedHeat: 0, rejectedHeat: 0 };
    const oil = { heatCapacity: 2000, ambientTemperature: 300 };
    expect(() => stepHydraulicThermal(state, oil, -1, 0.5)).toThrow('heatPower');
  });

  it('prevents sub-vapor tension spikes during rapid cylinder extension and recovers pressure', () => {
    const baseOpts: HydraulicOptions = {
      supply: 1.2e7,
      tank: 1e5,
      bore: 0.08,
      rod: 0.035,
      lengths: [0.15, 0.15],
      hoses: [0, 0],
      bulk: [1.5e9, 1.5e8, 3.15e10],
    };
    const cavOpts: HydraulicOptions = {
      ...baseOpts,
      cavitation: {
        vaporPressure: 2000,
        // Little enough air that its expansion cannot fill the swept volume.
        airFraction: 0.0005,
        polytropic: 1.4,
        minBulk: 1e6,
      },
    };
    const init = { spool: 0, pressures: [1e5, 1e5] };
    // Rapid extension with closed valve draws vacuum in the piston chamber.
    const noCav = stepHydraulicActuator(
      baseOpts,
      init,
      { stroke: 0.002, speed: 2.0, command: 0 },
      0.001
    );
    const withCav = stepHydraulicActuator(
      cavOpts,
      init,
      { stroke: 0.002, speed: 2.0, command: 0 },
      0.001
    );
    // Without cavitation, pressure plunges to tens of MPa negative tension.
    expect(noCav.next.pressures[0]!).toBeLessThan(-1e7);
    // With cavitation, soft vapor compliance cushions pressure near vaporPressure.
    expect(withCav.next.pressures[0]!).toBeGreaterThan(-5e4);
    expect(withCav.next.pressures[0]!).toBeLessThan(2000);
    expect(withCav.cavitating).toEqual([true, false]);

    // Ten times more air fills the volume alone: a (patm / p)^(1 / n) grows by the swept strain.
    const airy = stepHydraulicActuator(
      { ...cavOpts, cavitation: { ...cavOpts.cavitation, airFraction: 0.005 } },
      init,
      { stroke: 0.002, speed: 2.0, command: 0 },
      0.001
    );
    const air = (101325 / 1e5) ** (1 / 1.4) + Math.log(0.152 / 0.15) / 0.005;
    expect((airy.next.pressures[0]! * air ** 1.4) / 101325).toBeCloseTo(1, 1);
    expect(airy.cavitating).toEqual([false, false]);

    // Compressing back closes the piston vapor cavity and restores positive pressure cleanly.
    const recovered = stepHydraulicActuator(
      cavOpts,
      withCav.next,
      { stroke: 0, speed: -2.0, command: 0 },
      0.001
    );
    expect(recovered.next.pressures[0]!).toBeGreaterThan(2000);
    expect(recovered.cavitating![0]).toBe(false);

    // Pure vapor cavitation (airFraction: 0) recovers symmetrically on both chambers.
    const pureOpts: HydraulicOptions = {
      ...baseOpts,
      cavitation: { vaporPressure: 2000, airFraction: 0, minBulk: 1e6 },
    };
    const pureCav = stepHydraulicActuator(
      pureOpts,
      init,
      { stroke: 0.002, speed: 2.0, command: 0 },
      0.001
    );
    expect(pureCav.cavitating).toEqual([true, false]);
    const pureRecovered = stepHydraulicActuator(
      pureOpts,
      pureCav.next,
      { stroke: 0, speed: -2.0, command: 0 },
      0.001
    );
    expect(pureRecovered.next.pressures[0]!).toBeGreaterThan(2000);
    expect(pureRecovered.cavitating).toEqual([false, false]);
  });

  it('applies the vapor compliance to the line of a throttle circuit', () => {
    const options: HydraulicOptions = {
      supply: 1.2e7,
      tank: 1e5,
      bore: 0.08,
      rod: 0.035,
      lengths: [0.15, 0.15],
      hoses: [0, 0],
      bulk: [1.5e9, 1.5e8, 3.15e10],
      // The narrow throttle cannot refill the line while the valve drains it to the tank.
      throttle: { volume: 4e-5, diameter: 1e-4 },
    };
    const state = { spool: -1, pressures: [5e6, 5e6, 1e5] };
    const motion = { stroke: 0, speed: 0, command: -1 };
    const line = (cavitation?: HydraulicOptions['cavitation']) =>
      stepHydraulicActuator({ ...options, ...(cavitation && { cavitation }) }, state, motion, 0.001)
        .next.pressures[2]!;
    expect(line()).toBeLessThan(-5e5);
    const soft = line({ vaporPressure: 2000, airFraction: 1e-4, minBulk: 1e6 });
    expect(soft).toBeGreaterThan(-5e4);
    expect(soft).toBeLessThan(2000);
  });

  it('opens a vapor cavity in the hose section where the flow separates', () => {
    const sections = 8,
      dt = 2e-4,
      vaporPressure = 2000,
      minBulk = 1e6,
      bulk = 1.5e9;
    const hose: HydraulicHoseOptions = { length: 2, diameter: 0.012, sections, bulk };
    const volume = (Math.PI * 0.006 ** 2 * 2) / sections;
    const initial = {
      pressures: Array<number>(sections).fill(2e5),
      flows: Array.from({ length: sections }, (_, i) => (i < 4 ? -1e-3 : 1e-3)),
    };
    const run = (cavitation?: HydraulicHoseOptions['cavitation']) => {
      const { pressures, flows } = stepHydraulicNetwork([], [], dt, {
        options: {
          supply: 2e7,
          tank: 1e5,
          volume: 0.0008,
          hose: { ...hose, ...(cavitation && { cavitation }) },
        },
        state: { spool: 0, pressure: 2e5, hose: initial },
        command: 0,
      }).rail!.next.hose!;
      return { pressures: pressures as number[], flows: flows as number[] };
    };
    expect(Math.min(...run().pressures)).toBeLessThan(-1e5);

    const cavitation = { vaporPressure, airFraction: 1e-4, minBulk };
    const { pressures, flows } = run(cavitation);
    const open = pressures.filter((p, i) => i > 0 && p < vaporPressure).length;
    expect(open).toBeGreaterThan(0);
    expect(open).toBeLessThan(sections - 1);
    expect(Math.min(...pressures)).toBeGreaterThan(-5e4);
    // Each interior section stores its net inflow by the integral of dp / K.
    for (let i = 1; i < sections; i++) {
      const stored = volume * strain(2e5, pressures[i]!, bulk, cavitation);
      const inflow = (flows[i - 1]! - flows[i]!) * dt;
      expect(Math.abs(stored - inflow)).toBeLessThan(1e-12 * 1e-3);
    }
  });

  it('returns a shut rail to its pressure when withdrawn oil comes back in other steps', () => {
    for (const airFraction of [0, 1e-5, 0.005]) {
      const cavitation = { vaporPressure: 2000, airFraction };
      const shift = (state: HydraulicRailState, volume: number) =>
        stepHydraulicNetwork(
          [],
          [],
          0.001,
          { options: { supply: 2e7, tank: 1e5, volume: 0.001, cavitation }, state, command: 0 },
          [{ speed: volume / 1e-3 / 1e-5, options: { displacement: 1e-5, leakage: 0 } }]
        ).rail!;
      const start: HydraulicRailState = { spool: 0, pressure: 1e5 };
      const out = shift(start, -2e-6);
      expect(out.cavitating).toBe(airFraction < 0.005);
      let state = out.next;
      for (const volume of [2e-7, 1.2e-6, 5e-7, 1e-7]) {
        const { next, pressureRate } = shift(state, volume);
        const stored = 0.001 * strain(state.pressure, next.pressure, 1.5e9, cavitation);
        expect(Math.abs(stored - volume)).toBeLessThan(1e-9 * volume);
        expect(pressureRate).toBeCloseTo((next.pressure - state.pressure) / 0.001, 3);
        state = next;
      }
      expect(Math.abs(state.pressure - 1e5)).toBeLessThan(0.01);
    }
  });

  it('returns shut cylinder chambers to their pressures when the piston comes back', () => {
    for (const airFraction of [0, 0.0005]) {
      const options: HydraulicOptions = {
        supply: 1.2e7,
        tank: 1e5,
        hoses: [0, 0],
        cavitation: { vaporPressure: 2000, airFraction },
      };
      let state: HydraulicState = { spool: 0, pressures: [1e5, 1e5] };
      let stroke = 0;
      for (const travel of [2e-3, -5e-4, -1.2e-3, -3e-4]) {
        stroke += travel;
        const motion = { stroke, speed: travel / 1e-3, command: 0 };
        const { next, cavitating } = stepHydraulicActuator(options, state, motion, 1e-3);
        if (travel > 0) expect(cavitating).toEqual([true, false]);
        state = next;
      }
      const pressures = state.pressures as number[];
      expect(Math.abs(pressures[0]! - 1e5)).toBeLessThan(0.1);
      expect(Math.abs(pressures[1]! - 1e5)).toBeLessThan(0.1);
    }
  });

  it('fills a throttle line and hose sections from vapor by their net inflow', () => {
    const cavitation = { vaporPressure: 2000, airFraction: 1e-4 };
    const throttle = { volume: 5e-6, diameter: 1e-3 };
    const state = { spool: 1, pressures: [5e6, 5e6, -3000] };
    const { results } = stepHydraulicNetwork(
      [
        {
          options: { supply: 1.2e7, tank: 1e5, cavitation, throttle },
          state,
          motion: { stroke: 0, speed: 0, command: 1 },
        },
      ],
      [],
      0.001
    );
    const { flows, next } = results[0]!;
    const end = (next.pressures as number[])[2]!;
    expect(end).toBeGreaterThan(1e6);
    const stored = 5e-6 * (strain(-3000, end, 1.5e9, cavitation) + (end + 3000) / 1.5e8);
    expect(stored / 0.001 / (flows[0]! - flows[2]!)).toBeCloseTo(1, 9);

    const sections = 6;
    const hose: HydraulicHoseOptions = {
      length: 2,
      diameter: 0.012,
      sections,
      viscosity: 0.03,
      turbulent: true,
      cavitation,
    };
    const volume = (Math.PI * 0.006 ** 2 * 2) / sections;
    const pressures = [1e6, -2000, 1500, -500, 1000, 1999];
    const initial = { pressures, flows: [2e-3, 1e-3, 5e-4, 0, -5e-4, -1e-3] };
    const line = stepHydraulicNetwork([], [], 1e-3, {
      options: { supply: 2e7, tank: 1e5, volume: 0.0008, hose },
      state: { spool: 0, pressure: 2e6, hose: initial },
      command: 0,
    }).rail!.next.hose!;
    const final = line.pressures as number[],
      q = line.flows as number[];
    expect(Math.max(...final.slice(1))).toBeGreaterThan(12000);
    for (let i = 1; i < sections; i++) {
      const held = volume * strain(pressures[i]!, final[i]!, 1.5e9, cavitation);
      expect(Math.abs(held - (q[i - 1]! - q[i]!) * 1e-3)).toBeLessThan(1e-15);
    }
  });

  it('balances energy for turbulent flow from rest with open cavities', () => {
    const cavitation = { vaporPressure: 2000, airFraction: 0.002 };
    const tank = 1e5,
      dt = 5e-4,
      displacement = 1e-5;
    for (const sections of [1, 7]) {
      let state: HydraulicRailState = { spool: 0, pressure: 1.5e5 };
      let previous: number | undefined,
        opened = false,
        turbulent = false;
      for (let i = 0; i < 24; i++) {
        const out = stepHydraulicNetwork(
          [],
          [],
          dt,
          {
            options: {
              supply: 2e7,
              tank,
              volume: 2e-5,
              cavitation,
              hose: {
                length: 3,
                diameter: 0.01,
                sections,
                viscosity: 0.01,
                turbulent: true,
                roughness: 5e-5,
                inletVolume: 1e-5,
              },
            },
            state,
            command: 0,
          },
          [
            // Oil passes from the inlet to the rail, then returns.
            { port: 'inlet', speed: i < 12 ? 60 : -60, options: { displacement } },
            { port: 'rail', speed: i < 12 ? -60 : 60, options: { displacement } },
          ]
        ).rail!;
        const h = out.hose!;
        const input = out.machines!.reduce((sum, m) => sum + m.hydraulicPower, 0) * dt;
        if (previous !== undefined) {
          const error = h.storedEnergy - previous + h.numericalLoss + h.lossPower * dt - input;
          expect(Math.abs(error)).toBeLessThan(1e-9 * (Math.abs(input) + h.storedEnergy));
        }
        expect(h.numericalLoss).toBeGreaterThanOrEqual(0);
        previous = h.storedEnergy;
        state = out.next;
        opened ||= Math.min(state.pressure, ...(state.hose!.pressures as number[])) < 2000;
        turbulent ||= (4 * 850 * Math.abs(h.inletFlow)) / (Math.PI * 0.01 * 0.01) > 4000;
      }
      expect(opened).toBe(true);
      expect(turbulent).toBe(true);
    }
  });

  it('solves the momentum of a turbulent section that starts from rest', () => {
    const area = Math.PI * 0.01 ** 2;
    const out = stepHydraulicNetwork([], [], 0.01, {
      options: {
        supply: 2e7,
        tank: 1e5,
        volume: 1,
        hose: {
          length: 1,
          diameter: 0.02,
          sections: 1,
          viscosity: 0.005,
          turbulent: true,
          roughness: 2e-4,
          inletVolume: 1,
        },
      },
      state: { spool: 0, pressure: 1e6, hose: { pressures: [2e6], flows: [0] } },
      command: 0,
    }).rail!;
    const q = out.hose!.inletFlow;
    const reynolds = (4 * 850 * q) / (Math.PI * 0.02 * 0.005);
    expect(reynolds).toBeGreaterThan(4000);
    const drop = (darcyFrictionFactor(reynolds, 0.01) * 50 * 850 * q * q) / (2 * area * area);
    const head = out.hose!.inletPressure - out.next.pressure;
    expect(((850 / area) * (q / 0.01) + drop) / head).toBeCloseTo(1, 10);
    expect(out.hose!.lossPower / (drop * q)).toBeCloseTo(1, 10);
  });

  it('counts the valve loss once when a throttle line is present', () => {
    const tank = 1e5,
      dt = 0.001,
      volume = 0.0005,
      bulk = 1e9;
    const run = (throttle?: HydraulicOptions['throttle']) => {
      const pressures = [2e6, 2e6, ...(throttle ? [3e6] : [])];
      return stepHydraulicNetwork(
        [
          {
            options: { supply: 1.2e7, tank, ...(throttle && { throttle }) },
            state: { spool: 0.8, pressures },
            motion: { stroke: 0, speed: 0.05, command: 0.8 },
          },
        ],
        [],
        dt,
        {
          options: { volume, bulk, thermal: { heatCapacity: 2000, ambientTemperature: 300 } },
          state: { spool: 0.9, pressure: 9e6 },
          command: 0.9,
        }
      );
    };
    const { rail, results } = run({ volume: 4e-5, diameter: 2e-3 });
    const { flows, next } = results[0]!;
    const [piston, rod] = next.pressures as number[];
    // Pump work becomes work on the chambers, rail compression and heat.
    const chambers = (piston! - tank) * flows[0]! - (rod! - tank) * flows[1]!;
    const end = rail!.next.pressure;
    const compression =
      ((volume / bulk) * ((end - tank) ** 2 - (9e6 - tank) ** 2 + (end - 9e6) ** 2)) / 2 / dt;
    const heat = rail!.pumpPower - chambers - compression;
    expect(rail!.thermal!.heatPower / heat).toBeCloseTo(1, 8);
    expect(run().rail!.thermal!.heatPower).toBeCloseTo(rail!.thermal!.heatPower, 6);
  });

  it('reports linked pressure rates with the modulus of the final pressure', () => {
    const cavitation = { vaporPressure: 2000, airFraction: 0.005 };
    const options: HydraulicOptions = { supply: 1e7, tank: 1e5, hoses: [0, 0], cavitation };
    const motion = { stroke: 0, speed: 0, command: 0 };
    const { results } = stepHydraulicNetwork(
      [
        { options, state: { spool: 0, pressures: [6e5, 1e5] }, motion },
        { options, state: { spool: 0, pressures: [1e3, 1e5] }, motion },
      ],
      [{ driveA: 0, chamberA: 'piston', driveB: 1, chamberB: 'piston', diameter: 5e-4 }],
      0.001
    );
    const volume = (0.15 * Math.PI * 0.08 ** 2) / 4;
    for (const { pressureRates, linkInflows, next } of results) {
      const modulus = effectiveBulkModulus((next.pressures as number[])[0]!, 1.5e9, cavitation);
      const rate = linkInflows[0]! / (volume * (1 / modulus + 1 / 3.15e10));
      expect(pressureRates[0]! / rate).toBeCloseTo(1, 10);
    }
  });

  it('balances atmospheric pressure on the rod when the circuit uses absolute pressures', () => {
    const motion = { stroke: 0, speed: 0, command: 0 };
    const state = { spool: 0, pressures: [101325, 101325] };
    const force = (cavitation?: HydraulicOptions['cavitation']) =>
      stepHydraulicActuator(
        { supply: 1e7, tank: 1e5, ...(cavitation && { cavitation }) },
        state,
        motion,
        0.001
      ).force;
    expect(force({})).toBeCloseTo(0, 9);
    expect(force()).toBeCloseTo((101325 * Math.PI * 0.035 ** 2) / 4, 9);
  });

  it('refuses to connect parts with and without cavitation, in both directions', () => {
    const cavitation = { vaporPressure: 2000 };
    const motion = { stroke: 0, speed: 0, command: 0 };
    const cylinder = (own: boolean): HydraulicCircuit => ({
      options: { supply: 1e7, tank: 1e5, ...(own && { cavitation }) },
      state: { spool: 0, pressures: [101325, 101325] },
      motion,
    });
    const line = { length: 1, diameter: 0.02, sections: 2 };
    const rail = (extra: Partial<HydraulicRailOptions>) => ({
      options: { supply: 1e7, tank: 1e5, volume: 0.001, ...extra },
      state: { spool: 0, pressure: 101325 },
      command: 0,
    });
    const on = 'with cavitation (absolute pressures)';
    const off = 'without cavitation (gauge pressures)';
    const step = (own: boolean, extra: Partial<HydraulicRailOptions>) =>
      stepHydraulicNetwork([cylinder(own)], [], 0.001, rail(extra));
    expect(() => step(false, { cavitation })).toThrow(
      `cannot connect a rail ${on} to a cylinder ${off}`
    );
    expect(() => step(true, {})).toThrow(`cannot connect a rail ${off} to a cylinder ${on}`);
    const hose = { ...line, cavitation };
    expect(() => step(false, { hose })).toThrow(`cannot connect a hose ${on} to a cylinder ${off}`);
    expect(() => step(true, { hose })).toThrow(`cannot connect a rail ${off} to a cylinder ${on}`);
    // Matching parts still work in both conventions.
    for (const extra of [{ cavitation }, { cavitation, hose }, { cavitation, hose: line }])
      expect(step(true, extra).results[0]!.force).toBeCloseTo(0, 6);
    for (const extra of [{}, { hose: line }]) expect(step(false, extra).results).toHaveLength(1);
    const pair = [cylinder(true), cylinder(false)];
    const link = { driveA: 0, chamberA: 'piston', driveB: 1, chamberB: 'piston' } as const;
    const linked = (cylinders: HydraulicCircuit[]) => () =>
      stepHydraulicNetwork(cylinders, [link], 0.001);
    expect(linked(pair)).toThrow(`cannot connect a cylinder ${on} to a cylinder ${off}`);
    expect(linked([...pair].reverse())).toThrow(
      `cannot connect a cylinder ${off} to a cylinder ${on}`
    );
    for (const source of [rail({}), rail({ cavitation })])
      expect(() => stepHydraulicNetwork(pair, [], 0.001, source)).toThrow('cannot connect a rail');
    // Two separate circuits can use different pressure references.
    expect(stepHydraulicNetwork(pair, [], 0.001).results).toHaveLength(2);
  });

  it('matches Hagen-Poiseuille in laminar regime and Haaland Darcy-Weisbach in turbulent hose flow', () => {
    // Direct friction factor checks.
    expect(darcyFrictionFactor(1000)).toBeCloseTo(64 / 1000, 12);
    expect(darcyFrictionFactor(2300)).toBeCloseTo(64 / 2300, 12);
    const reHigh = 1e5;
    const relRough = 0.01;
    const expectedHaaland = 1 / (-1.8 * Math.log10((relRough / 3.7) ** 1.11 + 6.9 / reHigh)) ** 2;
    expect(darcyFrictionFactor(reHigh, relRough)).toBeCloseTo(expectedHaaland, 12);
    // Smooth transition between 2300 and 4000.
    const fTrans = darcyFrictionFactor(3150, 0);
    expect(fTrans).toBeGreaterThan(darcyFrictionFactor(2300, 0));
    expect(fTrans).toBeLessThan(0.06);

    // Steady hose comparison: low Re matches laminar exactly; high Re matches turbulent Darcy-Weisbach.
    const D = 0.02;
    const L = 8;
    const sections = 8;
    const rho = 850;
    const mu = 0.005;
    const A = Math.PI * (D / 2) ** 2;
    const roughness = 2e-4; // eps/D = 0.01
    const baseHose: HydraulicHoseOptions = {
      length: L,
      diameter: D,
      sections,
      density: rho,
      viscosity: mu,
      bulk: 1e9,
      inletVolume: 0.0004,
    };
    const turbHose: HydraulicHoseOptions = { ...baseHose, turbulent: true, roughness };
    const dt = 1 / 4000;
    const U = 1e-5;
    const drive = (port: 'inlet' | 'rail', speed: number): HydraulicMachineMotion => ({
      port,
      speed,
      options: { displacement: U, leakage: 0 },
    });

    // 1. Laminar test: Q = 5e-5 m^3/s -> Re = 4*rho*Q/(pi*D*mu) ≈ 541 < 2300.
    const qLam = 5e-5;
    const dpLamSection = ((8 * Math.PI * mu * (L / sections)) / (A * A)) * qLam;
    const pLam = Array.from({ length: sections }, (_, i) => 5e6 + (sections - i) * dpLamSection);
    const stLam: HydraulicRailState = {
      spool: 0,
      pressure: 5e6,
      hose: { pressures: pLam, flows: Array(sections).fill(qLam) },
    };
    const rLam = stepHydraulicNetwork(
      [],
      [],
      dt,
      {
        options: { supply: 2e7, tank: 1e5, volume: 0.0008, bulk: 1e9, hose: baseHose },
        state: stLam,
        command: 0,
      },
      [drive('inlet', qLam / U), drive('rail', -qLam / U)]
    ).rail!;
    const rLamTurb = stepHydraulicNetwork(
      [],
      [],
      dt,
      {
        options: { supply: 2e7, tank: 1e5, volume: 0.0008, bulk: 1e9, hose: turbHose },
        state: stLam,
        command: 0,
      },
      [drive('inlet', qLam / U), drive('rail', -qLam / U)]
    ).rail!;
    expect(rLamTurb.hose!.lossPower).toBeCloseTo(rLam.hose!.lossPower, 10);
    expect(rLamTurb.hose!.inletPressure).toBeCloseTo(rLam.hose!.inletPressure, 6);

    // 2. Turbulent test: Q = 2e-3 m^3/s -> Re ≈ 21645 >> 4000.
    const qTurb = 2e-3;
    const Re = (4 * rho * qTurb) / (Math.PI * D * mu);
    expect(Re).toBeGreaterThan(20000);
    const f = darcyFrictionFactor(Re, roughness / D);
    const dpTurbTotal = f * (L / D) * ((rho * qTurb * qTurb) / (2 * A * A));
    const dpTurbSection = dpTurbTotal / sections;
    const pTurb = Array.from({ length: sections }, (_, i) => 5e6 + (sections - i) * dpTurbSection);
    const stTurb: HydraulicRailState = {
      spool: 0,
      pressure: 5e6,
      hose: { pressures: pTurb, flows: Array(sections).fill(qTurb) },
    };
    const rTurb = stepHydraulicNetwork(
      [],
      [],
      dt,
      {
        options: { supply: 2e7, tank: 1e5, volume: 0.0008, bulk: 1e9, hose: turbHose },
        state: stTurb,
        command: 0,
      },
      [drive('inlet', qTurb / U), drive('rail', -qTurb / U)]
    ).rail!;
    expect(rTurb.hose!.lossPower).toBeCloseTo(dpTurbTotal * qTurb, 6);
    expect(rTurb.hose!.inletFlow).toBeCloseTo(qTurb, 10);
    expect(rTurb.hose!.outletFlow).toBeCloseTo(qTurb, 10);
    // Turbulent dissipation dramatically exceeds laminar Poiseuille dissipation at Re > 20,000.
    const lamLossAtQTurb = ((8 * Math.PI * mu * L) / (A * A)) * qTurb * qTurb;
    expect(rTurb.hose!.lossPower).toBeGreaterThan(5 * lamLossAtQTurb);
  });

  it('conserves first-law valve/relief/hose thermal balance and couples viscosity-temperature feedback', () => {
    const cylOpts: HydraulicOptions = {
      supply: 1.2e7,
      tank: 1e5,
      bore: 0.08,
      rod: 0.035,
      relief: { piston: { crackingPressure: 8e6, conductance: 2e-10 } },
    };
    const hoseOpts: HydraulicHoseOptions = {
      length: 6,
      diameter: 0.018,
      sections: 4,
      density: 850,
      viscosity: 0.12,
      bulk: 1e9,
      turbulent: true,
    };
    const railOpts: HydraulicRailOptions = {
      supply: 1.2e7,
      tank: 1e5,
      volume: 0.0005,
      bulk: 1e9,
      hose: hoseOpts,
      relief: { crackingPressure: 9e6, conductance: 3e-10 },
      thermal: {
        heatCapacity: 2000,
        ambientTemperature: 293.15,
        coolingConductance: 25,
        referenceTemperature: 293.15,
        viscositySensitivity: 0.03,
        minViscosity: 1e-3,
      },
    };
    let railState: HydraulicRailState = {
      spool: 0.5,
      pressure: 6e6,
      thermal: { temperature: 293.15, generatedHeat: 0, rejectedHeat: 0 },
    };
    let cylState = { spool: 0.5, pressures: [5e6, 2e6] };
    const dt = 0.001;
    let firstViscosity: number | undefined;
    let lastViscosity: number | undefined;

    for (let i = 0; i < 40; i++) {
      const circuit: HydraulicCircuit = {
        options: cylOpts,
        state: cylState,
        motion: { stroke: 0.01 * Math.sin(i * 0.1), speed: 0.05, command: 0.8 },
      };
      const out = stepHydraulicNetwork([circuit], [], dt, {
        options: railOpts,
        state: railState,
        command: 0.9,
      });
      const r = out.rail!;
      const th = r.thermal!;
      const st = r.next.thermal!;
      expect(th.heatPower).toBeGreaterThan(0);
      expect(th.temperature).toBe(st.temperature);
      if (firstViscosity === undefined) firstViscosity = th.effectiveViscosity;
      lastViscosity = th.effectiveViscosity;

      // Exact discrete first-law balance: C * (T - T0) === generatedHeat - rejectedHeat.
      const storedHeat = railOpts.thermal!.heatCapacity * (st.temperature - 293.15);
      expect(storedHeat).toBeCloseTo(st.generatedHeat - st.rejectedHeat, 9);
      railState = r.next;
      cylState = out.results[0]!.next;
    }
    expect(railState.thermal!.temperature).toBeGreaterThan(293.15);
    expect(railState.thermal!.generatedHeat).toBeGreaterThan(0);
    expect(railState.thermal!.rejectedHeat).toBeGreaterThan(0);
    // Heating lowered dynamic oil viscosity through viscositySensitivity.
    expect(lastViscosity!).toBeLessThan(firstViscosity!);
  });

  it('round-trips cavitation, turbulent hose and thermal state through JSON/YAML scenarios, snapshots and WASM', () => {
    const doc = {
      version: 1 as const,
      world: { dims: 3 as const, gravity: [0, 0, 0] as [number, number, number] },
      assets: [
        { id: 'fixed', body: { type: 'static' as const } },
        { id: 'slider', body: { type: 'dynamic' as const, mass: 50, inertia: [5, 5, 5] } },
      ],
      instances: [
        { id: 'base', asset: 'fixed', position: [0, 0, 0] as [number, number, number] },
        { id: 'piston', asset: 'slider', position: [1, 0, 0] as [number, number, number] },
      ],
      hydraulics: [
        {
          id: 'ram',
          bodyA: 'base',
          bodyB: 'piston',
          anchorA: [0, 0, 0],
          anchorB: [0, 0, 0],
          referenceLength: 1,
          options: {
            supply: 1e7,
            tank: 1e5,
            cavitation: { vaporPressure: 2000, airFraction: 0.005 },
          },
          state: { spool: 0, pressures: [1e6, 1e6] },
        },
      ],
      hydraulicRail: {
        options: {
          supply: 1e7,
          tank: 1e5,
          volume: 0.0005,
          bulk: 1e9,
          cavitation: { vaporPressure: 2000, airFraction: 0.005 },
          hose: {
            length: 4,
            diameter: 0.02,
            sections: 4,
            density: 850,
            viscosity: 0.08,
            bulk: 1e9,
            turbulent: true,
            roughness: 1e-4,
          },
          thermal: {
            heatCapacity: 1500,
            ambientTemperature: 300,
            coolingConductance: 10,
            viscositySensitivity: 0.02,
          },
        },
        state: {
          spool: 0.2,
          pressure: 3e6,
          thermal: { temperature: 300, generatedHeat: 0, rejectedHeat: 0 },
        },
      },
    };
    const wasm = createWasmStepper();
    for (const format of ['json', 'yaml'] as const) {
      const text = serializeScenario(doc, format);
      const a = loadScenario(text, format);
      const b = loadScenario(text, format);
      const mark = snapshotScenario(a);
      const outA = stepScenarioHydraulics(a, { ram: 0.7 }, 0.001, { railCommand: 0.8 });
      const outB = stepScenarioHydraulics(b, { ram: 0.7 }, 0.001, {
        railCommand: 0.8,
        advance: wasm,
      });
      expect(outB.rail!.thermal!.temperature).toBeCloseTo(outA.rail!.thermal!.temperature, 12);
      expect(outB.rail!.next.pressure).toBeCloseTo(outA.rail!.next.pressure, 8);
      expect(a.hydraulicRail!.state.thermal!.temperature).toBeGreaterThan(300);

      const restored = restoreScenario(mark);
      expect(restored.hydraulicRail!.state.thermal!.temperature).toBe(300);
      expect(restored.hydraulicRail!.state.thermal!.generatedHeat).toBe(0);
    }
  });

  it('starts the oil at ambient temperature and refuses a checkpoint without it', () => {
    const scene = loadScenario(
      JSON.stringify({
        version: 1,
        world: { dims: 3, gravity: [0, 0, 0] },
        assets: [],
        instances: [],
        hydraulicRail: {
          options: {
            supply: 1e7,
            tank: 1e5,
            volume: 0.001,
            hose: { length: 1, diameter: 0.02, sections: 2 },
            thermal: { heatCapacity: 1500, ambientTemperature: 300 },
          },
          state: { spool: 0, pressure: 1e6 },
        },
      })
    );
    const rail = scene.hydraulicRail!;
    expect(rail.state.thermal).toEqual({ temperature: 300, generatedHeat: 0, rejectedHeat: 0 });
    const mark = snapshotScenario(scene);
    expect(restoreScenario(mark).hydraulicRail!.state).toEqual(rail.state);
    const { thermal, ...rest } = rail.state;
    expect(thermal).toBeDefined();
    rail.state = rest;
    expect(() => snapshotScenario(scene)).toThrow('missing hydraulic thermal state');
  });

  it('validates cavitation, turbulent hose and thermal options strictly', () => {
    expect(() => darcyFrictionFactor(0)).toThrow();
    expect(() => darcyFrictionFactor(-10)).toThrow();
    expect(() => darcyFrictionFactor(1e4, -0.01)).toThrow();
    const oil = { heatCapacity: 2000, ambientTemperature: 300, viscositySensitivity: 0.02 };
    const warm = { temperature: 320, generatedHeat: 0, rejectedHeat: 0 };
    expect(() => effectiveViscosity(-0.04, 300, oil)).toThrow('viscosity');
    expect(() => effectiveViscosity(0.04, Number.NaN, oil)).toThrow('temperature');
    for (const dt of [0, -0.1, Number.NaN])
      expect(() => stepHydraulicThermal(warm, oil, 100, dt)).toThrow('timestep');
    expect(() => stepHydraulicThermal({ ...warm, generatedHeat: -1 }, oil, 100, 0.1)).toThrow(
      'generatedHeat'
    );
    expect(() => effectiveBulkModulus(1e5, 1.5e9, { airFraction: -0.01 })).toThrow();
    expect(() => effectiveBulkModulus(1e5, 1.5e9, { airFraction: 0.5 })).toThrow();
    expect(() => effectiveBulkModulus(1e5, 1.5e9, { polytropic: 0.5 })).toThrow();
    expect(() =>
      stepHydraulicActuator(
        { supply: 1e7, tank: 1e5, cavitation: { vaporPressure: 2e5 } },
        { spool: 0, pressures: [1e6, 1e6] },
        { stroke: 0, speed: 0, command: 0 },
        0.001
      )
    ).toThrow();
    expect(() =>
      stepHydraulicNetwork([], [], 0.001, {
        options: {
          supply: 1e7,
          tank: 1e5,
          volume: 0.001,
          hose: { length: 4, diameter: 0.02, sections: 2, turbulent: true, roughness: 0.02 },
        },
        state: { spool: 0, pressure: 1e6 },
        command: 0,
      })
    ).toThrow();
    expect(() =>
      stepHydraulicNetwork([], [], 0.001, {
        options: {
          supply: 1e7,
          tank: 1e5,
          volume: 0.001,
          thermal: { heatCapacity: 0, ambientTemperature: 300 },
        },
        state: { spool: 0, pressure: 1e6 },
        command: 0,
      })
    ).toThrow();
    expect(() =>
      stepHydraulicNetwork([], [], 0.001, {
        options: { supply: 1e7, tank: 1e5, volume: 0.001 },
        state: {
          spool: 0,
          pressure: 1e6,
          thermal: { temperature: 300, generatedHeat: 0, rejectedHeat: 0 },
        },
        command: 0,
      })
    ).toThrow();
  });
});
