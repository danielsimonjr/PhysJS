import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createWorld, addBody, addCollider, moveCharacter, checksum } from '../src/index';

const rows = readFileSync(new URL('./fixtures/rapier-foot.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((row) => row.split(',').map(Number));

for (const dims of [2, 3] as const)
  it(
    'uses the full character footprint on rotating Rapier ' + dims + 'D platforms',
    () => {
      const flat = dims === 2;
      let count = 0,
        close = 0,
        shortNormal = 0;
      for (const r of rows) {
        if (r[0] !== dims) continue;
        const dt = r[1]!,
          gap = r[3]!,
          x = r[4]!,
          z = r[5]!,
          u = r[6]!,
          h = r[7]!,
          angle = r[8]!;
        const w = createWorld({ dims, gravity: Array<number>(dims).fill(0) });
        const b = addBody(w, {
          type: 'kinematic-velocity',
          position: [x, -0.25, z].slice(0, dims),
          linearVelocity: r.slice(9, 9 + dims),
          angularVelocity: r.slice(flat ? 14 : 12, 15),
        });
        addCollider(w, b, {
          density: 1,
          ...(angle ? { rotation: [Math.cos(angle / 2), 0, Math.sin(angle / 2), 0] } : {}),
          shape: flat
            ? { type: 'rectangle', halfExtents: [u, 0.25] }
            : { type: 'box', halfExtents: [u, 0.25, h] },
        });
        const before = checksum(w);
        const m = moveCharacter(
          w,
          flat
            ? { type: 'rectangle', halfExtents: [0.5, 0.5] }
            : { type: 'box', halfExtents: [0.5, 0.5, 0.5] },
          [0, 0.5 + gap, 0].slice(0, dims),
          r.slice(15, 15 + dims),
          { skin: 0.01, normalNudge: 0.0001, maxSlides: 20, groundPrediction: 0.05, platformDt: dt }
        );
        expect(checksum(w)).toBe(before);
        expect(m.hits.length).toBe(r[22]!);
        expect(m.supported).toBe(!!r[21]);
        const error = m.translation.map((v, i) => v - r[18 + i]!);
        const peak = Math.max(...error.map(Math.abs));
        expect(Math.abs(error[1]!)).toBeLessThan(0.000032);
        if (peak < 0.000032) close++;
        // On a short vertical normal Rapier sometimes drops all residual
        // tangential user input. Check the difference against the recorded
        // untravelled component, independently of platform speed or spin.
        if (r[23] === 0 && r[24] === 1 - 2 ** -24 && r[25] === 0 && r[15] !== 0) {
          shortNormal++;
          expect(peak).toBeLessThan(0.093501);
          for (const [i, e] of error.entries())
            if (i !== 1) expect(Math.abs(e - r[26 + i]!)).toBeLessThan(1e-7);
        } else expect(peak).toBeLessThan(0.000032);
        count++;
      }
      expect(count).toBe(flat ? 112 : 176);
      expect(close).toBe(count - 8);
      expect(shortNormal).toBe(8);
    },
    30000
  );
