import { describe, it, expect } from 'bun:test';
import {
  addSoftClusterJoint,
  addSoftCluster,
  addSoftBody,
  addBody,
  createWorld,
  softState,
  setPosition,
  setRotation,
  setAngularVelocity,
  stepSoftBodies,
  createWasmSoftStepper,
  getLinearVelocity,
  getAngularVelocity,
  setSoftClusterPinned,
  removeSoftClusterJoint,
  getSoftClusterJointControl,
  setSoftClusterJointMotor,
  setSoftClusterJointLimits,
  type JointAxisControl,
  type JointAxisMotor,
  type SoftClusterJointOptions,
} from '../src/index';

const dt = 1 / 120;
const scalar = createWasmSoftStepper({ simd: 'off' });
const simd = createWasmSoftStepper({ simd: 'required' });
const steppers = [stepSoftBodies, scalar, simd];
const modes: JointAxisMotor[] = [
  { speed: 3, damping: 120, maxEffort: 10000 },
  { speed: 3, damping: 12, maxEffort: 10000 },
  { speed: 3, damping: 120, maxEffort: 12 },
  { target: 0.4, stiffness: 1200, damping: 30, maxEffort: 10000 },
  { target: 0.4, stiffness: 1200, speed: 3, damping: 30, maxEffort: 10000 },
];

// Free payload X speeds (slider) and Z spin (hinge), one 1/120 s step
// in Rapier JS 0.21.0 with a real soft cluster proxy and one solver iteration.
// Each row pairs force and acceleration models. See SOFT_CLUSTERS.md.
const reference: Record<string, number[]> = {
  slider2: [
    0.8571428656578064, 1.0, 0.13953489065170288, 0.18181820213794708, 0.05000000447034836,
    0.05000000447034836, 1.6000001430511475, 2.0, 2.0, 2.5,
  ],
  hinge2: [
    0.8571428656578064, 1.0, 0.13953489065170288, 0.18181820213794708, 0.05000000447034836,
    0.05000000447034836, 1.6000001430511475, 2.0, 2.0, 2.5,
  ],
  slider3: [
    0.8999999761581421, 1.125, 0.1406250149011612, 0.20454548299312592, 0.05000000447034836,
    0.05000000447034836, 1.6363637447357178, 2.25, 2.045454502105713, 2.8125,
  ],
  hinge3: [
    0.8571428656578064, 1.0000001192092896, 0.1395348757505417, 0.18181821703910828,
    0.05000000074505806, 0.05000000074505806, 1.600000023841858, 2.000000238418579,
    1.9999998807907104, 2.500000238418579,
  ],
};

for (const d of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, d);
  const z = (w: number) => (d === 2 ? [w] : [0, 0, w]);
  const rotation = (r: number) => (d === 2 ? [r] : [Math.cos(r / 2), 0, 0, Math.sin(r / 2)]);
  const positions = [v(-1, 0), v(1, 0), v(0, -1), v(0, 1), v(0, 0, -1), v(0, 0, 1)].slice(0, 2 * d);
  const ids = positions.map((_, i) => i);
  const base = (angular: boolean, position = 0, speed = 0) => {
    const w = createWorld({ dims: d, gravity: v(0, 0) });
    const s = addSoftBody(w, { positions: [...positions, v(10, 10)] });
    const c = addSoftCluster(s, ids);
    const h = addBody(w, {
      type: 'dynamic',
      mass: 2,
      inertia: d === 2 ? [2] : [2, 2, 2],
      position: v(angular ? 0 : position, 0),
      rotation: rotation(angular ? position : 0),
      linearVelocity: v(angular ? 0 : speed, 0),
      angularVelocity: z(angular ? speed : 0),
    });
    const opts: SoftClusterJointOptions = angular
      ? d === 2
        ? { type: 'revolute' }
        : { type: 'hinge', axis: v(0, 0, 1) }
      : { type: 'prismatic', axis: v(1, 0) };
    const payload = () =>
      angular ? getAngularVelocity(w, h)[d === 2 ? 0 : 2]! : getLinearVelocity(w, h)[0]!;
    return { w, s, c, h, opts, payload };
  };
  for (const angular of [false, true]) {
    const kind = (angular ? 'hinge' : 'slider') + d;
    const probe = (control: JointAxisControl, position = 0, speed = 0) => {
      const setup = base(angular, position, speed);
      const { w, s, c, h, opts } = setup;
      const joint = addSoftClusterJoint(c, h, { ...opts, ...control });
      const advance = (step = stepSoftBodies, iterations = 1) =>
        step(w, [s], dt, { iterations, clusterJoints: [joint] }).clusterJoints![0]!;
      return { ...setup, joint, advance };
    };
    describe(kind, () => {
      it('matches the measured velocity, capped, servo and moving-target responses of both Rapier motor models', () => {
        for (const [i, mode] of modes.entries())
          for (const [j, model] of (['force', 'acceleration'] as const).entries()) {
            const { advance, payload, s } = probe({ motor: { ...mode, model } });
            const reaction = advance(steppers[(2 * i + j) % 3]);
            const speed = payload();
            expect(speed).toBeCloseTo(reference[kind]![2 * i + j]!, 6);
            const axis = reaction.axis!;
            expect(axis.motorImpulse).toBeCloseTo(2 * speed, 10);
            expect(axis.limitImpulse).toBe(0);
            const { velocities } = softState(s);
            const p = velocities
              .slice(0, positions.length)
              .reduce(
                (sum, u, i) =>
                  sum + (angular ? positions[i]![0]! * u[1]! - positions[i]![1]! * u[0]! : u[0]!),
                0
              );
            expect(p + 2 * speed).toBeCloseTo(0, 10);
            expect(axis.speed).toBeCloseTo(speed - p / (angular ? 4 : positions.length), 10);
          }
      });

      it('applies caps once across sweeps and separates the motor from the stop reaction', () => {
        for (const sign of [1, -1])
          for (const step of steppers) {
            const motor = { speed: sign * 3, maxEffort: 12 };
            const free = probe({ motor });
            const drive = free.advance(step, 48).axis!;
            expect(drive.motorEffort).toBeCloseTo(sign * 12, 10);
            expect(free.payload()).toBeCloseTo(sign * 0.05, 10);
            const blocked = probe({ motor, limits: [-0.1, 0.1] }, sign * 0.1);
            const stalled = blocked.advance(step, 48).axis!;
            expect(stalled.position).toBeCloseTo(sign * 0.1, 10);
            expect(stalled.motorEffort).toBeCloseTo(sign * 12, 10);
            expect(stalled.limitEffort).toBeCloseTo(-sign * 12, 10);
            expect(stalled.speed).toBeCloseTo(0, 10);
            expect(blocked.payload()).toBeCloseTo(0, 10);
            const damped = probe({ motor: { ...motor, damping: 2 }, limits: [0, 0] });
            const opposition = damped.advance(step).axis!;
            expect(opposition.motorEffort).toBeCloseTo(sign * 6, 10);
            expect(opposition.limitEffort).toBeCloseTo(-sign * 6, 10);
          }
      });

      it('matches a locked stop, predicts crossings and recovers pre-existing overshoot', () => {
        const locked = probe({ limits: [0, 0] }, 0, 3);
        const lock = locked.advance().axis!;
        expect(lock.initialSpeed).toBeCloseTo(3, 10);
        expect(lock.speed).toBeCloseTo(0, 10);
        expect(locked.payload()).toBeCloseTo(!angular && d === 3 ? 0.75 : 1, 9);
        expect(lock.limitImpulse).toBeCloseTo(2 * (locked.payload() - 3), 10);
        for (const sign of [-1, 1]) {
          const live = probe({ limits: [-0.1, 0.1] }, sign * 0.09, sign * 3);
          const report = live.advance().axis!;
          expect(report.speed).toBeCloseTo(sign * 1.2, 10);
          expect(report.position + dt * report.speed).toBeCloseTo(sign * 0.1, 10);
          expect(report.limitImpulse * sign).toBeLessThan(0);
          const recovery = probe({ limits: [-0.1, 0.1] }, sign * 0.15);
          expect(recovery.advance().axis!.speed).toBeCloseTo(-sign * 1.2, 10);
          const returning = probe({ limits: [-0.1, 0.1] }, sign * 0.1, -sign * 3);
          expect(returning.advance().axis!.limitImpulse).toBe(0);
        }
      });

      it('eliminates anchor coupling in one sweep and respects offset effective inertia', () => {
        const { w, s, c, h, opts, payload } = base(angular);
        setSoftClusterPinned(c, true);
        const anchor = angular ? v(-1, 0) : v(0, 1);
        setPosition(w, h, angular ? v(1, 0) : v(0, -1));
        const joint = addSoftClusterJoint(c, h, {
          ...opts,
          anchorB: anchor,
          motor: { speed: 3, maxEffort: 10000 },
        });
        const r = stepSoftBodies(w, [s], dt, { iterations: 1, clusterJoints: [joint] })
          .clusterJoints![0]!;
        expect(payload()).toBeCloseTo(3, 9);
        expect(r.axis!.motorImpulse).toBeCloseTo(angular ? 12 : 6, 9);
        expect(r.b.angularImpulse[d === 2 ? 0 : 2]).toBeCloseTo(angular ? 6 : 0, 9);
        expect(r.b.impulse[angular ? 1 : 0]).toBeCloseTo(6, 9);
        expect(r.a.impulse[angular ? 1 : 0]).toBeCloseTo(-6, 9);
        expect(r.a.angularImpulse[d === 2 ? 0 : 2]).toBeCloseTo(angular ? -12 : -6, 9);
      });

      it('replaces commands atomically, copies input arrays and releases both controls', () => {
        const limits = new Float64Array([-0.1, 0.1]);
        const motor = { speed: 1, maxEffort: 5 };
        const { advance, joint } = probe({ limits, motor });
        motor.speed = -3;
        limits[1] = 0;
        expect(getSoftClusterJointControl(joint)).toEqual({
          limits: [-0.1, 0.1],
          motor: { speed: 1, maxEffort: 5 },
        });
        expect(advance().axis!.motorEffort).toBeCloseTo(5, 10);
        setSoftClusterJointMotor(joint, { speed: -1, maxEffort: 12 });
        expect(advance().axis!.motorEffort).toBeCloseTo(-12, 10);
        setSoftClusterJointLimits(joint, [0, 0]);
        setSoftClusterJointMotor(joint);
        expect(getSoftClusterJointControl(joint)).toEqual({ limits: [0, 0] });
        for (const motor of [
          { speed: 1, maxEffort: -1 },
          { target: 1, maxEffort: 1 },
          { maxEffort: 1 },
          { speed: 0, maxEffort: 1, damping: 0 },
          { speed: 1, maxEffort: 1, model: 'fake' },
          { speed: Infinity, maxEffort: 1 },
        ])
          expect(() => setSoftClusterJointMotor(joint, motor as never)).toThrow();
        for (const bad of [[1, 0], [0, Infinity], [0]])
          expect(() => setSoftClusterJointLimits(joint, bad)).toThrow();
        if (angular) {
          expect(() =>
            setSoftClusterJointMotor(joint, { target: Math.PI, stiffness: 1, maxEffort: 1 })
          ).toThrow();
          expect(() => setSoftClusterJointLimits(joint, [-Math.PI, 0])).toThrow();
        }
        expect(getSoftClusterJointControl(joint)).toEqual({ limits: [0, 0] });
        setSoftClusterJointLimits(joint);
        expect(getSoftClusterJointControl(joint)).toEqual({});
        removeSoftClusterJoint(joint);
        expect(() => setSoftClusterJointMotor(joint)).toThrow();
        expect(() => getSoftClusterJointControl(joint)).toThrow();
      });
    });
  }
  it('uses the shortest angular path only without stops in ' + d + 'D', () => {
    const { w, c, h, s, opts } = base(true, 3.1);
    const joint = addSoftClusterJoint(c, h, {
      ...opts,
      motor: { target: -3.1, stiffness: 100, maxEffort: 10 },
    });
    const run = () =>
      stepSoftBodies(w, [s], dt, { clusterJoints: [joint] }).clusterJoints![0]!.axis!;
    expect(run().motorImpulse).toBeGreaterThan(0);
    setSoftClusterJointLimits(joint, [-3.13, 3.13]);
    expect(run().motorImpulse).toBeLessThan(0);
    const fixed = addSoftClusterJoint(c, h, { type: 'fixed' });
    expect(() => setSoftClusterJointLimits(fixed, [0, 1])).toThrow();
    expect(() => addSoftClusterJoint(c, h, { type: 'fixed', motor: modes[0] } as never)).toThrow();
  });

  it('transfers a capped torque between two mobile selections in ' + d + 'D', () => {
    const { w, s, c, opts } = base(true);
    const other = addSoftBody(w, { positions, particleMass: 2 });
    const target = addSoftCluster(other, ids);
    const joint = addSoftClusterJoint(c, target, { ...opts, motor: { speed: 1, maxEffort: 24 } });
    const result = simd(w, [s, other], dt, { clusterJoints: [joint], iterations: 16 })
      .clusterJoints![0]!;
    expect(result.axis!.motorImpulse).toBeCloseTo(0.2, 10);
    expect(result.axis!.speed).toBeCloseTo(0.2 * (1 / 4 + 1 / 8), 10);
    expect(result.a.angularImpulse.at(-1)).toBeCloseTo(-0.2, 10);
    expect(result.b.angularImpulse.at(-1)).toBeCloseTo(0.2, 10);
    expect(result.b.particleImpulses).toHaveLength(2 * d);
    for (const [i, impulse] of result.a.particleImpulses!.entries())
      for (const [j, x] of impulse.entries())
        expect(x + result.b.particleImpulses![i]![j]!).toBeCloseTo(0, 10);
  });

  if (d === 3)
    it('measures twist with independent axes and differentiates a tilted hinge', () => {
      const { w, c, h, s } = base(true);
      const a = Math.PI / 6;
      const run = (joint: ReturnType<typeof addSoftClusterJoint>) =>
        stepSoftBodies(w, [s], dt, { clusterJoints: [joint] }).clusterJoints![0]!.axis;
      setRotation(w, h, [Math.cos(a), Math.sin(a), 0, 0]);
      setAngularVelocity(w, h, [0, 1, 0]);
      const tilted = addSoftClusterJoint(c, h, { type: 'hinge', axis: [0, 0, 1], correction: 0 });
      expect(run(tilted)!.initialSpeed).toBeCloseTo(-Math.tan(a), 9);
      setSoftClusterPinned(c, true);
      for (const [i, p] of positions.entries()) setPosition(w, s.particles[i]!, p);
      setRotation(w, h, [Math.SQRT1_2, Math.SQRT1_2, 0, 0]);
      setAngularVelocity(w, h, [0, 0, 0]);
      const cross = addSoftClusterJoint(c, h, {
        type: 'hinge',
        axis: [0, 0, 1],
        axisB: [0, 1, 0],
        motor: { speed: 1, maxEffort: 1000 },
      });
      const axis = run(cross)!;
      expect(axis.position).toBeCloseTo(0, 9);
      expect(axis.speed).toBeCloseTo(1, 9);
      setRotation(w, h, [1, 0, 0, 0]);
      const antiparallel = addSoftClusterJoint(c, h, {
        type: 'hinge',
        axis: [0, 0, 1],
        axisB: [0, 0, -1],
        motor: { speed: 1, maxEffort: 1000 },
      });
      expect(run(antiparallel)).toBeUndefined();
    });
}
