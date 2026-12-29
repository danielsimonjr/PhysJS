import { expect, it } from 'bun:test';
import reference from './fixtures/scm-plate.json' with { type: 'json' };
import { createSoil, soilSample, stepSoil } from '../src/soil';

// External native Chrono captures. See docs/design/SOIL.md for settings, sampling and discrepancies.
it('compares pressure, rutting and plate support to a Chrono SCM loading/unloading cycle', () => {
  const soil = createSoil({
    origin: [-1.01, 0, -1.01],
    rows: 101,
    columns: 101,
    cellSize: 0.02,
    bekkerKphi: 2e6,
    bekkerKc: 0,
    exponent: 1.1,
    cohesion: 0,
    frictionAngle: Math.PI / 6,
    shearLength: 0.01,
    elasticStiffness: 2e8,
    damping: 3e4,
  });
  const depths = [0.005, 0.01, 0.02, 0.04, 0.08, 0.07975, 0.0796, 0.07985, 0.081, 0.1];
  for (const [i, depth] of depths.entries()) {
    const contact = stepSoil(
      soil,
      [{ center: [0, -depth, 0], width: 0.5, length: 0.5 }],
      0.001
    )[0]!;
    const center = soilSample(soil, 0, 0)!;
    const flat = reference.triangleSoup[i]!;
    for (const sample of [flat, reference.connectedMesh[i]!, reference.box[i]!]) {
      const [command, sinkage, pressure, plastic] = sample;
      expect(command).toBe(depth);
      expect(Math.abs(center.sinkage - sinkage!)).toBeLessThan(3e-8);
      expect(Math.abs(center.rut - plastic!)).toBeLessThan(3e-8);
      expect(Math.abs(center.pressure - pressure!)).toBeLessThan(sample === flat ? 4 : 6);
    }
    // Only the triangle soup gave a uniform pressure over the whole rectangle.
    expect(flat[5]).toBe(625);
    expect(soil.active.size).toBe(flat[5]!);
    expect(Math.abs(contact.normalForce - flat[4]!)).toBeLessThan(1);
    expect(Math.abs(contact.normalForce / flat[4]! - 1)).toBeLessThan(5e-5);
    expect(contact.area).toBeCloseTo(0.25, 12);
  }
});
