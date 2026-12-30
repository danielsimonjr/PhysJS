import {
  addBody,
  addCollider,
  addTriangleMesh,
  createWorld,
  setAxisLocks,
  type BodyHandle,
  type ColliderHandle,
} from '../../src/index';
export function makeStack(scene: number, spin = 0.4) {
  const world = createWorld({
    dims: 3,
    gravity: [0, scene === 0 ? 0 : -10, 0],
    solver: { sleeping: false, warmStart: true, contactRecycleDistance: 0.05 },
  });
  const angle = scene === 1 || scene === 2 ? -0.175 : 0;
  const rotation = [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)];
  const rotate = (x: number, y: number) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle),
    0,
  ];
  const speed = scene === 2 ? 0.75 : scene === 5 ? 0.5 : 0;
  const surface = { friction: scene === 1 ? 0 : 0.6, restitution: 0 };
  const meshes: (readonly ColliderHandle[])[] = [];
  if (scene !== 0) {
    const base = addBody(world, {
      type: [2, 4, 5].includes(scene) ? 'kinematic-velocity' : 'static',
      rotation,
      linearVelocity: rotate(speed, 0),
      angularVelocity: [0, scene === 4 ? spin : 0, 0],
      position: [0, scene === 5 ? -0.2 : 0, 0],
    });
    if (scene === 5)
      addCollider(world, base, {
        ...surface,
        density: 1000,
        shape: { type: 'box', halfExtents: [3, 0.2, 1.5] },
      });
    else {
      const vertices: number[][] = [],
        indices: number[] = [];
      for (let j = 0; j <= 4; j++)
        for (let i = 0; i <= 8; i++) {
          const v = vertices.length;
          vertices.push([0.75 * (i - 4), 0, 0.75 * (j - 2)]);
          if (i && j) indices.push(v - 10, v - 1, v - 9, v - 9, v - 1, v);
        }
      meshes.push(addTriangleMesh(world, base, vertices, indices, surface).handles);
    }
  }
  const bodies: BodyHandle[] = [];
  for (let i = 0; i < [2, 1, 1, 3, 2, 3][scene]!; i++) {
    const impact = scene === 0 && i === 1;
    const body = addBody(world, {
      type: 'dynamic',
      mass: 1,
      rotation,
      position: rotate(
        scene === 4 ? 0.6 : angle ? -1.1 : 0,
        (scene === 0 || scene === 5 ? 0.2 : 0.205) + 0.4 * i
      ),
      linearVelocity: impact
        ? [2, -3, -1]
        : angle
          ? rotate(speed + (scene === 1 ? 4 : 2.2), 0)
          : [0, 0, 0],
      angularVelocity: [0, impact ? 7 : 0, 0],
    });
    addCollider(world, body, {
      ...surface,
      density: 1000,
      shape: { type: 'box', halfExtents: [0.4, 0.2, 0.325] },
    });
    if (scene === 1) setAxisLocks(world, body, { rotation: true });
    bodies.push(body);
  }
  return { world, meshes, bodies };
}
