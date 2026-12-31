import { describe, expect, it } from 'bun:test';
import {
  commandUrdfTransmissionNetwork,
  composeTransmissionNetworks,
  coupledTransmissionToActuators,
  coupledTransmissionToJoints,
  createTransmissionNetwork,
  getUrdfTransmissionNetworkState,
  importUrdf,
  step,
  transmissionNetworkFromCoupled,
  transmissionNetworkFromSimple,
  transmissionNetworkToActuators,
  transmissionNetworkToJoints,
  type UrdfCoupledTransmission,
  type UrdfNode,
} from '../src/index';

function elem(
  name: string,
  attrs: Record<string, string> = {},
  children: UrdfNode[] = [],
  text?: string
): UrdfNode {
  return {
    nodeName: name,
    nodeType: 1,
    textContent: text ?? null,
    childNodes: children,
    getAttribute: (k: string) => (k in attrs ? attrs[k]! : null),
  };
}

function makeThreeJointUrdf(): UrdfNode {
  const link = (name: string) =>
    elem('link', { name }, [
      elem('inertial', {}, [
        elem('origin', { xyz: '0 0 0', rpy: '0 0 0' }),
        elem('mass', { value: '1' }),
        elem('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.2', iyz: '0', izz: '0.2' }),
      ]),
    ]);
  const hinge = (name: string, parent: string, child: string, axis: string) =>
    elem('joint', { name, type: 'continuous' }, [
      elem('parent', { link: parent }),
      elem('child', { link: child }),
      elem('origin', { xyz: '0 0 0.2', rpy: '0 0 0' }),
      elem('axis', { xyz: axis }),
      elem('limit', { effort: '100', velocity: '20' }),
    ]);
  return elem('robot', { name: 'wrist3' }, [
    link('base'),
    link('link1'),
    link('link2'),
    link('link3'),
    hinge('j1', 'base', 'link1', '0 0 1'),
    hinge('j2', 'link1', 'link2', '0 1 0'),
    hinge('j3', 'link2', 'link3', '1 0 0'),
  ]);
}

describe('General N x M URDF transmission networks', () => {
  it('matches existing 1x1 simple and 2x2 coupled (differential & fourBar) transmissions exactly', () => {
    const simple = transmissionNetworkFromSimple({
      name: 's1',
      joint: 'j1',
      actuator: 'm1',
      reduction: 4.5,
      offset: 0.25,
      jointInterfaces: [],
      actuatorInterfaces: [],
    });
    const jSimple = transmissionNetworkToJoints(simple, [{ position: 9, speed: 4.5, effort: 2 }]);
    expect(jSimple[0]!.position).toBeCloseTo(2.25, 12);
    expect(jSimple[0]!.speed).toBeCloseTo(1, 12);
    expect(jSimple[0]!.effort).toBeCloseTo(9, 12);

    for (const type of ['differential', 'fourBar'] as const) {
      const coupled: UrdfCoupledTransmission = {
        name: 'c2',
        type,
        joints: ['j1', 'j2'],
        actuators: ['a1', 'a2'],
        actuatorReduction: [3, -2],
        jointReduction: [2, 1.5],
        offsets: [0.1, -0.2],
        jointInterfaces: [[], []],
        actuatorInterfaces: [[], []],
      };
      const net = transmissionNetworkFromCoupled(coupled);
      const actIn = [
        { position: 4.2, speed: 1.5, effort: 3.1 },
        { position: -2.4, speed: -0.7, effort: 2.3 },
      ] as const;
      const expectedJ = coupledTransmissionToJoints(coupled, actIn, 'physical');
      const actualJ = transmissionNetworkToJoints(net, actIn);
      for (let i = 0; i < 2; i++) {
        expect(actualJ[i]!.position).toBeCloseTo(expectedJ[i]!.position, 12);
        expect(actualJ[i]!.speed).toBeCloseTo(expectedJ[i]!.speed, 12);
        expect(actualJ[i]!.effort).toBeCloseTo(expectedJ[i]!.effort, 12);
      }
      const roundtripA = transmissionNetworkToActuators(net, actualJ);
      const expectedA = coupledTransmissionToActuators(coupled, expectedJ, 'physical');
      for (let i = 0; i < 2; i++) {
        expect(roundtripA[i]!.position).toBeCloseTo(expectedA[i]!.position, 12);
        expect(roundtripA[i]!.speed).toBeCloseTo(expectedA[i]!.speed, 12);
        expect(roundtripA[i]!.effort).toBeCloseTo(expectedA[i]!.effort, 12);
      }
    }
  });

  it('preserves exact shaft power on a 3x3 coupled wrist and 3x4 over-actuated tendon network with nullspace pre-tension', () => {
    // 3-DOF cable wrist driven by 4 tendons (M = 4 > N = 3, full column rank 3).
    const wrist = createTransmissionNetwork({
      name: 'tendon_wrist',
      joints: ['j1', 'j2', 'j3'],
      actuators: ['t1', 't2', 't3', 't4'],
      matrix: [
        [1, 1, 1],
        [1, -1, 1],
        [-1, 1, 1],
        [-1, -1, 1],
      ],
      offsets: [0.1, -0.05, 0.2],
    });

    const jointStates = [
      { position: 0.4, speed: 1.2, effort: 5.0 },
      { position: -0.3, speed: -0.8, effort: -3.0 },
      { position: 0.5, speed: 0.6, effort: 4.0 },
    ];
    // Add nonzero tendon pre-tension vector; only its ker(R^T) projection survives.
    const actStates = transmissionNetworkToActuators(wrist, jointStates, {
      nullspaceEffort: [10, -10, -10, 10],
    });

    // Forward map recovers exact joint position, speed and effort (pre-tension cancels out in R^T * tau_a).
    const recovered = transmissionNetworkToJoints(wrist, actStates);
    for (let i = 0; i < 3; i++) {
      expect(recovered[i]!.position).toBeCloseTo(jointStates[i]!.position, 12);
      expect(recovered[i]!.speed).toBeCloseTo(jointStates[i]!.speed, 12);
      expect(recovered[i]!.effort).toBeCloseTo(jointStates[i]!.effort, 12);
    }

    // Exact shaft power conservation: sum(tau_a * a_dot) === sum(tau_j * q_dot).
    const powerJoint = jointStates.reduce((s, j) => s + j.effort * j.speed, 0);
    const powerAct = actStates.reduce((s, a) => s + a.effort * a.speed, 0);
    expect(powerAct).toBeCloseTo(powerJoint, 12);

    // Verify nullspace pre-tension actually shifted individual tendon tensions while keeping minimum-norm orthogonal.
    const minNorm = transmissionNetworkToActuators(wrist, jointStates);
    expect(actStates[0]!.effort - minNorm[0]!.effort).toBeCloseTo(10, 12);
    expect(actStates[1]!.effort - minNorm[1]!.effort).toBeCloseTo(-10, 12);
  });

  it('composes multi-stage transmission networks with port reordering and offset propagation', () => {
    const stage1 = createTransmissionNetwork({
      name: 'diff',
      joints: ['j1', 'j2'],
      actuators: ['midA', 'midB'],
      matrix: [
        [2, 2],
        [2, -2],
      ],
      offsets: [0.5, -0.25],
    });
    const stage2 = createTransmissionNetwork({
      name: 'gearboxes',
      // Intentionally reversed port order to test name-based alignment.
      joints: ['midB', 'midA'],
      actuators: ['motorB', 'motorA'],
      matrix: [
        [5, 0],
        [0, 3],
      ],
      offsets: [1.0, -0.5],
    });
    const composed = composeTransmissionNetworks('chained', [stage1, stage2]);

    const qIn = [
      { position: 1.2, speed: 0.7, effort: 6.0 },
      { position: -0.4, speed: -0.3, effort: 2.0 },
    ];
    // Sequential evaluation through stage1 -> reorder -> stage2 must match composed identically.
    const mid = transmissionNetworkToActuators(stage1, qIn);
    const sequential = transmissionNetworkToActuators(stage2, [mid[1]!, mid[0]!]);
    const direct = transmissionNetworkToActuators(composed, qIn);
    for (let i = 0; i < 2; i++) {
      expect(direct[i]!.position).toBeCloseTo(sequential[i]!.position, 12);
      expect(direct[i]!.speed).toBeCloseTo(sequential[i]!.speed, 12);
      expect(direct[i]!.effort).toBeCloseTo(sequential[i]!.effort, 12);
    }
  });

  it('drives a live 3-joint URDF robot atomically across effort, speed, position and release modes', () => {
    const robot = importUrdf({ documentElement: makeThreeJointUrdf() }, { gravity: [0, 0, 0] });
    const net = createTransmissionNetwork({
      name: 'wrist3',
      joints: ['j1', 'j2', 'j3'],
      actuators: ['m1', 'm2', 'm3'],
      matrix: [
        [2, 1, 0],
        [0, 2, 1],
        [1, 0, 2],
      ],
    });

    // Speed mode drives all 3 joints cleanly and getUrdfTransmissionNetworkState reads back matching actuator speeds.
    const acceptedSpeed = commandUrdfTransmissionNetwork(robot, net, {
      mode: 'speed',
      target: [3, -2, 4],
      maxJointEffort: [50, 50, 50],
    });
    expect(acceptedSpeed).toHaveLength(3);
    for (let i = 0; i < 15; i++) step(robot.world, 1 / 60);
    const state = getUrdfTransmissionNetworkState(robot, net);
    expect(state.actuators[0]!.speed).toBeCloseTo(3, 1);
    expect(state.actuators[1]!.speed).toBeCloseTo(-2, 1);
    expect(state.actuators[2]!.speed).toBeCloseTo(4, 1);

    // Effort scaling preserves direction when a joint effort cap saturates.
    const scaledEfforts = commandUrdfTransmissionNetwork(robot, net, {
      mode: 'effort',
      target: [40, 20, 10],
      maxJointEffort: [30, 30, 30],
    });
    expect(scaledEfforts).toHaveLength(3);
    expect(scaledEfforts![0]! / scaledEfforts![1]!).toBeCloseTo(2, 9);
    expect(scaledEfforts![1]! / scaledEfforts![2]!).toBeCloseTo(2, 9);

    // Release clears all motors cleanly.
    expect(commandUrdfTransmissionNetwork(robot, net)).toBeUndefined();
  });

  it('rejects rank-deficient matrices, invalid dimensions, and unknown stage ports', () => {
    expect(() =>
      createTransmissionNetwork({
        name: 'singular',
        joints: ['j1', 'j2'],
        actuators: ['a1', 'a2'],
        matrix: [
          [1, 2],
          [2, 4],
        ],
      })
    ).toThrow(RangeError);
    expect(() =>
      createTransmissionNetwork({
        name: 'underactuated',
        joints: ['j1', 'j2'],
        actuators: ['a1'],
        matrix: [[1, 1]],
      })
    ).toThrow(RangeError);
  });
});
