import { softDamage } from './soft-damage';
import { checkSoftIterations } from './soft-iterations';
import { removeSoftProxies } from './soft-proxy-store';
import type {
  BodyHandle,
  ColliderDescriptor,
  ColliderHandle,
  JointHandle,
  NumericInput,
  World,
} from '@danielsimonjr/physjs-core';
import {
  addBody,
  getBodyType,
  getPosition,
  getLinearVelocity,
  hasBody,
  isBodyEnabled,
  setBodyEnabled,
  removeBody,
} from '../world/bodies';
import { createWorld } from '../world/create-world';
import { addCollider } from '../world/colliders';
import { setAxisLocks, setBodyType, setMassProperties } from '../world/mobility';
import { setKinematicTarget } from '../world/targets';
import { addJoint, getJoint, removeJoint } from '../joints/joints';
import { MAX_BODIES } from '../world/handles';
import { readValue } from '../world/validate';
import { length, sub } from '../collision/vector';
import { fields, scalar } from './common';
import { matchSpring } from './soft-match-set';
import { clearCellFlow } from './soft-plastic';
import { elasticity, type SoftElasticity } from './soft-elastic';
import { foldAngle } from './soft-fold';
import type { SoftMesh, SoftEdgeOverride, SoftSpring } from './soft-mesh';
import { enclosed, exterior, isClosed, simplex, softPair } from './soft-volume';

/** Material controls for a soft body. */
export interface SoftMaterial {
  /** Natural frequencies in Hz. Zero disables a family of constraints. */
  readonly edgeHertz?: number;
  readonly bendHertz?: number;
  readonly volumeHertz?: number;
  readonly dampingRatio?: number;
  /** Slack edges may shorten without pushing their endpoints apart. */
  readonly tensionOnly?: boolean;
  /** Relative stretch and force in N. Positive thresholds enable tearing. */
  readonly tearStrain?: number;
  readonly tearForce?: number;
  /** Exponential filter time constant for normalized breaking load (seconds). */
  readonly tearSmoothing?: number;
  /** End-of-step sampling (default) or Rapier's initial strain and adjacent peak force. */
  readonly tearSampling?: 'end' | 'rapier';
  /** Edge plastic flow, relative yield strain, rate per second and relative limit. */
  readonly plasticYield?: number;
  readonly plasticCreep?: number;
  readonly plasticMax?: number;
  /** Restrict permanent changes to tensile or compressive strain. */
  readonly plasticFlow?: 'both' | 'compression' | 'tension';
  /** Exponential relaxation of final strain or Rapier's rate-limited initial return. */
  readonly plasticModel?: 'exponential' | 'rapier';
}

/** Particle and constraint inputs for a soft body. */
export interface SoftBodyOptions extends SoftMesh {
  /** Specify one mass convention. Default 1 kg per particle. */
  readonly mass?: number;
  readonly particleMass?: number;
  readonly masses?: NumericInput;
  readonly pinned?: readonly number[];
  readonly material?: SoftMaterial;
  /** Replace structural and local volume springs with an implicit simplex solve. */
  readonly elasticity?: SoftElasticity | false;
  /** Resist nonrigid motion relative to the best-fit rest shape. */
  readonly shapeMatching?: SoftSpring | false;
  /** Pause all particles together, including pinned targets. */
  readonly enabled?: boolean;
  /** Extra velocity sweeps for this lattice and its current dynamic island. */
  readonly additionalPgsIterations?: number;
  /** Opt in to whole-lattice rest detection. */
  readonly canSleep?: boolean;
  readonly selfContacts?: boolean;
  readonly linearDamping?: number;
  readonly gravityScale?: number;
  /** Additional global area or volume constraint on a closed oriented boundary. */
  readonly volumeFactor?: number;
  /** Set independently of the target multiplier. Defaults to whether the multiplier is positive. */
  readonly volumePreservation?: boolean;
  /** Limit speeds induced by the global position error alone (m/s). */
  readonly maxVolumeCorrectionSpeed?: number;
  /** Set to colored to schedule cells, folds and edges together. Default edges-first. */
  readonly elementOrder?: 'edges-first' | 'colored';
  readonly collider?: Pick<
    ColliderDescriptor,
    | 'friction'
    | 'contactSkin'
    | 'restitution'
    | 'collisionGroups'
    | 'solverGroups'
    | 'sensor'
    | 'contactForceThreshold'
    | 'hitSpeedThreshold'
  >;
}

/** Connection with a rest length between soft particles. */
export interface SoftEdge {
  readonly a: number;
  readonly b: number;
  readonly bend: boolean;
  readonly originalLength: number;
  restLength: number;
  /** Per-edge override. Null follows the material. */
  hertz: number | null;
  dampingRatio: number | null;
  /** Positive multiplier of both breaking thresholds. */
  tearResistance: number;
  /** Last normalized breaking load after smoothing, dimensionless. */
  stress: number;
  /** Last signed impulse in N s, positive for tension. */
  impulse: number;
  /** Impulse after the plastic rest-length correction, in N s. */
  retainedImpulse: number;
  active: boolean;
}

/** Volume element of a soft mesh. */
export interface SoftCell {
  readonly nodes: readonly number[];
  readonly restVolume: number;
  /** Multiplier of Young's modulus in the implicit solve. */
  stiffnessScale: number;
  /** Multiplier of the cell's normalized tensile threshold. */
  tearResistance: number;
  /** Filtered peak tensile strain divided by the threshold. */
  stress: number;
  active: boolean;
}

/** Geometry and material state reside here. Motion resides in the world's particle bodies. */
export interface SoftBody {
  /** Current extra velocity sweeps. Use setSoftBodyAdditionalPgsIterations to change this. */
  additionalPgsIterations?: number;
  /** Applied after the next active step. */
  pendingPgsIterations?: number;
  readonly canSleep?: boolean;
  readonly world: World;
  readonly particles: readonly BodyHandle[];
  readonly colliders: readonly ColliderHandle[];
  /** Boundary defaults for a lattice without particle colliders. */
  readonly surfaceMaterial?: SoftBodyOptions['collider'];
  readonly masses: readonly number[];
  readonly rest: readonly number[][];
  readonly edges: readonly SoftEdge[];
  readonly cells: readonly SoftCell[];
  /** Unsigned rest angles (radians) around an edge shared by two triangles. */
  readonly dihedrals: readonly {
    readonly nodes: readonly number[];
    readonly restAngle: number;
    active: boolean;
  }[];
  readonly attachments: Map<number, JointHandle>;
  shapeMatching: SoftSpring | false;
  material: Required<SoftMaterial>;
  elasticity: Required<SoftElasticity> | false;
  selfContacts: boolean;
  surface: readonly number[][];
  /** A strand keeps using its active structural edges. A torn sheet never becomes a strand. */
  readonly edgeSurface?: boolean;
  /** Absolute rest measure of the intact closed boundary. */
  restVolume: number;
  /** A separate enable flag retains the target while the constraint is inactive. */
  volumePreservation?: boolean;
  readonly maxVolumeCorrectionSpeed?: number;
  readonly elementOrder?: 'edges-first' | 'colored';
  /** Without the separate flag, zero disables the additional global constraint. */
  volumeFactor: number;
  topologyVersion: number;
}

function bool(name: string, value: boolean) {
  if (typeof value !== 'boolean') throw new TypeError('expected boolean ' + name);
  return value;
}

function material(input: SoftMaterial): Required<SoftMaterial> {
  fields('soft material', input, [
    'edgeHertz',
    'bendHertz',
    'volumeHertz',
    'dampingRatio',
    'tensionOnly',
    'tearStrain',
    'tearForce',
    'tearSmoothing',
    'tearSampling',
    'plasticYield',
    'plasticCreep',
    'plasticMax',
    'plasticFlow',
    'plasticModel',
  ]);
  const {
    edgeHertz = 30,
    bendHertz = 10,
    volumeHertz = 30,
    dampingRatio = 1,
    tensionOnly = false,
    tearStrain = 0,
    tearForce = 0,
    tearSmoothing = 0,
    tearSampling = 'end',
    plasticYield = 0,
    plasticCreep = 0,
    plasticMax = 1,
    plasticFlow = 'both',
    plasticModel = 'exponential',
  } = input;
  const m = {
    edgeHertz,
    bendHertz,
    volumeHertz,
    dampingRatio,
    tearStrain,
    tearForce,
    tearSmoothing,
    plasticYield,
    plasticCreep,
    plasticMax,
  };
  for (const [name, value] of Object.entries(m)) scalar(name, value, 'nonNegative');
  if (tearSampling !== 'end' && tearSampling !== 'rapier')
    throw new RangeError('invalid tear sampling');
  if (plasticFlow !== 'both' && plasticFlow !== 'compression' && plasticFlow !== 'tension')
    throw new RangeError('invalid plastic flow');
  if (plasticModel !== 'exponential' && plasticModel !== 'rapier')
    throw new RangeError('invalid plastic model');
  return {
    ...m,
    tearSampling,
    plasticFlow,
    plasticModel,
    tensionOnly: bool('tensionOnly', tensionOnly),
  };
}

/** Change whole-body shape matching without resetting the rest pose. */
export function setSoftShapeMatching(s: SoftBody, spring: SoftSpring | false) {
  s.shapeMatching = matchSpring(spring);
}

/** Replace selected material parameters without discarding edge history. */
export function setSoftMaterial(s: SoftBody, patch: SoftMaterial) {
  s.material = material({ ...s.material, ...patch });
}

/** Set the target volume factor after validation. */
export function setSoftVolumeFactor(s: SoftBody, factor: number) {
  scalar('volumeFactor', factor, 'nonNegative');
  if (factor && !s.restVolume)
    throw new RangeError('volume preservation requires a closed surface');
  s.volumeFactor = factor;
}

/** Toggle the global constraint without losing a stored target. */
export function setSoftVolumePreservation(s: SoftBody, enabled: boolean) {
  bool('volumePreservation', enabled);
  if (enabled && !s.restVolume)
    throw new RangeError('volume preservation requires a closed surface');
  if (s.volumePreservation === undefined && !s.volumeFactor && s.restVolume) s.volumeFactor = 1;
  s.volumePreservation = enabled;
}

/** Read the current global area or volume preservation mode. */
export function isSoftVolumePreservationEnabled(s: SoftBody) {
  return s.volumePreservation ?? s.volumeFactor > 0;
}

function index(n: number, i: number) {
  if (!Number.isInteger(i) || i < 0 || i >= n)
    throw new RangeError('particle index outside soft body');
  return i;
}

function list(nodes: NumericInput, count: number, n: number) {
  const ids = readValue('connectivity', nodes, { components: count, rule: 'finite' });
  if (new Set(ids).size !== count) throw new RangeError('repeated particle');
  return ids.map((i) => index(n, i));
}

function configureEdge(e: SoftEdge, patch: Omit<SoftEdgeOverride, 'edge'> | null) {
  if (patch === null) {
    e.hertz = null;
    e.dampingRatio = null;
    e.tearResistance = 1;
    return;
  }
  // Validate the entire patch before altering a live spring.
  const hertz = patch.hertz === undefined ? e.hertz : scalar('hertz', patch.hertz, 'nonNegative');
  const dampingRatio =
    patch.dampingRatio === undefined
      ? e.dampingRatio
      : scalar('dampingRatio', patch.dampingRatio, 'nonNegative');
  const tearResistance =
    patch.tearResistance === undefined
      ? e.tearResistance
      : scalar('tearResistance', patch.tearResistance);
  Object.assign(e, { hertz, dampingRatio, tearResistance });
}

/** Patch one live spring without changing its deformation history.
 * Null resets all overrides, including the strength multiplier. */
export function setSoftEdgeProperties(
  s: SoftBody,
  i: number,
  patch: Omit<SoftEdgeOverride, 'edge'> | null
) {
  if (!Number.isInteger(i) || !s.edges[i]?.active)
    throw new RangeError('expected active soft edge');
  if (patch !== null) fields('edge properties', patch, ['hertz', 'dampingRatio', 'tearResistance']);
  configureEdge(s.edges[i]!, patch);
}

/** Override a single structural or bending spring, for example a cloth warp. */
export function setSoftEdgeHertz(s: SoftBody, i: number, hertz: number | null) {
  if (!Number.isInteger(i) || !s.edges[i]?.active)
    throw new RangeError('expected active soft edge');
  s.edges[i]!.hertz = hertz === null ? null : scalar('hertz', hertz, 'nonNegative');
}

/** Validate the complete lattice before inserting any particle into the world. */
export function addSoftBody(world: World, options: SoftBodyOptions): SoftBody {
  fields('soft body', options, [
    'positions',
    'edges',
    'edgeOverrides',
    'bendEdges',
    'dihedrals',
    'cells',
    'surface',
    'particleRadius',
    'mass',
    'particleMass',
    'masses',
    'pinned',
    'material',
    'selfContacts',
    'enabled',
    'canSleep',
    'additionalPgsIterations',
    'linearDamping',
    'gravityScale',
    'volumeFactor',
    'volumePreservation',
    'maxVolumeCorrectionSpeed',
    'elementOrder',
    'shapeMatching',
    'elasticity',
    'collider',
  ]);
  const dims = world.dims;
  const {
    positions,
    material: input = {},
    pinned = [],
    particleRadius = 0,
    selfContacts = false,
    enabled = true,
    canSleep = false,
    linearDamping = 0,
    gravityScale = 1,
    volumeFactor: suppliedFactor,
    collider = {},
  } = options;
  bool('canSleep', canSleep);
  if (options.additionalPgsIterations !== undefined)
    checkSoftIterations(world, options.additionalPgsIterations);
  if (typeof enabled !== 'boolean') throw new TypeError('soft enabled must be boolean');
  if (!Array.isArray(positions) || positions.length === 0)
    throw new RangeError('expected particles');
  const n = positions.length;
  if (n > MAX_BODIES - world.bodies.size + world.bodies.freeSlots.length)
    throw new RangeError('too many soft particles');
  const rest = Array.from(positions, (p) =>
    readValue('position', p, { components: dims, rule: 'finite' })
  );
  const config = material(input);
  const shapeMatching = matchSpring(
    options.shapeMatching === undefined ? false : options.shapeMatching
  );
  bool('selfContacts', selfContacts);
  scalar('linearDamping', linearDamping, 'nonNegative');
  scalar('gravityScale', gravityScale, 'finite');
  scalar('particleRadius', particleRadius, 'nonNegative');
  if (suppliedFactor !== undefined) scalar('volumeFactor', suppliedFactor, 'nonNegative');
  if (
    options.elementOrder !== undefined &&
    options.elementOrder !== 'edges-first' &&
    options.elementOrder !== 'colored'
  )
    throw new RangeError('invalid soft element order');
  if (options.volumePreservation !== undefined)
    bool('volumePreservation', options.volumePreservation);
  if (options.maxVolumeCorrectionSpeed !== undefined)
    scalar('maxVolumeCorrectionSpeed', options.maxVolumeCorrectionSpeed, 'nonNegative');
  const pins = new Set(Array.from(pinned, (i) => index(n, i)));
  if (pins.size !== pinned.length) throw new RangeError('duplicate pin');
  const { particleMass, mass, masses: given } = options;
  if ([particleMass, mass, given].filter((v) => v !== undefined).length > 1)
    throw new RangeError('multiple particle mass specifications');
  const masses =
    given !== undefined
      ? readValue('masses', given, { components: n, rule: 'positive' })
      : new Array<number>(n).fill(
          scalar(
            'particle mass',
            mass !== undefined
              ? scalar('mass', mass) / n
              : particleMass === undefined
                ? 1
                : particleMass
          )
        );
  if (
    masses.some((m) => !Number.isFinite(1 / m)) ||
    !Number.isFinite(masses.reduce((a, b) => a + b))
  )
    throw new RangeError('invalid mass scale');
  const edges: SoftEdge[] = [];
  const pairs = new Set<string>();
  function edge(a: number, b: number, bend: boolean, generated = false) {
    const key = softPair(a, b);
    if (pairs.has(key)) {
      if (generated) return;
      throw new RangeError('duplicate soft edge');
    }
    pairs.add(key);
    const originalLength = scalar('edge length', length(sub(rest[b]!, rest[a]!)));
    edges.push({
      a,
      b,
      bend,
      originalLength,
      restLength: originalLength,
      hertz: null,
      dampingRatio: null,
      tearResistance: 1,
      stress: 0,
      impulse: 0,
      retainedImpulse: 0,
      active: true,
    });
  }
  for (const ids of options.edges ?? []) {
    const pair = list(ids, 2, n);
    edge(pair[0]!, pair[1]!, false);
  }
  const addPairs = (ids: number[]) => {
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++)
        edge(Math.min(ids[i]!, ids[j]!), Math.max(ids[i]!, ids[j]!), false, true);
  };
  const cells: SoftCell[] = [];
  for (const raw of options.cells ?? []) {
    const nodes = list(raw, dims + 1, n);
    const { value } = simplex(nodes.map((i) => rest[i]!));
    if (value < 0) [nodes[1], nodes[2]] = [nodes[2]!, nodes[1]!];
    addPairs(nodes);
    cells.push({
      nodes,
      restVolume: scalar('cell measure', Math.abs(value)),
      stiffnessScale: 1,
      tearResistance: 1,
      stress: 0,
      active: true,
    });
  }
  if (cells.length && options.surface !== undefined)
    throw new RangeError('surface is inferred from cells');
  const surface = cells.length
    ? exterior(cells.map((c) => c.nodes))
    : (options.surface ?? []).map((face) => list(face, dims, n));
  for (const face of surface) addPairs(face);
  for (const ids of options.bendEdges ?? []) {
    const pair = list(ids, 2, n);
    edge(pair[0]!, pair[1]!, true);
  }
  if (options.edgeOverrides !== undefined) {
    if (!Array.isArray(options.edgeOverrides)) throw new RangeError('expected edge overrides');
    const seen = new Set<number>();
    for (const patch of options.edgeOverrides) {
      fields('edge override', patch, ['edge', 'hertz', 'dampingRatio', 'tearResistance']);
      const i = patch.edge;
      if (!Number.isInteger(i) || !edges[i] || seen.has(i))
        throw new RangeError('invalid or duplicate soft edge override');
      seen.add(i);
      configureEdge(edges[i]!, patch);
    }
  }
  if (options.dihedrals !== undefined && (dims !== 3 || !Array.isArray(options.dihedrals)))
    throw new RangeError('expected an array of 3D dihedral hinges');
  const unique = new Set<string>();
  const dihedrals = (options.dihedrals ?? []).map((ids) => {
    const nodes = list(ids, 4, n);
    const key = softPair(nodes[0]!, nodes[1]!) + '|' + softPair(nodes[2]!, nodes[3]!);
    if (unique.has(key)) throw new RangeError('duplicate dihedral hinge');
    unique.add(key);
    const angle = foldAngle(nodes.map((i) => rest[i]!));
    if (!angle || !Number.isFinite(angle.value)) throw new RangeError('degenerate dihedral hinge');
    return { nodes, restAngle: angle.value, active: true };
  });
  const restVolume = isClosed(surface)
    ? scalar('rest volume', Math.abs(enclosed(rest, surface).value), 'nonNegative')
    : 0;
  const volumeFactor =
    suppliedFactor === undefined
      ? options.volumePreservation !== undefined && restVolume
        ? 1
        : 0
      : suppliedFactor;
  if ((volumeFactor || options.volumePreservation) && !restVolume)
    throw new RangeError('volume preservation requires a closed surface');
  fields('soft collider', collider, [
    'friction',
    'contactSkin',
    'restitution',
    'collisionGroups',
    'solverGroups',
    'sensor',
    'contactForceThreshold',
    'hitSpeedThreshold',
  ]);
  const descriptor: ColliderDescriptor = {
    ...collider,
    shape: { type: dims === 2 ? 'circle' : 'sphere', radius: particleRadius || 1 },
    density: 1,
    contributesMass: false,
  };
  if (particleRadius || options.collider !== undefined) {
    const scratch = createWorld({ dims });
    addCollider(scratch, addBody(scratch, { type: 'static' }), descriptor);
  }
  const elastic = elasticity(
    options.elasticity === undefined ? false : options.elasticity,
    cells.length
  );
  const colliders: ColliderHandle[] = [];
  const particles = rest.map((position, i) => {
    const body = addBody(world, {
      type: pins.has(i) ? 'kinematic-position' : 'dynamic',
      position,
      mass: masses[i]!,
      enabled,
      linearDamping,
      gravityScale,
    });
    if (!pins.has(i)) setAxisLocks(world, body, { rotation: true });
    if (particleRadius) colliders.push(addCollider(world, body, descriptor));
    return body;
  });
  return {
    world,
    particles,
    colliders,
    ...(!particleRadius && options.collider && { surfaceMaterial: structuredClone(collider) }),
    masses,
    rest,
    edges,
    cells,
    dihedrals,
    surface,
    ...(!surface.length && !cells.length && { edgeSurface: true }),
    selfContacts,
    ...(options.additionalPgsIterations !== undefined && {
      additionalPgsIterations: options.additionalPgsIterations,
    }),
    ...(options.canSleep !== undefined && { canSleep }),
    restVolume,
    volumeFactor,
    ...(options.elementOrder !== undefined && { elementOrder: options.elementOrder }),
    ...(options.volumePreservation !== undefined && {
      volumePreservation: options.volumePreservation,
    }),
    ...(options.maxVolumeCorrectionSpeed !== undefined && {
      maxVolumeCorrectionSpeed: options.maxVolumeCorrectionSpeed,
    }),
    material: config,
    shapeMatching,
    elasticity: elastic,
    attachments: new Map(),
    topologyVersion: 0,
  };
}

/** Whether the particle belongs to a current boundary facet. */
export function isSoftParticleOnSurface(s: SoftBody, i: number) {
  particle(s, i);
  return s.surface.some((f) => f.includes(i));
}

/** Whether an accepted tear damaged this particle or its source. */
export function isSoftParticleDamaged(s: SoftBody, i: number) {
  particle(s, i);
  return softDamage(s)?.has(i) ?? false;
}

function particle(s: SoftBody, i: number): BodyHandle {
  const body = s.particles[index(s.particles.length, i)]!;
  if (!hasBody(s.world, body)) throw new RangeError('missing soft particle');
  return body;
}

// Removing an external body also removes the joint from the world.
function attached(s: SoftBody, i: number) {
  const handle = s.attachments.get(i);
  if (handle === undefined) return false;
  if (getJoint(s.world, handle)) return true;
  s.attachments.delete(i);
  return false;
}

/** Pin or release a particle by index. */
export function setSoftPinned(s: SoftBody, i: number, pinned: boolean): void {
  const body = particle(s, i);
  if (bool('pinned', pinned) === (getBodyType(s.world, body) === 'kinematic-position')) return;
  if (pinned && attached(s, i)) throw new RangeError('detach the particle before pinning it');
  setBodyType(s.world, body, pinned ? 'kinematic-position' : 'dynamic');
  if (!pinned) {
    setMassProperties(s.world, body, s.masses[i]!, s.world.dims === 2 ? [1] : [1, 1, 1]);
    setAxisLocks(s.world, body, { rotation: true });
  }
}

/** A pinned particle moves over the next step and then holds its new position. */
export function setSoftTarget(s: SoftBody, i: number, target: NumericInput) {
  setKinematicTarget(s.world, particle(s, i), target);
}

/** Bind a free particle at its current world position. The rigid body receives the reaction. */
export function attachSoftParticle(s: SoftBody, i: number, body: BodyHandle): JointHandle {
  const node = particle(s, i);
  if (s.particles.includes(body) || attached(s, i) || getBodyType(s.world, node) !== 'dynamic')
    throw new RangeError('expected a free particle and an external body');
  const h = addJoint(s.world, {
    type: 'spherical',
    bodyA: node,
    bodyB: body,
    anchorA: getPosition(s.world, node),
  });
  s.attachments.set(i, h);
  return h;
}

/** Detach a particle and report whether the body changed. */
export function detachSoftParticle(s: SoftBody, i: number): boolean {
  particle(s, i);
  const handle = s.attachments.get(i);
  if (handle === undefined) return false;
  if (getJoint(s.world, handle)) removeJoint(s.world, handle);
  return s.attachments.delete(i);
}

/** Remove every particle, its collider and any attached joints. */
export function removeSoftBody(s: SoftBody) {
  removeSoftProxies(s);
  for (const node of s.particles) if (hasBody(s.world, node)) removeBody(s.world, node);
  s.attachments.clear();
}

/** Read a copy suitable for rendering or quantitative diagnostics. */
export function softState(s: SoftBody) {
  const positions = s.particles.map((h) => Array.from(getPosition(s.world, h)));
  const velocities = s.particles.map((h) => Array.from(getLinearVelocity(s.world, h)));
  const mass = s.masses.reduce((a, b) => a + b);
  const center = positions[0]!.map((_, k) =>
    positions.reduce((sum, p, i) => sum + p[k]! * (s.masses[i]! / mass), 0)
  );
  const volume = s.restVolume ? Math.abs(enclosed(positions, s.surface).value) : 0;
  const invertedCells: number[] = [];
  for (const [i, cell] of s.cells.entries())
    if (cell.active && simplex(cell.nodes.map((j) => positions[j]!)).value <= 0)
      invertedCells.push(i);
  return { positions, velocities, mass, center, volume, invertedCells };
}

/** Signed relative permanent change of a spring's authored length. */
export function softEdgePlasticStrain(s: SoftBody, i: number) {
  if (!Number.isInteger(i) || !s.edges[i]) throw new RangeError('invalid soft edge');
  const e = s.edges[i]!;
  return e.restLength / e.originalLength - 1;
}

/** Restore the original rest geometry of the constraints. */
export function resetSoftPlasticity(s: SoftBody) {
  clearCellFlow(s);
  for (const e of s.edges) e.restLength = e.originalLength;
}

/** Check the shared particle activation state. Partial disabling is unsupported. */
export function isSoftBodyEnabled(s: SoftBody) {
  const first = isBodyEnabled(s.world, s.particles[0]!);
  for (const h of s.particles)
    if (isBodyEnabled(s.world, h) !== first)
      throw new RangeError('disabled soft particle in an active lattice');
  return first;
}

/** Pause or resume all particles as a unit. Velocities and queued tears survive the change. */
export function setSoftBodyEnabled(s: SoftBody, enabled: boolean) {
  if (typeof enabled !== 'boolean') throw new TypeError('soft enabled must be boolean');
  // A stale handle must fail before any other particle has been changed.
  for (const h of s.particles) isBodyEnabled(s.world, h);
  for (const h of s.particles) setBodyEnabled(s.world, h, enabled);
}

/**
 * Update the lattice's extra velocity iterations. Rapier 0.21.0 rebuilds
 * island budgets after the next step. Use immediate to take effect before it.
 */
export function setSoftBodyAdditionalPgsIterations(
  s: SoftBody,
  count: number,
  timing: 'after-step' | 'immediate' = 'after-step'
) {
  checkSoftIterations(s.world, count);
  if (timing === 'immediate') {
    s.additionalPgsIterations = count;
    delete s.pendingPgsIterations;
  } else if (timing === 'after-step') s.pendingPgsIterations = count;
  else throw new RangeError('invalid soft iteration timing');
}
