import { softDamage, restoreSoftDamage } from './continuum/soft-damage';
import type { BodyHandle, JointHandle, NumericInput, World } from '@danielsimonjr/physjs-core';
import {
  addSoftBody,
  attachSoftParticle,
  setSoftBodyAdditionalPgsIterations,
  setSoftEdgeProperties,
  setSoftMaterial,
  setSoftShapeMatching,
  setSoftVolumeFactor,
  setSoftVolumePreservation,
  type SoftBody,
  type SoftBodyOptions,
} from './continuum/soft-body';
import {
  softTriMesh,
  softSphere,
  softClothTube,
  softCloth,
  softClothAnisotropic,
  type SoftSpring,
  softDisk,
  softGrid,
  softRope,
  type SoftMesh,
} from './continuum/soft-mesh';
import {
  getPendingSoftTears,
  setPendingSoftTears,
  type SoftTearRequest,
} from './continuum/soft-pending';
import { cellSeams, restoreCellSeam, type CellSeam } from './continuum/soft-cell-split';
import { restoreRopeSeam, ropeSeams, type RopeSeam } from './continuum/soft-rope-split';
import { clearCellFlow, packCellFlow, restoreCellFlow } from './continuum/soft-plastic';
import { setSoftElasticity, type SoftElasticity } from './continuum/soft-elastic';
import { tearSoftEdges } from './continuum/soft-cut';
import { getBodyType } from './world/bodies';
import { getJoint } from './joints/joints';
import { fields, scalar } from './continuum/common';
import { requireRecord } from './world/validate';

/** Serialized geometry of a soft mesh. */
export type ScenarioSoftMesh =
  | {
      readonly type: 'sphere';
      readonly center: NumericInput;
      readonly radius: number;
      readonly subdivisions: number;
    }
  | {
      readonly type: 'clothTube';
      readonly origin: NumericInput;
      readonly axis: NumericInput;
      readonly radiusStart: number;
      readonly radiusEnd: number;
      readonly numAround: number;
      readonly numAlong: number;
    }
  | {
      readonly type: 'trimesh';
      readonly vertices: readonly NumericInput[];
      readonly triangles: readonly NumericInput[];
    }
  | {
      readonly type: 'rope';
      readonly start: NumericInput;
      readonly end: NumericInput;
      readonly particles: number;
    }
  | {
      readonly type: 'grid';
      readonly center: NumericInput;
      readonly halfExtents: NumericInput;
      readonly counts: NumericInput;
    }
  | {
      readonly type: 'clothAnisotropic';
      readonly origin: NumericInput;
      readonly du: NumericInput;
      readonly dv: NumericInput;
      readonly nu: number;
      readonly nv: number;
      readonly warp: SoftSpring;
      readonly weft: SoftSpring;
      readonly shear: SoftSpring;
    }
  | {
      readonly type: 'cloth';
      readonly origin: NumericInput;
      readonly du: NumericInput;
      readonly dv: NumericInput;
      readonly nu: number;
      readonly nv: number;
    }
  | {
      readonly type: 'disk';
      readonly center: NumericInput;
      readonly radius: number;
      readonly particles: number;
    }
  | ({ readonly type: 'mesh'; readonly shapeMatching?: SoftSpring | false } & SoftMesh);

/** Soft body definition in a scenario. */
export interface ScenarioSoftBody extends Omit<SoftBodyOptions, keyof SoftMesh> {
  readonly id: string;
  readonly mesh: ScenarioSoftMesh;
  readonly pendingTears?: SoftTearRequest;
  /** Override the generator's radius, or use zero for no particle contacts. */
  readonly particleRadius?: number;
  readonly attachments?: readonly { readonly particle: number; readonly body: string }[];
}

function generate(mesh: ScenarioSoftMesh): SoftMesh & { volumeFactor?: number } {
  const input: unknown = mesh;
  requireRecord('soft mesh', input);
  const check = (...names: string[]) => fields('soft mesh', mesh, ['type', ...names]);
  switch (mesh.type) {
    case 'sphere':
      check('center', 'radius', 'subdivisions');
      return softSphere(mesh.center, mesh.radius, mesh.subdivisions);
    case 'clothTube':
      check('origin', 'axis', 'radiusStart', 'radiusEnd', 'numAround', 'numAlong');
      return softClothTube(
        mesh.origin,
        mesh.axis,
        mesh.radiusStart,
        mesh.radiusEnd,
        mesh.numAround,
        mesh.numAlong
      );
    case 'trimesh':
      check('vertices', 'triangles');
      return softTriMesh(mesh.vertices, mesh.triangles);
    case 'rope':
      check('start', 'end', 'particles');
      return softRope(mesh.start, mesh.end, mesh.particles);
    case 'grid':
      check('center', 'halfExtents', 'counts');
      return softGrid(mesh.center, mesh.halfExtents, mesh.counts);
    case 'clothAnisotropic':
      check('origin', 'du', 'dv', 'nu', 'nv', 'warp', 'weft', 'shear');
      return softClothAnisotropic(
        mesh.origin,
        mesh.du,
        mesh.dv,
        mesh.nu,
        mesh.nv,
        mesh.warp,
        mesh.weft,
        mesh.shear
      );
    case 'cloth':
      check('origin', 'du', 'dv', 'nu', 'nv');
      return softCloth(mesh.origin, mesh.du, mesh.dv, mesh.nu, mesh.nv);
    case 'disk':
      check('center', 'radius', 'particles');
      return softDisk(mesh.center, mesh.radius, mesh.particles);
    case 'mesh': {
      check(
        'positions',
        'edges',
        'edgeOverrides',
        'shapeMatching',
        'bendEdges',
        'dihedrals',
        'cells',
        'surface',
        'particleRadius'
      );
      const { type: _, ...geometry } = mesh;
      return geometry;
    }
    default:
      throw new RangeError('unknown soft mesh generator');
  }
}

/** Build a soft body from a scenario entry. */
export function instantiateSoftBody(
  world: World,
  spec: ScenarioSoftBody,
  bodies: ReadonlyMap<string, BodyHandle>
) {
  const { id: _, mesh, attachments = [], pendingTears, ...options } = spec;
  if (!Array.isArray(attachments)) throw new TypeError('expected soft attachments');
  // Keep generator defaults, but reject stray connectivity outside the mesh.
  for (const name of [
    'positions',
    'edges',
    'edgeOverrides',
    'cells',
    'surface',
    'bendEdges',
    'dihedrals',
  ])
    if (Object.hasOwn(options, name)) throw new TypeError('put ' + name + ' inside the soft mesh');
  const s = addSoftBody(world, { ...generate(mesh), ...options });
  if (pendingTears !== undefined) setPendingSoftTears(s, pendingTears);
  for (const attachment of attachments) {
    requireRecord('soft attachment', attachment);
    fields('soft attachment', attachment, ['particle', 'body']);
    if (typeof attachment.body !== 'string' || typeof attachment.particle !== 'number')
      throw new TypeError('expected attachment body and particle');
    const body = bodies.get(attachment.body);
    if (body === undefined) throw new RangeError('unknown attachment instance ' + attachment.body);
    attachSoftParticle(s, attachment.particle, body);
  }
  return s;
}

/** Save only mutable history. Handles, connectivity and rest geometry are
 * regenerated from the portable document. The world owns velocities and poses. */
export interface SoftHistory {
  readonly damagedParticles?: readonly number[];
  readonly additionalPgsIterations?: number;
  readonly pendingPgsIterations?: number;
  readonly pendingTears?: SoftTearRequest;
  readonly cellMaterials?: { stiffnessScale: number; tearResistance: number; stress: number }[];
  readonly cellFlow?: (number[][] | undefined)[];
  readonly elasticity?: SoftElasticity | false;
  readonly seams?: readonly RopeSeam[];
  readonly cellSeams?: readonly CellSeam[];
  readonly particles: SoftBody['particles'];
  readonly colliders: SoftBody['colliders'];
  readonly material: SoftBody['material'];
  readonly shapeMatching?: SoftSpring | false;
  readonly selfContacts: boolean;
  readonly volumeFactor: number;
  readonly volumePreservation?: boolean;
  readonly version: number;
  readonly attachments: Map<number, JointHandle>;
  readonly edges: {
    rest: number;
    impulse: number;
    retainedImpulse?: number;
    hertz?: number;
    dampingRatio?: number;
    tearResistance?: number;
    stress?: number;
    active: boolean;
  }[];
}
type SoftBindings = ReadonlyMap<string, SoftBody>;

function verifyBindings(world: World, s: SoftBody) {
  if (s.world !== world) throw new RangeError('soft body belongs to a different world');
  for (const [i, node] of s.particles.entries()) {
    const type = getBodyType(world, node);
    if (type !== 'dynamic' && type !== 'kinematic-position')
      throw new RangeError('invalid checkpoint particle type');
    if (s.colliders.length && world.colliders.byHandle.get(s.colliders[i]!)?.body !== node)
      throw new RangeError('invalid checkpoint soft collider');
  }
  for (const [i, h] of s.attachments) {
    const joint = getJoint(world, h);
    if (
      !Number.isInteger(i) ||
      !joint ||
      joint.type !== 'spherical' ||
      joint.bodyA !== s.particles[i] ||
      s.particles.includes(joint.bodyB)
    )
      throw new RangeError('invalid checkpoint soft attachment');
  }
}

/** Pack soft body data for storage. */
export function packSoftBodies(world: World, bodies: SoftBindings): Map<string, SoftHistory> {
  const states = new Map<string, SoftHistory>();
  for (const [id, s] of bodies) {
    verifyBindings(world, s);
    const seams = ropeSeams.get(s);
    const separated = cellSeams.get(s);
    const cellFlow = packCellFlow(s);
    const pendingTears = getPendingSoftTears(s);
    const damage = softDamage(s);
    states.set(id, {
      ...(damage?.size && { damagedParticles: [...damage].sort((a, b) => a - b) }),
      ...(s.additionalPgsIterations !== undefined && {
        additionalPgsIterations: s.additionalPgsIterations,
      }),
      ...(s.pendingPgsIterations !== undefined && { pendingPgsIterations: s.pendingPgsIterations }),
      ...(pendingTears && { pendingTears }),
      ...(cellFlow && { cellFlow }),
      ...(s.cells.some(
        (c) => c.stiffnessScale !== 1 || c.tearResistance !== 1 || c.stress !== 0
      ) && {
        cellMaterials: s.cells.map(({ stiffnessScale, tearResistance, stress }) => ({
          stiffnessScale,
          tearResistance,
          stress,
        })),
      }),
      ...(seams && { seams }),
      ...(separated && { cellSeams: separated }),
      particles: s.particles,
      colliders: s.colliders,
      material: s.material,
      elasticity: s.elasticity,
      shapeMatching: s.shapeMatching,
      selfContacts: s.selfContacts,
      volumeFactor: s.volumeFactor,
      ...(s.volumePreservation !== undefined && { volumePreservation: s.volumePreservation }),
      version: s.topologyVersion,
      attachments: s.attachments,
      edges: s.edges.map((e) => ({
        rest: e.restLength,
        impulse: e.impulse,
        ...(e.retainedImpulse !== e.impulse && { retainedImpulse: e.retainedImpulse }),
        active: e.active,
        ...(e.hertz !== null && { hertz: e.hertz }),
        ...(e.dampingRatio !== null && { dampingRatio: e.dampingRatio }),
        ...(e.tearResistance !== 1 && { tearResistance: e.tearResistance }),
        ...(e.stress !== 0 && { stress: e.stress }),
      })),
    });
  }
  return states;
}

/** Restore soft body data from the packed representation. */
export function unpackSoftBodies(
  world: World,
  bodies: SoftBindings,
  states?: Map<string, SoftHistory>
) {
  if (states === undefined && !bodies.size) return;
  if (!(states instanceof Map) || states.size !== bodies.size)
    throw new RangeError('invalid soft body count');
  const occupied = new Set([...bodies.values()].flatMap((b) => b.particles));
  for (const [id, s] of bodies) {
    const data = states.get(id);
    if (
      !data ||
      !Array.isArray(data.edges) ||
      !Number.isSafeInteger(data.version) ||
      data.version < 0 ||
      typeof data.selfContacts !== 'boolean' ||
      !(data.attachments instanceof Map)
    )
      throw new RangeError('invalid soft checkpoint');
    if (data.additionalPgsIterations !== undefined)
      setSoftBodyAdditionalPgsIterations(s, data.additionalPgsIterations, 'immediate');
    if (data.pendingPgsIterations !== undefined)
      setSoftBodyAdditionalPgsIterations(s, data.pendingPgsIterations);
    const seams = data.seams === undefined ? [] : data.seams;
    if (
      !Array.isArray(seams) ||
      seams.length > data.version ||
      seams.length > s.particles.length ||
      !Array.isArray(data.particles) ||
      !Array.isArray(data.colliders)
    )
      throw new RangeError('invalid soft checkpoint seams');
    const separated = data.cellSeams === undefined ? [] : data.cellSeams;
    if (
      !Array.isArray(separated) ||
      separated.length > data.version ||
      (separated.length &&
        (seams.length || separated.length > data.particles.length - s.particles.length))
    )
      throw new RangeError('invalid cell seam history');
    for (const selection of separated)
      restoreCellSeam(s, selection, data.particles, data.colliders, occupied);
    const splits = seams.length + separated.length;
    if (data.edges.length !== s.edges.length) throw new RangeError('invalid soft checkpoint');
    for (const name of ['particles', 'colliders'] as const) {
      const expected = s[name],
        actual = data[name];
      if (
        !Array.isArray(actual) ||
        expected.length + (expected.length ? seams.length : 0) !== actual.length ||
        expected.some((h, i) => h !== actual[i])
      )
        throw new RangeError('checkpoint soft binding mismatch');
    }
    const removed: number[] = [];
    for (const [i, edge] of data.edges.entries()) {
      if (
        !Number.isFinite(edge.rest) ||
        edge.rest <= 0 ||
        !Number.isFinite(edge.impulse) ||
        (edge.retainedImpulse !== undefined &&
          (!Number.isFinite(edge.retainedImpulse) ||
            (!edge.active && edge.retainedImpulse !== 0))) ||
        typeof edge.active !== 'boolean' ||
        (!edge.active && edge.impulse !== 0)
      )
        throw new RangeError('invalid soft edge state');
      // The snapshot supersedes even overrides authored by a generator.
      setSoftEdgeProperties(s, i, null);
      setSoftEdgeProperties(s, i, {
        ...(edge.hertz !== undefined && { hertz: edge.hertz }),
        ...(edge.dampingRatio !== undefined && { dampingRatio: edge.dampingRatio }),
        ...(edge.tearResistance !== undefined && { tearResistance: edge.tearResistance }),
      });
      s.edges[i]!.stress =
        edge.stress === undefined ? 0 : scalar('stress', edge.stress, 'nonNegative');
      s.edges[i]!.restLength = edge.rest;
      s.edges[i]!.impulse = edge.impulse;
      s.edges[i]!.retainedImpulse = edge.retainedImpulse ?? edge.impulse;
      if (!edge.active) removed.push(i);
    }
    const replayed = new Set<number>();
    let prior = 0;
    for (const seam of seams) {
      const n = s.particles.length,
        body = data.particles[n]!;
      if (occupied.has(body)) throw new RangeError('duplicate rope copy');
      occupied.add(body);
      const before = seam.priorCuts;
      if (
        !Array.isArray(before) ||
        before.length > removed.length ||
        (before.length && tearSoftEdges(s, before).edges.length !== before.length)
      )
        throw new RangeError('invalid cuts before rope seam');
      prior += before.length;
      for (const i of before) replayed.add(i);
      for (const i of restoreRopeSeam(s, seam, body, data.colliders[n]).removedEdges)
        replayed.add(i);
    }
    const cuts = removed.filter((i) => !replayed.has(i));
    // Cuts are monotone. Rebuild cells, exposed faces and the reference volume
    // from the union of tears while checking required bending link removals.
    if (
      data.version - splits > 0 !== !!(prior + cuts.length) ||
      data.version > splits + prior + cuts.length ||
      cuts.length + replayed.size !== removed.length ||
      (cuts.length && tearSoftEdges(s, cuts).edges.length !== cuts.length)
    )
      throw new RangeError('invalid soft body topology');
    s.topologyVersion = data.version;
    if (data.damagedParticles !== undefined) restoreSoftDamage(s, data.damagedParticles);
    s.selfContacts = data.selfContacts;
    requireRecord('soft material', data.material);
    setSoftMaterial(s, data.material);
    if (
      data.cellMaterials !== undefined &&
      (!Array.isArray(data.cellMaterials) || data.cellMaterials.length !== s.cells.length)
    )
      throw new RangeError('invalid soft cell materials');
    for (const [i, c] of s.cells.entries()) {
      const patch = data.cellMaterials?.[i];
      if (data.cellMaterials !== undefined) requireRecord('cell material', patch);
      c.stiffnessScale = patch ? scalar('stiffnessScale', patch.stiffnessScale, 'nonNegative') : 1;
      c.tearResistance = patch ? scalar('tearResistance', patch.tearResistance) : 1;
      c.stress = patch ? scalar('stress', patch.stress, 'nonNegative') : 0;
    }
    clearCellFlow(s);
    if (data.cellFlow !== undefined) restoreCellFlow(s, data.cellFlow);
    if (data.elasticity !== undefined) setSoftElasticity(s, data.elasticity);
    if (data.shapeMatching !== undefined) setSoftShapeMatching(s, data.shapeMatching);
    if (data.volumePreservation !== undefined)
      setSoftVolumePreservation(s, data.volumePreservation);
    setSoftVolumeFactor(s, data.volumeFactor);
    setPendingSoftTears(s, data.pendingTears ?? null);
    s.attachments.clear();
    for (const [i, handle] of data.attachments) s.attachments.set(i, handle);
    verifyBindings(world, s);
  }
}
