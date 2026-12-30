/** Implicit scalar elasticity rows solved alongside world contacts and joints. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { getPosition, getBodyType } from '../world/bodies';
import { requireSlot } from '../world/handles';
import { prepareClusterProxies } from './soft-cluster-proxy';
import { beginStep } from '../world/step';
import { createWasmPhases, type WasmOptions } from '../wasm';
import { softIslands } from './soft-islands';
import { checkSoftIterations } from './soft-iterations';
import { rigidSweeps, type SolverBatch, type StepHooks } from '../dynamics/solver';
import { softSleep, isSoftBodySleeping } from './soft-sleep';
import { wakeBody } from '../dynamics/sleep';
import { length, sub } from '../collision/vector';
import { fields, scalar } from './common';
import { prepareClusterJoints, type SoftClusterJoint } from './soft-cluster-joint';
import { clusterConstraint, type SoftClusterJointReaction } from './soft-cluster-constraint';
import { elasticSweep, type SoftElasticReport } from './soft-elastic';
import { shapeMatches } from './soft-match';
import { foldAngle } from './soft-fold';
import {
  isSoftVolumePreservationEnabled,
  isSoftBodyEnabled,
  type SoftBody,
  type SoftEdge,
} from './soft-body';
import { splitSoftRope, strandSides, type SoftRopeSplit } from './soft-rope-split';
import {
  checkPending,
  ropeLimits,
  getPendingSoftTears,
  setPendingSoftTears,
  type SoftRopeFractureOptions,
} from './soft-pending';
import {
  fractureMinimum,
  tensileBatch,
  tensilePartition,
  openTensileSeam,
  type SoftFractureOptions,
} from './soft-fracture';
import { cellSeams, validateMesh, type SoftCellSplit } from './soft-cell-split';
import { softPieces, tearSoftEdges, type SoftTear } from './soft-cut';
import { simplex, enclosed, softPair } from './soft-volume';

import {
  movingFacets,
  surfaceHits,
  surfaceOptions,
  type SurfaceHit,
  type SoftSurfaceContact,
  type SoftSurfaceContactOptions,
} from './soft-surface';
import { surfaceConstraint, deformableConstraint } from './soft-contact';
import { deformableHits, type DeformableHit, type SoftDeformableContact } from './soft-deformable';
import {
  recoveryHits,
  rigidRecoveryConstraint,
  recoveryConstraint,
  type SoftRecoveryReport,
} from './soft-recovery';
export type {
  SoftRecoveryReport,
  SoftRigidOverlapContact,
  SoftOverlapContact,
  SoftOverlapSide,
} from './soft-recovery';
export type { SoftDeformableContact } from './soft-deformable';
export type {
  SoftSurfaceContact,
  SoftSurfaceContactOptions,
  SoftSurfaceLocation,
  SoftRecoveryOptions,
} from './soft-surface';

/** Controls for a soft body time step. */
export interface SoftStepOptions {
  /** Preserve material when structural links on open strands exceed the threshold. */
  readonly ropeFracture?: SoftRopeFractureOptions;
  /** Open tensile seams on implicit bodies instead of deleting overstretched edges. */
  readonly cellFracture?: SoftFractureOptions;
  /** Live joints to solve with the selected lattices. Independent of surface contacts. */
  readonly clusterJoints?: readonly SoftClusterJoint[];
  /** Couple live segments and triangles to rigid colliders and optionally each other. Off by default. */
  readonly surfaceContacts?: boolean | SoftSurfaceContactOptions;
  /** Number of coupled sweeps, defaults to the world's solver iterations. */
  readonly iterations?: number;
  readonly hooks?: StepHooks;
}

/** Measurements returned by the soft body step. */
export interface SoftStepReport {
  /** Successful strand divisions. Indices refer to the strand before each division. */
  ropeSplits?: (SoftRopeSplit & { body: number; edge: number })[];
  /** Accepted seams, in input order, with the index of the initiating element. */
  fractures?: (SoftCellSplit & { body: number; seed: number })[];
  /** Last finite-element solve per participating body, in caller order. */
  elastic?: SoftElasticReport[];
  /** Coupled cluster joint reactions in the same order as the step options. */
  clusterJoints?: SoftClusterJointReaction[];
  /** One record per boundary reaction row, only when surfaceContacts is enabled. */
  surfaceContacts?: SoftSurfaceContact[];
  /** Deformable pairs, including self contact. Only when surfaceContacts.deformable is enabled. */
  deformableContacts?: SoftDeformableContact[];
  /** Initial intersections and correction impulses, if recovery was enabled. */
  recovery?: SoftRecoveryReport;
  /** Largest sweep count among active soft islands, or the base count if none. */
  iterations: number;
  /** Mobile elastic rows, excluding rigid contacts and joints. */
  constraints: number;
  /** Largest tensile strain across the active structural edges before tearing. */
  maxStrain: number;
  /** Body indices refer to the input order. */
  tears: (SoftTear & { body: number })[];
}

interface Particle {
  position: number[];
  velocity: number[] | Float64Array;
  inverse: number;
}

interface Row {
  particles: Particle[];
  gradient: number[][];
  effectiveMass: number;
  target: number;
  strength: number;
  tensionOnly: boolean;
  impulse: number;
  edge?: SoftEdge;
}

// Linearize C(q + h v) at the start of the step. Eliminate the implicit
// spring-damper force to obtain an accumulated-impulse update.
function constraint(
  rows: Row[],
  particles: Particle[],
  gradient: number[][],
  error: number,
  dt: number,
  hertz: number,
  damping: number,
  tensionOnly = false,
  edge?: SoftEdge,
  speedLimit?: number
) {
  if (!hertz) return;
  let inverse = 0;
  for (const [i, g] of gradient.entries())
    for (const v of g) inverse += particles[i]!.inverse * v * v;
  if (!inverse) return;
  const theta = 2 * Math.PI * (dt * hertz);
  if (!theta) return;
  const gain = theta * (theta + 2 * damping);
  const strength = 1 / (1 + 1 / gain);
  let target = -error / (dt * (1 + 2 * (damping / theta)));
  // The scalar spring impulse acts along the volume gradient. Limit only
  // the bias term, preserving the response to incoming velocity.
  if (speedLimit !== undefined) {
    let peak = 0;
    for (const [i, g] of gradient.entries())
      peak = Math.max(peak, particles[i]!.inverse * length(g));
    if (peak > 0) {
      const max = (speedLimit * inverse) / (peak * strength);
      target = Math.min(max, Math.max(-max, target));
    }
  }
  rows.push({
    particles,
    gradient,
    effectiveMass: 1 / inverse,
    target,
    strength,
    tensionOnly,
    impulse: 0,
    ...(edge && { edge }),
  });
}

function sweep(row: Row) {
  const { particles, gradient, target, strength, effectiveMass } = row;
  let speed = 0;
  for (let i = 0; i < particles.length; i++) {
    const v = particles[i]!.velocity,
      g = gradient[i]!;
    for (let j = 0; j < g.length; j++) speed += v[j]! * g[j]!;
  }
  const desired = strength * (row.impulse + effectiveMass * (target - speed));
  const next = row.tensionOnly ? Math.max(0, desired) : desired;
  const delta = next - row.impulse;
  row.impulse = next;
  if (delta === 0) return;
  for (let i = 0; i < particles.length; i++) {
    const { inverse, velocity } = particles[i]!,
      g = gradient[i]!;
    if (!inverse) continue;
    for (let j = 0; j < g.length; j++) velocity[j]! += inverse * delta * g[j]!;
  }
}

// Keep original element IDs for edits and reports. Fracture can reuse the
// body and restart the version counter, but replaces the array of edges.
type Element = SoftEdge | SoftBody['dihedrals'][number] | SoftBody['cells'][number];
const schedules = new WeakMap<SoftBody['edges'], { version: number; elements: Element[] }>();

function schedule(s: SoftBody) {
  const cached = schedules.get(s.edges);
  if (cached?.version === s.topologyVersion) return cached.elements;
  const used = s.particles.map(() => new Set<number>());
  const groups: Element[][] = [];
  function assign(element: Element, indices: readonly number[]) {
    let color = 0;
    // In unified mode a final serial group collects overflows.
    const limit = s.elementOrder === 'colored' ? 128 : Infinity;
    while (color < limit && indices.some((i) => used[i]!.has(color))) color++;
    if (color < limit) for (const index of indices) used[index]!.add(color);
    (groups[color] ??= []).push(element);
  }
  for (const edge of s.edges) if (edge.active) assign(edge, [edge.a, edge.b]);
  if (s.elementOrder === 'colored') {
    for (const cell of s.cells) if (cell.active) assign(cell, cell.nodes);
    for (const fold of s.dihedrals) if (fold.active) assign(fold, fold.nodes);
  }
  const elements = groups.flat();
  if (s.elementOrder !== 'colored') {
    for (const fold of s.dihedrals) if (fold.active) elements.push(fold);
    for (const cell of s.cells) if (cell.active) elements.push(cell);
  }
  schedules.set(s.edges, { version: s.topologyVersion, elements });
  return elements;
}
type InitialLoad = { length: number; impulse: number };
function assemble(
  s: SoftBody,
  nodes: Particle[],
  dt: number,
  rows: Row[],
  initial: Map<SoftEdge, InitialLoad>
) {
  const m = s.material;
  for (const element of schedule(s)) {
    if ('restAngle' in element) {
      if (!m.bendHertz) continue;
      const hinge = element;
      const local = hinge.nodes.map((i) => nodes[i]!);
      const fold = foldAngle(local.map((n) => n.position));
      if (fold?.gradient)
        constraint(
          rows,
          local,
          fold.gradient,
          fold.value - hinge.restAngle,
          dt,
          m.bendHertz,
          m.dampingRatio
        );
      continue;
    }
    if ('restVolume' in element) {
      if (!m.volumeHertz || s.elasticity) continue;
      const cell = element;
      const local = cell.nodes.map((i) => nodes[i]!);
      const { value, gradient } = simplex(local.map((n) => n.position));
      constraint(rows, local, gradient, value - cell.restVolume, dt, m.volumeHertz, m.dampingRatio);
      continue;
    }
    const edge = element;
    const a = nodes[edge.a]!,
      b = nodes[edge.b]!;
    const d = sub(b.position, a.position),
      l = length(d);
    if ((m.tearSampling === 'rapier' || m.plasticModel === 'rapier') && !edge.bend)
      initial.set(edge, { length: l, impulse: edge.retainedImpulse });
    edge.impulse = 0;
    edge.retainedImpulse = 0;
    if (s.elasticity && !edge.bend) continue;
    const axis = l
      ? d.map((x) => x / l)
      : sub(s.rest[edge.b]!, s.rest[edge.a]!).map((x) => x / edge.originalLength);
    constraint(
      rows,
      [a, b],
      [axis, axis.map((x) => -x)],
      edge.restLength - l,
      dt,
      edge.hertz ?? (edge.bend ? m.bendHertz : m.edgeHertz),
      edge.dampingRatio ?? m.dampingRatio,
      m.tensionOnly,
      edge
    );
  }
  if (m.volumeHertz) {
    if (isSoftVolumePreservationEnabled(s)) {
      // A pressure constraint shared across a seam would transmit load
      // between detached pieces. Build one row per closed component.
      const addVolume = (ids: number[], faces: readonly number[][]) => {
        const local = ids.map((i) => nodes[i]!);
        const { value, gradient } = enclosed(
          local.map((n) => n.position),
          faces
        );
        const target =
          enclosed(
            ids.map((i) => s.rest[i]!),
            faces
          ).value * s.volumeFactor;
        constraint(
          rows,
          local,
          gradient,
          value - target,
          dt,
          m.volumeHertz,
          m.dampingRatio,
          false,
          undefined,
          s.maxVolumeCorrectionSpeed
        );
      };
      if (cellSeams.has(s)) {
        const pieces = softPieces(s);
        const part: number[] = [],
          local: number[] = [];
        for (const [j, piece] of pieces.entries())
          for (const [k, i] of piece.entries()) {
            part[i] = j;
            local[i] = k;
          }
        const faces = pieces.map(() => [] as number[][]);
        for (const f of s.surface) faces[part[f[0]!]!]!.push(f.map((i) => local[i]!));
        for (const [j, piece] of pieces.entries())
          if (faces[j]!.length) addVolume(piece, faces[j]!);
      } else
        addVolume(
          nodes.map((_, i) => i),
          s.surface
        );
    }
  }
}

function relaxEdge(e: SoftEdge, m: SoftBody['material'], dt: number, current: number) {
  if (!m.plasticYield || !m.plasticCreep) return;
  const rest = e.restLength;
  const strain = current / rest - 1;
  if (Math.abs(strain) <= m.plasticYield) return;
  if (strain < 0 ? m.tensionOnly || m.plasticFlow === 'tension' : m.plasticFlow === 'compression')
    return;
  const signedYield = Math.sign(strain) * m.plasticYield;
  const rate = dt * m.plasticCreep;
  // Under compression the yield surface can only be reached for yield < 1.
  const increment =
    m.plasticModel === 'rapier'
      ? (current / (1 + signedYield) - rest) * Math.min(1, rate)
      : (strain - signedYield) * rest * -Math.expm1(-rate);
  const min = e.originalLength * Math.max(1e-9, 1 - m.plasticMax);
  const max = e.originalLength * (1 + m.plasticMax);
  e.restLength = Math.min(max, Math.max(min, rest + increment));
  // The already applied impulse controls momentum. Rapier scales its stored
  // impulse by the fraction of the original extension left after yielding.
  if (m.plasticModel === 'rapier' && current !== rest)
    e.retainedImpulse = e.impulse * ((current - e.restLength) / (current - rest));
}

function finishMaterial(
  s: SoftBody,
  body: number,
  dt: number,
  report: SoftStepReport,
  initial: Map<SoftEdge, InitialLoad>,
  fracture?: number,
  rope?: SoftRopeFractureOptions,
  paused = false
) {
  const requests = getPendingSoftTears(s);
  if (paused && !requests) return;
  if (requests?.cells) fracture = requests.minPiece ?? fracture ?? (s.world.dims === 2 ? 3 : 6);
  if (requests?.edges) rope = { ...rope, ...requests };
  const x = s.particles.map((h) => Array.from(getPosition(s.world, h)));
  const m = s.material;
  const torn: number[] = [];
  if (!paused)
    for (const [i, e] of s.edges.entries()) {
      if (!e.active || e.bend) continue;
      const current = length(sub(x[e.b]!, x[e.a]!));
      const strain = current / e.restLength - 1;
      report.maxStrain = Math.max(report.maxStrain, strain);
      // Rapier samples strain before integration and holds the larger of
      // the preceding and current tensile impulses for one step.
      const start = m.tearSampling === 'rapier' ? initial.get(e) : undefined;
      const load = Math.max(0, e.impulse, start?.impulse ?? 0) / dt;
      const extension = Math.max(0, start ? start.length / e.originalLength - 1 : strain);
      const stress =
        Math.max(
          m.tearStrain ? extension / m.tearStrain : 0,
          m.tearForce ? load / m.tearForce : 0
        ) / e.tearResistance;
      // Filter the combined normalized load, including strain-driven tears.
      e.stress = m.tearSmoothing
        ? e.stress + (stress - e.stress) * -Math.expm1(-dt / m.tearSmoothing)
        : stress;
      if (fracture !== undefined) continue;
      if (e.stress > 1) {
        torn.push(i);
      } else relaxEdge(e, m, dt, m.plasticModel === 'rapier' ? initial.get(e)!.length : current);
    }
  if (fracture !== undefined && (m.tearStrain || requests?.cells)) {
    // A band of simultaneously overloaded cells can separate both sides
    // of the band. Recompute connectivity after every accepted opening.
    const seeds = [
      ...new Set([
        ...(requests?.cells ?? []),
        ...s.cells.flatMap((c, i) => (!paused && m.tearStrain && c.stress > 1 ? [i] : [])),
      ]),
    ];
    if (requests?.cells) {
      for (const event of tensileBatch(
        s,
        seeds.sort((a, b) => a - b),
        fracture,
        requests.cells
      )) {
        (report.fractures ??= []).push({ body, ...event });
      }
    } else {
      seeds.sort((a, b) => s.cells[b]!.stress - s.cells[a]!.stress);
      for (const seed of seeds) {
        const split = openTensileSeam(s, seed, tensilePartition(s, seed, fracture));
        if (split) (report.fractures ??= []).push({ body, seed, ...split });
      }
    }
  }
  if (rope) {
    const { minPiece, maxTearsPerStep } = ropeLimits(rope);
    const ids = [...new Set([...torn, ...(requests?.edges ?? [])])];
    const load = (i: number) => s.edges[i]!.stress;
    ids.sort((a, b) => load(b) - load(a) || a - b);
    const keep = ids.filter((i, k) => k < maxTearsPerStep || load(i) > 2);
    for (const edge of keep.sort((a, b) => a - b)) {
      const split = splitSoftRope(s, edge, { minPiece });
      if (split) (report.ropeSplits ??= []).push({ body, edge, ...split });
    }
  } else if (torn.length) report.tears.push({ body, ...tearSoftEdges(s, torn) });
  if (requests) setPendingSoftTears(s, null);
}

/** Advance the whole world once. Include every soft body in this world in the same call. */
export function stepSoftBodies(
  world: World,
  bodies: readonly SoftBody[],
  dt: number,
  options: SoftStepOptions = {}
): SoftStepReport {
  return advanceSoft(world, bodies, dt, options);
}

/** Compile the AssemblyScript integrator once and reuse it for coupled steps. */
export function createWasmSoftStepper(
  options: WasmOptions = {}
): typeof stepSoftBodies & { readonly simd: boolean } {
  const phases = createWasmPhases(options);
  const advance: typeof stepSoftBodies = (world, bodies, dt, settings = {}) =>
    advanceSoft(world, bodies, dt, settings, phases);
  return Object.assign(advance, { simd: phases.simd });
}

function advanceSoft(
  world: World,
  bodies: readonly SoftBody[],
  dt: number,
  options: SoftStepOptions,
  phases?: ReturnType<typeof createWasmPhases>
): SoftStepReport {
  fields('soft step', options, [
    'iterations',
    'hooks',
    'surfaceContacts',
    'clusterJoints',
    'cellFracture',
    'ropeFracture',
  ]);
  const surface = surfaceOptions(bodies, options.surfaceContacts);
  scalar('dt', dt);
  if (
    options.iterations !== undefined &&
    (!Number.isSafeInteger(options.iterations) || options.iterations < 1)
  )
    throw new RangeError('invalid soft iteration count');
  if (options.iterations !== undefined && world.solver.bodyOptions)
    for (const setting of world.solver.bodyOptions.values())
      checkSoftIterations(world, setting.additionalPgsIterations, options.iterations);
  const paused = new Set<SoftBody>();
  const owner = new Map<BodyHandle, { s: SoftBody; index: number }>();
  const adjacent = new Map<SoftBody, Set<string>>();
  const rope = options.ropeFracture;
  if (rope !== undefined) {
    fields('rope fracture', rope, ['minPiece', 'maxTearsPerStep']);
    ropeLimits(rope);
  }
  const fracture = options.cellFracture;
  const minimum = fracture === undefined ? undefined : fractureMinimum(world.dims, fracture);
  for (const s of bodies) {
    if (s.world !== world) throw new RangeError('soft body belongs to another world');
    if (s.additionalPgsIterations !== undefined)
      checkSoftIterations(world, s.additionalPgsIterations, options.iterations);
    if (s.pendingPgsIterations !== undefined)
      checkSoftIterations(world, s.pendingPgsIterations, options.iterations);
    if (world.bodies.disabled && !isSoftBodyEnabled(s)) paused.add(s);
    const request = getPendingSoftTears(s);
    if (request) checkPending(s, request);
    if (rope && !s.cells.length) {
      const checked = new Set<number>();
      for (const [i, e] of s.edges.entries())
        if (e.active && !e.bend && !checked.has(e.a))
          for (const part of strandSides(s, i)) for (const j of part) checked.add(j);
    }
    if (fracture !== undefined && s.elasticity) {
      validateMesh(s);
    }
    const links = new Set<string>();
    if (s.selfContacts || surface?.selfBodies.has(s))
      for (const e of s.edges) if (e.active) links.add(softPair(e.a, e.b));
    adjacent.set(s, links);
    for (const [index, h] of s.particles.entries()) {
      if (owner.has(h)) throw new RangeError('duplicate soft particle');
      const type = getBodyType(world, h);
      if (type !== 'dynamic' && type !== 'kinematic-position')
        throw new RangeError('unexpected soft particle type');
      if (type === 'dynamic' && world.locks?.get(h)?.translation.some(Boolean))
        throw new RangeError('pin whole particles instead of individual axes');
      owner.set(h, { s, index });
    }
  }
  const joints = prepareClusterJoints(world, bodies, owner, options.clusterJoints, dt).filter(
    ({ joint }) =>
      !paused.has(joint.cluster.body) &&
      (typeof joint.target === 'number' || !paused.has(joint.target.body))
  );
  const proxies = prepareClusterProxies(bodies);
  for (const j of joints) if (typeof j.b === 'number') wakeBody(world, j.b);
  // A particle may be set in motion by an elastic neighbour during the solve.
  const driven = new Set<SoftBody>(proxies?.owners.values());
  for (const { joint } of joints) {
    driven.add(joint.cluster.body);
    if (typeof joint.target !== 'number') driven.add(joint.target.body);
  }
  const activation = softSleep(world, bodies, dt, paused, driven, !!surface);
  const hooks: StepHooks = {
    ...options.hooks,
    filter(contact) {
      const a = owner.get(contact.bodyA),
        b = owner.get(contact.bodyB);
      if (proxies) {
        const left = proxies.owners.get(contact.bodyA),
          right = proxies.owners.get(contact.bodyB);
        if ((left && (left === b?.s || left === right)) || (right && right === a?.s)) return false;
      }
      if (
        a &&
        b &&
        a.s === b.s &&
        (!a.s.selfContacts || adjacent.get(a.s)!.has(softPair(a.index, b.index)))
      )
        return false;
      return options.hooks?.filter?.(contact) ?? true;
    },
  };
  const slots = new Set<number>();
  for (const h of owner.keys()) slots.add(requireSlot(world.bodies, h));
  if (proxies) for (const e of proxies.entries) slots.add(e.slot);
  // Add joint targets to the coupled solve without excluding their colliders
  // from the independent surface detection pass.
  const coupledSlots = joints.length ? new Set(slots) : slots;
  for (const j of joints)
    if (typeof j.b === 'number' && getBodyType(world, j.b) === 'dynamic')
      coupledSlots.add(requireSlot(world.bodies, j.b));
  let hits: SurfaceHit[] = [];
  let pairs: DeformableHit[] = [];
  let recovery: ReturnType<typeof recoveryHits> | undefined;
  const detect =
    surface &&
    (() => {
      const pairSearch = surface.deformable && (bodies.length > 1 || surface.selfBodies.size > 0);
      const facets =
        pairSearch || surface.recovery ? [...movingFacets(world, bodies, dt, surface)] : undefined;
      if (facets && surface.recovery)
        recovery = recoveryHits(facets, adjacent, surface.recovery, dt);
      hits = surfaceHits(world, bodies, slots, dt, surface, facets, recovery?.rigid);
      if (facets && pairSearch) pairs = deformableHits(world, facets, adjacent, dt, recovery?.skip);
      // Static supports cannot couple two dynamic islands.
      for (const hit of recovery?.rigid?.hits ?? [])
        if (getBodyType(world, hit.rigidBody) === 'dynamic')
          coupledSlots.add(requireSlot(world.bodies, hit.rigidBody));
      for (const hit of hits)
        if (getBodyType(world, hit.rigidBody) === 'dynamic')
          coupledSlots.add(requireSlot(world.bodies, hit.rigidBody));
    });
  const pending = beginStep(
    world,
    dt,
    phases?.velocity,
    phases?.position,
    hooks,
    proxies?.initiators,
    undefined,
    surface || joints.length || proxies ? coupledSlots : undefined,
    proxies
      ? () => {
          proxies.before();
          detect?.();
        }
      : detect,
    false,
    proxies?.inertia,
    activation
  );
  for (const body of activation.resting) if (isSoftBodySleeping(body)) paused.add(body);
  const handles = proxies?.bind(pending.bodyOf);
  const base = options.iterations ?? pending.batch.iterations;
  const graph = softIslands(world, bodies, paused, pending.batch);
  if (proxies)
    for (const e of proxies.entries)
      if (proxies.inertia.has(e.h)) graph.join(e.cluster.body, e.slot);
  for (const hit of hits) graph.link(bodies[hit.body]!, hit.rigidBody);
  for (const hit of pairs) graph.join(bodies[hit.a.body]!, bodies[hit.b.body]!);
  for (const hit of recovery?.hits ?? []) graph.join(hit.a.source.s, hit.b.source.s);
  for (const hit of recovery?.rigid?.hits ?? []) graph.link(hit.a.source.s, hit.rigidBody);
  for (const {
    joint: { cluster, target },
  } of joints) {
    if (typeof target === 'number') graph.link(cluster.body, target);
    else graph.join(cluster.body, target.body);
  }
  // Preserve the existing within-island order of elastic, rigid, attachment
  // and collision passes, and keep reports in the original input order.
  const { of, groups } = graph.group((batch: SolverBatch, extra) => ({
    limit: base + extra,
    rigid: rigidSweeps(batch),
    rows: [] as Row[],
    matches: [] as (() => void)[],
    handles: [] as NonNullable<typeof handles>,
    contacts: [] as { sweep: () => void }[],
  }));
  for (const handle of handles ?? []) of(handle.body).handles.push(handle);
  function register<T extends { sweep: () => void }>(s: SoftBody, c: T) {
    of(s).contacts.push(c);
    return c;
  }
  const attachments = joints.map((j) =>
    register(j.joint.cluster.body, clusterConstraint(j, dt, pending.bodyOf))
  );
  const boundary = hits.map((hit) =>
    surfaceConstraint(world, bodies[hit.body]!, hit, pending.bodyOf, dt, surface!)
  );
  for (const [i, hit] of hits.entries())
    if (!hit.velocityOnly) register(bodies[hit.body]!, boundary[i]!);
  const deformable = pairs.map((hit) =>
    register(
      bodies[hit.a.body]!,
      deformableConstraint(world, bodies, hit, pending.bodyOf, dt, surface!)
    )
  );
  const overlaps =
    recovery?.hits.map((hit) =>
      register(hit.a.source.s, recoveryConstraint(hit, pending.bodyOf))
    ) ?? [];
  const rigidOverlaps =
    recovery?.rigid?.hits.map((hit) =>
      register(hit.a.source.s, rigidRecoveryConstraint(hit, pending.bodyOf))
    ) ?? [];
  for (const [i, hit] of hits.entries())
    if (hit.velocityOnly) register(bodies[hit.body]!, boundary[i]!);
  let iterations = base,
    constraints = 0;
  const plasticUpdates: (() => void)[] = [];
  const elastic: SoftElasticReport[] = [];

  const initial = new Map<SoftEdge, InitialLoad>();
  const { linearVelocity, inverseMass } = world.bodies.fields;
  for (const [index, s] of bodies.entries()) {
    if (paused.has(s)) continue;
    const nodes = s.particles.map((h) => {
      const slot = requireSlot(world.bodies, h);
      // Contact and joint participants have staged velocities. Use those very
      // same objects so impulses propagate in both directions in each sweep.
      const velocity =
        pending.bodies.get(slot)?.v ?? linearVelocity.subarray(3 * slot, 3 * slot + 3);
      return { position: Array.from(getPosition(world, h)), velocity, inverse: inverseMass[slot]! };
    });
    const { rows, matches } = of(s);
    assemble(s, nodes, dt, rows, initial);
    const block = elasticSweep(s, nodes, dt, index);
    if (block) {
      elastic.push(block.report);
      for (const change of block.updates) plasticUpdates.push(change);
      matches.push(block.sweep);
    }
    for (const match of shapeMatches(s, nodes, dt)) matches.push(match);
  }
  // Every joint measures its initial velocity before any cluster seed.
  for (const c of attachments) c.warm();
  for (const { limit, rigid, rows, matches, handles: proxies, contacts } of groups) {
    iterations = Math.max(iterations, limit);
    constraints += rows.length + matches.length;
    function iterate(project: () => void) {
      for (let i = 0; i < limit; i++) {
        for (const row of rows) sweep(row);
        for (const match of matches) match();
        for (const c of proxies) c.gather();
        project();
        for (const c of proxies) c.transfer();
        for (const c of contacts) c.sweep();
      }
    }
    iterate(rigid.sweep);
    for (const c of proxies) c.gather();
    const rebound = rigid.rebound(true);
    for (const c of proxies) c.transfer();
    if (rebound.active) iterate(rebound.sweep);
    for (const row of rows)
      if (row.edge) {
        row.edge.impulse = row.impulse;
        row.edge.retainedImpulse = row.impulse;
      }
    for (const c of proxies) c.gather();
  }
  const notify = pending.finish();
  proxies?.finish();
  for (const apply of plasticUpdates) apply();
  for (const c of attachments) c.commit();
  const report: SoftStepReport = {
    iterations,
    constraints,
    maxStrain: 0,
    tears: [],
  };
  if (elastic.length) report.elastic = elastic;
  if (options.clusterJoints) report.clusterJoints = attachments.map((c) => c.report());
  if (surface) report.surfaceContacts = boundary.map((c) => c.report());
  if (surface?.deformable) report.deformableContacts = deformable.map((c) => c.report());
  if (recovery)
    report.recovery = {
      ...recovery.stats,
      rigidOverlaps: rigidOverlaps.map((c) => c.report()),
      overlaps: overlaps.map((c) => c.report()),
    };
  bodies.forEach((s, i) =>
    finishMaterial(
      s,
      i,
      dt,
      report,
      initial,
      s.elasticity ? minimum : undefined,
      s.cells.length ? undefined : rope,
      paused.has(s)
    )
  );
  for (const s of bodies)
    if (!paused.has(s) && s.pendingPgsIterations !== undefined) {
      s.additionalPgsIterations = s.pendingPgsIterations;
      delete s.pendingPgsIterations;
    }
  notify();
  return report;
}
