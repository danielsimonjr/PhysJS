import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  characterContactPatches,
  createWorld,
  moveCharacterAndPush,
  getAngularVelocity,
  getLinearVelocity,
  type ShapeDescriptor,
} from '../src/index';

const rows = readFileSync(new URL('./fixtures/rapier-clip.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));

for (const dims of [2, 3] as const)
  for (let axis = 0; axis < dims; axis++) {
    it(
      'matches partially clipped Rapier ' + dims + 'D character pushes along axis ' + axis,
      () => {
        const group = rows.filter((r) => r[0] === dims && r[1] === axis);
        expect(group.length).toBe(dims === 2 ? 128 : 288);
        for (const row of group) {
          const sign = row[2]!,
            dt = row[4]!,
            mass = row[5]!,
            off = row[6]!,
            speed = row[7]!,
            delta = row[8]!,
            a = row[9]!,
            b = row[10]!,
            u = row[11]!,
            h = row[12]!,
            angle = row[13]!;
          const reference = row.slice(14);
          const flat = dims === 2;
          const rot = (x: number, y: number, z: number, mirror = true) =>
            Array.from(
              { length: dims },
              (_, i) => [x * (mirror ? sign : 1), y, z][(i + dims - axis) % dims]!
            );
          const zero = rot(0, 0, 0);
          const world = createWorld({ dims, gravity: zero, initialBodyCapacity: 1 });
          const target = addBody(world, {
            type: 'dynamic',
            position: rot(1.6, a - off, b + off),
            linearVelocity: rot(speed, 0, 0),
            angularVelocity: flat ? [off] : rot(0, off, off),
            mass: 2,
            inertia: flat ? [3] : [3, 3, 3],
          });
          const box = (halfExtents: number[]): ShapeDescriptor =>
            flat ? { type: 'rectangle', halfExtents } : { type: 'box', halfExtents };
          addCollider(world, target, {
            shape: box(rot(0.2, u, h, false)),
            offset: rot(0, off, -off),
            ...(!flat && {
              rotation: [Math.cos(angle / 2), ...rot(Math.sin(angle / 2), 0, 0, false)],
            }),
            density: 1,
            contributesMass: false,
          });
          const move = moveCharacterAndPush(
            world,
            box(rot(0.5, 0.5, 0.5, false)),
            zero,
            rot(delta, 0, 0),
            { mass, dt, normalNudge: 0.0001, skin: 0.01, maxSlides: 20 }
          );
          const pad = (x: readonly number[]) => (flat ? [...x, 0] : x);
          const result = [
            ...pad(move.translation),
            move.hits.length,
            ...pad(getLinearVelocity(world, target)),
            ...(flat ? [0, 0] : []),
            ...getAngularVelocity(world, target),
          ];
          const err = result.map((x, i) => Math.abs(x - reference[i]!));
          expect(err[3]).toBe(0);
          expect(Math.max(...err.slice(0, 3))).toBeLessThan(0.00017);
          expect(Math.max(...err.slice(4, 7))).toBeLessThan(0.000075);
          expect(Math.max(...err.slice(7))).toBeLessThan(0.000011);
        }
      },
      30000
    );
  }

it('retains eight edge crossings on a rotated face and both contributors at coincident vertices', () => {
  const character = { type: 'box', halfExtents: [0.5, 0.5, 0.5] } as const;
  for (const angle of [0, Math.PI / 4]) {
    const s = createWorld({ dims: 3 });
    const target = addBody(s, {
      type: 'static',
      position: [0, 0, 1.02],
      rotation: [Math.cos(angle / 2), 0, 0, Math.sin(angle / 2)],
    });
    addCollider(s, target, { shape: character, density: 1 });
    const { contacts } = characterContactPatches(s, character, [0, 0, 0], {}, 0.03)[0]!;
    expect(contacts.length).toBe(8);
    const unique = new Set(contacts.map((c) => c.point.map((x) => Math.round(x * 1e8)).join(',')));
    expect(unique.size).toBe(angle ? 8 : 4);
    for (const { point, gap } of contacts) {
      expect(point[2]).toBeCloseTo(0.52, 10);
      expect(gap).toBeCloseTo(0.02, 10);
    }
  }
});
