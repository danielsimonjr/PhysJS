import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import config from '../../examples/articulated-track-routed.json' with { type: 'json' };
import gear from '../../examples/articulated-track-pockets.json' with { type: 'json' };
import patch from '../../examples/articulated-track-pads.json' with { type: 'json' };
import {
  addBody,
  addCollider,
  applyTrackDrive,
  createArticulatedTrack,
  createSoil,
  createTrackDrive,
  createWasmStepper,
  createWorld,
  findContacts,
  getMass,
  getLinearVelocity,
  getTrackIdlerState,
  previewSoil,
  removeBody,
  restore,
  setPosition,
  setRotation,
  setLinearVelocity,
  snapshot,
  step,
  type TrackRoute,
} from '../src/index';

function fixture(name: string) {
  return readFileSync(new URL('./fixtures/chrono-track-' + name + '.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .map((line) => line.split(',').map(Number));
}
const shape = fixture('surfaces');
const sample = fixture('pads').slice(1);
const { surfaces, rollerFriction, restitutionThreshold } = patch;
const opts = { ...config.drive.track, rollerFriction };
function route(side: 'left' | 'right'): TrackRoute {
  const input = config.drive.routes[side];
  return { ...input, sprocket: { ...input.sprocket, ...gear.sprocket }, surfaces };
}
function world() {
  return createWorld({
    ...config.world,
    dims: 3,
    solver: { ...config.world.solver, restitutionThreshold },
  });
}

it('builds the nine measured M113 contact surfaces and resolves lateral guide clearance', () => {
  const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const chassis = addBody(w, { type: 'static' });
  const t = createArticulatedTrack(w, chassis, { ...opts, route: route('left') });
  const shoe = t.shoes[0]!,
    road = t.roadWheels[0]!.body,
    idler = t.idler.body;
  const colliders = [...w.colliders.byHandle.values()];
  const pad = colliders.filter((c) => c.body === shoe && !c.trackShoe?.roller);
  expect(pad).toHaveLength(5);
  expect(getMass(w, shoe)).toBeCloseTo(18.02, 10);
  const loaded = [...pad, ...[road, idler].flatMap((h) => colliders.filter((c) => c.body === h))];
  expect(loaded).toHaveLength(shape.length);
  for (const [i, c] of loaded.entries()) {
    const r = shape[i]!;
    expect(c.contributesMass).toBeFalse();
    for (const [k, x] of [-r[1]!, r[2]!, -r[0]!].entries())
      expect(c.offset![k]!).toBeCloseTo(x, 13);
    expect(c.friction).toBeCloseTo(r[6]!, 6);
    expect(c.restitution).toBe(r[8]!);
    expect(c.combine).toEqual({ friction: 'min', restitution: 'min' });
    if (c.shape.type === 'box') {
      expect(c.shape.halfExtents).toEqual([r[10]! / 2, r[11]! / 2, r[9]! / 2]);
    } else if (c.shape.type === 'cylinder') {
      expect(c.shape.radius).toBe(r[9]!);
      expect(c.shape.halfHeight).toBe(r[10]! / 2);
    } else throw new Error('unexpected tire or shoe contact shape');
  }
  for (const h of [
    ...t.shoes.slice(1),
    t.sprocket.body,
    idler,
    t.idlerCarrier!.body,
    ...t.roadWheels.slice(1).map((r) => r.body),
    ...t.arms!.map((r) => r.body),
  ])
    removeBody(w, h);
  setPosition(w, shoe, [0, 0, 0]);
  setRotation(w, shoe, [1, 0, 0, 0]);
  function footprint(x: number, z: number) {
    const soil = createSoil({
      origin: [x, 0, z],
      columns: 2,
      rows: 2,
      cellSize: 0.004,
      bekkerKc: 0,
      bekkerKphi: 1e5,
      exponent: 1,
      elasticStiffness: 1e6,
      cohesion: 0,
      frictionAngle: 0.3,
      shearLength: 0.01,
    });
    return previewSoil(w, soil, [{ body: shoe, colliders: 'all' }], config.dt)[0]!;
  }
  // The rear roller crosses this opening between centre and outer pads.
  expect(footprint(0.11, 0.057).area).toBe(0);
  expect(footprint(0, 0).area).toBeCloseTo(0.008 ** 2, 12);
  setPosition(w, road, [0, 0.334, 0]);
  const support = findContacts(w);
  expect(support.length).toBe(2);
  for (const c of support) {
    expect(Math.abs(c.normal[1]!)).toBeCloseTo(1, 5);
    expect(c.points[0]!.depth).toBeCloseTo(0.001, 5);
  }
  // Wheel gap 51 mm, guide thickness 11.4 mm. At 19.8 mm lateral offset they touch.
  setPosition(w, road, [0.019, 0.338, 0]);
  expect(findContacts(w, { margin: 0 })).toHaveLength(0);
  setPosition(w, road, [0.021, 0.338, 0]);
  const lateral = findContacts(w, { margin: 0 });
  expect(lateral.length).toBe(1);
  expect(Math.abs(lateral[0]!.normal[0]!)).toBeCloseTo(1, 4);
  setLinearVelocity(w, road, [0.25, 0, 0]);
  const before = snapshot(w);
  step(w, config.dt);
  expect(getLinearVelocity(w, shoe)[0]!).toBeGreaterThan(0);
  for (let j = 0; j < 3; j++) {
    const momentum =
      getMass(w, road) * getLinearVelocity(w, road)[j]! +
      getMass(w, shoe) * getLinearVelocity(w, shoe)[j]!;
    expect(momentum).toBeCloseTo(j === 0 ? 0.25 * getMass(w, road) : 0, 8);
  }
  const after = snapshot(w);
  restore(w, before);
  createWasmStepper()(w, config.dt);
  expect(snapshot(w)).toEqual(after);
}, 60000);

it('loads the calibrated wheels and independent idlers of both full belts under gravity', () => {
  const w = world();
  const ground = addBody(w, { type: 'static', position: config.ground.position });
  addCollider(w, ground, {
    shape: { type: 'halfSpace', normal: config.ground.normal },
    friction: config.ground.friction,
    density: 1,
  });
  const chassis = addBody(w, { ...config.chassis, type: 'dynamic' });
  const d = createTrackDrive(w, chassis, {
    ...config.drive,
    track: opts,
    routes: { ...config.drive.routes, left: route('left'), right: route('right') },
  });
  const belts = [d.left, d.right];
  const idlers = new Set(belts.map((t) => t.idler.body));
  const road = new Set(belts.flatMap((t) => t.roadWheels.map((c) => c.body)));
  let idlerNormal = 0,
    roadNormal = 0,
    idlerUp = 0,
    roadUp = 0;
  const first = sample[0]!;
  applyTrackDrive(w, d, { ...config.controls[0]!.command, brakeModel: 'sampled' });
  step(w, config.dt, {
    postSolve({ contact: { bodyA: a, bodyB: b }, impulse, normalForce }) {
      if (idlers.has(a) || idlers.has(b)) {
        idlerNormal += normalForce;
        idlerUp += idlers.has(b) ? impulse[1]! : -impulse[1]!;
      }
      if (road.has(a) || road.has(b)) {
        roadNormal += normalForce;
        roadUp += road.has(b) ? impulse[1]! : -impulse[1]!;
      }
    },
  });
  expect(Math.abs(-getLinearVelocity(w, chassis)[2]! - first[1]!)).toBeLessThan(0.016);
  for (const [i, t] of belts.entries())
    expect(Math.abs(getTrackIdlerState(w, t.idlerCarrier!).travel - first[2 + i]!)).toBeLessThan(
      0.002
    );
  expect(Math.abs(idlerNormal - first[4]!)).toBeLessThan(1.1e5);
  expect(Math.abs(roadNormal - first[5]!)).toBeLessThan(1.6e4);
  expect(Math.abs(idlerUp - first[6]!)).toBeLessThan(27);
  expect(Math.abs(roadUp - first[7]!)).toBeLessThan(30);
}, 90000);

it('rejects unpaired, overwide or incomplete track hardware before mutating the scene', () => {
  const w = world();
  const chassis = addBody(w, { type: 'static' }),
    base = snapshot(w),
    valid = route('left');
  for (const invalid of [
    { pads: [] },
    { pads: [{ center: [0, 0, 0.07], size: [0.12, 0.03, 0.03] }] },
    { pads: [{ center: [0.17, 0, 0], size: [0.06, 0.03, 0.03] }] },
    { pads: [{ center: [0, NaN, 0], size: [0.11, 0.03, 0.03] }] },
    { pads: [{ center: [0, 0, 0], size: [0.11, 0, 0.03] }] },
    { road: { width: 0.1, separation: 0.1 } },
    { idler: { width: 0.14, separation: 0.27 } },
    { restitution: 1.1 },
  ]) {
    expect(() =>
      createArticulatedTrack(w, chassis, {
        ...opts,
        route: { ...valid, surfaces: { ...surfaces, ...invalid } },
      })
    ).toThrow();
    expect(snapshot(w)).toEqual(base);
  }
  expect(() =>
    createArticulatedTrack(w, chassis, {
      ...opts,
      route: { ...config.drive.routes.left, surfaces },
    })
  ).toThrow(/pocket/);
  expect(snapshot(w)).toEqual(base);
});
