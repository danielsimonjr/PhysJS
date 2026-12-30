// Run after building PhysJS with bun examples/box3d-wheel.ts.
import {
  addBody,
  addCollider,
  addJoint,
  box3DContactHooks,
  box3DJointEvents,
  createWorld,
  getJointReaction,
  getWheelState,
  setRotation,
  setWheelSteering,
  step,
} from '@danielsimonjr/physjs';

// The test stand holds the upper suspension mount. The ball supplies
// a known mass and inertia to the driven hub in zero gravity.
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const stand = addBody(world, { type: 'static' });
const hub = addBody(world, {
  type: 'dynamic',
  mass: 1,
  position: [1, 0, 0],
  angularVelocity: [-1.5, 2.5, 4],
});
addCollider(world, hub, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const wheel = addJoint(world, {
  type: 'wheel',
  bodyA: stand,
  bodyB: hub,
  anchorA: [1, 0, 0],
  axis: [1, 0, 0],
  axle: [0, 0, 1],
  motorSpeed: 10,
  maxMotorTorque: 3,
  suspensionHertz: 3,
  suspensionDampingRatio: 0.5,
  steeringAngle: 0.26,
  steeringHertz: 4,
  steeringDampingRatio: 0.65,
  maxSteeringTorque: 1.6,
});

// Begin with 0.32 rad camber. Reverse the steering target at 120 ms.
setRotation(world, hub, [Math.cos(0.16), 0, Math.sin(0.16), 0]);
const hooks = box3DContactHooks(world, { orderedJoints: true, substeps: 4 });
const limits = new Map([[wheel, { torqueThreshold: 2 }]]);
for (let frame = 1; frame <= 48; frame++) {
  if (frame === 13) setWheelSteering(world, wheel, -0.18);
  step(world, 0.01, hooks);
  const { steeringAngle, spinSpeed } = getWheelState(world, wheel);
  const turn = getJointReaction(world, wheel, 'steering');
  const spin = getJointReaction(world, wheel, 'motor');
  if (frame === 1 || frame === 13 || frame % 12 === 0)
    console.log({
      frame,
      steeringAngle,
      spinSpeed,
      steeringTorque: Math.hypot(...turn.torque),
      spinTorque: Math.hypot(...spin.torque),
      thresholdPass: box3DJointEvents(world, limits)[0]?.substep,
    });
}
