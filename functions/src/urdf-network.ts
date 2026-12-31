/** General N-joint, M-actuator URDF transmission networks (M >= N, full column rank). */
import { bodyPose, directionToWorld } from './collision/pose';
import { dot } from './collision/vector';
import { PendingLoads } from './dynamics/pending-loads';
import { getJoint, getJointCoordinate, getJointReaction } from './joints/joints';
import type { UrdfRobot } from './urdf';
import type { UrdfCoupledTransmission } from './urdf-coupled';
import { prepareUrdfMotor, type UrdfMotorCommand } from './urdf-motor';
import type { TransmissionState, UrdfTransmission } from './urdf-transmission';
import { isBodyEnabled } from './world/bodies';
import { rejectUnknownKeys, requireRecord } from './world/validate';

/**
 * Linear multi-DOF transmission network relating N joints to M >= N actuators:
 *   a = R * (q - offsets),   a_dot = R * q_dot,   tau_j = R^T * tau_a.
 * Supports square N x N drives (differentials, bevel wrists, parallel stages) and
 * over-actuated tendon/cable drives (M > N) via minimum-norm pseudoinverse + nullspace pre-tension.
 */
export interface TransmissionNetwork {
  readonly name: string;
  /** Ordered joint names (length N >= 1). */
  readonly joints: readonly string[];
  /** Ordered actuator names (length M >= N). */
  readonly actuators: readonly string[];
  /** Row-major M x N reduction Jacobian R with full column rank N. */
  readonly matrix: readonly (readonly number[])[];
  /** Joint zero offsets (length N, in joint units). Defaults to zeros. */
  readonly offsets?: readonly number[];
}

/** Optional nullspace pre-tension when mapping joint efforts to an over-actuated actuator space. */
export interface NetworkActuatorMapOptions {
  /** Desired actuator pre-tension vector (length M); projected into ker(R^T) so net joint effort is unchanged. */
  readonly nullspaceEffort?: readonly number[];
}

/** Atomic command in actuator order across a general URDF transmission network. */
export type UrdfTransmissionNetworkCommand = {
  /** Actuator targets (length M). */
  readonly target: readonly number[];
  /** Optional per-joint effort limits (length N, nonnegative). */
  readonly maxJointEffort?: readonly number[];
} & (
  | {
      readonly mode: 'effort';
      /** Optional per-actuator effort limits (length M, nonnegative). */
      readonly maxEffort?: readonly number[];
    }
  | { readonly mode: 'speed' }
  | { readonly mode: 'position'; readonly dt: number }
);

interface CompiledNetwork {
  readonly n: number;
  readonly m: number;
  readonly r: number[][];
  readonly gInv: number[][];
  readonly pinv: number[][];
  readonly offsets: number[];
}

function checkedFinite(name: string, x: number): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new RangeError('invalid ' + name);
  return x;
}

function invertSquare(a: readonly (readonly number[])[]): number[][] {
  const n = a.length;
  const aug = Array.from({ length: n }, (_, i) => [
    ...a[i]!,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  let maxEntry = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) maxEntry = Math.max(maxEntry, Math.abs(a[i]![j]!));
  }
  const tol = 1e-12 * Math.max(1, maxEntry);
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(aug[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(aug[r]![col]!);
      if (v > pivotAbs) {
        pivotAbs = v;
        pivotRow = r;
      }
    }
    if (!Number.isFinite(pivotAbs) || pivotAbs <= tol)
      throw new RangeError('rank-deficient transmission network');
    if (pivotRow !== col) {
      const tmp = aug[col]!;
      aug[col] = aug[pivotRow]!;
      aug[pivotRow] = tmp;
    }
    const diag = aug[col]![col]!;
    for (let k = 0; k < 2 * n; k++) aug[col]![k] = aug[col]![k]! / diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r]![col]!;
      for (let k = 0; k < 2 * n; k++) aug[r]![k] = aug[r]![k]! - factor * aug[col]![k]!;
    }
  }
  return aug.map((row) => row.slice(n).map((x) => checkedFinite('transmission inverse', x)));
}

function compileNetwork(network: TransmissionNetwork): CompiledNetwork {
  requireRecord('transmission network', network);
  rejectUnknownKeys(
    'transmission network',
    network,
    new Set(['name', 'joints', 'actuators', 'matrix', 'offsets'])
  );
  if (typeof network.name !== 'string' || !network.name.trim())
    throw new RangeError('expected a non-empty transmission network name');
  if (!Array.isArray(network.joints) || network.joints.length === 0)
    throw new RangeError('expected at least one joint in transmission network');
  if (!Array.isArray(network.actuators) || network.actuators.length < network.joints.length)
    throw new RangeError('transmission network requires at least as many actuators as joints');
  const n = network.joints.length;
  const m = network.actuators.length;
  if (new Set(network.joints).size !== n)
    throw new RangeError('duplicate joint names in transmission network');
  if (new Set(network.actuators).size !== m)
    throw new RangeError('duplicate actuator names in transmission network');
  for (const j of network.joints) {
    if (typeof j !== 'string' || !j.trim()) throw new RangeError('invalid joint name');
  }
  for (const a of network.actuators) {
    if (typeof a !== 'string' || !a.trim()) throw new RangeError('invalid actuator name');
  }
  if (!Array.isArray(network.matrix) || network.matrix.length !== m)
    throw new RangeError(`expected ${m} rows in transmission matrix`);
  const r: number[][] = [];
  for (let i = 0; i < m; i++) {
    const row = network.matrix[i];
    if (!Array.isArray(row) || row.length !== n)
      throw new RangeError(`expected ${n} columns in transmission matrix row ${i}`);
    r.push(row.map((x) => checkedFinite('transmission matrix entry', x)));
  }
  const offsets =
    network.offsets === undefined
      ? new Array<number>(n).fill(0)
      : (() => {
          if (!Array.isArray(network.offsets) || network.offsets.length !== n)
            throw new RangeError(`expected ${n} joint offsets`);
          return network.offsets.map((x) => checkedFinite('joint offset', x));
        })();

  // Gram matrix G = R^T * R (N x N) and left pseudoinverse R^+ = G^-1 * R^T (N x M).
  const gram = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      let sum = 0;
      for (let k = 0; k < m; k++) sum += r[k]![i]! * r[k]![j]!;
      return sum;
    })
  );
  const gInv = invertSquare(gram);
  const pinv = Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) => {
      let sum = 0;
      for (let k = 0; k < n; k++) sum += gInv[i]![k]! * r[j]![k]!;
      return checkedFinite('transmission pseudoinverse', sum);
    })
  );
  return { n, m, r, gInv, pinv, offsets };
}

function mulMatVec(mat: readonly (readonly number[])[], vec: readonly number[]): number[] {
  return mat.map((row) => {
    let sum = 0;
    for (let j = 0; j < vec.length; j++) sum += row[j]! * vec[j]!;
    return checkedFinite('transmission value', sum);
  });
}

function mulMatTVec(mat: readonly (readonly number[])[], vec: readonly number[]): number[] {
  const cols = mat[0]!.length;
  const out = new Array<number>(cols).fill(0);
  for (let i = 0; i < mat.length; i++) {
    const v = vec[i]!;
    const row = mat[i]!;
    for (let j = 0; j < cols; j++) out[j] = out[j]! + row[j]! * v;
  }
  return out.map((x) => checkedFinite('transmission value', x));
}

function verifyStates(
  label: string,
  states: readonly TransmissionState[],
  expected: number
): readonly TransmissionState[] {
  if (!Array.isArray(states) || states.length !== expected)
    throw new TypeError(`expected ${expected} ${label} states`);
  for (const s of states) {
    checkedFinite('position', s.position);
    checkedFinite('speed', s.speed);
    checkedFinite('effort', s.effort);
  }
  return states;
}

/** Validate and freeze a general N x M transmission network descriptor. */
export function createTransmissionNetwork(network: TransmissionNetwork): TransmissionNetwork {
  const compiled = compileNetwork(network);
  return Object.freeze({
    name: network.name,
    joints: Object.freeze([...network.joints]),
    actuators: Object.freeze([...network.actuators]),
    matrix: Object.freeze(compiled.r.map((row) => Object.freeze([...row]))),
    offsets: Object.freeze([...compiled.offsets]),
  });
}

/** Convert an existing 1x1 ROS SimpleTransmission into a TransmissionNetwork. */
export function transmissionNetworkFromSimple(tx: UrdfTransmission): TransmissionNetwork {
  return createTransmissionNetwork({
    name: tx.name,
    joints: [tx.joint],
    actuators: [tx.actuator],
    matrix: [[tx.reduction]],
    offsets: [tx.offset],
  });
}

/** Convert an existing 2x2 coupled URDF transmission (differential or fourBar) into a TransmissionNetwork. */
export function transmissionNetworkFromCoupled(tx: UrdfCoupledTransmission): TransmissionNetwork {
  const [a, b] = tx.actuatorReduction;
  const [u, v] = tx.jointReduction;
  const matrix =
    tx.type === 'differential'
      ? [
          [u * a, v * a],
          [u * b, -v * b],
        ]
      : [
          [u * a, 0],
          [b, v * b],
        ];
  return createTransmissionNetwork({
    name: tx.name,
    joints: tx.joints,
    actuators: tx.actuators,
    matrix,
    offsets: tx.offsets,
  });
}

/**
 * Compose a chain of transmission stages from joint side (stages[0]) to actuator side (stages[last]).
 * Adjacent stages match ports by name, allowing arbitrary port permutation and multi-stage reduction.
 */
export function composeTransmissionNetworks(
  name: string,
  stages: readonly TransmissionNetwork[]
): TransmissionNetwork {
  if (!Array.isArray(stages) || stages.length === 0)
    throw new RangeError('expected at least one transmission stage');
  let current = createTransmissionNetwork(stages[0]!);
  for (let s = 1; s < stages.length; s++) {
    const next = createTransmissionNetwork(stages[s]!);
    const cPrev = compileNetwork(current);
    const cNext = compileNetwork(next);
    if (cNext.n !== cPrev.m)
      throw new RangeError('adjacent transmission stages must have matching port counts');
    const perm = next.joints.map((portName) => {
      const idx = current.actuators.indexOf(portName);
      if (idx < 0) throw new RangeError(`stage port '${portName}' missing from previous stage`);
      return idx;
    });
    // Permute rows of R_prev so they align with next.joints order.
    const rPrevAligned = perm.map((idx) => cPrev.r[idx]!);
    // Composed Jacobian: R_comp = R_next * R_prevAligned (cNext.m x cPrev.n).
    const rComp = Array.from({ length: cNext.m }, (_, i) =>
      Array.from({ length: cPrev.n }, (_, j) => {
        let sum = 0;
        for (let k = 0; k < cNext.n; k++) sum += cNext.r[i]![k]! * rPrevAligned[k]![j]!;
        return checkedFinite('composed matrix entry', sum);
      })
    );
    // Effective joint offset: q_eff = q_prev + R_prevAligned^+ * q_next.
    const alignedOffsetsInPrevOrder = new Array<number>(cPrev.m).fill(0);
    for (let k = 0; k < perm.length; k++) alignedOffsetsInPrevOrder[perm[k]!] = cNext.offsets[k]!;
    const deltaQ = mulMatVec(cPrev.pinv, alignedOffsetsInPrevOrder);
    // Verify intermediate offset lies in the column space of R_prev (always true for square stages).
    const reconstructed = mulMatVec(cPrev.r, deltaQ);
    for (let k = 0; k < cPrev.m; k++) {
      const diff = Math.abs(reconstructed[k]! - alignedOffsetsInPrevOrder[k]!);
      if (diff > 1e-9 * Math.max(1, Math.abs(alignedOffsetsInPrevOrder[k]!)))
        throw new RangeError('inconsistent intermediate stage offset');
    }
    const offsets = cPrev.offsets.map((q, i) => checkedFinite('composed offset', q + deltaQ[i]!));
    current = createTransmissionNetwork({
      name: s === stages.length - 1 ? name : `${name}_stage_${s}`,
      joints: current.joints,
      actuators: next.actuators,
      matrix: rComp,
      offsets,
    });
  }
  return current.name === name ? current : createTransmissionNetwork({ ...current, name });
}

/** Transform actuator states (length M) to joint states (length N) via q = R^+ a + offsets, tau_j = R^T tau_a. */
export function transmissionNetworkToJoints(
  network: TransmissionNetwork,
  actuatorStates: readonly TransmissionState[]
): TransmissionState[] {
  const c = compileNetwork(network);
  const states = verifyStates('actuator', actuatorStates, c.m);
  const pos = mulMatVec(
    c.pinv,
    states.map((s) => s.position)
  );
  const spd = mulMatVec(
    c.pinv,
    states.map((s) => s.speed)
  );
  const eff = mulMatTVec(
    c.r,
    states.map((s) => s.effort)
  );
  return Array.from({ length: c.n }, (_, i) => ({
    position: checkedFinite('joint position', pos[i]! + c.offsets[i]!),
    speed: spd[i]!,
    effort: eff[i]!,
  }));
}

/** Transform joint states (length N) to actuator states (length M) via a = R(q - offsets), tau_a = R G^-1 tau_j + nullspace. */
export function transmissionNetworkToActuators(
  network: TransmissionNetwork,
  jointStates: readonly TransmissionState[],
  options: NetworkActuatorMapOptions = {}
): TransmissionState[] {
  const c = compileNetwork(network);
  requireRecord('actuator map options', options);
  rejectUnknownKeys('actuator map options', options, new Set(['nullspaceEffort']));
  const states = verifyStates('joint', jointStates, c.n);
  const pos = mulMatVec(
    c.r,
    states.map((s, i) => s.position - c.offsets[i]!)
  );
  const spd = mulMatVec(
    c.r,
    states.map((s) => s.speed)
  );
  // Minimum-norm actuator effort: tau_a = R * (R^T R)^-1 * tau_j = (R^+)^T * tau_j.
  const eff = mulMatTVec(
    c.pinv,
    states.map((s) => s.effort)
  );
  if (options.nullspaceEffort !== undefined) {
    if (!Array.isArray(options.nullspaceEffort) || options.nullspaceEffort.length !== c.m)
      throw new RangeError(`expected ${c.m} nullspaceEffort entries`);
    const pre = options.nullspaceEffort.map((x) => checkedFinite('nullspaceEffort', x));
    // Project onto ker(R^T): tau_null = (I - R * R^+) * pre, preserving R^T * tau_a = tau_j.
    const proj = mulMatVec(c.r, mulMatVec(c.pinv, pre));
    for (let i = 0; i < c.m; i++) {
      eff[i] = checkedFinite('actuator effort', eff[i]! + (pre[i]! - proj[i]!));
    }
  }
  return Array.from({ length: c.m }, (_, i) => ({
    position: pos[i]!,
    speed: spd[i]!,
    effort: eff[i]!,
  }));
}

/** Read live joint and actuator states across a general URDF transmission network. */
export function getUrdfTransmissionNetworkState(
  robot: UrdfRobot,
  network: TransmissionNetwork,
  jointEfforts?: readonly number[],
  options?: NetworkActuatorMapOptions
): {
  readonly joints: readonly TransmissionState[];
  readonly actuators: readonly TransmissionState[];
} {
  const c = compileNetwork(network);
  const { world } = robot;
  if (jointEfforts !== undefined) {
    if (!Array.isArray(jointEfforts) || jointEfforts.length !== c.n)
      throw new RangeError(`expected ${c.n} joint efforts`);
    for (const x of jointEfforts) checkedFinite('joint effort', x);
  }
  const joints: TransmissionState[] = network.joints.map((name, i) => {
    const handle = robot.joints.get(name);
    const joint = handle === undefined ? undefined : getJoint(world, handle);
    if (!joint || handle === undefined || (joint.type !== 'hinge' && joint.type !== 'prismatic'))
      throw new RangeError(`missing transmission joint '${name}'`);
    const axis = directionToWorld(bodyPose(world, joint.bodyA), joint.localAxisA);
    const motor = getJointReaction(world, handle, 'motor');
    const effort =
      jointEfforts !== undefined
        ? jointEfforts[i]!
        : dot(axis, joint.type === 'hinge' ? motor.torque : motor.force);
    return { ...getJointCoordinate(world, handle), effort };
  });
  return {
    joints,
    actuators: transmissionNetworkToActuators(network, joints, options),
  };
}

/**
 * Submit an atomic multi-actuator command across a general URDF transmission network.
 * Effort commands scale all channels proportionally when any actuator or joint cap saturates,
 * preserving the coupled torque direction. Omit `command` to release all joints in the network.
 */
export function commandUrdfTransmissionNetwork(
  robot: UrdfRobot,
  network: TransmissionNetwork,
  command?: UrdfTransmissionNetworkCommand
): number[] | undefined {
  const c = compileNetwork(network);
  const loads = new PendingLoads(robot.world);
  const plan = (i: number, cmd?: UrdfMotorCommand) =>
    prepareUrdfMotor(robot, network.joints[i]!, cmd, 1, loads);
  if (command === undefined) {
    const releases = network.joints.map((_, i) => plan(i));
    for (const p of releases) p.install();
    return undefined;
  }
  requireRecord('transmission network command', command);
  const { mode } = command;
  if (mode !== 'effort' && mode !== 'speed' && mode !== 'position')
    throw new TypeError('invalid transmission network command mode');
  rejectUnknownKeys(
    'transmission network command',
    command,
    new Set([
      'mode',
      'target',
      'maxJointEffort',
      ...(mode === 'position' ? ['dt'] : mode === 'effort' ? ['maxEffort'] : []),
    ])
  );
  if (!Array.isArray(command.target) || command.target.length !== c.m)
    throw new RangeError(`expected ${c.m} actuator targets`);
  const requested = command.target.map((x) => checkedFinite('actuator target', x));
  const jointCaps =
    command.maxJointEffort === undefined
      ? undefined
      : (() => {
          if (!Array.isArray(command.maxJointEffort) || command.maxJointEffort.length !== c.n)
            throw new RangeError(`expected ${c.n} joint effort limits`);
          return command.maxJointEffort.map((x) => {
            checkedFinite('joint effort limit', x);
            if (x < 0) throw new RangeError('negative joint effort limit');
            return x;
          });
        })();

  for (const name of network.joints) {
    const handle = robot.joints.get(name);
    const joint = handle === undefined ? undefined : getJoint(robot.world, handle);
    if (
      !joint ||
      !isBodyEnabled(robot.world, joint.bodyA) ||
      !isBodyEnabled(robot.world, joint.bodyB)
    )
      throw new RangeError(`missing or disabled transmission joint '${name}'`);
  }

  const field = mode === 'effort' ? 'effort' : mode === 'position' ? 'position' : 'speed';
  const mapped = transmissionNetworkToJoints(
    network,
    requested.map((val) => ({ position: 0, speed: 0, effort: 0, [field]: val }))
  );

  let effortScale = 1;
  if (mode === 'effort') {
    const actuatorCaps =
      command.maxEffort === undefined
        ? undefined
        : (() => {
            if (!Array.isArray(command.maxEffort) || command.maxEffort.length !== c.m)
              throw new RangeError(`expected ${c.m} actuator effort limits`);
            return command.maxEffort.map((x) => {
              checkedFinite('actuator effort limit', x);
              if (x < 0) throw new RangeError('negative actuator effort limit');
              return x;
            });
          })();
    for (let i = 0; i < c.n; i++) {
      const eff = mapped[i]!.effort;
      const jointLimit = Math.min(
        jointCaps?.[i] ?? Infinity,
        robot.ratings.get(network.joints[i]!)?.effort ?? Infinity
      );
      if (eff !== 0) effortScale = Math.min(effortScale, jointLimit / Math.abs(eff));
    }
    if (actuatorCaps) {
      for (let i = 0; i < c.m; i++) {
        if (requested[i]! !== 0)
          effortScale = Math.min(effortScale, actuatorCaps[i]! / Math.abs(requested[i]!));
      }
    }
  }

  const staged = network.joints.map((_, i) => {
    const target = mapped[i]![field] * effortScale;
    const cap = jointCaps !== undefined ? { maxEffort: jointCaps[i]! } : undefined;
    return mode === 'position'
      ? plan(i, { mode, target, dt: command.dt, ...cap })
      : plan(i, { mode, target, ...cap });
  });
  for (const p of staged) p.install();
  loads.commit();

  const outField = mode === 'effort' ? 'effort' : 'speed';
  const jointOut = staged.map((p) => ({
    position: 0,
    speed: 0,
    effort: 0,
    [outField]: p.output!,
  }));
  return transmissionNetworkToActuators(network, jointOut).map((s) => s[outField]);
}
