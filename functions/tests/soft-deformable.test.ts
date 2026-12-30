import { describe, expect, it } from 'bun:test';
import {
  addJoint,
  addSoftBody,
  bindSoftSkin,
  checksum,
  createWasmSoftStepper,
  createWorld,
  getLinearVelocity,
  getPosition,
  refineSoftSurface,
  setColliderEnabled,
  setLinearVelocity,
  setSensor,
  setSoftTarget,
  stepSoftBodies,
  tearSoftEdges,
  updateSoftSkin,
  type SoftBody,
  type SoftBodyOptions,
} from '../src/index';

const dt = 1 / 30;
const opts = { surfaceContacts: { deformable: true, radius: 0.05, friction: 0 } };
const scalar = createWasmSoftStepper({ simd: 'off' });
const simd = createWasmSoftStepper({ simd: 'required' });

function totals(...bodies: SoftBody[]) {
  const momentum = [0, 0, 0],
    angular = [0, 0, 0];
  let energy = 0;
  for (const s of bodies)
    for (const [i, h] of s.particles.entries()) {
      const x = getPosition(s.world, h),
        v = getLinearVelocity(s.world, h);
      for (let j = 0; j < 3; j++) {
        const p = s.masses[i]! * (v[j] ?? 0);
        momentum[j]! += p;
        angular[(j + 1) % 3]! += (x[(j + 2) % 3] ?? 0) * p;
        angular[(j + 2) % 3]! -= (x[(j + 1) % 3] ?? 0) * p;
        energy += (p * (v[j] ?? 0)) / 2;
      }
    }
  return { momentum, angular, energy };
}

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const ids = [0, 1, 2].slice(0, dims);
  const base = dims === 2 ? [v(-2, 0), v(2, 0)] : [v(-2, 0, -1), v(0, 0, 2), v(2, 0, -1)];
  const tip = (height: number) =>
    [v(0, height), v(0.5, height + 3), v(-0.5, height + 3, 0.5)].slice(0, dims);
  const mesh = { surface: [ids], material: { edgeHertz: 0 } };
  const scene = (
    height = 0.1,
    patch: Partial<SoftBodyOptions> = {},
    integrator: 'semi-implicit-euler' | 'angular-momentum' = 'semi-implicit-euler'
  ) => {
    const w = createWorld({ dims, gravity: v(0, 0), integrator });
    const a = addSoftBody(w, { ...mesh, positions: base, ...patch });
    const b = addSoftBody(w, { ...mesh, positions: tip(height) });
    return { w, a, b, h: b.particles[0]! };
  };
  describe(dims + 'D deformable pairs', () => {
    it('uses both inverse masses and preserves linear and angular momentum through a point impact', () => {
      for (const e of [0, 0.5, 1])
        for (const reverse of [true, false]) {
          const masses = ids.map((i) => i + 1);
          const { w, a, b, h } = scene(0.1, { masses });
          setLinearVelocity(w, h, v(0, -4));
          const before = totals(a, b);
          const report = stepSoftBodies(w, reverse ? [b, a] : [a, b], dt, {
            surfaceContacts: { ...opts.surfaceContacts, restitution: e },
          });
          expect(report.surfaceContacts).toEqual([]);
          expect(report.deformableContacts).toHaveLength(1);
          const p = report.deformableContacts![0]!;
          const reduced = 1 / (1 + masses.reduce((s, m) => s + 1 / (dims * dims * m), 0));
          const J = 4 * (1 + e) * reduced;
          expect(p.normalImpulse).toBeCloseTo(J, 10);
          expect(p.impulse[1]).toBeCloseTo(reverse ? -J : J, 10);
          expect([p.a.body, p.b.body, p.fraction, p.depth]).toEqual([0, 1, 0, 0]);
          for (const weight of (reverse ? p.b : p.a).weights)
            expect(weight).toBeCloseTo(1 / dims, 10);
          for (const i of ids)
            expect(getLinearVelocity(w, a.particles[i]!)[1]).toBeCloseTo(
              -J / dims / masses[i]!,
              10
            );
          const after = totals(a, b);
          for (const i of [0, 1, 2]) {
            expect(after.momentum[i]).toBeCloseTo(before.momentum[i]!, 10);
            expect(after.angular[i]).toBeCloseTo(before.angular[i]!, 10);
          }
          expect(before.energy - after.energy).toBeCloseTo(8 * reduced * (1 - e * e), 10);
        }
    });

    it('applies the Coulomb disk to both lattices and mixes authored materials without particles', () => {
      const { w, a, b, h } = scene(0.1, { collider: { friction: 0.125, restitution: 0.5 } });
      setLinearVelocity(w, h, v(8, -3, 6));
      const before = totals(a, b);
      const p = stepSoftBodies(w, [a, b], dt, {
        surfaceContacts: { deformable: true, radius: 0.05 },
      }).deformableContacts![0]!;
      expect(p.normalImpulse).toBeCloseTo((4.5 * dims) / (dims + 1), 10);
      expect(Math.hypot(p.impulse[0]!, p.impulse[2] ?? 0)).toBeCloseTo(0.25 * p.normalImpulse, 10);
      expect(p.impulse[0]!).toBeLessThan(0);
      const after = totals(a, b);
      for (const i of ids) expect(after.momentum[i]).toBeCloseTo(before.momentum[i]!, 10);
    });

    it('predicts a fast tip crossing on both world integrators and in scalar and SIMD Wasm', () => {
      const run = (
        advance: typeof stepSoftBodies,
        integrator: 'angular-momentum' | 'semi-implicit-euler',
        sweep = true
      ) => {
        const { w, a, b, h } = scene(1.1, { pinned: ids }, integrator);
        setLinearVelocity(w, h, v(0, -60));
        const report = advance(w, [a, b], dt, {
          surfaceContacts: { ...opts.surfaceContacts, sweep },
        });
        if (sweep) {
          expect(report.deformableContacts).toHaveLength(1);
          const p = report.deformableContacts![0]!;
          expect(p.fraction).toBeCloseTo(0.5, 10);
          expect(p.normalImpulse).toBeCloseTo(30, 10);
          expect(getPosition(w, h)[1]).toBeCloseTo(0.1, 10);
        } else {
          expect(report.deformableContacts).toEqual([]);
          expect(getPosition(w, h)[1]).toBeCloseTo(-0.9, 10);
        }
        return [report, checksum(w)];
      };
      for (const integrator of ['semi-implicit-euler', 'angular-momentum'] as const) {
        const baseline = run(stepSoftBodies, integrator);
        expect(run(scalar, integrator)).toEqual(baseline);
        expect(run(simd, integrator)).toEqual(baseline);
        run(stepSoftBodies, integrator, false);
      }
    });

    it('uses staged pin target velocities even at zero stand-off', () => {
      const { w, a, b, h } = scene(0.25, { pinned: ids });
      for (const i of ids) setSoftTarget(a, i, v(base[i]![0]!, 0.5, base[i]![2]));
      const p = stepSoftBodies(w, [a, b], dt, { surfaceContacts: { deformable: true } })
        .deformableContacts![0]!;
      expect(p.fraction).toBeCloseTo(0.5, 10);
      expect(p.normalImpulse).toBeCloseTo(7.5, 10);
      expect(getPosition(w, h)[1]).toBeCloseTo(0.5, 10);
    });

    it('filters neighbors through active structural and bend links and re-enables self contact after a cut', () => {
      for (const key of ['edges', 'bendEdges']) {
        const w = createWorld({ dims, gravity: v(0, 0) });
        const a = addSoftBody(w, {
          positions: [...base, ...tip(0.1)],
          surface: [ids, ids.map((i) => i + dims)],
          [key]: [[1, dims + 1]],
          material: { edgeHertz: 0, bendHertz: 0 },
          selfContacts: true,
        });
        expect(stepSoftBodies(w, [a], dt, opts).deformableContacts).toEqual([]);
        tearSoftEdges(a, [a.edges.findIndex((e) => e.a === 1 && e.b === dims + 1)]);
        a.selfContacts = false;
        expect(stepSoftBodies(w, [a], dt, opts).deformableContacts).toEqual([]);
        a.selfContacts = true;
        setLinearVelocity(w, a.particles[dims]!, v(0, -3));
        const pair = stepSoftBodies(w, [a], dt, opts).deformableContacts!;
        expect(pair).toHaveLength(1);
        expect([pair[0]!.a.body, pair[0]!.b.body]).toEqual([0, 0]);
        expect(pair[0]!.normalImpulse).toBeCloseTo((3 * dims) / (dims + 1), 10);
        expect(totals(a).momentum[1]).toBeCloseTo(-3, 10);
      }
    });

    it('combines two embedded skins at solver precision, including shared hosts and lost cells', () => {
      const w = createWorld({ dims, gravity: v(0, 0) });
      const points = [...base.map((p) => v(p[0]!, -1, p[2])), v(0, 2)];
      const particles = points.map((_, i) => i);
      const cage = (flip: boolean) =>
        addSoftBody(w, {
          positions: points.map((p) => v(p[0]!, flip ? 0.1 - p[1]! : p[1]!, p[2])),
          cells: [particles],
          material: { edgeHertz: 0, volumeHertz: 0 },
          masses: particles.map((i) => i + 1),
        });
      const a = cage(false),
        b = cage(true);
      const sa = bindSoftSkin(a, {
        vertices: base.flatMap((p) => v(p[0]! / 2, 0, (p[2] ?? 0) / 2)),
        indices: ids,
      });
      const sb = bindSoftSkin(b, {
        vertices: [v(0, 0.1), v(0.1, 0.4), v(-0.1, 0.4, 0.1)].slice(0, dims).flat(),
        indices: ids,
      });
      const settings = { surfaceContacts: { ...opts.surfaceContacts, skins: [sb, sa] } };
      updateSoftSkin(sa).positions.fill(999);
      for (const h of b.particles) setLinearVelocity(w, h, v(0, -2));
      const before = totals(a, b);
      const contacts = stepSoftBodies(w, [a, b], dt, settings).deformableContacts!;
      expect(contacts).toHaveLength(1);
      const p = contacts[0]!;
      expect([p.a.skin, p.b.skin]).toEqual([1, 0]);
      const weights = particles.map((i) => (i === dims ? 1 / 3 : 2 / (3 * dims)));
      const J = 2 / (2 * weights.reduce((s, x, i) => s + (x * x) / (i + 1), 0));
      expect(p.normalImpulse).toBeCloseTo(J, 10);
      for (const side of [p.a, p.b]) {
        expect(side.nodes).toHaveLength(dims + 1);
        for (const i of particles)
          expect(side.weights[side.nodes.indexOf(i)]).toBeCloseTo(weights[i]!, 10);
      }
      for (const i of ids) expect(totals(a, b).momentum[i]).toBeCloseTo(before.momentum[i]!, 10);
      tearSoftEdges(a, [0]);
      expect(stepSoftBodies(w, [a, b], dt, settings).deformableContacts).toEqual([]);
    });

    it('respects sensors, masks, disabled colliders, excluding joints and explicit overrides', () => {
      for (const key of ['collisionGroups', 'solverGroups']) {
        const { w, a, b } = scene(0.1, { collider: { [key]: { membership: 0, filter: 0 } } });
        expect(stepSoftBodies(w, [a, b], dt, opts).deformableContacts).toEqual([]);
        const surfaceContacts = { ...opts.surfaceContacts, [key]: { membership: 1, filter: 1 } };
        expect(stepSoftBodies(w, [a, b], dt, { surfaceContacts }).deformableContacts).toHaveLength(
          1
        );
      }
      const { w, a, b } = scene(0.1, { particleRadius: 0.001 });
      setSensor(w, a.colliders[0]!, true);
      expect(stepSoftBodies(w, [a, b], dt, opts).deformableContacts).toEqual([]);
      setSensor(w, a.colliders[0]!, false);
      setColliderEnabled(w, a.colliders[0]!, false);
      expect(stepSoftBodies(w, [a, b], dt, opts).deformableContacts).toEqual([]);
      setColliderEnabled(w, a.colliders[0]!, true);
      expect(stepSoftBodies(w, [a, b], dt, opts).deformableContacts).toHaveLength(1);
      addJoint(w, {
        type: 'fixed',
        anchorA: v(0, 0),
        bodyA: a.particles[1]!,
        bodyB: b.particles[1]!,
        collideConnected: false,
      });
      expect(stepSoftBodies(w, [a, b], dt, opts).deformableContacts).toEqual([]);
    });

    it('keeps the rigid-only default and validates the opt-in before mutation', () => {
      const { w, a, b, h } = scene();
      setLinearVelocity(w, h, v(0, -4));
      const before = checksum(w);
      expect(() =>
        stepSoftBodies(w, [a, b], dt, { surfaceContacts: { deformable: 'yes' as never } })
      ).toThrow();
      expect(checksum(w)).toEqual(before);
      expect(
        stepSoftBodies(w, [a, b], dt, { surfaceContacts: true }).deformableContacts
      ).toBeUndefined();
      expect(getPosition(w, h)[1]).toBeLessThan(0);
    });

    it('matches the mean motion from the Rapier JS 0.21.0 parallel surface probes', () => {
      const upper = base.map((p) => v(p[0]! / 4, 0.5, (p[2] ?? 0) / 4));
      const lowerIds = dims === 2 ? [1, 0] : ids,
        upperIds = [...lowerIds].reverse();
      for (const self of [false, true]) {
        const w = createWorld({ dims, gravity: v(0, 0) });
        const a = addSoftBody(w, {
          ...mesh,
          positions: self ? [...base, ...upper] : base,
          surface: self ? [lowerIds, upperIds.map((i) => i + dims)] : [lowerIds],
          selfContacts: self,
        });
        const b = self ? a : addSoftBody(w, { ...mesh, positions: upper, surface: [upperIds] });
        const top = b.particles.slice(self ? dims : 0);
        for (const h of top) setLinearVelocity(w, h, v(0, -2));
        let impulse = 0;
        for (let i = 0; i < 120; i++) {
          const report = stepSoftBodies(w, self ? [a] : [a, b], 1 / 240, {
            ...opts,
            iterations: 20,
          });
          for (const p of report.deformableContacts!) impulse += p.normalImpulse;
        }
        expect(impulse).toBeCloseTo(dims, 10);
        const native =
          dims === 2
            ? self
              ? [-0.30002443492, -1.00008177757, -0.19997528195, -0.99991816282]
              : [-0.30002446473, -1.00008183718, -0.1999752894, -0.99991816282]
            : self
              ? [-0.30001365145, -1.00004510085, -0.19998618464, -0.99995432297]
              : [-0.30001356204, -1.00004541874, -0.19998618464, -0.99995432297];
        const result = [a.particles.slice(0, dims), top].flatMap((handles) =>
          [getPosition, getLinearVelocity].map(
            (read) => handles.reduce((sum, h) => sum + read(w, h)[1]!, 0) / dims
          )
        );
        for (const [i, x] of result.entries()) {
          expect(x).toBeCloseTo([-0.3, -1, -0.2, -1][i]!, 10);
          expect(Math.abs(x - native[i]!)).toBeLessThan(i % 2 === 0 ? 0.000025 : 0.000082);
        }
      }
    });
  });
}

it('catches a swept 3D edge crossing with distant vertices, with equal reactions on both strands', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const rope = (positions: number[][]) =>
    addSoftBody(w, { positions, edges: [[0, 1]], material: { edgeHertz: 0 } });
  const a = rope([
      [-1, 0, 0],
      [1, 0, 0],
    ]),
    b = rope([
      [0, 1, -1],
      [0, 1, 1],
    ]);
  for (const h of b.particles) setLinearVelocity(w, h, [0, -60, 0]);
  const pairs = stepSoftBodies(w, [a, b], dt, opts).deformableContacts!;
  expect(pairs).toHaveLength(1);
  const p = pairs[0]!;
  expect(p.fraction).toBeCloseTo(0.45, 10);
  expect(p.normalImpulse).toBeCloseTo(33, 10);
  expect(p.a.weights).toEqual([0.5, 0.5]);
  expect(p.b.weights).toEqual([0.5, 0.5]);
  for (const h of a.particles) expect(getLinearVelocity(w, h)[1]).toBeCloseTo(-16.5, 10);
  for (const h of b.particles) expect(getLinearVelocity(w, h)[1]).toBeCloseTo(-43.5, 10);
  expect(totals(a, b).momentum[1]).toBeCloseTo(-120, 10);
});

it('merges a witness on a shared 3D diagonal in both coarse and refined skins', () => {
  for (const fine of [false, true]) {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addSoftBody(w, {
      positions: [
        [-1, 0, -1],
        [1, 0, -1],
        [-1, 0, 1],
        [1, 0, 1],
      ],
      surface: [
        [0, 1, 2],
        [1, 3, 2],
      ],
      material: { edgeHertz: 0 },
    });
    const b = addSoftBody(w, {
      positions: [
        [0, 0.1, 0],
        [0, 1, 0],
      ],
      edges: [[0, 1]],
      material: { edgeHertz: 0 },
    });
    setLinearVelocity(w, b.particles[0]!, [0, -3, 0]);
    const skins = fine ? [refineSoftSurface(a, 2)] : [];
    const pairs = stepSoftBodies(w, [a, b], dt, {
      surfaceContacts: { ...opts.surfaceContacts, skins },
    }).deformableContacts!;
    expect(pairs).toHaveLength(1);
    expect(pairs[0]!.normalImpulse).toBeCloseTo(2, 10);
  }
});

it('transmits self contact through a folded, connected strand including its active springs', () => {
  for (const fine of [false, true]) {
    const w = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addSoftBody(w, {
      positions: [
        [-2, 0],
        [2, 0],
        [2, 1],
        [0.5, 1],
        [0, 0.1],
      ],
      surface: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
      ],
      selfContacts: true,
      material: { edgeHertz: 8 },
    });
    const skins = fine ? [refineSoftSurface(a, 2)] : [];
    setLinearVelocity(w, a.particles[4]!, [0, -3]);
    const report = stepSoftBodies(w, [a], dt, {
      iterations: 60,
      surfaceContacts: { ...opts.surfaceContacts, skins },
    });
    expect(report.deformableContacts).toHaveLength(1);
    const p = report.deformableContacts![0]!;
    expect(p.normalImpulse).toBeGreaterThan(0);
    expect(p.a.skin).toBe(fine ? 0 : undefined);
    expect(Math.abs(a.edges[3]!.impulse)).toBeGreaterThan(0.1);
    const { momentum, angular } = totals(a);
    expect(momentum[0]).toBeCloseTo(0, 10);
    expect(momentum[1]).toBeCloseTo(-3, 10);
    expect(angular[2]).toBeCloseTo(0, 10);
    const base = getPosition(w, a.particles[0]!)[1]! + getPosition(w, a.particles[1]!)[1]!;
    expect(getPosition(w, a.particles[4]!)[1]! - base / 2).toBeCloseTo(0.1, 10);
  }
});
