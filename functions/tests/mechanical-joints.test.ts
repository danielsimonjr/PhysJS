import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addJoint,
  applyForce,
  applyImpulse,
  applyTorque,
  checksum,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getCylindricalState,
  getJointCoordinate,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  getRotation,
  getScrewState,
  getTransmissionState,
  restore,
  setCylindricalAngularLimits,
  setCylindricalAngularMotor,
  setCylindricalAngularServo,
  setCylindricalAngularSpring,
  snapshot,
  step,
} from '../src/index';

describe('Chrono mechanical joints (screw, rackPinion, planar, pointOnLine, pointOnPlane, dual cylindrical)', () => {
  it('couples multi-turn rotation and translation on screw joints with analytical backdriving and reactions', () => {
    // 1. Multi-turn right-handed screw driven at 4*pi rad/s for 1s (2 full turns, pitch = 0.2 m/rev -> +0.4 m).
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const base = addBody(world, { type: 'static' });
    const nut = addBody(world, {
      type: 'dynamic',
      mass: 2,
      inertia: [0.5, 0.5, 0.5],
      position: [0, 0, 0],
    });
    const screw = addJoint(world, {
      type: 'screw',
      bodyA: base,
      bodyB: nut,
      anchorA: [0, 0, 0],
      axis: [0, 1, 0],
      pitch: 0.2,
      motorSpeed: 4 * Math.PI,
      maxMotorTorque: 5000,
    });
    for (let i = 0; i < 240; i++) step(world, 1 / 240);
    const state = getScrewState(world, screw);
    expect(state.pitch).toBe(0.2);
    expect(state.angle).toBeCloseTo(4 * Math.PI, 3);
    expect(state.translation).toBeCloseTo((state.pitch / (2 * Math.PI)) * state.angle, 4);
    expect(state.translation).toBeCloseTo(0.4, 3);
    expect(Math.abs(getPosition(world, nut)[0]!)).toBeLessThan(1e-4);
    expect(Math.abs(getPosition(world, nut)[2]!)).toBeLessThan(1e-4);

    // 2. Left-handed screw (pitch = -0.2) reverses translation.
    const leftWorld = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const lb = addBody(leftWorld, { type: 'static' });
    const ln = addBody(leftWorld, { type: 'dynamic', mass: 2, inertia: [0.5, 0.5, 0.5] });
    const lScrew = addJoint(leftWorld, {
      type: 'screw',
      bodyA: lb,
      bodyB: ln,
      anchorA: [0, 0, 0],
      axis: [0, 1, 0],
      pitch: -0.2,
      motorSpeed: 2 * Math.PI,
      maxMotorTorque: 5000,
    });
    for (let i = 0; i < 120; i++) step(leftWorld, 1 / 120);
    expect(getScrewState(leftWorld, lScrew).translation).toBeCloseTo(-0.2, 3);

    // 3. Analytical backdriving: pure axial force F on frictionless screw (m, I_y, tau = pitch / 2pi).
    // Exact coupled acceleration: alpha = tau * F / (I_y + m * tau^2), a = tau * alpha.
    const backWorld = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const bb = addBody(backWorld, { type: 'static' });
    const m = 4;
    const Iy = 0.2;
    const pitch = 0.4;
    const tau = pitch / (2 * Math.PI);
    const F = 20;
    const bn = addBody(backWorld, { type: 'dynamic', mass: m, inertia: [1, Iy, 1] });
    const bj = addJoint(backWorld, {
      type: 'screw',
      bodyA: bb,
      bodyB: bn,
      anchorA: [0, 0, 0],
      axis: [0, 1, 0],
      pitch,
    });
    const dt = 1 / 240;
    const alphaExpected = (tau * F) / (Iy + m * tau * tau);
    const aExpected = tau * alphaExpected;
    for (let i = 0; i < 120; i++) {
      applyForce(backWorld, bn, [0, F, 0]);
      step(backWorld, dt);
    }
    const T = 120 * dt;
    expect(getAngularVelocity(backWorld, bn)[1]).toBeCloseTo(alphaExpected * T, 2);
    expect(getLinearVelocity(backWorld, bn)[1]).toBeCloseTo(aExpected * T, 2);
    // Reaction torque couple on B equals -tau * F_reaction_y.
    const rxn = getJointReaction(backWorld, bj)!;
    expect(rxn.torque[1]).toBeCloseTo(-tau * rxn.force[1]!, 3);

    // Validation: zero pitch rejected.
    expect(() =>
      addJoint(backWorld, {
        type: 'screw',
        bodyA: bb,
        bodyB: bn,
        anchorA: [0, 0, 0],
        axis: [0, 1, 0],
        pitch: 0,
      })
    ).toThrow(RangeError);
  });

  it('couples pinion rotation to rack translation in 2D and 3D with analytical inertia and chassis invariance', () => {
    for (const dims of [2, 3] as const) {
      const world = createWorld({ dims, gravity: dims === 2 ? [0, 0] : [0, 0, 0] });
      const ground = addBody(world, { type: 'static' });
      const I = 0.5;
      const m = 4;
      const R = 0.25;
      const torque = 6;
      const pinion = addBody(world, {
        type: 'dynamic',
        mass: 2,
        inertia: dims === 2 ? [I] : [1, 1, I],
        position: dims === 2 ? [0, 0] : [0, 0, 0],
      });
      const rack = addBody(world, {
        type: 'dynamic',
        mass: m,
        inertia: dims === 2 ? [1] : [1, 1, 1],
        position: dims === 2 ? [0, -R] : [0, -R, 0],
      });
      addJoint(world, {
        type: dims === 2 ? 'revolute' : 'hinge',
        bodyA: ground,
        bodyB: pinion,
        anchorA: dims === 2 ? [0, 0] : [0, 0, 0],
        ...(dims === 3 ? { axis: [0, 0, 1] } : {}),
      });
      addJoint(world, {
        type: 'prismatic',
        bodyA: ground,
        bodyB: rack,
        anchorA: dims === 2 ? [0, -R] : [0, -R, 0],
        axis: dims === 2 ? [1, 0] : [1, 0, 0],
      });
      const rp = addJoint(world, {
        type: 'rackPinion',
        bodyA: pinion,
        bodyB: rack,
        anchorA: dims === 2 ? [0, 0] : [0, 0, 0],
        anchorB: dims === 2 ? [0, -R] : [0, -R, 0],
        ...(dims === 3 ? { axis: [0, 0, 1] } : {}),
        rackAxis: dims === 2 ? [1, 0] : [1, 0, 0],
        pitchRadius: R,
      });

      const dt = 1 / 240;
      const steps = 240;
      for (let i = 0; i < steps; i++) {
        applyTorque(world, pinion, dims === 2 ? [torque] : [0, 0, torque]);
        step(world, dt);
      }
      const alpha = torque / (I + m * R * R);
      const t = steps * dt;
      const omega =
        dims === 2 ? getAngularVelocity(world, pinion)[0]! : getAngularVelocity(world, pinion)[2]!;
      expect(omega).toBeCloseTo(alpha * t, 2);
      expect(getLinearVelocity(world, rack)[0]).toBeCloseTo(R * omega, 3);
      expect(getPosition(world, rack)[0]).toBeCloseTo(0.5 * R * alpha * t * t, 2);
      const tx = getTransmissionState(world, rp)!;
      expect(Math.abs(tx.slip)).toBeLessThan(1e-3);
      expect(tx.speedB).toBeCloseTo(R * omega, 2);
    }

    // Parallel rackAxis & axis rejected in 3D.
    const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addBody(w3, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    const b = addBody(w3, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    expect(() =>
      addJoint(w3, {
        type: 'rackPinion',
        bodyA: a,
        bodyB: b,
        anchorA: [0, 0, 0],
        axis: [0, 0, 1],
        rackAxis: [0, 0, 1],
        pitchRadius: 0.2,
      })
    ).toThrow(RangeError);
  });

  it('constrains planar, pointOnLine and pointOnPlane joints to their exact analytical DOFs', () => {
    // 1. planar: locks Y translation and X/Z tilt while allowing X/Z translation and Y spin + rotary drive.
    const wPlanar = createWorld({ dims: 3, gravity: [0, -10, 0] });
    const g = addBody(wPlanar, { type: 'static' });
    const puck = addBody(wPlanar, {
      type: 'dynamic',
      mass: 2,
      inertia: [1, 1, 1],
      position: [0, 1, 0],
      linearVelocity: [2, 3, -1.5],
      angularVelocity: [1, 2, -1],
    });
    const pj = addJoint(wPlanar, {
      type: 'planar',
      bodyA: g,
      bodyB: puck,
      anchorA: [0, 1, 0],
      axis: [0, 1, 0],
      limits: [-0.5, 0.5],
    });
    for (let i = 0; i < 120; i++) step(wPlanar, 1 / 120);
    const p = getPosition(wPlanar, puck);
    expect(p[1]).toBeCloseTo(1, 3);
    expect(p[0]).toBeCloseTo(2, 2);
    expect(p[2]).toBeCloseTo(-1.5, 2);
    // Tilt around X and Z suppressed; spin clamped at upper limit +0.5 rad.
    const q = getRotation(wPlanar, puck);
    expect(Math.abs(q[1]!)).toBeLessThan(1e-3);
    expect(Math.abs(q[3]!)).toBeLessThan(1e-3);
    expect(getJointCoordinate(wPlanar, pj).position).toBeCloseTo(0.5, 2);

    // 2. pointOnLine (3D): anchor stays on X axis while all 3 rotations tumble freely.
    const wLine = createWorld({ dims: 3, gravity: [0, -10, 0] });
    const gl = addBody(wLine, { type: 'static' });
    const slider = addBody(wLine, {
      type: 'dynamic',
      mass: 1,
      inertia: [0.5, 0.5, 0.5],
      position: [0, 0, 0],
      linearVelocity: [3, 0, 0],
      angularVelocity: [1.5, -2, 0.7],
    });
    const lj = addJoint(wLine, {
      type: 'pointOnLine',
      bodyA: gl,
      bodyB: slider,
      anchorA: [0, 0, 0],
      axis: [1, 0, 0],
      limits: [-1, 1],
    });
    for (let i = 0; i < 120; i++) step(wLine, 1 / 120);
    const lp = getPosition(wLine, slider);
    expect(lp[0]).toBeCloseTo(1, 2);
    expect(Math.abs(lp[1]!)).toBeLessThan(1e-3);
    expect(Math.abs(lp[2]!)).toBeLessThan(1e-3);
    // Angular velocity preserved since pointOnLine leaves all 3 angular DOFs free.
    const lw = getAngularVelocity(wLine, slider);
    expect(lw[0]).toBeCloseTo(1.5, 2);
    expect(lw[1]).toBeCloseTo(-2, 2);
    expect(lw[2]).toBeCloseTo(0.7, 2);
    expect(getJointCoordinate(wLine, lj).position).toBeCloseTo(1, 2);

    // 3. pointOnPlane (3D): anchor slides on a tilted plane (normal [0, 4, 3]/5, sin alpha = 3/5)
    // under gravity [0, -10, 0] with acceleration g * sin(alpha) = 6 m/s^2 and free 3D spin.
    const wPlane = createWorld({ dims: 3, gravity: [0, -10, 0] });
    const gp = addBody(wPlane, { type: 'static' });
    const bead = addBody(wPlane, {
      type: 'dynamic',
      mass: 1,
      inertia: [0.5, 0.5, 0.5],
      position: [0, 0, 0],
      angularVelocity: [2, -1, 3],
    });
    addJoint(wPlane, {
      type: 'pointOnPlane',
      bodyA: gp,
      bodyB: bead,
      anchorA: [0, 0, 0],
      axis: [0, 0.8, 0.6],
    });
    const dt = 1 / 240;
    for (let i = 0; i < 120; i++) step(wPlane, dt);
    const bp = getPosition(wPlane, bead);
    // Lies on plane 0.8 * y + 0.6 * z = 0.
    expect(0.8 * bp[1]! + 0.6 * bp[2]!).toBeCloseTo(0, 3);
    // Speed along plane = g * sin(alpha) * t = 10 * 0.6 * 0.5 = 3.0 m/s.
    const bv = getLinearVelocity(wPlane, bead);
    expect(Math.hypot(bv[0]!, bv[1]!, bv[2]!)).toBeCloseTo(3.0, 1);
    const bw = getAngularVelocity(wPlane, bead);
    expect(bw[0]).toBeCloseTo(2, 2);
    expect(bw[1]).toBeCloseTo(-1, 2);
    expect(bw[2]).toBeCloseTo(3, 2);
    // pointOnPlane rejected in 2D.
    const w2 = createWorld({ dims: 2 });
    const b2a = addBody(w2, { type: 'static' });
    const b2b = addBody(w2, { type: 'dynamic', mass: 1, inertia: [1] });
    expect(() =>
      addJoint(w2, { type: 'pointOnPlane', bodyA: b2a, bodyB: b2b, anchorA: [0, 0], axis: [0, 1] })
    ).toThrow(RangeError);
  });

  it('supports simultaneous linear and rotary drives, limits, servos, springs, live setters and snapshots on cylindrical joints', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const base = addBody(world, { type: 'static' });
    const rod = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 0.5, 1] });
    const cyl = addJoint(world, {
      type: 'cylindrical',
      bodyA: base,
      bodyB: rod,
      anchorA: [0, 0, 0],
      axis: [0, 1, 0],
      continuousAngle: true,
      motorSpeed: 1.5,
      maxMotorForce: 500,
      angularMotorSpeed: 3.0,
      maxMotorTorque: 200,
    });

    for (let i = 0; i < 60; i++) step(world, 1 / 120);
    const st = getCylindricalState(world, cyl);
    expect(st.linearSpeed).toBeCloseTo(1.5, 4);
    expect(st.angularSpeed).toBeCloseTo(3.0, 4);
    expect(st.translation).toBeCloseTo(0.75, 2);
    expect(st.angle).toBeCloseTo(1.5, 2);

    // Apply external opposing force & torque to verify simultaneous motor force AND torque reactions.
    applyImpulse(world, rod, [0, 0, 0]);
    applyForce(world, rod, [0, -10, 0]);
    applyTorque(world, rod, [0, -4, 0]);
    step(world, 1 / 120);
    const motorRxn = getJointReaction(world, cyl, 'motor')!;
    expect(motorRxn.force[1]).toBeCloseTo(10, 2);
    expect(motorRxn.torque[1]).toBeCloseTo(4, 2);

    // Live rotary servo (> 2*pi allowed because continuousAngle: true).
    setCylindricalAngularMotor(world, cyl);
    setCylindricalAngularServo(world, cyl, 2.5 * Math.PI, 40, 8, 100);
    for (let i = 0; i < 240; i++) step(world, 1 / 120);
    expect(getCylindricalState(world, cyl).angle).toBeCloseTo(2.5 * Math.PI, 1);

    // Live rotary limits & spring + snapshot / WASM bit-identical replay.
    setCylindricalAngularMotor(world, cyl);
    setCylindricalAngularLimits(world, cyl, [0, 3 * Math.PI]);
    setCylindricalAngularSpring(world, cyl, {
      angularHertz: 2,
      angularDampingRatio: 0.7,
      targetAngle: Math.PI,
    });
    const saved = snapshot(world);
    const clone = createWorld({ dims: 3, gravity: [0, 0, 0] });
    restore(clone, saved);
    const wasm = createWasmStepper();
    for (let i = 0; i < 60; i++) {
      step(world, 1 / 120);
      wasm(clone, 1 / 120);
    }
    expect(checksum(clone)).toBe(checksum(world));
    expect(getCylindricalState(world, cyl).angle).toBeLessThan(2.5 * Math.PI);
  });

  it('preserves rackPinion coupling when the mounting chassis rolls out of plane', () => {
    function run(chassisRollRate: number) {
      const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const ground = addBody(world, { type: 'static' });
      const chassis = addBody(world, {
        type: 'dynamic',
        mass: 10,
        inertia: [10, 10, 10],
        angularVelocity: [chassisRollRate, 0, 0],
      });
      const pinion = addBody(world, {
        type: 'dynamic',
        mass: 1,
        inertia: [1, 1, 0.5],
        angularVelocity: [chassisRollRate, 0, 0],
      });
      const rack = addBody(world, {
        type: 'dynamic',
        mass: 4,
        inertia: [2, 2, 2],
        angularVelocity: [chassisRollRate, 0, 0],
      });
      addJoint(world, {
        type: 'hinge',
        bodyA: ground,
        bodyB: chassis,
        anchorA: [0, 0, 0],
        axis: [1, 0, 0],
      });
      addJoint(world, {
        type: 'hinge',
        bodyA: chassis,
        bodyB: pinion,
        anchorA: [0, 0, 0],
        axis: [0, 0, 1],
      });
      addJoint(world, {
        type: 'prismatic',
        bodyA: chassis,
        bodyB: rack,
        anchorA: [0, 0, 0],
        axis: [1, 0, 0],
      });
      const rp = addJoint(world, {
        type: 'rackPinion',
        bodyA: pinion,
        bodyB: rack,
        anchorA: [0, 0, 0],
        anchorB: [0, 0, 0],
        axis: [0, 0, 1],
        rackAxis: [1, 0, 0],
        pitchRadius: 0.25,
      });

      const dt = 1 / 240;
      let definedSteps = 0;
      for (let i = 0; i < 240; i++) {
        // Drive pinion around its current world spin axis (chassis local +Z).
        const q = getRotation(world, pinion);
        const ax = [
          2 * (q[1]! * q[3]! + q[0]! * q[2]!),
          2 * (q[2]! * q[3]! - q[0]! * q[1]!),
          1 - 2 * (q[1]! * q[1]! + q[2]! * q[2]!),
        ];
        applyTorque(world, pinion, [6 * ax[0]!, 6 * ax[1]!, 6 * ax[2]!]);
        step(world, dt);
        if (getTransmissionState(world, rp) !== undefined) definedSteps++;
      }
      return {
        definedSteps,
        rackX: getPosition(world, rack)[0]!,
        pinionW: getAngularVelocity(world, pinion),
      };
    }

    const still = run(0);
    const rolling = run(1);
    expect(still.definedSteps).toBe(240);
    expect(rolling.definedSteps).toBe(240);
    expect(Math.abs(rolling.rackX)).toBeGreaterThan(0.5);
    expect(rolling.rackX).toBeCloseTo(still.rackX, 2);
  });
});
