/** Four- and eight-node absolute nodal coordinate shells. */
import {
  initializeBrick,
  brickLocation,
  type AncfBrickCell,
  type AncfBrickOptions,
  type AncfBrick,
  type SparseAncfBrick,
} from './ancf-brick';
import { prepareAssumed, assumedAssembly, assumedState, modeValues } from './ancf-shell-3423';
import { brickParameters } from './ancf-brick-shape';
export {
  ancfBrickFace,
  ancfBrickPointLoad,
  type AncfBrickCell,
  type AncfBrickNode,
  type AncfBrickElement,
  type AncfBrickOptions,
  type AncfBrickBoundary,
  type AncfBrick,
  type SparseAncfBrick,
} from './ancf-brick';
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import { fields, finite, scalar, vector } from './common';
import { layerAt, prepareLayers, type AncfBeamOrthotropy } from './ancf-beam-material';
import { ancfMaterialAssembly, ancfPointState } from './ancf-beam-element';
import { cross } from './ancf-beam-kinematics';
import {
  shellDepth,
  shellJacobian,
  shellStation,
  shellInertia,
  shellPoints,
  shellCoordinates,
  layerCoordinate,
  type AncfShellPanel,
  type ShellGeometry,
} from './ancf-shell-element';
import {
  prepareShellSurfaces,
  shellLoadResponse,
  shellSurfaceAssembly,
  commitShellSurfaces,
  type AncfShellSurfaceLoad,
  type ShellSurfaceState,
  type AncfShellLoadOrder,
} from './ancf-shell-surface';
export type { AncfShellSurfaceLoad, AncfShellLoadOrder } from './ancf-shell-surface';
import {
  prepareShellContact,
  attachShellPatches,
  shellContact,
  shellContactAssembly,
  type ShellSphereState,
  type AncfShellSphereContact,
} from './ancf-shell-contact';
export {
  closestAncfShell,
  type AncfShellSphereContact,
  type AncfShellSphere,
  type AncfShellGeometry,
  type AncfShellPatches,
  type AncfShellContactPoint,
} from './ancf-shell-contact';
import { absoluteNodes, solveAbsolute, solveSparseAbsolute } from './ancf-system';
import { eigenmodes } from './modes';
import { sparseLinearModes, type SparseModeOptions } from './sparse-modes';
import type { TrialRate } from './nonlinear';
import {
  denseTangent,
  sparseTangent,
  type SpatialAdd,
  type SparseSpatialSolverOptions,
} from './spatial-linear';
import type { Structure } from './structure';
import type { SolidSolverOptions } from './solid';
export type { AncfShellPanel } from './ancf-shell-element';

/** Position followed by three dimensionless material derivatives, all in world axes. */
export interface AncfShellNode {
  readonly position: readonly number[];
  readonly gradientX: readonly number[];
  readonly gradientY: readonly number[];
  readonly gradientZ: readonly number[];
  /** Twelve entries, ordered position, gradientX, gradientY, gradientZ. */
  readonly fixed?: readonly boolean[];
  readonly prescribed?: readonly number[];
  readonly velocity?: readonly number[];
  /** Translational force (N) and conjugate gradient forces (N m). */
  readonly load?: readonly number[];
  readonly mass?: number;
}
/** Position, thickness gradient and second thickness derivative in world axes. */
export interface AncfShell3833Node {
  readonly position: readonly number[];
  readonly gradientZ: readonly number[];
  /** Second derivative with respect to thickness in inverse metres. */
  readonly curvatureZ: readonly number[];
  /** Nine entries ordered position, gradientZ, curvatureZ. */
  readonly fixed?: readonly boolean[];
  readonly prescribed?: readonly number[];
  readonly velocity?: readonly number[];
  /** Translational force (N), gradient force (N m) and curvature force (N m²). */
  readonly load?: readonly number[];
  readonly mass?: number;
}
/** Isotropic or orthotropic three-dimensional elastic ply. */
export type AncfShellLayer = {
  readonly thickness: number;
  readonly density: number;
  /** In-plane rotation of the material axes, in radians. */
  readonly angle?: number;
  /** Green strain-rate damping coefficient, in seconds. */
  readonly alphaDamp?: number;
} & (
  | { readonly young: number; readonly poisson: number; readonly orthotropic?: never }
  | { readonly orthotropic: AncfBeamOrthotropy; readonly young?: never; readonly poisson?: never }
);
export interface AncfShellElement {
  /** Counter-clockwise corners A–D, followed for 3833 by AB, BC, CD and DA edge nodes. */
  readonly nodes: readonly number[];
  /** Nominal material dimensions in metres. */
  readonly lengthX: number;
  readonly lengthY: number;
  /** From negative to positive material Z. */
  readonly layers: readonly AncfShellLayer[];
  /** Signed shift of the complete laminate from the nodal surface, in metres. */
  readonly midsurfaceOffset?: number;
  /** Local section axes and physical ply positions (default), or Chrono 10 replay. */
  readonly formulation?: 'section' | 'chrono-10';
  /** Standard and full stations per ply are 2³ and 3³ for 3423, 4×4×2 and 7×7×3 for 3443, 3×3×2 and 5×5×5 for 3833. */
  readonly integration?: 'standard' | 'full';
  /** Uniform follower pressure in Pa at the stack center. */
  readonly followerPressure?: number;
  readonly pressureArea?: 'current' | 'reference';
  readonly pressureNormal?: 'geometric' | 'director';
  readonly pressureOrder?: AncfShellLoadOrder;
}
export interface AncfShellOptions {
  readonly family?: '3443';
  readonly nodes: readonly AncfShellNode[];
  readonly elements: readonly AncfShellElement[];
  /** Additional pressure, traction and couple distributions at specified depths. */
  readonly surfaceLoads?: readonly AncfShellSurfaceLoad[];
  /** Optional prescribed or inertial rigid spheres on the shell. */
  readonly sphereContact?: AncfShellSphereContact;
  /** Only select native active-node packing to reproduce Chrono 10 results. */
  readonly loadAssembly?: 'consistent' | 'chrono-10';
  readonly gravity?: readonly number[];
  readonly damping?: number;
}
export interface AncfShell3833Options extends Omit<AncfShellOptions, 'nodes' | 'family'> {
  readonly family: '3833';
  readonly nodes: readonly AncfShell3833Node[];
}
// The 3423 has an independent position and one director at each corner.
export interface AncfShell3423Node extends Omit<
  AncfShellNode,
  'gradientX' | 'gradientY' | 'fixed' | 'load'
> {
  /** Six restraints in position then gradientZ order. */
  readonly fixed?: readonly boolean[];
  /** Translational forces (N) then conjugate director loads (N m). */
  readonly load?: readonly number[];
}
export interface AncfShell3423Options extends Omit<AncfShellOptions, 'nodes' | 'family'> {
  readonly family: '3423';
  readonly nodes: readonly AncfShell3423Node[];
}
export type AncfShellInput =
  AncfShellOptions | AncfShell3423Options | AncfShell3833Options | AncfBrickOptions;
export interface AncfShell
  extends ShellSurfaceState, Omit<Structure, 'type' | 'stiffness' | 'elements'> {
  readonly type: 'ancf-shell';
  readonly family: '3423' | '3443' | '3833' | '3843';
  /** For 3843 the elements array contains only the exterior faces. */
  readonly bricks?: readonly AncfBrickCell[];
  readonly dofsPerNode: 12 | 9 | 6;
  readonly elements: readonly AncfShellPanel[];
  /** Number of ANCF nodes. Six coordinates per sphere follow all shell blocks. */
  readonly shellNodes: number;
  readonly sphereContact?: ShellSphereState;
  readonly massMatrix: CsrMatrix;
  /** Diagonal of the consistent inertia, including gradients. */
  readonly mass: Float64Array;
  readonly totalMass: number;
  readonly previousLoad: Float64Array;
  readonly prescribed: Float64Array;
}
export interface SparseAncfShell extends Omit<AncfShell, 'type'> {
  readonly type: 'sparse-ancf-shell';
}
type Model = AncfShell | SparseAncfShell;
const xyz = [0, 1, 2];
function panel(
  input: AncfShellElement,
  rest: Float64Array,
  family: '3423' | '3443' | '3833'
): AncfShellPanel {
  fields('ANCF shell element', input, [
    'nodes',
    'layers',
    'lengthX',
    'lengthY',
    'midsurfaceOffset',
    'formulation',
    'integration',
    'followerPressure',
    'pressureArea',
    'pressureNormal',
    'pressureOrder',
  ]);
  const {
    nodes,
    layers,
    formulation = 'section',
    integration = 'standard',
    midsurfaceOffset = 0,
  } = input;
  const count = family === '3833' ? 8 : 4;
  const stride = family === '3423' ? 6 : count === 8 ? 9 : 12;
  if (
    !Array.isArray(nodes) ||
    nodes.length !== count ||
    new Set(nodes).size !== count ||
    !Array.from(nodes).every((i) => Number.isSafeInteger(i) && i >= 0 && stride * i < rest.length)
  )
    throw new RangeError(
      'Expected ' + (count === 8 ? 'eight' : 'four') + ' distinct ANCF shell nodes'
    );
  if (formulation !== 'section' && formulation !== 'chrono-10')
    throw new TypeError('Unknown ANCF shell formulation');
  if (integration !== 'standard' && integration !== 'full')
    throw new TypeError('Unknown ANCF shell integration');
  if (!Array.isArray(layers) || !layers.length)
    throw new TypeError('Expected at least one ANCF shell layer');
  const lengthX = scalar('lengthX', input.lengthX),
    lengthY = scalar('lengthY', input.lengthY);
  const section = prepareLayers({
    nodes,
    length: lengthX,
    width: lengthY,
    layers: layers.map((l: AncfShellLayer) => {
      fields('ANCF shell layer', l, [
        'thickness',
        'density',
        'young',
        'poisson',
        'orthotropic',
        'angle',
        'alphaDamp',
      ]);
      const { angle = 0, ...material } = l;
      const half =
        scalar('angle', angle, 'finite') *
        (family !== '3423' && formulation === 'chrono-10' ? -0.5 : 0.5);
      return { ...material, materialRotation: [Math.cos(half), 0, 0, Math.sin(half)] };
    }),
  });
  const geometry: ShellGeometry = {
    family,
    lengthX,
    lengthY,
    thickness: section.height,
    midsurfaceOffset: scalar('midsurfaceOffset', midsurfaceOffset, 'finite'),
    formulation,
    integration,
  };
  const dofs = nodes.flatMap((i) => Array.from({ length: stride }, (_, j) => stride * i + j));
  const initial = shellCoordinates(rest, dofs);
  // Chrono 10 rotates the in-plane and transverse blocks of the
  // 3443 stiffness in opposite senses. Resolve both in the in-plane
  // basis, where the principal transverse shear axes are at 2*angle.
  const plies = section.layers.map((layer, i) => {
    if (family === '3423' || formulation !== 'chrono-10' || !layer.orthotropic) return layer;
    const a = layers[i]!.angle ?? 0;
    const c = Math.cos(2 * a),
      s = Math.sin(2 * a);
    const { shearZ: g13, shear: g23 } = layer;
    return {
      ...layer,
      shearZ: c * c * g13 + s * s * g23,
      shear: s * s * g13 + c * c * g23,
      shearCoupling: c * s * (g13 - g23),
    };
  });
  const depth = shellDepth(geometry, plies);
  const determinant = shellJacobian(geometry, initial, depth);
  const e = {
    ...geometry,
    nodes: nodes.slice(),
    dofs,
    initial,
    depth,
    determinant,
    layers: plies,
    points: plies.flatMap((l) => shellPoints(geometry, initial, l)),
  };
  return family === '3423' ? { ...e, assumed: prepareAssumed(e) } : e;
}

function initialize(options: AncfShellInput, sparse: boolean) {
  if (options?.family === '3843') return initializeBrick(options, sparse);
  fields('ANCF shell', options, [
    'family',
    'nodes',
    'elements',
    'gravity',
    'damping',
    'surfaceLoads',
    'sphereContact',
    'loadAssembly',
  ]);
  if (
    !Array.isArray(options.nodes) ||
    options.nodes.length < 4 ||
    (!sparse && options.nodes.length > 128)
  )
    throw new RangeError('Expected four or more nodes and at most 128 for a dense ANCF shell');
  if (!Array.isArray(options.elements) || !options.elements.length)
    throw new RangeError('Expected ANCF shell elements');
  const { family = '3443' } = options;
  if (family !== '3423' && family !== '3443' && family !== '3833')
    throw new RangeError('Invalid ANCF shell family');
  const dofsPerNode: 6 | 9 | 12 = family === '3423' ? 6 : family === '3833' ? 9 : 12;
  const shellNodes = options.nodes.length;
  const size = dofsPerNode * shellNodes;
  const sphereContact =
    options.sphereContact === undefined
      ? undefined
      : prepareShellContact(options.sphereContact, size, options.elements.length, family);
  if (!sparse && size + 6 * (sphereContact?.spheres.length ?? 0) > 1536)
    throw new RangeError('Dense ANCF shell with spheres accepts at most 1536 coordinates');
  const build = absoluteNodes(
    options,
    family === '3423'
      ? ['position', 'gradientZ']
      : family === '3833'
        ? ['position', 'gradientZ', 'curvatureZ']
        : ['position', 'gradientX', 'gradientY', 'gradientZ'],
    'shell',
    sphereContact?.spheres
  );
  const elements = options.elements.map((input: AncfShellElement) => {
    const e = panel(input, build.rest.subarray(0, size), family);
    build.addMass(e.dofs, shellInertia(e));
    return e;
  });
  if (family === '3833') {
    const edges = new Map<string, number>();
    for (const { nodes } of elements)
      for (let j = 0; j < 4; j++) {
        const a = nodes[j]!,
          b = nodes[(j + 1) % 4]!,
          mid = nodes[j + 4]!;
        const key = Math.min(a, b) + '/' + Math.max(a, b);
        if (edges.has(key) && edges.get(key) !== mid)
          throw new RangeError('Inconsistent shared ANCF shell edge node');
        edges.set(key, mid);
      }
  }
  return {
    ...build.finish(),
    family,
    dofsPerNode,
    elements,
    shellNodes,
    ...(sphereContact && { sphereContact: attachShellPatches(sphereContact, elements) }),
    ...prepareShellSurfaces(options, elements),
  };
}
/** Prepare a dense ANCF shell with consistent translational and gradient inertia. */
export function createAncfShell(options: AncfShellInput): AncfShell {
  return { type: 'ancf-shell', ...initialize(options, false) };
}
/** Prepare a sparse ANCF shell. */
export function createSparseAncfShell(options: AncfShellInput): SparseAncfShell {
  return { type: 'sparse-ancf-shell', ...initialize(options, true) };
}
/** Prepare a dense fully parameterized volume mesh with automatically exposed faces. */
export function createAncfBrick(options: Omit<AncfBrickOptions, 'family'>): AncfBrick {
  return { type: 'ancf-shell', ...initializeBrick({ ...options, family: '3843' }, false) };
}
/** Prepare a sparse 3843 mesh using consistent inertia. */
export function createSparseAncfBrick(options: Omit<AncfBrickOptions, 'family'>): SparseAncfBrick {
  return { type: 'sparse-ancf-shell', ...initializeBrick({ ...options, family: '3843' }, true) };
}
function check(s: Model, u: Float64Array) {
  if (u.length !== s.rest.length)
    throw new RangeError('Expected one value per ANCF shell or sphere coordinate');
  finite(u);
}
function localState(e: AncfShellPanel, displacement: Float64Array) {
  const u = shellCoordinates(displacement, e.dofs);
  const q = e.initial.map((p, i) => p.map((x, j) => x + u[i]![j]!));
  shellJacobian(e, q, e.depth, e.determinant);
  return u;
}
function assemble(s: Model, u: Float64Array, add: SpatialAdd, rate?: TrialRate, D?: SpatialAdd) {
  check(s, u);
  if (rate) check(s, rate.velocity);
  const internal = new Float64Array(s.rest.length);
  let strainEnergy = 0,
    materialPower = 0;
  // A fully prescribed panel at rest contributes zero material force.
  // Skip its quadrature only in the transient residual, never when a
  // caller asks for the full stiffness or damping matrix.
  const prescribed = !s.free.length && rate && rate.inverseStep > 0 && !D;
  for (const e of s.bricks ?? s.elements) {
    if (prescribed && e.dofs.every((i) => u[i] === 0 && rate.velocity[i] === 0)) continue;
    const v =
      rate && e.layers.some((l) => l.alphaDamp > 0)
        ? shellCoordinates(rate.velocity, e.dofs)
        : undefined;
    const du = localState(e, u);
    const r = e.assumed
      ? assumedAssembly(e, e.assumed, du, v, internal, add, rate?.inverseStep ?? 0, D)
      : ancfMaterialAssembly(e, du, v, true, internal, add, rate?.inverseStep ?? 0, D);
    strainEnergy += r.energy;
    materialPower += r.power;
  }
  return {
    internal: finite(internal),
    strainEnergy: scalar('shell energy', strainEnergy, 'finite'),
    materialPower: scalar('material power', materialPower, 'finite'),
  };
}
function response(s: Model, u: Float64Array, v: Float64Array, add: SpatialAdd, D: SpatialAdd) {
  const result = assemble(s, u, add, { velocity: v, inverseStep: 0 }, D);
  const momentum = s.massMatrix.matvec(Array.from(v));
  const kinetic = 0.5 * v.reduce((sum, x, i) => sum + x * momentum[i]!, 0);
  return { ...result, kinetic: scalar('kinetic energy', kinetic, 'finite') };
}
/** Generalized resistance, position and velocity tangents and energies. */
export function ancfShellResponse(s: AncfShell, u = s.displacement, velocity = s.velocity) {
  const K = denseTangent(s.rest.length),
    D = denseTangent(s.rest.length);
  return {
    ...response(s, u, velocity, K.add, D.add),
    tangent: K.finish(),
    dampingMatrix: D.finish(),
  };
}
/** Equivalent sparse response with CSR tangents. */
export function sparseAncfShellResponse(
  s: SparseAncfShell,
  u = s.displacement,
  velocity = s.velocity
) {
  const K = sparseTangent(s.rest.length),
    D = sparseTangent(s.rest.length);
  return {
    ...response(s, u, velocity, K.add, D.add),
    tangent: K.finish(),
    dampingMatrix: D.finish(),
  };
}

function location(s: Model, index: number, xi: number, eta: number, zeta: number, ply?: number) {
  if (!Number.isSafeInteger(index) || !s.elements[index])
    throw new RangeError('Invalid ANCF shell element');
  const e = s.elements[index]!;
  for (const t of [xi, eta, zeta])
    if (Math.abs(scalar('natural coordinate', t, 'finite')) > 1)
      throw new RangeError('Point outside ANCF shell');
  if (e.boundary) {
    if (zeta !== 0 || (ply !== undefined && ply !== 0))
      throw new RangeError('Use zeta zero on a brick boundary');
    const t = brickParameters(e.boundary, (xi + 1) / 2, (eta + 1) / 2);
    return brickLocation(s, e.boundary.brick, 2 * t[0]! - 1, 2 * t[1]! - 1, 2 * t[2]! - 1);
  }
  let z = (zeta * e.thickness) / 2;
  const layer = ply === undefined ? layerAt(e.layers, z) : e.layers[ply];
  if (!layer) throw new RangeError('Invalid ANCF shell layer');
  z = ply === undefined ? z + e.midsurfaceOffset : layerCoordinate(e, layer, zeta);
  const p = shellStation(e, e.initial, (xi + 1) / 2, (eta + 1) / 2, z, layer);
  return { e, p, z, layer };
}
function materialPoint(s: Model, { e, p, z, layer }: ReturnType<typeof location>, tied = false) {
  const u = localState(e, finite(s.displacement)),
    v = shellCoordinates(finite(s.velocity), e.dofs);
  const assumed = e.assumed ? assumedState(e, e.assumed, p, layer, z, u, v, tied) : undefined;
  const state = ancfPointState(p, z, u, v, tied ? { ...layer, alphaDamp: 0 } : layer, assumed);
  const transform = (a: number[][]) =>
    xyz.map((i) =>
      xyz.map((j) => {
        let sum = 0;
        for (const r of xyz)
          for (const c of xyz) sum += p.basis[r]![i]! * a[r]![c]! * p.basis[c]![j]!;
        return sum;
      })
    );
  const interpolate = (x: Float64Array) =>
    xyz.map((k) => p.N.reduce((v, w, i) => v + w * x[e.dofs[3 * i + k]!]!, 0));
  const rest = interpolate(s.rest);
  const c = state.cauchy;
  const cauchyVonMises = Math.sqrt(
    xyz.reduce((sum, i) => {
      const j = (i + 1) % 3;
      return sum + 0.5 * (c[i]![i]! - c[j]![j]!) ** 2 + 3 * c[i]![j]! ** 2;
    }, 0)
  );
  return {
    ...state,
    cauchyVonMises,
    position: interpolate(s.displacement).map((x, k) => rest[k]! + x),
    velocity: interpolate(s.velocity),
    referenceStrain: transform(state.strain),
    referenceStress: transform(state.stress),
  };
}
/** Query a 3843 volume point in normalized coordinates in [-1,1]³.
 * referenceJacobian is the reference volume per unit normalized volume. */
export function ancfBrickPoint(s: Model, index: number, xi: number, eta: number, zeta: number) {
  const x = brickLocation(s, index, xi, eta, zeta);
  return {
    ...materialPoint(s, x),
    referenceJacobian: (x.p.jacobian * x.e.lengthX * x.e.lengthY * x.e.lengthZ) / 8,
  };
}
/** Evaluate a material point. Coordinates range from −1 to +1 across the
 * entire element. At an interface the positive-Z ply supplies the stress. */
export function ancfShellPoint(s: Model, index: number, xi: number, eta: number, zeta = 0) {
  return materialPoint(s, location(s, index, xi, eta, zeta));
}
/** Evaluate a specific ply at its own normalized thickness coordinate. */
export function ancfShellLayerPoint(
  s: Model,
  index: number,
  layer: number,
  xi: number,
  eta: number,
  zeta = 0
) {
  if (!Number.isSafeInteger(layer) || layer < 0) throw new RangeError('Invalid ANCF shell layer');
  return materialPoint(s, location(s, index, xi, eta, zeta, layer));
}
/** Assumed natural strain and its elastic stress before enhancement,
 * at a normalized whole-panel point in the requested 3423 material.
 * Use ancfShellLayerPoint for the actual enhanced state of a ply. */
export function ancfShellTiedPoint(
  s: Model,
  index: number,
  layer: number,
  xi: number,
  eta: number,
  zeta = 0
) {
  const at = location(s, index, xi, eta, zeta);
  const l = at.e.layers[layer];
  if (!at.e.assumed || !Number.isSafeInteger(layer) || !l)
    throw new RangeError('Expected a 3423 shell layer');
  // The native section diagnostic evaluates the unrotated chart.
  const material =
    at.e.formulation === 'chrono-10'
      ? {
          ...l,
          materialAxes: [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
        }
      : l;
  const p = shellStation(at.e, at.e.initial, (xi + 1) / 2, (eta + 1) / 2, at.z, material);
  return materialPoint(s, { ...at, layer: l, p }, true);
}
/** Five condensed enhanced strain coefficients and rates in a 3423 layer. */
export function ancfShellStrainModes(s: Model, index: number, layer: number) {
  const e = s.elements[index];
  if (
    !Number.isSafeInteger(index) ||
    !e?.assumed ||
    !Number.isSafeInteger(layer) ||
    !e.layers[layer]
  )
    throw new RangeError('Expected a 3423 shell layer');
  return modeValues(
    e.assumed.modes[layer]!,
    e.initial,
    localState(e, finite(s.displacement)),
    shellCoordinates(finite(s.velocity), e.dofs)
  );
}
/** Work-conjugate generalized load from a concentrated world force at a material point. */
export function ancfShellPointLoad(
  s: Model,
  index: number,
  xi: number,
  eta: number,
  zeta: number,
  force: readonly number[]
) {
  const { e, p } = location(s, index, xi, eta, zeta);
  const f = vector('force', force),
    load = new Float64Array(s.rest.length);
  for (const [i, id] of e.dofs.entries()) load[id] = p.N[Math.floor(i / 3)]! * f[i % 3]!;
  return finite(load);
}
/** Sum moments of the conjugate derivative forces about a node. */
export function ancfShellMoment(s: Model, node: number, load = s.load) {
  check(s, load);
  if (!Number.isSafeInteger(node) || node < 0 || node >= s.shellNodes)
    throw new RangeError('Invalid ANCF shell node');
  const moment = [0, 0, 0];
  for (let d = 3; d < s.dofsPerNode; d += 3) {
    const i = s.dofsPerNode * node + d;
    const m = cross(
      xyz.map((k) => s.rest[i + k]! + s.displacement[i + k]!),
      Array.from(load.slice(i, i + 3))
    );
    for (const k of xyz) moment[k]! += m[k]!;
  }
  return moment;
}
/** Additional nodal forces from pressure, traction and couples, plus d(force)/du. */
export function ancfShellLoadResponse(s: AncfShell, u = s.displacement) {
  check(s, u);
  const matrix = denseTangent(s.rest.length);
  return { force: shellLoadResponse(s, u, matrix.add), tangent: matrix.finish() };
}
/** Distributed shell load and its generally nonsymmetric CSR derivative. */
export function sparseAncfShellLoadResponse(s: SparseAncfShell, u = s.displacement) {
  check(s, u);
  const matrix = sparseTangent(s.rest.length);
  return { force: shellLoadResponse(s, u, matrix.add), tangent: matrix.finish() };
}
/** Reduce a generalized load to a world force and moment about a point.
 * Defaults to support reactions at the current pose about the world origin. */
export function ancfShellResultant(
  s: Model,
  load = s.reaction,
  about: readonly number[] = [0, 0, 0],
  u = s.displacement
) {
  check(s, load);
  check(s, u);
  const origin = vector('about', about);
  const force = [0, 0, 0],
    moment = [0, 0, 0];
  for (let i = 0; i < s.dofsPerNode * s.shellNodes; i += 3) {
    const position = i % s.dofsPerNode === 0;
    const x = xyz.map((k) => s.rest[i + k]! + u[i + k]! - (position ? origin[k]! : 0));
    const couple = cross(x, Array.from(load.slice(i, i + 3)));
    for (const k of xyz) {
      if (position) force[k]! += load[i + k]!;
      moment[k]! += couple[k]!;
    }
  }
  for (const { dof: i } of s.sphereContact?.spheres ?? []) {
    const arm = xyz.map((k) => s.rest[i + k]! + u[i + k]! - origin[k]!);
    const couple = cross(arm, Array.from(load.slice(i, i + 3)));
    for (const k of xyz) {
      force[k]! += load[i + k]!;
      moment[k]! += couple[k]! + load[i + 3 + k]!;
    }
  }
  return { force: vector('force', force), moment: vector('moment', moment) };
}
function contactResponse(
  s: Model,
  u: Float64Array,
  dt: number | undefined,
  velocity: Float64Array,
  insert: SpatialAdd
) {
  check(s, u);
  if (dt !== undefined) check(s, velocity);
  const rate = dt === undefined ? undefined : { velocity, inverseStep: 1 / scalar('dt', dt) };
  return shellContact(s, u, rate, insert);
}
/** Combined shell and probe contact load. Passing a time step enables
 * friction and damping and differentiates with dv = du/dt. */
export function ancfShellContactResponse(
  s: AncfShell,
  u = s.displacement,
  dt?: number,
  velocity = s.velocity
) {
  const matrix = denseTangent(s.rest.length);
  return { ...contactResponse(s, u, dt, velocity, matrix.add), tangent: matrix.finish() };
}
/** Combined shell and probe contact load and its sparse derivative. */
export function sparseAncfShellContactResponse(
  s: SparseAncfShell,
  u = s.displacement,
  dt?: number,
  velocity = s.velocity
) {
  const matrix = sparseTangent(s.rest.length);
  return { ...contactResponse(s, u, dt, velocity, matrix.add), tangent: matrix.finish() };
}
/** Incremental static equilibrium. */
export function solveAncfShell(s: AncfShell, options: SolidSolverOptions = {}) {
  const report = solveAbsolute(
    s,
    assemble,
    options,
    undefined,
    shellSurfaceAssembly(s, false),
    shellContactAssembly(s)
  );
  commitShellSurfaces(s);
  return report;
}
/** Incremental static equilibrium with sparse LU. */
export function solveSparseAncfShell(s: SparseAncfShell, options: SparseSpatialSolverOptions = {}) {
  const report = solveSparseAbsolute(
    s,
    assemble,
    options,
    undefined,
    shellSurfaceAssembly(s, false),
    shellContactAssembly(s)
  );
  commitShellSurfaces(s);
  return report;
}
/** Implicit Euler including rate-dependent material response. */
export function stepAncfShell(s: AncfShell, dt: number, options: SolidSolverOptions = {}) {
  scalar('time', s.time + scalar('dt', dt));
  const report = solveAbsolute(
    s,
    assemble,
    options,
    dt,
    shellSurfaceAssembly(s, true),
    shellContactAssembly(s)
  );
  commitShellSurfaces(s);
  return report;
}
/** Implicit Euler with sparse LU. */
export function stepSparseAncfShell(
  s: SparseAncfShell,
  dt: number,
  options: SparseSpatialSolverOptions = {}
) {
  scalar('time', s.time + scalar('dt', dt));
  const report = solveSparseAbsolute(
    s,
    assemble,
    options,
    dt,
    shellSurfaceAssembly(s, true),
    shellContactAssembly(s)
  );
  commitShellSurfaces(s);
  return report;
}
/** Undamped structural modes. Contact and follower-load derivatives are excluded. */
export function ancfShellModes(s: AncfShell) {
  const K = denseTangent(s.rest.length);
  assemble(s, s.displacement, K.add);
  return eigenmodes(s.free, K.finish(), (i, j) => s.massMatrix.get(i, j));
}
/** Lowest undamped structural modes. Contact and follower-load derivatives are excluded. */
export function sparseAncfShellModes(
  s: SparseAncfShell,
  count: number,
  options: SparseModeOptions = {}
) {
  const K = sparseTangent(s.rest.length);
  assemble(s, s.displacement, K.add);
  return sparseLinearModes({ ...s, stiffness: K.finish() }, count, options);
}
