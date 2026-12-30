import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import measured from './fixtures/chrono-urdf.json';
import motorSamples from './fixtures/chrono-urdf-motors.json';
import {
  checksum,
  commandUrdfMotor,
  commandUrdfActuator,
  getUrdfActuatorCoordinate,
  transmissionToActuator,
  transmissionToJoint,
  createUrdfMultibodyScene,
  getJointCoordinate,
  createWasmStepper,
  getLinearVelocity,
  getAngularVelocity,
  setLinearVelocity,
  setAngularVelocity,
  parseUrdfObj,
  parseUrdfStl,
  restoreScenario,
  snapshotScenario,
  colliderAabb,
  type UrdfMesh,
  getJoint,
  getMass,
  getPosition,
  loadScenario,
  raycast,
  serializeScenario,
  step,
  importUrdf,
  urdfLinkPose,
  urdfCollisionBounds,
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

const offset = (xyz: string, yaw = 0) => el('origin', { xyz, rpy: '0 0 ' + yaw });
const mount = el(
  'link',
  { name: 'adapter' },
  el('collision', {}, offset('0.125 0 0'), el('geometry', {}, el('sphere', { radius: '0.05' })))
);
const weld = joint('fixed', 'base', 'adapter', offset('0 1 0', Math.PI / 2));
function trial(name: string) {
  const kind = name === 'weld' ? 'continuous' : name;
  const limits = ['prismatic', 'revolute'].includes(kind)
    ? [el('limit', { lower: '-4.5', upper: '5', effort: '80', velocity: '12' })]
    : [];
  return doc(
    base,
    ...(name === 'weld' ? [mount, weld] : []),
    el(
      'link',
      { name: 'tool' },
      el(
        'inertial',
        {},
        el('mass', { value: '2' }),
        el('inertia', { ixx: '1', ixy: '0', ixz: '0', iyy: '1', iyz: '0', izz: '1' })
      )
    ),
    joint(
      kind,
      name === 'weld' ? 'adapter' : 'base',
      'tool',
      offset('1 0 0'),
      el('axis', { xyz: '0 0 1' }),
      ...limits
    )
  );
}
function close(a: number[], b: number[], tolerance = 1e-9) {
  expect(a).toHaveLength(b.length);
  for (let i = 0; i < a.length; i++) expect(Math.abs(a[i]! - b[i]!)).toBeLessThan(tolerance);
}
describe('ChParserURDF 10.0.0 trajectories at 240 Hz', () => {
  for (const name of new Set(measured.map((row) => row.name))) {
    it(name + ' from both initial spins', () => {
      for (const advance of [step, createWasmStepper()])
        for (const mode of ['yaw', 'tilt']) {
          const robot = importUrdf(trial(name), { gravity: [0, 0, 0], planarMode: 'pointPlane' });
          const { world, bodies, joints } = robot,
            h = bodies.get('tool')!;
          setLinearVelocity(world, h, [1, -2, 3]);
          setAngularVelocity(world, h, mode === 'yaw' ? [0, 0, 1] : [1, 0, 0]);
          let n = 0;
          for (const sample of measured.filter((row) => row.name === name && row.mode === mode)) {
            while (n < sample.steps) {
              advance(world, 1 / 240);
              n++;
            }
            expect(bodies.size).toBe(sample.bodies);
            expect(joints.size).toBe(sample.joints);
            const { position, rotation } = urdfLinkPose(robot, 'tool');
            const actual = [
              getPosition(world, h),
              getLinearVelocity(world, h),
              getAngularVelocity(world, h),
              position,
              rotation,
            ];
            const expected = [
              sample.position,
              sample.velocity,
              sample.omega,
              sample.ref,
              sample.rotation,
            ];
            const tilt = name === 'planar' && mode === 'tilt' && n === 60;
            const bounds = tilt ? [4.3e-5, 7.4e-5, 8.6e-5, 4.3e-5, 1.4e-5] : [];
            actual.forEach((a, i) => close(a, expected[i]!, bounds[i]));
          }
        }
    });
  }
  it('restricts default planar spin to its local normal and keeps free translation in the plane', () => {
    const robot = importUrdf(trial('planar'), { gravity: [0, 0, 0] });
    const { world, bodies } = robot,
      h = bodies.get('tool')!;
    setLinearVelocity(world, h, [1, -2, 3]);
    setAngularVelocity(world, h, [1, 0, 0]);
    for (let i = 0; i < 60; i++) step(world, 1 / 240);
    close(getPosition(world, h), [1.25, -0.5, 0]);
    close(getAngularVelocity(world, h), [0, 0, 0]);
  });
});

describe('fixed frames and continuous joint coordinates', () => {
  it('tracks an inertialess subtree on a freely falling principal frame', () => {
    const zero = el(
      'inertial',
      {},
      el('mass', { value: '0' }),
      el('inertia', { ixx: '0', ixy: '0', ixz: '0', iyy: '0', iyz: '0', izz: '0' })
    );
    const robot = importUrdf(
      doc(
        el('link', { name: 'base' }, inertial('.2')),
        mount,
        weld,
        el('link', { name: 'tip' }, zero),
        joint('fixed', 'adapter', 'tip', offset('2 0 0'))
      ),
      { fixedBase: false, rootPose: { position: [1, 2, 3], rotation: [2, 0, 0, 2] } }
    );
    expect(robot.bodies.size).toBe(1);
    expect(robot.joints.size).toBe(0);
    expect(robot.linkOwners.get('tip')).toBe('base');
    close(urdfLinkPose(robot, 'tip').position, [-2, 2, 3]);
    expect(raycast(robot.world, [-0.125, 2, 4], [0, 0, -1])?.distance).toBeCloseTo(0.95, 10);
    step(robot.world, 0.1);
    close(urdfLinkPose(robot, 'tip').position, [-2, 2, 3 - 0.0980665]);
    expect(() => urdfLinkPose(robot, 'other')).toThrow(/unknown/);
  });
  it('keeps a rotated base in the reduced scene with or without a collapsed adapter', () => {
    for (const name of ['weld', 'revolute']) {
      const robot = importUrdf(trial(name), {
        rootPose: { position: [4, 5, 6], rotation: [1, 0, 0, 1] },
      });
      const reduced = createUrdfMultibodyScene(robot);
      close(
        getPosition(reduced.world, reduced.bodies.get('tool')!),
        name === 'weld' ? [2, 5, 6] : [4, 6, 6]
      );
    }
  });
  it('preserves angular winding through a snapshot and stops beyond pi', () => {
    const robot = importUrdf(trial('revolute'), { gravity: [0, 0, 0] });
    setAngularVelocity(robot.world, robot.bodies.get('tool')!, [0, 0, 8]);
    for (let i = 0; i < 120; i++) step(robot.world, 1 / 240);
    const joint = robot.joints.get('base-tool')!;
    expect(getJointCoordinate(robot.world, joint).position).toBeCloseTo(4, 8);
    const copy = restoreScenario(snapshotScenario(robot));
    for (let i = 0; i < 60; i++) {
      step(robot.world, 1 / 240);
      step(copy.world, 1 / 240);
    }
    expect(checksum(robot.world)).toBe(checksum(copy.world));
    expect(getJointCoordinate(robot.world, joint).position).toBeCloseTo(5, 5);
  });
  it('validates collapsed edges and physical links before importing', () => {
    expect(() => importUrdf(doc(base, mount, weld, weld))).toThrow(/duplicate joint/);
    expect(() => importUrdf(doc(base, mount, joint('floating', 'base', 'adapter')))).toThrow(
      /inertial/
    );
    expect(() =>
      importUrdf(doc(base), { rootPose: { position: [0, 0, 0], rotation: [0, 0, 0, 0] } })
    ).toThrow(/orientation/);
    expect(() => importUrdf(doc(base), { planarMode: 'bad' as 'planar' })).toThrow(/planarMode/);
    expect(() => importUrdf(doc(base), { meshPlacement: 'bad' as 'urdf' })).toThrow(
      /meshPlacement/
    );
  });
});

const obj = readFileSync(new URL('../../examples/unit-box.obj', import.meta.url), 'utf8');
function fixture(scale = '2 3 4') {
  return doc(
    el(
      'link',
      { name: 'base' },
      el(
        'collision',
        {},
        offset('4 5 6', Math.PI / 2),
        el('geometry', {}, el('mesh', { filename: 'unit-box.obj', scale }))
      )
    )
  );
}
describe('collision mesh resolver', () => {
  for (const mode of ['triangles', 'convexHull', 'decompose', 'points'] as const) {
    it(mode + ' applies the collision origin and signed non-uniform scale', () => {
      const mesh = { ...parseUrdfObj(obj), mode },
        indices = mesh.indices.slice();
      const robot = importUrdf(fixture('-2 3 4'), {
        resolveMesh: (filename, link) => {
          expect([filename, link]).toEqual(['unit-box.obj', 'base']);
          return mesh;
        },
      });
      expect(mesh.indices).toEqual(indices);
      for (const format of ['json', 'yaml'] as const) {
        const copy = loadScenario(serializeScenario(robot.scenario, format), format);
        expect(checksum(copy.world)).toBe(checksum(robot.world));
        const points = mode === 'points';
        const origin = points ? [1, 3, 12] : [2, 4.25, 12];
        expect(raycast(copy.world, origin, [0, 0, -1])?.distance).toBeCloseTo(
          points ? 1.998 : 2,
          9
        );
      }
    });
    if (mode !== 'decompose') {
      it(mode + ' reproduces ChParserURDF 10.0.0 collision bounds in compatibility mode', () => {
        const robot = importUrdf(fixture(), {
          meshPlacement: 'chrono10',
          resolveMesh: () => ({ ...parseUrdfObj(obj), mode }),
        });
        const boxes = Array.from(robot.world.colliders.byHandle.values(), (c) =>
          colliderAabb(robot.world, c)
        );
        const points = mode === 'points';
        expect(boxes.length).toBe(points ? 8 : mode === 'triangles' ? 12 : 1);
        close(
          [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.min[i]!))),
          points ? [-0.002, -0.002, -0.002] : [3, 5, 6]
        );
        close(
          [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.max[i]!))),
          points ? [1.002, 1.002, 1.002] : [4, 6, 7]
        );
      });
    }
  }
  it('accepts negative indices and vertex/UV/normal tuples and rejects malformed inputs', () => {
    const vertices = 'v 0 0 0\nv 1 0 0\nv 0 1 0\n';
    expect(parseUrdfObj(vertices + 'f -3//9 2/7 3/1/2 # face').indices).toEqual([0, 1, 2]);
    for (const tail of ['f 1 2 4', 'f 0 1 2', 'f 1 2 3 4', 'v NaN 0 0', 'f 2/ 1 3', 'l 1 2'])
      expect(() => parseUrdfObj(vertices + tail)).toThrow();
    const data = parseUrdfObj(obj);
    for (const mesh of [
      { vertices: data.vertices },
      { ...data, indices: [0, 1, 9] },
      { ...data, mode: 'bad' },
      { ...data, mode: 'points', pointRadius: NaN },
      { ...data, pointRadius: 0.1 },
    ]) {
      expect(() => importUrdf(fixture(), { resolveMesh: () => mesh as UrdfMesh })).toThrow();
    }
    expect(() => importUrdf(fixture('0 1 1'), { resolveMesh: () => data })).toThrow(/zero/);
  });
  it('welds ASCII and binary STL including a solid-prefixed header in a sliced byte view', () => {
    const vertices = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 1, 0],
      [1, 0, 0],
      [1, 1, 0],
    ];
    const ascii =
      'solid panel\n' +
      [0, 3]
        .map(
          (i) =>
            'facet normal 0 0 1\nouter loop\n' +
            vertices
              .slice(i, i + 3)
              .map((p) => 'vertex ' + p.join(' '))
              .join('\n') +
            '\nendloop\nendfacet\n'
        )
        .join('') +
      'endsolid';
    const bytes = new Uint8Array(200).subarray(9, 193);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    bytes.set(new TextEncoder().encode('solid'));
    view.setUint32(80, 2, true);
    vertices.forEach((p, i) =>
      p.forEach((x, k) =>
        view.setFloat32(96 + 50 * Math.floor(i / 3) + 12 * (i % 3) + 4 * k, x, true)
      )
    );
    const parsed = parseUrdfStl(ascii);
    expect(parsed.indices).toEqual([0, 1, 2, 2, 1, 3]);
    expect(parseUrdfStl(bytes)).toEqual(parsed);
    expect(parseUrdfStl(new TextEncoder().encode(ascii))).toEqual(parsed);
    expect(() => parseUrdfStl(bytes.subarray(0, 183))).toThrow();
    view.setFloat32(96, NaN, true);
    expect(() => parseUrdfStl(bytes)).toThrow(/vertex/);
    expect(() => parseUrdfStl(ascii.replace('outer loop', 'outer'))).toThrow(/outer/);
  });
});

describe('URDF drive conventions', () => {
  for (const joint of ['revolute', 'continuous', 'prismatic'])
    for (const mode of ['speed', 'effort', 'position'] as const)
      it(joint + ' ' + mode + ' against a ChParserURDF 10 motor', () => {
        const samples = motorSamples.filter((s) => s.joint === joint && s.mode === mode);
        expect(samples.length).toBe(3);
        for (const advance of [step, createWasmStepper()]) {
          const robot = importUrdf(trial(joint), {
            gravity: [0, 0, 0],
            chronoMotors: ['base-tool'],
          });
          const { world, bodies } = robot,
            h = bodies.get('tool')!;
          const dt = 1 / 240;
          let i = 0;
          for (const sample of samples) {
            while (i < sample.step) {
              i++;
              commandUrdfMotor(
                robot,
                'base-tool',
                mode === 'position'
                  ? { mode, target: 1.25 * i * dt, dt, maxEffort: 800 }
                  : { mode, target: mode === 'effort' ? 4 : 1.25, maxEffort: 800 }
              );
              advance(world, dt);
            }
            if (joint === 'prismatic') {
              const [x, y, z] = getPosition(world, h);
              close([x! - 1, y!, z!], sample.position);
              close(getLinearVelocity(world, h), sample.speed);
            } else {
              const q = urdfLinkPose(robot, 'tool').rotation;
              close([2 * Math.atan2(q[3]!, q[0]!)], sample.position);
              close([getAngularVelocity(world, h)[2]!], sample.speed);
            }
          }
        }
      });
  it('enforces effort and speed ratings in the authored frame and releases a persistent drive', () => {
    const robot = importUrdf(trial('prismatic'), { gravity: [0, 0, 0] });
    const name = 'base-tool',
      handle = robot.joints.get(name)!;
    expect(commandUrdfMotor(robot, name, { mode: 'speed', target: 30, maxEffort: 200 })).toBe(12);
    expect(getJoint(robot.world, handle)?.motor?.maxEffort).toBe(80);
    step(robot.world, 1 / 240);
    close(getLinearVelocity(robot.world, robot.bodies.get('tool')!), [0, 0, 40 / 240]);
    commandUrdfMotor(robot, name);
    expect(getJoint(robot.world, handle)?.motor).toBeUndefined();
    expect(commandUrdfMotor(robot, name, { mode: 'effort', target: -100, maxEffort: 5 })).toBe(-5);
    step(robot.world, 1 / 240);
    close(getLinearVelocity(robot.world, robot.bodies.get('tool')!), [0, 0, 37.5 / 240]);
    const p = getJointCoordinate(robot.world, handle).position;
    expect(commandUrdfMotor(robot, name, { mode: 'position', target: 12, dt: 1 })).toBeCloseTo(
      5 - p,
      10
    );
  });
  it('transfers equal and opposite torque or force to a floating root', () => {
    for (const kind of ['continuous', 'prismatic']) {
      const tree = trial(kind);
      const child = Array.from(tree.documentElement.childNodes)[1]!;
      const root = el('link', { name: 'base' }, ...Array.from(child.childNodes));
      const drive = joint(kind, 'base', 'tool', el('axis', { xyz: '0 0 1' }), stop);
      const robot = importUrdf(doc(root, child, drive), { fixedBase: false, gravity: [0, 0, 0] });
      commandUrdfMotor(robot, 'base-tool', { mode: 'effort', target: 3 });
      step(robot.world, 1 / 240);
      for (const [name, sign] of [
        ['base', -1],
        ['tool', 1],
      ] as const) {
        const body = robot.bodies.get(name)!;
        const [v, w] = [
          getLinearVelocity(robot.world, body),
          getAngularVelocity(robot.world, body),
        ];
        close(v, [0, 0, kind === 'prismatic' ? sign / 160 : 0]);
        close(w, [0, 0, kind === 'continuous' ? sign / 80 : 0]);
      }
    }
  });
  it('rejects missing or non-scalar motors and invalid settings without overwriting a drive', () => {
    for (const bad of [['unknown'], ['base-tool', 'base-tool']])
      expect(() => importUrdf(trial('continuous'), { chronoMotors: bad })).toThrow(/motor/);
    expect(() => importUrdf(trial('fixed'), { chronoMotors: ['base-tool'] })).toThrow(/motor/);
    const robot = importUrdf(trial('continuous'));
    const name = 'base-tool',
      handle = robot.joints.get(name)!;
    commandUrdfMotor(robot, name, { mode: 'speed', target: 1, maxEffort: 2 });
    for (const bad of [
      { mode: 'speed', target: 2 },
      { mode: 'effort', target: NaN },
      { mode: 'position', target: 0, dt: -1, maxEffort: 2 },
      { mode: 'speed', target: 2, maxEffort: -1 },
    ] as const)
      expect(() => commandUrdfMotor(robot, name, bad)).toThrow();
    expect(getJoint(robot.world, handle)?.motor).toEqual({ speed: 1, maxEffort: 2 });
  });
});

describe('URDF contact materials and collision bounds', () => {
  it('uses the physical owner material on transferred collisions and encloses the whole box', () => {
    const child = Array.from(trial('continuous').documentElement.childNodes)[1]!;
    const robot = importUrdf(
      doc(
        el('link', { name: 'base' }, shape('box', { size: '2 4 1' })),
        mount,
        weld,
        el(
          'link',
          { name: 'tool' },
          ...Array.from(child.childNodes),
          shape('sphere', { radius: '.2' })
        ),
        joint('continuous', 'adapter', 'tool', offset('1 0 0'), el('axis', { xyz: '0 0 1' }))
      ),
      {
        rootPose: { position: [1, 2, 3], rotation: [1, 0, 0, 1] },
        defaultContactMaterial: { friction: 0.33, restitution: 0.125 },
        bodyContactMaterials: new Map([
          ['base', { friction: 0.62, restitution: 0.25 }],
          ['adapter', { friction: 0.95, restitution: 0.8 }],
        ]),
      }
    );
    const native = [
      [0.62, 0.25],
      [0.62, 0.25],
      [0.33, 0.125],
    ];
    for (const scene of [
      robot,
      loadScenario(serializeScenario(robot.scenario, 'yaml'), 'yaml'),
      restoreScenario(snapshotScenario(robot)),
    ]) {
      const parts = Array.from(scene.world.colliders.byHandle.values());
      expect(parts.map((c) => [c.friction, c.restitution])).toEqual(native);
      for (const c of parts) expect(c.combine).toEqual({ friction: 'min', restitution: 'min' });
    }
    const bounds = urdfCollisionBounds(robot)!;
    close([...bounds.min], [-1.2, 1, 2.5]);
    close([...bounds.max], [3, 3, 3.5]);
    expect(urdfCollisionBounds(robot, 'base')).toEqual(urdfCollisionBounds(robot, 'adapter'));
    close([...urdfCollisionBounds(robot, 'tool')!.max], [-0.8, 2.2, 3.2]);
  });
  it('updates bounds after motion, distinguishes empty links and rejects invalid overrides', () => {
    const robot = importUrdf(doc(arm), { fixedBase: false });
    step(robot.world, 0.1);
    close([...urdfCollisionBounds(robot)!.min], [-0.25, -0.25, -0.25 - 0.0980665]);
    expect(urdfCollisionBounds(importUrdf(doc(base)))).toBeUndefined();
    expect(() => urdfCollisionBounds(robot, 'bad')).toThrow(/unknown/);
    expect(() =>
      importUrdf(doc(base), { bodyContactMaterials: new Map([['missing', { friction: 0.2 }]]) })
    ).toThrow(/unknown/);
    expect(() => importUrdf(doc(base), { defaultContactMaterial: { restitution: 1.1 } })).toThrow(
      /restitution/
    );
  });
});

describe('ROS Control SimpleTransmission', () => {
  const text = (name: string, value: string) => ({ ...el(name), textContent: value });
  function binding(
    reduction = '-4',
    offset = '0.375',
    target = 'base-tool',
    kind = 'transmission_interface/SimpleTransmission'
  ) {
    return el(
      'transmission',
      { name: 'gearbox' },
      text('type', kind),
      el(
        'joint',
        { name: target },
        text('hardwareInterface', 'hardware_interface/EffortJointInterface'),
        ...(offset ? [text('offset', offset)] : [])
      ),
      el('actuator', { name: 'drive' }, text('mechanicalReduction', reduction))
    );
  }
  function model(type: string, ...tx: UrdfNode[]) {
    return doc(...Array.from(trial(type).documentElement.childNodes), ...tx);
  }
  // C++ SimpleTransmission in ros_control 0.20.0, each triple is
  // (position, velocity, effort) after the indicated transform.
  it('matches actuator-to-joint and joint-to-actuator samples and conserves power', () => {
    for (const [reduction, j, a] of [
      [2.5, [0.875, 0.75, -8.125], [0.43750000000000011, -1.875, 0.6]],
      [-4, [0.0625, -0.46875, 13], [-0.70000000000000018, 3, -0.375]],
      [0.2, [6.625, 9.375, -0.65], [0.03500000000000001, -0.15000000000000002, 7.5]],
    ] as const) {
      const ratio = { reduction, offset: 0.375 };
      const source = { position: 1.25, speed: 1.875, effort: -3.25 };
      const forward = transmissionToJoint(ratio, source);
      expect([forward.position, forward.speed, forward.effort]).toEqual([...j]);
      const inverse = transmissionToActuator(ratio, { position: 0.55, speed: -0.75, effort: 1.5 });
      expect([inverse.position, inverse.speed, inverse.effort]).toEqual([...a]);
      expect(forward.speed * forward.effort).toBeCloseTo(source.speed * source.effort, 13);
      expect(transmissionToActuator(ratio, forward)).toEqual(source);
    }
  });
  for (const type of ['revolute', 'prismatic'])
    it('commands a reversing ' + type + ' transmission on both backends', () => {
      for (const advance of [step, createWasmStepper()]) {
        const robot = importUrdf(model(type, binding()), { gravity: [0, 0, 0] });
        expect(robot.transmissions.get('drive')).toEqual({
          joint: 'base-tool',
          name: 'gearbox',
          actuator: 'drive',
          jointInterfaces: ['hardware_interface/EffortJointInterface'],
          actuatorInterfaces: [],
          offset: 0.375,
          reduction: -4,
        });
        const h = robot.joints.get('base-tool')!;
        expect(getUrdfActuatorCoordinate(robot, 'drive')).toEqual({ position: 1.5, speed: -0 });
        expect(
          commandUrdfActuator(robot, 'drive', { mode: 'speed', target: 80, maxEffort: 2 })
        ).toBe(48);
        expect(getJoint(robot.world, h)?.motor).toEqual({ speed: -12, maxEffort: 8 });
        expect(
          commandUrdfActuator(robot, 'drive', { mode: 'position', target: 1.25, dt: 0.25 })
        ).toBe(-1);
        advance(robot.world, 0.25);
        const state = getUrdfActuatorCoordinate(robot, 'drive');
        expect(state.position).toBeCloseTo(1.25, 10);
        expect(state.speed).toBeCloseTo(-1, 10);
        expect(commandUrdfActuator(robot, 'drive', { mode: 'effort', target: 22 })).toBe(20);
        expect(getJoint(robot.world, h)?.motor).toBeUndefined();
        advance(robot.world, 0.001);
        expect(getUrdfActuatorCoordinate(robot, 'drive').speed).toBeGreaterThan(-1);
        commandUrdfActuator(robot, 'drive', { mode: 'speed', target: 0 });
        commandUrdfActuator(robot, 'drive');
        expect(getJoint(robot.world, h)?.motor).toBeUndefined();
      }
    });
  it('rejects an unrepresentable actuator speed without replacing the motor', () => {
    const robot = importUrdf(model('revolute', binding('1e308')));
    commandUrdfMotor(robot, 'base-tool', { mode: 'speed', target: 0.5, maxEffort: 1 });
    const before = checksum(robot.world);
    expect(() =>
      commandUrdfActuator(robot, 'drive', { mode: 'position', target: 1.25, dt: 0.1 })
    ).toThrow('transmission output');
    expect(checksum(robot.world)).toBe(before);
    expect(getJoint(robot.world, robot.joints.get('base-tool')!)?.motor).toEqual({
      speed: 0.5,
      maxEffort: 1,
    });
  });
  it('rejects ambiguous, unsupported and invalid bindings before use', () => {
    for (const tx of [
      [binding(), binding()],
      [binding('0')],
      [binding('1', 'NaN')],
      [binding('1', '', 'unknown')],
      [binding('1', '', 'base-tool', 'differential')],
      [binding('')],
    ]) {
      expect(() => importUrdf(model('continuous', ...tx))).toThrow();
    }
    expect(() => importUrdf(model('fixed', binding()))).toThrow(/scalar/);
    expect(() =>
      importUrdf(model('continuous', binding()), { chronoMotors: ['base-tool'] })
    ).toThrow(/authored/);
    const robot = importUrdf(model('continuous', binding('2', '')));
    expect(robot.transmissions.get('drive')?.offset).toBe(0);
    const before = checksum(robot.world);
    expect(() => commandUrdfActuator(robot, 'bad')).toThrow();
    expect(() =>
      commandUrdfActuator(robot, 'drive', { mode: 'effort', target: Number.MAX_VALUE })
    ).toThrow();
    expect(() =>
      commandUrdfActuator(robot, 'drive', { mode: 'speed', target: 2, maxEffort: -1 })
    ).toThrow();
    expect(() =>
      transmissionToJoint({ reduction: 0, offset: 0 }, { position: 1, speed: 1, effort: 1 })
    ).toThrow();
    expect(checksum(robot.world)).toBe(before);
  });
});
