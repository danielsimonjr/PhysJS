import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { quaternionNormalize, quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  addBody,
  addCollider,
  addColliders,
  castBody,
  castBodyAll,
  checksum,
  collideMoverBody,
  createQueryIndex,
  createWorld,
  isSleeping,
  projectPointOnBody,
  raycastBody,
  removeBody,
  replayBoxRecording,
  seekFrame,
  setBodyEnabled,
  setColliderEnabled,
  setPosition,
  shapeCast,
  shapeCastBody,
  sleepBody,
} from '../src/index';

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const rows = (name: string) =>
  fixture(name)
    .toString('utf8')
    .trim()
    .split('\n')
    .map((s) => s.split(' '));

describe('live body-level queries on World and QueryIndex', () => {
  it.each([0, 0.5])('honors stopAtPenetration for a probe turning by %s radians', (angle) => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const body = addBody(world, { type: 'static' });
    const shape = { type: 'circle', radius: 1 } as const;
    const first = addCollider(world, body, { shape, density: 1 });
    const second = addCollider(world, body, { shape, offset: [6, 0], density: 1 });
    const index = createQueryIndex(world);
    const motion = { angularDisplacement: [angle], pivot: [0, 0] };
    const ignoreSeparating = { ...motion, stopAtPenetration: false };

    expect(shapeCastBody(world, body, shape, [0.5, 0], [10, 0], motion)).toMatchObject({
      collider: first,
      fraction: 0,
      initialOverlap: true,
    });
    expect(shapeCastBody(world, body, shape, [0.5, 0], [-10, 0], ignoreSeparating)).toMatchObject({
      collider: first,
      fraction: 0,
      initialOverlap: true,
    });
    const hit = shapeCastBody(world, body, shape, [0.5, 0], [10, 0], ignoreSeparating);
    expect(hit).toMatchObject({ collider: second, initialOverlap: false });
    const sceneHit = shapeCast(world, shape, [0.5, 0], [10, 0], ignoreSeparating);
    expect(sceneHit).toMatchObject({ collider: second, initialOverlap: false });
    expect(hit?.fraction).toBeCloseTo(sceneHit!.fraction, 8);
    expect(index.shapeCastBody(body, shape, [0.5, 0], [10, 0], ignoreSeparating)).toEqual(hit);
    expect(
      shapeCastBody(world, body, shape, [0.5, 0], [10, 0], {
        ...ignoreSeparating,
        maxFraction: 0.3,
      })
    ).toBeUndefined();
  });

  it('rejects a non-boolean stopAtPenetration on an empty target body', () => {
    const world = createWorld({ dims: 2 });
    const body = addBody(world, { type: 'static' });
    expect(() =>
      shapeCastBody(world, body, { type: 'circle', radius: 1 }, [0, 0], [1, 0], {
        stopAtPenetration: 'invalid' as unknown as boolean,
      })
    ).toThrow(new TypeError('stopAtPenetration must be boolean'));
  });

  it('sweeps compound bodies with castBody and castBodyAll in 2D and 3D without mutating or waking them', () => {
    for (const dims of [2, 3] as const) {
      const w = createWorld({ dims, gravity: dims === 2 ? [0, 0] : [0, 0, 0] });
      const mover = addBody(w, {
        type: 'dynamic',
        position: dims === 2 ? [0, 0] : [0, 0, 0],
      });
      const [back, front] = addColliders(w, mover, [
        {
          shape: dims === 2 ? { type: 'circle', radius: 0.5 } : { type: 'sphere', radius: 0.5 },
          offset: dims === 2 ? [-1, 0] : [-1, 0, 0],
          density: 1,
        },
        {
          shape: dims === 2 ? { type: 'circle', radius: 0.5 } : { type: 'sphere', radius: 0.5 },
          offset: dims === 2 ? [1, 0] : [1, 0, 0],
          density: 1,
        },
      ]);
      const wallA = addCollider(
        w,
        addBody(w, { type: 'static', position: dims === 2 ? [5, 0] : [5, 0, 0] }),
        {
          shape:
            dims === 2
              ? { type: 'rectangle', halfExtents: [0.5, 2] }
              : { type: 'box', halfExtents: [0.5, 2, 2] },
          density: 1,
        }
      );
      const wallB = addCollider(
        w,
        addBody(w, { type: 'static', position: dims === 2 ? [8, 0] : [8, 0, 0] }),
        {
          shape:
            dims === 2
              ? { type: 'rectangle', halfExtents: [0.5, 2] }
              : { type: 'box', halfExtents: [0.5, 2, 2] },
          density: 1,
        }
      );
      sleepBody(w, mover);
      const before = checksum(w);
      const idx = createQueryIndex(w);
      const disp = dims === 2 ? [10, 0] : [10, 0, 0];

      // Front sphere at x = 1 + 0.5 = 1.5 hits wallA left face at x = 4.5 -> travel 3.0 -> fraction 0.3
      const hit = castBody(w, mover, disp)!;
      expect(hit.sourceCollider).toBe(front!);
      expect(hit.collider).toBe(wallA);
      expect(hit.fraction).toBeCloseTo(0.3, 6);
      expect(idx.castBody(mover, disp)).toEqual(hit);

      // castBodyAll collects every part-obstacle pair sorted by fraction
      const all = castBodyAll(w, mover, disp);
      expect(all.map((h) => [h.sourceCollider, h.collider])).toEqual([
        [front!, wallA],
        [back!, wallA],
        [front!, wallB],
        [back!, wallB],
      ]);
      expect(all[1]!.fraction).toBeCloseTo(0.5, 6);
      expect(idx.castBodyAll(mover, disp)).toEqual(all);

      // Hypothetical position override shifts the sweep without mutating world or waking body
      const shifted = castBody(w, mover, disp, { position: dims === 2 ? [1, 0] : [1, 0, 0] })!;
      expect(shifted.sourceCollider).toBe(front!);
      expect(shifted.fraction).toBeCloseTo(0.2, 6);
      expect(idx.castBody(mover, disp, { position: dims === 2 ? [1, 0] : [1, 0, 0] })).toEqual(
        shifted
      );

      // Never wakes body or mutates solver/world state across all castBody / castBodyAll queries
      expect(isSleeping(w, mover)).toBe(true);
      expect(checksum(w)).toBe(before);

      // Disabling front collider causes back collider to hit first at fraction 0.5
      setColliderEnabled(w, front!, false);
      const backOnly = castBody(w, mover, disp)!;
      expect(backOnly.sourceCollider).toBe(back!);
      expect(backOnly.fraction).toBeCloseTo(0.5, 6);
      // Captured index still reflects pre-disable state until refresh
      expect(idx.castBody(mover, disp)!.sourceCollider).toBe(front!);
      idx.refresh();
      expect(idx.castBody(mover, disp)!.sourceCollider).toBe(back!);
    }
  });

  it('supports rotating castBody around the body pivot and endRotation on off-center parts', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const arm = addBody(w, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [0, 0, 0] });
    const tip = addCollider(w, arm, {
      shape: { type: 'sphere', radius: 0.25 },
      offset: [2, 0, 0],
      density: 1,
      contributesMass: false,
    });
    const post = addCollider(w, addBody(w, { type: 'static', position: [0, 2, 0] }), {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
    });

    // Rotating +90 deg around +Z swings tip from (2, 0, 0) into post at (0, 2, 0).
    // Exact contact angle: thetaHit = pi/2 - 2*asin(0.5 / (2*2)) = pi/2 - 2*asin(0.125).
    const thetaHit = Math.PI / 2 - 2 * Math.asin(0.125);
    const expectedSlerp = thetaHit / (Math.PI / 2);
    const tanHalf = Math.tan(thetaHit / 2);
    const s = Math.sin(Math.PI / 4);
    const c = Math.cos(Math.PI / 4);
    const expectedNlerp = tanHalf / (s + tanHalf * (1 - c));

    const rotHit = castBody(w, arm, [0, 0, 0], { angularDisplacement: [0, 0, Math.PI / 2] })!;
    expect(rotHit.sourceCollider).toBe(tip);
    expect(rotHit.collider).toBe(post);
    expect(rotHit.fraction).toBeCloseTo(expectedSlerp, 4);

    const q90 = [Math.cos(Math.PI / 4), 0, 0, Math.sin(Math.PI / 4)];
    const endHit = castBody(w, arm, [0, 0, 0], { endRotation: q90 })!;
    expect(endHit.sourceCollider).toBe(tip);
    expect(endHit.collider).toBe(post);
    expect(endHit.fraction).toBeCloseTo(expectedNlerp, 4);
  });

  it('supports raycastBody, shapeCastBody, projectPointOnBody, collideMoverBody on disabled bodies, large coordinates and QueryIndex', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const target = addBody(w, { type: 'static', position: [1e12, 0, 0] });
    const c1 = addCollider(w, target, {
      shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
      offset: [0, 0, 0],
      density: 1,
    });
    const c2 = addCollider(w, target, {
      shape: { type: 'sphere', radius: 0.5 },
      offset: [2, 0, 0],
      density: 1,
    });
    // Add an unrelated obstacle closer to ray origin to verify single-body isolation
    addCollider(w, addBody(w, { type: 'static', position: [1e12, 1.5, 0] }), {
      shape: { type: 'box', halfExtents: [5, 0.25, 5] },
      density: 1,
    });

    // Disable target body: direct single-body queries still see its enabled colliders
    setBodyEnabled(w, target, false);
    const idx = createQueryIndex(w);

    // Large-coordinate raycastBody ignores intervening obstacle and preserves full precision
    const rHit = raycastBody(w, target, [1e12, 3, 0], [0, -1, 0], 10, { features: true })!;
    expect(rHit.collider).toBe(c1);
    expect(rHit.distance).toBeCloseTo(2.5, 10);
    expect(rHit.point[1]).toBeCloseTo(0.5, 10);
    expect(rHit.feature?.type).toBe('face');
    expect(idx.raycastBody(target, [1e12, 3, 0], [0, -1, 0], 10, { features: true })).toEqual(rHit);

    // Hollow ray starting inside c1 exits cleanly
    const exit = raycastBody(w, target, [1e12, 0, 0], [0, 1, 0], 10, { solid: false })!;
    expect(exit.collider).toBe(c1);
    expect(exit.distance).toBeCloseTo(0.5, 10);

    // shapeCastBody at large coordinates ignores unrelated obstacle
    const sHit = shapeCastBody(
      w,
      target,
      { type: 'sphere', radius: 0.25 },
      [1e12 + 2, 3, 0],
      [0, -6, 0]
    )!;
    expect(sHit.collider).toBe(c2);
    expect(sHit.distance).toBeCloseTo(2.25, 6);
    expect(
      idx.shapeCastBody(target, { type: 'sphere', radius: 0.25 }, [1e12 + 2, 3, 0], [0, -6, 0])
    ).toEqual(sHit);

    // projectPointOnBody solid and hollow feature modes
    const solidProj = projectPointOnBody(w, target, [1e12 + 0.1, 0.2, 0])!;
    expect(solidProj.collider).toBe(c1);
    expect(solidProj.inside).toBe(true);
    expect(solidProj.distance).toBe(0);

    const featProj = projectPointOnBody(w, target, [1e12 + 0.1, 0.2, 0], { solid: false })!;
    expect(featProj.collider).toBe(c1);
    expect(featProj.inside).toBe(true);
    expect(featProj.distance).toBeCloseTo(0.3, 10);
    expect(featProj.feature.type).toBe('face');
    expect(idx.projectPointOnBody(target, [1e12 + 0.1, 0.2, 0], { solid: false })).toEqual(
      featProj
    );

    // collideMoverBody + planeCapacity truncation
    const planes = collideMoverBody(w, target, { type: 'sphere', radius: 0.6 }, [1e12 + 1, 0, 0]);
    expect(planes).toHaveLength(2);
    expect(
      collideMoverBody(w, target, { type: 'sphere', radius: 0.6 }, [1e12 + 1, 0, 0], {
        planeCapacity: 1,
      })
    ).toHaveLength(1);
    expect(
      collideMoverBody(w, target, { type: 'sphere', radius: 0.6 }, [1e12 + 1, 0, 0], {
        planeCapacity: 0,
      })
    ).toEqual([]);

    // QueryIndex snapshot isolation across live body moves & removal
    setPosition(w, target, [0, 100, 0]);
    expect(idx.raycastBody(target, [1e12, 3, 0], [0, -1, 0])?.collider).toBe(c1);
    removeBody(w, target);
    expect(() => raycastBody(w, target, [0, 0, 0], [0, -1, 0])).toThrow(
      /not a live body in this world/
    );
    expect(idx.raycastBody(target, [1e12, 3, 0], [0, -1, 0])?.collider).toBe(c1);
    idx.refresh();
    expect(() => idx.raycastBody(target, [1e12, 3, 0], [0, -1, 0])).toThrow(
      /not a live body in this world/
    );
  });

  it('matches Box3D 0.1.0 body-transform.b3rec ray, sphere cast and capsule mover queries with bodyFrame origin', () => {
    const bytes = fixture('body-transform.b3rec');
    const reference = rows('body-transform.txt');
    const poses = rows('body-poses.txt').map((r) => r.map(Number));
    const recorded = replayBoxRecording(bytes);
    const { world, history } = recorded;
    // Frame 4 disables the compound body (with offset mass frame) while still allowing direct body queries
    seekFrame(world, history, 4);
    const body = [...recorded.bodies.values()][0]!;
    const frame4 = recorded.massHistory.get(4)!.bodyFrames?.get(body);
    if (frame4) {
      world.bodies.massFrames ??= new Map();
      world.bodies.massFrames.set(body, {
        position: [...frame4.center],
        rotation: [...frame4.rotation],
      });
    }
    const idx = createQueryIndex(world);

    const ball = { type: 'sphere' as const, radius: 0.2 };
    const capsule = { type: 'capsule' as const, radius: 0.3, halfHeight: 0.25 };
    const rayPaths = [
      [0.75, 3, 0, -6, 1],
      [2, 3, 0, -6, 1],
      [-1, 3, 0, -6, 1],
      [4.25, 3, 0, -6, 1],
      [0.75, 3, 0, -6, 0.38],
      [0.75, 3, 0, -6, 0.4],
      [0.75, 3, 0, -6, 0.45],
    ];
    const moverPaths = [
      [1.42, 0, 0, 5],
      [1.42, 0, 0, 1],
      [1.42, 0, 0, 0],
      [-0.34, 0.18, 0, 5],
      [0.75, 0, 0, 5],
      [2, 0, 0, 5],
      [4.65, 0, 0, 5],
    ];

    for (let pi = 0; pi < Math.min(3, poses.length); pi++) {
      const pose = poses[pi]!;
      const poseId = String(pose[0]!);
      const position = pose.slice(1, 4);
      const q = quaternionNormalize(pose.slice(4));
      const worldPoint = (local: readonly number[]) =>
        quaternionRotate([...q], [...local]).map((x, k) => x + position[k]!);
      const worldDir = (local: readonly number[]) => quaternionRotate([...q], [...local]);

      for (const [k, p] of rayPaths.entries()) {
        const origin = worldPoint(p.slice(0, 3));
        const translation = worldDir([0, p[3]!, 0]);
        const maxFraction = p[4]!;
        const refRay = reference.find(
          (r) => r[0] === poseId && r[1] === String(k) && r[2] === '0'
        )!;
        const rHit = raycastBody(world, body!, origin, translation, Math.abs(p[3]!) * maxFraction, {
          bodyPosition: position,
          bodyRotation: q,
          bodyFrame: 'origin',
        });
        expect(!!rHit).toBe(refRay[3] === '1');
        if (rHit) {
          expect(rHit.distance / Math.abs(p[3]!)).toBeCloseTo(Number(refRay[6]), 5);
          expect(
            idx.raycastBody(body!, origin, translation, Math.abs(p[3]!) * maxFraction, {
              bodyPosition: position,
              bodyRotation: q,
              bodyFrame: 'origin',
            })
          ).toEqual(rHit);
        }

        const refSphere = reference.find(
          (r) => r[0] === poseId && r[1] === String(k) && r[2] === '1'
        )!;
        const sHit = shapeCastBody(world, body!, ball, origin, translation, {
          maxFraction,
          linearSlop: 0.005,
          canEncroach: false,
          slide: true,
          bodyPosition: position,
          bodyRotation: q,
          bodyFrame: 'origin',
        });
        expect(!!sHit).toBe(refSphere[3] === '1');
        if (sHit) expect(sHit.fraction).toBeCloseTo(Number(refSphere[6]), 5);
      }

      for (const [mIdx, m] of moverPaths.entries()) {
        const origin = worldPoint(m.slice(0, 3));
        const cap = m[3]!;
        // Match reference mover row index in body-transform.txt (skipping mask-filtered index 3)
        const refIdx = mIdx < 3 ? mIdx : mIdx + 1;
        const refMover = reference.find(
          (r) => r[0] === poseId && r[1] === String(refIdx) && r[2] === '4'
        )!;
        const planes = collideMoverBody(world, body!, capsule, origin, {
          rotation: q,
          planeCapacity: cap,
          bodyPosition: position,
          bodyRotation: q,
          bodyFrame: 'origin',
        });
        expect(planes.length).toBe(Number(refMover[3]));
        expect(
          idx.collideMoverBody(body!, capsule, origin, {
            rotation: q,
            planeCapacity: cap,
            bodyPosition: position,
            bodyRotation: q,
            bodyFrame: 'origin',
          })
        ).toEqual(planes);
      }
    }
  });

  it('rejects invalid options and arguments atomically', () => {
    const w = createWorld({ dims: 3 });
    const b = addBody(w, { type: 'static' });
    addCollider(w, b, { shape: { type: 'sphere', radius: 1 }, density: 1 });

    expect(() => raycastBody(w, b, [0, 0, 0], [0, 0, 0])).toThrow();
    expect(() =>
      raycastBody(w, b, [0, 2, 0], [0, -1, 0], 10, { bodyFrame: 'bad' as 'solver' })
    ).toThrow(/frame/);
    expect(() =>
      shapeCastBody(w, b, { type: 'sphere', radius: 0.5 }, [0, 2, 0], [0, -2, 0], {
        maxFraction: 0,
      })
    ).toThrow(/maxFraction/);
    expect(() =>
      collideMoverBody(w, b, { type: 'sphere', radius: 0.5 }, [0, 0, 0], { planeCapacity: -1 })
    ).toThrow(/planeCapacity/);
    expect(() =>
      collideMoverBody(w, b, { type: 'halfSpace', normal: [0, 1, 0] }, [0, 0, 0])
    ).toThrow(/finite/);
    expect(() => castBody(w, b, [Number.NaN, 0, 0])).toThrow();
  });
});
