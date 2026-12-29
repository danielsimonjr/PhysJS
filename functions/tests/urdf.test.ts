import { describe, expect, it } from 'bun:test';
import {
  checksum,
  getJoint,
  getMass,
  getPosition,
  loadScenario,
  raycast,
  serializeScenario,
  step,
  importUrdf,
  urdfLinkPose,
  type UrdfNode,
} from '../src/index';

function el(
  nodeName: string,
  attrs: Record<string, string> = {},
  ...childNodes: UrdfNode[]
): UrdfNode {
  return { nodeName, nodeType: 1, childNodes, getAttribute: (key) => attrs[key] ?? null };
}
const doc = (...nodes: UrdfNode[]) => ({ documentElement: el('robot', { name: 'lab' }, ...nodes) });
const base = el('link', { name: 'base' });
const inertial = (ixy = '0') =>
  el(
    'inertial',
    {},
    el('origin', { xyz: '0.5 0 0', rpy: '0 0 0.25' }),
    el('mass', { value: '2' }),
    el('inertia', { ixx: '1', ixy, ixz: '0', iyy: '1', iyz: '0', izz: '1.4' })
  );
const shape = (type: string, params: Record<string, string>) =>
  el('collision', {}, el('geometry', {}, el(type, params)));
function joint(type: string, parent = 'base', child = 'arm', ...nodes: UrdfNode[]) {
  return el(
    'joint',
    { type, name: parent + '-' + child },
    el('parent', { link: parent }),
    el('child', { link: child }),
    ...nodes
  );
}
const stop = el('limit', { effort: '2.1e1', velocity: '3', lower: '-1.2', upper: '1.2' });
const arm = el('link', { name: 'arm' }, inertial('0.2'), shape('sphere', { radius: '0.25' }));
describe('URDF physical model import', () => {
  it('composes joint frames and rotates full inertia while keeping original link coordinates', () => {
    const p = el('origin', { xyz: '0 1 2', rpy: '0 0 1.5707963267948966' });
    const robot = importUrdf(doc(arm, joint('revolute', 'base', 'arm', p, stop), base));
    const { world, bodies, joints } = robot;
    const body = bodies.get('arm')!;
    expect(robot.root).toBe('base');
    expect(robot.name).toBe('lab');
    expect(getMass(world, body)).toBe(2);
    expect(getPosition(world, body)[1]).toBeCloseTo(1.5, 10);
    const pose = urdfLinkPose(robot, 'arm');
    expect(pose.position[1]).toBeCloseTo(1, 10);
    expect(pose.rotation[0]).toBeCloseTo(Math.SQRT1_2, 10);
    expect(raycast(world, [0, 1, 4], [0, 0, -1])?.distance).toBeCloseTo(1.75, 9);
    expect(getJoint(world, joints.get('base-arm')!)?.limits).toEqual([-1.2, 1.2]);
    expect(robot.ratings.get('base-arm')).toEqual({ effort: 21, velocity: 3 });
    const imported = robot.scenario.assets.find((a) => a.id === 'arm')!;
    const moments = imported.body.inertia!;
    expect(moments[0]).toBeCloseTo(0.8, 12);
    expect(moments[1]).toBeCloseTo(1.2, 12);
    expect(moments[2]).toBeCloseTo(1.4, 12);
    expect(robot.scenario.joints![0]!.axis![1]).toBeCloseTo(1, 12);
    expect(checksum(loadScenario(serializeScenario(robot.scenario)).world)).toBe(checksum(world));
  });
  it('loads fixed, continuous and prismatic joints in any order', () => {
    const link = (name: string) => el('link', { name }, inertial());
    const robot = importUrdf(
      doc(
        joint('prismatic', 'b', 'c', stop),
        joint('fixed', 'base', 'a'),
        joint('continuous', 'a', 'b'),
        link('a'),
        link('b'),
        link('c'),
        base
      )
    );
    expect(robot.scenario.joints!.map((j) => j.type)).toEqual(['fixed', 'hinge', 'prismatic']);
    expect(robot.scenario.joints![1]!.limits).toBeUndefined();
    step(robot.world, 1 / 120);
    expect(urdfLinkPose(robot, 'c').position.every(Number.isFinite)).toBe(true);
  });
  it('supports a falling base and opt-in polygonal cylinders', () => {
    const xml = doc(
      el('link', { name: 'tool' }, inertial(), shape('cylinder', { radius: '.125', length: '1' }))
    );
    const exact = importUrdf(xml);
    expect(raycast(exact.world, [0, 0, 2], [0, 0, -1])?.distance).toBeCloseTo(1.5, 9);
    const robot = importUrdf(xml, { fixedBase: false, cylinderSides: 12 });
    expect(raycast(robot.world, [0, 0, 2], [0, 0, -1])?.distance).toBeCloseTo(1.5, 9);
    step(robot.world, 0.1);
    expect(urdfLinkPose(robot, 'tool').position[2]).toBeCloseTo(-0.0980665, 9);
  });
  it('rejects invalid descriptions or unsupported physics rather than silently changing them', () => {
    expect(() => importUrdf(doc(base), { fixedBase: false })).toThrow(/inertial/);
    expect(() => importUrdf(doc(base, arm))).toThrow(/root/);
    expect(() => importUrdf(doc(base, arm, joint('planar')))).toThrow(/unsupported/);
    expect(() => importUrdf(doc(base, arm, joint('prismatic')))).toThrow(/limit/);
    expect(() =>
      importUrdf(
        doc(base, arm, joint('continuous', 'base', 'arm', el('mimic', { joint: 'other' })))
      )
    ).toThrow(/mimic/);
    expect(() =>
      importUrdf(doc(base, arm, joint('continuous', 'base', 'arm', el('axis', { xyz: '0 0 0' }))))
    ).toThrow(/axis/);
    expect(() => importUrdf(doc(base, arm, joint('fixed'), joint('fixed', 'arm', 'base')))).toThrow(
      /root/
    );
    expect(() => importUrdf(doc(el('link', { name: 'base' }, inertial('1.01'))))).toThrow(/tensor/);
    expect(() =>
      importUrdf(doc(el('link', { name: 'base' }, shape('mesh', { filename: 'robot.stl' }))))
    ).toThrow(/mesh/);
  });
});
