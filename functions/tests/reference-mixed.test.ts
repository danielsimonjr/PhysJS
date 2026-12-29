/** Rapier 0.21.0 multibody joint captures. See docs/design/MULTIBODY.md. */
import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  createMultibody,
  createMultibodyScene,
  createWorld,
  drainEvents,
  getLinearVelocity,
  getPosition,
  stepMultibodyScene,
  type BodyHandle,
} from '../src/index';
import reference from './fixtures/rapier-mixed.json';

function difference(measured: number[], expected: number[]) {
  expect(measured.length).toBe(expected.length);
  return Math.max(...measured.map((x, i) => Math.abs(x - expected[i]!)));
}

function assembly(dims: 2 | 3, stack: boolean) {
  const v = (x: number, y: number) => [x, y, 0].slice(0, dims);
  const gravity = [0, stack ? -10 : 0, 0];
  const world = createWorld({
    dims,
    gravity: gravity.slice(0, dims),
    solver: { sleeping: false, warmStart: true, broadphase: 'tree', recycleContacts: true },
  });
  const contactSources: BodyHandle[] = [];
  const material = { density: 1, friction: 0, restitution: 0, contactForceThreshold: 0 };
  if (stack) {
    const floor = addBody(world, { type: 'static', position: v(0, -1) });
    addCollider(world, floor, {
      ...material,
      shape:
        dims === 2
          ? { type: 'rectangle', halfExtents: [2, 1] }
          : { type: 'box', halfExtents: [2, 1, 2] },
    });
    contactSources.push(floor);
  }
  const ball = {
    ...material,
    contributesMass: false,
    shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.5 },
  } as const;
  const rigid = [1, 2].map((mass, i) => {
    const h = addBody(world, {
      type: 'dynamic',
      mass,
      inertia: dims === 2 ? [mass / 8] : [mass / 10, mass / 10, mass / 10],
      position: stack ? v(0, i + 0.5) : v(i, 0),
      linearVelocity: v(!stack && i === 0 ? 3 : 0, 0),
    });
    addCollider(world, h, ball);
    contactSources.push(h);
    return h;
  });
  const slider = createMultibody({
    gravity,
    links: [
      {
        id: 'slider',
        type: 'prismatic',
        mass: 3,
        inertia: dims === 2 ? [3 / 16, 3 / 16, 3 / 8] : [0.3, 0.3, 0.3],
        origin: stack ? [0, 2.5, 0] : [2, 0, 0],
        axis: stack ? [0, 1, 0] : [1, 0, 0],
      },
    ],
  });
  const scene = createMultibodyScene(world, slider, new Map([['slider', [ball]]]));
  return () => {
    const [point] = stepMultibodyScene(scene, reference.dt, {
      coupleRigidBodies: true,
      iterations: 160,
    });
    const loads = drainEvents(world).filter((event) => event.type === 'contactForce');
    expect(loads).toHaveLength(contactSources.length);
    const forces = contactSources.map(
      (h) => loads.find((event) => event.bodyA === h)!.totalForceMagnitude
    );
    expect(forces.at(-1)).toBeCloseTo(point!.normalForce, 8);
    const velocity = [
      ...rigid.map((h) => getLinearVelocity(world, h)[stack ? 1 : 0]!),
      slider.velocity[0]!,
    ];
    const y = [
      ...rigid.map((h) => getPosition(world, h)[1]!),
      getPosition(world, scene.bodies.get('slider')!)[1]!,
    ];
    return { forces, velocity, y };
  };
}

for (const dims of [2, 3] as const) {
  const captures = reference.captures.filter((r) => r.dims === dims);
  it(`compares ${dims}D stack loads and settling drift with Rapier's reduced slider`, () => {
    const step = assembly(dims, true);
    let drift = 0,
      speed = 0;
    expect(captures.map((c) => c.mode)).toEqual(['default', 'stiff']);
    for (let frame = 1; frame <= 120; frame++) {
      const { forces, velocity, y } = step();
      expect(difference(forces, [60, 50, 30])).toBeLessThan(1e-6);
      drift = Math.max(drift, difference(y, [0.5, 1.5, 2.5]));
      if (frame > 90) speed = Math.max(speed, ...velocity.map(Math.abs));
      if (frame !== 1 && frame !== 120) continue;
      for (const { mode, stack } of captures) {
        const sample = stack.samples.find((s) => s.step === frame)!;
        const stiff = mode === 'stiff';
        const bounds = stiff
          ? { initial: 0.00025, final: 0.000005 }
          : { initial: 19.13, final: 0.0044 };
        expect(difference(forces, sample.forces)).toBeLessThan(
          frame === 1 ? bounds.initial : bounds.final
        );
        expect(difference(y, sample.y)).toBeLessThan(stiff ? 1e-8 : 0.00446);
      }
    }
    expect(drift).toBeLessThan(1e-8);
    expect(speed).toBeLessThan(1e-8);
    for (const { mode, stack } of captures) {
      expect(Math.abs(drift - stack.maxDrift)).toBeLessThan(mode === 'stiff' ? 1e-8 : 0.00446);
      expect(Math.abs(speed - stack.maxSpeed)).toBeLessThan(mode === 'stiff' ? 2e-7 : 0.00065);
    }
  }, 15000);

  it(`compares ${dims}D impact impulses and velocities from the free end with Rapier`, () => {
    const { forces, velocity } = assembly(dims, false)();
    const impulses = forces.map((f) => f * reference.dt);
    // At 0.5 m/s the 5 kg beyond the first interface and 3 kg beyond
    // the second require impulses of 2.5 and 1.5 N s respectively.
    expect(difference(velocity, [0.5, 0.5, 0.5])).toBeLessThan(1e-9);
    expect(difference(impulses, [2.5, 1.5])).toBeLessThan(1e-9);
    for (const { mode, impact } of captures) {
      const stiff = mode === 'stiff';
      expect(difference(velocity, impact.vx)).toBeLessThan(stiff ? 5e-6 : 0.0621);
      expect(
        difference(
          impulses,
          impact.forces.map((f) => f * reference.dt)
        )
      ).toBeLessThan(stiff ? 5e-6 : 0.0621);
    }
  });
}
