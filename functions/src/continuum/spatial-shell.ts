import {
  surfaceState,
  surfaceLaw,
  type SpatialSurfaceState,
  type SpatialShellSurfaceLoad,
} from './spatial-surface';
export {
  setSpatialShellSurfaceScale,
  spatialShellSurfaceResponse,
  sparseSpatialShellSurfaceResponse,
  type ShellHydrostaticLoad,
  type SpatialShellSurfaceLoad,
  type SpatialSurfaceState,
  type SpatialSurfaceResponse,
  type SparseSpatialSurfaceResponse,
} from './spatial-surface';
import { faceLaw, faceTies, type SpatialFaceTie, type SpatialFaceTies } from './spatial-face-tie';
import {
  readSphereContact,
  initializeSpheres,
  assembleSphereContact,
  validateSphereSweep,
  type ShellSphereContact,
  type ShellSphereResponse,
} from './shell-sphere';
export type {
  ShellSphere,
  ShellSphereContact,
  ShellSpherePoint,
  ShellSphereResponse,
} from './shell-sphere';
import type { SplineWorkspace } from './spline-rotation';
import { addPanelMass, shellKinetic } from './spatial-inertia';
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import type { CsrMatrix } from '@danielsimonjr/mathts-functions';
import {
  denseTangent,
  sparseTangent,
  type SpatialAdd,
  type SparseSpatialSolverOptions,
} from './spatial-linear';
import {
  assembleSelfContact,
  readSelfContact,
  validateContactSweep,
  type ShellSelfContact,
  type ShellContactResponse,
} from './shell-contact';
export type { ShellContactShear } from './shell-friction';
export type { ShellSelfContact, ShellContactResponse, ShellContactPoint } from './shell-contact';
import { fields, finite, scalar } from './common';
import {
  cohesiveInterfaces,
  assembleCohesive,
  type CohesiveInterface,
  type CohesiveLaw,
  type CohesiveResponse,
} from './cohesive';
export type { ShellSliding, ShellSlidingPoint } from './shell-sliding';
export type { CohesiveInterface, CohesiveLaw, CohesivePoint, CohesiveResponse } from './cohesive';
import {
  panelReference,
  referencePoint,
  tangentPlane,
  weighted,
  type PanelReference,
  type ReferencePoint,
} from './shell-reference';
import {
  integrateSection,
  plasticSection,
  type PlasticSection,
  type ShellPlasticity,
  type SpatialShellLayer,
  type SpatialShellElementResponse,
} from './shell-plastic';
export type {
  ShellHillYield,
  ShellPlasticity,
  ShellPlasticPoint,
  SpatialShellLayer,
  SpatialShellLayerResponse,
  SpatialShellSection,
  SpatialShellElementResponse,
} from './shell-plastic';
import {
  chronoOrthotropic,
  localSection,
  tangentRotations,
  reissnerGeometry,
  reissnerResponse,
  reissnerStiffness,
  shellField as field,
  type ShellField as Field,
} from './shell-reissner';
export type { ReissnerResponse } from './shell-reissner';
import { InvalidDeformation } from './nonlinear';
import {
  corners,
  facet,
  resultants,
  shape,
  type Facet,
  type ShellOptions,
  type ShellElement,
  type LayeredShellElement,
} from './shell';
import {
  spatialState,
  solveSpatial,
  solveSparseSpatial,
  type SpatialLaw,
  spatialRotation,
  validateSpatial,
  type SpatialNode,
  type SpatialState,
} from './spatial-system';
import type { SolidSolverOptions } from './solid';

/** Shell node in three dimensions. */
export type SpatialShellNode = SpatialNode;
/** Shell connectivity and optional reference geometry through the thickness. */
export type SpatialShellElement = (
  | (ShellElement & { readonly plasticity?: ShellPlasticity })
  | (Omit<LayeredShellElement, 'layers'> & { readonly layers: readonly SpatialShellLayer[] })
) & {
  /** Finite rotation kinematics. Reissner uses an independent material triad. */
  readonly formulation?: 'director' | 'reissner';
  /** Positive modulus factor on the two Reissner drilling curvatures. Defaults to 0.1. */
  readonly torqueFactor?: number;
  /** Optional Chrono 10 orthotropic curvature and transverse shear conventions.
   * Available on elastic Reissner laminates. */
  readonly sectionConvention?: 'standard' | 'chrono-orthotropic';
  /** Tie shear in covariant coordinates (default) or local material coordinates. Reissner only. */
  readonly shearInterpolation?: 'covariant' | 'material';
  /** Reissner section axes aligned to the first edge (default) or
   * the first local isoparametric tangent at each station. Use tangent for warped panels. */
  readonly sectionAxes?: 'edge' | 'tangent';
  /** Reissner rotation field. Normalized quaternion blending is the
   * default. The chrono-10 comparison uses nonconservative virtual work. */
  readonly rotationInterpolation?: 'normalized' | 'logarithmic' | 'chrono-10';
  /** Reissner nodal masses or rotating cells with skew or orthogonal spans. */
  readonly inertia?: 'point' | 'panel' | 'panel-orthogonal';
  /** Weight pressure by shape functions (default) or share each resultant equally between corners. */
  readonly pressureDistribution?: 'consistent' | 'equal';
  /** Optional stress-free through-thickness directions in global components, in corner order. */
  readonly directors?: readonly (readonly number[])[];
};
/** Mesh and load inputs for a spatial shell. */
export interface SpatialShellOptions extends Omit<ShellOptions, 'nodes' | 'elements'> {
  readonly elements: readonly SpatialShellElement[];
  readonly nodes: readonly SpatialShellNode[];
  /** Optional damageable connections between matching panel faces. */
  readonly interfaces?: readonly CohesiveInterface[];
  /** Attach points at signed offsets from moving triangles. */
  readonly faceTies?: readonly SpatialFaceTie[];
  /** Distributed pressures, tractions and moments at material sections. */
  readonly surfaceLoads?: readonly SpatialShellSurfaceLoad[];
  /** Automatic contact across nonincident thickened midsurfaces, frictionless by default. */
  readonly selfContact?: ShellSelfContact;
  /** Optional rigid spheres integrated with the panels. */
  readonly sphereContact?: ShellSphereContact;
}
interface Point {
  axes?: { x: number[]; y: number[]; z: number[] };
  reference?: ReferencePoint;
  n: number[];
  dx: number[];
  dy: number[];
  jacobian: number;
  shearWeights: number[][];
}
interface Panel {
  reference?: PanelReference;
  section: Facet;
  nodes: number[];
  gauss: Point[];
  center: Point;
  corners: Point[];
  ties: { gradient: number[]; values: number[]; normal?: number[]; initial?: number }[];
  elasticity: number[][];
  plastic?: PlasticSection;
  reissner?: true;
  chronoOrthotropic?: true;
  materialShear?: true;
  localAxes?: true;
  initialFrames?: number[][];
  rotationInterpolation?: 'logarithmic' | 'chrono-10';
  equalPressure?: true;
}

/** State of a three-dimensional shell model. */
export interface SpatialShell extends SpatialState {
  readonly type: 'spatial-shell';
  readonly faceState?: SpatialFaceTies;
  readonly surfaceState?: SpatialSurfaceState;
  readonly elements: readonly Panel[];
  /** Follower pressure in Pa, one value per element. Positive follows the current normal. */
  readonly pressure: Float64Array;
  readonly previousPressure: Float64Array;
  readonly interfaces: readonly CohesiveLaw[];
  /** Last accepted contact forces, shear memory and losses for friction or damping. */
  lastContact?: ShellContactResponse;
  /** Accepted sphere contact forces and tangential history. */
  lastSphereContact?: ShellSphereResponse;
  readonly selfContact?: ShellSelfContact;
  /** Optional rigid spheres integrated with the panels. */
  readonly sphereContact?: ShellSphereContact;
  /** Accepted peak effective separation in m, four Gauss points per interface. */
  readonly separationHistory: Float64Array;
  /** If finite sliding is enabled, xyz elastic slip in m and cumulative
   * friction loss in J/m², four entries per cohesive Gauss point. */
  readonly slidingHistory: Float64Array;
  /** Accepted plastic strains 11, 22, engineering 12 and accumulated multiplier, packed
   * by panel, plastic ply, station (four Gauss then center), then increasing depth. */
  readonly plasticHistory: Float64Array;
}

/** Computed response of a spatial shell. */
export interface SpatialShellResponse {
  elastic: number;
  kinetic: number;
  /** Stored energy of isotropic hardening in J, separate from elastic energy. */
  hardening: number;
  /** Irreversible plastic work in J, included in dissipated. */
  plasticDissipation: number;
  /** Trial plastic strains and multipliers without committing them to the shell. */
  plasticHistory: Float64Array;
  /** Cumulative material and contact dissipation in J including this trial. */
  dissipated: number;
  interfaces: CohesiveResponse[];
  selfContact?: ShellContactResponse;
  sphereContact?: ShellSphereResponse;
  /** Internal forces and moments in global components, before external loads. */
  internal: Float64Array;
  tangent: number[][];
  /** Local section resultants, curvature and ply stresses at the requested natural coordinates. */
  elements: SpatialShellElementResponse[];
}

function quadrature(
  e: Facet,
  r: number,
  s: number,
  ref?: PanelReference,
  materialShear = false,
  localAxes = false
): Point {
  const local = localAxes ? localSection(e, r, s, ref) : undefined;
  const basis = local ?? shape(e, r, s);
  const { n, dr, ds } = basis;
  const { xr, yr, xs, ys, jacobian } = ref && !local ? tangentPlane(ref, dr, ds) : basis;
  function interpolate(a: number, b: number) {
    return [a * (1 - s), a * (1 + s), b * (1 - r), b * (1 + r)].map((x) => x / (2 * jacobian));
  }
  const dx = dr.map((v, i) => (ys * v - yr * ds[i]!) / jacobian);
  const dy = ds.map((v, i) => (xr * v - xs * dr[i]!) / jacobian);
  return {
    ...(local && { axes: local.axes }),
    ...(ref && { reference: referencePoint(ref, n, dx, dy, jacobian, -e.layers[0]!.bottom) }),
    n,
    jacobian,
    dx,
    dy,
    shearWeights: materialShear
      ? [
          [(1 - s) / 2, (1 + s) / 2, 0, 0],
          [0, 0, (1 - r) / 2, (1 + r) / 2],
        ]
      : [interpolate(ys, -yr), interpolate(-xs, xr)],
  };
}

function panel(
  e: Facet,
  ref?: PanelReference,
  torqueFactor?: number,
  chrono = false,
  materialShear = false,
  localAxes = false
): Panel {
  const coordinates = (r: number, s: number) => {
    if (!localAxes) return { ...shape(e, r, s), normal: undefined };
    const point = localSection(e, r, s, ref);
    return { ...point, normal: point.axes.z };
  };
  const gauss = corners.map(([r, s]) =>
    quadrature(e, r / Math.sqrt(3), s / Math.sqrt(3), ref, materialShear, localAxes)
  );
  const ties: Panel['ties'] = [-1, 1]
    .map((s) => coordinates(0, s))
    .map((p) => ({
      gradient: materialShear
        ? p.dr.map((v, i) => (p.ys * v - p.yr * p.ds[i]!) / p.jacobian)
        : p.dr,
      values: p.n,
      ...(ref && p.normal && { normal: p.normal }),
    }));
  for (const r of [-1, 1]) {
    const p = coordinates(r, 0);
    ties.push({
      gradient: materialShear
        ? p.ds.map((v, i) => (p.xr * v - p.xs * p.dr[i]!) / p.jacobian)
        : p.ds,
      values: p.n,
      ...(ref && p.normal && { normal: p.normal }),
    });
  }
  if (ref)
    for (const tie of ties) {
      const f = weighted(tie.gradient, ref.offsets);
      tie.initial = ref.d.reduce((sum, d, i) => sum + tie.values[i]! * dot(d, f), 0);
    }
  const modes = torqueFactor === undefined ? 9 : 12;
  const elasticity = Array.from({ length: modes }, () => new Array<number>(modes).fill(0));
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      elasticity[i]![j] = e.membrane[i]![j]!;
      elasticity[i]![j + 3] = elasticity[i + 3]![j] = e.coupling[i]![j]!;
      elasticity[i + 3]![j + 3] = e.bending[i]![j]!;
    }
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) elasticity[6 + i]![6 + j] = e.transverse[i]![j]!;
  if (torqueFactor !== undefined) reissnerStiffness(e, elasticity, torqueFactor, chrono);
  else elasticity[8]![8] = e.drilling;
  return {
    ...(ref && { reference: ref }),
    ...(torqueFactor !== undefined && { reissner: true as const }),
    ...(materialShear && { materialShear: true as const }),
    ...(localAxes && { localAxes: true as const, initialFrames: tangentRotations(e, ref) }),
    ...(chrono && { chronoOrthotropic: true as const }),
    section: e,
    nodes: [0, 6, 12, 18].map((i) => e.dofs[i]! / 6),
    gauss,
    center: quadrature(e, 0, 0, ref, materialShear, localAxes),
    corners: corners.map(([r, s]) => quadrature(e, r, s, ref, materialShear, localAxes)),
    ties,
    elasticity,
  };
}

/** Spatial shell model with a sparse tangent matrix. */
export interface SparseSpatialShell extends Omit<SpatialShell, 'type'> {
  readonly type: 'sparse-spatial-shell';
}
/** Shell response with a sparse tangent matrix. */
export interface SparseSpatialShellResponse extends Omit<SpatialShellResponse, 'tangent'> {
  tangent: CsrMatrix;
}
type Model = SpatialShell | SparseSpatialShell;
function initialize(options: SpatialShellOptions, sparse: boolean) {
  fields('spatial shell', options, [
    'nodes',
    'elements',
    'gravity',
    'damping',
    'interfaces',
    'selfContact',
    'sphereContact',
    'faceTies',
    'surfaceLoads',
  ]);
  const { nodes, elements } = options;
  if (!Array.isArray(nodes) || nodes.length < 4)
    throw new RangeError('Expected at least four spatial shell nodes');
  if (!sparse && nodes.length > 256)
    throw new RangeError('Dense spatial shell solver requires 4 to 256 nodes');
  if (!Array.isArray(elements) || !elements.length)
    throw new RangeError('Expected spatial shell elements');
  const spheres = readSphereContact(options.sphereContact, nodes.length, elements.length);
  const panels: Panel[] = [];
  let rotaryProducts: Float64Array | undefined;
  let historySize = 0;
  const pressure = new Float64Array(elements.length);
  const state = spatialState(options, (points, mass, massless) => {
    for (const [i, input] of elements.entries()) {
      const {
        directors,
        formulation = 'director',
        torqueFactor,
        sectionConvention,
        shearInterpolation,
        sectionAxes,
        rotationInterpolation,
        pressureDistribution,
        inertia,
        ...description
      } = input as SpatialShellElement;
      if (formulation !== 'director' && formulation !== 'reissner')
        throw new RangeError('Invalid spatial shell formulation');
      if (formulation === 'director' && torqueFactor !== undefined)
        throw new RangeError('torqueFactor requires Reissner kinematics');
      if (
        shearInterpolation !== undefined &&
        (formulation !== 'reissner' || !['covariant', 'material'].includes(shearInterpolation))
      )
        throw new RangeError('Invalid Reissner shear interpolation');
      if (
        rotationInterpolation !== undefined &&
        (formulation !== 'reissner' ||
          !['normalized', 'logarithmic', 'chrono-10'].includes(rotationInterpolation))
      )
        throw new RangeError('Invalid Reissner rotation interpolation');
      if (
        sectionAxes !== undefined &&
        (formulation !== 'reissner' || !['edge', 'tangent'].includes(sectionAxes))
      )
        throw new RangeError('Invalid Reissner section axes');
      if (
        inertia !== undefined &&
        (formulation !== 'reissner' || !['point', 'panel', 'panel-orthogonal'].includes(inertia))
      )
        throw new RangeError('Invalid Reissner inertia');
      if (
        pressureDistribution !== undefined &&
        (formulation !== 'reissner' || !['consistent', 'equal'].includes(pressureDistribution))
      )
        throw new RangeError('Invalid Reissner pressure distribution');
      // Keep the elastic facet validator strict in the linear shell model.
      const materials: (ShellPlasticity | undefined)[] = [];
      function elastic<T extends { readonly plasticity?: ShellPlasticity }>({
        plasticity,
        ...layer
      }: T) {
        materials.push(plasticity);
        return layer;
      }
      if ('layers' in description && !Array.isArray(description.layers))
        throw new RangeError('Expected a nonempty shell layup');
      const bare =
        'layers' in description
          ? { ...description, layers: description.layers.map(elastic) }
          : elastic(description);
      const chrono = sectionConvention === 'chrono-orthotropic';
      if (
        sectionConvention !== undefined &&
        (formulation !== 'reissner' || (!chrono && sectionConvention !== 'standard'))
      )
        throw new RangeError('Invalid Reissner sectionConvention');
      if (chrono && (!('layers' in description) || materials.some((m) => m !== undefined)))
        throw new RangeError('chrono-orthotropic requires an elastic Reissner laminate');
      const base = facet(bare, points, true);
      const e = chrono ? chronoOrthotropic(base) : base;
      if (
        formulation === 'reissner' &&
        ((e.warped && sectionAxes !== 'tangent') || directors !== undefined)
      )
        throw new RangeError(
          'Reissner requires tangent section axes for nonflat panels and no prescribed reference directors'
        );
      const factor =
        formulation === 'reissner'
          ? scalar('torqueFactor', torqueFactor === undefined ? 0.1 : torqueFactor)
          : undefined;
      const part = panel(
        e,
        panelReference(e, points, directors),
        factor,
        chrono,
        shearInterpolation === 'material',
        sectionAxes === 'tangent'
      );
      if (rotationInterpolation && rotationInterpolation !== 'normalized')
        part.rotationInterpolation = rotationInterpolation;
      if (pressureDistribution === 'equal') part.equalPressure = true;
      const laws = plasticSection(e, materials, historySize);
      if (laws) {
        part.plastic = laws;
        historySize = laws.end;
      }
      panels.push(part);
      if (input.pressure !== undefined) pressure[i] = scalar('pressure', input.pressure, 'finite');
      if (inertia === 'panel' || inertia === 'panel-orthogonal') {
        rotaryProducts ??= new Float64Array(nodes.length * 3);
        addPanelMass(
          e,
          part.gauss.map((p) => p.jacobian),
          mass,
          rotaryProducts,
          inertia === 'panel-orthogonal',
          part.reference
        );
        continue;
      }
      for (const p of part.gauss)
        for (let a = 0; a < 4; a++) {
          const w = p.jacobian * p.n[a]!;
          for (let k = 0; k < 6; k++)
            mass[e.dofs[a * 6 + k]!]! += w * (k < 3 ? e.massPerArea : e.secondMoment);
        }
    }
    if (spheres) initializeSpheres(spheres, panels, mass, massless);
  });
  const cohesive = cohesiveInterfaces(options.interfaces, panels, state.rest);
  const contact =
    options.selfContact === undefined
      ? undefined
      : readSelfContact(options.selfContact, panels.length);
  if (contact && cohesive.interfaces.some((c) => c.sliding))
    throw new RangeError('Choose either automatic shell selfContact or explicit interface sliding');
  return {
    ...state,
    ...cohesive,
    ...(options.surfaceLoads !== undefined && surfaceState(state, panels, options.surfaceLoads)),
    ...(options.faceTies !== undefined && faceTies(state, options.faceTies)),
    ...(contact && { selfContact: contact }),
    ...(spheres && { sphereContact: spheres }),
    ...(rotaryProducts && { rotaryProducts }),
    elements: panels,
    pressure,
    previousPressure: new Float64Array(pressure.length),
    plasticHistory: new Float64Array(historySize),
  };
}

/** Build the spatial shell and its nodal state. */
export function createSpatialShell(options: SpatialShellOptions): SpatialShell {
  return { ...initialize(options, false), type: 'spatial-shell' };
}
/** Initialize a sparse spatial shell from mesh and material data. */
export function createSparseSpatialShell(options: SpatialShellOptions): SparseSpatialShell {
  return { ...initialize(options, true), type: 'sparse-spatial-shell' };
}
/** Read the rotation of a shell node. */
export function spatialShellRotation(s: Model, node: number) {
  return spatialRotation(s, node);
}

/** Undeformed Reissner material basis and physical shape gradients.
 * The corner order follows the element's node list. */
export interface ReissnerReferenceFrame {
  readonly x: number[];
  readonly y: number[];
  readonly z: number[];
  readonly dx: number[];
  readonly dy: number[];
  readonly jacobian: number;
}

/** Query the local directions used by the reference Reissner section
 * before applying any layer angles. Coordinates lie in [-1,1]. */
export function spatialShellReferenceFrame(
  s: Model,
  element: number,
  r = 0,
  t = 0
): ReissnerReferenceFrame {
  const e = s.elements[element];
  if (!Number.isSafeInteger(element) || !e?.reissner)
    throw new RangeError('Expected a Reissner panel index');
  if (Math.abs(scalar('r', r, 'finite')) > 1 || Math.abs(scalar('s', t, 'finite')) > 1)
    throw new RangeError('Outside spatial shell');
  const p = quadrature(e.section, r, t, e.reference, e.materialShear, e.localAxes);
  const axes = p.axes ?? e.section;
  return {
    x: axes.x.slice(),
    y: axes.y.slice(),
    z: axes.z.slice(),
    dx: p.dx,
    dy: p.dy,
    jacobian: p.jacobian,
  };
}

// All gradients and Hessians below act on spatial increments in the element's
// [ux, uy, uz, rx, ry, rz] order. They are integrated in the reference area.
const n = 24;
// Gauss stations consume the same nine derivatives sequentially. Keep the
// tying fields separate because all stations of a panel still reference them.
// The buffers belong to one assembly and never escape in a shell response.
function resetField(pool: Field[], index: number): Field {
  const existing = pool[index];
  if (!existing) {
    const fresh = field();
    pool[index] = fresh;
    return fresh;
  }
  existing.value = 0;
  existing.g.fill(0);
  existing.h.fill(0);
  return existing;
}

function dot(a: number[], b: number[]) {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}
function cross(a: number[], b: number[]) {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ];
}

// Add a scaled metric component F_a · F_b, where F_a = sum a_i x_i.
function metric(out: Field, a: number[], b: number[], fa: number[], fb: number[], factor: number) {
  out.value += factor * dot(fa, fb);
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 3; k++) out.g[6 * i + k]! += factor * (a[i]! * fb[k]! + b[i]! * fa[k]!);
    for (let j = 0; j < 4; j++) {
      const h = factor * (a[i]! * b[j]! + b[i]! * a[j]!);
      for (let k = 0; k < 3; k++) out.h[(6 * i + k) * n + 6 * j + k]! += h;
    }
  }
}

// Add F_a · sum b_j d_j for a rotated local director d. At the zero Newton
// increment, D d = δθ × d and D²d[δθ,δθ] = δθ × (δθ × d).
function director(
  out: Field,
  a: number[],
  b: number[],
  fa: number[],
  axes: number[][],
  factor = 1
) {
  for (let j = 0; j < 4; j++) {
    const w = b[j]! * factor;
    if (!w) continue;
    const d = axes[j]!,
      r = 6 * j + 3;
    const projection = dot(d, fa);
    out.value += w * projection;
    const moment = cross(d, fa);
    for (let k = 0; k < 3; k++) {
      out.g[r + k]! += w * moment[k]!;
      for (let l = 0; l < 3; l++)
        out.h[(r + k) * n + r + l]! +=
          w * (0.5 * (d[k]! * fa[l]! + d[l]! * fa[k]!) - (k === l ? projection : 0));
    }
    for (let i = 0; i < 4; i++) {
      const weight = w * a[i]!;
      if (!weight) continue;
      for (let k = 0; k < 3; k++) {
        const v = weight * d[k]!,
          l = (k + 1) % 3,
          m = (k + 2) % 3;
        out.g[6 * i + k]! += v;
        out.h[(6 * i + l) * n + r + m]! += v;
        out.h[(r + m) * n + 6 * i + l]! += v;
        out.h[(6 * i + m) * n + r + l]! -= v;
        out.h[(r + l) * n + 6 * i + m]! -= v;
      }
    }
  }
}

function positions(s: Model, e: Panel, u: Float64Array) {
  const first = 3 * e.nodes[0]!;
  // Subtract the first corner before forming gradients to limit cancellation.
  return e.nodes.map((id) =>
    [0, 1, 2].map(
      (k) => s.rest[3 * id + k]! - s.rest[first + k]! + (u[3 * id + k]! - u[first + k]!)
    )
  );
}

function geometry(
  s: Model,
  e: Panel,
  u: Float64Array,
  q: Float64Array,
  tying: Field[],
  derivatives: Field[],
  rotationWork: SplineWorkspace
) {
  const x = positions(s, e, u);
  const rotations = e.nodes.map((i) => Array.from(q.subarray(4 * i, 4 * i + 4)));
  const axes = (direction: number[], ref?: number[][]) =>
    rotations.map((r, i) => quaternionRotate(r, ref?.[i] ?? direction));
  const a = axes(e.section.x, e.reference?.a),
    b = axes(e.section.y, e.reference?.b),
    d = axes(e.section.z, e.reference?.d);
  for (const [j, p] of e.corners.entries()) {
    const fx = weighted(p.dx, x),
      fy = weighted(p.dy, x);
    const ax = p.axes ? quaternionRotate(rotations[j]!, p.axes.x) : a[j]!;
    const ay = p.axes ? quaternionRotate(rotations[j]!, p.axes.y) : b[j]!;
    if (!(dot(cross(fx, fy), d[j]!) > 1e-12) || !(dot(fx, ax) + dot(fy, ay) > 0))
      throw new InvalidDeformation(
        'Collapsed or inverted spatial shell, or excessive relative director rotation'
      );
  }
  if (e.reissner)
    return {
      x,
      a,
      b,
      d,
      ties: [],
      derivatives,
      reissner: reissnerGeometry(
        e.section,
        e.ties,
        x,
        rotations,
        e.chronoOrthotropic,
        e.initialFrames,
        e.rotationInterpolation,
        rotationWork
      ),
    };
  const ties = e.ties.map((t, i) => {
    const cov = resetField(tying, i);
    director(cov, t.gradient, t.values, weighted(t.gradient, x), d);
    cov.value -= t.initial ?? 0;
    return cov;
  });
  return { x, a, b, d, ties, derivatives };
}

function accumulate(out: Field, input: Field, factor: number) {
  if (!factor) return;
  out.value += factor * input.value;
  for (let i = 0; i < n; i++) out.g[i]! += factor * input.g[i]!;
  for (let i = 0; i < n * n; i++) out.h[i]! += factor * input.h[i]!;
}

// Pull the covariant metric increments back to an orthonormal frame. The
// initial through-thickness director D can be oblique and non-unit between
// corners. Differentiate the reference basis as well as the current one.
function materialStrains(data: Field[], ref: ReferencePoint, derivatives: Field[]) {
  const { d, dx, dy, initial } = ref;
  for (let k = 0; k < 6; k++) data[k]!.value -= initial[k]!;
  data[8]!.value -= initial[6]!;
  // delta g_Xz = 2 E_XX D_X + 2 E_XY D_Y + 2 E_XZ D_Z.
  for (let k = 0; k < 2; k++) {
    const shear = resetField(derivatives, 9 + k);
    accumulate(shear, data[k + 6]!, 1 / d[2]!);
    accumulate(shear, data[k]!, (-2 * d[k]!) / d[2]!);
    accumulate(shear, data[2]!, -d[1 - k]! / d[2]!);
    data[k + 6] = shear;
  }
  // Subtract the midsurface metric change acting on each derivative of
  // the initial director. XY stores twice the tensor component.
  function correct(out: Field, k: number, dD: number[]) {
    accumulate(out, data[k]!, -2 * dD[k]!);
    accumulate(out, data[2]!, -dD[1 - k]!);
    accumulate(out, data[k + 6]!, -dD[2]!);
  }
  correct(data[3]!, 0, dx);
  correct(data[4]!, 1, dy);
  correct(data[5]!, 0, dy);
  correct(data[5]!, 1, dx);
}

function strains(
  p: Point,
  { x, a, b, d, ties, reissner, derivatives }: ReturnType<typeof geometry>
): Field[] {
  if (reissner) return reissner(p);
  const { dx, dy, n: values } = p;
  const fx = weighted(dx, x),
    fy = weighted(dy, x);
  const data = Array.from({ length: 9 }, (_, i) => resetField(derivatives, i));
  // Green-Lagrange midsurface metric and the term linear in thickness.
  metric(data[0]!, dx, dx, fx, fx, 0.5);
  metric(data[1]!, dy, dy, fy, fy, 0.5);
  if (!p.reference) {
    data[0]!.value -= 0.5;
    data[1]!.value -= 0.5;
  }
  metric(data[2]!, dx, dy, fx, fy, 1);
  director(data[3]!, dx, dx, fx, d);
  director(data[4]!, dy, dy, fy, d);
  director(data[5]!, dx, dy, fx, d);
  director(data[5]!, dy, dx, fy, d);
  // MITC4 covariant shear tying with the current positions and directors.
  for (let k = 0; k < 2; k++)
    for (const [j, cov] of ties.entries()) {
      const w = p.shearWeights[k]![j]!,
        shear = data[k + 6]!;
      accumulate(shear, cov, w);
    }
  // Objective penalty on the skew part of the local in-plane deformation.
  director(data[8]!, dy, values, fy, a, 0.5);
  director(data[8]!, dx, values, fx, b, -0.5);
  if (p.reference) materialStrains(data, p.reference, derivatives);
  return data;
}

function element(
  panel: Panel,
  geo: ReturnType<typeof geometry>,
  internal: Float64Array,
  add: SpatialAdd,
  old: Float64Array,
  next: Float64Array
) {
  const force = new Float64Array(n),
    k = new Float64Array(n * n);
  const g = new Float64Array(n);
  let energy = 0,
    hardening = 0,
    dissipated = 0;
  const stations: NonNullable<SpatialShellElementResponse['stations']> = [];
  for (const [station, p] of panel.gauss.entries()) {
    const data = strains(p, geo);
    const trial =
      panel.plastic &&
      integrateSection(
        panel.section,
        panel.plastic,
        panel.elasticity,
        data.map((c) => c.value),
        station,
        old,
        next
      );
    if (trial) {
      const [r, s] = corners[station]!;
      stations.push({ ...trial.response, r: r / Math.sqrt(3), s: s / Math.sqrt(3) });
      energy += p.jacobian * trial.elastic;
      hardening += p.jacobian * trial.hardening;
      dissipated += p.jacobian * trial.dissipated;
    }
    for (const [i, component] of data.entries()) {
      // Stress times the strain Hessian supplies the geometric stiffness.
      g.fill(0);
      let stress = trial ? trial.stress[i]! * p.jacobian : 0;
      for (const [j, other] of data.entries()) {
        const c = p.jacobian * (trial?.tangent[i]?.[j] ?? panel.elasticity[i]![j]!);
        if (c === 0) continue;
        if (!trial) stress += c * other.value;
        // Native virtual work freezes the mean rotation, while trial
        // displacements move that frame in the constitutive derivative.
        const derivative = other.actual ?? other.g;
        for (let a = 0; a < n; a++) g[a]! += c * derivative[a]!;
      }
      if (!trial) energy += 0.5 * component.value * stress;
      for (let a = 0; a < n; a++) {
        const grad = component.g[a]!;
        force[a]! += stress * grad;
        for (let b = 0; b < n; b++)
          k[a * n + b]! += grad * g[b]! + stress * component.h[a * n + b]!;
      }
    }
  }
  // Convert the pullback Hessian into a physical spatial moment tangent.
  for (let r = 3; r < n; r += 6)
    for (let a = 0; a < 3; a++) {
      const i = r + ((a + 1) % 3),
        j = r + ((a + 2) % 3),
        v = 0.5 * force[r + a]!;
      k[i * n + j]! += v;
      k[j * n + i]! -= v;
    }
  const dofs = panel.section.dofs;
  for (const [a, i] of dofs.entries()) {
    internal[i]! += force[a]!;
    for (const [b, j] of dofs.entries()) add(i, j, k[a * n + b]!);
  }
  return { energy, hardening, dissipated, stations };
}

function assemble(
  s: Model,
  displacement: Float64Array,
  rotation: Float64Array,
  add: SpatialAdd,
  r = 0,
  t = 0,
  contactStep?: number,
  rotationWork: SplineWorkspace = new Map()
) {
  const dt = contactStep === undefined ? 0 : scalar('contactStep', contactStep);
  validateSpatial(s, displacement, rotation);
  if (Math.abs(scalar('r', r, 'finite')) > 1 || Math.abs(scalar('s', t, 'finite')) > 1)
    throw new RangeError('Outside spatial shell');
  const size = s.mass.length,
    internal = new Float64Array(size);
  const plasticHistory = finite(s.plasticHistory).slice();
  let elastic = 0,
    hardening = 0,
    plasticDissipation = 0;
  const directors: number[][][] = [];
  const tying: Field[] = [],
    derivatives: Field[] = [];
  const elements = s.elements.map((e): SpatialShellElementResponse => {
    const geo = geometry(s, e, displacement, rotation, tying, derivatives, rotationWork);
    directors.push(geo.d);
    const result = element(e, geo, internal, add, s.plasticHistory, plasticHistory);
    elastic += result.energy;
    hardening += result.hardening;
    plasticDissipation += result.dissipated;
    if (e.plastic) {
      const v = strains(e.center, geo).map((c) => c.value);
      // A separate diagnostic path avoids spatial interpolation of yielded states.
      const center = integrateSection(
        e.section,
        e.plastic,
        e.elasticity,
        v,
        4,
        s.plasticHistory,
        plasticHistory
      );
      const selected =
        r === 0 && t === 0
          ? center.response
          : result.stations.find((p) => Math.abs(p.r - r) < 1e-14 && Math.abs(p.s - t) < 1e-14);
      if (!selected)
        throw new RangeError('Plastic shell response requires the center or a Gauss station');
      return { ...selected, stations: result.stations };
    }
    const station =
      r === 0 && t === 0
        ? e.center
        : quadrature(e.section, r, t, e.reference, e.materialShear, e.localAxes);
    const v = strains(station, geo).map((c) => c.value);
    const section = resultants(e.section, v.slice(0, 3), v.slice(3, 6), v.slice(6, 8));
    if (e.reissner)
      return {
        ...section,
        reissner: reissnerResponse(section, v, e.elasticity, e.chronoOrthotropic),
      };
    return section;
  });
  if (!s.separationHistory.every((v) => Number.isFinite(v) && v >= 0))
    throw new RangeError('Invalid cohesive separation history');
  if (s.slidingHistory.length !== 0) {
    finite(s.slidingHistory);
    for (let i = 3; i < s.slidingHistory.length; i += 4)
      if (s.slidingHistory[i]! < 0) throw new RangeError('Invalid friction loss');
  }
  let dissipated = plasticDissipation;
  const interfaces = s.interfaces.map((law, i) => {
    const response = assembleCohesive(
      law,
      s.elements,
      directors,
      displacement,
      s.separationHistory,
      s,
      i,
      internal,
      add,
      !!s.selfContact
    );
    elastic += response.elastic;
    dissipated += response.dissipated;
    return response;
  });
  const selfContact =
    s.selfContact &&
    assembleSelfContact(s, s.selfContact, displacement, interfaces, rotation, dt, internal, add);
  if (selfContact) {
    elastic += selfContact.elastic;
    dissipated += selfContact.frictionDissipation + selfContact.dampingDissipation;
  }
  const sphereContact =
    s.sphereContact &&
    assembleSphereContact(s, s.sphereContact, displacement, rotation, dt, internal, add);
  if (sphereContact) {
    elastic += sphereContact.elastic;
    dissipated += sphereContact.dampingDissipation + sphereContact.frictionDissipation;
  }
  const kinetic = shellKinetic(s, rotation);
  finite(internal);
  finite(plasticHistory);
  if (
    !Number.isFinite(hardening) ||
    !Number.isFinite(elastic) ||
    !Number.isFinite(kinetic) ||
    !Number.isFinite(dissipated)
  )
    throw new RangeError('Non-finite spatial shell response');
  return {
    elastic,
    kinetic,
    hardening,
    plasticDissipation,
    plasticHistory,
    dissipated,
    internal,
    elements,
    interfaces,
    ...(selfContact && { selfContact }),
    ...(sphereContact && { sphereContact }),
  };
}

/** Evaluate the shell response without advancing history. Plastic panels allow the
 * center and the four Gauss stations (r, t = ±1/√3) as query coordinates.
 * Pass contactStep in seconds to evaluate contact damping from the accepted
 * state to a trial pose. Omission gives a static increment. */
export function spatialShellResponse(
  s: SpatialShell,
  displacement = s.displacement,
  rotation = s.rotation,
  r = 0,
  t = 0,
  contactStep?: number
): SpatialShellResponse {
  const matrix = denseTangent(s.mass.length);
  return {
    ...assemble(s, displacement, rotation, matrix.add, r, t, contactStep),
    tangent: matrix.finish(),
  };
}

/** Assemble the shell response and sparse tangent matrix without advancing history.
 * With plastic plies, query the center or one of the four Gauss stations.
 * Optional contactStep in seconds enables contact damping for this trial. */
export function sparseSpatialShellResponse(
  s: SparseSpatialShell,
  displacement = s.displacement,
  rotation = s.rotation,
  r = 0,
  t = 0,
  contactStep?: number
): SparseSpatialShellResponse {
  const matrix = sparseTangent(s.mass.length);
  return {
    ...assemble(s, displacement, rotation, matrix.add, r, t, contactStep),
    tangent: matrix.finish(),
  };
}

// Current pressure traction times area equals p (F_x × F_y) per reference
// area. Add its negative derivative directly to the equilibrium tangent.
function pressureLoad(s: Model, u: Float64Array, t: number, add?: SpatialAdd) {
  const load = new Float64Array(s.load.length);
  for (const [id, e] of s.elements.entries()) {
    const pressure = t * s.pressure[id]! + (1 - t) * s.previousPressure[id]!;
    if (!pressure) continue;
    const x = positions(s, e, u);
    for (const p of e.gauss) {
      const fx = weighted(p.dx, x),
        fy = weighted(p.dy, x);
      const area = cross(fx, fy);
      for (const [a, i] of e.nodes.entries()) {
        const w = p.jacobian * pressure * (e.equalPressure ? 0.25 : p.n[a]!);
        for (let k = 0; k < 3; k++) load[6 * i + k]! += w * area[k]!;
        if (!add) continue;
        for (const [b, j] of e.nodes.entries())
          for (let k = 0; k < 3; k++) {
            const m = (k + 1) % 3,
              l = (k + 2) % 3;
            const d = w * (p.dy[b]! * fx[k]! - p.dx[b]! * fy[k]!);
            add(6 * i + m, 6 * j + l, d);
            add(6 * i + l, 6 * j + m, -d);
          }
      }
    }
  }
  return finite(load);
}

/** Equivalent nodal forces in the current configuration at the requested pressure. */
export function spatialShellPressure(s: Model, displacement = s.displacement) {
  if (displacement.length !== s.rest.length) throw new RangeError('Invalid spatial displacement');
  finite(displacement);
  finite(s.pressure);
  return pressureLoad(s, displacement, 1);
}

function law(s: Model, contactStep?: number): SpatialLaw<SpatialShellElementResponse> {
  finite(s.pressure);
  finite(s.previousPressure);
  // Scratch for rotation jets is reused across panels and Newton trials.
  // Only values and their assembled derivatives leave the element.
  const rotationWork: SplineWorkspace = new Map();
  const active = s.pressure.some(Boolean) || s.previousPressure.some(Boolean);
  // Trial evaluations use only the last converged substep's history. Keep the
  // working history private until the entire load or time interval succeeds.
  const work = {
    ...s,
    separationHistory: s.separationHistory.slice(),
    slidingHistory: s.slidingHistory.slice(),
    plasticHistory: s.plasticHistory.slice(),
  };
  return {
    ...(s.faceState && { constraints: faceLaw(s, s.faceState) }),
    ...(s.surfaceState && { wrenches: surfaceLaw(s, s.surfaceState) }),
    residualOnly: !!(
      s.surfaceState ||
      s.elements.some((e) => e.rotationInterpolation === 'chrono-10') ||
      s.slidingHistory.length ||
      s.selfContact?.friction ||
      s.selfContact?.normalDamping ||
      s.sphereContact?.friction ||
      s.sphereContact?.normalDamping
    ),
    evaluate: (u, q, add) => {
      const response = assemble(work, u, q, add, 0, 0, contactStep, rotationWork);
      return {
        ...response,
        // The incremental potential includes recoverable hardening energy.
        elastic: response.elastic + response.hardening,
        accept: () => {
          if (work.selfContact)
            validateContactSweep(work, work.selfContact, u, response.interfaces);
          if (
            response.selfContact &&
            (work.selfContact?.friction || work.selfContact?.normalDamping)
          )
            work.lastContact = response.selfContact;
          if (work.sphereContact && response.sphereContact) {
            validateSphereSweep(work, work.sphereContact, u, q);
            work.lastSphereContact = response.sphereContact;
          }
          work.plasticHistory.set(response.plasticHistory);
          work.displacement = u;
          work.rotation = q;
          for (const [i, link] of response.interfaces.entries())
            for (const [j, point] of link.points.entries()) {
              const id = 4 * i + j;
              work.separationHistory[id] = point.peak;
              if (point.sliding) {
                if (work.interfaces[i]!.sliding?.memory !== 'one-step')
                  work.slidingHistory.set(point.slip, 4 * id);
                work.slidingHistory[4 * id + 3] = point.sliding.frictionDissipation;
              }
            }
        },
      };
    },
    ...(active && {
      surface: (u: Float64Array, t: number, add?: SpatialAdd) => pressureLoad(s, u, t, add),
    }),
    commit() {
      s.separationHistory.set(work.separationHistory);
      s.slidingHistory.set(work.slidingHistory);
      s.plasticHistory.set(work.plasticHistory);
      if (work.lastContact) s.lastContact = work.lastContact;
      if (work.lastSphereContact) s.lastSphereContact = work.lastSphereContact;
      s.previousPressure.set(s.pressure);
      if (s.surfaceState) s.surfaceState.previous.set(s.surfaceState.target);
    },
  };
}

/** Solve for the equilibrium of a spatial shell. */
export function solveSpatialShell(s: SpatialShell, options: SolidSolverOptions = {}) {
  return solveSpatial(s, options, law(s));
}

/** Advance the spatial shell over a time step. */
export function stepSpatialShell(s: SpatialShell, dt: number, options: SolidSolverOptions = {}) {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSpatial(s, options, law(s, dt / (options.steps ?? 1)), dt);
}

/** Solve for equilibrium of a sparse spatial shell. */
export function solveSparseSpatialShell(
  s: SparseSpatialShell,
  options: SparseSpatialSolverOptions = {}
) {
  return solveSparseSpatial(s, options, law(s));
}

/** Advance a sparse spatial shell by one time step. */
export function stepSparseSpatialShell(
  s: SparseSpatialShell,
  dt: number,
  options: SparseSpatialSolverOptions = {}
) {
  scalar('dt', dt);
  scalar('time', s.time + dt);
  return solveSparseSpatial(s, options, law(s, dt / (options.steps ?? 1)), dt);
}
