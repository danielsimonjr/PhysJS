import { expect, it } from 'bun:test';
import {
  addBody,
  addSoftBody,
  addVoxelGrid,
  combineVoxelStates,
  createMultibody,
  createMultibodyScene,
  createWorld,
  createWasmSoftStepper,
  forwardKinematics,
  setBodyEnabled,
  setLinearVelocity,
  stepMultibodyScene,
  stepSoftBodies,
} from '../src/index';

for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const terrain = (enabled: boolean) => {
    const w = createWorld({ dims, gravity: v(0, 0) });
    const left = addBody(w, { type: 'static', position: v(-1, 0) });
    const right = addBody(w, { type: 'static' });
    const attach = (h: typeof left) =>
      addVoxelGrid(w, h, [v(0, -1)], v(1, 1, 1), {
        origin: v(0, 0, -0.5),
        friction: 0,
        restitution: 1,
      });
    combineVoxelStates(w, attach(left), attach(right));
    setBodyEnabled(w, left, enabled);
    return { w, right };
  };
  it(
    'distinguishes covered and exposed ' + dims + 'D voxel corners during an articulated sweep',
    () => {
      for (const enabled of [true, false]) {
        const { w } = terrain(enabled);
        const m = createMultibody({
          gravity: [0, 0, 0],
          links: [
            {
              id: 'slider',
              type: 'prismatic',
              axis: [1, 0, 0],
              origin: [-0.4, 0.045, 0],
              mass: 1,
              inertia: [0.001, 0.001, 0.001],
              speed: 40,
            },
          ],
        });
        const scene = createMultibodyScene(
          w,
          m,
          new Map([
            [
              'slider',
              [
                {
                  shape: { type: dims === 2 ? 'circle' : 'sphere', radius: 0.05 },
                  density: 1,
                  friction: 0,
                  restitution: 1,
                },
              ],
            ],
          ])
        );
        const report = stepMultibodyScene(scene, 0.02, { continuous: true });
        if (enabled) {
          expect(w.steps).toBe(1);
          expect(forwardKinematics(m)[0]!.position[0]).toBeCloseTo(0.4, 7);
        } else {
          expect(w.steps).toBeGreaterThan(1);
          expect(report.length).toBeGreaterThan(0);
          expect(forwardKinematics(m)[0]!.position[0]).toBeLessThan(0);
        }
      }
    }
  );

  it(
    'suppresses only the covered ' + dims + 'D deformable boundary witness on both steppers',
    () => {
      for (const enabled of [true, false])
        for (const advance of [stepSoftBodies, createWasmSoftStepper()]) {
          const { w, right } = terrain(enabled);
          const positions = [v(-0.01, 0.045), v(-0.01, 0.25, -0.1), v(-0.01, 0.25, 0.1)].slice(
            0,
            dims
          );
          const s = addSoftBody(w, {
            positions,
            surface: [positions.map((_, i) => i)],
            particleRadius: 0,
          });
          for (const h of s.particles) setLinearVelocity(w, h, v(1, 0));
          const report = advance(w, [s], 0.01, {
            surfaceContacts: { radius: 0.05, deformable: true, friction: 0 },
          });
          const contacts = report.surfaceContacts!.filter((c) => c.rigidBody === right);
          if (enabled) expect(contacts).toHaveLength(0);
          else expect(contacts.some((c) => c.normalImpulse > 0)).toBe(true);
        }
    }
  );
}
