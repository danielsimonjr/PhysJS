import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createWorld,
  getAngularVelocity,
  getLinearVelocity,
  createWasmStepper,
  step,
  type SolvedContact,
} from '../src/index';
import captures from './fixtures/oblique.json';

function collide(
  dims: 2 | 3,
  friction: number,
  frictionModel: 'compression' | 'cone' | 'coulomb',
  advance: typeof step
) {
  const v = (x: number, y: number) => [x, y, 0].slice(0, dims);
  const w = createWorld({ dims, gravity: v(0, 0), solver: { frictionModel } });
  const bodies = [-1, 1].map((s) => {
    const body = addBody(w, {
      type: 'dynamic',
      position: v(s * 0.4, s * 0.3),
      linearVelocity: v(-2 * s, 0),
    });
    addCollider(w, body, {
      density: 1,
      shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
      friction,
      restitution: 0.75,
    });
    return body;
  });
  const contacts: SolvedContact[] = [];
  advance(w, 1 / 120, { postSolve: (c) => contacts.push(c) });
  expect(contacts.length).toBe(1);
  const { normalImpulse, impulse } = contacts[0]!;
  const mass = dims === 2 ? Math.PI / 4 : Math.PI / 6;
  const jn = normalImpulse / mass;
  const jt = (0.6 * impulse[0]! - 0.8 * impulse[1]!) / mass;
  expect(jt).toBeLessThanOrEqual(friction * jn + 1e-12);
  for (let i = 1; i < 12; i++) advance(w, 1 / 120);
  const samples = bodies.flatMap((b) => {
    const [x, y] = getLinearVelocity(w, b);
    return [x!, y!, getAngularVelocity(w, b).at(-1)!];
  });
  // Momentum and angular momentum per unit mass around the contact.
  const [x, y, spin, xb, yb, spinB] = samples;
  expect(x! + xb!).toBeCloseTo(0, 11);
  expect(y! + yb!).toBeCloseTo(0, 11);
  const inertia = dims === 2 ? 0.125 : 0.1;
  expect(0.6 * x! - 0.8 * y! + inertia * (spin! + spinB!)).toBeCloseTo(1.2, 11);
  expect(x! * x! + y! * y! + inertia * spin! * spin!).toBeLessThan(4);
  return { samples, jn, jt };
}

for (const [name, capture] of Object.entries(captures)) {
  it(`compares sticking and sliding against ${name} ${capture.version} on both steppers`, () => {
    const model = name === 'Chrono' ? 'cone' : 'compression';
    for (const advance of [step, createWasmStepper()]) {
      for (const regime of ['sticking', 'sliding'] as const) {
        const mu = regime === 'sticking' ? 0.4 : 0.05;
        const { samples, jn, jt } = collide(capture.dims === 2 ? 2 : 3, mu, model, advance);
        for (const [i, ref] of capture[regime].entries()) {
          const bound = i % 3 === 2 ? 1.1e-5 : 4e-7;
          expect(Math.abs(samples[i]! - ref)).toBeLessThan(bound);
        }
        if (regime === 'sticking') {
          expect(jn).toBeCloseTo(2.8, 12);
          expect(jt).toBeCloseTo(2.4 / (capture.dims === 2 ? 6 : 7), 12);
        } else if (model === 'cone') {
          expect(jn).toBeCloseTo((5.6 + 2.4 * mu) / (2 + 7 * mu * mu), 12);
          expect(jt).toBeCloseTo(mu * jn, 12);
        } else {
          expect(jn).toBeCloseTo(2.8, 12);
          expect(jt).toBeCloseTo(mu * 1.6, 12);
        }
      }
    }
  });
}

it('distinguishes total-impulse friction from the two alternate laws', () => {
  for (const dims of [2, 3] as const) {
    const { jn, jt } = collide(dims, 0.05, 'coulomb', step);
    expect(jn).toBeCloseTo(2.8, 12);
    expect(jt).toBeCloseTo(0.14, 12);
    expect(collide(dims, 1.5, 'cone', step).jt).toBeCloseTo(2.4 / (dims === 2 ? 6 : 7), 12);
  }
  expect(() => createWorld({ dims: 2, solver: { frictionModel: 'invalid' as 'cone' } })).toThrow();
});

it('retains the compression budget at every support during uneven rebound', () => {
  const w = createWorld({
    dims: 2,
    gravity: [0, 0],
    solver: { frictionModel: 'compression', broadphase: 'tree', iterations: 100 },
  });
  const friction = 0.1;
  const body = addBody(w, { type: 'dynamic', position: [0, 2.25], linearVelocity: [10, -3] });
  addCollider(w, body, {
    shape: { type: 'roundedRectangle', halfExtents: [1, 2], borderRadius: 0.25 },
    density: 1,
    friction,
    restitution: 0,
  });
  for (const sign of [-1, 1]) {
    const support = addBody(w, { type: 'static', position: [0.5 * sign, -0.25] });
    addCollider(w, support, {
      shape: { type: 'circle', radius: 0.25 },
      density: 1,
      friction,
      restitution: sign < 0 ? 0.95 : 0.1,
    });
  }
  const contacts: SolvedContact[] = [];
  step(w, 1 / 120, { postSolve: (c) => contacts.push(c) });
  expect(contacts).toHaveLength(2);
  for (const c of contacts) {
    expect(c.normalImpulse).toBeGreaterThan(0);
    expect(Math.abs(c.impulse[0]!)).toBeLessThanOrEqual(friction * c.normalImpulse + 1e-12);
  }
});
