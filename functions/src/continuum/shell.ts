import { choFactor, choSolve } from '@danielsimonjr/mathts-functions';
import { cross, dot, length, sub, unit } from '../collision/vector';
import { readValue } from '../world/validate';
import { fields, finite, gravity, scalar, vector } from './common';

export interface ShellNode {
  readonly position: readonly number[];
  /** Global translations followed by rotations about global axes. */
  readonly fixed?: readonly boolean[];
  /** Force in N followed by moment in N m. */
  readonly load?: readonly number[];
}

export interface ShellElement {
  /** Four coplanar corners in perimeter order. */
  readonly nodes: readonly number[];
  readonly thickness: number;
  readonly young: number;
  readonly poisson: number;
  readonly density: number;
  /** Uniform pressure in Pa along the positive local normal. */
  readonly pressure?: number;
}

export interface ShellOptions {
  readonly nodes: readonly ShellNode[];
  readonly elements: readonly ShellElement[];
  readonly gravity?: readonly number[];
}

interface Facet {
  readonly dofs: number[];
  readonly x: number[];
  readonly y: number[];
  readonly z: number[];
  readonly px: number[];
  readonly py: number[];
  readonly membrane: number[][];
  readonly bending: number[][];
  readonly shear: number;
  readonly drilling: number;
}

export interface Shell {
  readonly type: 'shell';
  readonly elements: readonly Facet[];
  readonly stiffness: readonly (readonly number[])[];
  readonly free: readonly number[];
  readonly rest: Float64Array;
  readonly displacement: Float64Array;
  readonly load: Float64Array;
  readonly reaction: Float64Array;
}

const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const row = () => new Array<number>(24).fill(0);

function shape(element: Facet, r: number, s: number) {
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

function facet(input: ShellElement, points: number[][]): Facet {
  fields('shell element', input, ['nodes', 'young', 'poisson', 'thickness', 'density', 'pressure']);
  const ids = input.nodes;
  if (!Array.isArray(ids) || ids.length !== 4 || new Set(ids).size !== 4)
    throw new RangeError('Expected four distinct shell nodes');
  for (const id of ids)
    if (!Number.isInteger(id) || id < 0 || id >= points.length)
      throw new RangeError('Invalid shell node');
  const offsets = ids.map((id) => sub(points[id]!, points[ids[0]!]!));
  const x = unit(offsets[1]!);
  const z = x && unit(cross(x, offsets[3]!));
  if (!x || !z) throw new RangeError('Degenerate shell');
  const y = cross(z, x);
  const span = Math.max(...offsets.map(length));
  if (Math.abs(dot(z, offsets[2]!)) > 1e-10 * span)
    throw new RangeError('Expected coplanar shell nodes');
  const young = scalar('young', input.young),
    t = scalar('thickness', input.thickness);
  const nu = scalar('poisson', input.poisson, 'finite');
  if (nu <= -1 || nu >= 0.5) throw new RangeError('Invalid Poisson ratio');
  const gt = (young * t) / (2 * (1 + nu));
  const c = (young * t) / (1 - nu ** 2);
  const membrane = [
    [c, nu * c, 0],
    [nu * c, c, 0],
    [0, 0, gt],
  ];
  const e: Facet = {
    dofs: Array.from({ length: 24 }, (_, i) => 6 * ids[Math.floor(i / 6)]! + (i % 6)),
    x,
    y,
    z,
    px: offsets.map((p) => dot(p, x)),
    py: offsets.map((p) => dot(p, y)),
    membrane,
    bending: membrane.map((values) => values.map((v) => (v * t * t) / 12)),
    shear: (5 * gt) / 6,
    drilling: 1e-5 * gt,
  };
  for (const [r, s] of corners) shape(e, r, s);
  return e;
}

/** Linear flat shell. Two-by-two Gauss integration of membrane, bending and tied shear. */
export function createShell(options: ShellOptions): Shell {
  fields('shell', options, ['nodes', 'elements', 'gravity']);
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
  const elements: Facet[] = [];
  for (const input of options.elements) {
    const e = facet(input, points);
    elements.push(e);
    const density = scalar('density', input.density);
    const pressure =
      input.pressure === undefined ? 0 : scalar('pressure', input.pressure, 'finite');
    const traction = e.z.map((normal, i) => pressure * normal + input.thickness * density * g[i]!);
    for (const [r, s] of corners) {
      const b = operators(e, r / Math.sqrt(3), s / Math.sqrt(3));
      for (let a = 0; a < 4; a++) {
        for (let d = 0; d < 3; d++)
          load[e.dofs[6 * a + d]!]! += b.jacobian * b.n[a]! * traction[d]!;
      }
      // Integrate Bᵀ C B directly into the global matrix.
      function contribution(left: number[], right: number[], coefficient: number): void {
        if (!coefficient) return;
        for (const [a, i] of e.dofs.entries()) {
          const factor = b.jacobian * coefficient * left[a]!;
          if (factor === 0) continue;
          for (const [j, col] of e.dofs.entries()) stiffness[i]![col]! += factor * right[j]!;
        }
      }
      for (let a = 0; a < 3; a++) {
        for (let j = 0; j < 3; j++) {
          contribution(b.membrane[a]!, b.membrane[j]!, e.membrane[a]![j]!);
          contribution(b.bending[a]!, b.bending[j]!, e.bending[a]![j]!);
        }
      }
      for (const shear of b.shear) contribution(shear, shear, e.shear);
      contribution(b.drilling, b.drilling, e.drilling);
    }
  }
  if (!stiffness.every((values) => values.every(Number.isFinite)))
    throw new RangeError('Non-finite shell stiffness');
  return {
    type: 'shell',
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
  const { stiffness, free, load } = shell;
  const u = Array.from(shell.displacement);
  for (const i of free) u[i] = 0;
  if (free.length) {
    const reduced = free.map((i) => free.map((j) => stiffness[i]![j]!));
    const solution = choSolve(
      choFactor(reduced),
      free.map((i) => load[i]! - dot(stiffness[i]!, u))
    );
    for (const [a, i] of free.entries()) u[i] = solution[a]!;
  }
  const reaction = Float64Array.from(stiffness, (values, i) => dot(values, u) - load[i]!);
  for (const i of free) reaction[i] = 0;
  finite(reaction);
  shell.displacement.set(finite(Float64Array.from(u)));
  shell.reaction.set(reaction);
}

export interface ShellResponse {
  strain: number[];
  curvature: number[];
  transverseStrain: number[];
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
    return {
      strain,
      curvature,
      transverseStrain,
      membrane: e.membrane.map((v) => dot(v, strain)),
      moment: e.bending.map((v) => dot(v, curvature)),
      shear: transverseStrain.map((v) => e.shear * v),
    };
  });
}
