import {
  addBody,
  addCollider,
  addJoint,
  createWorld,
  setRotation,
  setWheelSteering,
  setLinearVelocity,
} from '../../src/index';
export const cases = [
  ['fixed', 1],
  ['fixed', 4],
  ['cold spin', 1],
  ['cold spin', 4],
  ['free bearing', 4],
  ['turn', 4],
  ['steering stops', 4],
  ['tilted', 4],
  ['reverse steering', 4],
  ['fixed alignment', 4],
  ['reversing guide', 4],
  ['fast guide', 1],
  ['fast guide', 4],
  ['upper stop', 4],
  ['lower stop', 4],
  ['separating', 1],
  ['separating', 4],
  ['returning', 4],
  ['recovering', 4],
  ['departing', 4],
  ['free asymmetric spin', 1],
  ['high angular speed', 1],
] as const;

export function axleCase(id: number) {
  const substeps = cases[id]![1];
  const wheel = id < 10,
    rail = id >= 10 && id < 15;
  const w = createWorld({
    dims: 3,
    gravity: [0, 0, 0],
    solver: {
      sleeping: false,
      warmStart: id !== 2 && id !== 3 && (id < 15 || id >= 20),
      contactMargin: 0.05,
      contactRecycleDistance: 0.0125,
    },
  });
  const base = addBody(w, { type: 'static' });
  const x =
    id >= 20
      ? 0
      : id >= 18
        ? -2
        : id >= 15
          ? 0.075
          : id === 10 || id === 14
            ? -2
            : id === 13
              ? 2
              : id === 11 || id === 12
                ? 5
                : 0;
  const body = addBody(w, {
    type: 'dynamic',
    mass: 1,
    position: [1, 0, 0],
    linearVelocity: [x, 0, 0],
    angularVelocity:
      id === 20 ? [7, 3, -2] : id === 21 ? [0, 0, 120] : id === 8 ? [-1.5, 2.5, 4] : [0, 0, 0],
  });
  if (id === 20)
    addCollider(w, body, { density: 1000, shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] } });
  else
    for (const h of id >= 15 && id < 20 ? [base, body] : [body])
      addCollider(w, h, {
        density: 1,
        shape: { type: 'sphere', radius: 0.5 },
        friction: 0,
        restitution: 0,
      });
  const params = { bodyA: base, bodyB: body, anchorA: [1, 0, 0], axis: [1, 0, 0] };
  const joint = wheel
    ? addJoint(w, {
        ...params,
        type: 'wheel',
        axle: [0, 0, 1],
        suspensionHertz: 3,
        suspensionDampingRatio: 0.5,
        ...(id !== 9 && { motorSpeed: 10, maxMotorTorque: 3 }),
        ...(id >= 4 &&
          id !== 9 && {
            steeringAngle: id === 4 ? 0 : 0.26,
            steeringHertz: 4,
            steeringDampingRatio: 0.65,
            maxSteeringTorque: 1.6,
          }),
        ...(id === 6 && { steeringLimits: [-0.1, 0.1] }),
      })
    : rail
      ? addJoint(w, {
          ...params,
          type: 'prismatic',
          limits: [-0.02, 0.035],
          motorSpeed: id === 14 ? -0.75 : 0.75,
          maxMotorForce: 35,
        })
      : undefined;
  if (id >= 7 && id <= 9) setRotation(w, body, [Math.cos(0.16), 0, Math.sin(0.16), 0]);
  function update(t: number) {
    if (id === 8 && t === 13) setWheelSteering(w, joint!, -0.18);
    if (id === 17 && t === 9) setLinearVelocity(w, body, [-0.075, 0, 0]);
    if (id === 19 && t === 4) setLinearVelocity(w, body, [0.075, 0, 0]);
  }
  const thresholds = joint
    ? new Map([[joint, wheel ? { torqueThreshold: 2 } : { forceThreshold: 20 }]])
    : undefined;
  return { w, base, body, joint, wheel, substeps, thresholds, update };
}
