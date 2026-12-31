import { describe, expect, it } from 'bun:test';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import {
  addBody,
  addCollider,
  addJoint,
  box2DContactHooks,
  box3DContactHooks,
  checksum,
  createWasmStepper,
  createWorld,
  getJoint,
  getJointCoordinate,
  getJointSeparation,
  getPosition,
  getRotation,
  isSleeping,
  JointAxesMask,
  restore,
  setAngularVelocity,
  setJointFrames,
  setPosition,
  setRotation,
  sleepBody,
  snapshot,
  step,
  type JointHandle,
} from '../src/index';

const wasm = createWasmStepper();

describe('setJointFrames', () => {
  it('retargets a 2D motor joint (Box2D 3.2.0 drag workflow) without recreating the handle', () => {
    const run = (advance: typeof step) => {
      const world = createWorld({ dims: 2, gravity: [0, 0] });
      const ground = addBody(world, { type: 'static', position: [0, 0] });
      const box = addBody(world, { type: 'dynamic', position: [0, 0] });
      addCollider(world, box, {
        shape: { type: 'rectangle', halfExtents: [0.5, 0.5] },
        density: 1,
      });
      const joint = addJoint(world, {
        type: 'motor',
        bodyA: ground,
        bodyB: box,
        anchorA: [0, 0],
        anchorB: [0, 0],
        linearHertz: 5,
        linearDampingRatio: 0.85,
        maxSpringForce: 400,
        angularHertz: 5,
        angularDampingRatio: 0.85,
        maxSpringTorque: 100,
      });

      const hooks = box2DContactHooks(world, { substeps: 4 });
      advance(world, 1 / 60, hooks);
      const colorBefore = world.solver.box2D?.colors.get('j' + joint);
      sleepBody(world, box);
      expect(isSleeping(world, box)).toBe(true);

      setJointFrames(world, joint, {
        anchorA: [3, 1.5],
        reference: [Math.PI / 4],
      });
      expect(isSleeping(world, box)).toBe(false);
      expect(getJoint(world, joint)).toBeDefined();
      expect(world.solver.box2D?.colors.get('j' + joint)).toBe(colorBefore);

      const initialSep = getJointSeparation(world, joint);
      expect(initialSep.linear).toBeCloseTo(Math.hypot(3, 1.5), 10);
      expect(initialSep.angular).toBeCloseTo(Math.PI / 4, 10);

      for (let i = 0; i < 120; i++) advance(world, 1 / 60, hooks);

      const pos = getPosition(world, box);
      const rot = getRotation(world, box);
      expect(pos[0]).toBeCloseTo(3, 2);
      expect(pos[1]).toBeCloseTo(1.5, 2);
      expect(rot[0]).toBeCloseTo(Math.PI / 4, 2);

      const finalSep = getJointSeparation(world, joint);
      expect(finalSep.linear).toBeLessThan(0.02);
      expect(finalSep.angular).toBeLessThan(0.02);

      // Snapshot round-trip keeps the edited frames.
      const copy = createWorld({ dims: 2, gravity: [0, 0] });
      restore(copy, snapshot(world));
      expect(getJoint(copy, joint)?.localAnchorA).toEqual(getJoint(world, joint)?.localAnchorA);
      expect(getJoint(copy, joint)?.reference).toEqual(getJoint(world, joint)?.reference);
      return checksum(world);
    };

    expect(run(wasm)).toBe(run(step));
  });

  it('retargets a 3D motor joint and hinge axis while preserving handle and graph color', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(world, { type: 'static', position: [0, 0, 0] });
    const body = addBody(world, { type: 'dynamic', position: [0, 0, 0] });
    addCollider(world, body, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
    const motor = addJoint(world, {
      type: 'motor',
      bodyA: ground,
      bodyB: body,
      anchorA: [0, 0, 0],
      anchorB: [0, 0, 0],
      linearHertz: 6,
      linearDampingRatio: 0.9,
      maxSpringForce: 500,
      angularHertz: 6,
      angularDampingRatio: 0.9,
      maxSpringTorque: 150,
    });
    const hooks = box3DContactHooks(world, { substeps: 4, orderedJoints: true });
    step(world, 1 / 60, hooks);
    const colorBefore = world.solver.box3D?.colors.get('j' + motor);

    const q90z = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
    setJointFrames(world, motor, { anchorA: [1, 2, -1], reference: q90z });
    expect(world.solver.box3D?.colors.get('j' + motor)).toBe(colorBefore);
    for (let i = 0; i < 120; i++) step(world, 1 / 60, hooks);

    const pos = getPosition(world, body);
    expect(pos[0]).toBeCloseTo(1, 2);
    expect(pos[1]).toBeCloseTo(2, 2);
    expect(pos[2]).toBeCloseTo(-1, 2);
    expect(getJointSeparation(world, motor).linear).toBeLessThan(0.02);
    expect(getJointSeparation(world, motor).angular).toBeLessThan(0.02);

    // 3D hinge frame + axis update
    const arm = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
    addCollider(world, arm, { shape: { type: 'box', halfExtents: [0.2, 0.5, 0.2] }, density: 1 });
    const hinge = addJoint(world, {
      type: 'hinge',
      bodyA: ground,
      bodyB: arm,
      anchorA: [0, 0, 0],
      anchorB: [0, 0, 0],
      axis: [0, 0, 1],
    });
    setJointFrames(world, hinge, {
      anchorA: [0, 1, 0],
      anchorB: [0, 1, 0],
      axis: [0, 1, 0],
    });
    expect(getJoint(world, hinge)?.localAnchorA).toEqual([0, 1, 0]);
    expect(getJoint(world, hinge)?.localAxisA).toEqual([0, 1, 0]);
    expect(getJointSeparation(world, hinge)).toEqual({ linear: 0, angular: 0 });
  });

  it('transforms local-space frame edits through automatic mass frames', () => {
    const world = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [0, 0] });
    // Offset shape shifts solver COM to [2, 0] while authored origin stays [0, 0].
    addCollider(world, a, {
      shape: { type: 'circle', radius: 0.5 },
      offset: [2, 0],
      density: 1,
    });
    const b = addBody(world, { type: 'dynamic', mass: 1, position: [5, 0] });
    const joint = addJoint(world, {
      type: 'fixed',
      bodyA: a,
      bodyB: b,
      anchorA: [2, 0],
      anchorB: [5, 0],
    });

    // Authored local anchor [5, 0] on A is world [5, 0] (solver-local [3, 0]).
    // Authored local anchor [0, 0] on B is world [5, 0].
    setJointFrames(world, joint, {
      space: 'local',
      anchorA: [5, 0],
      anchorB: [0, 0],
      reference: [0],
    });
    const rec = getJoint(world, joint)!;
    expect(rec.localAnchorA[0]).toBeCloseTo(3, 10);
    expect(rec.localAnchorA[1]).toBeCloseTo(0, 10);
    expect(getJointSeparation(world, joint).linear).toBeCloseTo(0, 10);
    expect(getJointSeparation(world, joint).angular).toBeCloseTo(0, 10);
  });

  it('updates secondaryAxis on universal/generic joints and axle on 3D wheels', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addBody(world, { type: 'static' });
    const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });

    const univ = addJoint(world, {
      type: 'universal',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      axis: [1, 0, 0],
      secondaryAxis: [0, 1, 0],
    });
    setJointFrames(world, univ, { axis: [0, 1, 0], secondaryAxis: [0, 0, 1] });
    expect(getJoint(world, univ)?.localAxisA).toEqual([0, 1, 0]);
    expect(getJoint(world, univ)?.localAxisB).toEqual([0, 0, 1]);

    const gen = addJoint(world, {
      type: 'generic',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      axis: [1, 0, 0],
      secondaryAxis: [0, 1, 0],
      lockedAxes: JointAxesMask.LinX | JointAxesMask.AngZ,
    });
    setJointFrames(world, gen, { axis: [0, 0, 1], secondaryAxis: [1, 0, 0] });
    expect(getJoint(world, gen)?.localAxisA).toEqual([0, 0, 1]);
    expect(getJoint(world, gen)?.localSecondaryA).toEqual([1, 0, 0]);

    const wheel = addJoint(world, {
      type: 'wheel',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      axis: [0, 1, 0],
      axle: [1, 0, 0],
    });
    setJointFrames(world, wheel, { axis: [0, 1, 0], axle: [0, 0, 1] });
    expect(getJoint(world, wheel)?.axle?.a).toEqual([0, 0, 1]);
    expect(getJoint(world, wheel)?.axle?.b).toEqual([0, 0, 1]);
  });

  it('rejects invalid edits atomically without mutating the joint', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const a = addBody(world, { type: 'static' });
    const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    const hinge = addJoint(world, {
      type: 'hinge',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0, 0],
      axis: [0, 1, 0],
    });
    const before = checksum(world);

    expect(() => setJointFrames(world, 9999 as JointHandle, { anchorA: [1, 0, 0] })).toThrow();
    expect(() => setJointFrames(world, hinge, { bad: 1 } as never)).toThrow();
    expect(() => setJointFrames(world, hinge, { space: 'body' as never })).toThrow();
    expect(() => setJointFrames(world, hinge, { axis: [0, 0, 0] })).toThrow();
    expect(() => setJointFrames(world, hinge, { secondaryAxis: [1, 0, 0] })).toThrow();
    expect(() => setJointFrames(world, hinge, { axle: [1, 0, 0] })).toThrow();
    expect(() => setJointFrames(world, hinge, { reference: [0, 0, 0, 0] })).toThrow();
    expect(checksum(world)).toBe(before);
  });

  it('keeps rotated 3D hinge and wheel axes aligned under ordered Box3D solver after world-space axis/axle edits', () => {
    // Rotated 3D hinge: world-space axis edit must refresh reference orientation
    // so orderedAlignment stays consistent with the new axes.
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(world, { type: 'static', position: [0, 0, 0] });
    const arm = addBody(world, {
      type: 'dynamic',
      position: [0, 0, 0],
      mass: 1,
      inertia: [1, 1, 1],
    });
    const hinge = addJoint(world, {
      type: 'hinge',
      bodyA: ground,
      bodyB: arm,
      anchorA: [0, 0, 0],
      anchorB: [0, 0, 0],
      axis: [0, 0, 1],
    });

    const q90z = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
    setRotation(world, arm, q90z);

    // Re-passing the existing aligned world axis keeps the 90-degree angle reference intact.
    setJointFrames(world, hinge, { axis: [0, 0, 1] });
    expect(getJointCoordinate(world, hinge).position).toBeCloseTo(Math.PI / 2, 10);

    // Switching to a new world axis refreshes reference so ordered Box3D keeps axes aligned.
    setJointFrames(world, hinge, { axis: [1, 0, 0] });
    const hooks = box3DContactHooks(world, { substeps: 4, orderedJoints: true });
    for (let i = 0; i < 120; i++) step(world, 1 / 60, hooks);

    const rec = getJoint(world, hinge)!;
    const axisA = quaternionRotate(getRotation(world, ground), [...rec.localAxisA]);
    const axisB = quaternionRotate(getRotation(world, arm), [...rec.localAxisB]);
    const alignmentDot =
      axisA[0]! * axisB[0]! + axisA[1]! * axisB[1]! + axisA[2]! * axisB[2]!;
    expect(alignmentDot).toBeCloseTo(1, 6);
    expect(getJointSeparation(world, hinge).angular).toBeLessThan(1e-6);
    expect(getRotation(world, arm)[0]!).toBeCloseTo(Math.SQRT1_2, 5);
    expect(getRotation(world, arm)[3]!).toBeCloseTo(Math.SQRT1_2, 5);

    // Rotated 3D unsteered wheel: world-space axle edit must also stay aligned under ordered Box3D.
    const hub = addBody(world, {
      type: 'dynamic',
      position: [3, 0, 0],
      mass: 1,
      inertia: [1, 1, 1],
    });
    const wheel = addJoint(world, {
      type: 'wheel',
      bodyA: ground,
      bodyB: hub,
      anchorA: [3, 0, 0],
      anchorB: [3, 0, 0],
      axis: [0, 1, 0],
      axle: [1, 0, 0],
    });
    const q90y = [Math.SQRT1_2, 0, Math.SQRT1_2, 0];
    setRotation(world, hub, q90y);
    setJointFrames(world, wheel, { axle: [0, 0, 1] });
    for (let i = 0; i < 120; i++) step(world, 1 / 60, hooks);

    const wRec = getJoint(world, wheel)!;
    const axleA = quaternionRotate(getRotation(world, ground), [...wRec.axle!.a]);
    const axleB = quaternionRotate(getRotation(world, hub), [...wRec.axle!.b]);
    const axleDot = axleA[0]! * axleB[0]! + axleA[1]! * axleB[1]! + axleA[2]! * axleB[2]!;
    expect(axleDot).toBeCloseTo(1, 6);
    expect(getJointSeparation(world, wheel).angular).toBeLessThan(1e-6);
  });

  it('preserves accumulated multi-turn winding on continuous joints across frame edits', () => {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(world, { type: 'static', position: [0, 0, 0] });
    const arm = addBody(world, {
      type: 'dynamic',
      position: [0, 0, 0],
      mass: 1,
      inertia: [1, 1, 1],
    });
    const hinge = addJoint(world, {
      type: 'hinge',
      bodyA: ground,
      bodyB: arm,
      anchorA: [0, 0, 0],
      anchorB: [0, 0, 0],
      axis: [0, 0, 1],
      continuousAngle: true,
    });

    setAngularVelocity(world, arm, [0, 0, 2 * Math.PI]);
    for (let i = 0; i < 180; i++) step(world, 1 / 60);
    setAngularVelocity(world, arm, [0, 0, 0]);

    const turnsBefore = getJoint(world, hinge)!.unwrappedAngle!;
    expect(turnsBefore).toBeCloseTo(6 * Math.PI, 3);

    // Anchor-only edit must keep the 3-turn winding intact.
    setJointFrames(world, hinge, { anchorA: [0, 0, 0] });
    expect(getJoint(world, hinge)!.unwrappedAngle!).toBeCloseTo(turnsBefore, 10);

    // Advance another quarter turn and check non-integer multi-turn winding across anchor edit.
    setAngularVelocity(world, arm, [0, 0, 2 * Math.PI]);
    for (let i = 0; i < 15; i++) step(world, 1 / 60);
    setAngularVelocity(world, arm, [0, 0, 0]);
    const quarterBefore = getJoint(world, hinge)!.unwrappedAngle!;
    expect(quarterBefore).toBeCloseTo(6.5 * Math.PI, 3);
    setJointFrames(world, hinge, { anchorB: [0, 0, 0] });
    expect(getJoint(world, hinge)!.unwrappedAngle!).toBeCloseTo(quarterBefore, 10);

    // Also verify a generic joint with continuousAxis keeps its winding across anchor edits.
    const arm2 = addBody(world, {
      type: 'dynamic',
      position: [2, 0, 0],
      mass: 1,
      inertia: [1, 1, 1],
    });
    const gen = addJoint(world, {
      type: 'generic',
      bodyA: ground,
      bodyB: arm2,
      anchorA: [2, 0, 0],
      anchorB: [2, 0, 0],
      lockedAxes:
        JointAxesMask.LinX |
        JointAxesMask.LinY |
        JointAxesMask.LinZ |
        JointAxesMask.AngX |
        JointAxesMask.AngY,
      continuousAxis: 'AngZ',
    });
    setAngularVelocity(world, arm2, [0, 0, 2 * Math.PI]);
    for (let i = 0; i < 180; i++) step(world, 1 / 60);
    setAngularVelocity(world, arm2, [0, 0, 0]);
    const genBefore = getJoint(world, gen)!.unwrappedAngle!;
    expect(genBefore).toBeCloseTo(6 * Math.PI, 3);
    setJointFrames(world, gen, { anchorA: [2, 0, 0] });
    expect(getJoint(world, gen)!.unwrappedAngle!).toBeCloseTo(genBefore, 10);
  });
});

describe('getJointSeparation', () => {
  it('measures linear and angular separation across joint families in 2D and 3D', () => {
    const w2 = createWorld({ dims: 2, gravity: [0, 0] });
    const a = addBody(w2, { type: 'static', position: [0, 0] });
    const b = addBody(w2, { type: 'dynamic', mass: 1, inertia: [1], position: [3, 0] });

    const dist = addJoint(w2, {
      type: 'distance',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      anchorB: [3, 0],
      restLength: 2,
    });
    expect(getJointSeparation(w2, dist)).toEqual({ linear: 1, angular: 0 });

    const rope = addJoint(w2, {
      type: 'rope',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
      anchorB: [3, 0],
      maxLength: 4,
    });
    expect(getJointSeparation(w2, rope)).toEqual({ linear: 0, angular: 0 });
    setPosition(w2, b, [5, 0]);
    expect(getJointSeparation(w2, rope).linear).toBeCloseTo(1, 10);

    const slider = addJoint(w2, {
      type: 'prismatic',
      bodyA: a,
      bodyB: b,
      anchorA: [5, 0],
      anchorB: [5, 0],
      axis: [1, 0],
      limits: [-1, 1],
    });
    setPosition(w2, b, [7, 3]);
    setRotation(w2, b, [0.4]);
    // Axial translation from initial anchor = +2 (exceeds upper limit 1 by 1), perpendicular = 3.
    const sliderSep = getJointSeparation(w2, slider);
    expect(sliderSep.linear).toBeCloseTo(Math.hypot(3, 1), 10);
    expect(sliderSep.angular).toBeCloseTo(0.4, 10);

    const rev = addJoint(w2, {
      type: 'revolute',
      bodyA: a,
      bodyB: b,
      anchorA: [7, 3],
      anchorB: [7, 3],
      limits: [-0.2, 0.2],
    });
    setPosition(w2, b, [7, 4]);
    setRotation(w2, b, [0.9]);
    const revSep = getJointSeparation(w2, rev);
    expect(revSep.linear).toBeCloseTo(1, 10);
    expect(revSep.angular).toBeCloseTo(0.3, 10);

    const filt = addJoint(w2, {
      type: 'filter',
      bodyA: a,
      bodyB: b,
      anchorA: [0, 0],
    });
    expect(getJointSeparation(w2, filt)).toEqual({ linear: 0, angular: 0 });

    // 3D spherical cone & twist separation, generic locked/limited separation
    const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const sA = addBody(w3, { type: 'static' });
    const sB = addBody(w3, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
    const sph = addJoint(w3, {
      type: 'spherical',
      bodyA: sA,
      bodyB: sB,
      anchorA: [0, 0, 0],
      axis: [0, 0, 1],
      coneAngle: 0.2,
    });
    const half = 0.5 / 2;
    setRotation(w3, sB, [Math.cos(half), Math.sin(half), 0, 0]); // 0.5 rad swing about X
    const sphSep = getJointSeparation(w3, sph);
    expect(sphSep.linear).toBeCloseTo(0, 10);
    expect(sphSep.angular).toBeCloseTo(0.3, 10);

    const gen = addJoint(w3, {
      type: 'generic',
      bodyA: sA,
      bodyB: sB,
      anchorA: [0, 0, 0],
      lockedAxes: JointAxesMask.LinX,
      axisControls: { LinY: { limits: [-0.5, 0.5] } },
    });
    setPosition(w3, sB, [3, 4.5, 2]);
    // LinX locked error = 3, LinY exceeds upper limit 0.5 by 4, LinZ free.
    const genSep = getJointSeparation(w3, gen);
    expect(genSep.linear).toBeCloseTo(5, 10);
    expect(genSep.angular).toBeCloseTo(0, 10);
  });
});
