import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addChain,
  addCollider,
  addColliders,
  addTriangleMesh,
  addVoxelGrid,
  checksum,
  collideMover,
  createDynamicTree,
  createQueryIndex,
  createWasmStepper,
  createWorld,
  heightfield,
  moveCharacter,
  overlap,
  pointQuery,
  projectPoint,
  projectPointAndGetFeature,
  queryAabb,
  QueryFilterFlags,
  raycast,
  raycastAll,
  removeBody,
  removeCollider,
  restore,
  setBodyEnabled,
  setBodyOriginPose,
  setBodyType,
  setChainVertices,
  setColliderEnabled,
  setColliderShape,
  setCollisionGroups,
  setPosition,
  setRotation,
  setSensor,
  setTriangleMeshVertices,
  shapeCast,
  shapeCastAll,
  snapshot,
  step,
  stepContinuous,
  visitAabb,
  visitOverlaps,
  visitPointHits,
  visitRayHits,
  visitShapeHits,
  type BodyHandle,
  type ColliderHandle,
  type QueryFilter,
} from '../src/index';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('incremental DynamicTree BVH for live scene queries', () => {
  it('supports visitRay, queryRay and visitNearest on DynamicTree with finite and infinite spans', () => {
    const tree = createDynamicTree<number>(0.1);
    for (let i = 0; i < 40; i++) {
      const x = i * 2;
      tree.upsert(
        i + 1,
        { min: [x - 0.4, -0.4, -0.4], max: [x + 0.4, 0.4, 0.4] },
        i % 2 === 0 ? 1 : 2
      );
    }
    tree.rebuild();

    // Infinite ray along +X visits nearer boxes first and stops early when upper bound shrinks.
    const visited: number[] = [];
    tree.visitRay([0, 0, 0], [1, 0, 0], Infinity, (id, entry) => {
      visited.push(id);
      return entry;
    });
    expect(visited[0]).toBe(1);
    expect(visited.length).toBeLessThan(10);

    // queryRay with mask returns ascending IDs for matching boxes only.
    const evenIds = tree.queryRay([-1, 0, 0], [1, 0, 0], 13, 1);
    expect(evenIds).toEqual([1, 3, 5, 7]);

    // visitNearest prunes distant subtrees.
    const nearVisited: number[] = [];
    tree.visitNearest([40, 0, 0], (id, d) => {
      nearVisited.push(id);
      return d;
    });
    expect(nearVisited).toContain(21);
    expect(nearVisited.length).toBeLessThan(10);
  });

  it('matches createQueryIndex bit-for-bit across all 2D and 3D query APIs with filters and half-spaces', () => {
    for (const dims of [2, 3] as const) {
      const rand = seeded(dims === 2 ? 202601 : 202603);
      const world = createWorld({ dims });

      // Add a ground half-space plus 36 varied bodies (static/dynamic/kinematic, sensors, disabled, groups).
      const floor = addBody(world, { type: 'static', position: dims === 2 ? [0, -6] : [0, -6, 0] });
      addCollider(world, floor, {
        shape:
          dims === 2
            ? { type: 'halfSpace2d', normal: [0, 1] }
            : { type: 'halfSpace', normal: [0, 1, 0] },
        density: 1,
      });

      const bodies: BodyHandle[] = [];
      const colliders: ColliderHandle[] = [];
      const types = ['static', 'dynamic', 'kinematic-position'] as const;
      for (let i = 0; i < 36; i++) {
        const type = types[i % 3]!;
        const x = (rand() - 0.5) * 16;
        const y = (rand() - 0.5) * 10;
        const z = (rand() - 0.5) * 16;
        const b = addBody(world, {
          type,
          position: dims === 2 ? [x, y] : [x, y, z],
          enabled: i % 11 !== 0,
        });
        bodies.push(b);
        const h = addCollider(world, b, {
          shape:
            dims === 2
              ? i % 2 === 0
                ? { type: 'circle', radius: 0.3 + rand() * 0.5 }
                : { type: 'rectangle', halfExtents: [0.4, 0.35] }
              : i % 2 === 0
                ? { type: 'sphere', radius: 0.3 + rand() * 0.5 }
                : { type: 'box', halfExtents: [0.4, 0.35, 0.45] },
          density: 1,
          sensor: i % 5 === 0,
          enabled: i % 9 !== 0,
          collisionGroups: { membership: 1 << (i % 4), filter: 0xffffffff },
        });
        colliders.push(h);
      }

      // Advance a few steps so dynamic bodies move before comparing live BVH vs QueryIndex.
      for (let s = 0; s < 5; s++) step(world, 1 / 60);
      const index = createQueryIndex(world);

      const filters: (QueryFilter | undefined)[] = [
        undefined,
        { excludeSensors: true },
        { flags: QueryFilterFlags.EXCLUDE_FIXED },
        { groups: { membership: 0xffffffff, filter: 0b0101 } },
        { excludeBody: bodies[3]!, excludeCollider: colliders[4]! },
        { predicate: (h) => h % 2 === 0 },
      ];

      const probe =
        dims === 2
          ? ({ type: 'circle', radius: 1.2 } as const)
          : ({ type: 'sphere', radius: 1.2 } as const);

      for (const flt of filters) {
        const origin = dims === 2 ? [-9, 1] : [-9, 1, -2];
        const dir = dims === 2 ? [1, -0.15] : [1, -0.15, 0.2];
        const disp = dims === 2 ? [18, -2] : [18, -2, 3];
        const pt = dims === 2 ? [1.2, -0.8] : [1.2, -0.8, 0.5];
        const lo = dims === 2 ? [-3, -3] : [-3, -3, -3];
        const hi = dims === 2 ? [3, 3] : [3, 3, 3];

        expect(raycast(world, origin, dir, Infinity, flt)).toEqual(
          index.raycast(origin, dir, Infinity, flt)
        );
        expect(raycast(world, origin, dir, 12, flt)).toEqual(index.raycast(origin, dir, 12, flt));
        expect(raycastAll(world, origin, dir, 25, flt)).toEqual(
          index.raycastAll(origin, dir, 25, flt)
        );
        expect(overlap(world, probe, pt, undefined, flt)).toEqual(
          index.overlap(probe, pt, undefined, flt)
        );
        expect(pointQuery(world, pt, flt)).toEqual(index.pointQuery(pt, flt));
        expect(queryAabb(world, lo, hi, flt)).toEqual(index.queryAabb(lo, hi, flt));
        expect(projectPoint(world, pt, { ...flt, solid: true })).toEqual(
          index.projectPoint(pt, { ...flt, solid: true })
        );
        expect(projectPoint(world, pt, { ...flt, solid: false })).toEqual(
          index.projectPoint(pt, { ...flt, solid: false })
        );
        expect(projectPointAndGetFeature(world, pt, flt)).toEqual(
          index.projectPointAndGetFeature(pt, flt)
        );
        expect(collideMover(world, probe, pt, flt)).toEqual(index.collideMover(probe, pt, flt));
        expect(shapeCast(world, probe, origin, disp, flt)).toEqual(
          index.shapeCast(probe, origin, disp, flt)
        );
        expect(shapeCastAll(world, probe, origin, disp, flt)).toEqual(
          index.shapeCastAll(probe, origin, disp, flt)
        );
      }
    }
  });

  it('prunes distant colliders sublinearly across large heightfields and body grids', () => {
    const world = createWorld({ dims: 3 });
    const ground = addBody(world, { type: 'static' });
    const rows = Array.from({ length: 21 }, () => Array.from({ length: 21 }, () => 0));
    const terrainHandles = addColliders(
      world,
      ground,
      heightfield(rows, { origin: [-20, 0, -20], spacing: [2, 2] })
    );
    expect(terrainHandles.length).toBe(800);

    let rayPred = 0;
    const rHit = raycast(world, [0.5, 5, 0.5], [0, -1, 0], 10, {
      predicate: () => {
        rayPred++;
        return true;
      },
    });
    expect(rHit?.distance).toBeCloseTo(5, 10);
    expect(rayPred).toBeLessThan(20);

    let projPred = 0;
    const pHit = projectPoint(world, [0.5, 0.5, 0.5], {
      predicate: () => {
        projPred++;
        return true;
      },
    });
    expect(pHit?.distance).toBeCloseTo(0.5, 10);
    expect(projPred).toBeLessThan(20);

    let aabbPred = 0;
    const boxHits = queryAabb(world, [-0.5, -1, -0.5], [0.5, 1, 0.5], {
      predicate: () => {
        aabbPred++;
        return true;
      },
    });
    expect(boxHits.length).toBeGreaterThan(0);
    expect(aabbPred).toBeLessThan(20);

    let ovPred = 0;
    const ovHits = overlap(world, { type: 'sphere', radius: 0.4 }, [0.5, 0.2, 0.5], undefined, {
      predicate: () => {
        ovPred++;
        return true;
      },
    });
    expect(ovHits.length).toBeGreaterThan(0);
    expect(ovPred).toBeLessThan(20);

    let castPred = 0;
    const cHit = shapeCast(world, { type: 'sphere', radius: 0.3 }, [0.5, 4, 0.5], [0, -5, 0], {
      predicate: () => {
        castPred++;
        return true;
      },
    });
    expect(cHit?.distance).toBeCloseTo(3.7, 5);
    expect(castPred).toBeLessThan(20);

    let charPred = 0;
    const move = moveCharacter(
      world,
      { type: 'capsule', radius: 0.25, halfHeight: 0.25 },
      [0.5, 0.6, 0.5],
      [1, 0, 0],
      {
        predicate: () => {
          charPred++;
          return true;
        },
      }
    );
    expect(move.translation[0]).toBeCloseTo(1, 5);
    expect(charPred).toBeLessThan(40);
  });

  it('synchronizes incrementally across all live world, body, collider, terrain and restore edits', () => {
    const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
    // Populate distant sentinels so the scene stays above the BVH activation threshold.
    for (let i = 0; i < 10; i++) {
      const s = addBody(world, { type: 'static', position: [1000 + i * 5, 0, 0] });
      addCollider(world, s, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
    }
    const boxBody = addBody(world, {
      type: 'static',
      position: [0, 0, 0],
      massFrame: 'automatic',
    });
    const boxCol = addCollider(world, boxBody, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      density: 1,
    });

    // Warm the BVH.
    expect(raycast(world, [0, 3, 0], [0, -1, 0])?.collider).toBe(boxCol);

    // setPosition / setRotation / setBodyOriginPose.
    setPosition(world, boxBody, [5, 0, 0]);
    expect(raycast(world, [0, 3, 0], [0, -1, 0])).toBeUndefined();
    expect(raycast(world, [5, 3, 0], [0, -1, 0])?.collider).toBe(boxCol);

    setBodyOriginPose(world, boxBody, [8, 0, 0], [1, 0, 0, 0]);
    expect(raycast(world, [8, 3, 0], [0, -1, 0])?.collider).toBe(boxCol);

    const a45 = Math.PI / 4;
    setRotation(world, boxBody, [Math.cos(a45 / 2), 0, 0, Math.sin(a45 / 2)]);
    expect(pointQuery(world, [8, 0.65, 0])).toEqual([boxCol]);
    setRotation(world, boxBody, [1, 0, 0, 0]);

    // setBodyEnabled false -> true.
    setBodyEnabled(world, boxBody, false);
    expect(raycast(world, [8, 3, 0], [0, -1, 0])).toBeUndefined();
    setBodyEnabled(world, boxBody, true);
    expect(raycast(world, [8, 3, 0], [0, -1, 0])?.collider).toBe(boxCol);

    // setColliderEnabled, setSensor, setCollisionGroups, setColliderShape.
    setColliderEnabled(world, boxCol, false);
    expect(pointQuery(world, [8, 0, 0])).toEqual([]);
    setColliderEnabled(world, boxCol, true);
    expect(pointQuery(world, [8, 0, 0])).toEqual([boxCol]);

    setSensor(world, boxCol, true);
    expect(pointQuery(world, [8, 0, 0], { excludeSensors: true })).toEqual([]);
    setSensor(world, boxCol, false);

    setCollisionGroups(world, boxCol, { membership: 0b100, filter: 0xffffffff });
    expect(
      pointQuery(world, [8, 0, 0], { groups: { membership: 0xffffffff, filter: 0b001 } })
    ).toEqual([]);
    expect(
      pointQuery(world, [8, 0, 0], { groups: { membership: 0xffffffff, filter: 0b100 } })
    ).toEqual([boxCol]);
    setCollisionGroups(world, boxCol, { membership: 0xffffffff, filter: 0xffffffff });

    setColliderShape(world, boxCol, { type: 'box', halfExtents: [2, 0.5, 0.5] });
    expect(pointQuery(world, [9.5, 0, 0])).toEqual([boxCol]);

    // setBodyType static -> dynamic -> step & wasm & stepContinuous sync.
    const saved = snapshot(world);
    setBodyType(world, boxBody, 'dynamic');
    step(world, 0.4);
    expect(pointQuery(world, [8, 0, 0])).toEqual([]);
    expect(raycast(world, [8, 3, 0], [0, -1, 0])?.distance).toBeGreaterThan(3.5);

    const wasm = createWasmStepper();
    wasm(world, 0.1);
    const yAfterWasm = raycast(world, [8, 3, 0], [0, -1, 0])?.distance ?? 0;
    expect(yAfterWasm).toBeGreaterThan(4.0);

    stepContinuous(world, 0.05);
    expect(raycast(world, [8, 3, 0], [0, -1, 0])?.distance).toBeGreaterThan(yAfterWasm);

    // restore() resets the BVH immediately.
    restore(world, saved);
    expect(raycast(world, [8, 3, 0], [0, -1, 0])?.distance).toBeCloseTo(2.5, 10);

    // Triangle mesh vertex edits & voxel grid edits & removeCollider / removeBody.
    const meshBody = addBody(world, { type: 'static' });
    const mesh = addTriangleMesh(
      world,
      meshBody,
      [
        [-1, 0, -1],
        [-1, 0, 1],
        [1, 0, -1],
      ],
      [0, 1, 2]
    );
    expect(raycast(world, [-0.5, 2, -0.5], [0, -1, 0])?.distance).toBeCloseTo(2, 10);
    setTriangleMeshVertices(world, mesh, [
      [-1, 1, -1],
      [-1, 1, 1],
      [1, 1, -1],
    ]);
    expect(raycast(world, [-0.5, 2, -0.5], [0, -1, 0])?.distance).toBeCloseTo(1, 10);

    const voxBody = addBody(world, { type: 'static' });
    addVoxelGrid(world, voxBody, [[0, 5, 0]], [1, 1, 1]);
    expect(pointQuery(world, [0.5, 5.5, 0.5]).length).toBe(1);

    removeCollider(world, boxCol);
    expect(pointQuery(world, [8, 0, 0])).toEqual([]);
    removeBody(world, meshBody);
    expect(raycast(world, [-0.5, 2, -0.5], [0, -1, 0])).toBeUndefined();

    // 2D chain vertex edit sync.
    const w2 = createWorld({ dims: 2 });
    for (let i = 0; i < 10; i++) {
      const s = addBody(w2, { type: 'static', position: [1000 + i * 5, 0] });
      addCollider(w2, s, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
    }
    const cb = addBody(w2, { type: 'static' });
    const ch = addChain(w2, cb, [
      [2, 0],
      [-2, 0],
    ]);
    expect(raycast(w2, [0, 2], [0, -1])?.distance).toBeCloseTo(2, 10);
    setChainVertices(w2, ch, [
      [2, 1],
      [-2, 1],
    ]);
    expect(raycast(w2, [0, 2], [0, -1])?.distance).toBeCloseTo(1, 10);
  });

  it('handles half-space probes, lazy visitors, invalid filters and zero checksum side effects', () => {
    const world = createWorld({ dims: 3 });
    for (let i = 0; i < 6; i++) {
      const b = addBody(world, { type: 'dynamic', position: [i * 2, 1, 0] });
      addCollider(world, b, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
    }

    // Half-space overlap probe has non-finite AABB and falls back cleanly without throwing.
    const halfHits = overlap(world, { type: 'halfSpace', normal: [0, 1, 0] }, [0, 2, 0]);
    expect(halfHits.length).toBe(6);

    // Lazy visitors stop on first hit with ascending handle order.
    let ovCalls = 0;
    const ovVisit = visitOverlaps(
      world,
      { type: 'box', halfExtents: [20, 2, 2] },
      [5, 1, 0],
      () => false,
      undefined,
      {
        predicate: () => {
          ovCalls++;
          return true;
        },
      }
    );
    expect(ovVisit).toEqual({ visited: 1, stopped: true });
    expect(ovCalls).toBe(1);

    const aabbVisit = visitAabb(world, [-1, 0, -1], [20, 2, 1], () => false);
    expect(aabbVisit).toEqual({ visited: 1, stopped: true });

    const ptVisit = visitPointHits(world, [0, 1, 0], () => false);
    expect(ptVisit).toEqual({ visited: 1, stopped: true });

    const rayVisit = visitRayHits(world, [-2, 1, 0], [20, 0, 0], () => 0);
    expect(rayVisit.visited).toBe(1);
    expect(rayVisit.stopped).toBe(true);

    const shapeVisit = visitShapeHits(
      world,
      { type: 'sphere', radius: 0.2 },
      [-2, 1, 0],
      [20, 0, 0],
      () => 0
    );
    expect(shapeVisit.visited).toBe(1);
    expect(shapeVisit.stopped).toBe(true);

    // Validation still fires on empty worlds.
    const empty = createWorld({ dims: 3 });
    expect(() => raycast(empty, [0, 0, 0], [0, 0, 0])).toThrow();
    expect(() => raycast(empty, [0, 0, 0], [1, 0, 0], -1)).toThrow();
    expect(() => queryAabb(empty, [2, 0, 0], [1, 0, 0])).toThrow();
    expect(() => projectPoint(empty, [0, 0, 0], { flags: -1 })).toThrow();

    // Interleaved queries have zero effect on world checksums under both sweep and tree broadphases.
    for (const broadphase of ['sweep', 'tree'] as const) {
      const a = createWorld({ dims: 3, solver: { broadphase } });
      const b = createWorld({ dims: 3, solver: { broadphase } });
      for (const w of [a, b]) {
        const g = addBody(w, { type: 'static' });
        addCollider(w, g, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
        for (let i = 0; i < 4; i++) {
          const d = addBody(w, { type: 'dynamic', position: [i * 1.2, 2 + i * 0.4, 0] });
          addCollider(w, d, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
        }
      }
      for (let i = 0; i < 15; i++) {
        raycast(a, [0, 10, 0], [0, -1, 0]);
        projectPoint(a, [1, 1, 0]);
        overlap(a, { type: 'sphere', radius: 1 }, [1, 1, 0]);
        step(a, 1 / 60);
        step(b, 1 / 60);
      }
      expect(checksum(a)).toBe(checksum(b));
    }
  });

  it('does not return boxes an infinite ray misses', () => {
    const tree = createDynamicTree<number>(0);
    for (let i = 0; i < 20; i++) {
      const y = 2 + i * 2;
      tree.upsert(i + 1, { min: [-0.4, y - 0.4, -0.4], max: [0.4, y + 0.4, 0.4] }, 1);
    }
    tree.rebuild();
    expect(tree.queryRay([0, 0, 0], [0, -1, 0], Infinity)).toEqual([]);
    expect(tree.queryRay([0, 0, 0], [0, -1, 0], 1e9)).toEqual([]);
    const visits: Array<[number, number]> = [];
    tree.visitRay([0, 0, 0], [0, -1, 0], Infinity, (id, entry) => {
      visits.push([id, entry]);
      return Infinity;
    });
    expect(visits).toEqual([]);
  });

  it('finds a collider after a direct collisionGroups record write changes its mask', () => {
    function scene() {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const handles: ColliderHandle[] = [];
      for (let i = 0; i < 10; i++) {
        const body = addBody(world, { type: 'static', position: [i * 2, 0, 0] });
        handles.push(
          addCollider(world, body, {
            shape: { type: 'sphere', radius: 0.4 },
            density: 1,
            collisionGroups: { membership: 0b0001, filter: 0xffffffff },
          })
        );
      }
      return { world, handles };
    }
    const query = (world: ReturnType<typeof createWorld>, bit: number) =>
      queryAabb(world, [-2, -2, -2], [30, 2, 2], {
        groups: { membership: 0xffffffff, filter: bit },
      });

    const direct = scene();
    expect(query(direct.world, 0b0001)).toHaveLength(10);
    const target = direct.handles[3]!;
    const old = direct.world.colliders.byHandle.get(target)!;
    direct.world.colliders.byHandle.set(target, {
      ...old,
      collisionGroups: { membership: 0b0011, filter: 0xffffffff },
    });
    expect(query(direct.world, 0b0010)).toContain(target);

    const setter = scene();
    expect(query(setter.world, 0b0001)).toHaveLength(10);
    const other = setter.handles[3]!;
    setCollisionGroups(setter.world, other, { membership: 0b0011, filter: 0xffffffff });
    expect(query(setter.world, 0b0010)).toContain(other);
  });
});
