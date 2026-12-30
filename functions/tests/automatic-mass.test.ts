import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  addBody,
  addChain,
  addCollider,
  addColliders,
  addJoint,
  addVoxelGrid,
  applyForceAtPoint,
  applyImpulse,
  checksum,
  combineVoxelStates,
  createWasmStepper,
  createWorld,
  getAngularVelocity,
  getBodyMassFrame,
  getBodyOriginPose,
  getChain,
  getCollider,
  getColliderPlacement,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  getVoxelColliders,
  loadScenario,
  removeBody,
  removeCollider,
  restore,
  restoreScenario,
  serializeScenario,
  setBodyOriginPose,
  setBodyType,
  setColliderMass,
  setColliderShapes,
  setDensity,
  setVoxel,
  snapshot,
  snapshotScenario,
  step,
  worldPoint,
  type ColliderDescriptor,
  type World,
} from '../src/index';
import { bodyPose, colliderPose } from '../src/collision/pose';
import { rotationError } from '../src/joints/coordinates';
import samples from './fixtures/rapier-recenter.json';

const steppers = [step, createWasmStepper({ simd: 'off' }), createWasmStepper()];
function close(actual: readonly number[], expected: readonly number[], bound = 1e-11) {
  expect(actual).toHaveLength(expected.length);
  for (const [i, n] of expected.entries()) expect(Math.abs(actual[i]! - n)).toBeLessThan(bound);
}
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const zero = v(0, 0);
  const rotation = dims === 2 ? [Math.PI / 2] : [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  const ball: ColliderDescriptor['shape'] =
    dims === 2 ? { type: 'circle', radius: 0.5 } : { type: 'sphere', radius: 0.5 };
  const descriptor = {
    type: 'dynamic',
    massFrame: 'automatic',
    position: v(1, 2, 3),
    rotation,
  } as const;
  it(
    'matches Rapier ' +
      dims +
      'D recentering through insertion, mass edits, removal and an off-centre impulse',
    () => {
      const checksums = [];
      for (const advance of steppers) {
        const w = createWorld({ dims, gravity: zero, integrator: 'angular-momentum' });
        const b = addBody(w, {
          ...descriptor,
          linearVelocity: v(3, 4, 5),
          angularVelocity: dims === 2 ? [2] : [0, 0, 2],
        });
        const put = (offset: number[], massOverride: number) =>
          addCollider(w, b, { shape: ball, density: 1, offset, massOverride });
        const visited: string[] = [];
        function check(label: string) {
          visited.push(label);
          const ref = samples.find((r) => r.dims === dims && r.label === label)!;
          const moved = label === 'advance';
          expect(Math.abs(getMass(w, b) - ref.mass)).toBeLessThan(1e-6);
          close(getBodyMassFrame(w, b).position, ref.local, 1e-7);
          close(getPosition(w, b), ref.com, moved ? 7e-6 : 2e-7);
          close(getBodyOriginPose(w, b).position, ref.origin, moved ? 2e-5 : 1e-12);
          close(getLinearVelocity(w, b), ref.velocity, 3e-7);
          close(
            getAngularVelocity(w, b),
            typeof ref.omega === 'number' ? [ref.omega] : ref.omega,
            moved ? 7e-4 : 6e-6
          );
          const moments = [...w.bodies.fields.inertia.slice(dims === 2 ? 2 : 0, 3)].sort(
            (a, b) => a - b
          );
          close(
            moments,
            Array.isArray(ref.inertia) ? ref.inertia : [ref.inertia],
            dims === 3 && visited.length >= 7 ? 0.00082 : 5e-6
          );
        }
        const a = put(v(-2, 0), 1);
        check('first');
        const h = put(v(2, 0), 3);
        check('pair');
        const c = put(v(0, 1, 1), 2);
        check('third');
        setColliderMass(w, h, 2);
        check('mass');
        setColliderShapes(w, [{ handle: c, shape: ball, offset: v(1, -1, 0.5) }]);
        check('move');
        setDensity(w, a, 2);
        check('density');
        removeCollider(w, h);
        check('remove');
        applyImpulse(w, b, v(1, 2, 3), v(2, 2.5, 4));
        check('impulse');
        for (let i = 0; i < 24; i++) advance(w, 1 / 240);
        check('advance');
        expect(visited).toEqual(samples.filter((s) => s.dims === dims).map((r) => r.label));
        checksums.push(checksum(w));
      }
      expect(new Set(checksums).size).toBe(1);
    }
  );
  it(
    'keeps ' +
      dims +
      'D authored geometry and sensors fixed on mass override, body type changes and restore',
    () => {
      const w = createWorld({ dims, gravity: zero });
      const b = addBody(w, descriptor);
      const offset = v(1, 2, 3);
      const part = addCollider(w, b, { shape: ball, density: 1, offset });
      offset[0] = 30;
      const sensor = addCollider(w, b, {
        shape: ball,
        density: 1,
        sensor: true,
        contributesMass: false,
        offset: v(-2, 1, 0),
      });
      const point = (h: typeof part) => colliderPose(w, getCollider(w, h)!).position.slice(0, dims);
      const p = point(part),
        s = point(sensor);
      close(p, v(-1, 3, 6));
      close(s, v(0, 0, 3));
      const initial = snapshot(w);
      for (let i = 0; i < 2; i++) {
        setColliderMass(w, part, {
          mass: 4,
          centroid: v(0.5, 1, 0.25),
          inertia: dims === 2 ? [2] : [2, 3, 4],
          ...(dims === 3 && { rotation: [1, 2, 3, 4] }),
        });
        close(getPosition(w, b), v(-2, 3.5, 6.25));
        close(point(part), p);
        close(point(sensor), s);
        close(getColliderPlacement(w, part).offset, v(1, 2, 3));
        setBodyType(w, b, 'static');
        setColliderShapes(w, [{ handle: part, shape: ball, offset: v(-1, 0) }]);
        setBodyType(w, b, 'dynamic');
        close(point(part), v(1, 1, 3));
        close(point(sensor), s);
        removeCollider(w, part);
        expect(getMass(w, b)).toBe(Infinity);
        close(getPosition(w, b), descriptor.position);
        close(point(sensor), s);
        restore(w, initial);
      }
      setBodyOriginPose(w, b, zero, dims === 2 ? [0] : [1, 0, 0, 0]);
      close(point(part), v(1, 2, 3));
      removeBody(w, b);
      expect(w.bodies.massFrames).toBeUndefined();
      expect(() => getBodyOriginPose(w, b)).toThrow();
    }
  );
  it(
    'keeps ' + dims + 'D joint frames on both ends through a simultaneous principal axis refit',
    () => {
      const w = createWorld({ dims, gravity: zero });
      const bodies = [0, 1].map((i) => addBody(w, { ...descriptor, position: v(5 * i, 0) }));
      const handles = bodies.map((b) =>
        addCollider(w, b, { shape: ball, density: 1, offset: v(0, 0.2, 0.3) })
      );
      const anchor = v(2, 0, 1);
      const h = addJoint(w, {
        type: dims === 2 ? 'revolute' : 'hinge',
        bodyA: bodies[0]!,
        bodyB: bodies[1]!,
        anchorA: anchor,
        ...(dims === 3 && { axis: [1, 0, 0] }),
      });
      const before = snapshot(w);
      const edits = handles.map((handle, i) => ({
        handle,
        shape: ball,
        offset: v(i + 1, -1, i),
        massOverride: {
          mass: 3,
          inertia: dims === 2 ? [1] : [3, 4, 5],
          ...(dims === 3 && { rotation: [1, 2, i + 1, 4] }),
        },
      }));
      expect(() => setColliderShapes(w, [edits[0]!, { ...edits[1]!, offset: [NaN] }])).toThrow();
      expect(snapshot(w)).toEqual(before);
      setColliderShapes(w, edits);
      const j = getJoint(w, h)!;
      close(worldPoint(w, j.bodyA, j.localAnchorA.slice(0, dims)), anchor);
      close(worldPoint(w, j.bodyB, j.localAnchorB.slice(0, dims)), anchor);
      close(rotationError(j, bodyPose(w, j.bodyA), bodyPose(w, j.bodyB)).slice(1), [0, 0, 0]);
      step(w, 1 / 60);
      for (const b of bodies) close(getLinearVelocity(w, b), zero);
    }
  );
  it(
    'rebuilds linked ' +
      dims +
      'D voxel grids in the author frame and preserves the point of a pending load',
    () => {
      const w = createWorld({ dims, gravity: zero });
      const b = addBody(w, { type: 'dynamic', massFrame: 'automatic' });
      const other = addBody(w, { type: 'static', position: v(1, 0) });
      const grid = addVoxelGrid(w, b, [zero], v(1, 1, 1));
      const neighbor = addVoxelGrid(w, other, [zero], v(1, 1, 1));
      combineVoxelStates(w, grid, neighbor);
      applyForceAtPoint(w, b, v(0, 2), zero);
      setVoxel(w, grid, v(-1, 0), true);
      close(getPosition(w, b), v(0, 0.5, 0.5));
      close(getBodyOriginPose(w, b).position, zero);
      expect(w.bodies.fields.torque[2]).toBeCloseTo(0, 12);
      setVoxel(w, grid, v(-1, 0), false);
      close(getPosition(w, b), v(0.5, 0.5, 0.5));
      expect(w.bodies.fields.torque[2]).toBeCloseTo(-1, 12);
      const c = getCollider(w, getVoxelColliders(w, grid)[0]!)!;
      expect(c.voxel?.adjacent?.length).toBeGreaterThan(0);
      close(colliderPose(w, c).position.slice(0, dims), v(0.5, 0.5, 0.5));
    }
  );
}

it('replays author-space edits from JSON, YAML and a scenario snapshot', () => {
  const example = readFileSync(
    new URL('../../examples/automatic-mass.yaml', import.meta.url),
    'utf8'
  );
  const yaml = loadScenario(example, 'yaml');
  const other = loadScenario(serializeScenario(yaml.scenario));
  const update = (w: World) => {
    const [a, b] = [...w.colliders.byHandle.keys()];
    setColliderMass(w, b!, 5);
    setDensity(w, a!, 1.5);
    step(w, 1 / 120);
    return checksum(w);
  };
  const copy = restoreScenario(snapshotScenario(yaml));
  expect(update(yaml.world)).toBe(update(copy.world));
  expect(checksum(copy.world)).toBe(update(other.world));
});

it('keeps chain geometry during planar edits, and rejects malformed frame and pose values atomically', () => {
  const w = createWorld({ dims: 2 });
  const b = addBody(w, { type: 'dynamic', massFrame: 'automatic' });
  const chain = addChain(w, b, [
    [-2, 0],
    [0, 0],
    [2, 0],
  ]);
  const segment = getChain(w, chain)!.handles[0]!;
  const position = () => colliderPose(w, getCollider(w, segment)!).position;
  const p = position();
  addColliders(w, b, [{ shape: { type: 'circle', radius: 1 }, offset: [0, 2], density: 1 }]);
  close(position(), p);
  const prev = snapshot(w);
  expect(() => setBodyOriginPose(w, b, [1, 1], [Infinity])).toThrow();
  expect(() => addBody(w, { type: 'dynamic', massFrame: 'bogus' as 'automatic' })).toThrow();
  expect(snapshot(w)).toEqual(prev);
});

it('restores aligned, independent world arrays from Node buffers at arbitrary offsets', () => {
  const original = createWorld({ dims: 2 });
  const body = addBody(original, { type: 'dynamic', massFrame: 'automatic' });
  addCollider(original, body, {
    shape: { type: 'circle', radius: 0.5 },
    density: 2,
    offset: [-2, 3],
  });
  const bytes = new Uint8Array(snapshot(original));
  const expected = checksum(original);
  for (let start = 0; start < 8; start++) {
    const frame = Buffer.alloc(bytes.length + 8);
    frame.set(bytes, start);
    const packet = frame.subarray(start, start + bytes.length);
    const copy = createWorld({ dims: 2 });
    restore(copy, packet);
    frame.fill(0);
    expect(checksum(copy)).toBe(expected);
    step(copy, 1 / 60);
    expect(frame.every((b) => b === 0)).toBe(true);
  }
});

it('owns the decoded scenario bytes after a Node buffer is reused', () => {
  const scene = loadScenario(
    readFileSync(new URL('../../examples/automatic-mass.yaml', import.meta.url), 'utf8'),
    'yaml'
  );
  const packet = Buffer.from(snapshotScenario(scene));
  const copy = restoreScenario(packet);
  packet.fill(0);
  step(copy.world, 1 / 60);
  step(scene.world, 1 / 60);
  expect(checksum(copy.world)).toBe(checksum(scene.world));
});
