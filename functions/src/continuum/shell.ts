import { cross, dot, length, sub, unit } from '../collision/vector';
import { readValue } from '../world/validate';
import { fields, finite, gravity, scalar, vector } from './common';

import {
  type LayeredShellElement,
  type Section,
  type ShellLayerResponse,
  layerResponse,
  section,
} from './laminate';
import { advance, energy, product } from './linear';
import type { StructureIntegrator } from './structure';
export type {
  LayeredShellElement,
  ShellLayer,
  ShellLayerFace,
  ShellLayerResponse,
} from './laminate';

/** Node of a shell mesh. */
export interface ShellNode {
  readonly position: readonly number[];
  /** Global translations followed by rotations about global axes. */
  readonly fixed?: readonly boolean[];
  /** Force in N followed by moment in N m. */
  readonly load?: readonly number[];
}

/** Connectivity and material data for a shell element. */
export interface ShellElement {
  /** Four corners in perimeter order. The linear shell requires coplanarity. */
  readonly nodes: readonly number[];
  readonly thickness: number;
  readonly young: number;
  readonly poisson: number;
  readonly density: number;
  /** Uniform pressure in Pa along the positive local normal. */
  readonly pressure?: number;
}

/** Geometry and loading of the shell model. */
export interface ShellOptions {
  readonly nodes: readonly ShellNode[];
  readonly elements: readonly (ShellElement | LayeredShellElement)[];
  readonly gravity?: readonly number[];
  /** Mass-proportional damping coefficient in 1/s. */
  readonly damping?: number;
}

/** Local geometry of a shell element. */
export interface Facet extends Section {
  /** The spatial model uses the projected polygon only for orientation checks. */
  readonly warped?: true;
  readonly dofs: number[];
  readonly x: number[];
  readonly y: number[];
  readonly z: number[];
  readonly px: number[];
  readonly py: number[];
  /** Local XZ shear coefficient. The full anisotropic matrix is transverse. */
  readonly shear: number;
}

/** Assembled shell model. */
export interface Shell {
  readonly type: 'shell';
  readonly elements: readonly Facet[];
  readonly stiffness: readonly (readonly number[])[];
  readonly free: readonly number[];
  readonly rest: Float64Array;
  readonly displacement: Float64Array;
  readonly velocity: Float64Array;
  readonly mass: readonly (readonly number[])[];
  readonly damping: number;
  time: number;
  readonly load: Float64Array;
  readonly reaction: Float64Array;
}

export const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const row = () => new Array<number>(24).fill(0);

/** Evaluate the shape functions in local coordinates. */
export function shape(element: Facet, r: number, s: number) {
  const n = corners.map(([a, b]) => ((1 + a * r) * (1 + b * s)) / 4);
  const dr = corners.map(([a, b]) => (a * (1 + b * s)) / 4);
  const ds = corners.map(([a, b]) => (b * (1 + a * r)) / 4);
  const xr = dot(dr, element.px),
    yr = dot(dr, element.py);
  const xs = dot(ds, element.px),
    ys = dot(ds, element.py);
  const jacobian = xr * ys - xs * yr;
  if (!(jacobian > 0)) throw new RangeError('Expected a convex shell quadrilateral');
  return { n, dr, ds, xr, yr, xs, ys, jacobian };
}

// MITC4 ties the covariant transverse shear components at opposite edge midpoints.
// Interpolate along the other natural coordinate before converting to local x,y.
function shearRow(e: Facet, r: number, s: number, alongR: boolean): number[] {
  const result = row();
  for (const sign of [-1, 1]) {
    const p = shape(e, alongR ? 0 : sign, alongR ? sign : 0);
    const weight = (1 + sign * (alongR ? s : r)) / 2;
    const derivative = alongR ? p.dr : p.ds;
    const dx = alongR ? p.xr : p.xs,
      dy = alongR ? p.yr : p.ys;
    for (let a = 0; a < 4; a++) {
      for (let i = 0; i < 3; i++) {
        const k = 6 * a + i;
        result[k]! += weight * derivative[a]! * e.z[i]!;
        result[k + 3]! += weight * p.n[a]! * (dx * e.y[i]! - dy * e.x[i]!);
      }
    }
  }
  return result;
}

function operators(e: Facet, r: number, s: number) {
  const { n, dr, ds, xr, yr, xs, ys, jacobian } = shape(e, r, s);
  const covR = shearRow(e, r, s, true),
    covS = shearRow(e, r, s, false);
  const shear = [
    covR.map((value, i) => (ys * value - yr * covS[i]!) / jacobian),
    covS.map((value, i) => (xr * value - xs * covR[i]!) / jacobian),
  ];
  const membrane = [row(), row(), row()],
    bending = [row(), row(), row()];
  const drilling = row();
  for (let a = 0; a < 4; a++) {
    const dx = (ys * dr[a]! - yr * ds[a]!) / jacobian;
    const dy = (xr * ds[a]! - xs * dr[a]!) / jacobian;
    for (let i = 0; i < 3; i++) {
      const k = 6 * a + i;
      const x = e.x[i]!,
        y = e.y[i]!;
      membrane[0]![k] = dx * x;
      membrane[1]![k] = dy * y;
      membrane[2]![k] = dy * x + dx * y;
      bending[0]![k + 3] = dx * y;
      bending[1]![k + 3] = -dy * x;
      bending[2]![k + 3] = dy * y - dx * x;
      // Weakly constrain drilling rotation to the in-plane continuum spin.
      drilling[k] = 0.5 * (dy * x - dx * y);
      drilling[k + 3] = n[a]! * e.z[i]!;
    }
  }
  return { n, jacobian, membrane, bending, shear, drilling };
}

function isotropic(input: ShellElement): Section {
  const young = scalar('young', input.young);
  const poisson = scalar('poisson', input.poisson, 'finite');
  if (poisson <= -1 || poisson >= 0.5) throw new RangeError('Invalid Poisson ratio');
  const shear = young / (2 * (1 + poisson));
  return section([
    {
      thickness: input.thickness,
      density: input.density,
      young1: young,
      young2: young,
      poisson12: poisson,
      shear12: shear,
      shear13: shear,
      shear23: shear,
    },
  ]);
}

/** Build local element geometry from the corner points. */
export function facet(
  input: ShellElement | LayeredShellElement,
  points: number[][],
  spatial = false
): Facet {
  fields('shell element', input, [
    'nodes',
    'pressure',
    ...(input && 'layers' in input ? ['layers'] : ['young', 'poisson', 'thickness', 'density']),
  ]);
  const ids = input.nodes;
  if (!Array.isArray(ids) || ids.length !== 4 || new Set(ids).size !== 4)
    throw new RangeError('Expected four distinct shell nodes');
  for (const id of ids)
    if (!Number.isInteger(id) || id < 0 || id >= points.length)
      throw new RangeError('Invalid shell node');
  const offsets = ids.map((id) => sub(points[id]!, points[ids[0]!]!));
  let x = unit(offsets[1]!);
  let z = x && unit(cross(x, offsets[3]!));
  if (!x || !z) throw new RangeError('Degenerate shell');
  const span = Math.max(...offsets.map(length));
  const warped = Math.abs(dot(z, offsets[2]!)) > (spatial ? 32 * Number.EPSILON : 1e-10) * span;
  if (warped) {
    if (!spatial) throw new RangeError('Expected coplanar shell nodes');
    // The crossed diagonals give the center normal of the bilinear patch.
    // Require a convex projection here. Actual integration uses local tangents.
    z = unit(cross(offsets[2]!, sub(offsets[3]!, offsets[1]!)));
    if (!z) throw new RangeError('Degenerate shell');
    x = unit(cross(cross(z, x), z));
    if (!x) throw new RangeError('Degenerate shell');
  }
  const first = x;
  const y = cross(z, first);
  const law = 'layers' in input ? section(input.layers) : isotropic(input);
  const e: Facet = {
    ...(warped && { warped: true as const }),
    dofs: Array.from({ length: 24 }, (_, i) => 6 * ids[Math.floor(i / 6)]! + (i % 6)),
    x,
    y,
    z,
    px: offsets.map((p) => dot(p, first)),
    py: offsets.map((p) => dot(p, y)),
    ...law,
    shear: law.transverse[0]![0]!,
  };
  for (const [r, s] of corners) shape(e, r, s);
  return e;
}

// A point at through-thickness coordinate z moves by u + z (θ × normal).
// Its kinetic energy supplies translation, translation/rotation coupling and
// rotary inertia. Drilling about the normal has no physical inertia.
function massBlock(e: Facet): number[][] {
  const normal = e.z;
  const spin = [
    [0, normal[2]!, -normal[1]!],
    [-normal[2]!, 0, normal[0]!],
    [normal[1]!, -normal[0]!, 0],
  ];
  const block = Array.from({ length: 6 }, () => new Array<number>(6).fill(0));
  for (let i = 0; i < 3; i++) {
    block[i]![i] = e.massPerArea;
    for (let j = 0; j < 3; j++) {
      block[i]![j + 3] = block[j + 3]![i] = e.firstMoment * spin[i]![j]!;
      block[i + 3]![j + 3] = e.secondMoment * ((i === j ? 1 : 0) - normal[i]! * normal[j]!);
    }
  }
  return block;
}

/** Linear flat shell. Two-by-two Gauss integration of membrane, bending and tied shear. */
export function createShell(options: ShellOptions): Shell {
  fields('shell', options, ['nodes', 'elements', 'gravity', 'damping']);
  if (!Array.isArray(options.nodes) || options.nodes.length < 4 || options.nodes.length > 256)
    throw new RangeError('Dense shell solver requires 4 to 256 nodes');
  if (!Array.isArray(options.elements) || !options.elements.length)
    throw new RangeError('Expected shell elements');
  const n = 6 * options.nodes.length;
  const rest = new Float64Array(n / 2),
    load = new Float64Array(n);
  const points: number[][] = [],
    free: number[] = [];
  for (const [a, node] of options.nodes.entries()) {
    fields('shell node', node, ['position', 'load', 'fixed']);
    const p = vector('position', node.position);
    points.push(p);
    rest.set(p, 3 * a);
    if (node.load !== undefined)
      load.set(readValue('load', node.load, { components: 6, rule: 'finite' }), 6 * a);
    if (node.fixed !== undefined && (!Array.isArray(node.fixed) || node.fixed.length !== 6))
      throw new TypeError('Expected six fixed flags');
    for (let i = 0; i < 6; i++) {
      if (node.fixed !== undefined && typeof node.fixed[i] !== 'boolean')
        throw new TypeError('Expected six fixed flags');
      if (!node.fixed?.[i]) free.push(6 * a + i);
    }
  }
  const g = options.gravity === undefined ? [0, 0, 0] : gravity(options.gravity);
  const stiffness = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const mass = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const elements: Facet[] = [];
  for (const input of options.elements) {
    const e = facet(input, points);
    elements.push(e);
    const block = massBlock(e);
    const pressure =
      input.pressure === undefined ? 0 : scalar('pressure', input.pressure, 'finite');

    for (const [r, s] of corners) {
      const b = operators(e, r / Math.sqrt(3), s / Math.sqrt(3));
      for (let a = 0; a < 4; a++) {
        const weight = b.jacobian * b.n[a]!;
        for (let d = 0; d < 3; d++) load[e.dofs[6 * a + d]!]! += weight * pressure * e.z[d]!;
        for (let other = 0; other < 4; other++) {
          const factor = weight * b.n[other]!;
          for (let i = 0; i < 6; i++) {
            const m = mass[e.dofs[6 * a + i]!]!;
            for (let j = 0; j < 6; j++) m[e.dofs[6 * other + j]!]! += factor * block[i]![j]!;
          }
        }
      }
      // Integrate Bᵀ C B directly into the global matrix.
      function contribution(left: number[], right: number[], coefficient: number): void {
        if (coefficient === 0) return;
        for (const [a, i] of e.dofs.entries()) {
          const factor = b.jacobian * coefficient * left[a]!;
          if (factor === 0) continue;
          for (const [j, col] of e.dofs.entries()) stiffness[i]![col]! += factor * right[j]!;
        }
      }
      for (let a = 0; a < 3; a++) {
        for (let j = 0; j < 3; j++) {
          contribution(b.membrane[a]!, b.membrane[j]!, e.membrane[a]![j]!);
          contribution(b.membrane[a]!, b.bending[j]!, e.coupling[a]![j]!);
          contribution(b.bending[a]!, b.membrane[j]!, e.coupling[a]![j]!);
          contribution(b.bending[a]!, b.bending[j]!, e.bending[a]![j]!);
        }
      }
      for (let a = 0; a < 2; a++)
        for (let j = 0; j < 2; j++) contribution(b.shear[a]!, b.shear[j]!, e.transverse[a]![j]!);
      contribution(b.drilling, b.drilling, e.drilling);
    }
  }
  if (!stiffness.every((values) => values.every(Number.isFinite)))
    throw new RangeError('Non-finite shell stiffness');
  if (!mass.every((values) => values.every(Number.isFinite)))
    throw new RangeError('Non-finite shell mass');
  // Nonuniform density also gives gravitational moments about the midsurface.
  if (options.gravity !== undefined) {
    const acceleration = new Float64Array(n);
    for (let i = 0; i < n; i += 6) acceleration.set(g, i);
    const weight = product(mass, acceleration);
    for (let i = 0; i < n; i++) load[i]! += weight[i]!;
  }
  return {
    type: 'shell',
    mass,
    damping: options.damping === undefined ? 0 : scalar('damping', options.damping, 'nonNegative'),
    time: 0,
    velocity: new Float64Array(n),
    rest,
    stiffness,
    elements,
    free,
    load: finite(load),
    displacement: new Float64Array(n),
    reaction: new Float64Array(n),
  };
}

/** Hold fixed components at their current offsets and solve static shell equilibrium. */
export function solveShell(shell: Shell): void {
  advance(shell);
}

/** Advance a linear shell with consistent translational and rotary mass. */
export function stepShell(
  shell: Shell,
  dt: number,
  method: StructureIntegrator = 'implicit-midpoint'
): void {
  scalar('dt', dt);
  scalar('time', shell.time + dt);
  if (method !== 'implicit-midpoint' && method !== 'backward-euler')
    throw new RangeError('Unknown shell integrator');
  advance(shell, dt, method);
}

/** Current kinetic and elastic energy in J. */
export function shellEnergy(shell: Shell): { kinetic: number; elastic: number } {
  return energy(shell);
}

/** Shell response at the current displacement. */
export interface ShellResponse {
  strain: number[];
  curvature: number[];
  transverseStrain: number[];
  /** Material-axis stresses and strains in bottom-to-top ply order. */
  layers: ShellLayerResponse[];
  /** In-plane force per length, ordered xx, yy, xy. */
  membrane: number[];
  /** Bending moment per length, ordered xx, yy, xy. */
  moment: number[];
  /** Transverse force per length, ordered xz, yz. */
  shear: number[];
}

/** Local section resultants at natural coordinates r,s in [-1, 1], defaulting to the center. */
export function shellResponse(shell: Shell, r = 0, s = 0): ShellResponse[] {
  if (Math.abs(scalar('r', r, 'finite')) > 1 || Math.abs(scalar('s', s, 'finite')) > 1)
    throw new RangeError('Outside shell element');
  return shell.elements.map((e) => {
    const op = operators(e, r, s);
    const u = e.dofs.map((i) => shell.displacement[i]!);
    const strain = op.membrane.map((v) => dot(v, u));
    const curvature = op.bending.map((v) => dot(v, u));
    const transverseStrain = op.shear.map((v) => dot(v, u));
    return resultants(e, strain, curvature, transverseStrain);
  });
}

/** Compute section resultants for the facet. */
export function resultants(
  e: Facet,
  strain: number[],
  curvature: number[],
  transverseStrain: number[]
): ShellResponse {
  return {
    strain,
    curvature,
    transverseStrain,
    layers: e.layers.map((ply) => layerResponse(ply, strain, curvature, transverseStrain)),
    membrane: e.membrane.map((v, i) => dot(v, strain) + dot(e.coupling[i]!, curvature)),
    moment: e.bending.map((v, i) => dot(v, curvature) + dot(e.coupling[i]!, strain)),
    shear: e.transverse.map((v) => dot(v, transverseStrain)),
  };
}
