import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addSoftBody,
  addSoftCluster,
  addSoftClusterMesh,
  attachSoftParticle,
  checksum,
  createWorld,
  createWasmSoftStepper,
  getBodyType,
  getLinearVelocity,
  getPosition,
  isSoftClusterLive,
  removeSoftBody,
  removeSoftCluster,
  removeSoftClusterMesh,
  setLinearVelocity,
  setSoftClusterMeshEnabled,
  setSoftClusterPinned,
  setSoftClusterTarget,
  softClusterMeshes,
  softClusterReaction,
  softClusterState,
  stepSoftBodies,
  tearSoftEdges,
  updateSoftSkin,
} from '../src/index';

const dt = 1 / 240;
const wasm = createWasmSoftStepper({ simd: 'required' });
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const face = dims === 2 ? [1, 0] : [0, 1, 2];
  const base = dims === 2 ? [v(-2, 0), v(2, 0)] : [v(-2, 0, -1), v(0, 0, 2), v(2, 0, -1)];
  const world = () => createWorld({ dims, gravity: v(0, 0) });
  const ball = (w: ReturnType<typeof world>, speed: number, y = 0.25, x = 0) => {
    const h = addBody(w, {
      type: 'dynamic',
      mass: 1,
      position: v(x, y),
      linearVelocity: v(0, speed),
    });
    addCollider(w, h, {
      shape: dims === 2 ? { type: 'circle', radius: 0.25 } : { type: 'sphere', radius: 0.25 },
      density: 1,
      friction: 0,
      contributesMass: false,
    });
    return h;
  };
  describe(dims + 'D soft cluster', () => {
    it('reproduces the mass-weighted origins, local bindings and rigid targets from Rapier 0.21.0', () => {
      const w = world(),
        positions = [v(2, 3), v(4, 3), v(3, 3, 3), v(4, 5)];
      const body = addSoftBody(w, { positions, masses: [1, 2, 3, 4] });
      const ids = base.map((_, i) => i);
      const c = addSoftCluster(body, [...ids, 0]);
      const c2 = addSoftCluster(body, [0, 1]);
      expect(c.particles).toEqual(ids);
      expect(c.mass).toBe(dims === 2 ? 3 : 6);
      expect(c.origin[0]).toBeCloseTo(dims === 2 ? 10 / 3 : 19 / 6, 11);
      expect(c2.origin[0]).toBeCloseTo(10 / 3, 11);
      const direct = addSoftClusterMesh(c, { mode: 'direct', particles: ids, indices: face });
      const local = ids.flatMap((i) => positions[i]!.map((p, k) => p - c.origin[k]!));
      const near = addSoftClusterMesh(c, {
        mode: 'nearest',
        vertices: new Float32Array(local),
        indices: face,
        tolerance: 0.0001,
      });
      expect(updateSoftSkin(direct.skin).positions).toEqual(updateSoftSkin(near.skin).positions);
      expect(() =>
        addSoftClusterMesh(c, {
          mode: 'nearest',
          vertices: positions.slice(0, dims).flat(),
          indices: face,
        })
      ).toThrow();
      expect(() =>
        addSoftClusterMesh(c, { mode: 'direct', particles: [3, ...ids.slice(1)], indices: face })
      ).toThrow();
      expect(softClusterMeshes(c)).toHaveLength(2);
      setSoftClusterPinned(c, true);
      const target = v(5, 2, 1);
      setSoftClusterTarget(
        c,
        target,
        dims === 2 ? [Math.PI / 2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2]
      );
      stepSoftBodies(w, [body], dt);
      const reference =
        dims === 2
          ? [5, 0.66666662693, 5, 2.66666674614]
          : [
              5, 0.83333349228, -0.49999988079, 5, 2.83333349228, -0.49999988079, 5, 1.83333337307,
              2.5,
            ];
      const state = softClusterState(c);
      expect(state.pinned).toEqual(ids);
      for (const [k, x] of state.position.entries()) expect(x).toBeCloseTo(target[k]!, 10);
      for (const [i, x] of updateSoftSkin(near.skin).positions.entries())
        expect(Math.abs(x - reference[i]!)).toBeLessThan(3e-7);
      expect(softClusterState(c2).pinned).toEqual([0, 1]);
      setSoftClusterPinned(c, false);
      for (const h of body.particles) expect(getBodyType(w, h)).toBe('dynamic');
      expect(removeSoftCluster(c)).toBe(true);
      expect(removeSoftCluster(c)).toBe(false);
      expect(isSoftClusterLive(c)).toBe(false);
      expect(near.enabled).toBe(false);
      expect(isSoftClusterLive(c2)).toBe(true);
      expect(() => setSoftClusterMeshEnabled(direct, true)).toThrow();
      removeSoftBody(body);
      expect(isSoftClusterLive(c2)).toBe(false);
    });

    for (const mode of ['direct', 'nearest', 'cells'] as const)
      it(
        'transfers a centroid impact with ' +
          mode +
          ' binding and measures the native first-step difference',
        () => {
          const run = (advance: typeof stepSoftBodies, pinned: boolean) => {
            const w = world();
            const full = mode === 'cells';
            const pos = full ? [...base.map((p) => v(p[0]!, -1, p[2])), v(0, dims)] : base;
            const ids = pos.map((_, i) => i);
            const body = addSoftBody(w, {
              positions: [...pos, v(10, 10)],
              ...(full && { cells: [ids] }),
            });
            const c = addSoftCluster(body, ids);
            const binding =
              mode === 'direct'
                ? { mode, particles: ids, indices: face }
                : { mode, vertices: base.flat().map((x) => (full ? x / 4 : x)), indices: face };
            const m = addSoftClusterMesh(c, binding, { friction: 0 });
            expect(updateSoftSkin(m.skin).elementIds).toHaveLength(1);
            if (pinned) setSoftClusterPinned(c, true);
            const n = ids.length,
              h = ball(w, -(n + 1));
            const report = advance(w, [body], dt, { surfaceContacts: { clusters: [c] } });
            expect(report.surfaceContacts).toHaveLength(1);
            const hit = report.surfaceContacts![0]!;
            expect([hit.cluster, hit.mesh, hit.face, hit.skin]).toEqual([0, 0, 0, undefined]);
            expect(hit.nodes).toHaveLength(n);
            expect(hit.barycentric).toHaveLength(dims);
            for (const x of hit.weights) expect(x).toBeCloseTo(1 / n, 10);
            expect(hit.normalImpulse).toBeCloseTo(pinned ? n + 1 : n, 10);
            const reaction = softClusterReaction(report, 0, v(1, 0));
            expect(reaction.impulse[1]).toBeCloseTo(-hit.normalImpulse, 10);
            expect(reaction.angularImpulse.at(-1)).toBeCloseTo(hit.normalImpulse, 10);
            const vy = getLinearVelocity(w, h)[1]!;
            expect(vy).toBeCloseTo(pinned ? 0 : -1, 10);
            // Native 2D distributes the impulse over several steps. Compare
            // total free momentum as well as the first-frame velocity gap.
            if (dims === 2) {
              const reference = full
                ? {
                    free: -1.19254744053,
                    pinned: -0.47384560108,
                    hosts: [-0.93700224161, -0.93447089195, -0.93597942591],
                  }
                : {
                    free: -2.62120914459,
                    pinned: -2.60624313354,
                    hosts: [-0.19885767996, -0.17993305624],
                  };
              const error = Math.abs(vy - (pinned ? reference.pinned : reference.free));
              expect(error).toBeLessThan(full ? 0.48 : 2.61);
              if (!pinned) {
                const momentum = reference.free + reference.hosts.reduce((a, b) => a + b, 0);
                expect(vy + n * softClusterState(c).velocity[1]!).toBeCloseTo(momentum, 5);
              }
            } else {
              const nativeY = full
                ? pinned
                  ? 0.24971732497
                  : 0.24560719728
                : pinned
                  ? 0.24977385998
                  : 0.24566373229;
              expect(Math.abs(getPosition(w, h)[1]! - nativeY)).toBeLessThan(0.000283);
            }
            for (const i of ids)
              expect(getLinearVelocity(w, body.particles[i]!)[1]).toBeCloseTo(pinned ? 0 : -1, 10);
            expect(getLinearVelocity(w, body.particles[n]!)[1]).toBe(0);
            if (!pinned) expect(vy + n * softClusterState(c).velocity[1]!).toBeCloseTo(-n - 1, 10);
            return [report, checksum(w)];
          };
          for (const pinned of [true, false])
            expect(run(wasm, pinned)).toEqual(run(stepSoftBodies, pinned));
        }
      );

    it('keeps distinct mesh slots, filters and material overrides on one cluster', () => {
      const w = world();
      const s = addSoftBody(w, { positions: base, surface: [face], pinned: face });
      const c = addSoftCluster(s, face);
      const binding = { mode: 'direct' as const, particles: base.map((_, i) => i), indices: face };
      const filtered = addSoftClusterMesh(c, binding, {
        collisionGroups: { membership: 0, filter: 0 },
      });
      const disabled = addSoftClusterMesh(c, binding, { enabled: false });
      const opts = { surfaceContacts: { clusters: [c] } };
      const h = ball(w, 0);
      expect(stepSoftBodies(w, [s], dt, opts).surfaceContacts).toEqual([]);
      const ordinary = stepSoftBodies(w, [s], dt, {
        surfaceContacts: { ...opts.surfaceContacts, includeBoundary: true },
      });
      expect(ordinary.surfaceContacts).toHaveLength(1);
      expect(ordinary.surfaceContacts![0]!.cluster).toBeUndefined();
      setSoftClusterMeshEnabled(disabled, true);
      expect(stepSoftBodies(w, [s], dt, opts).surfaceContacts![0]!.mesh).toBe(1);
      expect(removeSoftClusterMesh(disabled)).toBe(true);
      expect(removeSoftClusterMesh(disabled)).toBe(false);
      const active = addSoftClusterMesh(c, binding, { restitution: 0.5 });
      expect(active.index).toBe(2);
      expect(softClusterMeshes(c)).toEqual([filtered, null, active]);
      setLinearVelocity(w, h, v(0, -3));
      const report = stepSoftBodies(w, [s], dt, opts);
      expect(report.surfaceContacts).toHaveLength(1);
      expect(report.surfaceContacts![0]!.mesh).toBe(2);
      expect(getLinearVelocity(w, h)[1]).toBeCloseTo(1.5, 10);
      tearSoftEdges(s, [0]);
      expect(updateSoftSkin(active.skin).indices).toHaveLength(0);
    });

    it('combines distinct stand-offs across clusters, including same-body self contact', () => {
      for (const same of [false, true]) {
        const w = world();
        const tip = [v(0, 0.1), v(0.5, 1), v(-0.5, 1, 0.5)].slice(0, dims);
        const a = addSoftBody(w, { positions: same ? [...base, ...tip] : base });
        const b = same ? a : addSoftBody(w, { positions: tip });
        const ids = base.map((_, i) => i);
        const upper = ids.map((i) => i + (same ? dims : 0));
        const ca = addSoftCluster(a, ids);
        const cb = addSoftCluster(b, upper);
        addSoftClusterMesh(
          ca,
          { mode: 'direct', particles: ids, indices: face },
          { radius: 0.03, selfContacts: true }
        );
        addSoftClusterMesh(
          cb,
          { mode: 'direct', particles: upper, indices: face },
          { radius: 0.07, selfContacts: true }
        );
        const h = b.particles[upper[0]!]!;
        setLinearVelocity(w, h, v(0, -3));
        const r = stepSoftBodies(w, same ? [a] : [a, b], dt, {
          surfaceContacts: { clusters: [cb, ca], deformable: true },
        });
        expect(r.deformableContacts).toHaveLength(1);
        const p = r.deformableContacts![0]!;
        expect(p.normalImpulse).toBeCloseTo((3 * dims) / (dims + 1), 10);
        expect(p.fraction).toBe(0);
        expect(p.depth).toBe(0);
        expect(softClusterReaction(r, 0, v(0, 0)).impulse[1]).toBeCloseTo(p.normalImpulse, 10);
        expect(softClusterReaction(r, 1, v(0, 0)).impulse[1]).toBeCloseTo(-p.normalImpulse, 10);
      }
    });

    it('validates ownership, attachments, member cells and settings before changing state', () => {
      const w = world();
      const s = addSoftBody(w, { positions: [...base, v(0, 2)], cells: [[...face, dims]] });
      const c = addSoftCluster(s, face);
      const d = addSoftCluster(s, [...face, dims]);
      const h = addBody(w, { type: 'static', position: v(0, 0) });
      attachSoftParticle(s, face.at(-1)!, h);
      const before = checksum(w);
      expect(() => setSoftClusterPinned(c, true)).toThrow();
      expect(() => setSoftClusterTarget(c, v(0, 1))).toThrow();
      expect(() => addSoftCluster(s, [0, 19])).toThrow();
      expect(() => addSoftCluster(s, [])).toThrow();
      expect(() => addSoftClusterMesh(c, { vertices: base.flat(), indices: face })).toThrow();
      const binding = { mode: 'direct' as const, particles: face, indices: face };
      for (const settings of [
        { radius: -1 },
        { selfContacts: 1 },
        { enabled: null },
        { restitution: 2 },
        { solverGroups: { filter: 0, membership: -1 } },
      ])
        expect(() => addSoftClusterMesh(c, binding, settings as never)).toThrow();
      expect(softClusterMeshes(c)).toEqual([]);
      for (const clusters of [[c, c], [{ ...c }], [d]])
        expect(() =>
          stepSoftBodies(w, clusters[0] === d ? [] : [s], dt, { surfaceContacts: { clusters } })
        ).toThrow();
      expect(checksum(w)).toBe(before);
    });
  });
}

it('removes arbitrary cluster panels spanning a torn structural edge', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  });
  const c = addSoftCluster(s, [0, 1, 2]);
  const m = addSoftClusterMesh(c, { mode: 'direct', particles: [0, 1, 2], indices: [0, 1, 2] });
  expect(updateSoftSkin(m.skin).indices).toHaveLength(3);
  tearSoftEdges(s, [0]);
  expect(updateSoftSkin(m.skin).indices).toHaveLength(0);
});

it('uses a moving cluster mesh to sweep through an initially separated ball', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const s = addSoftBody(w, {
    positions: [
      [-1, 0],
      [1, 0],
      [0, -3],
    ],
  });
  const c = addSoftCluster(s, [0, 1]);
  addSoftClusterMesh(c, { mode: 'direct', particles: [0, 1], indices: [0, 1] });
  const h = addBody(w, { type: 'dynamic', position: [0, 1], mass: 1 });
  addCollider(w, h, {
    density: 1,
    contributesMass: false,
    shape: { type: 'circle', radius: 0.25 },
  });
  setSoftClusterPinned(c, true);
  setSoftClusterTarget(c, [0, 2]);
  const hit = stepSoftBodies(w, [s], 1 / 30, { surfaceContacts: { clusters: [c] } })
    .surfaceContacts![0]!;
  expect(hit.fraction).toBeCloseTo(0.375, 10);
  expect(hit.normalImpulse).toBeCloseTo(37.5, 10);
  expect(getPosition(w, h)[1]).toBeCloseTo(2.25, 10);
  expect(getPosition(w, s.particles[2]!)[1]).toBe(-3);
});

it('propagates local Float32 rounding intervals and rejects a doubly selected mesh', () => {
  const w = createWorld({ dims: 2, gravity: [0, 0] });
  const b = addSoftBody(w, {
    positions: [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
    cells: [[0, 1, 2]],
  });
  const c = addSoftCluster(b, [0, 1, 2]);
  const mesh = addSoftClusterMesh(c, {
    vertices: new Float32Array([-1 / 3, -1 / 3, 2 / 3, -1 / 3]),
    indices: [0, 1],
  });
  expect(updateSoftSkin(mesh.skin).positions).toEqual(new Float32Array([0, 0, 1, 0]));
  expect(() =>
    stepSoftBodies(w, [b], dt, { surfaceContacts: { skins: [mesh.skin], clusters: [c] } })
  ).toThrow();
});
