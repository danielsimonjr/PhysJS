import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  quaternionFromAxisAngle as axis,
  quaternionRotate as rotate,
  quaternionMultiply as times,
} from '@danielsimonjr/mathts-functions';
import {
  createFrame,
  createSpatialBeam,
  loadContinuum,
  serializeContinuum,
  solveSpatialBeam,
  spatialBeamResponse,
  spatialBeamRotation,
  stepSpatialBeam,
  type SpatialBeam,
  type SpatialBeamOptions,
} from '../src/continuum';

const section = {
  area: 1,
  density: 1,
  young: 1000,
  shear: 400,
  iy: 0.002,
  iz: 0.001,
  torsion: 0.003,
  up: [0, 1, 0],
};
const clamp = [true, true, true, true, true, true];
function beam(n: number): SpatialBeamOptions {
  return {
    nodes: Array.from({ length: n + 1 }, (_, i) => ({
      position: [i / n, 0, 0],
      fixed: new Array<boolean>(6).fill(i === 0),
    })),
    elements: Array.from({ length: n }, (_, i) => ({ ...section, nodes: [i, i + 1] })),
  };
}

const norm = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Math.hypot(...Array.from(a, (x, i) => x - b[i]!));
const cross = (x: number[], y: number[]) =>
  x.map((_, i) => {
    const j = (i + 1) % 3,
      k = (i + 2) % 3;
    return x[j]! * y[k]! - x[k]! * y[j]!;
  });
const oblique = {
  nodes: [{ position: [1, 0.5, -0.1] }, { position: [2, 1.1, 0.4] }],
  elements: [{ ...section, nodes: [0, 1] }],
};

function transform(s: SpatialBeam, q: number[], t: number[]) {
  for (let i = 0; i < s.rotation.length / 4; i++) {
    const x = Array.from(s.rest.slice(3 * i, 3 * i + 3), (v, k) => v + s.displacement[3 * i + k]!);
    s.displacement.set(
      rotate(q, x).map((v, k) => v + t[k]! - s.rest[3 * i + k]!),
      3 * i
    );
    s.rotation.set(times(q, Array.from(s.rotation.slice(4 * i, 4 * i + 4))), 4 * i);
  }
}

describe('spatial corotational beams', () => {
  it('recovers the full linear frame tangent on an oblique member with unequal inertias', () => {
    const frame = createFrame(oblique);
    const r = spatialBeamResponse(createSpatialBeam(oblique));
    expect(r.elastic).toBeLessThan(1e-26);
    for (const [i, row] of frame.stiffness.entries())
      expect(norm(row, r.tangent[i]!)).toBeLessThan(1e-11);
  });

  it('keeps a 3D frame strain-free under arbitrary rigid translation and rotation', () => {
    const s = createSpatialBeam({
      nodes: [...oblique.nodes, { position: [-0.4, 0.1, 1.2] }],
      elements: [...oblique.elements, { ...section, nodes: [1, 2] }, { ...section, nodes: [2, 0] }],
    });
    for (const [a, q] of [
      [1.5, axis([1, 0, 0], 1.5)],
      [Math.PI, axis([0, 0.6, 0.8], Math.PI)],
      [-0.9, axis([0, 0, 1], -0.9)],
    ] as const) {
      transform(s, q, [a, 3, -0.5]);
      const state = spatialBeamResponse(s);
      expect(state.elastic).toBeLessThan(1e-23);
      expect(Math.hypot(...state.internal)).toBeLessThan(1e-10);
    }
  });

  it('rotates the nodal forces and moments of a prestrained beam objectively', () => {
    const s = createSpatialBeam(oblique);
    s.displacement.set([0.2, 0.1, 0.3, 0.1, 0.05, 0.5]);
    s.rotation.set(axis([1, 0, 0], 0.4));
    s.rotation.set(axis([0, 1, 0], 0.25), 4);
    const before = spatialBeamResponse(s);
    const q = axis([0, 0.6, 0.8], 2.05);
    transform(s, q, [-0.75, 0.1, 1.3]);
    const after = spatialBeamResponse(s);
    expect(after.elastic).toBeCloseTo(before.elastic, 12);
    for (let i = 0; i < 12; i += 3)
      expect(
        norm(rotate(q, Array.from(before.internal.slice(i, i + 3))), after.internal.slice(i, i + 3))
      ).toBeLessThan(1e-11);
  });

  it('differentiates energy and all physical actions using world rotation increments', () => {
    const s = createSpatialBeam(oblique);
    s.displacement.set([0.2, 0.1, 0.3, 0.1, 0.05, 0.5]);
    s.rotation.set(axis([1, 0, 0], 0.4));
    s.rotation.set(axis([0, 1, 0], 0.25), 4);
    const r = spatialBeamResponse(s);
    const h = 1e-6;
    for (let i = 0; i < 12; i++) {
      const d = i % 6,
        id = Math.floor(i / 6);
      const probe = (t: number) => {
        const u = s.displacement.slice(),
          q = s.rotation.slice();
        if (d < 3) u[id * 3 + d]! += t;
        else
          q.set(
            times(
              axis(
                [3, 4, 5].map((n) => Number(n === d)),
                t
              ),
              Array.from(q.slice(4 * id, 4 * id + 4))
            ),
            4 * id
          );
        return spatialBeamResponse(s, u, q);
      };
      const plus = probe(h),
        minus = probe(-h);
      expect((plus.elastic - minus.elastic) / (2 * h)).toBeCloseTo(r.internal[i]!, 7);
      for (let j = 0; j < 12; j++)
        expect((plus.internal[j]! - minus.internal[j]!) / (2 * h)).toBeCloseTo(
          r.tangent[j]![i]!,
          6
        );
    }
  });

  it('transmits a pure axial load and free torsion exactly along a skew cantilever', () => {
    const x = [0.36, 0.48, 0.8];
    const force = x.map((v) => 12 * v),
      moment = x.map((v) => 1.8 * v);
    const s = createSpatialBeam({
      ...beam(4),
      nodes: Array.from({ length: 5 }, (_, i) => ({
        position: x.map((v) => (v * i) / 4),
        fixed: new Array<boolean>(6).fill(i === 0),
      })),
    });
    s.load.set([...force, ...moment], 24);
    const report = solveSpatialBeam(s, { steps: 4 });
    expect(report.residual).toBeLessThan(1e-8);
    expect(
      norm(
        s.displacement.slice(-3),
        x.map((v) => 0.012 * v)
      )
    ).toBeLessThan(1e-10);
    expect(
      norm(
        spatialBeamRotation(s, 4),
        x.map((v) => 1.5 * v)
      )
    ).toBeLessThan(1e-10);
    expect(
      norm(
        s.reaction.slice(0, 6),
        [...force, ...moment].map((v) => -v)
      )
    ).toBeLessThan(1e-9);
    const r = spatialBeamResponse(s);
    expect(r.elastic).toBeCloseTo(0.5 * (12 * 0.012 + 1.8 * 1.5), 10);
    for (const e of r.elements) {
      expect(e.twist).toBeCloseTo(0.375, 10);
      expect(e.torsionMoment).toBeCloseTo(1.8, 10);
      expect(e.axialForce).toBeCloseTo(12, 9);
    }
  });

  it('forms a closed polygon at one full turn, then unloads along the same branch', () => {
    const s = createSpatialBeam(beam(8));
    s.load[53] = 2 * Math.PI;
    solveSpatialBeam(s, { steps: 16 });
    expect(norm(s.displacement.slice(-3), [-1, 0, 0])).toBeLessThan(1e-9);
    expect(norm(s.rotation.slice(-4), [-1, 0, 0, 0])).toBeLessThan(1e-9);
    expect(spatialBeamResponse(s).elastic).toBeCloseTo(2 * Math.PI ** 2, 8);
    expect(s.reaction[5]!).toBeCloseTo(-2 * Math.PI, 8);
    s.load.fill(0);
    solveSpatialBeam(s, { steps: 16 });
    expect(Math.hypot(...s.displacement)).toBeLessThan(1e-9);
    expect(spatialBeamResponse(s).elastic).toBeLessThan(1e-16);
  });

  it('recovers native 1.5 rad torsion and the exact circular-arc polygon at 1.5 rad bending', () => {
    // PyChrono 10.0.0 ChElementBeamEuler, 8 elements, details in SPATIAL_BEAMS.md.
    const s = createSpatialBeam(beam(8));
    s.localTorque[24] = 1.8;
    solveSpatialBeam(s, { steps: 4 });
    expect(spatialBeamRotation(s, 8)[0]!).toBeCloseTo(1.4999999999999996, 11);
    const t = createSpatialBeam(beam(8));
    t.localTorque[26] = 1.5;
    solveSpatialBeam(t, { steps: 4 });
    expect(
      norm(t.displacement.slice(-3), [-0.3340282262899862, 0.6204169468109243, 0])
    ).toBeLessThan(1e-10);
    for (let i = 0, x = 0, y = 0; i < 8; i++) {
      const angle = (1.5 * (i + 0.5)) / 8;
      x += Math.cos(angle) / 8;
      y += Math.sin(angle) / 8;
      expect(t.displacement[3 * i + 3]!).toBeCloseTo(x - (i + 1) / 8, 9);
      expect(t.displacement[3 * i + 4]!).toBeCloseTo(y, 9);
    }
  });

  it('approaches native biaxial bending with a rotating tip torque and balances the world wrench', () => {
    const captures = [
      {
        n: 4,
        p: [-0.05657026240214236, -0.2794902539831023, 0.12396137498382476],
        r: [0.22479482865128164, -0.23165215958483829, -0.40221156290681154],
      },
      {
        n: 8,
        p: [-0.05725401832484123, -0.2798950982737204, 0.12374204607226144],
        r: [0.22376614953406987, -0.23145258993033793, -0.40282358139574626],
      },
      {
        n: 16,
        p: [-0.057428127939623375, -0.2799995189103107, 0.12368952510991042],
        r: [0.22350936319539477, -0.23140470651441877, -0.4029800016107115],
      },
    ];
    let positionBound = 0.00114,
      rotationBound = 0.00261;
    const force = [0, -1, 0.75],
      torque = [0.3, 0, 0];
    for (const { n, p, r } of captures) {
      const s = createSpatialBeam(beam(n));
      s.load.set(force, 6 * n);
      s.localTorque.set(torque, 3 * n);
      const report = solveSpatialBeam(s, { steps: 4 });
      expect(report.residual).toBeLessThan(1e-8);
      const tip = s.displacement.slice(-3);
      const dp = norm(tip, p),
        dr = norm(spatialBeamRotation(s, n), r);
      expect(dp).toBeLessThan(positionBound);
      expect(dr).toBeLessThan(rotationBound);
      positionBound = dp;
      rotationBound = dr;
      const arm = Array.from(tip);
      arm[0]! += 1;
      const lever = cross(arm, force),
        couple = rotate(Array.from(s.rotation.slice(-4)), torque);
      expect(
        norm(
          s.reaction.slice(0, 3),
          force.map((v) => -v)
        )
      ).toBeLessThan(1e-8);
      expect(
        norm(
          s.reaction.slice(3, 6),
          couple.map((v, i) => -v - lever[i]!)
        )
      ).toBeLessThan(1e-8);
    }
    expect(positionBound).toBeLessThan(0.000176);
    expect(rotationBound).toBeLessThan(0.000305);
  });

  it('holds prescribed rotations across a full turn with fixed translations and free hinges', () => {
    const hinge = [true, true, true, false, true, true];
    const s = createSpatialBeam({
      ...beam(4),
      nodes: beam(4).nodes.map((node, i) => ({
        ...node,
        fixed: i === 0 || i === 4 ? clamp : hinge,
      })),
    });
    s.prescribed[27] = 2 * Math.PI;
    expect(() => solveSpatialBeam(s, { steps: 2 })).toThrow();
    solveSpatialBeam(s, { steps: 12 });
    expect(s.reaction[27]!).toBeCloseTo(1.2 * 2 * Math.PI, 9);
    expect(s.reaction[3]!).toBeCloseTo(-1.2 * 2 * Math.PI, 9);
    expect(
      spatialBeamResponse(s)
        .elements.map((e) => e.twist)
        .every((x) => Math.abs(x - Math.PI / 2) < 1e-9)
    ).toBe(true);
  });

  it('matches the backward Euler recurrence of a torsional oscillator', () => {
    const s = createSpatialBeam({ ...beam(1), damping: 0.2 });
    s.load[9] = 0.6;
    const dt = 0.02,
      mass = 0.0015,
      k = 1.2;
    let theta = 0,
      speed = 0;
    for (let i = 0; i < 24; i++) {
      const m = i < 4 ? 0.6 : 0;
      s.load[9] = m;
      speed = (mass * speed + dt * (m - k * theta)) / (mass * (1 + 0.2 * dt) + k * dt ** 2);
      theta += dt * speed;
      stepSpatialBeam(s, dt);
      expect(s.velocity[9]!).toBeCloseTo(speed, 9);
      expect(spatialBeamRotation(s, 1)[0]!).toBeCloseTo(theta, 10);
      expect(s.reaction[3]!).toBeCloseTo(-k * theta, 10);
      expect(spatialBeamResponse(s).kinetic).toBeCloseTo(0.5 * mass * speed ** 2, 10);
    }
    expect(s.time).toBeCloseTo(24 * dt, 12);
  });

  it('supports version 1 YAML and JSON and releases a loaded 3D beam dynamically', () => {
    const text = readFileSync(new URL('../../examples/spatial-beam.yaml', import.meta.url), 'utf8');
    const s = loadContinuum(text, 'yaml');
    if (s.type !== 'spatial-beam') throw Error();
    const json = serializeContinuum({ version: 1, type: 'spatial-beam', options: beam(3) });
    expect(loadContinuum(json).type).toBe('spatial-beam');
    solveSpatialBeam(s, { steps: 4 });
    const initial = spatialBeamResponse(s).elastic;
    s.load.fill(0);
    s.localTorque.fill(0);
    stepSpatialBeam(s, 0.04, { steps: 20 });
    const r = spatialBeamResponse(s);
    expect(r.kinetic).toBeGreaterThan(0);
    expect(r.elastic + r.kinetic).toBeLessThan(initial);
    expect(s.displacement[13]!).toBeCloseTo(-0.27597161964485806, 8);
    for (let i = 0; i <= 4; i++)
      expect(Math.hypot(...s.rotation.slice(4 * i, 4 * i + 4))).toBeCloseTo(1, 13);
  });

  it('leaves pose, inertia history, time and load path unchanged on failed solves', () => {
    const s = createSpatialBeam(beam(3));
    s.localTorque[9] = 0.3;
    solveSpatialBeam(s);
    s.load[19] = -2;
    const before = structuredClone(s);
    expect(() => solveSpatialBeam(s, { steps: 3, maxIterations: 1 })).toThrow();
    expect(s).toEqual(before);
    expect(() => stepSpatialBeam(s, 0.1, { steps: 3, maxIterations: 1 })).toThrow();
    expect(s).toEqual(before);
    expect(() => stepSpatialBeam(s, 0)).toThrow();
    expect(() => solveSpatialBeam(s, { steps: 0 })).toThrow();
    expect(() => spatialBeamResponse(s, new Float64Array(1))).toThrow();
    expect(() => spatialBeamResponse(s, s.displacement, new Float64Array(16))).toThrow();
    s.prescribed[18] = 1;
    expect(() => solveSpatialBeam(s)).toThrow();
  });

  it('rejects singular frames, collapsed chords, ambiguous twists, invalid sections and restraints', () => {
    const s = createSpatialBeam(beam(1));
    s.displacement[3] = -1;
    expect(() => spatialBeamResponse(s)).toThrow();
    s.displacement[3] = 0;
    s.rotation.set(axis([1, 0, 0], Math.PI), 4);
    expect(() => spatialBeamResponse(s)).toThrow();
    const t = createSpatialBeam(oblique);
    t.load[1] = 1;
    expect(() => solveSpatialBeam(t)).toThrow();
    for (const spec of [{ up: [1, 0, 0] }, { torsion: 0 }, { shear: NaN }, { nodes: [0, 0] }])
      expect(() =>
        createSpatialBeam({ ...beam(1), elements: [{ ...section, nodes: [0, 1], ...spec }] })
      ).toThrow();
    expect(() =>
      createSpatialBeam({
        ...beam(1),
        nodes: [
          { position: [0, 0, 0], fixed: [true, true, true, true, false, false] },
          { position: [1, 0, 0] },
        ],
      })
    ).toThrow();
  });
});
