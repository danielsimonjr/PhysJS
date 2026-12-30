import { addBody, addCollider, addJoint, createWorld } from '../../src/index';
export const scenes = [
  ['distance', 1],
  ['fixed', 1],
  ['spherical', 4],
  ['hinge', 1],
  ['hinge', 4],
  ['prismatic', 4],
  ['wheel', 4],
  ['motor', 4],
  ['spherical', 4],
  ['parallel', 4],
  ['filter', 4],
  ['distance', 4],
  ['distance', 4],
  ['fixed', 4],
  ['fixed', 4],
  ['fixed', 8],
  ['fixed', 4],
  ['distance', 1],
  ['hinge', 4],
  ['prismatic', 4],
] as const;
export function make(id: number) {
  const [type, substeps] = scenes[id]!;
  const w = createWorld({
    dims: 3,
    gravity: [0, 0, 0],
    solver: {
      sleeping: false,
      warmStart: id !== 12,
      contactRecycleDistance: 0.05,
      contactMargin: 0.05,
    },
  });
  const moving = [11, 12, 13].includes(id);
  const n = moving || [14, 15, 17].includes(id) ? 3 : 2;
  const friction = [2, 3, 4, 6, 13].includes(id) ? 0.6 : 0;
  const b = Array.from({ length: n + 1 }, (_, i) => {
    const speed = moving ? [0, -2, 0.5, -5] : [0, 0, -4, -5];
    const h = addBody(w, {
      type: i ? 'dynamic' : 'static',
      mass: 1,
      position: [i, 0, 0],
      angularVelocity: i === 1 && id === 9 ? [2, -1, 0.5] : [0, 0, 0],
      linearVelocity: [
        speed[i]!,
        i === 2 && friction ? 0.5 : 0,
        i === 2 && (id === 2 || id === 13) ? -0.25 : 0,
      ],
    });
    addCollider(w, h, {
      shape: { type: 'sphere', radius: 0.5 },
      density: 1,
      friction,
      restitution: id === 16 ? 0.65 : 0,
    });
    return h;
  });
  const a = moving ? 1 : 0;
  const y = [2, 3, 13].includes(id) ? 0.125 : 0;
  const base = {
    bodyA: b[a]!,
    bodyB: b[a + 1]!,
    anchorA: [a + 1 - (moving ? 0.5 : y), y, id === 2 || id === 13 ? 0.0625 : 0],
  };
  const joint = addJoint(w, {
    ...base,
    type,
    ...(type === 'distance' && { anchorA: [a, 0, 0], anchorB: [a + 1, 0, 0], restLength: 1 }),
    ...(type === 'spherical' && id === 8 && { motorVelocity: [1, 2, 3], maxMotorTorque: 3 }),
    ...(type === 'parallel' && { axis: [0, 0, 1], hertz: 5, dampingRatio: 1, maxTorque: 6 }),
    ...(type === 'hinge' && {
      axis: [0, 0, 1],
      ...(id !== 3 && { motorSpeed: 2, maxMotorTorque: 3 }),
      ...(id === 18 && { limits: [-0.04, 0.04] }),
    }),
    ...(type === 'wheel' && {
      axis: [1, 0, 0],
      axle: [0, 0, 1],
      motorSpeed: 3,
      maxMotorTorque: 3,
      suspensionHertz: 3,
      suspensionDampingRatio: 0.5,
    }),
    ...(type === 'prismatic' && {
      axis: [1, 0, 0],
      motorSpeed: 0.75,
      maxMotorForce: 35,
      ...(id === 19 && { limits: [-0.02, 0.035] }),
    }),
    ...(type === 'motor' && {
      angularVelocity: [2, 1, 1],
      maxMotorTorque: 3,
      linearVelocity: [0.5, 0.25, -0.25],
      maxMotorForce: 25,
    }),
  });
  const second =
    id === 15 || id === 17
      ? addJoint(w, {
          bodyA: b[2]!,
          bodyB: b[3]!,
          type: 'distance',
          anchorA: [2, 0, 0],
          anchorB: [3, 0, 0],
          restLength: 1,
        })
      : undefined;
  const thresholds = new Map([
    [
      joint,
      {
        forceThreshold: id === 10 ? 0 : 20,
        ...([4, 6, 7, 8, 9, 18].includes(id) && { torqueThreshold: 2.1 }),
      },
    ],
  ]);
  if (second) thresholds.set(second, { forceThreshold: 20 });
  return { w, b, joint, second, substeps, thresholds };
}
