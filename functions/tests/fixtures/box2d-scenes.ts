import { addBody, addCollider, addJoint, createWorld } from '../../src/index';
// Joint, anchor to ground, offset in metres, friction, moving disk count.
export const scenes = [
  ['distance', false, 0, 0, 2],
  ['fixed', true, 0, 0, 2],
  ['distance', true, 0, 0, 2],
  ['driven', true, 0, 0.6, 2],
  ['revolute', true, 0.2, 0.6, 2],
  ['fixed', true, 0.2, 0.6, 2],
  ['distance', false, 0, 0, 3],
  ['distance', false, 0, 0, 3],
  ['fixed', false, 0, 0, 3],
  ['revolute', false, 0.15, 0.6, 3],
  ['driven', false, 0, 0.6, 3],
  ['fixed', true, 0, 0, 3],
  ['fixed', true, 0, 0, 3],
  ['distance', true, 0, 0, 3],
  ['fixed', true, 0, 0, 3],
  ['distance', false, 0, 0, 3],
  ['prismatic', true, 0, 0, 2],
  ['prismatic', true, 0.15, 0.6, 2],
  ['wheel', true, 0, 0.6, 2],
  ['wheel', false, 0, 0.6, 3],
  ['fixed', true, 0, 0, 2],
  ['fixed', true, 0, 0, 2],
  ['fixed', true, 0, 0, 2],
  ['fixed', true, 0, 0, 2],
  ['fixed', true, 0, 0, 3],
  ['distance', true, 0, 0, 3],
] as const;
export function make(id: number) {
  const [kind, anchored, offset, friction, n] = scenes[id]!;
  const w = createWorld({
    dims: 2,
    gravity: [0, 0],
    solver: { sleeping: false, warmStart: id !== 7 },
  });
  const speeds = anchored ? [0, -4, -5] : [-2, 0.5, -5];
  if (id === 11) speeds.splice(0, 3, 0, -2, -4);
  const gap = id >= 24 ? 0.0125 : id >= 20 ? 0.0025 + 0.005 * (id - 20) : 0;
  if (gap) speeds[1] = -2;
  if (id >= 24) speeds[2] = id === 24 ? -2 : -3;
  const b = Array.from({ length: n + 1 }, (_, i) => {
    const x = i === 0 ? (id === 8 ? 0.25 : 0) : speeds[i - 1]!;
    const h = addBody(w, {
      type: i > 0 ? 'dynamic' : id === 8 ? 'kinematic-velocity' : 'static',
      mass: 1,
      position: [i + (i >= 2 ? gap : 0), 0],
      linearVelocity: [x, i === 2 && friction ? 0.5 : 0],
    });
    addCollider(w, h, {
      shape: { type: 'circle', radius: 0.5 },
      density: 1,
      friction,
      restitution: id === 14 || id === 15 ? 0.65 : 0,
    });
    return h;
  });
  const a = anchored ? 0 : 1;
  const joint = addJoint(w, {
    bodyA: b[a]!,
    bodyB: b[a + 1]!,
    ...(kind === 'distance'
      ? { type: 'distance', anchorA: [a, 0], anchorB: [a + 1, 0], restLength: 1 }
      : {
          type: kind === 'driven' ? 'revolute' : kind,
          anchorA: [anchored ? 1 - offset : 1.5, offset],
          ...(kind === 'driven' && { motorSpeed: 1.25, maxMotorTorque: 3 }),
          ...(kind === 'wheel' && {
            axis: [1, 0],
            motorSpeed: 3,
            maxMotorTorque: 2,
            suspensionHertz: 3,
            suspensionDampingRatio: 0.5,
            limits: [-0.09, 0.09],
          }),
          ...(kind === 'prismatic' && {
            axis: [1, 0],
            motorSpeed: 0.75,
            maxMotorForce: 35,
            limits: [-0.08, 0.035],
          }),
        }),
  });
  const second =
    id === 12 || id === 13 || id >= 24
      ? addJoint(w, {
          bodyA: b[2]!,
          bodyB: b[3]!,
          ...(id === 12 || id === 24
            ? { type: 'distance', anchorA: [2 + gap, 0], anchorB: [3 + gap, 0], restLength: 1 }
            : { type: 'fixed', anchorA: [2.5 + gap, 0] }),
        })
      : undefined;
  const thresholds = new Map([
    [
      joint,
      {
        forceThreshold: 20,
        ...(kind === 'driven' && { torqueThreshold: 2.1 }),
        ...(kind === 'wheel' && { torqueThreshold: 1.9 }),
      },
    ],
  ]);
  if (second) thresholds.set(second, { forceThreshold: 20 });
  return { w, b, joint, second, thresholds };
}
