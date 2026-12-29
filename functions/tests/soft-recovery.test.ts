import { describe, expect, it } from 'bun:test';
import {
  addSoftBody,
  addSoftCluster,
  addSoftClusterMesh,
  checksum,
  createWorld,
  createWasmSoftStepper,
  getLinearVelocity,
  refineSoftSurface,
  setLinearVelocity,
  setPosition,
  softClusterReaction,
  softState,
  stepSoftBodies,
  tearSoftEdges,
  type SoftBodyOptions,
} from '../src/index';

const dt = 1 / 120;
const recover = { surfaceContacts: { recovery: true } };
const scalar = createWasmSoftStepper({ simd: 'off' });
const simd = createWasmSoftStepper({ simd: 'required' });

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const world = (integrator: 'semi-implicit-euler' | 'angular-momentum' = 'semi-implicit-euler') =>
    createWorld({ dims, gravity: v(0, 0), integrator });
  const square = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const vertices = dims === 2 ? square : [-1, 1].flatMap((z) => square.map((p) => [...p, z]));
  const surface =
    dims === 2
      ? [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
        ]
      : [
          [0, 3, 2],
          [0, 2, 1],
          [4, 5, 6],
          [4, 6, 7],
          [0, 1, 5],
          [0, 5, 4],
          [2, 3, 7],
          [2, 7, 6],
          [0, 4, 7],
          [0, 7, 3],
          [1, 2, 6],
          [1, 6, 5],
        ];
  const ids = vertices.map((_, i) => i);
  const box = (x: number, r: number, half = 0.5) =>
    vertices.map((p) => p.map((u, i) => (i === 0 ? x + u * half : r * u)));
  const mesh = { surface, particleRadius: 0, linearDamping: 0, material: { edgeHertz: 0 } };
  function scene(a: Partial<SoftBodyOptions> = {}, b: Partial<SoftBodyOptions> = {}) {
    const w = world();
    const left = addSoftBody(w, { ...mesh, positions: box(0, 0.5), ...a });
    const right = addSoftBody(w, { ...mesh, positions: box(0.8, 0.3), ...b });
    return { w, left, right };
  }
  const close = (actual: readonly number[], expected: number[]) => {
    expect(actual).toHaveLength(expected.length);
    actual.forEach((n, i) => expect(n).toBeCloseTo(expected[i]!, 9));
  };

  describe(dims + 'D recovery of intersecting surfaces', () => {
    it('separates the stationary overlapping boxes from the Rapier probe only when enabled', () => {
      for (const enabled of [false, true]) {
        const { w, left, right } = scene({ pinned: ids });
        const step = () =>
          stepSoftBodies(w, [left, right], dt, {
            iterations: 1,
            surfaceContacts: { deformable: true, recovery: enabled },
          });
        const first = step();
        if (enabled) {
          expect(first.recovery?.shells).toBe(2);
          expect(first.recovery?.overlaps).toHaveLength(1);
          expect(first.deformableContacts).toEqual([]);
          const hit = first.recovery!.overlaps[0]!;
          expect(hit.measure).toBeCloseTo(0.2 * 0.6 ** (dims - 1), 12);
          expect(hit.depth).toBeCloseTo(0.2, 12);
          expect(hit.targetSpeed).toBe(0.5);
          expect(hit.normalImpulse).toBeCloseTo(0.5 * ids.length, 12);
          close(hit.point, v(0.4, 0));
          close(hit.normal, v(1, 0));
          close(hit.impulse, v(0.5 * ids.length, 0));
          for (const impulse of hit.a.impulses) close(impulse, v(-0.5, 0));
          for (const impulse of hit.b.impulses) close(impulse, v(0.5, 0));
        } else expect(first.recovery).toBeUndefined();
        for (const u of softState(right).velocities) close(u, v(enabled ? 0.5 : 0, 0));
        for (let i = 1; i < 59; i++) step();
        expect(step().recovery?.overlaps.length ?? 0).toBe(0);
        close(softState(right).center, v(enabled ? 1.05 : 0.8, 0));
        close(softState(left).center, v(0, 0));
      }
    });

    it('preserves total linear and angular momentum on unequal, off-axis free shells', () => {
      for (const integrator of ['semi-implicit-euler', 'angular-momentum'] as const) {
        const w = world(integrator);
        const angle = 0.37;
        const rotate = (p: number[]) =>
          v(
            11 + p[0]! * Math.cos(angle) - p[1]! * Math.sin(angle),
            -8 + p[0]! * Math.sin(angle) + p[1]! * Math.cos(angle),
            (p[2] ?? 0) + 3
          );
        const a = addSoftBody(w, {
          ...mesh,
          positions: box(0, 0.5).map(rotate),
          masses: ids.map((i) => i + 1),
        });
        const b = addSoftBody(w, {
          ...mesh,
          positions: box(0.8, 0.3).map((p) => rotate(v(p[0]!, p[1]! + 0.1, (p[2] ?? 0) - 0.1))),
          particleMass: 2,
          surface: surface.map((f) => [...f].reverse()),
        });
        const { overlaps } = stepSoftBodies(w, [a, b], dt, recover).recovery!;
        expect(overlaps).toHaveLength(1);
        const hit = overlaps[0]!;
        expect(hit.measure).toBeCloseTo(0.2 * 0.6 ** (dims - 1), 12);
        close(hit.normal, v(Math.cos(angle), Math.sin(angle)));
        close(hit.point, rotate(v(0.4, 0.1, -0.1)));
        const linear = [0, 0, 0],
          angular = [0, 0, 0];
        for (const side of [hit.a, hit.b]) {
          const s = side.body === 0 ? a : b;
          const { positions, velocities } = softState(s);
          for (const [k, i] of side.nodes.entries()) {
            const p = positions[i]!,
              impulse = velocities[i]!.map((x) => x * s.masses[i]!);
            close(side.impulses[k]!, impulse);
            for (let j = 0; j < dims; j++) {
              linear[j]! += impulse[j]!;
              angular[(j + 1) % 3]! += (p[(j + 2) % 3] ?? 0) * impulse[j]!;
              angular[(j + 2) % 3]! -= (p[(j + 1) % 3] ?? 0) * impulse[j]!;
            }
          }
        }
        expect(hit.normalImpulse).toBeGreaterThan(0);
        close(linear, [0, 0, 0]);
        close(angular, [0, 0, 0]);
      }
    });

    it('integrates oblique clipping and coplanar caps, including opposite face diagonals', () => {
      // A 45-degree rotated square with half-diagonal 0.5. Its intersection
      // with x <= 0.5 is the triangle (0.3,0), (0.5,±0.2), extruded in Z.
      const tilted = box(0, 0.5).map(([x, y, z]) => v(0.8 + 0.5 * (x! - y!), 0.5 * (x! + y!), z));
      const { w, left, right } = scene({}, { positions: tilted });
      const hit = stepSoftBodies(w, [left, right], dt, recover).recovery!.overlaps[0]!;
      expect(hit.measure).toBeCloseTo(0.04, 12);
      expect(hit.depth).toBeCloseTo(0.1, 12);
      close(hit.point, v(1.3 / 3, 0));
      close(hit.normal, v(1, 0));
    });

    it('chooses the nearest supporting plane for containment and a finite direction at coincidence', () => {
      for (const coincident of [true, false]) {
        const positions = coincident ? box(0, 0.5) : box(0.15, 0.1, 0.1);
        const { w, left, right } = scene({ pinned: ids }, { positions });
        const hit = stepSoftBodies(w, [left, right], dt, recover).recovery!.overlaps[0]!;
        expect(hit.measure).toBeCloseTo(coincident ? 1 : 0.2 ** dims, 12);
        expect(hit.depth).toBeCloseTo(coincident ? 1 : 0.45, 12);
        expect(Math.hypot(...hit.normal)).toBeCloseTo(1, 12);
        if (!coincident) close(hit.normal, v(1, 0));
        close(hit.point, v(coincident ? 0 : 0.15, 0));
      }
    });

    it('counts coincident side patches once and reports zero reaction between two pinned shells', () => {
      for (const pinned of [ids, []]) {
        const { w, left, right } = scene({ pinned: ids }, { positions: box(0.8, 0.5), pinned });
        const hit = stepSoftBodies(w, [left, right], dt, recover).recovery!.overlaps[0]!;
        expect(hit.measure).toBeCloseTo(0.2, 12);
        expect(hit.depth).toBeCloseTo(0.2, 12);
        close(hit.point, v(0.4, 0));
        close(hit.normal, v(1, 0));
        expect(hit.normalImpulse).toBeCloseTo(pinned.length ? 0 : ids.length / 2, 12);
      }
    });

    it('limits shallow bias, leaves separating motion alone and resumes feature contact at touch', () => {
      const { w, left, right } = scene({}, { positions: box(0.999, 0.3) });
      const step = () =>
        stepSoftBodies(w, [left, right], dt, {
          surfaceContacts: { recovery: { pace: 0.15, correction: 0.1 } },
        });
      const hit = step().recovery!.overlaps[0]!;
      expect(hit.targetSpeed).toBeCloseTo(0.012, 12);
      for (const h of right.particles) setLinearVelocity(w, h, v(1, 0));
      const next = step().recovery!.overlaps[0]!;
      expect(next.normalImpulse).toBe(0);
      for (const h of right.particles) close(Array.from(getLinearVelocity(w, h)), v(1, 0));
      expect(step().recovery!.overlaps).toEqual([]);

      const c = scene({}, { positions: box(1, 0.3) });
      const touching = stepSoftBodies(c.w, [c.left, c.right], dt, recover);
      expect(touching.recovery!.overlaps).toEqual([]);
      expect(touching.deformableContacts!.length).toBeGreaterThan(0);
    });

    it('includes embedded and cluster shells, reports their wrench and respects cuts on TS and WASM', () => {
      const run = (advance: typeof stepSoftBodies) => {
        const { w, left, right } = scene();
        const c = addSoftCluster(right, ids);
        addSoftClusterMesh(c, { mode: 'direct', particles: ids, indices: surface.flat() });
        const skin = refineSoftSurface(left, 2);
        const step = () =>
          advance(w, [left, right], dt, {
            surfaceContacts: { skins: [skin], clusters: [c], recovery: { pace: 0.3 } },
          });
        const result = step(),
          hit = result.recovery!.overlaps[0]!;
        expect(hit.a.skin).toBe(0);
        expect(hit.b.cluster).toBe(0);
        expect(hit.b.mesh).toBe(0);
        expect(hit.targetSpeed).toBe(0.3);
        expect(hit.normalImpulse).toBeCloseTo(0.15 * ids.length, 10);
        const reaction = softClusterReaction(result, 0, v(0, 1));
        close(reaction.impulse, v(hit.normalImpulse, 0));
        close(
          reaction.angularImpulse,
          dims === 2 ? [hit.normalImpulse] : [0, 0, hit.normalImpulse]
        );
        tearSoftEdges(left, [0]);
        const torn = step().recovery!;
        expect(torn.overlaps).toHaveLength(0);
        expect(torn.skipped).toBeGreaterThan(0);
        return [result, checksum(w)];
      };
      const baseline = run(stepSoftBodies);
      expect(run(scalar)).toEqual(baseline);
      expect(run(simd)).toEqual(baseline);
    });

    it('filters entire overlap rows by host masks, sensors, self contact and live springs', () => {
      for (const collider of [
        { sensor: true },
        { collisionGroups: { membership: 0, filter: 0 } },
        { solverGroups: { membership: 0, filter: 0 } },
      ]) {
        const { w, left, right } = scene({ collider });
        expect(stepSoftBodies(w, [left, right], dt, recover).recovery!.overlaps).toEqual([]);
      }
      for (const selfContacts of [true, false]) {
        const w = world();
        const n = ids.length;
        const s = addSoftBody(w, {
          ...mesh,
          selfContacts,
          positions: [...box(0, 0.5), ...box(0.8, 0.3)],
          surface: [...surface, ...surface.map((f) => f.map((i) => i + n))],
          edges: [[1, n]],
        });
        const step = () => stepSoftBodies(w, [s], dt, recover).recovery!;
        expect(step().overlaps).toEqual([]);
        tearSoftEdges(s, [0]);
        const recovered = step();
        expect(recovered.shells).toBe(2);
        expect(recovered.overlaps.length).toBe(selfContacts ? 1 : 0);
      }
    });

    it('stands down for proper self-crossings on open facets and tracks inverted cells', () => {
      const positions =
        dims === 2
          ? [
              [-1, 0],
              [1, 0],
              [0, -1],
              [0, 1],
            ]
          : [
              [-1, 0, -1],
              [1, 0, -1],
              [0, 0, 1],
              [0, -1, 0],
              [0, 1, 0],
              [2, 0, 0],
            ];
      const indices = ids.slice(0, dims);
      const w = world();
      const s = addSoftBody(w, {
        ...mesh,
        positions,
        selfContacts: true,
        surface: [indices, indices.map((i) => i + dims)],
      });
      const a = stepSoftBodies(w, [s], dt, recover);
      expect(a.recovery!.selfCrossings).toBe(1);
      expect(a.recovery!.skipped).toBe(2);
      expect(a.deformableContacts).toEqual([]);
      const b = stepSoftBodies(w, [s], dt, {
        surfaceContacts: { recovery: { selfStandDown: false } },
      });
      expect(b.recovery!.selfCrossings).toBe(0);

      const simplex = [v(0, 0), v(1, 0), v(0, 1), v(0, 0, 1)].slice(0, dims + 1);
      const host = world();
      const cells = simplex.map((_, i) => i);
      const body = addSoftBody(host, {
        positions: [...simplex, ...simplex],
        selfContacts: true,
        cells: [cells, cells.map((i) => i + cells.length)],
      });
      setPosition(host, body.particles[1]!, v(-1, 0));
      const inverted = stepSoftBodies(host, [body], dt, recover).recovery!;
      expect(inverted.overlaps).toEqual([]);
      expect(inverted.invertedCells).toBe(1);
      expect(inverted.invertedPairs).toBeGreaterThan(0);
    });

    it('excludes concave and inconsistently wound boundaries', () => {
      for (const reverse of [true, false]) {
        const positions = box(0, 0.5);
        if (!reverse) positions[0] = v(0.1, 0.1, 0.1);
        const { w, left, right } = scene({
          positions,
          surface: surface.map((f, i) => (reverse && !i ? [...f].reverse() : f)),
        });
        const stats = stepSoftBodies(w, [left, right], dt, recover).recovery!;
        expect(stats.skipped).toBe(1);
        expect(stats.overlaps).toEqual([]);
      }
    });

    it('rejects invalid options before mutating the world', () => {
      const { w, left, right } = scene();
      const before = checksum(w);
      for (const value of [
        { pace: 0 },
        { pace: NaN },
        { correction: 1.01 },
        { correction: 0 },
        { correction: -1 },
        { selfStandDown: 1 },
        { unknown: true },
        null,
        1,
      ])
        expect(() =>
          stepSoftBodies(w, [left, right], dt, { surfaceContacts: { recovery: value as never } })
        ).toThrow();
      expect(() =>
        stepSoftBodies(w, [left, right], dt, {
          surfaceContacts: { deformable: false, recovery: true },
        })
      ).toThrow();
      expect(checksum(w)).toEqual(before);
    });
  });
}
