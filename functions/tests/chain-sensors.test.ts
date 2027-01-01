import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addChain,
  addCollider,
  addHeightfield,
  box2DContactHooks,
  checksum,
  createQueryIndex,
  createWasmStepper,
  createWorld,
  drainEvents,
  findContacts,
  getBodySensorOverlaps,
  getChainSegments,
  getHeightfieldColliders,
  getPosition,
  getSensorOverlaps,
  overlap,
  querySensorOverlaps,
  raycast,
  replayBoxRecording,
  restore,
  seekFrame,
  setBodySolverOptions,
  setPosition,
  setSensor,
  shapeCast,
  snapshot,
  step,
  stepContinuous,
  stepWithReports,
} from '../src/index';

const wasm = createWasmStepper();

describe('two-sided chain sensor detection on live worlds', () => {
  it('detects back-side and shared-vertex overlaps on open and closed chains for both corner policies', () => {
    for (const cornerPolicy of ['unique', 'box2d'] as const) {
      for (const broadphase of ['sweep', 'tree'] as const) {
        const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase } });
        const ground = addBody(w, { type: 'static' });
        // Front normal points +Y for left-to-right [2,0]->[0,0]->[-2,0].
        const chain = addChain(
          w,
          ground,
          [
            [2, 0],
            [0, 0],
            [-2, 0],
          ],
          { cornerPolicy }
        );
        const [seg0, seg1] = getChainSegments(w, chain);
        const probe = addBody(w, { type: 'kinematic-position', position: [1, -0.15] });
        const sensor = addCollider(w, probe, {
          shape: { type: 'circle', radius: 0.25 },
          density: 1,
          sensor: true,
        });

        // Back side (-Y) of seg0 must trigger sensorBegin and appear in all sensor getters.
        step(w, 0.01);
        expect(drainEvents(w)).toEqual([
          {
            type: 'sensorBegin',
            colliderA: seg0!,
            colliderB: sensor,
            bodyA: ground,
            bodyB: probe,
          },
        ]);
        expect(getSensorOverlaps(w, sensor)).toEqual([seg0!]);
        expect(getBodySensorOverlaps(w, probe)).toEqual([
          { sensor, sensorBody: probe, visitor: seg0!, visitorBody: ground },
        ]);
        expect(querySensorOverlaps(w, sensor)).toEqual([seg0!]);

        // Crossing continuously from back side (-0.15) to front side (+0.15) keeps overlap alive.
        setPosition(w, probe, [1, 0.15]);
        step(w, 0.01);
        expect(drainEvents(w)).toEqual([]);
        expect(getSensorOverlaps(w, sensor)).toEqual([seg0!]);

        // Centered on the shared vertex [0, 0] from the back side sees BOTH adjacent segments.
        setPosition(w, probe, [0, -0.15]);
        step(w, 0.01);
        expect(drainEvents(w)).toEqual([
          {
            type: 'sensorBegin',
            colliderA: seg1!,
            colliderB: sensor,
            bodyA: ground,
            bodyB: probe,
          },
        ]);
        expect(getSensorOverlaps(w, sensor).sort((a, b) => a - b)).toEqual([seg0!, seg1!]);
        expect(querySensorOverlaps(w, sensor).sort((a, b) => a - b)).toEqual([seg0!, seg1!]);

        // Moving away ends both overlaps cleanly.
        setPosition(w, probe, [0, -2]);
        step(w, 0.01);
        expect(
          drainEvents(w)
            .flatMap((e) => (e.type === 'sensorEnd' ? [e.colliderA] : []))
            .sort((a, b) => a - b)
        ).toEqual([seg0!, seg1!]);
        expect(getSensorOverlaps(w, sensor)).toEqual([]);
      }
    }
  });

  it('detects sensor chains against solid visitors on both sides (interior back side and exterior front side)', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
    const frame = addBody(w, { type: 'static' });
    // Closed CCW square: right-hand normals point outward, so the interior is the back side.
    const loop = addChain(
      w,
      frame,
      [
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
      ],
      { closed: true, sensor: true, cornerPolicy: 'box2d' }
    );
    const segs = getChainSegments(w, loop);
    expect(segs).toHaveLength(4);
    const backVisitor = addBody(w, { type: 'dynamic', position: [0.9, 0.9] });
    const backBall = addCollider(w, backVisitor, {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
    });
    const frontVisitor = addBody(w, { type: 'dynamic', position: [1.1, -1.1] });
    const frontBall = addCollider(w, frontVisitor, {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
    });

    // Interior corner (back side of two adjacent segments) and exterior corner (front side) both trigger.
    const report = stepWithReports(w, 0.01);
    const begunBack = report.events
      .flatMap((e) => (e.type === 'sensorBegin' && e.colliderB === backBall ? [e.colliderA] : []))
      .sort((a, b) => a - b);
    expect(begunBack).toEqual([segs[0]!, segs[1]!]);
    expect(getBodySensorOverlaps(w, backVisitor).map((o) => o.sensor)).toEqual([
      segs[0]!,
      segs[1]!,
    ]);
    expect(findContacts(w).filter((m) => m.colliderB === backBall)).toHaveLength(2);

    const begunFront = report.events
      .flatMap((e) => (e.type === 'sensorBegin' && e.colliderB === frontBall ? [e.colliderA] : []))
      .sort((a, b) => a - b);
    expect(begunFront).toEqual([segs[0]!, segs[3]!]);
    expect(findContacts(w).filter((m) => m.colliderB === frontBall)).toHaveLength(2);
  });

  it('detects back-side swept crossings of one-sided sensor chains across default and deferred CCD modes', () => {
    for (const opts of [
      { sweepSensors: true } as const,
      { mode: 'deferred', sweepSensors: true } as const,
      { mode: 'deferred', toiRefinement: 'box', sweepSensors: true } as const,
    ]) {
      const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
      const wall = addBody(w, { type: 'static' });
      // Right-hand normal of [4, 0] -> [-4, 0] points +Y, so y < 0 is the back side.
      const chain = addChain(
        w,
        wall,
        [
          [4, 0],
          [0, 0],
          [-4, 0],
        ],
        { sensor: true, cornerPolicy: 'box2d' }
      );
      const segs = getChainSegments(w, chain);
      const bullet = addBody(w, {
        type: 'dynamic',
        position: [2, -0.5],
        linearVelocity: [0, 120],
      });
      setBodySolverOptions(w, bullet, { ccdEnabled: true });
      addCollider(w, bullet, { shape: { type: 'circle', radius: 0.1 }, density: 1 });
      stepContinuous(w, 1 / 60, opts);
      const events = drainEvents(w);
      const begins = events.flatMap((e) => (e.type === 'sensorBegin' ? [e] : []));
      const ends = events.flatMap((e) => (e.type === 'sensorEnd' ? [e] : []));
      expect(begins).toHaveLength(1);
      expect(ends).toHaveLength(1);
      expect(begins[0]!.colliderA).toBe(segs[0]!);
      expect(ends[0]!.colliderA).toBe(segs[0]!);
    }
  });

  it('keeps solid-vs-solid contacts and scene queries strictly one-sided on the same chain', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
    const ground = addBody(w, { type: 'static' });
    const chain = addChain(
      w,
      ground,
      [
        [2, 0],
        [0, 0],
        [-2, 0],
      ],
      { cornerPolicy: 'box2d' }
    );
    const [seg0, seg1] = getChainSegments(w, chain);

    // Solid ball approaching from the back side passes right through without contact.
    const solid = addBody(w, {
      type: 'dynamic',
      position: [1, -0.15],
      linearVelocity: [0, 2],
    });
    const solidCol = addCollider(w, solid, {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
    });

    // Sensor ball at the exact mirror back-side position detects the chain.
    const trig = addBody(w, { type: 'kinematic-position', position: [-1, -0.15] });
    const trigCol = addCollider(w, trig, {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
      sensor: true,
    });

    step(w, 0.01);
    expect(getPosition(w, solid)[1]).toBeCloseTo(-0.13, 6);
    expect(findContacts(w).some((m) => m.colliderA === solidCol || m.colliderB === solidCol)).toBe(
      false
    );
    expect(getSensorOverlaps(w, trigCol)).toEqual([seg1!]);

    // Scene queries remain strictly one-sided on chains (matching Box2D 3.2.0).
    // Cast along x = 1.6 (well clear of solidCol at x = 1.0 with radius 0.25, inside seg0 [0, 2]).
    const circle = { type: 'circle' as const, radius: 0.25 };
    const idx = createQueryIndex(w);
    expect(raycast(w, [1.6, -1], [0, 1])).toBeUndefined();
    expect(raycast(w, [1.6, 1], [0, -1])?.collider).toBe(seg0!);
    expect(shapeCast(w, circle, [1.6, -1], [0, 2])).toBeUndefined();
    expect(shapeCast(w, circle, [1.6, -1], [0, 2], { slide: true })).toBeUndefined();
    expect(shapeCast(w, circle, [1.6, 1], [0, -2])?.collider).toBe(seg0!);
    expect(overlap(w, circle, [1.6, -0.15])).toEqual([]);
    expect(overlap(w, circle, [1.6, 0.15])).toEqual([seg0!]);
    expect(idx.shapeCast(circle, [1.6, -1], [0, 2])).toBeUndefined();
    expect(idx.raycast([1.6, 1], [0, -1])?.collider).toBe(seg0!);
  });

  it('drops recycled chain manifolds cleanly when toggling setSensor with recycleContacts', () => {
    const w = createWorld({
      dims: 2,
      gravity: [0, 0],
      solver: { broadphase: 'tree', recycleContacts: true },
    });
    const ground = addBody(w, { type: 'static' });
    const chain = addChain(
      w,
      ground,
      [
        [2, 0],
        [-2, 0],
      ],
      { cornerPolicy: 'box2d' }
    );
    const [seg] = getChainSegments(w, chain);
    const body = addBody(w, { type: 'dynamic', position: [0, -0.15] });
    const col = addCollider(w, body, {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
      sensor: true,
    });

    // While sensor, back side overlaps and populates the recycled manifold cache.
    step(w, 0.01);
    expect(getSensorOverlaps(w, col)).toEqual([seg!]);
    drainEvents(w);

    // Converting to solid must NOT recycle the back-side sensor manifold as a physical hit.
    setSensor(w, col, false);
    step(w, 0.01);
    const ev = drainEvents(w);
    expect(ev.map((e) => e.type)).toEqual(['sensorEnd']);
    expect(getPosition(w, body)[1]).toBeCloseTo(-0.15, 10);

    // Converting back to sensor restores two-sided overlap immediately.
    setSensor(w, col, true);
    step(w, 0.01);
    expect(drainEvents(w).map((e) => e.type)).toEqual(['sensorBegin']);
    expect(getSensorOverlaps(w, col)).toEqual([seg!]);
  });

  it('detects heightfield2d back-side and seam sensor overlaps', () => {
    const w = createWorld({ dims: 2, gravity: [0, 0], solver: { broadphase: 'tree' } });
    const ground = addBody(w, { type: 'static' });
    const hf = addHeightfield(w, ground, [0, 0, 0], {
      origin: [-2, 0],
      spacing: 2,
      oneSided: true,
    });
    const cells = getHeightfieldColliders(w, hf);
    expect(cells).toHaveLength(2);
    const probe = addBody(w, { type: 'kinematic-position', position: [0, -0.15] });
    const sensor = addCollider(w, probe, {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
      sensor: true,
    });

    step(w, 0.01);
    expect(getSensorOverlaps(w, sensor).sort((a, b) => a - b)).toEqual(
      cells.map((c) => c).sort((a, b) => a - b)
    );
  });

  it('matches Box2D 3.2.0 chain-visitors-0.b2rec shared-vertex overlap live across TS, WASM, box2DContactHooks and snapshots', () => {
    const bytes = readFileSync(new URL('./fixtures/chain-visitors-0.b2rec', import.meta.url));
    const rows = readFileSync(new URL('./fixtures/chain-visitors.txt', import.meta.url), 'utf8')
      .trim()
      .split('\n')
      .slice(1)
      .map((s) => s.split(' '))
      .filter(([mode, frame]) => mode === '0' && frame === '1');
    const visitorRow = rows.find(([, , kind]) => kind === 'V')!;
    const sensorId = BigInt(visitorRow[3]!);
    const expectedIds = visitorRow.slice(4).map(BigInt);
    expect(expectedIds).toHaveLength(2);

    // Frame 2 in chain-visitors-0.b2rec corresponds to sample frame 1 (offset 1).
    const recorded = replayBoxRecording(bytes, { sensorTiming: 'box' });
    const frame = 2;
    const slots = recorded.shapeSlotHistory.get(frame)!;
    const sensor = slots.live.get(sensorId)!;
    const expected = expectedIds.map((id) => slots.live.get(id)!).sort((a, b) => a - b);
    seekFrame(recorded.world, recorded.history, frame);
    const base = snapshot(recorded.world);

    const run = (advance: typeof step, useHooks: boolean) => {
      const w = createWorld({ dims: 2 });
      restore(w, base);
      // Clear replay touching cache so live detection computes overlaps from scratch.
      w.solver.touching.clear();
      const fresh = snapshot(w);
      const hooks = useHooks ? box2DContactHooks(w) : undefined;
      advance(w, 1 / 60, hooks);
      const overlaps = getSensorOverlaps(w, sensor).sort((a, b) => a - b);
      const queried = querySensorOverlaps(w, sensor).sort((a, b) => a - b);
      const hash1 = checksum(w);

      // Snapshot rollback reproduces bit-identical live state and overlaps.
      restore(w, fresh);
      advance(w, 1 / 60, useHooks ? box2DContactHooks(w) : undefined);
      expect(checksum(w)).toBe(hash1);
      return { overlaps, queried };
    };

    for (const advance of [step, wasm]) {
      for (const useHooks of [false, true]) {
        const { overlaps, queried } = run(advance, useHooks);
        expect(overlaps).toEqual(expected);
        expect(queried).toEqual(expected);
      }
    }
  });
});
