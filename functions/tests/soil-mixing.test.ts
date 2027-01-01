import { describe, expect, it } from 'bun:test';
import {
  createSoil,
  loadScenario,
  previewSoilWheels,
  restoreScenario,
  serializeScenario,
  snapshotScenario,
  soilComposition,
  soilSample,
  stepSoil,
  stepSoilWheels,
  type SoilOptions,
} from '../src/index';

const softTop = {
  bekkerKc: 5000,
  bekkerKphi: 200000,
  exponent: 1.0,
  elasticStiffness: 5e6,
  cohesion: 500,
  frictionAngle: 0.35,
  shearLength: 0.025,
};

const stiffBottom = {
  bekkerKc: 25000,
  bekkerKphi: 1200000,
  exponent: 1.0,
  elasticStiffness: 2.5e7,
  cohesion: 4000,
  frictionAngle: 0.65,
  shearLength: 0.015,
};

function makeLayered(extra: Partial<SoilOptions> = {}): SoilOptions {
  return {
    ...softTop,
    origin: [-1, 0, -1],
    columns: 10,
    rows: 10,
    cellSize: 0.2,
    materials: [stiffBottom],
    layers: [{ depth: 0.04, materialIndex: 1 }],
    bulldozing: { flowFactor: 1.0, erosionAngle: 0.5, iterations: 4, rings: 4 },
    layerMixing: { shearMixingFactor: 0.5, initialDepth: 0.02 },
    ...extra,
  };
}

describe('inter-layer soil mixing and conservative composition transport', () => {
  it('mixes lower strata vertically into ruts and transports composition conservatively onto berms', () => {
    const soil = createSoil(makeLayered());
    const count = soil.rest.length;
    const M = soil.materials.length;
    expect(soil.mixDepth).toBeDefined();
    expect(soil.composition).toBeDefined();
    expect(soil.composition!.length).toBe(count * M);

    // Initially initialDepth = 0.02 < layer depth 0.04 -> every cell is 100% top material [1, 0].
    expect(soilComposition(soil, 0, 0)).toEqual([1, 0]);
    const s0 = soilSample(soil, 0, 0)!;
    expect(s0.composition).toEqual([1, 0]);
    expect(s0.mixDepth).toBeCloseTo(0.02, 12);

    // Press a central pad deep enough (0.08 m) to cross the 0.04 m interface and shear horizontally.
    const pad = {
      center: [0, -0.08, 0],
      width: 0.4,
      length: 0.4,
      velocity: [0.6, -0.1, 0],
    };
    const c1 = stepSoil(soil, [pad], 0.05)[0]!;
    expect(c1.normalForce).toBeGreaterThan(0);

    // Center cell mixed down past 0.04 m now contains a significant fraction of stiffBottom (index 1).
    const centerComp = soilComposition(soil, 0.05, 0.05)!;
    expect(centerComp[0]! + centerComp[1]!).toBeCloseTo(1, 12);
    expect(centerComp[1]!).toBeGreaterThan(0.4);
    expect(centerComp[0]!).toBeGreaterThan(0.2);

    // Berm cells just outside the footprint received bulldozed + eroded spoil containing material 1.
    const bermComp = soilComposition(soil, 0.25, 0.05)!;
    expect(bermComp[0]! + bermComp[1]!).toBeCloseTo(1, 12);
    expect(bermComp[1]!).toBeGreaterThan(0.05);
    expect(soilSample(soil, 0.25, 0.05)!.height).toBeGreaterThan(0);

    // Verify exact per-cell simplex invariant across the entire grid.
    for (let k = 0; k < count; k++) {
      const w0 = soil.composition![k * M]!;
      const w1 = soil.composition![k * M + 1]!;
      expect(w0).toBeGreaterThanOrEqual(0);
      expect(w1).toBeGreaterThanOrEqual(0);
      expect(w0 + w1).toBeCloseTo(1, 12);
    }
  });

  it('conserves per-material volume exactly during bulldozing and angle-of-repose erosion', () => {
    // Two-column-type bed with no deeper layer (pure horizontal mixing across material boundary):
    // left half is material 0, right half is material 1, initialDepth = 0.05.
    const cols = 10;
    const rows = 10;
    const materialIndices = Array.from({ length: cols * rows }, (_, k) =>
      k % cols < cols / 2 ? 0 : 1
    );
    const soil = createSoil({
      ...softTop,
      origin: [-1, 0, -1],
      columns: cols,
      rows,
      cellSize: 0.2,
      materials: [stiffBottom],
      materialIndices,
      bulldozing: { flowFactor: 1.0, erosionAngle: 0.3, iterations: 6, rings: 5 },
      layerMixing: { shearMixingFactor: 0, initialDepth: 0.1 },
    });

    const totalMaterial = (mat: number) => {
      let sum = 0;
      for (let k = 0; k < soil.rest.length; k++) {
        // Total mixed-zone thickness above rut (deposited/eroded + undisturbed mixed zone minus excavated rut)
        sum += (soil.mixDepth![k]! - soil.rut[k]!) * soil.composition![k * 2 + mat]!;
      }
      return sum;
    };
    const init0 = totalMaterial(0);
    const init1 = totalMaterial(1);
    expect(init0).toBeCloseTo(50 * 0.1, 12);
    expect(init1).toBeCloseTo(50 * 0.1, 12);

    // Straddle the left/right boundary (x = 0) with a symmetric footprint (depth 0.04 < initialDepth 0.1,
    // so no vertical entrainment occurs — pure conservative horizontal excavation + deposition + erosion).
    stepSoil(
      soil,
      [{ center: [0, -0.04, 0], width: 0.4, length: 0.4, velocity: [0, -0.05, 0] }],
      0.05
    );
    // Excavated rut volume equals deposited rim volume (flowFactor = 1), so total (mixDepth - rut)
    // weighted by composition is conserved per material to machine precision!
    expect(totalMaterial(0)).toBeCloseTo(init0, 10);
    expect(totalMaterial(1)).toBeCloseTo(init1, 10);
    // Both sides near the boundary acquired mixed material from the opposite side.
    expect(soilComposition(soil, -0.25, 0.05)![1]!).toBeGreaterThan(0.01);
    expect(soilComposition(soil, 0.25, 0.05)![0]!).toBeGreaterThan(0.01);
  });

  it('progressively stiffens soft-over-stiff beds and softens stiff-over-soft beds on repeated passes', () => {
    const baseNoDoze: SoilOptions = {
      ...softTop,
      origin: [-1, 0, -1],
      columns: 10,
      rows: 10,
      cellSize: 0.2,
      materials: [stiffBottom],
      layers: [{ depth: 0.02, materialIndex: 1 }],
      layerMixing: { shearMixingFactor: 0.6, initialDepth: 0.01 },
    };
    const softOverStiff = createSoil(baseNoDoze);
    const pureSoft = createSoil({
      ...softTop,
      origin: [-1, 0, -1],
      columns: 10,
      rows: 10,
      cellSize: 0.2,
    });
    const pureStiff = createSoil({
      ...stiffBottom,
      origin: [-1, 0, -1],
      columns: 10,
      rows: 10,
      cellSize: 0.2,
    });

    // Pass 1: shallow pass centered over cell (0.1, 0.1) with wheel slip drags stiffBottom into the mixed layer.
    const wheelPass = {
      center: [0.1, 0.18, 0.1],
      radius: 0.2,
      width: 0.25,
      axis: [0, 0, 1] as const,
      velocity: [0.5, 0, 0] as const,
      angularVelocity: [0, 0, -8] as const,
    };
    stepSoilWheels(softOverStiff, [wheelPass], 0.05);
    expect(soilComposition(softOverStiff, 0.1, 0.1)![1]!).toBeGreaterThan(0.2);

    // Unload, then probe the same mixed cell with a fresh deeper pass (depth 0.035) and compare
    // against pure soft vs pure stiff soils.
    stepSoil(softOverStiff, [], 0.01);
    const probe = { center: [0.1, -0.035, 0.1], width: 0.2, length: 0.2, velocity: [0.2, 0, 0] };
    const fMix = stepSoil(softOverStiff, [probe], 0.02)[0]!.normalForce;
    const fSoft = stepSoil(pureSoft, [probe], 0.02)[0]!.normalForce;
    const fStiff = stepSoil(pureStiff, [probe], 0.02)[0]!.normalForce;
    expect(fMix).toBeGreaterThan(fSoft);
    expect(fMix).toBeLessThan(fStiff);

    // Stiff-over-soft bed softens after mixing brings soft substrate into the surface layer.
    const stiffOverSoft = createSoil({
      ...stiffBottom,
      origin: [-1, 0, -1],
      columns: 10,
      rows: 10,
      cellSize: 0.2,
      materials: [softTop],
      layers: [{ depth: 0.02, materialIndex: 1 }],
      layerMixing: { shearMixingFactor: 0.6, initialDepth: 0.01 },
    });
    stepSoilWheels(stiffOverSoft, [wheelPass], 0.05);
    expect(soilComposition(stiffOverSoft, 0.1, 0.1)![1]!).toBeGreaterThan(0.2);
    stepSoil(stiffOverSoft, [], 0.01);
    const fSoftened = stepSoil(stiffOverSoft, [probe], 0.02)[0]!.normalForce;
    expect(fSoftened).toBeLessThan(fStiff);
    expect(fSoftened).toBeGreaterThan(fSoft);

    // Uniform single-material mixed soil matches unmixed soil exactly.
    const uniformMixed = createSoil({
      ...softTop,
      origin: [-1, 0, -1],
      columns: 6,
      rows: 6,
      cellSize: 0.2,
      layerMixing: { shearMixingFactor: 0.5, initialDepth: 0.02 },
    });
    const uniformPlain = createSoil({
      ...softTop,
      origin: [-1, 0, -1],
      columns: 6,
      rows: 6,
      cellSize: 0.2,
    });
    const cMixed = stepSoil(uniformMixed, [probe], 0.02)[0]!;
    const cPlain = stepSoil(uniformPlain, [probe], 0.02)[0]!;
    expect(cMixed.normalForce).toBeCloseTo(cPlain.normalForce, 10);
    expect(cMixed.force[0]!).toBeCloseTo(cPlain.force[0]!, 10);
  });

  it('keeps preview and failed wheel batches atomic and round-trips mixing state in scenario checkpoints', () => {
    const soil = createSoil(makeLayered());
    const mixBefore = soil.mixDepth!.slice();
    const compBefore = soil.composition!.slice();
    const restBefore = soil.rest.slice();

    const wheel = {
      center: [0, 0.14, 0],
      radius: 0.2,
      width: 0.25,
      axis: [0, 0, 1] as const,
      velocity: [0.4, 0, 0] as const,
      angularVelocity: [0, 0, -3] as const,
    };
    previewSoilWheels(soil, [wheel], 0.05);
    expect(soil.mixDepth).toEqual(mixBefore);
    expect(soil.composition).toEqual(compBefore);
    expect(soil.rest).toEqual(restBefore);

    expect(() =>
      stepSoilWheels(soil, [wheel], 0.05, () => {
        throw new Error('reject batch');
      })
    ).toThrow(/reject batch/);
    expect(soil.mixDepth).toEqual(mixBefore);
    expect(soil.composition).toEqual(compBefore);
    expect(soil.rest).toEqual(restBefore);

    // Scenario JSON/YAML + snapshotScenario / restoreScenario round-trip.
    const doc = {
      version: 1 as const,
      world: { dims: 3 as const, gravity: [0, -9.81, 0] as [number, number, number] },
      assets: [{ id: 'box', body: { type: 'dynamic' as const, mass: 10, inertia: [1, 1, 1] } }],
      instances: [{ id: 'plate', asset: 'box', position: [0, 0.5, 0] as [number, number, number] }],
      soils: [
        {
          id: 'bed',
          options: makeLayered(),
          loads: [{ body: 'plate', center: [0, -0.5, 0], width: 0.4, length: 0.4 }],
        },
      ],
    };
    for (const format of ['json', 'yaml'] as const) {
      const scene = loadScenario(serializeScenario(doc, format), format);
      const s = scene.soils.get('bed')!.soil;
      stepSoil(
        s,
        [{ center: [0, -0.07, 0], width: 0.4, length: 0.4, velocity: [0.4, 0, 0] }],
        0.05
      );
      const snap = snapshotScenario(scene);
      const savedComp = s.composition!.slice();
      const savedDepth = s.mixDepth!.slice();

      stepSoil(
        s,
        [{ center: [0.2, -0.09, 0], width: 0.4, length: 0.4, velocity: [0.5, 0, 0] }],
        0.05
      );
      const restored = restoreScenario(snap).soils.get('bed')!.soil;
      expect(restored.composition).toEqual(savedComp);
      expect(restored.mixDepth).toEqual(savedDepth);
    }
  });

  it('validates layerMixing options strictly', () => {
    expect(() => createSoil(makeLayered({ layerMixing: { shearMixingFactor: -0.1 } }))).toThrow();
    expect(() => createSoil(makeLayered({ layerMixing: { initialDepth: -0.01 } }))).toThrow();
    expect(() => createSoil(makeLayered({ layerMixing: { maxDepth: 0 } }))).toThrow();
    expect(() =>
      createSoil(makeLayered({ layerMixing: { initialDepth: 0.05, maxDepth: 0.02 } }))
    ).toThrow();
  });
});
