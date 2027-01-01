/** A single Box2D or Box3D contact discovery interval with several internal sweeps. */
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import type {
  CachedImpulse,
  BodyHandle,
  JointHandle,
  ContactManifold,
  World,
} from '@danielsimonjr/physjs-core';
import { bodyPose, directionToLocal, pointToWorld } from '../collision/pose';
import { add, dot, sub, type Vec } from '../collision/vector';
import { framedResponse, boxSubsteps, isOrdered, pendingTorque } from '../dynamics/box-settings';
import type { BoxDriveData } from '../dynamics/box-planar';
import { currentBoxInertia } from '../box-inertia';
import { updateSleep } from '../dynamics/sleep';
import { jointLinks } from '../joints/rows';
import {
  normalizedRotation,
  cachedConstraintInertia,
  retainedContactAnchor,
  retainedContactPatch,
  type ContactMaterial,
  type SolverBatch,
  type StepHooks,
  type SolvedContact,
  type StepProfile,
} from '../dynamics/solver';
import { requireSlot } from './handles';
import { targetsAt } from './island-step';
import { startTargets } from './targets';
import {
  queueContactReports,
  queueJointThresholdEvents,
  type JointThresholdSample,
} from './events';

type JointThresholdMeta = {
  readonly bodyA: BodyHandle;
  readonly bodyB: BodyHandle;
  readonly forceThreshold?: number;
  readonly torqueThreshold?: number;
};

type Graph = NonNullable<World['solver']['box2D']>;
type Anchor = {
  travel: number;
  readonly initialGap: number;
  previous?: CachedImpulse;
  persisted?: boolean;
  readonly contact: ContactManifold;
  readonly position: readonly [number, number, number];
  readonly arms: { a: Vec; b: Vec };
  readonly localA: Vec;
  readonly localB: Vec;
  readonly approachSpeed: number;
  readonly normal: { impulse: number };
};

function speed(world: World, handle: BodyHandle, r: Vec, n: Vec) {
  const i = 3 * requireSlot(world.bodies, handle);
  const { linearVelocity: v, angularVelocity: w } = world.bodies.fields;
  const x = v[i]! - w[i + 2]! * r[1]!,
    y = v[i + 1]! + w[i + 2]! * r[0]!;
  if (world.dims === 2) return n[0]! * x + n[1]! * y;
  return (
    n[0]! * (x + w[i + 1]! * r[2]!) +
    n[1]! * (y - w[i]! * r[2]!) +
    n[2]! * (v[i + 2]! + w[i]! * r[1]! - w[i + 1]! * r[0]!)
  );
}

/** All per-pass mutations stay on the private trial world. The caller can
 * run the same row batches locally or dispatch independent islands. */
export class BoxFrame {
  readonly spatial: boolean;
  private readonly tensors = new Map<BodyHandle, readonly number[]>();
  readonly count: number;
  readonly h: number;
  index = 0;
  private readonly force: Float64Array;
  private readonly torque: Float64Array;
  private readonly initial?: World;
  private readonly startTime: number;
  private readonly step: number;
  private readonly history: NonNullable<Graph['history']> = new Map();
  private readonly fallbackHistory = new Map<
    JointHandle,
    { substep: number; force: number; torque: number }[]
  >();
  private readonly thresholdMeta = new Map<JointHandle, JointThresholdMeta>();
  private readonly results: SolvedContact[] = [];
  private summary?: StepProfile;
  readonly drives = new Map<JointHandle, BoxDriveData>();
  readonly anchors = new Map<Vec, Anchor>();
  constructor(
    private readonly world: World,
    private readonly dt: number,
    private readonly hooks: StepHooks,
    contacts: ContactManifold[],
    overrides: ReadonlyMap<ContactManifold, ContactMaterial>
  ) {
    this.spatial = world.dims === 3;
    this.count = boxSubsteps(hooks.contactResponse);
    this.h = dt / this.count;
    if (!(this.h > 0 && Number.isFinite(1 / this.h)))
      throw new RangeError('invalid Box substep duration');
    this.startTime = world.time;
    this.step = world.steps + 1;
    this.force = world.bodies.fields.force.slice();
    this.torque = world.bodies.fields.torque.slice();
    if (world.targets?.size) {
      this.initial = structuredClone(world);
      // A target has a prescribed approach speed before the first pass.
      // Compute it on the private pose copy so interpolation starts at t=0.
      if (this.spatial) startTargets(this.initial, dt);
    }
    if (this.spatial && isOrdered(hooks.contactResponse))
      for (const j of world.joints.byHandle.values())
        for (const h of [j.bodyA, j.bodyB])
          if (!world.bodies.disabled?.has(h) && !this.tensors.has(h))
            this.tensors.set(
              h,
              hooks[cachedConstraintInertia]?.get(h) ?? currentBoxInertia(world, h)
            );
    const velocities = this.initial ?? world;
    if (world.solver.options?.warmStart === false) world.solver.cache.clear();
    for (const original of contacts) {
      const material = overrides.get(original);
      const retained = material?.[retainedContactAnchor];
      const patch = material?.[retainedContactPatch];
      if (patch === false) continue;
      const m = patch?.contact ?? original;
      const { bodyA, bodyB, normal } = m;
      if (this.spatial)
        for (const handle of [bodyA, bodyB]) {
          if (!this.tensors.has(handle))
            this.tensors.set(
              handle,
              hooks[cachedConstraintInertia]?.get(handle) ?? currentBoxInertia(world, handle)
            );
        }
      const a = bodyPose(world, bodyA),
        b = bodyPose(world, bodyB);
      // The patch solve is ordered by footprint, but reports and events
      // need one contiguous group per triangle with its own point count.
      const held = new Map<Vec, Anchor>();
      for (const [index, { position }] of m.points.entries()) {
        const contact = patch?.sources[index] ?? m;
        const old = patch?.moving ? patch.recycled?.[index] : undefined;
        const arms =
          retained ??
          (old
            ? {
                a: quaternionRotate([...old.meshAnchor!.rotationA], [...old.localA!]),
                b: quaternionRotate([...old.meshAnchor!.rotationB], [...old.localB!]),
              }
            : { a: sub(position, a.position), b: sub(position, b.position) });
        // Recycled arms need not coincide at the new frame boundary.
        // The incoming depth already includes that previous travel.
        const initialGap =
          retained || old ? dot(sub(add(b.position, arms.b), add(a.position, arms.a)), normal) : 0;
        held.set(position, {
          travel: 0,
          initialGap,
          contact,
          position,
          arms,
          localA: directionToLocal(a, arms.a),
          localB: directionToLocal(b, arms.b),
          approachSpeed: Math.max(
            0,
            speed(velocities, bodyA, arms.a, normal) - speed(velocities, bodyB, arms.b, normal)
          ),
          normal: { impulse: 0 },
        });
      }
      for (const source of patch ? new Set(patch.sources) : [original])
        for (const { position } of source.points) this.anchors.set(position, held.get(position)!);
    }
  }

  // For each substep the moment arms and normal stay fixed. Re-evaluate
  // the signed separation using both transformed local witnesses.
  travel(anchor: Anchor) {
    const { bodyA, bodyB, normal } = anchor.contact;
    const a = pointToWorld(bodyPose(this.world, bodyA), anchor.localA);
    const b = pointToWorld(bodyPose(this.world, bodyB), anchor.localB);
    return dot(sub(b, a), normal) - anchor.initialGap;
  }

  begin(i: number): StepHooks {
    const { world, hooks } = this;
    this.index = i;
    if (i) for (const p of this.anchors.values()) p.travel = this.travel(p);
    world.bodies.fields.force.set(this.force);
    world.bodies.fields.torque.set(this.torque);
    if (this.initial) targetsAt(this.initial, world, (i + 1) / this.count, this.count);
    const contactResponse = framedResponse(hooks.contactResponse!, this);
    // A mass edit can leave the previous world tensor active through
    // the frame. Apply its torque increment once per restored load.
    contactResponse[pendingTorque]?.(world, this.h);
    return {
      ...hooks,
      contactResponse,
      ...(this.spatial && { [cachedConstraintInertia]: this.tensors }),
      [normalizedRotation]: hooks[normalizedRotation] ?? {
        maxSpeed: Math.PI / (4 * this.dt),
        fastRotation: new Set(),
      },
      ...(hooks.postSolve && {
        postSolve: (point: SolvedContact) =>
          this.results.push({ ...point, substep: { offset: i * this.h, dt: this.h } }),
      }),
      ...(hooks.profile && {
        profile: (p: StepProfile) => {
          const first = this.summary;
          this.summary = !first
            ? p
            : {
                ...first,
                rows: first.rows + p.rows,
                solvedPoints: first.solvedPoints + p.solvedPoints,
                persistedPoints: first.persistedPoints + p.persistedPoints,
                jobs: first.jobs + p.jobs,
                preparationMs: first.preparationMs + p.preparationMs,
                solveMs: first.solveMs + p.solveMs,
                integrationMs: first.integrationMs + p.integrationMs,
              };
        },
      }),
    };
  }

  record(
    points: SolverBatch['points'],
    fallbackSamples: readonly JointThresholdSample[] = [],
    thresholdMeta?: ReadonlyMap<JointHandle, JointThresholdMeta>
  ) {
    for (const p of points) {
      const anchor = this.anchors.get(p.position)!;
      anchor.normal.impulse += p.normal.impulse;
      if (this.spatial && !this.index) anchor.persisted = p.persisted;
    }
    if (this.spatial) {
      // The selected anchors are held for the entire frame. Carry only
      // this pass's impulses, even when inter-frame warm starting is off.
      for (const entries of this.world.solver.cache.values())
        for (const entry of entries) this.anchors.get(entry.position)!.previous = entry;
    }
    if (thresholdMeta) {
      for (const [joint, meta] of thresholdMeta) this.thresholdMeta.set(joint, meta);
    }
    const graph = this.spatial ? this.world.solver.box3D : this.world.solver.box2D;
    for (const s of fallbackSamples) {
      if (graph?.joints.has(s.joint)) continue;
      const loads = this.fallbackHistory.get(s.joint) ?? [];
      loads.push({ substep: this.index + 1, force: s.force, torque: s.torque });
      this.fallbackHistory.set(s.joint, loads);
    }
    if (!graph) return;
    for (const [joint, { force, torque, nativeTorque }] of graph.joints) {
      const loads = this.history.get(joint) ?? [];
      loads.push({
        substep: this.index + 1,
        force,
        torque,
        ...(nativeTorque !== undefined && { nativeTorque }),
      });
      this.history.set(joint, loads);
    }
  }

  finish() {
    const { world, dt, hooks } = this;
    world.time = this.startTime + dt;
    world.steps = this.step;
    if (this.spatial && world.solver.box3D)
      world.solver.box3D = { ...world.solver.box3D, step: this.step, history: this.history };
    if (!this.spatial)
      world.solver.box2D = { ...world.solver.box2D!, step: this.step, history: this.history };
    if (world.solver.options?.warmStart === false) world.solver.cache.clear();
    queueContactReports(world, [...this.anchors.values()], dt);
    if (this.thresholdMeta.size) {
      const samples: JointThresholdSample[] = [];
      for (const [joint, meta] of this.thresholdMeta) {
        const loads = this.history.get(joint) ?? this.fallbackHistory.get(joint);
        if (!loads) continue;
        const trigger = loads.find(
          (load) =>
            (meta.forceThreshold !== undefined && load.force >= meta.forceThreshold) ||
            (meta.torqueThreshold !== undefined && load.torque >= meta.torqueThreshold)
        );
        if (trigger) {
          samples.push({
            joint,
            bodyA: meta.bodyA,
            bodyB: meta.bodyB,
            ...(meta.forceThreshold !== undefined && { forceThreshold: meta.forceThreshold }),
            ...(meta.torqueThreshold !== undefined && { torqueThreshold: meta.torqueThreshold }),
            force: trigger.force,
            torque: trigger.torque,
            substep: trigger.substep,
          });
        }
      }
      queueJointThresholdEvents(world, samples);
    }
    updateSleep(world, dt, undefined, [
      ...new Set([...this.anchors.values()].map((a) => a.contact)),
      ...jointLinks(world),
    ]);
    return () => {
      if (hooks.postSolve) for (const point of this.results) hooks.postSolve(point);
      if (this.summary) hooks.profile?.(this.summary);
    };
  }
}
