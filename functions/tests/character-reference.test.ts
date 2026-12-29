import { expect, it } from 'bun:test';
import { addBody, addCollider, createWorld, moveCharacter, checksum } from '../src/index';
import samples from './fixtures/rapier-character.json';

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const check = (actual: readonly number[], reference: number[]) => {
  reference.forEach((x, i) => expect(Math.abs(actual[i]! - x)).toBeLessThan(2e-6));
};

for (const dims of [2, 3] as const)
  it(`matches Rapier ${dims}D slope thresholds, wall motion and both contact witnesses`, () => {
    for (const sample of samples.filter((x) => x.dims === dims)) {
      const { angle, move, slide, minimum, max, nudge } = sample;
      const world = createWorld({ dims });
      const vec = (x: number, y: number) => [x, y, 0].slice(0, dims);
      const normal = vec(-Math.sin(rad(angle)), Math.cos(rad(angle)));
      const body = addBody(world, { type: 'static', position: vec(angle === 90 ? 1.51 : 0, 0) });
      addCollider(world, body, {
        density: 1,
        shape: dims === 2 ? { type: 'halfSpace2d', normal } : { type: 'halfSpace', normal },
      });
      const shape =
        dims === 2
          ? { type: 'circle' as const, radius: 0.5 }
          : { type: 'sphere' as const, radius: 0.5 };
      const from = vec(0, angle === 90 ? 0 : 0.51 / normal[1]!);
      const before = checksum(world);
      const p = moveCharacter(world, shape, from, vec(move[0]!, move[1]!), {
        skin: 0.01,
        slide,
        maxSlope: rad(max),
        minSlideSlope: rad(minimum),
        normalNudge: nudge,
      });
      expect(checksum(world)).toEqual(before);
      check(p.translation, sample.result);
      expect(p.supported).toBe(sample.grounded);
      expect(p.grounded).toBe(angle <= max);
      expect(p.hits.length).toBe(sample.count);
      const h = p.hits[0]!;
      check(h.applied, sample.before);
      check(h.remaining, sample.left);
      check(h.point, sample.point);
      check(h.shapePoint, sample.contact);
      expect(h.distance).toBeCloseTo(sample.toi, 5);
    }
  });

it('preserves cross-slope motion with a different up axis and a downhill lock', () => {
  const w = createWorld({ dims: 3 });
  const normal = [-0.5, 0, Math.sqrt(0.75)];
  const body = addBody(w, { type: 'static' });
  addCollider(w, body, { density: 1, shape: { type: 'halfSpace', normal } });
  const p = moveCharacter(
    w,
    { type: 'sphere', radius: 0.5 },
    [0, 0, 0.501 / normal[2]!],
    [0, 3, -1],
    { minSlideSlope: Math.PI / 4, up: [0, 0, 1] }
  );
  check(p.translation, [0, 3, 0]);
  expect(p.grounded).toBe(true);
});

it('validates slide parameters before movement and respects a second wall during the nudge', () => {
  const world = createWorld({ dims: 2 });
  const shape = { type: 'circle' as const, radius: 0.5 };
  for (const options of [
    { normalNudge: -1 },
    { normalNudge: Infinity },
    { minSlideSlope: Math.PI },
    { minSlideSlope: NaN },
    { slide: 0 as unknown as boolean },
  ])
    expect(() => moveCharacter(world, shape, [0, 0], [1, 0], options)).toThrow();
  for (const sign of [-1, 1]) {
    const body = addBody(world, { type: 'static', position: [0.55 * sign, 0] });
    addCollider(world, body, { density: 1, shape: { type: 'halfSpace2d', normal: [-sign, 0] } });
  }
  const p = moveCharacter(world, shape, [0, 0], [1, 0], { normalNudge: 0.2 });
  expect(Math.abs(p.position[0]!)).toBeLessThanOrEqual(0.05);
  expect(p.hits.length).toBeGreaterThan(1);
});

it('does not report support at a distance when no collision caused a nudge', () => {
  const w = createWorld({ dims: 2 });
  addCollider(w, addBody(w, { type: 'static' }), {
    density: 1,
    shape: { type: 'halfSpace2d', normal: [0, 1] },
  });
  const p = moveCharacter(w, { type: 'circle', radius: 0.5 }, [0, 0.52], [1, 0], {
    normalNudge: 0.05,
  });
  expect(p.supported).toBe(false);
  expect(p.grounded).toBe(false);
});
