import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  createWorld,
  createScenario,
  findContacts,
  getCollider,
  getPosition,
  raycast,
  loadScenario,
  serializeScenario,
  step,
  validateShape,
  chain2d,
  triangleMesh,
  heightfield,
} from '../src/index';

describe('two-sided zero-thickness terrain', () => {
  it('supports 2D chains, loops, double-sided rays, and physical contacts', () => {
    const world = createWorld({ dims: 2 });
    const handles = addColliders(
      world,
      addBody(world, { type: 'static' }),
      chain2d(
        [
          [-2, 0],
          [2, 0],
          [2, 3],
        ],
        { friction: 0.2 }
      )
    );
    expect(handles.length).toBe(2);
    expect(getCollider(world, handles[0]!)!.mass).toBe(0);
    expect(getCollider(world, handles[1]!)!.friction).toBe(0.2);
    expect(raycast(world, [0, 1], [0, -1])?.distance).toBeCloseTo(1, 12);
    expect(raycast(world, [0, -1], [0, 1])?.normal[1]).toBeCloseTo(-1, 12);
    expect(raycast(world, [1, 1], [1, 0])?.collider).toBe(handles[1]!);
    expect(raycast(world, [3, 1], [0, -1])).toBeUndefined();
    expect(
      chain2d(
        [
          [0, 0],
          [0, 2],
          [1, 2],
        ],
        { closed: true }
      )
    ).toHaveLength(3);
    const b = addBody(world, { type: 'dynamic', position: [0, 1] });
    addCollider(world, b, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
    for (let i = 0; i < 120; i++) step(world, 1 / 120);
    expect(getPosition(world, b)[1]).toBeCloseTo(0.25, 2);
  });

  it('keeps indexed faces distinct and rejects rays outside their triangle', () => {
    const world = createWorld({ dims: 3 });
    const mesh = triangleMesh(
      [
        [0, 0, 0],
        [2, 0, 0],
        [0, 0, 2],
      ],
      new Uint32Array([0, 1, 2])
    );
    const [h] = addColliders(world, addBody(world, { type: 'static', position: [2, 2, 0] }), mesh);
    expect(raycast(world, [2.25, 3, 0.25], [0, -1, 0])?.collider).toBe(h!);
    expect(raycast(world, [2.25, 0, 0.25], [0, 2, 0])?.normal[1]).toBeCloseTo(-1, 12);
    expect(raycast(world, [3.25, 3, 1.25], [0, -1, 0])).toBeUndefined();
    const body = addBody(world, { type: 'dynamic', position: [2.5, 2.4, 0.5] });
    addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
    const [contact] = findContacts(world);
    expect(contact!.points[0]!.depth).toBeCloseTo(0.1, 10);
    expect(contact!.normal[1]).toBeCloseTo(1, 10);
  });

  it('triangulates sloped terrain with origin and spacing and round trips scenarios', () => {
    const colliders = heightfield(
      [
        [0, 1, 2],
        [0, 1, 2],
      ],
      { origin: [-2, 1, -1], spacing: [2, 2] }
    );
    expect(colliders).toHaveLength(4);
    const { scenario } = createScenario({
      version: 1,
      world: { dims: 3 },
      assets: [{ id: 'slope', body: { type: 'static' }, colliders }],
      instances: [{ id: 'base', asset: 'slope' }],
    });
    const { world } = loadScenario(serializeScenario(scenario, 'yaml'), 'yaml');
    const hit = raycast(world, [1, 4, 0.25], [0, -1, 0]);
    expect(hit?.distance).toBeCloseTo(1.5, 12);
    expect(hit?.normal[0]).toBeCloseTo(-1 / Math.sqrt(5), 12);
    expect(hit?.normal[1]).toBeCloseTo(2 / Math.sqrt(5), 12);
  });

  it('supports resting bodies on a mesh', () => {
    const world = createWorld({ dims: 3 });
    addColliders(
      world,
      addBody(world, { type: 'static' }),
      heightfield(
        [
          [0, 0],
          [0, 0],
        ],
        { origin: [-2, 0, -2], spacing: [4, 4] }
      )
    );
    const b = addBody(world, { type: 'dynamic', position: [1, 1, -1] });
    addCollider(world, b, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
    for (let i = 0; i < 100; i++) step(world, 1 / 120);
    expect(getPosition(world, b)[1]).toBeCloseTo(0.25, 2);
  });

  it('refuses malformed geometry and invalid indices', () => {
    expect(() =>
      chain2d([
        [0, 0],
        [0, 0],
      ])
    ).toThrow();
    expect(() => heightfield([[0, 0], [0]])).toThrow();
    expect(() =>
      heightfield(
        [
          [0, 0],
          [0, 0],
        ],
        { spacing: [1, -1] }
      )
    ).toThrow();
    const vertices = [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
    ];
    for (const indices of [
      [1, 2],
      [1, 1, 1],
      [1, 2, 3],
      [1, 2, -1],
      [0.5, 1, 2],
    ])
      expect(() => triangleMesh(vertices, indices)).toThrow();
    expect(() =>
      validateShape({
        type: 'triangle',
        vertices: [
          [0, 0, 0],
          [1, 0, 0],
          [2, 0, 0],
        ],
      })
    ).toThrow();
  });
});
