import { expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addVoxelGrid,
  checksum,
  combineVoxelStates,
  createQueryIndex,
  createWasmStepper,
  createWorld,
  findContacts,
  getLinearVelocity,
  getPosition,
  getVoxelColliders,
  getVoxelGrid,
  realignVoxelStates,
  restore,
  separateVoxelStates,
  setAxisLocks,
  setBodyEnabled,
  setPosition,
  setVoxel,
  shapeCast,
  snapshot,
  step,
  stepContinuous,
  type ShapeDescriptor,
} from '../src/index';
import measurements from './fixtures/rapier-voxel-shifts.json';
const wasm = createWasmStepper();
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const zero = v(0, 0),
    unit = v(1, 1, 1);
  const ball: ShapeDescriptor = { type: dims === 2 ? 'circle' : 'sphere', radius: 0.25 };
  for (const reference of measurements.filter((r) => r.dims === dims)) {
    it(
      'slides over a newly aligned ' + dims + 'D boundary at Rapier lattice shift ' + reference.dx,
      () => {
        const dx = reference.dx;
        for (const advance of [step, wasm]) {
          const w = createWorld({
            dims,
            gravity: v(0, -10),
            solver: { recycleContacts: true, broadphase: dx === 1 ? 'tree' : 'sweep' },
          });
          const left = addBody(w, { type: 'static', position: v(-dx - 2, 0, -0.5) });
          const right = addBody(w, { type: 'static', position: v(0, 0, -0.5) });
          const a = addVoxelGrid(
            w,
            left,
            [dx - 3, dx - 2, dx - 1].map((x) => v(x, -1)),
            unit,
            { friction: 0 }
          );
          const b = addVoxelGrid(
            w,
            right,
            [0, 1, 2].map((x) => v(x, -1)),
            unit,
            { friction: 0 }
          );
          combineVoxelStates(w, a, b);
          setPosition(w, left, v(-dx, 0, -0.5));
          const moving = addBody(w, {
            type: 'dynamic',
            position: v(-0.75, 0.25),
            linearVelocity: v(2, 0),
          });
          addCollider(w, moving, {
            shape: { type: dims === 2 ? 'rectangle' : 'box', halfExtents: v(0.25, 0.25, 0.25) },
            density: 1,
            friction: 0,
          });
          setAxisLocks(w, moving, { rotation: true });
          for (let i = 1; i <= 45; i++) {
            advance(w, 1 / 60);
            const ref = reference.samples.find((r) => r[0] === i);
            if (!ref) continue;
            const [x, y] = getPosition(w, moving),
              [vx, vy] = getLinearVelocity(w, moving);
            expect(Math.abs(x! - ref[1]!)).toBeLessThan(1e-6);
            expect(Math.abs(y! - ref[2]!)).toBeLessThan(4e-5);
            expect(Math.abs(vx! - ref[3]!)).toBeLessThan(1e-6);
            expect(Math.abs(vy! - ref[4]!)).toBeLessThan(1e-6);
          }
        }
      }
    );
  }
  it(
    'changes ' +
      dims +
      'D coverage for current contacts, filtered casts and captured scenes without repacking',
    () => {
      const w = createWorld({ dims, gravity: zero, solver: { recycleContacts: true } });
      const left = addBody(w, { type: 'static', position: v(-2, 0) });
      const right = addBody(w, { type: 'static' });
      const a = addVoxelGrid(w, left, [v(0, -1)], unit, { origin: v(0, 0, -0.5) });
      const b = addVoxelGrid(w, right, [v(0, -1)], unit, { origin: v(0, 0, -0.5) });
      combineVoxelStates(w, a, b);
      const mover = addBody(w, { type: 'dynamic', position: v(-0.05, 0.23) });
      addCollider(w, mover, { shape: ball, density: 1 });
      const index = createQueryIndex(w);
      const args = [ball, v(-0.4, 0.23), v(0.8, 0)] as const;
      const opts = { slide: true, excludeBody: mover };
      const side = () => findContacts(w).some((m) => Math.abs(m.normal[0]) > 0.1);
      expect(side()).toBe(true);
      setPosition(w, left, v(-1, 0));
      expect(side()).toBe(false);
      expect(shapeCast(w, ...args, opts)).toBeUndefined();
      expect(index.shapeCast(...args, opts)).toBeDefined();
      index.refresh();
      expect(index.shapeCast(...args, opts)).toBeUndefined();
      expect(
        index.shapeCast(...args, { ...opts, excludeCollider: getVoxelColliders(w, a)[0]! })
      ).toBeDefined();
      setBodyEnabled(w, left, false);
      expect(side()).toBe(true);
      expect(index.shapeCast(...args, opts)).toBeUndefined();
      setBodyEnabled(w, left, true);
      setPosition(w, left, v(-1.00001, 0));
      expect(side()).toBe(true);
      const mark = checksum(w);
      expect(() => realignVoxelStates(w, a, b)).toThrow(/whole cells/);
      expect(checksum(w)).toBe(mark);
      setPosition(w, left, zero);
      const overlap = checksum(w);
      expect(() => realignVoxelStates(w, a, b)).toThrow(/overlap/);
      expect(checksum(w)).toBe(overlap);
      setPosition(w, left, v(-1, 0));
      const original = getVoxelColliders(w, a);
      realignVoxelStates(w, a, b);
      expect(getVoxelColliders(w, a)).toEqual(original);
      expect(getVoxelGrid(w, a)!.neighborShifts!.get(b)).toEqual(v(1, 0));
      expect(getVoxelGrid(w, b)!.neighborShifts!.get(a)).toEqual(v(-1, 0));
      expect(() => setVoxel(w, a, v(1, -1), true)).toThrow(/overlap/);
      const saved = snapshot(w);
      separateVoxelStates(w, a, b);
      expect(side()).toBe(true);
      restore(w, saved);
      expect(side()).toBe(false);
    }
  );
  it(
    'preserves the ' +
      dims +
      'D moving seam in a swept step at an offset different from the rest shift',
    () => {
      const w = createWorld({ dims, gravity: zero });
      const a = addBody(w, {
        type: 'kinematic-velocity',
        position: v(-4, 0),
        linearVelocity: v(5, 0),
      });
      const b = addBody(w, { type: 'kinematic-velocity', linearVelocity: v(5, 0) });
      const attach = (h: typeof a) =>
        addVoxelGrid(w, h, [v(0, -1)], unit, { origin: v(0, 0, -0.5) });
      combineVoxelStates(w, attach(a), attach(b));
      setPosition(w, a, v(-1, 0));
      const moving = addBody(w, {
        type: 'dynamic',
        position: v(-0.4, 0.25),
        linearVelocity: v(85, 0),
      });
      addCollider(w, moving, { shape: ball, density: 1 });
      expect(stepContinuous(w, 0.01)).toBe(1);
      expect(getPosition(w, moving)[0]).toBeCloseTo(0.45, 8);
    }
  );
}
