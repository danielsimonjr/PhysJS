import {
  addBody,
  addCollider,
  addTriangleMesh,
  createWorld,
  setAxisLocks,
  setPosition,
  type ColliderHandle,
} from '../../src/index';
import { makeStack } from './box3d-stacks';

export function makeSpatial(scene: number) {
  if (scene === 0) {
    const stack = makeStack(0);
    // Box3D stores the upper centre at float32(0.2 + 0.4). That small gap
    // selects speculative bias on the first pass of the oblique impact.
    setPosition(stack.world, stack.bodies[1]!, [0, Math.fround(0.6), 0]);
    return stack;
  }
  if (scene < 6 || scene === 12) return scene === 12 ? makeStack(4, 1.2) : makeStack(scene);
  if (scene === 14) {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
    const body = addBody(world, { type: 'dynamic', mass: 1, angularVelocity: [7, 3, -2] });
    addCollider(world, body, {
      density: 1000,
      shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] },
    });
    return { world, meshes: [], bodies: [body] };
  }
  const paired = scene === 11 || scene >= 15,
    rod = scene === 8,
    free = scene === 9;
  const impact = paired || scene === 10,
    tilt = scene === 7 || scene === 10 || scene === 13;
  const world = createWorld({
    dims: 3,
    gravity: [0, free || impact ? 0 : -10, 0],
    solver: {
      sleeping: false,
      warmStart: scene !== 13,
      contactRecycleDistance: scene === 13 ? 0 : 0.05,
    },
  });
  const floor = addBody(world, {
    type: paired ? 'static' : free ? 'dynamic' : 'kinematic-velocity',
    mass: 0.3,
    inertia: [1, 1, 1],
    linearVelocity: paired ? [0, 0, 0] : [0.25, 0, 0.1],
    angularVelocity: paired ? [0, 0, 0] : tilt ? [0, 0, -0.35] : [0, 0.5, 0],
  });
  const material = { friction: 0, restitution: impact ? 0.65 : 0 };
  const meshes: (readonly ColliderHandle[])[] = [];
  const h = scene === 6 ? 0.5 : rod ? 0.25 : 0;
  if (scene === 15)
    addCollider(world, floor, {
      ...material,
      density: 1,
      rotation: [Math.SQRT1_2, 0, 0, -Math.SQRT1_2],
      shape: { type: 'capsule', radius: 0.25, halfHeight: 0.36 },
    });
  else if (paired)
    addCollider(world, floor, { ...material, density: 1, shape: { type: 'sphere', radius: 0.25 } });
  else
    meshes.push(
      addTriangleMesh(
        world,
        floor,
        [
          [-1, h, -1],
          [0, 0, -1],
          [1, h, -1],
          [-1, h, 1],
          [0, 0, 1],
          [1, h, 1],
        ],
        [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5],
        material
      ).handles
    );
  const body = addBody(world, {
    type: 'dynamic',
    mass: 1,
    position: paired
      ? [0, scene === 16 ? 0.5 : 0.508, 0]
      : h
        ? [0, rod ? 0.239 : 0.2851, 0.1]
        : [-0.25, impact ? 0.267 : 0.255, 0.085],
    linearVelocity: [0, impact ? -3 : free ? -1 : 0, 0],
  });
  addCollider(world, body, {
    ...material,
    density: 1,
    ...(rod && { rotation: [Math.SQRT1_2, 0, 0, -Math.SQRT1_2] }),
    shape: rod
      ? { type: 'capsule', radius: 0.14, halfHeight: 0.36 }
      : { type: 'sphere', radius: 0.25 },
  });
  setAxisLocks(world, body, { rotation: true });
  return { world, meshes, bodies: free ? [body, floor] : [body] };
}
