import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  getAngularVelocity,
  isSleeping,
  step,
  setAxisLocks,
  setBodySolverOptions,
  setColliderEnabled,
  setSensor,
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
  const shape =
    dims === 2
      ? { type: 'rectangle' as const, halfExtents: v(0.5, 0.5) }
      : { type: 'box' as const, halfExtents: v(0.5, 0.5, 0.5) };
  const inertia = (i: number) => (dims === 2 ? [i] : [i, i, i]);
  const rigidBox = (type: 'dynamic' | 'static' | 'kinematic-velocity' = 'dynamic', y = 0) => {
    const w = world();
    const s = addSoftBody(w, { ...mesh, positions: box(0.8, 0.3) });
    const h = addBody(w, {
      type,
      position: v(0, -y),
      mass: ids.length,
      inertia: inertia(0.5),
      linearVelocity: v(type === 'kinematic-velocity' ? 0.25 : 0, 0),
    });
    const c = addCollider(w, h, { shape, density: 1, offset: v(0, y), contributesMass: false });
    return { w, s, h, c };
  };
  describe(dims + 'D soft against rigid volume recovery', () => {
    it('reacts to free, moving and immovable boxes from the Rapier probe', () => {
      for (const type of ['dynamic', 'static', 'kinematic-velocity'] as const) {
        const { w, s, h, c } = rigidBox(type);
        const r = stepSoftBodies(w, [s], dt, { ...recover, iterations: 1 });
        expect(r.surfaceContacts).toEqual([]);
        expect(r.recovery!.rigidOverlaps).toHaveLength(1);
        const hit = r.recovery!.rigidOverlaps[0]!;
        expect(hit.rigidBody).toBe(h);
        expect(hit.collider).toBe(c);
        expect(hit.measure).toBeCloseTo(0.2 * 0.6 ** (dims - 1), 12);
        close(hit.point, v(0.4, 0));
        close(hit.normal, v(-1, 0));
        const speed = type === 'dynamic' ? 0.25 : type === 'static' ? 0.5 : 0.75;
        expect(hit.normalImpulse).toBeCloseTo(ids.length * speed, 12);
        close(hit.impulse, v(-ids.length * speed, 0));
        close(hit.angularImpulse, inertia(0));
        close(Array.from(getLinearVelocity(w, h)), v(speed - 0.5, 0));
        for (const u of softState(s).velocities) close(u, v(speed, 0));
      }
    });

    it('preserves angular and linear momentum about an offset center and honors rigid axis locks', () => {
      const run = (advance: typeof stepSoftBodies, locked: boolean) => {
        const { w, s, h } = rigidBox('dynamic', 0.4);
        setAxisLocks(w, h, { rotation: locked });
        setBodySolverOptions(w, h, { additionalPgsIterations: 2 });
        const c = addSoftCluster(s, ids);
        addSoftClusterMesh(c, { mode: 'direct', particles: ids, indices: surface.flat() });
        const report = advance(w, [s], dt, {
          iterations: 1,
          surfaceContacts: { clusters: [c], recovery: true },
        });
        expect(report.iterations).toBe(3);
        const hit = report.recovery!.rigidOverlaps[0]!;
        const j = 0.5 / (2 / ids.length + (locked ? 0 : 0.4 ** 2 / 0.5));
        const spin = locked ? 0 : (0.4 * j) / 0.5;
        const z = dims === 2 ? 0 : 2;
        expect(hit.normalImpulse).toBeCloseTo(j, 10);
        expect(hit.angularImpulse[z]).toBeCloseTo(0.4 * j, 10);
        expect(getAngularVelocity(w, h)[z]).toBeCloseTo(spin, 10);
        const vRigid = getLinearVelocity(w, h)[0]!;
        expect(vRigid).toBeCloseTo(-j / ids.length, 10);
        const soft = softState(s);
        const total = soft.velocities.reduce((sum, u) => sum + u[0]!, 0);
        expect(total + ids.length * vRigid).toBeCloseTo(0, 10);
        const reaction = softClusterReaction(report, 0, v(0, -0.4));
        close(reaction.impulse, v(j, 0));
        expect(reaction.angularImpulse[z]).toBeCloseTo(-0.4 * j, 10);
        if (!locked) {
          const orbital = soft.positions.reduce(
            (sum, p, i) =>
              sum + p[0]! * soft.velocities[i]![1]! - (p[1]! + 0.4) * soft.velocities[i]![0]!,
            0
          );
          expect(orbital + 0.5 * spin).toBeCloseTo(0, 10);
        }
        return [report, checksum(w)];
      };
      for (const lock of [false, true]) {
        const expected = run(stepSoftBodies, lock);
        expect(run(scalar, lock)).toEqual(expected);
        expect(run(simd, lock)).toEqual(expected);
      }
    });

    it('applies one-way moving and stationary dominance without changing the dominant body', () => {
      for (const motion of ['moving', 'stationary'] as const) {
        const { w, s, h } = rigidBox();
        setBodySolverOptions(w, h, { dominanceGroup: 1, dominanceMotion: motion });
        setLinearVelocity(w, h, v(0.25, 0));
        const hit = stepSoftBodies(w, [s], dt, recover).recovery!.rigidOverlaps[0]!;
        const speed = motion === 'moving' ? 0.75 : 0.5;
        expect(hit.normalImpulse).toBeCloseTo(speed * ids.length, 11);
        close(Array.from(getLinearVelocity(w, h)), v(0.25, 0));
        for (const u of softState(s).velocities) close(u, v(speed, 0));
      }
      const { w, s, h } = rigidBox();
      setBodySolverOptions(w, h, { dominanceGroup: -1 });
      stepSoftBodies(w, [s], dt, recover);
      for (const u of softState(s).velocities) close(u, v(0, 0));
      close(Array.from(getLinearVelocity(w, h)), v(-0.5, 0));
    });

    it('handles rotating and translated convex hulls on pinned shells with an interior rigid volume', () => {
      const w = world();
      const s = addSoftBody(w, { ...mesh, positions: box(0, 0.5), pinned: ids });
      const angle = 0.21;
      const h = addBody(w, {
        type: 'dynamic',
        mass: 1,
        inertia: inertia(0.5),
        position: v(0.2, -0.1),
        angularVelocity: dims === 2 ? [1] : [0, 0, 1],
      });
      const local = box(0, 0.1, 0.1);
      const c = addCollider(w, h, {
        shape:
          dims === 2
            ? { type: 'polygon', vertices: local }
            : { type: 'convexPolyhedron', vertices: local },
        rotation: dims === 2 ? [angle] : [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
        offset: v(0, 0.1),
        density: 1,
        contributesMass: false,
      });
      const hit = stepSoftBodies(w, [s], dt, recover).recovery!.rigidOverlaps[0]!;
      expect(hit.collider).toBe(c);
      expect(hit.measure).toBeCloseTo(0.2 ** dims, 12);
      close(hit.normal, v(1, 0));
      close(hit.point, v(0.2, 0));
      const j = 0.6 / (1 + 0.1 ** 2 / 0.5);
      expect(hit.normalImpulse).toBeCloseTo(j, 11);
      close(Array.from(getLinearVelocity(w, h)), v(j, 0));
      expect(getAngularVelocity(w, h)[dims === 2 ? 0 : 2]).toBeCloseTo(1 - (0.1 * j) / 0.5, 11);
    });

    function ballCut(lower: number[], upper = v(1, 1, 1), radius = 0.5) {
      const w = world();
      const h = addBody(w, { type: 'static' });
      addCollider(w, h, {
        density: 1,
        shape: dims === 2 ? { type: 'circle', radius } : { type: 'sphere', radius },
      });
      const positions = vertices.map((p) => p.map((u, i) => (u < 0 ? lower[i]! : upper[i]!)));
      const s = addSoftBody(w, { ...mesh, positions });
      return stepSoftBodies(w, [s], dt, recover).recovery!.rigidOverlaps;
    }

    it('matches exact circular segments, spherical caps and shallow grazing cuts', () => {
      for (const h of [0.2, 1e-6]) {
        const hit = ballCut(v(0.5 - h, -0.5, -0.5))[0]!;
        const rho = Math.sqrt(h * (1 - h));
        const t = Math.acos(1 - 2 * h);
        const measure =
          dims === 2 ? 0.25 * (t - Math.sin(t) * Math.cos(t)) : Math.PI * h * h * (0.5 - h / 3);
        const moment = dims === 2 ? (2 * rho ** 3) / 3 : (Math.PI * rho ** 4) / 4;
        expect(hit.measure / measure).toBeCloseTo(1, 8);
        expect(hit.depth).toBeCloseTo(measure / (dims === 2 ? 2 * rho : Math.PI * rho * rho), 11);
        expect(hit.point[0]!).toBeGreaterThan(0.5 - h);
        expect(hit.point[0]!).toBeLessThan(0.5);
        close(hit.point, v(moment / measure, 0));
        close(hit.normal, v(-1, 0));
      }
    });

    it('matches independent quadrature for oblique ball reactions and rejects missed corners', () => {
      // Integrate over x >= .15, y >= .1, z >= .12 inside a ball of radius .5.
      const lower = v(0.15, 0.1, 0.12);
      const hit = ballCut(lower)[0]!;
      expect(hit.measure).toBeCloseTo(dims === 2 ? 0.08782560151767879 : 0.014608919004389069, 12);
      close(
        hit.point,
        dims === 2
          ? [0.2842207847791911, 0.24769925293539638]
          : [0.2557406262068398, 0.21827059010306954, 0.23302845208020612]
      );
      // A translation of the whole shell changes the measure by g.dx.
      const shifted = (k: number, dx: number) =>
        ballCut(lower.map((p, i) => (i === k ? p + dx : p)))[0]!.measure;
      const gradient = lower.map((_, i) => (shifted(i, 1e-5) - shifted(i, -1e-5)) / 2e-5);
      close(
        hit.normal,
        gradient.map((u) => u / Math.hypot(...gradient))
      );
      expect(hit.depth).toBeCloseTo(hit.measure / Math.hypot(...gradient), 9);
      expect(ballCut(v(0.4, 0.4, 0.4))).toEqual([]);
      const contained = ballCut(v(-1, -1, -1))[0]!;
      expect(contained.measure).toBeCloseTo(dims === 2 ? Math.PI / 4 : Math.PI / 6, 12);
      close(contained.point, v(0, 0));
      const immersed = ballCut(v(800000, 0), v(800001, 1, 1), 1000000)[0]!;
      expect(immersed.measure).toBeCloseTo(1, 12);
      close(immersed.point, v(800000.5, 0.5, 0.5));
      const orthant = ballCut(v(0, 0))[0]!;
      expect(orthant.measure).toBeCloseTo(contained.measure / ids.length, 12);
      const q = dims === 2 ? 2 / (3 * Math.PI) : 3 / 16;
      close(orthant.point, v(q, q, q));
    });

    it('wakes a sleeping rigid volume with no boundary crossings and couples its island', () => {
      const w = world();
      const h = addBody(w, { type: 'dynamic', mass: 1, position: v(0.2, 0) });
      const anchor = addBody(w, { type: 'dynamic', mass: 1, position: v(0.3, 0) });
      addCollider(w, h, {
        density: 1,
        contributesMass: false,
        shape: dims === 2 ? { type: 'circle', radius: 0.1 } : { type: 'sphere', radius: 0.1 },
      });
      addJoint(w, { type: 'fixed', bodyA: h, bodyB: anchor, anchorA: v(0.2, 0) });
      setBodySolverOptions(w, anchor, { additionalPgsIterations: 40 });
      for (let i = 0; i < 20; i++) step(w, 1 / 30);
      expect(isSleeping(w, h)).toBe(true);
      expect(isSleeping(w, anchor)).toBe(true);
      const s = addSoftBody(w, { ...mesh, positions: box(0, 0.5), pinned: ids });
      const report = stepSoftBodies(w, [s], dt, { ...recover, iterations: 1 });
      expect(report.iterations).toBe(41);
      expect(report.surfaceContacts).toEqual([]);
      expect(report.recovery!.rigidOverlaps[0]!.normalImpulse).toBeCloseTo(1, 9);
      for (const handle of [h, anchor]) {
        expect(isSleeping(w, handle)).toBe(false);
        close(Array.from(getLinearVelocity(w, handle)), v(0.5, 0));
      }
    });

    it('integrates the multi-face ball overlap of the reference box', () => {
      const hit = ballCut(v(0.3, -0.3, -0.3), v(1.3, 0.3, 0.3))[0]!;
      expect(hit.measure).toBeCloseTo(dims === 2 ? 0.1008752771983211 : 0.048096620658988926, 11);
      close(hit.normal, v(-1, 0));
      close(hit.point, v(dims === 2 ? 0.3866160379745563 : 0.37440997144552063, 0));
      expect(hit.normalImpulse).toBeCloseTo(0.5 * ids.length, 10);
    });

    it('clips a partial half-space and gives a fully submerged shell an outward velocity', () => {
      for (const x of [0.8, -2]) {
        const w = world();
        const s = addSoftBody(w, { ...mesh, positions: box(x, 0.3) });
        const h = addBody(w, { type: 'static', position: v(0.5, 0) });
        addCollider(w, h, {
          density: 1,
          shape:
            dims === 2
              ? { type: 'halfSpace2d', normal: v(1, 0) }
              : { type: 'halfSpace', normal: v(1, 0) },
        });
        const r = stepSoftBodies(w, [s], dt, recover);
        expect(r.surfaceContacts).toEqual([]);
        const hit = r.recovery!.rigidOverlaps[0]!;
        close(hit.normal, v(-1, 0));
        close(hit.point, v(x < 0 ? x : 0.4, 0));
        expect(hit.measure).toBeCloseTo((x < 0 ? 1 : 0.2) * 0.6 ** (dims - 1), 12);
        expect(hit.depth).toBeCloseTo(1 - x, 12);
        for (const u of softState(s).velocities) close(u, v(0.5, 0));
      }
    });

    it('respects host and rigid filters, group overrides, excluding joints and the rigid switch', () => {
      const { w, s, h, c } = rigidBox();
      const step = () => stepSoftBodies(w, [s], dt, recover).recovery!.rigidOverlaps;
      setSensor(w, c, true);
      expect(step()).toEqual([]);
      setSensor(w, c, false);
      setColliderEnabled(w, c, false);
      expect(step()).toEqual([]);
      setColliderEnabled(w, c, true);
      for (const key of ['solverGroups', 'collisionGroups']) {
        const options = {
          surfaceContacts: { recovery: true, [key]: { membership: 0, filter: 0 } },
        };
        expect(stepSoftBodies(w, [s], dt, options).recovery!.rigidOverlaps).toEqual([]);
      }
      addJoint(w, {
        type: 'fixed',
        bodyA: h,
        bodyB: s.particles[0]!,
        anchorA: v(0, 0),
        collideConnected: false,
      });
      expect(step()).toEqual([]);
      const b = rigidBox();
      const legacy = stepSoftBodies(b.w, [b.s], dt, {
        surfaceContacts: { recovery: { rigid: false } },
      });
      expect(legacy.recovery!.rigidOverlaps).toEqual([]);
      expect(legacy.surfaceContacts!.length).toBeGreaterThan(0);
      expect(() =>
        stepSoftBodies(w, [s], dt, { surfaceContacts: { recovery: { rigid: 1 as never } } })
      ).toThrow();
    });
  });
}
