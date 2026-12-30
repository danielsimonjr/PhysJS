/** A fully parameterized ANCF beam uses eight vector coordinates.
 * The centerline is cubic and each transverse director is linear. */
import type { AncfBeamLayerState, BeamConstitutive } from './ancf-beam-material';
import { shape } from './ancf-shape';
import { roots, inner } from './shell-distance';
import { InvalidDeformation, type TrialRate } from './nonlinear';
import type { SpatialAdd } from './spatial-linear';

type V = number[];
const xyz = [0, 1, 2],
  slots = [0, 1, 2, 3, 4, 5, 6, 7];
const cross = (a: V, b: V) => [
  a[1]! * b[2]! - a[2]! * b[1]!,
  a[2]! * b[0]! - a[0]! * b[2]!,
  a[0]! * b[1]! - a[1]! * b[0]!,
];
const unit = (x: V) => {
  const d = Math.hypot(...x);
  return x.map((v) => v / d);
};
const diff = (a: V, b: V) => xyz.map((i) => a[i]! - b[i]!);
const blend = (vectors: V[], weights: V) =>
  xyz.map((k) => {
    let result = 0;
    for (let i = 0; i < weights.length; i++) result += vectors[i]![k]! * weights[i]!;
    return result;
  });

export interface BeamGeometry {
  readonly integration: 'selective' | 'full';
  readonly materialFrame: 'section' | 'chrono-10';
  readonly length: number;
  readonly width: number;
  readonly height: number;
}
interface Station {
  readonly N: V;
  readonly gradients: V[];
  readonly basis: V[];
  readonly jacobian: number;
}
interface GaussPoint extends Station {
  readonly layer: AncfBeamLayerState;
  readonly weight: number;
  readonly poisson: boolean;
}

/** Constitutive aliases refer to the layer at the section center. */
export interface AncfBeamMember extends BeamGeometry, BeamConstitutive {
  readonly nodes: readonly number[];
  readonly dofs: readonly number[];
  readonly initial: V[];
  readonly points: GaussPoint[];
  readonly layers: readonly AncfBeamLayerState[];
}

/** Subtract the translational origin before forming derivatives. */
export function beamCoordinates(x: Float64Array, dofs: readonly number[]) {
  return slots.map((i) => xyz.map((k) => x[dofs[3 * i + k]!]! - (i % 4 === 0 ? x[dofs[k]!]! : 0)));
}

/** The spatial determinant is affine across each section and quartic
 * axially. Check all extrema on the four longitudinal corner lines. */
export function checkBeam(e: BeamGeometry, q: V[]) {
  const { length: L, width, height } = e;
  const chord = diff(q[4]!, q[0]!).map((x) => x / L);
  const p = q[1]!,
    r = q[5]!,
    a = q[2]!,
    b = q[3]!;
  const u = diff(q[6]!, a),
    v = diff(q[7]!, b);
  const area = [cross(a, b), blend([cross(u, b), cross(a, v)], [1, 1]), cross(u, v)];
  const linear = blend([chord, p, r], [6, -4, -2]),
    quadratic = blend([chord, p, r], [-6, 3, 3]);
  for (const y of [-width / 2, width / 2])
    for (const z of [-height / 2, height / 2]) {
      const tangent = [blend([p, u, v], [1, y / L, z / L]), linear, quadratic];
      const coeff = Array<number>(5).fill(0);
      for (const i of xyz) for (const j of xyz) coeff[i + j]! += inner(tangent[i]!, area[j]!);
      const threshold = 1e-12 * Math.max(1, ...coeff.map(Math.abs));
      for (const t of [0, 1, ...roots(coeff.slice(1).map((x, i) => x * (i + 1)))]) {
        const d = coeff.reduceRight((s, c) => s * t + c, 0);
        if (!(d > threshold))
          throw new InvalidDeformation('Inverted or collapsed ANCF beam section');
      }
    }
}

function interpolation(e: BeamGeometry, t: number, y: number, z: number) {
  const { N, T } = shape(t, e.length);
  const u = 1 - t;
  return {
    N: [N[0]!, N[1]!, u * y, u * z, N[2]!, N[3]!, t * y, t * z],
    derivatives: [
      [T[0]!, T[1]!, -y / e.length, -z / e.length, T[2]!, T[3]!, y / e.length, z / e.length],
      [0, 0, u, 0, 0, 0, t, 0],
      [0, 0, 0, u, 0, 0, 0, t],
    ],
  };
}
function reference(e: BeamGeometry, q: V[], t: number, y: number, z: number) {
  const { N, derivatives } = interpolation(e, t, y, z);
  const J = derivatives.map((w) => blend(q, w));
  const adj = xyz.map((i) => cross(J[(i + 1) % 3]!, J[(i + 2) % 3]!));
  const jacobian = inner(J[0]!, adj[0]!);
  if (!(jacobian > 0)) throw new InvalidDeformation('Invalid ANCF beam reference');
  return { N, derivatives, J, adj, jacobian };
}
function station(
  e: BeamGeometry,
  q: V[],
  t: number,
  y: number,
  z: number,
  layer: AncfBeamLayerState
): Station {
  const { N, derivatives, J, adj, jacobian } = reference(e, q, t, y, z);
  const x = unit(J[0]!),
    zAxis = unit(adj[2]!);
  // Chrono 10 applies both the shear multipliers and the split of
  // Poisson stiffness in the fixed reference xyz axes.
  const frame =
    e.materialFrame === 'chrono-10'
      ? [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ]
      : [x, cross(zAxis, x), zAxis];
  const basis = layer.materialAxes ? layer.materialAxes.map((axis) => blend(frame, axis)) : frame;
  const gradients = slots.map((i) => {
    const g = blend(
      adj,
      derivatives.map((v) => v[i]!)
    );
    return basis.map((v) => inner(g, v) / jacobian);
  });
  return { N, gradients, basis, jacobian };
}

const side = [
  [-Math.sqrt(0.6), 5 / 9],
  [0, 8 / 9],
  [Math.sqrt(0.6), 5 / 9],
] as const;
const face = [-1 / Math.sqrt(3), 1 / Math.sqrt(3)];
/** Full integration or a selective rule with three axial points and two
 * per transverse direction plus a centerline Poisson correction. */
export function beamPoints(e: BeamGeometry, q: V[], layer: AncfBeamLayerState) {
  const points: GaussPoint[] = [];
  const volume = e.length * e.width * layer.thickness;
  if (e.integration === 'full') {
    // For a straight affine reference the quartic energy has degree at
    // most eight along x and four in each transverse coordinate.
    const axial = [
      [-0.906179845938664, 0.23692688505618908],
      [-0.5384693101056831, 0.47862867049936647],
      [0, 128 / 225],
      [0.5384693101056831, 0.47862867049936647],
      [0.906179845938664, 0.23692688505618908],
    ] as const;
    for (const [xi, wx] of axial)
      for (const [eta, wy] of side)
        for (const [zeta, wz] of side) {
          const p = station(
            e,
            q,
            (1 + xi) / 2,
            (eta * e.width) / 2,
            layer.offset + (zeta * layer.thickness) / 2,
            layer
          );
          points.push({
            ...p,
            layer,
            poisson: false,
            weight: (volume * p.jacobian * wx * wy * wz) / 8,
          });
        }
    return points;
  }
  for (const xi of [-Math.sqrt(0.6), 0, Math.sqrt(0.6)]) {
    const t = (xi + 1) / 2,
      weight = volume * (xi === 0 ? 4 / 9 : 5 / 18);
    for (const poisson of [false, true]) {
      const rule = poisson ? [0] : face;
      for (const eta of rule)
        for (const zeta of rule) {
          const p = station(
            e,
            q,
            t,
            (eta * e.width) / 2,
            layer.offset + (zeta * layer.thickness) / 2,
            layer
          );
          points.push({ ...p, layer, poisson, weight: (p.jacobian * weight) / (poisson ? 1 : 4) });
        }
    }
  }
  return points;
}

/** Six axial Gauss points integrate Nᵀ N det J₀ up to degree ten. */
export function beamMass(e: AncfBeamMember) {
  const mass = slots.map(() => Array<number>(8).fill(0));
  const gravity = Array<number>(8).fill(0);
  for (const layer of e.layers) {
    const scale = (layer.density * e.length * e.width * layer.thickness) / 8;
    for (const [x, w] of [
      [0.9324695142031521, 0.17132449237917036],
      [0.6612093864662645, 0.3607615730481386],
      [0.2386191860831969, 0.46791393457269104],
    ] as const) {
      for (const t of [(1 - x) / 2, (1 + x) / 2])
        for (const y of face)
          for (const z of face) {
            const { N, jacobian } = reference(
              e,
              e.initial,
              t,
              (y * e.width) / 2,
              layer.offset + (z * layer.thickness) / 2
            );
            for (const i of slots) {
              const m = scale * w * jacobian * N[i]!;
              gravity[i]! += m;
              for (const j of slots) mass[i]![j]! += m * N[j]!;
            }
          }
    }
  }
  return { mass, gravity, total: gravity[0]! + gravity[4]! };
}

// Engineering strain order xx, yy, zz, xy, xz, yz. Actual shear
// stresses occupy the last three slots, preserving tensor contraction.
const shear = [
  [0, 1],
  [0, 2],
  [1, 2],
] as const;
const components = [0, 1, 2, 3, 4, 5];
function gradient(p: Station, q: V[]) {
  return xyz.map((i) =>
    blend(
      q,
      p.gradients.map((g) => g[i]!)
    )
  );
}
function fields(p: Station, u: V[], v?: V[]) {
  const U = gradient(p, u);
  const F = p.basis.map((axis, i) => axis.map((x, k) => x + U[i]![k]!));
  const strain = xyz.map((i) => inner(p.basis[i]!, U[i]!) + 0.5 * inner(U[i]!, U[i]!));
  for (const [i, j] of shear) strain.push(inner(p.basis[i]!, U[j]!) + inner(U[i]!, F[j]!));
  const V = v ? gradient(p, v) : undefined;
  const rate = xyz.map((i) => (V ? inner(F[i]!, V[i]!) : 0));
  for (const [i, j] of shear) rate.push(V ? inner(F[i]!, V[j]!) + inner(F[j]!, V[i]!) : 0);
  return { F, V, strain, rate };
}
function stress(e: BeamConstitutive, strain: V, poisson: boolean, full: boolean) {
  const m = e.orthotropic;
  const normal = [
    e.young * strain[0]!,
    (m?.young2 ?? e.young) * strain[1]!,
    (m?.young3 ?? e.young) * strain[2]!,
  ];
  if (poisson || full) {
    if (m) {
      for (const i of xyz)
        normal[i] = inner(m.normalStiffness[i]!, strain) - (full ? 0 : normal[i]!);
    } else {
      const tr = e.lambda * (strain[0]! + strain[1]! + strain[2]!);
      const diag = 2 * e.shear - e.young;
      for (const i of xyz) normal[i] = (full ? normal[i]! : 0) + (tr + diag * strain[i]!);
    }
  }
  if (poisson) normal.push(0, 0, 0);
  else normal.push(e.shearY * strain[3]!, e.shearZ * strain[4]!, e.shear * strain[5]!);
  return normal;
}
function tensor(v: V, s = 1) {
  return [
    [v[0]!, s * v[3]!, s * v[4]!],
    [s * v[3]!, v[1]!, s * v[5]!],
    [s * v[4]!, s * v[5]!, v[2]!],
  ];
}
function work(a: V, b: V) {
  return inner(a, b) + a[3]! * b[3]! + a[4]! * b[4]! + a[5]! * b[5]!;
}
function B(p: Station, F: V[]) {
  const rows: V[] = [];
  for (const g of p.gradients)
    for (const i of xyz) {
      const x = F[0]![i]!,
        y = F[1]![i]!,
        z = F[2]![i]!;
      rows.push([
        g[0]! * x,
        g[1]! * y,
        g[2]! * z,
        g[0]! * y + g[1]! * x,
        g[0]! * z + g[2]! * x,
        g[1]! * z + g[2]! * y,
      ]);
    }
  return rows;
}

export function beamPoint(
  e: AncfBeamMember,
  t: number,
  y: number,
  z: number,
  u: V[],
  v: V[],
  layer: AncfBeamLayerState
) {
  const p = station(e, e.initial, t, y, z, layer);
  const { F, strain, rate } = fields(p, u, v);
  const total = strain.map((x, i) => x + layer.alphaDamp * rate[i]!);
  const S = stress(layer, total, false, true);
  const second = tensor(S);
  const deformation = xyz.map((k) => F.map((r) => r[k]!));
  const jacobian = inner(F[0]!, cross(F[1]!, F[2]!));
  if (!(jacobian > 0) || !Number.isFinite(jacobian))
    throw new InvalidDeformation('Invalid ANCF beam point deformation');
  const cauchy = deformation.map((row) => {
    const product = second.map((s) => inner(row, s));
    return deformation.map((col) => inner(product, col) / jacobian);
  });
  const vm = Math.sqrt(
    0.5 * ((S[0]! - S[1]!) ** 2 + (S[0]! - S[2]!) ** 2 + (S[1]! - S[2]!) ** 2) +
      3 * (S[3]! ** 2 + S[4]! ** 2 + S[5]! ** 2)
  );
  return {
    layer: layer.index,
    z,
    weights: p.N,
    basis: p.basis,
    deformation,
    jacobian,
    cauchy,
    strain: tensor(strain, 0.5),
    strainRate: tensor(rate, 0.5),
    stress: second,
    vonMises: vm,
  };
}

/** Add the total Lagrangian element residual, geometric stiffness and
 * material derivative. During implicit stages δv = inverseStep δu. */
export function beamElement(
  e: AncfBeamMember,
  u: V[],
  internal: Float64Array,
  add: SpatialAdd,
  rate?: TrialRate,
  D?: SpatialAdd
) {
  const q = e.initial.map((r, i) => r.map((x, k) => x + u[i]![k]!));
  checkBeam(e, q);
  const v =
    rate && e.layers.some((layer) => layer.alphaDamp > 0)
      ? beamCoordinates(rate.velocity, e.dofs)
      : undefined;
  const full = e.integration === 'full';
  const inverse = rate?.inverseStep ?? 0;
  let energy = 0,
    power = 0;
  const K = new Float64Array(576),
    R = D && v ? new Float64Array(576) : undefined;
  for (const p of e.points) {
    const beta = v ? p.layer.alphaDamp : 0;
    const { F, V, strain, rate: epsDot } = fields(p, u, beta ? v : undefined);
    const elastic = stress(p.layer, strain, p.poisson, full);
    const viscous = stress(p.layer, epsDot, p.poisson, full).map((x) => beta * x);
    const total = elastic.map((x, i) => x + viscous[i]!);
    energy += 0.5 * p.weight * work(elastic, strain);
    power += p.weight * work(viscous, epsDot);
    const S = tensor(total);
    const G = p.gradients.map((g) => S.map((s) => inner(s, g)));
    const b = B(p, F),
      bv = V ? B(p, V) : undefined;
    for (let j = 0; j < 24; j++) {
      const mat = stress(p.layer, b[j]!, p.poisson, full);
      const d = bv ? stress(p.layer, bv[j]!, p.poisson, full) : null;
      const column = d ? components.map((k) => mat[k]! * (1 + beta * inverse) + beta * d[k]!) : mat;
      const id = e.dofs[j]!;
      internal[id]! += p.weight * work(b[j]!, total);
      for (let i = 0; i < 24; i++) {
        const geo =
          i % 3 === j % 3 ? inner(p.gradients[Math.floor(i / 3)]!, G[Math.floor(j / 3)]!) : 0;
        K[24 * i + j]! += p.weight * (work(b[i]!, column) + geo);
        if (R) R[24 * i + j]! += p.weight * beta * work(b[i]!, mat);
      }
    }
  }
  for (const [i, row] of e.dofs.entries())
    for (const [j, col] of e.dofs.entries()) {
      add(row, col, K[i * 24 + j]!);
      if (R) D!(row, col, R[i * 24 + j]!);
    }
  return { energy, power };
}

/** Integrate the full current traction over the positive-X face. The
 * transverse directors and hence the current area vector are constant
 * across a section, even when the initial member is curved or twisted. */
export function beamSection(e: AncfBeamMember, t: number, u: V[], v: V[]) {
  const director = (slot: number) =>
    xyz.map(
      (k) =>
        (1 - t) * (e.initial[slot]![k]! + u[slot]![k]!) +
        t * (e.initial[slot + 4]![k]! + u[slot + 4]![k]!)
    );
  const Y = director(2),
    Z = director(3);
  const area = cross(Y, Z);
  const totalForce = [0, 0, 0],
    totalMoment = [0, 0, 0];
  const layers = e.layers.map((layer) => {
    const force = [0, 0, 0],
      moment = [0, 0, 0];
    for (const [eta, wy] of side)
      for (const [zeta, wz] of side) {
        const y = (eta * e.width) / 2,
          z = layer.offset + (zeta * layer.thickness) / 2;
        const { cauchy } = beamPoint(e, t, y, z, u, v, layer);
        const dA = (e.width * layer.thickness * wy * wz) / 4;
        const df = cauchy.map((s) => inner(s, area) * dA);
        const dm = cross(blend([Y, Z], [y, z]), df);
        for (const k of xyz) {
          force[k]! += df[k]!;
          moment[k]! += dm[k]!;
        }
      }
    for (const k of xyz) {
      totalForce[k]! += force[k]!;
      totalMoment[k]! += moment[k]!;
    }
    return { layer: layer.index, force, moment };
  });
  return { force: totalForce, moment: totalMoment, layers };
}
