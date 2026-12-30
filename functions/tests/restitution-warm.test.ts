import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createWorld,
  createWasmStepper,
  getLinearVelocity,
  restore,
  setLinearVelocity,
  snapshot,
  step,
  type BodyHandle,
  type ShapeDescriptor,
} from '../src/index';

const dt = 1 / 500;
function landing(dims: 2 | 3, groundFirst: boolean, warmStart: boolean) {
  const y = (v: number) => [0, v, 0].slice(0, dims);
  const w = createWorld({
    dims,
    gravity: y(0),
    solver: { warmStart, iterations: 200, restitutionThreshold: 0.15 },
  });
  const ground = () => addBody(w, { type: 'static' });
  const ball = (mass: number, height: number, vy: number) =>
    addBody(w, {
      type: 'dynamic',
      position: y(height),
      linearVelocity: y(vy),
      mass,
      inertia: dims === 3 ? [0.4 * mass, 0.4 * mass, 0.4 * mass] : [0.5 * mass],
    });
  const first = groundFirst ? ground() : undefined;
  const lower = ball(1, 1, -3),
    upper = ball(4, 3, 0);
  const floor = first ?? ground();
  const shape = (body: BodyHandle): ShapeDescriptor =>
    body === floor
      ? dims === 3
        ? { type: 'halfSpace', normal: y(1) }
        : { type: 'halfSpace2d', normal: y(1) }
      : dims === 3
        ? { type: 'sphere', radius: 1 }
        : { type: 'circle', radius: 1 };
  for (const body of groundFirst ? [floor, lower, upper] : [lower, upper, floor])
    addCollider(w, body, {
      shape: shape(body),
      density: 1,
      contributesMass: false,
      friction: 0,
      restitution: body === floor ? 0 : 0.75,
      combine: { restitution: 'min' },
    });
  return { w, lower, upper, y };
}

for (const dims of [2, 3] as const) {
  it('measures ' + dims + 'D rebound before seeding a neighbouring support', () => {
    for (const groundFirst of [true, false])
      for (const warmStart of [true, false]) {
        const { w, lower, upper, y } = landing(dims, groundFirst, warmStart);
        // The lower ball lands inelastically. The upper ball is separating.
        step(w, dt);
        for (const body of [lower, upper]) expect(getLinearVelocity(w, body)[1]).toBeCloseTo(0, 12);
        const saved = snapshot(w);
        for (const advance of [step, createWasmStepper()])
          for (const approach of [0, 2]) {
            restore(w, saved);
            if (approach) setLinearVelocity(w, upper, y(-approach));
            let reused = false;
            advance(w, dt, {
              postSolve: (c) => {
                reused ||= c.persisted;
              },
            });
            expect(reused).toBe(warmStart);
            // A cached 3 N s support impulse cannot add to the real approach speed.
            expect(getLinearVelocity(w, lower)[1]).toBeCloseTo(0, 10);
            expect(getLinearVelocity(w, upper)[1]).toBeCloseTo(0.75 * approach, 10);
          }
      }
  });
}
