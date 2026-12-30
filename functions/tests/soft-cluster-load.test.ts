import { it, expect } from 'bun:test';
import controls from './fixtures/rapier-proxy-loads.json';
import {
  createWorld,
  addSoftBody,
  addSoftCluster,
  removeSoftCluster,
  setSoftPinned,
  setSoftClusterPinned,
  softClusterMotion,
  applySoftClusterForce,
  applySoftClusterTorque,
  applySoftClusterImpulse,
  applySoftClusterAngularImpulse,
  stepSoftBodies,
  createWasmSoftStepper,
  getLinearVelocity,
  setPosition,
  checksum,
} from '../src/index';

for (const [backend, step] of [
  ['TS', stepSoftBodies],
  ['WASM', createWasmSoftStepper()],
] as const)
  it(
    'evaluates Rapier cluster loads and mobile mass on ' + backend,
    () => {
      const max = [0, 0, 0, 0];
      expect(controls).toHaveLength(128);
      for (const { dim, mode, scale, pin, twist, mass, states } of controls) {
        const dims = dim === 2 ? 2 : 3;
        const v = (x: number, y: number, z: number) => [x, y, z].slice(0, dims);
        const positions = Array.from({ length: 2 * dims }, (_, i) =>
          Array.from({ length: dims }, (_, j) =>
            j === Math.floor(i / 2) ? (i % 2 ? -1 : 1) * (j === 0 ? scale : 1) : 0
          )
        );
        const world = createWorld({ dims, gravity: v(0, 0, 0) });
        const s = addSoftBody(world, { positions: [...positions, v(7, 2, 3)], particleMass: mass });
        const cluster = addSoftCluster(
          s,
          positions.map((_, i) => i)
        );
        if (pin) setSoftPinned(s, 1, true);
        for (const [i, p] of positions.entries()) {
          const x = p[0]!,
            y = p[1]!;
          setPosition(
            world,
            s.particles[i]!,
            v(
              x * Math.cos(twist) - y * Math.sin(twist),
              y * Math.cos(twist) + x * Math.sin(twist),
              p[2] ?? 0
            )
          );
        }
        const f = v(1, -0.4, 0.2),
          point = v(0.2, 0.5, 0.4),
          t = dims === 2 ? [0.7] : [-0.8, 0.3, 0.7];
        const initial = softClusterMotion(cluster)!;
        expect(initial.mass).toBe(mass * (positions.length - Number(pin)));
        for (const [i, target] of states.entries()) {
          if (mode === 'impulse' && !i) applySoftClusterImpulse(cluster, f, point);
          if (mode === 'angular' && !i) applySoftClusterAngularImpulse(cluster, t);
          // Native user loads persist about the proxy center. PhysJS
          // queues one step of load at the translated material point.
          if (mode === 'force') {
            const current = softClusterMotion(cluster)!.position;
            applySoftClusterForce(
              cluster,
              f,
              initial.position.map((x, j) => point[j]! + current[j]! - x)
            );
          }
          if (mode === 'torque') applySoftClusterTorque(cluster, t);
          step(world, [s], 1 / 120, { iterations: 1 });
          const m = softClusterMotion(cluster)!;
          const values = [
            s.particles.flatMap((h) => getLinearVelocity(world, h)),
            m.position,
            m.velocity,
            m.angularVelocity,
          ];
          for (const [j, expected] of [
            target.v,
            target.center,
            target.speed,
            target.spin,
          ].entries()) {
            for (const [k, x] of expected.entries())
              max[j] = Math.max(max[j]!, Math.abs(values[j]![k]! - x));
          }
        }
      }
      expect(max[0]).toBeLessThan(4e-8);
      expect(max[1]).toBeLessThan(8e-8);
      expect(max[2]).toBeLessThan(3e-8);
      expect(max[3]).toBeLessThan(9e-8);
    },
    30000
  );
it('keeps mass and moment on a singular selection and rejects invalid operations before applying any load', () => {
  const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
  const s = addSoftBody(world, {
    positions: [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
    ],
    masses: [2, 1, 3],
  });
  const c = addSoftCluster(s, [0, 2]);
  expect(softClusterMotion(c)?.position[0]).toBeCloseTo(1.2, 12);
  applySoftClusterAngularImpulse(c, [1, 0, 4]);
  const a = getLinearVelocity(world, s.particles[0]!),
    b = getLinearVelocity(world, s.particles[2]!);
  expect(2 * a[1]! + 3 * b[1]!).toBeCloseTo(0, 12);
  expect(6 * b[1]!).toBeCloseTo(4, 12);
  expect(getLinearVelocity(world, s.particles[1]!)).toEqual([0, 0, 0]);
  const before = checksum(world);
  expect(() => applySoftClusterTorque(c, [NaN, 0, 0])).toThrow();
  expect(() => applySoftClusterForce(c, [0, 0, 1], [1, 2])).toThrow();
  expect(() => applySoftClusterImpulse(c, [1e250, 0, 0], [0, 1e250, 0])).toThrow();
  expect(checksum(world)).toBe(before);
  setSoftClusterPinned(c, true);
  expect(softClusterMotion(c)).toBeNull();
  applySoftClusterImpulse(c, [2, 0, 0]);
  removeSoftCluster(c);
  expect(() => applySoftClusterImpulse(c, [2, 0, 0])).toThrow();
});
