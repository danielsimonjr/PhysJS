import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addColliders,
  applyAngularImpulse,
  checksum,
  createScenario,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getCollider,
  getMass,
  loadScenario,
  principalCompound,
  restoreScenario,
  serializeScenario,
  setColliderMass,
  setColliderShape,
  setColliderShapes,
  setDensity,
  snapshotScenario,
  step,
  type ColliderDescriptor,
  type ShapeDescriptor,
} from '../src/index';
import planar from './fixtures/rapier-planar-inertia.json';
import captures from './fixtures/rapier-collider-mass.json';

function ccw(p: number[][]) {
  const [a, b, c] = p as [number[], number[], number[]];
  return (b[0]! - a[0]!) * (c[1]! - a[1]!) > (b[1]! - a[1]!) * (c[0]! - a[0]!) ? p : [a, c, b];
}

it('matches dedicated sharp and rounded triangle measurements, preserving the first vertex on winding reversal', () => {
  for (const { vertices, density, moments, mass, centroid } of planar) {
    const points = ccw(vertices);
    for (const k of [0, 1, 2]) {
      const w = createWorld({ dims: 2 });
      const shape: ShapeDescriptor =
        k === 0
          ? { type: 'polygon', vertices: points }
          : { type: 'roundedPolygon', vertices: points, borderRadius: 0.35 };
      const frame = principalCompound(w, [
        { shape, density, massModel: k === 2 ? 'core' : 'firstVertex' },
      ]);
      const b = addBody(w, { type: 'dynamic', position: frame.position });
      const [h] = addColliders(w, b, frame.colliders);
      frame.position.forEach((x, j) => expect(Math.abs(x - centroid[j]!)).toBeLessThan(1e-6));
      expect(Math.abs(getMass(w, b) - mass)).toBeLessThan(3e-6);
      const measured = getCollider(w, h!)!.inertia[2];
      expect(Math.abs(measured - moments[k]!)).toBeLessThan(1e-4);
      applyAngularImpulse(w, b, [3]);
      expect(getAngularVelocity(w, b)[0]).toBeCloseTo(3 / moments[k]!, 6);
    }
  }
});

it('keeps triangle inertia local across large translations, border edits and density changes', () => {
  const w = createWorld({ dims: 2 });
  const x = 1e9;
  const vertices = [
    [x, x],
    [x + 3, x],
    [x, x + 2],
  ];
  const frame = principalCompound(w, [
    { shape: { type: 'polygon', vertices }, density: 2, massModel: 'firstVertex' },
  ]);
  const b = addBody(w, { type: 'dynamic', position: frame.position });
  const [h] = addColliders(w, b, frame.colliders);
  setColliderShape(w, h!, { type: 'roundedPolygon', vertices, borderRadius: 1 });
  setDensity(w, h!, 1);
  expect(getCollider(w, h!)!.inertia[2]).toBeCloseTo(6.5, 10);
  expect(getMass(w, b)).toBe(3);
  setColliderShapes(w, [{ handle: h!, shape: { type: 'circle', radius: 1 }, offset: [0, 0] }]);
  expect(getCollider(w, h!)!.massModel).toBeUndefined();
  expect(getMass(w, b)).toBeCloseTo(Math.PI, 10);
});

for (const dims of [2, 3] as const) {
  const box: ShapeDescriptor =
    dims === 2
      ? { type: 'rectangle', halfExtents: [1, 2] }
      : { type: 'box', halfExtents: [1, 2, 3] };
  const ball: ShapeDescriptor =
    dims === 2 ? { type: 'circle', radius: 0.8 } : { type: 'sphere', radius: 0.8 };
  const fixed =
    dims === 2
      ? { mass: 5, centroid: [0.5, -0.75], inertia: [4] }
      : {
          mass: 5,
          centroid: [0.5, -0.75, 0.25],
          inertia: [2, 3, 4],
          rotation: [Math.cos(0.3), 0, 0, Math.sin(0.3)],
        };
  const torque = dims === 2 ? [3] : [3, 4, 5];
  it(
    'matches native ' + dims + 'D mass, density, centre and angular response through shape changes',
    () => {
      for (const ref of captures.filter((r) => r.dims === dims)) {
        const w = createWorld({ dims });
        const explicit = ref.edit === 'override' || ref.edit === 'box';
        const frame = principalCompound(w, [
          explicit ? { shape: ball, density: 1, massOverride: fixed } : { shape: box, density: 2 },
        ]);
        const b = addBody(w, {
          type: 'dynamic',
          position: frame.position,
          rotation: frame.rotation,
        });
        const [h] = addColliders(w, b, frame.colliders);
        if (ref.edit === 'mass' || ref.edit === 'ball') setColliderMass(w, h!, 7);
        if (ref.edit === 'box') setColliderShape(w, h!, box);
        if (ref.edit === 'ball') setColliderShape(w, h!, ball);
        if (ref.edit === 'reset') {
          setColliderMass(w, h!, { mass: 5, inertia: fixed.inertia });
          setDensity(w, h!, 1.5);
          expect(getCollider(w, h!)!.massOverride).toBeUndefined();
        }
        const c = getCollider(w, h!)!;
        frame.position.forEach((x, j) => expect(x).toBeCloseTo(ref.centroid[j]!, 6));
        expect(c.density).toBeCloseTo(ref.density, 5);
        expect(getMass(w, b)).toBeCloseTo(ref.mass, 5);
        c.inertia
          .slice(dims === 2 ? 2 : 0)
          .sort((a, b) => a - b)
          .forEach((i, k) => expect(i).toBeCloseTo(ref.moments[k]!, 4));
        applyAngularImpulse(w, b, torque);
        getAngularVelocity(w, b).forEach((v, k) => expect(v).toBeCloseTo(ref.omega[k]!, 6));
      }
    }
  );

  it(
    'saves a rotated ' + dims + 'D inertial frame through JSON, YAML and both solver paths',
    () => {
      const part: ColliderDescriptor = {
        shape: box,
        density: 1,
        massOverride: fixed,
        rotation: dims === 2 ? [0.5] : [Math.SQRT1_2, Math.SQRT1_2, 0, 0],
      };
      const frame = principalCompound(createWorld({ dims }), [part]);
      const scene = createScenario({
        version: 1,
        world: { dims },
        assets: [
          {
            id: 'asset',
            body: { type: 'dynamic', position: frame.position, rotation: frame.rotation },
            colliders: frame.colliders,
          },
        ],
        instances: [{ id: 'part', asset: 'asset' }],
      });
      const wasm = createWasmStepper();
      for (const format of ['json', 'yaml'] as const) {
        const copy = loadScenario(serializeScenario(scene.scenario, format), format);
        const saved = restoreScenario(snapshotScenario(copy));
        for (const s of [copy, saved]) {
          const b = s.bodies.get('part')!;
          expect(getMass(s.world, b)).toBe(5);
          applyAngularImpulse(s.world, b, torque);
        }
        for (let k = 0; k < 20; k++) {
          step(copy.world, 1 / 120);
          wasm(saved.world, 1 / 120);
        }
        expect(checksum(saved.world)).toBe(checksum(copy.world));
      }
    }
  );

  it('validates ' + dims + 'D inertial edits atomically on a balanced compound', () => {
    const w = createWorld({ dims });
    const b = addBody(w, { type: 'dynamic' });
    const handles = addColliders(
      w,
      b,
      [-1, 1].map((x) => ({ shape: box, density: 1, offset: [x, 0, 0].slice(0, dims) }))
    );
    const before = checksum(w);
    const h = handles[0]!;
    for (const value of [
      0,
      Number.MIN_VALUE,
      NaN,
      -3,
      Infinity,
      5,
      { mass: 2, centroid: fixed.centroid, inertia: fixed.inertia },
      { mass: 3, inertia: [0] },
      { mass: 1, inertia: fixed.inertia, rotation: [0, 0, 0, 0] },
      { mass: 2, inertia: fixed.inertia, extra: 1 },
    ]) {
      expect(() => setColliderMass(w, h, value)).toThrow();
      expect(checksum(w)).toBe(before);
    }
    expect(() =>
      setColliderShapes(w, [{ handle: h, shape: box, massModel: 'firstVertex' }])
    ).toThrow(/triangle/);
    const inertia = Float64Array.from(fixed.inertia);
    setColliderShapes(
      w,
      handles.map((handle) => ({ handle, shape: box, massOverride: { mass: 3, inertia } }))
    );
    inertia.fill(0);
    expect(getMass(w, b)).toBe(6);
    expect(getCollider(w, h)!.massOverride).toEqual({ mass: 3, inertia: fixed.inertia });
    expect(getCollider(w, h)!.inertia[2]).toBe(7);
    const saved = checksum(w);
    expect(() => setDensity(w, h, 1)).toThrow(/centre of mass/);
    expect(checksum(w)).toBe(saved);
    expect(() =>
      setColliderShapes(w, [{ handle: h, shape: box, massOverride: 2, density: 1 }])
    ).toThrow(/either/);
    setColliderShapes(
      w,
      handles.map((handle) => ({ handle, shape: box, density: 1 }))
    );
    expect(getMass(w, b)).toBe(dims === 2 ? 16 : 96);
    expect(getCollider(w, h)!.massOverride).toBeUndefined();
  });
}

it('rejects a fixed mass on surfaces', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'static' });
  expect(() =>
    addCollider(w, b, {
      shape: {
        type: 'segment2d',
        vertices: [
          [0, 0],
          [1, 1],
        ],
      },
      density: 1,
      massOverride: 1,
    })
  ).toThrow(/solid/);
});

it('rejects unrepresentable inverse inertia before committing a mass override', () => {
  const w = createWorld({ dims: 3 });
  const body = addBody(w, { type: 'dynamic' });
  const before = checksum(w);
  const tiny = { type: 'sphere', radius: 1e-10 } as const;
  expect(() => addCollider(w, body, { shape: tiny, density: 1, massOverride: 1e-300 })).toThrow(
    /mass properties/
  );
  expect(checksum(w)).toBe(before);
});
