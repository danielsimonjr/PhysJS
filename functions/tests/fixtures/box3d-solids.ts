import { createWorld, addBody, addCollider, setBodyContactRecycling } from '../../src/index';

export function makeSolids(scene: number, warmStart = true) {
  const world = createWorld({
    dims: 3,
    gravity: [0, scene === 4 ? 0 : -10, 0],
    solver: { sleeping: false, warmStart, contactRecycleDistance: scene === 11 ? 0.2 : 0.05 },
  });
  const material = { density: 16, friction: [2, 3, 4].includes(scene) ? 0.6 : 0, restitution: 0 };
  const moving = [1, 2, 3, 5, 6, 7, 12].includes(scene);
  const support = addBody(world, {
    type: moving ? 'kinematic-velocity' : scene === 4 ? 'dynamic' : 'static',
    mass: 1,
    position: [0, -0.25, 0],
    angularVelocity: [
      0,
      scene === 2 || scene === 6 || scene === 12 ? 0.4 : 0,
      [1, 5, 7].includes(scene) ? -0.35 : 0,
    ],
    linearVelocity: [scene === 3 ? 0.5 : 0, 0, 0],
  });
  const ball = { type: 'sphere' as const, radius: 0.25 };
  const rod = {
    rotation: [Math.SQRT1_2, 0, 0, -Math.SQRT1_2],
    shape: { type: 'capsule' as const, radius: 0.25, halfHeight: 0.375 },
  };
  addCollider(world, support, {
    ...material,
    ...(scene === 7 || scene === 12
      ? rod
      : { shape: scene === 8 ? ball : { type: 'box' as const, halfExtents: [1, 0.25, 0.75] } }),
  });
  const round = [5, 7, 8, 11].includes(scene);
  const rider = addBody(world, {
    type: 'dynamic',
    mass: 1,
    position: [scene === 8 ? 0 : 0.125, scene === 6 || scene === 12 || round ? 0.25 : 0.125, 0],
    linearVelocity: [
      scene === 4 ? 0.125 : [0, 9, 10].includes(scene) ? 0.73 : scene === 8 ? 0.151 : 0,
      scene === 4 ? -1 : 0,
      0,
    ],
    angularVelocity: [0, scene === 11 ? 1.25 : 0, 0],
  });
  if (scene === 9) setBodyContactRecycling(world, rider, false);
  const handle = addCollider(world, rider, {
    ...material,
    ...(scene === 6 || scene === 12
      ? rod
      : { shape: round ? ball : { type: 'box' as const, halfExtents: [0.375, 0.125, 0.25] } }),
  });
  return { world, support, rider, handle };
}
