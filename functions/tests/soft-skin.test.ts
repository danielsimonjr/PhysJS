import { describe, expect, it } from 'bun:test';
import {
  addSoftBody,
  applySoftSkinForce,
  applySoftSkinImpulse,
  bindSoftSkin,
  checksum,
  createWorld,
  getLinearVelocity,
  getPosition,
  projectSoftSkin,
  raycastSoftSkin,
  refineSoftSurface,
  removeSoftBody,
  sampleSoftSkin,
  setLinearVelocity,
  setPosition,
  setSoftPinned,
  softCloth,
  softGrid,
  softRope,
  softSkinVertex,
  stepSoftBodies,
  tearSoftEdges,
  updateSoftSkin,
} from '../src/index';

function close(a: ArrayLike<number>, b: ArrayLike<number>, tol = 1e-12) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(Math.abs(a[i]! - b[i]!)).toBeLessThanOrEqual(tol);
}

// Captured outside the workspace with the 0.21.0 distributions. See SOFT_SKINS.md.
const affine = [
  [
    2.174999952316284, 1.1200000047683716, 2.924999952316284, 1.1200000047683716, 2.299999952316284,
    1.7200000286102295,
  ],
  [
    2.18999981880188, 1.125, 0.5799999833106995, 2.93999981880188, 1.125, 0.5800000429153442,
    2.31499981880188, 1.725000023841858, 0.5799999833106995, 2.2649998664855957, 1.1499998569488525,
    0.9800000190734863,
  ],
];
const frame60 = [
  [
    0.3507802486419678, -0.00007581710815429688, 0.00025138258934020996, 0.3499945402145386,
    -0.3491620421409607, -0.000018328428268432617, 0.0013667792081832886, -0.35008859634399414,
  ],
  [
    0.34978124499320984, -0.000025212764739990234, -0.000026464462280273438, 0, 0.34999245405197144,
    0, -0.34978124499320984, -0.000025212764739990234, 0.000026494264602661133,
    -7.450580596923828e-9, -0.3500428795814514, 2.2351741790771484e-8, -0.0002187788486480713,
    -0.000025212764739990234, 0.34997355937957764, 0.00021877139806747437, -0.00002520531415939331,
    -0.34997352957725525,
  ],
];

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const positions = [v(0, 0), v(1, 0), v(0, 1), v(0, 0, 1)].slice(0, dims + 1);
  const nodes = positions.map((_, i) => i);
  const indices = dims === 2 ? [0, 1, 1, 2, 2, 0] : [1, 2, 3, 0, 3, 2, 0, 1, 3, 0, 2, 1];
  const inner = positions.map((p) => p.map((x) => 0.1 + 0.5 * x));
  const transform = (p: number[]) =>
    v(
      2 + 1.5 * p[0]! + 0.25 * p[1]! + 0.15 * (p[2] ?? 0),
      1 + 1.2 * p[1]! + 0.05 * (p[2] ?? 0),
      0.5 + 0.8 * (p[2] ?? 0)
    );
  function simplex() {
    const world = createWorld({ dims, gravity: v(0, 0) });
    const body = addSoftBody(world, {
      positions,
      cells: [nodes],
      masses: nodes.map((i) => i + 1),
      material: { edgeHertz: 0, volumeHertz: 0 },
    });
    const skin = bindSoftSkin(body, { vertices: inner.flat(), indices });
    return { body, world, skin };
  }
  const moment = (a: readonly number[], b: readonly number[]) => [
    a[1]! * (b[2] ?? 0) - (a[2] ?? 0) * b[1]!,
    (a[2] ?? 0) * b[0]! - a[0]! * (b[2] ?? 0),
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];

  describe(dims + 'D deformable skin', () => {
    it('tracks live affine motion, including native skin ray and nearest-point measurements', () => {
      const { body, world, skin } = simplex();
      const initial = updateSoftSkin(skin);
      expect(initial.closed).toBe(true);
      expect(initial.positions).toBeInstanceOf(Float32Array);
      expect(initial.indices).toEqual(new Uint32Array(indices));
      for (const [i, h] of body.particles.entries()) {
        setSoftPinned(body, i, true);
        setPosition(world, h, transform(positions[i]!));
      }
      // Query before uploading the next frame, and without stepping the world.
      const origin = v(2.41, 0, 0.66);
      const hit = raycastSoftSkin(skin, origin, v(0, 5))!;
      expect(hit.distance).toBeCloseTo(dims === 2 ? 1.119999885559082 : 1.1299998760223389, 6);
      close(
        hit.normal,
        dims === 2
          ? [-1.49e-8, -1.0000001192092896]
          : [-1.86e-8, -0.9980526566505432, 0.0623779259622097],
        4e-7
      );
      close(hit.point, v(2.41, dims === 2 ? 1.12 : 1.13, 0.66));
      expect(raycastSoftSkin(skin, origin, v(0, 1), 1)).toBeUndefined();
      const nearest = projectSoftSkin(skin, origin)!;
      close(
        nearest.point,
        dims === 2
          ? [2.4100000858306885, 1.1200000047683716]
          : [2.4100000858306885, 1.1256030797958374, 0.5896502137184143],
        4.2e-7
      );
      expect(nearest.inside).toBe(false);
      const inside = v(2.41, 1.3, 0.66);
      expect(projectSoftSkin(skin, inside)!.inside).toBe(true);
      expect(raycastSoftSkin(skin, inside, v(0, -1))!.distance).toBeGreaterThan(0);
      const now = updateSoftSkin(skin);
      expect(now.positions).toBe(initial.positions);
      close(now.positions, affine[dims - 2]!, 2.4e-7);
      inner.forEach((p, i) => close(softSkinVertex(skin, i).point, transform(p)));
      close(projectSoftSkin(skin, v(0, -1, -2))!.point, transform(inner[0]!));
    });

    it('reproduces a hanging native cage with a separate, finer query mesh', () => {
      const world = createWorld({ dims, gravity: v(0, -10) });
      const body = addSoftBody(world, {
        ...softGrid(v(0, 0), v(0.5, 0.5, 0.5), v(2, 2, 2)),
        particleRadius: 0,
        pinned: dims === 2 ? [1, 3] : [2, 3, 6, 7],
      });
      const vertices =
        dims === 2
          ? [0.35, 0, 0, 0.35, -0.35, 0, 0, -0.35]
          : [0.35, 0, 0, 0, 0.35, 0, -0.35, 0, 0, 0, -0.35, 0, 0, 0, 0.35, 0, 0, -0.35];
      const faces =
        dims === 2
          ? [0, 1, 1, 2, 2, 3, 3, 0]
          : [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5];
      const skin = bindSoftSkin(body, {
        vertices: new Float32Array(vertices),
        indices: new Uint32Array(faces),
      });
      for (let i = 0; i < 60; i++) stepSoftBodies(world, [body], 1 / 120, { iterations: 1 });
      const buffers = updateSoftSkin(skin);
      close(buffers.positions, frame60[dims - 2]!, 1e-7);
      expect(buffers.closed).toBe(true);
      expect(projectSoftSkin(skin, v(0, 0))!.inside).toBe(true);
    });

    for (const impulse of [false, true])
      it(
        'preserves linear momentum, moment and virtual work for a point ' +
          (impulse ? 'impulse' : 'force'),
        () => {
          const { world, body, skin } = simplex();
          body.particles.forEach((h, i) => {
            setPosition(world, h, transform(positions[i]!));
            setLinearVelocity(world, h, v(i * 0.1, i * 0.3, -i * 0.2));
          });
          const hit = raycastSoftSkin(skin, v(2.41, 0, 0.66), v(0, 1))!;
          const before = body.particles.map((h) => getLinearVelocity(world, h));
          const x = body.particles.map((h) => getPosition(world, h));
          const load = v(3, -2, 4);
          const dt = impulse ? 1 : 1 / 120;
          const report = (impulse ? applySoftSkinImpulse : applySoftSkinForce)(hit, load);
          close(report.mobile, load);
          close(report.pinned, v(0, 0));
          if (!impulse) stepSoftBodies(world, [body], dt);
          const sum = v(0, 0),
            torque = [0, 0, 0];
          let work = 0;
          body.particles.forEach((h, i) => {
            const share = getLinearVelocity(world, h).map(
              (a, k) => ((a - before[i]![k]!) * body.masses[i]!) / dt
            );
            share.forEach((q, k) => {
              sum[k]! += q;
              work += q * before[i]![k]!;
            });
            moment(x[i]!, share).forEach((q, k) => (torque[k]! += q));
          });
          close(sum, load);
          close(torque, moment(hit.point, load));
          expect(work).toBeCloseTo(
            load.reduce((a, x, k) => a + x * hit.velocity[k]!, 0),
            11
          );
        }
      );

    it('reports reactions on pinned support and rejects loads with any stale receiver', () => {
      const { world, body, skin } = simplex();
      setSoftPinned(body, 0, true);
      const p = softSkinVertex(skin, 0),
        force = v(5, 1, 2);
      const r = applySoftSkinImpulse(p, force);
      close(
        r.pinned,
        force.map((q) => q * (1 - 0.1 * dims))
      );
      close(
        r.mobile,
        force.map((q) => q * 0.1 * dims)
      );
      close(getLinearVelocity(world, body.particles[0]!), v(0, 0));
      const old = checksum(world);
      expect(() => applySoftSkinForce(p, [NaN, 0])).toThrow();
      expect(checksum(world)).toEqual(old);
      tearSoftEdges(body, [0]);
      expect(() => applySoftSkinImpulse(p, force)).toThrow();
      expect(updateSoftSkin(skin).indices.length).toBe(0);
      expect(projectSoftSkin(skin, v(0, 0))).toBeUndefined();
      expect(raycastSoftSkin(skin, v(0, 0), v(1, 0))).toBeUndefined();
      expect(() => softSkinVertex(skin, 0)).toThrow();
      removeSoftBody(body);
      expect(() => updateSoftSkin(skin)).toThrow();
    });

    it('refines conforming faces with welded seams and stable indices', () => {
      const { world, body } = simplex();
      const skin = refineSoftSurface(body, 8);
      const { indices: faces, positions: p, normals, velocities, closed } = updateSoftSkin(skin);
      expect(closed).toBe(true);
      expect(skin.vertices.length).toBe(dims === 2 ? 24 : 130);
      expect(faces.length).toBe(dims === 2 ? 48 : 768);
      for (let i = 0; i < normals.length; i += dims)
        expect(Math.hypot(...normals.subarray(i, i + dims))).toBeCloseTo(1, 6);
      body.particles.forEach((h, i) => setLinearVelocity(world, h, positions[i]!));
      const b = updateSoftSkin(skin);
      expect(b.velocities).toBe(velocities);
      close(b.velocities, p, 2e-7);
      const rebound = bindSoftSkin(body, { vertices: p, indices: faces });
      close(updateSoftSkin(rebound).positions, p);
      expect(updateSoftSkin(rebound).indices).toEqual(faces);
    });

    it('clips element support through interior cells, independently of supported vertices', () => {
      const world = createWorld({ dims });
      const body = addSoftBody(world, {
        ...softGrid(v(0, 0), v(2, 1, 1), v(5, 2, 2)),
        particleRadius: 0,
      });
      const mesh =
        dims === 2
          ? [v(-1.8, 0), v(1.8, 0), v(-1.9, 0.2), v(1.9, 0.2)]
          : [
              v(-1.8, 0, 0.1),
              v(1.8, 0, 0.1),
              v(-1.9, 0.2, 0.2),
              v(1.9, 0.2, 0.2),
              v(-1.8, -0.2, -0.1),
              v(1.8, -0.2, -0.1),
            ];
      const faces = dims === 2 ? [0, 1, 0, 2, 1, 3] : [0, 1, 2, 0, 2, 4, 1, 3, 5];
      const skin = bindSoftSkin(body, { vertices: mesh.flat(), indices: faces });
      const initial = updateSoftSkin(skin);
      expect(initial.elementIds).toEqual(new Uint32Array([0, 1, 2]));
      // Break all edges in the middle cross-section. The two endcaps survive.
      const ids = body.edges.flatMap((e, i) =>
        body.rest[e.a]![0] === 0 && body.rest[e.b]![0] === 0 ? [i] : []
      );
      tearSoftEdges(body, ids);
      const after = updateSoftSkin(skin);
      expect(after.elementIds).toEqual(new Uint32Array([1, 2]));
      expect(after.activeVertices.every(Boolean)).toBe(true);
      expect(after.indices).toEqual(new Uint32Array(faces.slice(dims)));
      expect(after.positions).toBe(initial.positions);
      expect(() => bindSoftSkin(body, { vertices: mesh.flat(), indices: faces })).toThrow();
    });
  });
}

describe('surface and direct skin binding', () => {
  it('supports reordered direct IDs and nearest-particle matching on open cloth', () => {
    const w = createWorld({ dims: 3 });
    const s = addSoftBody(w, softCloth([0, 0, 0], [1, 0, 0], [0, 1, 0], 2, 2));
    const indices = [0, 1, 2, 0, 2, 3];
    const direct = bindSoftSkin(s, { mode: 'direct', particles: [0, 2, 3, 1], indices });
    const nearest = bindSoftSkin(s, {
      mode: 'nearest',
      vertices: [0, 0, 1e-7, 1, 0, 0, 1, 1, 0, 0, 1, 0],
      indices,
    });
    const p = [0, 0, 1];
    setPosition(w, s.particles[3]!, p);
    close(updateSoftSkin(nearest).positions, updateSoftSkin(direct).positions);
    close(softSkinVertex(nearest, 2).point, p);
    expect(projectSoftSkin(direct, [0.1, 1, 1])!.inside).toBe(false);
    expect(() =>
      bindSoftSkin(s, {
        mode: 'nearest',
        vertices: [0, 0, 0.01, 1, 0, 0, 1, 1, 0, 0, 1, 0],
        indices,
      })
    ).toThrow();
    const original = refineSoftSurface(s, 2);
    const tear = s.edges.findIndex((e) => e.a === 0 && e.b === 2);
    tearSoftEdges(s, [tear]);
    expect(updateSoftSkin(original).elementIds.length).toBe(4);
    expect(updateSoftSkin(direct).elementIds).toEqual(new Uint32Array([1]));
  });

  it('retains a shared facet supported by either active cell', () => {
    const world = createWorld({ dims: 2 });
    const body = addSoftBody(world, { ...softGrid([0, 0], [1, 1], [2, 2]), particleRadius: 0 });
    const skin = bindSoftSkin(body, { vertices: [-0.5, -0.5, 0.5, 0.5], indices: [0, 1] });
    tearSoftEdges(body, [0]);
    expect(updateSoftSkin(skin).indices.length).toBe(2);
    expect(raycastSoftSkin(skin, [0, -1], [0, 1])!.distance).toBeCloseTo(1, 12);
    tearSoftEdges(body, [1]);
    expect(updateSoftSkin(skin).indices.length).toBe(0);
  });

  it('rejects invalid geometry and weights, skips collapsed facets and keeps picks in double precision', () => {
    const world = createWorld({ dims: 2 });
    const body = addSoftBody(world, { ...softRope([1e9, 2], [1e9 + 1, 2], 2), particleRadius: 0 });
    const skin = refineSoftSurface(body);
    expect(() => bindSoftSkin(body, { vertices: [0, 0, 1, 0], indices: [0, 1] })).toThrow();
    expect(() =>
      bindSoftSkin(body, { mode: 'direct', particles: [0, 0], indices: [0, 1] })
    ).toThrow();
    expect(() =>
      bindSoftSkin(body, { mode: 'direct', particles: [0, 2], indices: [0, 1] })
    ).toThrow();
    expect(() =>
      bindSoftSkin(body, { mode: 'direct', particles: [0, 1], indices: [1, 2] })
    ).toThrow();
    expect(() => sampleSoftSkin(skin, 0, [0.2, 0.4])).toThrow();
    expect(() => sampleSoftSkin(skin, 0, [-1, 2])).toThrow();
    expect(() => sampleSoftSkin(skin, 1, [0.5, 0.5])).toThrow();
    expect(() => raycastSoftSkin(skin, [0, 0], [0, 0])).toThrow();
    const p = updateSoftSkin(skin).positions;
    expect(p[0]).toBe(p[2]);
    expect(raycastSoftSkin(skin, [1e9 + 0.5, 4], [0, -1])!.point).toEqual([1e9 + 0.5, 2]);
    setPosition(world, body.particles[1]!, [1e9, 2]);
    expect(raycastSoftSkin(skin, [1e9, 4], [0, -1])).toBeUndefined();
    expect(projectSoftSkin(skin, [1e9, 4])).toBeUndefined();
    expect([...updateSoftSkin(skin).normals]).toEqual([0, 0, 0, 0]);
  });
});

it('rebinds Float32 vertices on fractional cell boundaries without permitting exterior meshes', () => {
  const world = createWorld({ dims: 3 });
  const body = addSoftBody(world, {
    ...softGrid([0, 0, 0], [0.1, 0.2, 0.3], [3, 3, 3]),
    particleRadius: 0,
  });
  const { positions, indices } = updateSoftSkin(refineSoftSurface(body, 3));
  const rebound = bindSoftSkin(body, { vertices: positions, indices });
  const b = updateSoftSkin(rebound);
  close(b.positions, positions, 3e-8);
  expect(b.closed).toBe(true);
  const outside = positions.slice();
  outside[0] = 0.101;
  expect(() => bindSoftSkin(body, { vertices: outside, indices })).toThrow();
});
