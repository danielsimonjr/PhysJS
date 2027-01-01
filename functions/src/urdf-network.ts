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
  /** Orthonormal basis of the column space of R (M x N). */
  readonly q: number[][];
  readonly pinv: number[][];
  /** Smallest residual of a unit column after removing the preceding columns. */
  readonly pivot: number;
  readonly offsets: number[];
}

function checkedFinite(name: string, x: number): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new RangeError('invalid ' + name);
  return x;
}

/** Smallest accepted residual of a unit column after removing the preceding columns. */
const RANK_TOLERANCE = 1e-10;

/**
 * Pseudoinverse from a column-pivoted QR factorization. Each column is scaled to unit length
 * first, so neither the rank test nor the accuracy depends on the units of a joint.
 * Two orthogonalization passes keep the basis orthogonal for ill-conditioned matrices.
 */
function factor(r: readonly (readonly number[])[], m: number, n: number) {
  const fail = () => new RangeError('rank-deficient transmission network');
  const project = (v: number[], u: readonly number[]) => {
    let sum = 0;
    for (let i = 0; i < m; i++) sum += u[i]! * v[i]!;
    for (let i = 0; i < m; i++) v[i]! -= sum * u[i]!;
  };
  const scales: number[] = [];
  const columns = Array.from({ length: n }, (_, j) => {
    const column = r.map((row) => row[j]!);
    const norm = Math.hypot(...column);
    if (!Number.isFinite(norm) || norm === 0) throw fail();
    scales.push(norm);
    return column.map((x) => x / norm);
  });
  const residual = columns.map((column) => [...column]);
  const order = Array.from({ length: n }, (_, j) => j);
  const basis: number[][] = [];
  let smallest = 1;
  for (let k = 0; k < n; k++) {
    let pick = k;
    for (let j = k + 1; j < n; j++)
      if (Math.hypot(...residual[order[j]!]!) > Math.hypot(...residual[order[pick]!]!)) pick = j;
    [order[k], order[pick]] = [order[pick]!, order[k]!];
    const v = residual[order[k]!]!;
    for (const u of basis) project(v, u);
    const norm = Math.hypot(...v);
    if (!(norm > RANK_TOLERANCE)) throw fail();
    smallest = Math.min(smallest, norm);
    const unit = v.map((x) => x / norm);
    basis.push(unit);
    for (let j = k + 1; j < n; j++) project(residual[order[j]!]!, unit);
  }
  // Back substitution of the upper triangular factor against the transposed basis.
  const pinv = new Array<number[]>(n);
  for (let k = n - 1; k >= 0; k--) {
    const entry = (j: number) =>
      basis[k]!.reduce((sum, x, i) => sum + x * columns[order[j]!]![i]!, 0);
    const row = [...basis[k]!];
    for (let j = k + 1; j < n; j++) {
      const t = entry(j);
      const lower = pinv[order[j]!]!;
      for (let i = 0; i < m; i++) row[i]! -= t * lower[i]!;
    }
    const pivot = entry(k);
    pinv[order[k]!] = row.map((x) => x / pivot);
  }
  return {
    pivot: smallest,
    q: r.map((_, i) => basis.map((u) => u[i]!)),
    pinv: pinv.map((row, j) =>
      row.map((x) => checkedFinite('transmission pseudoinverse', x / scales[j]!))
    ),
  };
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

  return { n, m, r, ...factor(r, m, n), offsets };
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
        // Terms that cancel leave rounding noise, which would couple independent ports.
        // Scale each term first: the plain sum of the magnitudes can overflow.
        const rounding = (cNext.n + 2) * Number.EPSILON;
        let sum = 0,
          noise = 0;
        for (let k = 0; k < cNext.n; k++) {
          const term = cNext.r[i]![k]! * rPrevAligned[k]![j]!;
          sum += term;
          noise += rounding * Math.abs(term);
        }
        // Check first: an overflowed sum is not larger than an overflowed noise bound.
        return Math.abs(checkedFinite('composed matrix entry', sum)) <= noise ? 0 : sum;
      })
    );
    // Effective joint offset: q_eff = q_prev + R_prevAligned^+ * q_next.
    const alignedOffsetsInPrevOrder = new Array<number>(cPrev.m).fill(0);
    for (let k = 0; k < perm.length; k++) alignedOffsetsInPrevOrder[perm[k]!] = cNext.offsets[k]!;
    const deltaQ = mulMatVec(cPrev.pinv, alignedOffsetsInPrevOrder);
    // An over-actuated stage can only absorb an offset in the column space of R_prev.
    // A square stage of full rank absorbs every offset.
    const reconstructed =
      cPrev.m > cPrev.n ? mulMatVec(cPrev.q, mulMatTVec(cPrev.q, alignedOffsetsInPrevOrder)) : [];
    const error = reconstructed.map((x, k) => x - alignedOffsetsInPrevOrder[k]!);
    // Rounding turns the basis by about epsilon over the smallest pivot. More is a real residual.
    const rounding = (64 * (cPrev.m + cPrev.n) * Number.EPSILON) / cPrev.pivot;
    if (Math.hypot(...error) > rounding * Math.hypot(...alignedOffsetsInPrevOrder))
      throw new RangeError('inconsistent intermediate stage offset');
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

/**
 * Transform actuator states (length M) to joint states (length N) via q = R^+ a + offsets, tau_j = R^T tau_a.
 * Positions and speeds that no joint motion can produce (possible when M > N) are projected to the
 * least-squares motion. Power is conserved only for consistent speeds.
 */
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

/** Transform joint states (length N) to actuator states (length M) via a = R(q - offsets), tau_a = (R^+)^T tau_j + nullspace. */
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
  // Minimum-norm actuator effort: tau_a = (R^+)^T * tau_j.
  const eff = mulMatTVec(
    c.pinv,
    states.map((s) => s.effort)
  );
  if (options.nullspaceEffort !== undefined) {
    if (!Array.isArray(options.nullspaceEffort) || options.nullspaceEffort.length !== c.m)
      throw new RangeError(`expected ${c.m} nullspaceEffort entries`);
    const pre = options.nullspaceEffort.map((x) => checkedFinite('nullspaceEffort', x));
    // Project onto ker(R^T): tau_null = (I - Q * Q^T) * pre, preserving R^T * tau_a = tau_j.
    const proj = mulMatVec(c.q, mulMatTVec(c.q, pre));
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

/** Resolve scalar joints that use the authored URDF axis. A Chrono motor can reverse that axis. */
function networkJoint(robot: UrdfRobot, name: string) {
  if (robot.chronoMotors.has(name))
    throw new RangeError(`transmission joint '${name}' requires the authored URDF motor axis`);
  const handle = robot.joints.get(name);
  const joint = handle === undefined ? undefined : getJoint(robot.world, handle);
  if (!joint || handle === undefined || (joint.type !== 'hinge' && joint.type !== 'prismatic'))
    throw new RangeError(`missing transmission joint '${name}'`);
  return { handle, joint };
}

/**
 * Read live joint and actuator states across a general URDF transmission network.
 * Without `jointEfforts`, the effort is the reaction of the joint motor in the last step. Effort
 * mode uses no joint motor, so supply `jointEfforts` to report an applied effort.
 */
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
    const { handle, joint } = networkJoint(robot, name);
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
 * preserving the coupled torque direction. Speed and position commands limit each joint separately,
 * so a limited joint can change the coupled direction. With more actuators than joints, speed and
 * position targets that do not agree use the least-squares joint motion.
 *
 * Returns the actuator efforts in effort mode, and the actuator speeds in speed and position mode.
 * The efforts are the accepted command, including a part that cancels between actuators (pre-tension).
 * That part applies no joint load.
 * Omit `command` to release all joints in the network. A rejected command changes nothing.
 */
export function commandUrdfTransmissionNetwork(
  robot: UrdfRobot,
  network: TransmissionNetwork,
  command?: UrdfTransmissionNetworkCommand
): number[] | undefined {
  const c = compileNetwork(network);
  const joints = network.joints.map((name) => networkJoint(robot, name).joint);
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

  for (const [i, { bodyA, bodyB }] of joints.entries())
    if (!isBodyEnabled(robot.world, bodyA) || !isBodyEnabled(robot.world, bodyB))
      throw new RangeError(`disabled transmission joint '${network.joints[i]}'`);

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
    // Bound of the rounding error in a sum of products. A larger residual is a real effort.
    const rounding = 8 * c.m * Number.EPSILON;
    for (let i = 0; i < c.n; i++) {
      const eff = mapped[i]!.effort;
      const jointLimit = Math.min(
        jointCaps?.[i] ?? Infinity,
        robot.ratings.get(network.joints[i]!)?.effort ?? Infinity
      );
      // Opposing actuators can leave rounding noise in place of zero. It must not saturate a
      // cap. Only the terms of this joint set the scale: another channel can be far larger.
      // Scale each term first, because the plain sum of the magnitudes can overflow.
      const noise = c.r.reduce(
        (sum, row, k) => sum + rounding * Math.abs(row[i]! * requested[k]!),
        0
      );
      if (Math.abs(eff) > noise) effortScale = Math.min(effortScale, jointLimit / Math.abs(eff));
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
  // Derive the result first. An overflow must reject the command before it changes the world.
  const accepted =
    mode === 'effort'
      ? requested.map((x) => x * effortScale)
      : transmissionNetworkToActuators(
          network,
          staged.map((p, i) => ({ position: c.offsets[i]!, speed: p.output!, effort: 0 }))
        ).map((s) => s.speed);
  for (const p of staged) p.install();
  loads.commit();
  return accepted;
}
