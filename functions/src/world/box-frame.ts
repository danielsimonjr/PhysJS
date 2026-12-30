/** A single Box2D contact discovery interval with several internal sweeps. */
import type { BodyHandle, JointHandle, ContactManifold, World } from '@danielsimonjr/physjs-core';
import { bodyPose, pointToLocal, pointToWorld } from '../collision/pose';
import { dot, sub, type Vec } from '../collision/vector';
import { framedResponse, planarSubsteps, type PlanarDriveData } from '../dynamics/box-planar';
import { updateSleep } from '../dynamics/sleep';
import {
  normalizedRotation,
  type SolverBatch,
  type StepHooks,
  type SolvedContact,
  type StepProfile,
} from '../dynamics/solver';
import { requireSlot } from './handles';
import { targetsAt } from './island-step';
import { queueContactReports } from './events';

type Graph = NonNullable<World['solver']['box2D']>;
type Anchor = {
  travel: number;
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
  return n[0]! * (v[i]! - w[i + 2]! * r[1]!) + n[1]! * (v[i + 1]! + w[i + 2]! * r[0]!);
}

/** All per-pass mutations stay on the private trial world. The caller can
 * run the same row batches locally or dispatch independent islands. */
export class PlanarFrame {
  readonly count: number;
  readonly h: number;
  index = 0;
  private readonly force: Float64Array;
  private readonly torque: Float64Array;
  private readonly initial?: World;
  private readonly startTime: number;
  private readonly step: number;
  private readonly history: NonNullable<Graph['history']> = new Map();
  private readonly results: SolvedContact[] = [];
  private summary?: StepProfile;
  readonly drives = new Map<JointHandle, PlanarDriveData>();
  readonly anchors = new Map<Vec, Anchor>();
  constructor(
    private readonly world: World,
    private readonly dt: number,
    private readonly hooks: StepHooks,
    contacts: ContactManifold[]
  ) {
    this.count = planarSubsteps(hooks.contactResponse);
    this.h = dt / this.count;
    if (!(this.h > 0 && Number.isFinite(1 / this.h)))
      throw new RangeError('invalid Box2D substep duration');
    this.startTime = world.time;
    this.step = world.steps + 1;
    this.force = world.bodies.fields.force.slice();
    this.torque = world.bodies.fields.torque.slice();
    if (world.targets?.size) this.initial = structuredClone(world);
    if (world.solver.options?.warmStart === false) world.solver.cache.clear();
    for (const contact of contacts) {
      const { bodyA, bodyB, normal } = contact;
      const a = bodyPose(world, bodyA),
        b = bodyPose(world, bodyB);
      for (const { position } of contact.points) {
        const arms = { a: sub(position, a.position), b: sub(position, b.position) };
        this.anchors.set(position, {
          travel: 0,
          contact,
          position,
          arms,
          localA: pointToLocal(a, position),
          localB: pointToLocal(b, position),
          approachSpeed: Math.max(
            0,
            speed(world, bodyA, arms.a, normal) - speed(world, bodyB, arms.b, normal)
          ),
          normal: { impulse: 0 },
        });
      }
    }
  }

  // For each substep the moment arms and normal stay fixed. Re-evaluate
  // the signed separation using both transformed local witnesses.
  travel(anchor: Anchor) {
    const { bodyA, bodyB, normal } = anchor.contact;
    const a = pointToWorld(bodyPose(this.world, bodyA), anchor.localA);
    const b = pointToWorld(bodyPose(this.world, bodyB), anchor.localB);
    return dot(sub(b, a), normal);
  }

  begin(i: number): StepHooks {
    const { world, hooks } = this;
    this.index = i;
    if (i) for (const p of this.anchors.values()) p.travel = this.travel(p);
    world.bodies.fields.force.set(this.force);
    world.bodies.fields.torque.set(this.torque);
    if (this.initial) targetsAt(this.initial, world, (i + 1) / this.count);
    return {
      ...hooks,
      contactResponse: framedResponse(hooks.contactResponse!, this),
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

  record(points: SolverBatch['points']) {
    for (const p of points) {
      const anchor = this.anchors.get(p.position)!;
      anchor.normal.impulse += p.normal.impulse;
    }
    for (const [joint, { force, torque }] of this.world.solver.box2D!.joints) {
      const loads = this.history.get(joint) ?? [];
      loads.push({ substep: this.index + 1, force, torque });
      this.history.set(joint, loads);
    }
  }

  finish() {
    const { world, dt, hooks } = this;
    world.time = this.startTime + dt;
    world.steps = this.step;
    world.solver.box2D = { ...world.solver.box2D!, step: this.step, history: this.history };
    if (world.solver.options?.warmStart === false) world.solver.cache.clear();
    queueContactReports(world, [...this.anchors.values()], dt);
    updateSleep(world, dt);
    return () => {
      if (hooks.postSolve) for (const point of this.results) hooks.postSolve(point);
      if (this.summary) hooks.profile?.(this.summary);
    };
  }
}
