import { addBody, addCollider, addJoint, createWorld } from '../../src/index';
// Joint, impact, two dynamic ends, offset, spring, velocity drive, cold start, force threshold.
export const drives = [
  ['mover', false, false, true, false, true, false, 10],
  ['mover', true, false, true, false, true, false, 10],
  ['mover', true, true, false, false, true, true, 10],
  ['motor', false, false, false, false, true, false, 15],
  ['motor', false, false, true, false, true, false, 15],
  ['motor', true, false, true, false, true, false, 15],
  ['motor', true, true, true, false, true, false, 15],
  ['motor', false, false, true, true, false, false, 8],
  ['motor', true, false, true, true, true, false, 18],
  ['motor', true, true, true, true, true, true, 18],
  ['pogo', false, false, false, true, false, false, 16],
  ['pogo', true, false, true, true, false, false, 16],
  ['pogo', true, true, true, true, false, true, 16],
  ['pogo', false, true, false, true, false, false, 9],
  ['pogo', false, false, false, false, false, false, 0],
  ['filter', true, false, false, false, false, false, 0],
  ['filter', true, true, false, false, false, false, 1],
  ['motor', true, false, true, true, true, false, 18],
  ['mover', true, false, false, false, true, false, 10],
  ['mover', true, false, false, false, true, false, 10],
  ['mover', true, false, false, false, true, false, 10],
  ['motor', true, false, false, false, true, false, 15],
  ['motor', true, false, false, false, true, false, 15],
  ['motor', true, false, false, false, true, false, 15],
  ['pogo', true, false, false, true, false, false, 16],
  ['pogo', true, false, false, true, false, false, 16],
  ['pogo', true, false, false, true, false, false, 16],
] as const;
export function makeDrive(id: number) {
  const [type, impact, pair, offset, spring, drive, cold, forceThreshold] = drives[id]!;
  const late = id >= 18;
  const w = createWorld({
    dims: 2,
    gravity: [0, 0],
    solver: { sleeping: false, warmStart: !cold },
  });
  const velocities = late
    ? [
        [0, 0],
        [0, 0],
        [-2, 0],
      ]
    : [pair ? [0.3, -0.1] : [0, 0], [0, 0.2], [-4, 0.5]];
  const handles = Array.from({ length: impact ? 3 : 2 }, (_, i) => {
    const h = addBody(w, {
      type: i || pair ? 'dynamic' : 'static',
      mass: 1,
      position: [i + (late && i === 2 ? 0.005 * (1 + (id % 3)) : 0), 0],
      linearVelocity: velocities[i]!,
      angularVelocity: [!late && i === 1 ? 0.3 : 0],
    });
    addCollider(w, h, {
      shape: { type: 'circle', radius: 0.5 },
      density: 1,
      friction: 0.4,
      restitution: 0,
    });
    return h;
  });
  const base = { bodyA: handles[0]!, bodyB: handles[1]!, collideConnected: false };
  if (id === 17) addJoint(w, { ...base, type: 'filter', anchorA: [0, 0] });
  const anchorB = offset ? [0.84, 0.19] : [1, 0];
  const joint = addJoint(w, {
    ...base,
    ...(type === 'filter'
      ? { type, anchorA: [0, 0] }
      : type === 'pogo'
        ? {
            type,
            anchorA: [0, offset ? 0.14 : 0],
            anchorB: [1, offset ? 0.14 : 0],
            axis: [1, 0],
            normal: offset ? [0.6, 0.8] : [1, 0],
            hertz: spring ? 4 : 0,
            dampingRatio: 0.6,
            restLength: late ? 1 : id === 13 ? 0.82 : 1.12,
            maxTensionForce: 11,
            maxCompressionForce: 29,
            impulse: late ? 0 : 0.013,
            velocity: late ? 0 : 0.43,
          }
        : type === 'mover'
          ? {
              type,
              anchorA: anchorB,
              anchorB,
              linearVelocity: late ? [0, 0] : [0.9, -0.65],
              maxVelocityForce: [12, 4],
            }
          : {
              type,
              anchorA: spring ? [0.92, 0.14] : anchorB,
              anchorB,
              ...(drive && {
                linearVelocity: late ? [0, 0] : [0.6, -0.3],
                maxMotorForce: 20,
                angularVelocity: [late ? 0 : 1.3],
                maxMotorTorque: 2.25,
              }),
              ...(spring && {
                linearHertz: 3,
                linearDampingRatio: 0.65,
                maxSpringForce: 14,
                angularHertz: 6,
                angularDampingRatio: 0.45,
                maxSpringTorque: 1.25,
              }),
            }),
  });
  const thresholds = new Map([
    [joint, { forceThreshold, ...(type === 'motor' && { torqueThreshold: 2.1 }) }],
  ]);
  return { w, handles, joint, thresholds };
}
