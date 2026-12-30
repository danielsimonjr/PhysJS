import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addVoxelGrid,
  combineVoxelStates,
  linkVoxelSurfaces,
  createWasmStepper,
  createWorld,
  getPosition,
  getLinearVelocity,
  checksum,
  stepContinuous,
  step,
  type ContinuousImpact,
} from '../src/index';
import capture from './fixtures/rapier-voxel-corner.json';

const dt = 0.02;
const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
function seam(
  dims: 2 | 3,
  move: number,
  turns: number,
  tree: boolean,
  reverse: boolean,
  link = combineVoxelStates
) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const w = createWorld({
    dims,
    gravity: v(0, 0),
    solver: { broadphase: tree ? 'tree' : 'sweep' },
  });
  function chunk(left: boolean) {
    const x = left ? -1 : 0;
    const owner = addBody(w, {
      type: 'kinematic-velocity',
      position: v(x, -1),
      linearVelocity: v(move / dt, 0),
      angularVelocity: [0, 0, left ? (turns * 2 * Math.PI) / dt : 0].slice(dims === 2 ? 2 : 0),
    });
    const grid = addVoxelGrid(w, owner, [v(0, 0)], v(1, 1, 1), {
      origin: v(0, 0, -0.5),
      friction: 0,
    });
    return { owner, grid };
  }
  const first = chunk(!reverse),
    second = chunk(reverse);
  const left = reverse ? second : first,
    right = reverse ? first : second;
  link(w, left.grid, right.grid);
  const ball = addBody(w, {
    type: 'dynamic',
    position: v(-0.6, 0.4),
    linearVelocity: v((0.9 + move) / dt, -20),
  });
  addCollider(w, ball, {
    shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 },
    density: 1,
    friction: 0,
  });
  return { w, ball, wall: right.owner, ground: left.owner };
}

for (const data of capture) {
  const dims = data.dims as 2 | 3;
  const move = data.translationX;
  it('exposes a ' + dims + 'D seam inside one complete turn with X travel ' + move, () => {
    for (const reverse of [false, true]) {
      const hashes = [];
      for (const advance of steppers) {
        const { w, ball, wall } = seam(dims, move, -1, !!move, reverse);
        const found: ContinuousImpact[] = [];
        const splits = stepContinuous(w, dt, {
          advance,
          preContinuous(hit) {
            found.push(hit);
            return true;
          },
        });
        expect(splits).toBe(2);
        const contact = found[0]!;
        expect(contact.bodyA).toBe(wall);
        expect(contact.bodyB).toBe(ball);
        expect(contact.fraction).toBeCloseTo(0.5, 8);
        expect(Math.abs(contact.fraction - data.toi)).toBeLessThan(3.6e-5);
        data.normal.forEach((n, k) => expect(Math.abs(contact.normal[k]! - n)).toBeLessThan(0.002));
        // The contact centre relative to the stationary corner is (-.15,.2).
        // Frictionless projection removes inward speed of 43 m/s.
        expect(getLinearVelocity(w, ball)[0]).toBeCloseTo(19.2 + move / dt, 5);
        expect(getLinearVelocity(w, ball)[1]).toBeCloseTo(14.4, 5);
        expect(getPosition(w, ball)[0]).toBeCloseTo(0.042 + move, 6);
        expect(getPosition(w, ball)[1]).toBeCloseTo(0.344, 6);
        hashes.push(checksum(w));
      }
      expect(new Set(hashes).size).toBe(1);
    }
  });
}
for (const dims of [2, 3] as const) {
  it(
    'rechecks a ' + dims + 'D surface link at the actual impact time inside one revolution',
    () => {
      const { w, ball } = seam(dims, 0, -1, false, false, linkVoxelSurfaces);
      expect(stepContinuous(w, dt)).toBe(2);
      expect(getLinearVelocity(w, ball)[0]).toBeCloseTo(19.2, 5);
      expect(getLinearVelocity(w, ball)[1]).toBeCloseTo(14.4, 5);
    }
  );
  it('keeps the ' + dims + 'D common edge covered under a shared translation', () => {
    const { w, ball, ground } = seam(dims, 0.8, 0, true, false);
    const ids = new Set<number>();
    stepContinuous(w, dt, {
      preContinuous(hit) {
        ids.add(hit.bodyA);
        return true;
      },
    });
    expect([...ids]).toEqual([ground]);
    expect(getLinearVelocity(w, ball)[0]).toBeCloseTo(85, 7);
    expect(getLinearVelocity(w, ball)[1]).toBeCloseTo(0, 7);
  });
  it('keeps a ' + dims + 'D swept voxel callback veto local to the current attempt', () => {
    const { w, ball } = seam(dims, 0, -1, false, false);
    let count = 0;
    expect(
      stepContinuous(w, dt, {
        preContinuous() {
          count++;
          return false;
        },
      })
    ).toBe(1);
    expect(count).toBe(1);
    expect(getPosition(w, ball)[0]).toBeCloseTo(0.3, 6);
  });
}
