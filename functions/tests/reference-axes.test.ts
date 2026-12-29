/** Independent Rapier 0.21.0 measurements and settings in docs/design/GENERIC_JOINTS.md. */
import { expect, it } from 'bun:test';
import {
  addBody,
  addJoint,
  createWorld,
  getAngularVelocity,
  getJointAxisCoordinate,
  getLinearVelocity,
  step,
  type JointAxisMotor,
} from '../src/index';
import capture from './fixtures/rapier-axes.json';

it('matches one-step Rapier 3D generic joint velocity projections on oblique axes', () => {
  for (const sample of capture.locks) {
    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const bodyA = addBody(world, { type: 'static' });
    const bodyB = addBody(world, {
      type: 'dynamic',
      mass: 2,
      inertia: [0.2, 0.2, 0.2],
      linearVelocity: [1, 2, 3],
      angularVelocity: [4, 5, 6],
    });
    addJoint(world, {
      type: 'generic',
      bodyA,
      bodyB,
      anchorA: [0, 0, 0],
      axis: [0.6, 0.8, 0],
      lockedAxes: sample.lock,
    });
    step(world, capture.dt);
    const v = getLinearVelocity(world, bodyB),
      w = getAngularVelocity(world, bodyB);
    for (let i = 0; i < 3; i++) {
      expect(Math.abs(v[i]! - sample.velocity[i]!)).toBeLessThan(2e-7);
      expect(Math.abs(w[i]! - sample.spin[i]!)).toBeLessThan(2.5e-6);
    }
  }
});

for (const { dims, model, stage, samples } of capture.drives) {
  it(`matches Rapier ${dims}D ${model} ${stage} position and speed from rest to one second`, () => {
    if (dims !== 2 && dims !== 3) throw new Error('unexpected dimension');
    if (model !== 'force' && model !== 'acceleration') throw new Error('unexpected motor model');
    const o = Array<number>(dims).fill(0);
    const world = createWorld({ dims, gravity: o, solver: { sleeping: false } });
    const bodyA = addBody(world, { type: 'static' });
    const bodyB = addBody(world, {
      type: 'dynamic',
      mass: 2,
      inertia: dims === 2 ? [0.25] : [0.2, 0.2, 0.2],
    });
    const sphere = stage === 'spherical';
    const hinge = stage === 'hinge';
    const axis = sphere || hinge ? 'AngZ' : 'LinX';
    const sliderMask = dims === 2 ? 34 : 62;
    const hingeMask = dims === 2 ? 3 : 31;
    const motor: JointAxisMotor =
      stage === 'capped'
        ? { speed: 5, damping: 50, maxEffort: 12, model }
        : { target: 0.5, speed: 0.1, stiffness: 64, damping: 16, maxEffort: 1000, model };
    const joint = addJoint(world, {
      type: sphere ? 'spherical' : 'generic',
      bodyA,
      bodyB,
      anchorA: o,
      ...(sphere ? {} : { lockedAxes: hinge ? hingeMask : sliderMask }),
      axisControls: {
        [axis]: { motor, ...(stage === 'slider' || hinge ? { limits: [-1, 0.25] } : {}) },
      },
    });
    let i = 0;
    for (const sample of samples) {
      while (i < sample[0]!) {
        step(world, capture.dt);
        i++;
      }
      const { position, speed } = getJointAxisCoordinate(world, joint, axis);
      const tolerance =
        axis === 'LinX' ? [5e-7, 2e-6] : dims === 2 ? [1e-5, 2.6e-5] : [2.5e-6, 1e-5];
      expect(Math.abs(position - sample[1]!)).toBeLessThan(tolerance[0]!);
      expect(Math.abs(speed - sample[2]!)).toBeLessThan(tolerance[1]!);
    }
  });
}
