import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addJoint,
  applyForce,
  checksum,
  createMultibody,
  createMultibodyScene,
  createWorld,
  drainEvents,
  getLinearVelocity,
  getPosition,
  multibodyEnergy,
  setKinematicTarget,
  stepMultibodyScene,
  stepMultibodyScenes,
  type MultibodyLink,
  type World,
} from '../src/index';
import reference from './fixtures/rapier-accelerated-link.json';

const gravity = [0, 0, 0];
const props = { density: 1, friction: 0, restitution: 1 };
const accelerated = { continuous: { acceleration: true } };
const reverse = { ...accelerated, efforts: [-400] };
const slider: MultibodyLink = {
  type: 'prismatic',
  axis: [1, 0, 0],
  speed: 20,
  mass: 1,
  inertia: [0.001, 0.001, 0.001],
  id: 'slider',
};
const ball = { ...props, shape: { type: 'sphere', radius: 0.05 } } as const;
const disk = { ...props, shape: { type: 'circle', radius: 0.05 } } as const;
function slide(world: World, updates: Partial<MultibodyLink> = {}) {
  const model = createMultibody({ gravity, links: [{ ...slider, ...updates }] });
  return createMultibodyScene(
    world,
    model,
    new Map([['slider', [world.dims === 2 ? disk : ball]]])
  );
}
function fixture(dims: 2 | 3 = 3, updates: Partial<MultibodyLink> = {}, wall = true) {
  const world = createWorld({
    dims,
    gravity: gravity.slice(0, dims),
    solver: { broadphase: 'tree' },
  });
  const scene = slide(world, updates);
  if (wall)
    addCollider(world, addBody(world, { type: 'static', position: [0.435, 0, 0].slice(0, dims) }), {
      ...props,
      shape:
        dims === 2
          ? { type: 'rectangle', halfExtents: [0.01, 1] }
          : { type: 'box', halfExtents: [0.01, 1, 1] },
    });
  return scene;
}

describe('accelerated multibody CCD', () => {
  it('runs the reversing slider example and leaves the constant-rate default unchanged', () => {
    const input = JSON.parse(
      readFileSync(
        new URL('../../examples/articulation-acceleration.json', import.meta.url),
        'utf8'
      )
    );
    for (const accelerated of [false, true]) {
      const world = createWorld(input.world);
      const m = createMultibody(input.model);
      const scene = createMultibodyScene(world, m, new Map([['slider', [input.collider]]]));
      addCollider(world, addBody(world, { type: 'static' }), input.wall);
      const contacts = stepMultibodyScene(
        scene,
        input.dt,
        accelerated ? input.options : { ...input.options, continuous: true }
      );
      if (!accelerated) {
        expect(contacts).toEqual([]);
        expect(m.position[0]).toBe(-2);
        expect(m.velocity[0]).toBe(-20);
        continue;
      }
      expect(contacts).toHaveLength(1);
      const p = contacts[0]!;
      expect(p.substep!.offset).toBeCloseTo(0.025, 9);
      expect(p.normalImpulse).toBeCloseTo(20, 5);
      expect(p.normalForce * p.substep!.dt).toBeCloseTo(p.normalImpulse, 12);
      expect(getPosition(world, scene.bodies.get('slider')!)[0]).toBeCloseTo(-1.5, 6);
      expect(drainEvents(world).map((e) => e.type)).toEqual(['contactBegin', 'contactEnd']);
      expect(world.steps).toBe(3);
      expect(world.time).toBe(input.dt);
      expect(m.time).toBe(input.dt);
    }
  });

  for (const dims of [2, 3] as const) {
    it(
      'checks the intermediate hit, energy and independent ' + dims + 'D Rapier measurements',
      () => {
        const free = fixture(dims, {}, false);
        expect(stepMultibodyScene(free, 0.1, reverse)).toEqual([]);
        // q(t) = 20 t - 200 t², with both endpoints at zero and a 0.5 m apex.
        expect(free.multibody.position[0]).toBe(0);
        expect(free.multibody.velocity[0]).toBe(-20);
        const scene = fixture(dims),
          m = scene.multibody;
        const energy = () => multibodyEnergy(m).kinetic + 400 * m.position[0]!;
        const initial = energy();
        const [p] = stepMultibodyScene(scene, 0.1, reverse);
        expect(p!.substep!.offset).toBeCloseTo(0.025, 9);
        expect(p!.normalImpulse).toBeCloseTo(20, 5);
        expect(m.position[0]).toBeCloseTo(-1.5, 6);
        expect(m.velocity[0]).toBeCloseTo(-40, 5);
        expect(Math.abs(energy() - initial)).toBeLessThan(1e-4);
        const records = reference.filter((r) => r.dims === dims);
        expect(records.map((r) => r.steps)).toEqual([1, 2000, 4000]);
        for (const r of records.slice(1)) {
          const h = 0.1 / r.steps;
          expect(r.reversal - p!.substep!.offset).toBeGreaterThanOrEqual(0);
          expect(r.reversal - p!.substep!.offset).toBeLessThanOrEqual(h);
          expect(Math.abs(r.peak - 0.375)).toBeLessThan(3 * h);
          expect(Math.abs(m.position[0]! - r.x)).toBeLessThan(40 * h);
          expect(Math.abs(m.velocity[0]! - r.v)).toBeLessThan(600 * h);
        }
      }
    );
  }

  it('reverses under a saturated drive and reaches a contact before a later stop', () => {
    const scene = fixture(3, {
      drive: { target: -100, stiffness: 100, damping: 0, maxEffort: 400 },
      limits: [-10, 0.45],
    });
    const [p] = stepMultibodyScene(scene, 0.1, accelerated);
    expect(p!.substep!.offset).toBeCloseTo(0.025, 9);
    expect(p!.normalImpulse).toBeCloseTo(20, 5);
    expect(scene.multibody.motorEffort[0]).toBeCloseTo(-400, 8);
    expect(scene.multibody.limitImpulse[0]).toBeCloseTo(0, 8);
    expect(scene.multibody.velocity[0]).toBeCloseTo(-40, 5);
  });

  it('evaluates the implicit drive at the committed position and speed', () => {
    const drive = { target: 0.2, stiffness: 100, damping: 4, maxEffort: 200 };
    const scene = fixture(3, { drive, speed: 0 }, false),
      m = scene.multibody;
    stepMultibodyScene(scene, 0.1, accelerated);
    expect(m.position[0]).toBeCloseTo(0.05 * m.velocity[0]!, 12);
    expect(m.motorEffort[0]).toBeCloseTo(100 * (0.2 - m.position[0]!) - 4 * m.velocity[0]!, 12);
    expect(motorEnergy()).toBeLessThan(2);
    function motorEnergy() {
      return multibodyEnergy(m).kinetic + 50 * (0.2 - m.position[0]!) ** 2;
    }
  });

  for (const sign of [1, -1]) {
    it(
      'arrests motion at a scalar stop before a wall and accounts for lost kinetic energy, sign ' +
        sign,
      () => {
        const scene = fixture(3, {
          axis: [sign, 0, 0],
          speed: sign * 20,
          limits: sign > 0 ? [-10, 0.32] : [-0.32, 10],
        });
        const m = scene.multibody;
        expect(stepMultibodyScene(scene, 0.1, { ...accelerated, efforts: [-400 * sign] })).toEqual(
          []
        );
        // The speed at the stop (20 ms) is 12 m/s, so 72 J is lost.
        expect(m.limitImpulse[0]).toBeCloseTo(-12 * sign, 5);
        expect(m.position[0]).toBeCloseTo(-0.96 * sign, 6);
        expect(m.velocity[0]).toBeCloseTo(-32 * sign, 5);
        expect(multibodyEnergy(m).kinetic + sign * 400 * m.position[0]!).toBeCloseTo(128, 4);
      }
    );
  }

  it('supports a resting load without restitution or retries against an unreachable stop', () => {
    const scene = fixture(3, { coordinate: 0.375, speed: 0, limits: [-0.4, 0.375001] });
    const [p] = stepMultibodyScene(scene, 0.1, {
      continuous: { acceleration: true, maxSubsteps: 1 },
      efforts: [400],
    });
    expect(p!.normalImpulse).toBeCloseTo(40, 9);
    expect(scene.multibody.limitImpulse[0]).toBe(0);
    expect(scene.multibody.velocity[0]).toBe(0);
    expect(scene.multibody.position[0]).toBe(0.375);
  });

  it('resolves a departing contact after its normal speed reverses', () => {
    const scene = fixture(3, { coordinate: 0.375, speed: -20 });
    const points = stepMultibodyScene(scene, 0.15, { ...accelerated, efforts: [400] });
    const impact = points.find((p) => p.normalImpulse > 0)!;
    expect(impact.substep!.offset).toBeCloseTo(0.1, 9);
    expect(impact.normalImpulse).toBeCloseTo(40, 5);
    expect(scene.multibody.position[0]).toBeCloseTo(-0.125, 6);
    expect(scene.multibody.velocity[0]).toBeCloseTo(0, 5);
  });

  it('separates with the incident speed even when an initial overlap exceeds slop', () => {
    const scene = fixture(3, { coordinate: 0.4, speed: 2 });
    const [impact] = stepMultibodyScene(scene, 0.1, accelerated);
    expect(impact!.normalImpulse).toBeCloseTo(4, 9);
    expect(scene.multibody.velocity[0]).toBeCloseTo(-2, 9);
    expect(scene.multibody.position[0]).toBeCloseTo(0.2, 9);
  });

  it('bounds an off-axis rotational sweep with a vanishing net angle', () => {
    const scene = fixture(
      3,
      { type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], inertia: [1, 1, 1] },
      false
    );
    const angle = 0.375 + 2 * Math.asin(0.05);
    addCollider(
      scene.world,
      addBody(scene.world, { type: 'static', position: [Math.cos(angle), Math.sin(angle), 0] }),
      ball
    );
    const [p] = stepMultibodyScene(scene, 0.1, { ...accelerated, efforts: [-800] });
    expect(p!.substep!.offset).toBeCloseTo(0.025, 9);
    // I = 2 kg m² and the contact normal has a sqrt(1 - r²) moment arm.
    expect(p!.normalImpulse).toBeCloseTo(40 / Math.sqrt(1 - 0.05 ** 2), 5);
    expect(scene.multibody.position[0]).toBeCloseTo(-1.5, 6);
    expect(scene.multibody.velocity[0]).toBeCloseTo(-40, 5);
  });

  it('follows a parabolic floating-base trajectory past a half space', () => {
    const world = createWorld({ dims: 3, gravity });
    const m = createMultibody({
      gravity: [0, -400, 0],
      links: [],
      floatingBase: { id: 'base', mass: 1, inertia: [1, 1, 1], linearVelocity: [2, 20, 0] },
    });
    const scene = createMultibodyScene(world, m, new Map([['base', [ball]]]));
    addCollider(world, addBody(world, { type: 'static', position: [0, 0.425, 0] }), {
      ...props,
      shape: { type: 'halfSpace', normal: [0, -1, 0] },
    });
    const [p] = stepMultibodyScene(scene, 0.1, accelerated);
    expect(p!.substep!.offset).toBeCloseTo(0.025, 9);
    expect(m.position[0]).toBeCloseTo(0.2, 9);
    expect(m.position[1]).toBeCloseTo(-1.5, 6);
    expect(m.velocity[1]).toBeCloseTo(-40, 5);
    expect(multibodyEnergy(m).total).toBeCloseTo(202, 4);
  });

  it('conserves linear momentum between opposed accelerating sliders', () => {
    const world = createWorld({ dims: 3, gravity });
    const a = slide(world),
      b = slide(world, { origin: [0.85, 0, 0], speed: -20 });
    const [p] = stepMultibodyScenes(
      [
        { ...a, efforts: [-400] },
        { ...b, efforts: [400] },
      ],
      0.1,
      { ...accelerated, coupleRigidBodies: true }
    );
    expect(p!.substep!.offset).toBeCloseTo(0.025, 9);
    expect(p!.normalImpulse).toBeCloseTo(20, 5);
    expect(a.multibody.velocity[0]).toBeCloseTo(-40, 5);
    expect(a.multibody.velocity[0]! + b.multibody.velocity[0]!).toBeCloseTo(0, 10);
  });

  it('rolls back the accepted impulse and held world loads after a budget failure', () => {
    const scene = fixture(3, {
      drive: { target: -100, stiffness: 100, damping: 0, maxEffort: 400 },
    });
    const { world, multibody: m } = scene;
    const target = addBody(world, { type: 'kinematic-position', position: [0, 5, 0] });
    setKinematicTarget(world, target, [1, 5, 0]);
    const free = addBody(world, {
      type: 'dynamic',
      mass: 1,
      inertia: [1, 1, 1],
      position: [0, 4, 0],
    });
    applyForce(world, free, [10, 0, 0]);
    const before = checksum(world);
    expect(() =>
      stepMultibodyScene(scene, 0.1, { continuous: { acceleration: true, maxSubsteps: 2 } })
    ).toThrow(/budget/);
    expect(() =>
      stepMultibodyScene(scene, 0.1, { continuous: { acceleration: 1 as unknown as boolean } })
    ).toThrow(/boolean/);
    expect(checksum(world)).toBe(before);
    expect(m.velocity[0]).toBe(20);
    expect(m.position[0]).toBe(0);
    expect(m.motorEffort[0]).toBe(0);
    expect(m.time).toBe(0);
    const [p] = stepMultibodyScene(scene, 0.1, accelerated);
    expect(p!.normalImpulse).toBeCloseTo(20, 5);
    expect(getPosition(world, target)).toEqual([1, 5, 0]);
    expect(getLinearVelocity(world, free)[0]).toBeCloseTo(1, 12);
  });

  for (const floating of [false, true]) {
    it(
      'tracks changing angular axes on a ' + (floating ? 'floating base' : 'spherical joint'),
      () => {
        const world = createWorld({ dims: 3, gravity });
        const link = { id: 'arm', mass: 1, inertia: [1, 1, 1], angularVelocity: [20, 0, 0] };
        const m = createMultibody(
          floating
            ? { gravity, links: [], floatingBase: link }
            : { gravity, links: [{ ...link, type: 'spherical' }] }
        );
        const scene = createMultibodyScene(
          world,
          m,
          new Map([['arm', [{ ...ball, offset: [0, 0, 1] }]]])
        );
        // Independently evaluate exp([20t - 200t², 60t², 0]) times the
        // +Z arm. Put the obstacle one diameter along its tangent at 25 ms.
        function tip(t: number) {
          const x = 20 * t - 200 * t * t,
            y = 60 * t * t,
            angle = Math.hypot(x, y);
          return [
            (y * Math.sin(angle)) / angle,
            (-x * Math.sin(angle)) / angle,
            Math.cos(angle),
          ] as const;
        }
        const t = 0.025,
          epsilon = 1e-6,
          point = tip(t),
          prior = tip(t - epsilon);
        const delta = tip(t + epsilon).map((x, i) => x - prior[i]!);
        const normal = delta.map((x) => x / Math.hypot(...delta));
        const position = point.map((x, i) => x + 0.1 * normal[i]!);
        addCollider(world, addBody(world, { type: 'static', position }), ball);
        const efforts = floating ? [0, 0, 0, -400, 120, 0] : [-400, 120, 0];
        const [p] = stepMultibodyScene(scene, 0.1, { ...accelerated, efforts });
        expect(p!.substep!.offset).toBeCloseTo(t, 9);
        // The incident physical angular velocity is [10, 3, 0] rad/s.
        // The perpendicular unit arm contributes 1 kg^-1 to inverse mass.
        const x = point[1] * normal[2]! - point[2] * normal[1]!;
        const y = point[2] * normal[0]! - point[0] * normal[2]!;
        expect(p!.normalImpulse).toBeCloseTo((floating ? 1 : 2) * (10 * x + 3 * y), 5);
      }
    );
  }

  it('returns to the same wall twice under a sustained load', () => {
    const scene = fixture(3, { speed: 0 }, false);
    const { world, multibody: m } = scene;
    addCollider(world, addBody(world, { type: 'static', position: [0.3, 0, 0] }), ball);
    const contacts = stepMultibodyScene(scene, 0.9, { ...accelerated, efforts: [10] });
    expect(contacts).toHaveLength(2);
    expect(contacts[0]!.substep!.offset).toBeCloseTo(0.2, 7);
    expect(contacts[1]!.substep!.offset).toBeCloseTo(0.6, 7);
    for (const p of contacts) expect(p.normalImpulse).toBeCloseTo(4, 5);
    expect(m.position[0]).toBeCloseTo(0.05, 6);
    expect(m.velocity[0]).toBeCloseTo(1, 5);
    expect(multibodyEnergy(m).kinetic - 10 * m.position[0]!).toBeCloseTo(0, 5);
  });

  it('exchanges energy with a free body without amplifying unrelated position corrections', () => {
    const scene = fixture(3, {}, false);
    const { world, multibody: m } = scene;
    function body(x: number, y: number) {
      const h = addBody(world, {
        type: 'dynamic',
        mass: 1,
        inertia: [1, 1, 1],
        position: [x, y, 0],
      });
      addCollider(world, h, { ...ball, contributesMass: false });
      return h;
    }
    const target = body(0.475, 0);
    // These two ordinary rigid constraints retain a nonzero positional
    // error during the impact. Neither should launch the body.
    const obstacle = addBody(world, { type: 'static', position: [0, 3, 0] });
    addCollider(world, obstacle, ball);
    const overlapping = body(0.08, 3);
    const constrained = body(0.03, 6);
    addJoint(world, {
      type: 'spherical',
      bodyA: obstacle,
      bodyB: constrained,
      anchorA: [0, 6, 0],
      anchorB: [0.03, 6, 0],
    });
    const [p] = stepMultibodyScene(scene, 0.1, { ...reverse, coupleRigidBodies: true });
    expect(p!.normalImpulse).toBeCloseTo(10, 5);
    const v = getLinearVelocity(world, target)[0]!;
    expect(v).toBeCloseTo(10, 5);
    expect(getPosition(world, target)[0]).toBeCloseTo(1.225, 6);
    expect(m.velocity[0]).toBeCloseTo(-30, 5);
    expect(m.position[0]).toBeCloseTo(-0.75, 6);
    expect(multibodyEnergy(m).kinetic + 400 * m.position[0]! + 0.5 * v * v).toBeCloseTo(200, 4);
    for (const h of [overlapping, constrained])
      expect(Math.hypot(...getLinearVelocity(world, h))).toBeLessThan(1);
  });
});
