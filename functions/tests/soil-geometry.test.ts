import { expect, it } from 'bun:test';
import measured from './fixtures/scm-geometry.json';
import probes from './fixtures/scm-sphere-rays.json';
import {
  createWorld,
  addBody,
  addCollider,
  addColliders,
  triangleMesh,
  setPosition,
  createSoil,
  applySoil,
  soilSample,
  stepSoil,
  soilHeight,
} from '../src/index';

const param = {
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
};
function dome() {
  const vertices: number[][] = [],
    indices: number[] = [];
  const vertex = (i: number, j: number) => {
    const x = i * 0.01,
      z = j * 0.01;
    return [x, -Math.sqrt(0.0625 - x * x - z * z), z];
  };
  for (let j = -23; j < 23; j += 2)
    for (let i = -23; i < 23; i += 2) {
      if (Math.max(i * i, (i + 2) ** 2) + Math.max(j * j, (j + 2) ** 2) >= 625) continue;
      const n = vertices.length;
      vertices.push(vertex(i, j), vertex(i, j + 2), vertex(i + 2, j + 2), vertex(i + 2, j));
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  return triangleMesh(vertices, indices);
}

for (const key of ['sphere', 'dome', 'ridge', 'eroded'] as const) {
  it('compares Chrono SCM ' + key + ' samples', () => {
    const sphere = key === 'sphere' || key === 'dome';
    const world = createWorld({ dims: 3 });
    const body = addBody(world, { type: 'static' });
    if (key === 'dome') addColliders(world, body, dome());
    else if (sphere)
      addCollider(world, body, { density: 1000, shape: { type: 'sphere', radius: 0.25 } });
    else
      addColliders(
        world,
        body,
        triangleMesh(
          [
            [-0.25, -0.05, -0.25],
            [-0.25, -0.05, 0.25],
            [0.25, -0.05, 0.25],
            [0.25, -0.05, -0.25],
          ],
          [0, 1, 2, 0, 2, 3]
        )
      );
    const soil = createSoil(
      sphere
        ? param
        : {
            ...param,
            bekkerKc: 5e4,
            bulldozing: {
              flowFactor: 0.6,
              erosionAngle: Math.PI / 6,
              iterations: key === 'ridge' ? 0 : 3,
              rings: 5,
            },
          }
    );
    let peak = 0,
      delta = 0,
      dp = 0,
      dy = 0,
      dr = 0,
      dn = 0;
    for (const row of measured[key]) {
      setPosition(world, body, [0, (sphere ? 0.25 : 0.05) - row[0]!, 0]);
      const [contact] = applySoil(world, soil, [{ body, colliders: 'all' }], 0.001);
      const center = soilSample(soil, 0, 0)!;

      dp = Math.max(dp, Math.abs(center.pressure - row[2]!));
      dy = Math.max(dy, Math.abs(center.sinkage - row[1]!));
      dr = Math.max(dr, Math.abs(center.rut - row[3]!));
      dn = Math.max(dn, Math.abs(contact!.normalForce - row[4]!));
      delta = Math.max(delta, Math.abs(contact!.normalForce / row[4]! - 1));
      if (!sphere) {
        for (const [i, x] of measured.profileXMetres.entries()) {
          peak = Math.max(peak, Math.abs(soilHeight(soil, x, 0)! - row[6 + i]!));
        }
        expect(soil.active.size).toBe(row[5]!);
      }
    }
    expect(dp).toBeLessThan(key === 'dome' ? 11 : sphere ? 4 : 2);
    expect(dy).toBeLessThan(4e-8);
    expect(dr).toBeLessThan(4e-8);
    if (key === 'sphere') {
      // The native Bullet sphere and an analytic sphere have different contact
      // footprints. Track this mismatch separately from the mesh comparisons.
      expect(delta).toBeLessThan(0.523);
      expect(dn).toBeLessThan(1215);
    } else {
      expect(delta).toBeLessThan(key === 'dome' ? 0.00015 : 0.00007);
      expect(dn).toBeLessThan(key === 'dome' ? 0.13 : 0.43);
      if (!sphere) expect(peak).toBeLessThan(key === 'ridge' ? 8e-8 : 0.0016);
    }
  });
}

it('isolates the native sphere discrepancy by replaying PyChrono ray depths through PhysJS columns', () => {
  const actual = createSoil(param),
    ideal = createSoil(param),
    sampled = createSoil(param);
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'static' });
  addCollider(world, body, { density: 1000, shape: { type: 'sphere', radius: 0.25 } });
  const h = param.cellSize;
  const rays = new Map(probes.rays.map(([i, j, ...values]) => [11 * i! + j!, values]));
  // Retain the complete positive quadrant of the potential contact. Negative
  // coordinates had bitwise identical depths to their reflected partners.
  const cells = Array.from({ length: 121 }, (_, k) => {
    const i = Math.floor(k / 11),
      j = k % 11;
    const x = i * h,
      z = j * h;
    const weight = (i ? 2 : 1) * (j ? 2 : 1);
    return { x, z, weight, offset: 0.25 - Math.sqrt(Math.max(0, 0.25 ** 2 - x * x - z * z)) };
  });
  for (const [t, row] of measured.sphere.entries()) {
    const d = row[0]!;
    const replay = (s: typeof actual, bullet: boolean) => {
      const pads = cells.map(({ x, z, offset }, k) => {
        const depth = bullet ? (rays.get(k)?.[t] ?? 0) : Math.max(0, d - offset);
        // Stay inside each cell to avoid overlap at rounded boundaries. Kc
        // is zero here. Integrate each measured pressure over a full h².
        return { center: [x, -depth, z], width: 0.95 * h, length: 0.95 * h };
      });
      const contacts = stepSoil(s, pads, 0.001);
      let force = 0,
        loaded = 0,
        maxDepthError = 0;
      for (const [k, c] of contacts.entries()) {
        if (!c.pressure) continue;
        const { weight, offset } = cells[k]!;
        loaded += weight;
        force += weight * h * h * c.pressure;
        maxDepthError = Math.max(maxDepthError, Math.abs(c.sinkage - (d - offset)));
      }
      return { force, loaded, maxDepthError };
    };
    const native = replay(actual, true),
      analytic = replay(ideal, false);
    expect(Math.abs(native.force - row[4]!)).toBeLessThan(1e-7);
    setPosition(world, body, [0, 0.25 - d, 0]);
    const c = applySoil(world, sampled, [{ body, colliders: 'all' }], 0.001)[0]!;
    expect(Math.abs(c.normalForce - analytic.force)).toBeLessThan(1e-7);
    if (t === 6) {
      expect(native.loaded).toBe(129);
      expect(analytic.loaded).toBe(97);
      expect(native.maxDepthError).toBeCloseTo(0.004003005794328, 11);
      expect(analytic.force).toBeCloseTo(883.359599375, 6);
    }
  }
});
