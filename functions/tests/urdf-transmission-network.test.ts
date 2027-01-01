import { describe, expect, it } from 'bun:test';
import {
  checksum,
  commandUrdfMotor,
  commandUrdfTransmissionNetwork,
  composeTransmissionNetworks,
  coupledTransmissionToActuators,
  coupledTransmissionToJoints,
  createTransmissionNetwork,
  getUrdfTransmissionNetworkState,
  importUrdf,
  restore,
  setBodyEnabled,
  snapshot,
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
      nullspaceEffort: [10, 0, 0, 0],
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
    expect(actStates[0]!.effort - minNorm[0]!.effort).toBeCloseTo(2.5, 12);
    expect(actStates[1]!.effort - minNorm[1]!.effort).toBeCloseTo(-2.5, 12);
    expect(actStates[2]!.effort - minNorm[2]!.effort).toBeCloseTo(-2.5, 12);
    expect(actStates[3]!.effort - minNorm[3]!.effort).toBeCloseTo(2.5, 12);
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
    // R^T a = [90, 80, 40], so the cap of 30 scales every channel by 1/3.
    for (const [i, x] of [40 / 3, 20 / 3, 10 / 3].entries())
      expect(scaledEfforts![i]!).toBeCloseTo(x, 9);
    const capped = commandUrdfTransmissionNetwork(robot, net, {
      mode: 'effort',
      target: [40, 20, 10],
      maxEffort: [20, 20, 20],
    });
    for (const [i, x] of [20, 10, 5].entries()) expect(capped![i]!).toBeCloseTo(x, 9);

    // Each position command aims at the target at the end of dt. One solver step leaves a
    // residual in this coupled chain, and the next commands remove it.
    const held = importUrdf({ documentElement: makeThreeJointUrdf() }, { gravity: [0, 0, 0] });
    const goal = [0.02, -0.01, 0.03];
    const aim = () =>
      commandUrdfTransmissionNetwork(held, net, { mode: 'position', target: goal, dt: 1 / 60 })!;
    const speeds = aim();
    for (let i = 0; i < 3; i++) expect(speeds[i]!).toBeCloseTo(goal[i]! * 60, 9);
    for (let i = 0; i < 30; i++) {
      aim();
      step(held.world, 1 / 60);
    }
    const reached = getUrdfTransmissionNetworkState(held, net).actuators;
    for (let i = 0; i < 3; i++) expect(reached[i]!.position).toBeCloseTo(goal[i]!, 7);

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
    const stage = (joint: string) =>
      createTransmissionNetwork({
        name: 'stage',
        joints: [joint],
        actuators: ['out'],
        matrix: [[2]],
      });
    expect(() => composeTransmissionNetworks('chain', [stage('j1'), stage('other')])).toThrow(
      /'other' missing/
    );
  });

  it('accepts full-rank networks with mixed units and keeps ill-conditioned maps accurate', () => {
    const square = (matrix: number[][], offsets?: number[]) =>
      createTransmissionNetwork({
        name: 'net',
        joints: ['j1', 'j2'],
        actuators: ['a1', 'a2'],
        matrix,
        ...(offsets && { offsets }),
      });
    const joints = [
      { position: 0.3, speed: 1.5, effort: 4 },
      { position: -0.7, speed: -2, effort: -3 },
    ];
    for (const matrix of [
      [
        [628318.53, 0],
        [0, 0.5],
      ],
      [
        [1, 1],
        [1, 1 + 3e-6],
      ],
    ]) {
      const net = square(matrix);
      const back = transmissionNetworkToJoints(net, transmissionNetworkToActuators(net, joints));
      for (let i = 0; i < 2; i++)
        for (const key of ['position', 'speed', 'effort'] as const)
          expect(back[i]![key]).toBeCloseTo(joints[i]![key], 7);
    }
    const small = createTransmissionNetwork({
      name: 'small',
      joints: ['j1'],
      actuators: ['a1'],
      matrix: [[1e-6]],
    });
    expect(
      transmissionNetworkToJoints(small, [{ position: 2e-6, speed: 0, effort: 0 }])[0]!.position
    ).toBeCloseTo(2, 12);

    const first = square([
      [1, 1],
      [1, 1 + 1e-4],
    ]);
    const second = createTransmissionNetwork({
      name: 'next',
      joints: ['a1', 'a2'],
      actuators: ['b1', 'b2'],
      matrix: [
        [1, 0],
        [0, 1],
      ],
      offsets: [1, 0.5],
    });
    const both = composeTransmissionNetworks('both', [first, second]);
    const direct = transmissionNetworkToActuators(both, joints);
    const chained = transmissionNetworkToActuators(
      second,
      transmissionNetworkToActuators(first, joints)
    );
    for (let i = 0; i < 2; i++) expect(direct[i]!.position).toBeCloseTo(chained[i]!.position, 8);

    const wide = createTransmissionNetwork({
      name: 'wide',
      joints: ['j1', 'j2'],
      actuators: ['a1', 'a2', 'a3'],
      matrix: [
        [1, 1],
        [1, 1 + 1e-7],
        [1, 1],
      ],
    });
    const shifted = (offsets: number[]) =>
      createTransmissionNetwork({
        name: 'shifted',
        joints: ['a1', 'a2', 'a3'],
        actuators: ['b1', 'b2', 'b3'],
        matrix: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        offsets,
      });
    expect(() => composeTransmissionNetworks('wide', [wide, shifted([1, 0.5, 1])])).not.toThrow();
    expect(() => composeTransmissionNetworks('wide', [wide, shifted([1, 0.5, 0])])).toThrow(
      /inconsistent/
    );
  });

  const tendons = (matrix: number[][], offsets?: number[]) =>
    createTransmissionNetwork({
      name: 'tendons',
      joints: ['j1'],
      actuators: matrix.map((_, i) => 't' + i),
      matrix,
      ...(offsets && { offsets }),
    });
  const load = (options: Parameters<typeof importUrdf>[1] = {}) =>
    importUrdf({ documentElement: makeThreeJointUrdf() }, { gravity: [0, 0, 0], ...options });

  it('returns the accepted tendon efforts, including the part that applies no joint load', () => {
    const pair = tendons([[1], [1]]);
    for (const [target, net] of [
      [[3, -1], 2],
      [[5, -5], 0],
    ] as const) {
      const robot = load(),
        reference = load();
      expect(commandUrdfTransmissionNetwork(robot, pair, { mode: 'effort', target })).toEqual([
        ...target,
      ]);
      commandUrdfMotor(reference, 'j1', { mode: 'effort', target: net });
      step(robot.world, 1 / 60);
      step(reference.world, 1 / 60);
      const speed = (r: typeof robot) => getUrdfTransmissionNetworkState(r, pair).joints[0]!.speed;
      expect(speed(robot)).toBeCloseTo(speed(reference), 12);
    }
    expect(
      commandUrdfTransmissionNetwork(load(), pair, {
        mode: 'effort',
        target: [3, 0.4],
        maxEffort: [3, 0.5],
      })
    ).toEqual([3, 0.4]);
  });

  it('does not let rounding noise on an unloaded joint cancel the command', () => {
    const net = createTransmissionNetwork({
      name: 'noise',
      joints: ['j1', 'j2'],
      actuators: ['a1', 'a2'],
      matrix: [
        [1, 0.1],
        [0, -0.3],
      ],
    });
    expect(
      commandUrdfTransmissionNetwork(load(), net, {
        mode: 'effort',
        target: [3, 1],
        maxJointEffort: [10, 0],
      })
    ).toEqual([3, 1]);

    // The terms 3 x 0.1 and -0.3 of this composition cancel. Rounding must not couple the ports.
    const composed = composeTransmissionNetworks('composed', [
      net,
      createTransmissionNetwork({
        name: 'next',
        joints: ['a1', 'a2'],
        actuators: ['b1', 'b2'],
        matrix: [
          [3, 1],
          [0, 1],
        ],
      }),
    ]);
    expect(composed.matrix[0]![1]).toBe(0);
    expect(
      commandUrdfTransmissionNetwork(load(), composed, {
        mode: 'effort',
        target: [3, 0],
        maxJointEffort: [10, 0],
      })
    ).toEqual([3, 0]);
  });

  it('refuses an intermediate offset with a small part that no joint motion produces', () => {
    const split = createTransmissionNetwork({
      name: 'split',
      joints: ['j'],
      actuators: ['p1', 'p2'],
      matrix: [[1], [1]],
    });
    const stage = (offsets: number[]) =>
      composeTransmissionNetworks('chain', [
        split,
        createTransmissionNetwork({
          name: 'direct',
          joints: ['p1', 'p2'],
          actuators: ['a1', 'a2'],
          matrix: [
            [1, 0],
            [0, 1],
          ],
          offsets,
        }),
      ]);
    for (const gap of [5e-10, 1e-12])
      expect(() => stage([1, 1 + gap])).toThrow('inconsistent intermediate stage offset');
    expect(stage([0.1 + 0.2, 0.3]).offsets![0]).toBeCloseTo(0.3, 15);
  });

  it('applies a joint cap when the sum of the effort magnitudes overflows', () => {
    const net = createTransmissionNetwork({
      name: 'huge',
      joints: ['j1'],
      actuators: ['a1', 'a2', 'a3'],
      matrix: [[1], [1], [1]],
    });
    const efforts = commandUrdfTransmissionNetwork(load(), net, {
      mode: 'effort',
      target: [1.5e308, -1e308, 1e308],
      maxJointEffort: [15],
    })!;
    for (const [i, x] of [15, -10, 10].entries()) expect(efforts[i]!).toBeCloseTo(x, 9);
  });

  it('limits a small real effort that remains between large opposing actuators', () => {
    const net = createTransmissionNetwork({
      name: 'residual',
      joints: ['j1'],
      actuators: ['a1', 'a2'],
      matrix: [[1], [1]],
    });
    const efforts = commandUrdfTransmissionNetwork(load(), net, {
      mode: 'effort',
      target: [1e12, -1e12 + 1],
      maxJointEffort: [0.5],
    })!;
    expect(efforts[0]!).toBeCloseTo(5e11, 2);
    expect(efforts[0]! + efforts[1]!).toBeCloseTo(0.5, 3);
  });

  it('refuses a composed reduction that overflows', () => {
    const stage = (joints: string[], actuators: string[], matrix: number[][]) =>
      createTransmissionNetwork({ name: 'stage', joints, actuators, matrix });
    expect(() =>
      composeTransmissionNetworks('chain', [
        stage(['j'], ['p'], [[1e200]]),
        stage(['p'], ['a1', 'a2'], [[1e200], [1]]),
      ])
    ).toThrow('composed matrix entry');
  });

  it('scales by a saturated joint when another channel is many orders larger', () => {
    const net = createTransmissionNetwork({
      name: 'mixed',
      joints: ['j1', 'j2'],
      actuators: ['a1', 'a2'],
      matrix: [
        [1e6, 0],
        [0, 1e-6],
      ],
    });
    const efforts = commandUrdfTransmissionNetwork(load(), net, {
      mode: 'effort',
      target: [1e-6, 1e6],
      maxJointEffort: [0.5, 100],
    })!;
    expect(efforts[0]! / 5e-7).toBeCloseTo(1, 12);
    expect(efforts[1]! / 5e5).toBeCloseTo(1, 12);
  });

  it('rejects a small intermediate offset that the previous stage cannot absorb', () => {
    const next = (offsets: number[]) =>
      createTransmissionNetwork({
        name: 'next',
        joints: ['a1', 'a2'],
        actuators: ['b1', 'b2'],
        matrix: [
          [1e12, 0],
          [0, 1e12],
        ],
        offsets,
      });
    const stage = createTransmissionNetwork({
      name: 'pair',
      joints: ['j1'],
      actuators: ['a1', 'a2'],
      matrix: [[1], [1]],
    });
    expect(() => composeTransmissionNetworks('bad', [stage, next([0, 1e-10])])).toThrow(
      /inconsistent/
    );
    const good = composeTransmissionNetworks('good', [stage, next([1e-10, 1e-10])]);
    expect(good.offsets![0]! / 1e-10).toBeCloseTo(1, 12);
  });

  it('uses the least-squares motion for speed targets that do not agree', () => {
    const speeds = commandUrdfTransmissionNetwork(load(), tendons([[1], [1]]), {
      mode: 'speed',
      target: [2, 0],
    })!;
    for (const speed of speeds) expect(speed).toBeCloseTo(1, 12);
  });

  it('limits each joint separately in speed mode', () => {
    const net = createTransmissionNetwork({
      name: 'direct',
      joints: ['j1', 'j2'],
      actuators: ['a1', 'a2'],
      matrix: [
        [1, 0],
        [0, 1],
      ],
    });
    // The velocity rating of each joint is 20 rad/s.
    const speeds = commandUrdfTransmissionNetwork(load(), net, { mode: 'speed', target: [40, 5] })!;
    expect(speeds[0]!).toBeCloseTo(20, 12);
    expect(speeds[1]!).toBeCloseTo(5, 12);
  });

  it('leaves the world unchanged when it rejects a command', () => {
    const robot = load();
    const net = tendons([[1], [1]]);
    commandUrdfTransmissionNetwork(robot, net, { mode: 'speed', target: [1, 1] });
    const before = checksum(robot.world);
    for (const command of [
      { mode: 'speed', target: [0, NaN] },
      { mode: 'speed', target: [0] },
      { mode: 'position', target: [1, 1], dt: 0 },
      { mode: 'effort', target: [1, 1], maxEffort: [1, -1] },
      { mode: 'effort', target: [Number.MAX_VALUE, Number.MAX_VALUE] },
    ] as const)
      expect(() => commandUrdfTransmissionNetwork(robot, net, command)).toThrow();
    // The joint speed is valid, but the actuator speed in the result overflows.
    expect(() =>
      commandUrdfTransmissionNetwork(robot, tendons([[1e308]], [1]), {
        mode: 'position',
        target: [0],
        dt: 0.01,
      })
    ).toThrow(RangeError);
    expect(checksum(robot.world)).toBe(before);

    setBodyEnabled(robot.world, robot.bodies.get('link1')!, false);
    const paused = checksum(robot.world);
    expect(() =>
      commandUrdfTransmissionNetwork(robot, net, { mode: 'effort', target: [1, 1] })
    ).toThrow(/disabled/);
    expect(checksum(robot.world)).toBe(paused);
  });

  it('rejects joints that use a Chrono motor axis', () => {
    const robot = load({ chronoMotors: ['j1'] });
    const net = tendons([[1], [1]]);
    const before = checksum(robot.world);
    expect(() =>
      commandUrdfTransmissionNetwork(robot, net, { mode: 'effort', target: [1, 1] })
    ).toThrow(/authored URDF motor axis/);
    expect(() => getUrdfTransmissionNetworkState(robot, net)).toThrow(/authored URDF motor axis/);
    expect(checksum(robot.world)).toBe(before);
  });

  it('replays the same motion after a snapshot is restored', () => {
    const robot = load(),
      { world } = robot;
    const net = tendons([[2], [-1]]);
    commandUrdfTransmissionNetwork(robot, net, { mode: 'speed', target: [4, -2] });
    step(world, 1 / 60);
    const saved = snapshot(world);
    const run = () => {
      for (let i = 0; i < 5; i++) {
        commandUrdfTransmissionNetwork(robot, net, { mode: 'effort', target: [3, 1] });
        step(world, 1 / 60);
      }
      commandUrdfTransmissionNetwork(robot, net, { mode: 'speed', target: [1, -0.5] });
      step(world, 1 / 60);
      return { sum: checksum(world), state: getUrdfTransmissionNetworkState(robot, net) };
    };
    const first = run();
    restore(world, saved);
    expect(run()).toEqual(first);
  });
});
