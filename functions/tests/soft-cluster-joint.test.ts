import { describe, it, expect } from 'bun:test';
import {
  addSoftClusterJoint,
  addSoftCluster,
  addSoftBody,
  addBody,
  createWorld,
  softState,
  softClusterFrame,
  setPosition,
  setLinearVelocity,
  stepSoftBodies,
  createWasmSoftStepper,
  getLinearVelocity,
  getAngularVelocity,
  setSoftClusterPinned,
  setSoftClusterTarget,
  removeSoftClusterJoint,
  isSoftClusterJointLive,
  removeSoftCluster,
  removeBody,
  checksum,
  setBodySolverOptions,
  setAxisLocks,
  addJoint,
  step,
  isSleeping,
  type SoftClusterJointOptions,
} from '../src/index';

const dt = 1 / 120;
const scalar = createWasmSoftStepper({ simd: 'off' }),
  simd = createWasmSoftStepper({ simd: 'required' });
function close(actual: ArrayLike<number>, expected: readonly number[], digits = 9) {
  expect(actual.length).toBe(expected.length);
  for (const [i, x] of expected.entries()) expect(actual[i]).toBeCloseTo(x, digits);
}

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const z = (x: number) => (dims === 2 ? [x] : [0, 0, x]);
  const rotation = (t: number) => (dims === 2 ? [t] : [Math.cos(t / 2), 0, 0, Math.sin(t / 2)]);
  const w0 = () => createWorld({ dims, gravity: v(0, 0) });
  const base = [v(-1, 0), v(1, 0), v(0, -1), v(0, 1), v(0, 0, -1), v(0, 0, 1)].slice(0, 2 * dims);
  const n = base.length,
    ids = base.map((_, i) => i);
  const scene = () => {
    const w = w0();
    const s = addSoftBody(w, { positions: [...base, v(10, 10)] });
    const c = addSoftCluster(s, ids);
    return { w, s, c };
  };
  const pivot = dims === 2 ? 'revolute' : 'spherical';
  const probe = (
    options: SoftClusterJointOptions,
    offset: number,
    pinned = false,
    advance: typeof stepSoftBodies = stepSoftBodies
  ) => {
    const { w, s, c } = scene();
    if (pinned) setSoftClusterPinned(c, true);
    const length =
      options.type === 'rope' || options.type === 'spring' || options.type === 'distance';
    const h = addBody(w, {
      type: 'dynamic',
      position: v(offset, length ? -1 : 0),
      mass: 1,
      linearVelocity: v(0, -(n + 1)),
    });
    const joint = addSoftClusterJoint(c, h, { ...options, anchorA: v(offset, 0) });
    const report = advance(w, [s], dt, { iterations: 1, clusterJoints: [joint] });
    return { h, w, s, c, report, r: report.clusterJoints![0]!, vy: getLinearVelocity(w, h)[1]! };
  };
  describe(dims + 'D cluster joints', () => {
    it('matches the free pivot, fixed, hinge, slider and rope probes against Rapier 0.21.0', () => {
      const modes: SoftClusterJointOptions[] = [
        { type: pivot },
        { type: 'spherical' },
        { type: 'fixed' },
        { type: 'prismatic', axis: v(1, 0) },
        { type: 'rope', maxLength: 1 },
        { type: 'distance', restLength: 1 },
      ];
      if (dims === 3) modes.push({ type: 'hinge', axis: v(0, 0, 1) });
      for (const mode of modes)
        for (const x of [0, 1]) {
          const { r, vy, s } = probe(mode, x);
          const rotate = x && mode.type !== 'fixed' && mode.type !== 'prismatic';
          const impulse = (n + 1) / (1 + 1 / n + (rotate ? 0.25 : 0));
          const expected = rotate ? (dims === 2 ? -1.6666667461395264 : -2.058823585510254) : -1;
          expect(vy).toBeCloseTo(expected, 6);
          expect(vy).toBeCloseTo(impulse - n - 1, 10);
          close(r.b.impulse, v(0, impulse));
          close(r.a.impulse, v(0, -impulse));
          close(r.b.angularImpulse, z(x && !rotate ? -impulse : 0));
          close(r.a.angularImpulse, z(rotate ? -impulse : 0));
          const { velocities } = softState(s);
          const omega = rotate ? -impulse / 4 : 0;
          for (const [i, p] of base.entries()) {
            const value = v(-p[1]! * omega, -impulse / n + p[0]! * omega);
            close(r.a.particleImpulses![i]!, value);
            close(velocities[i]!, value);
          }
          close(velocities[n]!, v(0, 0));
        }
    });

    it('integrates spring damping implicitly and matches native velocity without additional iterations', () => {
      for (const x of [0, 1]) {
        const { vy, r } = probe({ type: 'spring', restLength: 1, stiffness: 120, damping: 10 }, x);
        const observed =
          dims === 2
            ? [-4.588785171508789, -4.59706974029541]
            : [-6.420326232910156, -6.432083606719971];
        const g = dt * (10 + 120 * dt),
          J = (g * (n + 1)) / (1 + g * (1 + 1 / n + (x * x) / 4));
        expect(vy).toBeCloseTo(observed[x]!, 6);
        expect(vy).toBeCloseTo(J - n - 1, 10);
        close(r.b.impulse, v(0, J));
      }
    });

    it('pins the selection and gives equal support reactions with TS and WASM', () => {
      const run = (advance: typeof stepSoftBodies) => {
        const { vy, r, w, report } = probe({ type: pivot }, 1, true, advance);
        expect(vy).toBeCloseTo(0, 12);
        close(r.a.impulse, v(0, -(n + 1)));
        close(r.a.angularImpulse, z(-(n + 1)));
        return [report, checksum(w)];
      };
      const baseline = run(stepSoftBodies);
      expect(run(scalar)).toEqual(baseline);
      expect(run(simd)).toEqual(baseline);
    });

    it('matches the differential of a deformed mass-weighted frame with an arbitrary velocity field', () => {
      const w = w0();
      const s = addSoftBody(w, { positions: base, masses: ids.map((i) => i + 1) });
      const c = addSoftCluster(s, ids);
      const center = v(1, 2, 3);
      const t = 1.7;
      const pos = base.map(([x, y, q]) =>
        v(
          center[0]! + 1.1 * x! * Math.cos(t) - 0.8 * y! * Math.sin(t),
          center[1]! + 1.1 * x! * Math.sin(t) + 0.8 * y! * Math.cos(t),
          3 + (q ?? 0) * 1.3 + 0.2 * x!
        )
      );
      const vel = ids.map((i) => v(Math.cos(i * 1.7), i * i * 0.12, Math.sin(i)));
      for (const i of ids) setLinearVelocity(w, s.particles[i]!, vel[i]!);
      const at = (h: number) => {
        for (const i of ids)
          setPosition(
            w,
            s.particles[i]!,
            pos[i]!.map((x, j) => x + h * vel[i]![j]!)
          );
        return softClusterFrame(c);
      };
      const start = at(-1e-6),
        end = at(1e-6),
        mid = at(0);
      close(
        mid.velocity,
        mid.position.map((_, i) => (end.position[i]! - start.position[i]!) / 2e-6),
        7
      );
      const q = mid.rotation!;
      const dq = q.map((_, i) => (end.rotation![i]! - start.rotation![i]!) / 2e-6);
      const angular =
        dims === 2
          ? dq
          : [0, 1, 2].map((i) => {
              const j = ((i + 1) % 3) + 1,
                k = ((i + 2) % 3) + 1;
              return (
                2 * (-dq[0]! * q[i + 1]! + dq[i + 1]! * q[0]! - dq[j]! * q[k]! + dq[k]! * q[j]!)
              );
            });
      close(mid.angularVelocity!, angular, 6);
    });

    it('passes angular momentum from a spinning rigid body through the fitted frame', () => {
      const { w, s, c } = scene();
      const h = addBody(w, {
        type: 'dynamic',
        mass: 3,
        inertia: dims === 2 ? [2] : [2, 2, 2],
        angularVelocity: z(3),
      });
      const joint = addSoftClusterJoint(c, h, { type: 'fixed' });
      const { clusterJoints } = stepSoftBodies(w, [s], dt, {
        clusterJoints: [joint],
        iterations: 1,
      });
      close(getAngularVelocity(w, h), z(1));
      close(clusterJoints![0]!.b.angularImpulse, z(-4));
      close(clusterJoints![0]!.a.angularImpulse, z(4));
      const { velocities } = softState(s);
      for (const [i, p] of base.entries()) close(velocities[i]!, v(-p[1]!, p[0]!));
      close(softClusterFrame(c).rotation!, rotation(Math.atan(dt)));
    });

    it('follows prescribed kinematic motion, with a free sliding axis or spin axis', () => {
      const { w, s, c } = scene();
      setSoftClusterPinned(c, true);
      setSoftClusterTarget(c, v(2 * dt, 3 * dt));
      const h = addBody(w, { type: 'dynamic', mass: 1, linearVelocity: v(7, -1) });
      const joint = addSoftClusterJoint(c, h, { type: 'prismatic', axis: v(1, 0) });
      stepSoftBodies(w, [s], dt, { clusterJoints: [joint] });
      close(getLinearVelocity(w, h), v(7, 3));
      const free = addBody(w, {
        position: softClusterFrame(c).position,
        type: 'dynamic',
        mass: 1,
        inertia: dims === 2 ? [1] : [1, 1, 1],
        angularVelocity: dims === 2 ? [2] : [4, 5, 2],
      });
      const hinge = addSoftClusterJoint(
        c,
        free,
        dims === 2 ? { type: 'revolute' } : { type: 'hinge', axis: v(0, 0, 1) }
      );
      stepSoftBodies(w, [s], dt, { clusterJoints: [hinge] });
      close(getAngularVelocity(w, free), z(2));
    });

    it('enforces a slack unilateral rope only when the step would exceed its limit', () => {
      for (const speed of [1, -0.5, -3]) {
        const { w, s, c } = scene();
        const h = addBody(w, {
          type: 'dynamic',
          mass: 1,
          position: v(0, -1 + dt),
          linearVelocity: v(0, speed),
        });
        const rope = addSoftClusterJoint(c, h, { type: 'rope', maxLength: 1 });
        const report = stepSoftBodies(w, [s], dt, { clusterJoints: [rope] });
        const j = Math.max(0, -speed - 1) / (1 + 1 / n);
        close(report.clusterJoints![0]!.b.impulse, v(0, j));
      }
    });

    it('couples two mobile clusters and merges overlapping membership before taking the effective mass', () => {
      const { w, s, c } = scene();
      const other = addSoftBody(w, { positions: base, particleMass: 2 });
      const b = addSoftCluster(other, ids);
      for (const h of other.particles) setLinearVelocity(w, h, v(0, -3));
      const j = addSoftClusterJoint(c, b, { type: 'spherical' });
      const hit = stepSoftBodies(w, [s, other], dt, { clusterJoints: [j] }).clusterJoints![0]!;
      close(hit.a.impulse, v(0, -2 * n));
      close(hit.b.impulse, v(0, 2 * n));
      close(softClusterFrame(c).velocity, v(0, -2));
      close(softClusterFrame(b).velocity, v(0, -2));

      const shared = addSoftBody(w, { positions: [v(-1, 0), v(0, 0), v(1, 0)] });
      const l = addSoftCluster(shared, [0, 1]),
        r = addSoftCluster(shared, [1, 2]);
      const link = addSoftClusterJoint(l, r, { type: 'distance', restLength: 1 });
      setLinearVelocity(w, shared.particles[2]!, v(2, 0));
      const result = stepSoftBodies(w, [s, other, shared], dt, { clusterJoints: [link] })
        .clusterJoints![0]!;
      close(result.b.impulse, v(-2, 0));
      close(softState(shared).velocities[1]!, v(0, 0));
      close(softState(shared).velocities[0]!, v(1, 0));
      close(softState(shared).velocities[2]!, v(1, 0));
    });

    it('wakes the full rigid island, shares the larger iteration budget and respects locked axes', () => {
      const w = w0();
      const h = addBody(w, { type: 'dynamic', mass: 1 }),
        h2 = addBody(w, { type: 'dynamic', mass: 1 });
      addJoint(w, { type: 'fixed', bodyA: h, bodyB: h2, anchorA: v(0, 0) });
      setBodySolverOptions(w, h2, { additionalPgsIterations: 50 });
      setAxisLocks(w, h, { translation: dims === 2 ? [true, false] : [true, false, false] });
      for (let i = 0; i < 25; i++) step(w, 1 / 30);
      expect(isSleeping(w, h)).toBe(true);
      const s = addSoftBody(w, { positions: base, pinned: ids });
      const c = addSoftCluster(s, ids);
      setSoftClusterTarget(c, v(dt, 2 * dt));
      const joint = addSoftClusterJoint(c, h, { type: 'spherical' });
      const report = stepSoftBodies(w, [s], dt, { clusterJoints: [joint], iterations: 1 });
      expect(report.iterations).toBe(51);
      for (const body of [h, h2]) {
        expect(isSleeping(w, body)).toBe(false);
        close(getLinearVelocity(w, body), v(0, 2));
      }
    });

    it('holds a partly pinned unequal-mass cluster under sustained gravity', () => {
      const w = createWorld({ dims, gravity: v(0, -10) });
      const s = addSoftBody(w, { positions: [v(-1, 0), v(1, 0)], pinned: [0], masses: [1, 3] });
      const c = addSoftCluster(s, [0, 1]);
      const h = addBody(w, { type: 'static', position: v(0.5, 0) });
      const joint = addSoftClusterJoint(c, h, { type: 'spherical' });
      for (let i = 0; i < 60; i++) {
        const r = stepSoftBodies(w, [s], dt, { clusterJoints: [joint], iterations: 1 })
          .clusterJoints![0]!;
        close(r.b.impulse, v(0, -40 * dt));
        close(r.a.particleImpulses![1]!, v(0, 30 * dt));
        close(r.a.particleImpulses![0]!, v(0, 10 * dt));
      }
      close(softClusterFrame(c).position, v(0.5, 0));
    });

    it('enforces a local frame alignment over many steps and accepts planar spatial selections', () => {
      const w = w0();
      const s = addSoftBody(w, { positions: base.slice(0, 4) });
      const c = addSoftCluster(s, [0, 1, 2, 3]);
      const h = addBody(w, { type: 'static' });
      const joint = addSoftClusterJoint(c, h, {
        type: 'fixed',
        frameB: rotation(1.2),
        correction: 0.4,
      });
      for (let i = 0; i < 50; i++) {
        const r = stepSoftBodies(w, [s], dt, { clusterJoints: [joint], iterations: 1 })
          .clusterJoints![0]!;
        if (i === 0) expect(r.angleError).toBeCloseTo(1.2, 10);
        if (i === 49) expect(r.angleError).toBeLessThan(1e-9);
      }
      close(softClusterFrame(c).rotation!, rotation(1.2));
    });

    it('conserves the wrench for an unequal-mass deformed selection with an offset pivot', () => {
      const w = w0();
      const s = addSoftBody(w, { positions: base, masses: ids.map((i) => i + 1) });
      const c = addSoftCluster(s, ids);
      base.forEach((p, i) =>
        setPosition(
          w,
          s.particles[i]!,
          v(2 * p[0]! + 0.15 * p[1]!, p[1]! - 0.4 * p[0]!, 0.8 * (p[2] ?? 0) + 0.3 * p[0]!)
        )
      );
      const h = addBody(w, {
        type: 'dynamic',
        position: v(0.8, 0.5, 0.2),
        mass: 1,
        inertia: dims === 2 ? [0.5] : [0.5, 0.5, 0.5],
        linearVelocity: v(1, 2, 3),
      });
      const joint = addSoftClusterJoint(c, h, {
        type: 'spherical',
        anchorA: v(0.7, -0.4, 0.6),
        anchorB: v(-0.2, 0.1, 0.3),
      });
      const r = stepSoftBodies(w, [s], dt, { clusterJoints: [joint] }).clusterJoints![0]!;
      const linear = [0, 0, 0],
        moment = [0, 0, 0];
      for (const side of [r.a, r.b]) {
        for (let j = 0; j < 3; j++) {
          const k = (j + 1) % 3,
            l = (j + 2) % 3;
          linear[j]! += side.impulse[j] ?? 0;
          moment[j]! +=
            (side.center[k] ?? 0) * (side.impulse[l] ?? 0) -
            (side.center[l] ?? 0) * (side.impulse[k] ?? 0);
          moment[j]! +=
            dims === 2 ? (j === 2 ? side.angularImpulse[0]! : 0) : side.angularImpulse[j]!;
        }
      }
      close(linear, [0, 0, 0], 7);
      close(moment, [0, 0, 0], 7);
    });

    it('chooses the free motion direction when a slack rope starts with coincident anchors', () => {
      const { w, s, c } = scene();
      const h = addBody(w, { type: 'dynamic', mass: 1, linearVelocity: v(0, 3) });
      const joint = addSoftClusterJoint(c, h, { type: 'rope', maxLength: dt });
      const reaction = stepSoftBodies(w, [s], dt, { clusterJoints: [joint] }).clusterJoints![0]!;
      close(reaction.b.impulse, v(0, -2 / (1 + 1 / n)));
    });

    it('validates lifecycle, descriptors and singular fits before mutation', () => {
      const { w, s, c } = scene();
      const h = addBody(w, { type: 'dynamic', mass: 1 });
      const anchor = v(1, 0);
      const joint = addSoftClusterJoint(c, h, { type: 'spherical', anchorA: anchor });
      anchor[0] = 10;
      expect(joint.options.anchorA![0]).toBe(1);
      expect(isSoftClusterJointLive(joint)).toBe(true);
      for (const bad of [
        { type: 'bad' },
        { type: 'spring', restLength: 1, stiffness: -1 },
        { type: 'distance', restLength: NaN },
        { type: 'rope', maxLength: 0 },
        { type: 'fixed', axis: [1] },
        { type: 'prismatic', axis: v(0, 0) },
        { type: 'prismatic' },
        { type: 'hinge' },
        { type: 'spring', restLength: 1, stiffness: 10, correction: 0.5 },
        { type: 'spherical', anchorA: [1] },
        { type: 'spherical', correction: 2 },
      ])
        expect(() => addSoftClusterJoint(c, h, bad as never)).toThrow();
      expect(() => addSoftClusterJoint(c, c, { type: 'fixed' })).toThrow();
      expect(() => addSoftClusterJoint(c, s.particles[0]!, { type: 'spherical' })).toThrow();
      const before = checksum(w);
      expect(() => stepSoftBodies(w, [s], dt, { clusterJoints: [joint, joint] })).toThrow();
      expect(() => stepSoftBodies(w, [], dt, { clusterJoints: [joint] })).toThrow();
      expect(checksum(w)).toEqual(before);
      for (const i of ids) setPosition(w, s.particles[i]!, v(0, 0));
      expect(softClusterFrame(c).rotation).toBeNull();
      const collapsed = checksum(w);
      expect(() => stepSoftBodies(w, [s], dt, { clusterJoints: [joint] })).toThrow();
      expect(checksum(w)).toEqual(collapsed);
      expect(removeSoftClusterJoint(joint)).toBe(true);
      expect(removeSoftClusterJoint(joint)).toBe(false);
      const center = addSoftClusterJoint(c, h, { type: 'spherical' });
      removeBody(w, h);
      expect(isSoftClusterJointLive(center)).toBe(false);
      const h2 = addBody(w, { type: 'static' });
      const center2 = addSoftClusterJoint(c, h2, { type: 'spherical' });
      removeSoftCluster(c);
      expect(isSoftClusterJointLive(center2)).toBe(false);
    });
  });
}
