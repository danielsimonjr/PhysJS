import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  addHeightfield,
  createWorld,
  findContacts,
  getCollider,
  getHeightfieldColliders,
  heightfield,
  replayBoxCommands,
  setCollisionGroups,
  setHeightfieldHeights,
  setHeightfieldHoles,
  type BodyHandle,
  type World,
} from '../src/index';

const nativeId = (slot: number) => (BigInt(slot) << 32n) | 1n;
const meshId = nativeId(1);
const flat = [
  [0, 0, 0],
  [0, 0, 0],
];

/** Two cells that meet along x = 2, from z = -2 to z = 2. Triangles 1 and 2 share that edge.
 * The ball rests just past the edge, above the second cell. */
function seam(heights: number[][], x: number, y: number) {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const ground = addBody(world, { type: 'static' });
  const field = addHeightfield(world, ground, heights, {
    origin: [0, 0, -2],
    spacing: [2, 4],
    fixInternalEdges: true,
  });
  const ball = addBody(world, { type: 'dynamic', position: [x, y, 0.3] });
  addCollider(world, ball, { shape: { type: 'sphere', radius: 0.25 }, density: 1 });
  return { world, field, ball, triangles: getHeightfieldColliders(world, field) };
}

/** Terrain contacts with each normal pointing from the triangle to the ball. */
function terrainContacts(world: World, ball: BodyHandle) {
  return findContacts(world).map(({ colliderA, colliderB, bodyB, normal }) =>
    bodyB === ball
      ? { triangle: colliderA, normal: [...normal] }
      : { triangle: colliderB, normal: normal.map((v) => -v) }
  );
}

function expectNormal(actual: readonly number[], expected: readonly number[]) {
  for (let k = 0; k < 3; k++) expect(actual[k]!).toBeCloseTo(expected[k]!, 6);
}

describe('triangle edge cache after direct collider map writes', () => {
  it('refreshes an unchanged triangle when setHeightfieldHeights edits its neighbour', () => {
    // The second cell falls away at 45 degrees, so x = 2 is a real convex ridge.
    const slope = [
      [0, 0, -2],
      [0, 0, -2],
    ];
    const { world, field, ball, triangles } = seam(slope, 2.02, 0.245);
    const kept = triangles[1]!;
    const edited = triangles[2]!;
    const record = getCollider(world, kept);
    const editedRecord = getCollider(world, edited);

    // Warm the cache. The unchanged triangle owns the genuine ridge contact.
    const ridge = terrainContacts(world, ball);
    expect(ridge.map((c) => c.triangle)).toEqual([kept]);
    expect(ridge[0]!.normal[0]!).toBeGreaterThan(0.05);

    setHeightfieldHeights(world, field, flat);
    expect(getHeightfieldColliders(world, field)).toEqual(triangles);
    expect(getCollider(world, kept)).toBe(record);
    expect(getCollider(world, edited)).not.toBe(editedRecord);

    // The seam is now flat. Stale ridge data on the unchanged triangle adds a tilted normal.
    const level = terrainContacts(world, ball);
    expect(level.map((c) => c.triangle)).toEqual([edited]);
    expectNormal(level[0]!.normal, [0, 1, 0]);
  });

  it('refreshes an unchanged triangle when setHeightfieldHoles removes and restores its neighbour', () => {
    const { world, field, ball, triangles } = seam(flat, 2.1, 0.2);
    const kept = triangles[1]!;
    const record = getCollider(world, kept);

    const closed = terrainContacts(world, ball);
    expect(closed.map((c) => c.triangle)).toEqual([triangles[2]!]);
    expectNormal(closed[0]!.normal, [0, 1, 0]);

    // The edge at x = 2 becomes an outer boundary. A stale flat neighbour rejects its contact.
    setHeightfieldHoles(world, field, [[false, true]]);
    expect(getCollider(world, kept)).toBe(record);
    const rim = terrainContacts(world, ball);
    const length = Math.hypot(0.1, 0.2);
    expect(rim.map((c) => c.triangle)).toEqual([kept]);
    expectNormal(rim[0]!.normal, [0.1 / length, 0.2 / length, 0]);

    // The restored cell has new handles. Its return must hide the edge again.
    setHeightfieldHoles(world, field, [[false, false]]);
    expect(getCollider(world, kept)).toBe(record);
    const refilled = terrainContacts(world, ball);
    expect(refilled.map((c) => c.triangle)).toEqual([getHeightfieldColliders(world, field)[2]!]);
    expectNormal(refilled[0]!.normal, [0, 1, 0]);
  });

  it('keeps seams filtered after a replayed Box3D filter edit that retains its contacts', () => {
    const initial = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(initial, { type: 'static' });
    const mesh = addColliders(
      initial,
      ground,
      heightfield(
        Array.from({ length: 4 }, () => [0, 0, 0, 0]),
        { origin: [-3, 0, -3], spacing: [2, 2], fixInternalEdges: true }
      )
    );
    // Slightly off a cell diagonal, where an unfiltered neighbour reports a tilted edge normal.
    const ball = addBody(initial, { type: 'dynamic', position: [-0.02, 0.245, 0.02] });
    const sphere = addCollider(initial, ball, {
      shape: { type: 'sphere', radius: 0.25 },
      density: 1,
    });

    const run = replayBoxCommands(filterRecording(meshId, 2n), initial, {
      constraintOrder: 'box',
      contactSubscriptions: 'creation',
      contactCallbacks: 'box',
      bodies: new Map([
        [nativeId(1), ground],
        [nativeId(2), ball],
      ]),
      shapeParts: new Map([
        [meshId, mesh],
        [nativeId(2), [sphere]],
      ]),
    });

    // The first frame ran detection on this world, so the edge cache was warm before the edit.
    expect(run.world.solver.touching.size).toBeGreaterThan(0);
    for (const h of mesh)
      expect(getCollider(run.world, h)!.collisionGroups).toEqual({
        membership: 2,
        filter: 0xffffffff,
      });
    // The ordinary setter retires this allocation. Only the retained-filter write keeps it.
    expect(run.world.solver.box3D?.allocated?.pairs).toHaveLength(1);

    const contacts = terrainContacts(run.world, ball);
    expect(contacts.length).toBeGreaterThan(0);
    for (const c of contacts) expectNormal(c.normal, [0, 1, 0]);
  });

  it('compares seam masks by value and includes groupIndex', () => {
    const { world, ball, triangles } = seam(flat, 2.02, 0.245);
    const kept = triangles[1]!;
    const other = triangles[2]!;
    setCollisionGroups(world, kept, { membership: 1, filter: 0xffffffff });
    setCollisionGroups(world, other, { membership: 1n, filter: 0xffffffffn });
    const joined = terrainContacts(world, ball);
    expect(joined.map((c) => c.triangle)).toEqual([other]);
    expectNormal(joined[0]!.normal, [0, 1, 0]);

    // Another group can collide with different bodies, so its edge has to stay exposed.
    setCollisionGroups(world, kept, { membership: 1, filter: 0xffffffff, groupIndex: 3 });
    expect(terrainContacts(world, ball).map((c) => c.triangle)).toEqual([kept, other]);
  });
});

function command(opcode: number, payload: Buffer) {
  const header = Buffer.alloc(4);
  header.writeUInt32LE(((payload.length << 8) | opcode) >>> 0);
  return Buffer.concat([header, payload]);
}

/** A Box3D 2.2 recording with an empty image: a zero-time step that only detects contacts, one
 * shape filter edit that does not reset the proxy, and the end marker. */
function filterRecording(shape: bigint, category: bigint) {
  const world = 1;
  const step = Buffer.alloc(12);
  step.writeInt32LE(world, 0);
  step.writeFloatLE(0, 4);
  step.writeInt32LE(1, 8);
  const filter = Buffer.alloc(29);
  filter.writeBigUInt64LE(shape, 0);
  filter.writeBigUInt64LE(category, 8);
  filter.writeBigUInt64LE(0xffffffffffffffffn, 16);
  filter.writeInt32LE(0, 24);
  filter.writeUInt8(0, 28); // Keep the contacts (reset = false).
  const end = Buffer.alloc(4);
  end.writeInt32LE(world, 0);
  const commands = Buffer.concat([command(0x80, step), command(0x54, filter), command(0x01, end)]);

  const header = Buffer.alloc(48);
  header.writeUInt32LE(0x43523342, 0);
  header.writeUInt16LE(2, 4);
  header.writeUInt16LE(2, 6);
  header.writeFloatLE(1, 12);
  header.writeBigUInt64LE(BigInt(header.length + commands.length), 32);
  return Buffer.concat([header, commands]);
}
