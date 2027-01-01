/** Live Box2D and Box3D mixed constraint scheduling. The graph outlives a step
 * as handle keys, colour numbers, relaxed impulses and reaction samples. */
import {
  BODY_TYPES,
  type BodyHandle,
  type ContactManifold,
  type JointRecord,
  type JointHandle,
  type World,
} from '@danielsimonjr/physjs-core';
import {
  axisPass,
  rememberAxis,
  seedAxis,
  type AxisPass,
  type AxisImpulses,
  type AxisResponse,
} from '../box-axis-impulse';
import {
  drivePass,
  rememberDrive,
  reportAxes,
  reportedTorque,
  replayExtraSpin,
  seedDrive,
  type DrivePass,
  type DriveResponse,
} from '../box-drive-impulse';
import { weldPass, weldComponent, type WeldResponse } from '../joints/weld-pass';
import type { BoxFrame } from '../world/box-frame';
import { validateResponse, type ContactResponse } from './contact-response';
import {
  allocatedContacts,
  responds,
  retainedContactPatch,
  type ContactMaterial,
  type JointResponse,
  type Row,
  type SolverBatch,
  type SolverBody,
  type StepHooks,
} from './solver';
import { overflow, removeSerial } from './box-topology';
import { requireSlot } from '../world/handles';
import { orderedContacts } from '../box-contact-events';
import { boxSubsteps, isPlanar, ordered, type BoxSettings } from './box-settings';

/** Live contact tuning. Joint recovery defaults to 60 Hz and damping ratio 2.
 * Use the step's jointResponse map for individual overrides. */
export type Box2DContactOptions = Partial<Omit<ContactResponse, 'frictionAfterMotion'>> & {
  /** Positive integer solves per detection and reporting interval. Defaults to one. */
  readonly substeps?: number;
  /** Optional linear speed cap applied after each substep, m/s. */
  readonly maxLinearSpeed?: number;
};

/** Select one ordered compression sweep, integration, then ordered relaxation
 * for contacts and the Box2D joint families in a planar world. */
export function box2DContactHooks(world: World, options: Box2DContactOptions = {}): StepHooks {
  if (
    options.maxLinearSpeed !== undefined &&
    !(Number.isFinite(options.maxLinearSpeed) && options.maxLinearSpeed > 0)
  )
    throw new RangeError('invalid maximum linear speed');
  const response: BoxSettings = {
    hertz: options.hertz ?? 30,
    dampingRatio: options.dampingRatio ?? 10,
    maxSpeed: options.maxSpeed ?? 3,
    restitutionIterations: options.restitutionIterations ?? 2,
    propagate: options.propagate ?? false,
    frictionAfterMotion: true,
    [ordered]: options.substeps ?? 1,
  };
  validateResponse(response);
  validatePlanar(world, response);
  return {
    contactResponse: response,
    ...(options.maxLinearSpeed !== undefined && { maxLinearSpeed: options.maxLinearSpeed }),
    [allocatedContacts]: (current) => orderedContacts(current),
  };
}

export function validatePlanar(world: World, response: ContactResponse) {
  if (!isPlanar(response)) return;
  const count = boxSubsteps(response);
  if (!Number.isSafeInteger(count) || count < 1)
    throw new RangeError('invalid Box2D substep count');
  if (
    world.dims !== 2 ||
    !response.frictionAfterMotion ||
    world.solver.options?.frictionModel === 'cone'
  )
    throw new RangeError('Box2D contact ordering needs a 2D sequential friction solver');
  for (const settings of world.solver.bodyOptions?.values() ?? [])
    if (settings.additionalPgsIterations || settings.additionalSolverIterations)
      throw new RangeError('Box2D contact ordering requires one common sweep and step size');
  if (
    world.joints.planetaries?.size ||
    world.joints.clutches?.size ||
    world.joints.torqueConverters?.size ||
    world.joints.shaftEngines?.size ||
    world.joints.shaftGearboxes?.size
  )
    throw new RangeError('Box2D contact ordering does not support shaft couplings');
  for (const j of world.joints.byHandle.values())
    if (
      ![
        'fixed',
        'revolute',
        'distance',
        'prismatic',
        'wheel',
        'motor',
        'mover',
        'pogo',
        'filter',
        'spring',
      ].includes(j.type) ||
      j.mimic
    )
      throw new RangeError('unsupported joint for Box2D contact ordering: ' + j.type);
}

/** Inclusive reaction thresholds in N and N m. */
export interface Box2DJointThreshold {
  readonly forceThreshold?: number;
  readonly torqueThreshold?: number;
}

/** Magnitudes sampled before removing the positional correction. */
export interface Box2DJointEvent {
  readonly step: number;
  /** First qualifying pass, one-based. Present for multi-substep frames. */
  readonly substep?: number;
  readonly joint: JointHandle;
  readonly force: number;
  readonly torque: number;
}

/** Read the most recent ordered step without consuming the reports. Pass a
 * per-joint subscription map, or omit it to see all solved joints. */
export function box2DJointEvents(
  world: World,
  thresholds?: ReadonlyMap<JointHandle, Box2DJointThreshold>
): Box2DJointEvent[] {
  return jointEvents(world, 2, thresholds);
}

/** Inclusive spatial force and torque thresholds in N and N m. */
export type Box3DJointThreshold = Box2DJointThreshold;
/** First qualifying compression load for an ordered spatial frame. */
export type Box3DJointEvent = Box2DJointEvent;

/** Read per-joint loads before relaxation from the most recent ordered Box3D step. */
export function box3DJointEvents(
  world: World,
  thresholds?: ReadonlyMap<JointHandle, Box3DJointThreshold>,
  /** Use Box3D's hinge and parallel bearing magnitudes and spherical
   * stop conventions. Has no effect on applied impulses or physical readback. */
  options: { nativeTorque?: boolean } = {}
): Box3DJointEvent[] {
  if (options.nativeTorque !== undefined && typeof options.nativeTorque !== 'boolean')
    throw new TypeError('expected a boolean native torque setting');
  return jointEvents(world, 3, thresholds, options.nativeTorque);
}

function jointEvents(
  world: World,
  dims: 2 | 3,
  thresholds?: ReadonlyMap<JointHandle, Box2DJointThreshold>,
  native = false
) {
  if (world.dims !== dims)
    throw new RangeError('Box' + dims + 'D joint events require a ' + dims + 'D world');
  for (const entry of thresholds?.values() ?? []) {
    const { forceThreshold: a, torqueThreshold: b } = entry;
    if (
      (a === undefined && b === undefined) ||
      [a, b].some((x) => x !== undefined && (!Number.isFinite(x) || x < 0))
    )
      throw new RangeError('invalid Box' + dims + 'D joint event threshold');
  }
  const state = dims === 3 ? world.solver.box3D : world.solver.box2D;
  if (!state || state.step !== world.steps) return [];
  const events: Box2DJointEvent[] = [];
  const matches = (joint: JointHandle, force: number, torque: number) => {
    const entry = thresholds?.get(joint);
    return (
      !thresholds ||
      force >= (entry?.forceThreshold ?? Infinity) ||
      torque >= (entry?.torqueThreshold ?? Infinity)
    );
  };
  const torqueOf = (p: { torque: number; nativeTorque?: number }) =>
    native ? (p.nativeTorque ?? p.torque) : p.torque;
  if (state.history) {
    for (const [joint, loads] of state.history) {
      const trigger = loads.find((load) => matches(joint, load.force, torqueOf(load)));
      if (trigger)
        events.push({
          step: state.step,
          joint,
          substep: trigger.substep,
          force: trigger.force,
          torque: torqueOf(trigger),
        });
    }
  } else
    for (const [joint, load] of state.joints) {
      const { force } = load,
        torque = torqueOf(load);
      if (matches(joint, force, torque)) events.push({ step: state.step, joint, force, torque });
    }
  return events.sort((a, b) => a.joint - b.joint);
}

type State = NonNullable<World['solver']['box3D']>;
export const orderedJoint = Symbol('ordered joint pass');
export type OrderedResponse = JointResponse & { readonly [orderedJoint]?: OrderedGraph };
type JointRow = Row & {
  readonly component?: string;
  readonly bearingAxis?: true;
  readonly coneStop?: true;
};
type JointBlock = {
  readonly handle: JointHandle;
  readonly key: string;
  readonly rebuild: (a: SolverBody, b: SolverBody) => Row[];
  readonly drive?: DrivePass;
  readonly axis?: AxisPass;
  readonly weld?: NonNullable<WeldResponse[typeof weldPass]>;
};
/** Geometry held fixed through the substeps of a single ordered frame. */
export type BoxDriveData = {
  reportAxes?: ReturnType<typeof reportAxes>;
  swingAxis?: number[];
  twistAxis?: number[];
  motorMass?: NonNullable<Row['planarBlock']>;
  retainedDistance?: AxisImpulses;
  pogoAxis?: number[];
  pogoMass?: number;
};
// The event compares compression impulses on the original outer-frame
// axes, even after earlier substeps have changed both body orientations.
function sphericalEvent(joint: JointRecord, rows: JointRow[], prepared: BoxDriveData) {
  const { a, b } = rows[0]!;
  const axes = (prepared.reportAxes ??= reportAxes(joint, a.rotation, b.rotation));
  const drive = [0, 0, 0];
  let twist = 0,
    swing = 0;
  for (const row of rows) {
    if (row.linear.some(Boolean)) continue;
    if (row.coneStop) swing = -row.impulse;
    else if (!row.component && (row.upper === 0 || row.lower === 0)) twist += row.impulse;
    else for (let i = 0; i < 3; i++) drive[i] = drive[i]! + row.angularB[i]! * row.impulse;
  }
  return Math.hypot(...reportedTorque(axes, drive, twist, swing));
}
interface Group {
  readonly passive?: { handle: JointHandle; a: { slot: number }; b: { slot: number } };
  /** Endpoints of a contact discovered in a frame with no velocity rows. */
  readonly detected?: { a: { slot: number }; b: { slot: number } };
  readonly key: string;
  readonly rows: JointRow[];
  readonly joint?: JointBlock;
  readonly start: number;
  color: number;
}
const dynamicLimit = 20;
function dynamicSlot(world: World, slot: number) {
  return BODY_TYPES[world.bodies.typeIndex[slot]!]!.dynamic;
}
function moved(world: World, body: SolverBody): SolverBody {
  const { rotation, position } = world.bodies.fields;
  const i = body.slot;
  return {
    ...body,
    position: Array.from(position.subarray(3 * i, 3 * i + 3)),
    rotation: Array.from(rotation.subarray(4 * i, 4 * i + 4)),
  };
}

/** A contact can leave the solver and return while its broadphase pair
 * remains allocated. Native collision finalization visits changed slots
 * in ascending order, swapping removals with the tail as it goes. */
function serialOrder(previous: State | undefined, state: State) {
  const held = previous?.overflowContacts;
  const current = state.overflowContacts;
  if (!current?.length) return;
  const order = held ? [...held] : [];
  const active = new Set(current);
  const changes = new Map<string, { entering: boolean; slot: number }>();
  for (const key of order)
    if (!active.delete(key)) changes.set(key, { entering: false, slot: Infinity });
  for (const key of active) changes.set(key, { entering: true, slot: Infinity });
  if (changes.size > 1) {
    const mark = (graph: State | undefined, entering: boolean) => {
      if (!graph?.allocated) return;
      for (const p of graph.allocated.pairs) {
        if (p.slot === undefined) continue;
        const change = changes.get('c' + p.colliderA + ',' + p.colliderB);
        if (change?.entering === entering) change.slot = p.slot;
      }
    };
    mark(previous, false);
    mark(state, true);
  }
  for (const [key, change] of [...changes].sort((a, b) => a[1].slot - b[1].slot)) {
    if (change.entering) order.push(key);
    else removeSerial(order, key);
  }
  state.overflowContacts = order;
  return new Map(order.map((key, i) => [key, i - order.length]));
}

/** One colour per whole joint or contact manifold. Reserve surviving graph
 * entries first so losing a neighbour cannot reorder an existing mechanism. */
export class OrderedGraph {
  private readonly groups: Group[] = [];
  private readonly previous: State | undefined;
  private readonly state: State;
  readonly responses = new Map<JointHandle, OrderedResponse>();
  readonly contactOrder: number[] = [];
  constructor(
    private readonly world: World,
    private readonly dt: number,
    private readonly tuning?: StepHooks['jointResponse'],
    private readonly frame?: BoxFrame
  ) {
    const old = world.dims === 3 ? world.solver.box3D : world.solver.box2D;
    this.previous = old?.step === world.steps ? old : undefined;
    this.state = { step: world.steps + 1, colors: new Map(), joints: new Map() };
    if (this.previous?.attachments?.size) this.state.attachments = this.previous.attachments;
    for (const [h, j] of world.joints.byHandle) {
      const explicit = tuning?.get(h);
      const hertz = explicit?.hertz ?? j.constraintHertz ?? 60;
      const dampingRatio = explicit?.dampingRatio ?? j.constraintDampingRatio ?? 2;
      this.responses.set(h, { hertz, dampingRatio, [orderedJoint]: this });
    }
  }

  /** Allocate the same colours and serial slots as a positive step without
   * creating rows or sampling loads. A following solve can reuse its joints. */
  static refresh(
    world: World,
    contacts: readonly ContactManifold[],
    overrides: ReadonlyMap<ContactManifold, ContactMaterial>,
    allocated: State['allocated']
  ) {
    const graph = new OrderedGraph(world, 0);
    const endpoints = ({ bodyA, bodyB }: { bodyA: BodyHandle; bodyB: BodyHandle }) => {
      if (world.bodies.disabled?.has(bodyA) || world.bodies.disabled?.has(bodyB)) return;
      const a = requireSlot(world.bodies, bodyA);
      const b = requireSlot(world.bodies, bodyB);
      if (!responds(world, a) && !responds(world, b)) return;
      return { a: { slot: a }, b: { slot: b } };
    };
    for (const [handle, joint] of world.joints.byHandle) {
      if (joint.enabled === false) continue;
      const pair = endpoints(joint);
      if (!pair) continue;
      graph.groups.push({
        key: 'j' + handle,
        passive: { handle, ...pair },
        rows: [],
        start: 0,
        color: -1,
      });
      const old = graph.previous?.joints.get(handle);
      if (old) graph.state.joints.set(handle, old);
    }
    for (const contact of contacts) {
      const patch = overrides.get(contact)?.[retainedContactPatch];
      if (patch === false) continue;
      const detected = endpoints(contact);
      if (!detected) continue;
      const { colliderA: a, colliderB: b } = patch?.contact ?? contact;
      const key = patch?.graphKey ?? 'c' + a + ',' + b;
      if (key.startsWith('mesh:')) (graph.state.meshPairs ??= new Map()).set(key, [a, b]);
      graph.groups.push({ key, detected, rows: [], start: 0, color: -1 });
    }
    graph.prepare([], [], allocated);
    const state: State = {
      ...graph.state,
      step: world.steps,
      history: new Map(),
      ...(graph.previous?.footprints && { footprints: graph.previous.footprints }),
      ...(graph.previous?.discovery && { discovery: graph.previous.discovery }),
    };
    if (world.dims === 3) world.solver.box3D = state;
    else world.solver.box2D = state;
  }

  distanceData(handle: JointHandle): BoxDriveData | undefined {
    const tuning: AxisResponse | undefined = this.tuning?.get(handle);
    const pass = tuning?.[axisPass];
    if (!pass?.retainDistance) return;
    const prior = pass.previous();
    if (!prior) return;
    if (!this.frame?.index && this.world.solver.options?.warmStart === false) return;
    return { retainedDistance: prior };
  }

  driveData(handle: JointHandle): BoxDriveData {
    if (!this.frame) return {};
    const data = this.frame.drives.get(handle) ?? {};
    this.frame.drives.set(handle, data);
    return data;
  }

  // Filters and drives without active axes still reserve a colour and
  // can trigger a zero threshold. No velocity row or impulse is needed.
  addPassive(handle: JointHandle, a: SolverBody, b: SolverBody) {
    // Removing the last active distance row or cold-starting a dormant
    // link leaves no row for rememberAxis to update at relaxation.
    if (this.world.dims === 2 && this.world.joints.byHandle.get(handle)?.type === 'distance') {
      const tuning: AxisResponse | undefined = this.tuning?.get(handle);
      tuning?.[axisPass]?.remember?.({ guide: [], spring: 0, motor: 0, lower: 0, upper: 0 });
    }
    this.groups.push({
      key: 'j' + handle,
      passive: { handle, a, b },
      rows: [],
      start: 0,
      color: -1,
    });
  }

  addJoint(
    handle: JointHandle,
    joint: JointRecord,
    rows: JointRow[],
    gain: number,
    rebuild: JointBlock['rebuild']
  ) {
    if (!rows.length) return;
    const first = rows[0]!;
    const identity = (b: SolverBody) => [
      b.inverseMass,
      b.inverseInertia,
      b.locked,
      b.angularLocked,
    ];
    // Reuse only a compatible set of axes. The pose and changing drive
    // speeds are deliberately absent from this local geometry signature.
    const key = JSON.stringify([
      joint.type,
      joint.bodyA,
      joint.bodyB,
      joint.localAnchorA,
      joint.localAnchorB,
      joint.reference,
      ...(this.world.dims === 3 ? [joint.localAxisA, joint.localAxisB, joint.axle] : []),
      joint.restLength,
      joint.limits,
      identity(first.a),
      identity(first.b),
      rows.map((r) => [r.component, r.lower !== undefined, r.upper !== undefined]),
    ]);
    // Body disable/enable clears the joint reaction even when both edits
    // occur between steps. Never warm start that reconnected joint.
    const previous = joint.reaction && this.previous?.joints.get(handle);
    const warm = !!this.frame?.index || this.world.solver.options?.warmStart !== false;
    // Native snapshots retain a six-component world-axis weld wrench,
    // while the graph keeps the compact row order of the active axes.
    const tuning: (WeldResponse & AxisResponse & DriveResponse) | undefined =
      this.tuning?.get(handle);
    const weld = joint.type === 'fixed' ? tuning?.[weldPass] : undefined;
    const axis = tuning?.[axisPass];
    const drive = tuning?.[drivePass];
    const restored =
      warm && joint.reaction
        ? axis
          ? seedAxis(axis, joint, rows)
          : drive
            ? seedDrive(drive, joint, rows)
            : undefined
        : undefined;
    const carry = warm && previous?.key === key ? previous.impulses : undefined;
    for (const [i, row] of rows.entries()) {
      // Motors and explicit springs already have their own bounds or softness.
      // A speculative stop can reach the limit in exactly one step.
      // A predicted spatial slide can end exactly on its stop. Subtracting
      // the two world anchors may round through zero. Keep that boundary
      // hard within the same frame. At the start of a recorded step
      // the native slider and wheel use recovery at equality and beyond.
      const onSlideStop =
        this.world.dims === 3 &&
        ((!axis && !drive?.nativeWheel) || !!this.frame?.index) &&
        (joint.type === 'prismatic' || joint.type === 'wheel') &&
        row.linear.some(Boolean) &&
        (row.lower === 0 || row.upper === 0) &&
        Math.abs(row.target * this.dt) <=
          8 *
            Number.EPSILON *
            Math.max(1, Math.hypot(...row.a.position), Math.hypot(...row.b.position));
      const speculative =
        onSlideStop || (row.lower === 0 && row.target < 0) || (row.upper === 0 && row.target > 0);
      row.planar = {
        order: 0,
        ...(!row.component &&
          !speculative &&
          (this.world.dims === 2 || row.softness === undefined) && { gain }),
      };
      if (!warm) row.impulse = 0;
      const impulse =
        restored?.[i] ??
        carry?.[i] ??
        (warm && joint.reaction && weld?.previous ? weld.previous[weldComponent(row)] : undefined);
      // A native axis warms with its full previous impulse even when
      // the pass duration changes. Its first projection applies the new
      // spring and motor caps to the accumulated impulse before motion.
      if (impulse !== undefined && Number.isFinite(impulse) && row.mass)
        row.impulse = restored
          ? impulse
          : Math.max(row.lower ?? -Infinity, Math.min(row.upper ?? Infinity, impulse));
    }
    if (this.world.dims === 3 && carry && !restored)
      for (const [i, r] of rows.entries()) {
        const limit = r.blockDrive?.limit ?? r.planarDrive?.limit;
        if (limit === undefined || !Number.isFinite(limit)) continue;
        const block = rows.slice(i, i + (r.blockDrive ? 3 : 2));
        const size = Math.hypot(...block.map((p) => p.impulse));
        if (size > limit) for (const axis of block) axis.impulse *= limit / size;
      }
    this.groups.push({
      key: 'j' + handle,
      rows,
      joint: {
        handle,
        key,
        rebuild,
        ...(drive && { drive }),
        ...(axis && { axis }),
        ...(weld && { weld }),
      },
      start: 0,
      color: -1,
    });
  }

  prepare(
    points: SolverBatch['points'],
    patches: readonly { start: number; rows: SolverBatch['points']; graphKey?: string }[],
    allocated?: State['allocated']
  ) {
    if (allocated) this.state.allocated = allocated;
    let next = 0;
    for (let start = 0; start < points.length;) {
      const { contact } = points[start]!;
      const patch = patches[next];
      const held = patch?.start === start ? patch : undefined;
      let end = start + 1;
      if (held) {
        end = start + held.rows.length;
        next++;
      } else while (end < points.length && points[end]!.contact === contact) end++;
      if (held?.graphKey?.startsWith('mesh:'))
        (this.state.meshPairs ??= new Map()).set(held.graphKey, [
          contact.colliderA,
          contact.colliderB,
        ]);
      this.groups.push({
        key: held?.graphKey ?? 'c' + contact.colliderA + ',' + contact.colliderB,
        rows: points.slice(start, end).map((p) => p.normal),
        start,
        color: -1,
      });
      start = end;
    }
    const occupied = new Map<number, number>();
    const assign = (group: Group, restore: boolean) => {
      // A single native mesh contact can span several normal clusters.
      // All of them occupy the same graph entry.
      const shared = this.state.colors.get(group.key);
      if (shared !== undefined) {
        group.color = shared;
        return;
      }
      const { a, b } = group.passive ?? group.detected ?? group.rows[0]!;
      const slots = [a.slot, b.slot].filter((i) => dynamicSlot(this.world, i));
      const used = slots.reduce((mask, i) => mask | (occupied.get(i) ?? 0), 0);
      const dynamic = slots.length === 2;
      let color = overflow;
      if (restore) {
        const old = this.previous?.colors.get(group.key);
        if (
          old === undefined ||
          !Number.isInteger(old) ||
          old < 0 ||
          old > overflow ||
          (old !== overflow && (used & (1 << old) || (dynamic ? old >= dynamicLimit : old === 0)))
        )
          return;
        color = old;
      } else {
        for (
          let i = dynamic ? 0 : overflow - 1;
          dynamic ? i < dynamicLimit : i > 0;
          i += dynamic ? 1 : -1
        )
          if (!(used & (1 << i))) {
            color = i;
            break;
          }
      }
      group.color = color;
      for (const slot of slots) occupied.set(slot, (occupied.get(slot) ?? 0) | (1 << color));
      this.state.colors.set(group.key, color);
      if (color === overflow) {
        const handle = group.joint?.handle ?? group.passive?.handle;
        if (handle !== undefined) (this.state.overflowJoints ??= []).push(handle);
        else (this.state.overflowContacts ??= []).push(group.key);
      }
    };
    if (this.previous) for (const g of this.groups) assign(g, true);
    const inserted = this.previous?.insertions;
    if (inserted?.length) {
      const fresh = new Map(this.groups.filter((g) => g.color < 0).map((g) => [g.key, g]));
      // Several disable/enable cycles between steps leave the last
      // insertion of each joint in the active graph.
      const last = new Set([...inserted].reverse());
      for (const handle of [...last].reverse()) {
        const group = fresh.get('j' + handle);
        if (group) assign(group, false);
      }
    }
    // New manifolds compete for the last regular colours in ascending
    // slot order, even when the fresh pairs were discovered in reverse.
    const incoming: Group[] = [];
    for (const g of this.groups)
      if (g.color < 0) {
        if (g.joint || g.passive) assign(g, false);
        else incoming.push(g);
      }
    if (incoming.length > 1 && allocated) {
      const slots = new Map<string, number>();
      for (const p of allocated.pairs)
        if (p.slot !== undefined) slots.set('c' + p.colliderA + ',' + p.colliderB, p.slot);
      const rank = (g: Group) => slots.get(g.key) ?? Infinity;
      incoming.sort((a, b) => rank(a) - rank(b));
    }
    for (const g of incoming) assign(g, false);
    // Overflow executes serially, joints before contacts. A prior
    // swap-removal may have changed the order of surviving constraints.
    const contacts = serialOrder(this.previous, this.state);
    const contactCount = contacts?.size ?? 0;
    const serial = this.state.overflowJoints;
    const rank = new Map<JointHandle, number>();
    if (serial) {
      const pending = new Set(serial);
      const held = this.previous?.overflowJoints?.filter((h) => pending.delete(h)) ?? [];
      const next = (this.state.overflowJoints = [...held, ...pending]);
      next.forEach((h, i) => rank.set(h, i - next.length - contactCount));
    }
    const priority = (g: Group) => {
      if (g.color !== overflow) return g.color;
      const h = g.joint?.handle ?? g.passive?.handle;
      return h === undefined ? contacts!.get(g.key)! : rank.get(h)!;
    };
    this.groups.sort((a, b) => priority(a) - priority(b));
    for (const [order, g] of this.groups.entries()) {
      if (g.joint?.drive?.extraSpin)
        replayExtraSpin(g.joint.drive, g.rows, (this.frame?.index ?? 0) + 1);
      for (const [i, row] of g.rows.entries()) {
        if (g.joint) row.planar!.order = order;
        else {
          row.planar = { order, normal: true };
          // Box3D uses the scalar mesh path for graph overflow.
          if (
            (row.a.contactLocks || row.b.contactLocks) &&
            i + 1 === g.rows.length &&
            g.color !== overflow &&
            !g.key.startsWith('mesh:')
          )
            row.planar.scatter = true;
          this.contactOrder.push(g.start + i);
        }
      }
    }
  }

  relax(
    normal: (index: number) => void,
    friction: (start: number, end: number) => void,
    solve: (rows: Row[]) => void
  ) {
    for (const { rows, start, joint, passive } of this.groups) {
      if (passive) {
        this.state.joints.set(passive.handle, {
          key: 'passive',
          impulses: [],
          force: 0,
          torque: 0,
        });
        continue;
      }
      if (!joint) {
        for (let k = start; k < start + rows.length; k++) normal(k);
        friction(start, start + rows.length);
        continue;
      }
      let x = 0,
        y = 0,
        z = 0,
        tx = 0,
        ty = 0,
        tz = 0;
      const record = this.world.joints.byHandle.get(joint.handle);
      const kind = record?.type;
      let bearing = 0,
        axial = 0,
        hasBearing = false;
      for (const row of rows) {
        if (kind === 'prismatic' && row.component === 'spring') continue;
        x += row.linear[0]! * row.impulse;
        y += row.linear[1]! * row.impulse;
        z += row.linear[2]! * row.impulse;
        // Both Box schedules exclude the revolute spring. Spatial wheel
        // events measure only the spin motor in the torque channel.
        if ((kind === 'revolute' || kind === 'hinge') && row.component === 'spring') continue;
        if (this.world.dims === 3 && kind === 'wheel' && row.component !== 'motor') continue;
        if (!row.linear[0] && !row.linear[1] && !row.linear[2]) {
          if (row.bearingAxis) {
            bearing = Math.hypot(bearing, row.impulse);
            hasBearing = true;
          } else axial += row.impulse;
          tx += row.angularB[0]! * row.impulse;
          ty += row.angularB[1]! * row.impulse;
          tz += row.angularB[2]! * row.impulse;
        }
      }
      const nativeImpulse = hasBearing
        ? Math.hypot(bearing, axial)
        : record?.type === 'spherical' &&
            (record.twistLimits || record.coneAngle !== undefined) &&
            !record.axisControls &&
            record.coneAngle !== 0
          ? sphericalEvent(record, rows, this.driveData(joint.handle))
          : undefined;
      // Force thresholds see the biased impulse. Readback and the next
      // warm start use the final relaxed impulse instead.
      const { a, b } = rows[0]!;
      const next = joint.rebuild(moved(this.world, a), moved(this.world, b));
      for (const [i, r] of next.entries()) r.impulse = rows[i]?.impulse ?? 0;
      solve(next);
      for (const [i, r] of rows.entries()) r.impulse = next[i]?.impulse ?? 0;
      if (joint.drive && record) rememberDrive(joint.drive, record, next);
      if (joint.axis && record) rememberAxis(this.world.dims, joint.axis, record, next);
      if (joint.weld?.remember) {
        const impulse = [0, 0, 0, 0, 0, 0];
        for (const row of next) impulse[weldComponent(row)] = row.impulse;
        joint.weld.remember(impulse);
      }
      this.state.joints.set(joint.handle, {
        key: joint.key,
        ...(nativeImpulse !== undefined && { nativeTorque: nativeImpulse / this.dt }),
        impulses: rows.map((r) => r.impulse),
        force: (this.world.dims === 3 ? Math.hypot(x, y, z) : Math.hypot(x, y)) / this.dt,
        torque: (this.world.dims === 3 ? Math.hypot(tx, ty, tz) : Math.abs(tz)) / this.dt,
      });
    }
    if (this.world.dims === 3) this.world.solver.box3D = this.state;
    else this.world.solver.box2D = this.state;
  }
}
