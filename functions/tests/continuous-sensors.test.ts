import { describe, expect, it } from 'bun:test';
import {
  ActiveEvents,
  ActiveHooks,
  addBody,
  addCollider,
  checksum,
  createWorld,
  drainEvents,
  getPosition,
  getSensorOverlaps,
  setBodySolverOptions,
  setKinematicTarget,
  step,
  stepContinuous,
} from '../src/index';

describe('live stepContinuous swept sensor crossings and deferred CCD mode', () => {
  it('detects fast bullet pass-through crossings on thin sensors in 2D and 3D (adaptive immediate mode)', () => {
    for (const dims of [2, 3] as const) {
      const world = createWorld({ dims, gravity: dims === 2 ? [0, 0] : [0, 0, 0] });
      const gate = addBody(world, { type: 'static', position: dims === 2 ? [0, 0] : [0, 0, 0] });
      const sensor = addCollider(world, gate, {
        shape:
          dims === 2
            ? { type: 'rectangle', halfExtents: [0.02, 1] }
            : { type: 'box', halfExtents: [0.02, 1, 1] },
        density: 1,
        sensor: true,
      });

      const bullet = addBody(world, {
        type: 'dynamic',
        position: dims === 2 ? [-2, 0] : [-2, 0, 0],
        linearVelocity: dims === 2 ? [300, 0] : [300, 0, 0],
      });
      const bulletCol = addCollider(world, bullet, {
        shape: dims === 2 ? { type: 'circle', radius: 0.05 } : { type: 'sphere', radius: 0.05 },
        density: 1,
      });
      setBodySolverOptions(world, bullet, { ccdEnabled: true });

      // Bullet travels 5 m across x = 0 in a single 1/60s step.
      stepContinuous(world, 1 / 60, { sweepSensors: true });
      const events = drainEvents(world);
      expect(events.map((e) => e.type)).toEqual(['sensorBegin', 'sensorEnd']);
      expect(events[0]!.type === 'sensorBegin' && events[0]!.colliderA).toBe(sensor);
      expect(events[0]!.type === 'sensorBegin' && events[0]!.colliderB).toBe(bulletCol);
      expect(getSensorOverlaps(world, sensor)).toEqual([]);
      expect(getPosition(world, bullet)[0]!).toBeCloseTo(3, 4);

      // Subsequent step well past sensor emits zero duplicate sensor events.
      stepContinuous(world, 1 / 60, { sweepSensors: true });
      expect(drainEvents(world)).toEqual([]);
    }
  });

  it('tracks enter-and-stay and later exit without duplicate sensorBegin events', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const zoneBody = addBody(world, { type: 'static', position: [0, 0, 0] });
    const zone = addCollider(world, zoneBody, {
      shape: { type: 'box', halfExtents: [0.5, 1, 1] },
      density: 1,
      sensor: true,
    });
    const probe = addBody(world, {
      type: 'dynamic',
      position: [-1, 0, 0],
      linearVelocity: [60, 0, 0],
    });
    const probeCol = addCollider(world, probe, {
      shape: { type: 'sphere', radius: 0.1 },
      density: 1,
    });

    // Step 1: moves from x = -1 to x = 0 (inside zone).
    stepContinuous(world, 1 / 60, { sweepSensors: true });
    expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorBegin']);
    expect(getSensorOverlaps(world, zone)).toEqual([probeCol]);

    // Step 2: moves from x = 0 to x = +0.25 (still inside zone) -> no duplicate begin.
    stepContinuous(world, 0.25 / 60, { sweepSensors: true });
    expect(drainEvents(world)).toEqual([]);
    expect(getSensorOverlaps(world, zone)).toEqual([probeCol]);

    // Step 3: moves from x = 0.25 to x = 1.25 (exits zone) -> sensorEnd.
    stepContinuous(world, 1 / 60, { sweepSensors: true });
    expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorEnd']);
    expect(getSensorOverlaps(world, zone)).toEqual([]);
  });

  it('does not trigger a sensor hidden behind a solid wall in adaptive or deferred mode', () => {
    for (const mode of ['adaptive', 'deferred'] as const) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const wallBody = addBody(world, { type: 'static', position: [0, 0, 0] });
      addCollider(world, wallBody, {
        shape: { type: 'box', halfExtents: [0.1, 2, 2] },
        density: 1,
      });
      const triggerBody = addBody(world, { type: 'static', position: [0.6, 0, 0] });
      addCollider(world, triggerBody, {
        shape: { type: 'box', halfExtents: [0.05, 2, 2] },
        density: 1,
        sensor: true,
      });

      const bullet = addBody(world, {
        type: 'dynamic',
        position: [-2, 0, 0],
        linearVelocity: [300, 0, 0],
      });
      addCollider(world, bullet, {
        shape: { type: 'sphere', radius: 0.05 },
        density: 1,
      });
      setBodySolverOptions(world, bullet, { ccdEnabled: true });

      stepContinuous(world, 1 / 60, {
        mode,
        ...(mode === 'deferred' ? { toiRefinement: 'box' } : {}),
        sweepSensors: true,
      });
      const sensorEvents = drainEvents(world).filter(
        (e) => e.type === 'sensorBegin' || e.type === 'sensorEnd'
      );
      expect(sensorEvents).toEqual([]);
      expect(getPosition(world, bullet)[0]!).toBeLessThan(0);
    }
  });

  it('supports deferred Box CCD with toiRefinement: box and frame-end sensor crossing mode', () => {
    for (const dims of [2, 3] as const) {
      const world = createWorld({ dims, gravity: dims === 2 ? [0, 0] : [0, 0, 0] });
      const gate = addBody(world, { type: 'static', position: dims === 2 ? [0, 0] : [0, 0, 0] });
      const sensor = addCollider(world, gate, {
        shape:
          dims === 2
            ? { type: 'rectangle', halfExtents: [0.02, 1] }
            : { type: 'box', halfExtents: [0.02, 1, 1] },
        density: 1,
        sensor: true,
      });

      const bullet = addBody(world, {
        type: 'dynamic',
        position: dims === 2 ? [-2, 0] : [-2, 0, 0],
        linearVelocity: dims === 2 ? [300, 0] : [300, 0, 0],
      });
      const bulletCol = addCollider(world, bullet, {
        shape: dims === 2 ? { type: 'circle', radius: 0.05 } : { type: 'sphere', radius: 0.05 },
        density: 1,
      });
      setBodySolverOptions(world, bullet, { ccdEnabled: true });

      // Frame 1: pass-through crossing latches in frame-end mode -> emits sensorBegin on frame 1.
      const substeps = stepContinuous(world, 1 / 60, {
        mode: 'deferred',
        toiRefinement: 'box',
        sweepSensors: true,
        sensorCrossingMode: 'frame-end',
        onlyEnabled: true,
      });
      expect(substeps).toBe(1);
      expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorBegin']);
      expect(getSensorOverlaps(world, sensor)).toEqual([bulletCol]);

      // Frame 2: bullet is now well past sensor -> emits sensorEnd on frame 2.
      stepContinuous(world, 1 / 60, {
        mode: 'deferred',
        toiRefinement: 'box',
        sweepSensors: true,
        sensorCrossingMode: 'frame-end',
        onlyEnabled: true,
      });
      expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorEnd']);
      expect(getSensorOverlaps(world, sensor)).toEqual([]);
    }
  });

  it('respects collisionGroups, solverGroups independence, filterIntersectionPair, ActiveEvents, onlyEnabled and rollback', () => {
    // 1. Mismatched solverGroups must NOT block sensor sweeps.
    const w1 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const g1 = addBody(w1, { type: 'static' });
    addCollider(w1, g1, {
      shape: { type: 'box', halfExtents: [0.02, 1, 1] },
      density: 1,
      sensor: true,
      solverGroups: { membership: 1, filter: 1 },
    });
    const b1 = addBody(w1, { type: 'dynamic', position: [-2, 0, 0], linearVelocity: [300, 0, 0] });
    addCollider(w1, b1, {
      shape: { type: 'sphere', radius: 0.05 },
      density: 1,
      solverGroups: { membership: 2, filter: 2 },
    });
    setBodySolverOptions(w1, b1, { ccdEnabled: true });
    stepContinuous(w1, 1 / 60, { mode: 'deferred', sweepSensors: true });
    expect(drainEvents(w1).map((e) => e.type)).toEqual(['sensorBegin', 'sensorEnd']);

    // 2. filterIntersectionPair returning false, ActiveEvents.NONE, and onlyEnabled suppress events.
    const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const g2 = addBody(w2, { type: 'static' });
    addCollider(w2, g2, {
      shape: { type: 'box', halfExtents: [0.02, 1, 1] },
      density: 1,
      sensor: true,
      activeHooks: ActiveHooks.FILTER_INTERSECTION_PAIRS,
    });
    const b2 = addBody(w2, { type: 'dynamic', position: [-2, 0, 0], linearVelocity: [300, 0, 0] });
    addCollider(w2, b2, { shape: { type: 'sphere', radius: 0.05 }, density: 1 });
    stepContinuous(w2, 1 / 60, {
      sweepSensors: true,
      filterIntersectionPair: () => false,
    });
    expect(drainEvents(w2)).toEqual([]);

    // ActiveEvents.NONE suppresses sensor events.
    const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const g3 = addBody(w3, { type: 'static' });
    addCollider(w3, g3, {
      shape: { type: 'box', halfExtents: [0.02, 1, 1] },
      density: 1,
      sensor: true,
      activeEvents: ActiveEvents.NONE,
    });
    const b3 = addBody(w3, { type: 'dynamic', position: [-2, 0, 0], linearVelocity: [300, 0, 0] });
    addCollider(w3, b3, {
      shape: { type: 'sphere', radius: 0.05 },
      density: 1,
      activeEvents: ActiveEvents.NONE,
    });
    stepContinuous(w3, 1 / 60, { sweepSensors: true });
    expect(drainEvents(w3)).toEqual([]);

    // Validation & atomic rollback on error.
    const before = checksum(w3);
    expect(() => stepContinuous(w3, 1 / 60, { mode: 'adaptive', toiRefinement: 'box' })).toThrow(
      RangeError
    );
    expect(() => stepContinuous(w3, 1 / 60, { mode: 'bad' as never })).toThrow(RangeError);
    expect(checksum(w3)).toBe(before);
  });

  it('interpolates kinematic-position targets evenly across substeps in deferred mode', () => {
    function run(mode: 'adaptive' | 'deferred') {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const platform = addBody(world, { type: 'kinematic-position', position: [0, 0, 0] });
      addCollider(world, platform, {
        shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
        density: 1,
      });
      setKinematicTarget(world, platform, [1, 0, 0]);
      const xs: number[] = [];
      stepContinuous(world, 1 / 60, {
        mode,
        substeps: 4,
        advance(w, h, hooks) {
          step(w, h, hooks);
          xs.push(getPosition(w, platform)[0]!);
        },
      });
      return xs;
    }

    const adaptiveXs = run('adaptive');
    const deferredXs = run('deferred');
    expect(adaptiveXs).toHaveLength(4);
    expect(deferredXs).toHaveLength(4);
    for (let i = 0; i < 4; i++) {
      expect(deferredXs[i]!).toBeCloseTo((i + 1) * 0.25, 10);
      expect(deferredXs[i]!).toBeCloseTo(adaptiveXs[i]!, 10);
    }
  });

  it('preserves discrete substep sensor begin/end events when sweepSensors is true in deferred mode', () => {
    for (const sweepSensors of [false, true] as const) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const gate = addBody(world, { type: 'static', position: [0, 0, 0] });
      addCollider(world, gate, {
        shape: { type: 'box', halfExtents: [0.02, 1, 1] },
        density: 1,
        sensor: true,
      });
      const ball = addBody(world, {
        type: 'dynamic',
        position: [-0.6, 0, 0],
        linearVelocity: [96, 0, 0],
      });
      addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });

      stepContinuous(world, 1 / 60, {
        mode: 'deferred',
        substeps: 8,
        sweepSensors,
      });
      expect(drainEvents(world).map((e) => e.type)).toEqual(['sensorBegin', 'sensorEnd']);
    }
  });
});
