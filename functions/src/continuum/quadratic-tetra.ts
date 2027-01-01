/** Quadratic isoparametric tetrahedra. Coordinate order is A, B, C, D, AB, BC, CA, AD, BD, CD. */
import { add, cross, dot, length, scale, sub, type Vec } from '../collision/vector';
import { finite, scalar, vector } from './common';
import { InvalidDeformation } from './nonlinear';
import type { Structure } from './structure';

export const edges = [
  [0, 1],
  [1, 2],
  [2, 0],
  [0, 3],
  [1, 3],
  [2, 3],
] as const;
const corners = [0, 1, 2, 3];
const axes = [0, 1, 2];
const center = [0.25, 0.25, 0.25, 0.25];
const natural = [
  [-1, -1, -1],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

type Matrix = readonly Vec[];
type MapVertices = readonly Matrix[];
export interface TetraGeometry {
  /** Reference Jacobian columns at each corner, affine in barycentric coordinates. */
  readonly maps: MapVertices;
  /** Alternate reference Jacobian columns for the Chrono 10 linear convention. */
  readonly stiffnessMaps?: MapVertices;
  /** Reference volume in the selected mass calculation. */
  readonly massVolume: number;
  readonly sign: number;
  readonly integration: readonly {
    volume: number;
    /** Parametric (r,s,t) in tetraPoint order. */
    coordinates?: Vec;
    gradients: Matrix;
    /** Physical map remains distinct from the Chrono 10 strain geometry. */
    physicalGradients?: Matrix;
  }[];
}

export function tetraWeights(l: Vec, quadratic: boolean) {
  if (!quadratic) return [...l];
  return [...l.map((x) => x * (2 * x - 1)), ...edges.map(([i, j]) => 4 * l[i]! * l[j]!)];
}
const values = tetraWeights;

export function tetraDerivatives(l: Vec, quadratic: boolean) {
  if (!quadratic) return natural;
  return [
    ...natural.map((g, i) => scale(g, 4 * l[i]! - 1)),
    ...edges.map(([i, j]) =>
      axes.map((k) => 4 * (l[i]! * natural[j]![k]! + l[j]! * natural[i]![k]!))
    ),
  ];
}
const derivatives = tetraDerivatives;

const vertexGradients = corners.map((i) =>
  derivatives(
    corners.map((j) => Number(i === j)),
    true
  )
);
function weighted(a: Matrix, weights: Vec) {
  return axes.map((i) => a.reduce((sum, v, k) => sum + v[i]! * weights[k]!, 0));
}
function jacobians(points: Matrix) {
  const relative = points.map((x) => sub(x, points[0]!));
  return vertexGradients.map((g) =>
    axes.map((k) =>
      weighted(
        relative,
        g.map((v) => v[k]!)
      )
    )
  );
}
function at(maps: MapVertices, l: Vec) {
  return axes.map((i) =>
    weighted(
      maps.map((m) => m[i]!),
      l
    )
  );
}

const det = (m: Matrix) => dot(m[0]!, cross(m[1]!, m[2]!));
function point(maps: MapVertices, l: Vec) {
  const j = at(maps, l);
  const determinant = det(j);
  const reciprocal = axes.map((i) =>
    scale(cross(j[(i + 1) % 3]!, j[(i + 2) % 3]!), 1 / determinant)
  );
  return { determinant, gradients: derivatives(l, true).map((g) => weighted(reciprocal, g)) };
}

// A determinant of three linear columns is cubic. Its Bernstein coefficients
// are averages of the mixed determinants for each unordered triple. Positive
// coefficients certify orientation everywhere, including edges and vertices.
const groups = new Map<string, number[]>();
const triples = corners.flatMap((i) =>
  corners.flatMap((j) => corners.map((k) => [i, j, k] as const))
);
for (const [index, triple] of triples.entries()) {
  const key = [...triple].sort().join('');
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key)!.push(index);
}
const basis = [...groups.values()];

function coefficients(j: MapVertices) {
  const products = j.map((b) => j.map((c) => cross(b[1]!, c[2]!)));
  const mixed = triples.map(([a, b, c]) => dot(j[a]![0]!, products[b]![c]!));
  return basis.map((ids) => ids.reduce((sum, i) => sum + mixed[i]!, 0) / ids.length);
}
// N_a N_b det(J) has degree seven on a curved cell. Integrate the product
// analytically for each cubic Bernstein basis function of the determinant.
// The reference simplex moment of ∏ λ_i^n_i is ∏ n_i! / (3 + ∑ n_i)!.
function massMoments() {
  type Term = [number, number[]];
  const shapes: Term[][] = [
    ...corners.map((i): Term[] => [
      [2, [i, i]],
      [-1, [i]],
    ]),
    ...edges.map(([i, j]): Term[] => [[4, [i, j]]]),
  ];
  const factorial = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800];
  return basis.map((ids) => {
    const triple = triples[ids[0]!]!;
    return shapes.map((a, i) =>
      shapes.slice(0, i + 1).map((b) => {
        let value = 0;
        for (const [p, x] of a)
          for (const [q, y] of b) {
            const count = [0, 0, 0, 0];
            for (const k of [...triple, ...x, ...y]) count[k]!++;
            value +=
              (p * q * count.reduce((v, n) => v * factorial[n]!, 1)) /
              factorial[6 + x.length + y.length]!;
          }
        return ids.length * value;
      })
    );
  });
}
let moments: ReturnType<typeof massMoments> | undefined;

/** Lower triangle of ∫ Nᵀ N dV on the physical reference map, including
 * when a different mapping has been selected for linear stiffness. */
export function quadraticMass(geometry: TetraGeometry) {
  const weights = (moments ??= massMoments());
  const jacobian = coefficients(geometry.maps);
  return weights[0]!.map((row, i) =>
    row.map(
      (_, j) => geometry.sign * jacobian.reduce((sum, c, k) => sum + c * weights[k]![i]![j]!, 0)
    )
  );
}

function bisect(maps: MapVertices, a: number, b: number) {
  const midpoint = axes.map((i) => scale(add(maps[a]![i]!, maps[b]![i]!), 0.5));
  return [a, b].map((k) => maps.map((m, i) => (i === k ? midpoint : m)));
}

function certify(maps: MapVertices, sign: number, threshold: number, rest?: MapVertices) {
  // Bound det(current) − threshold det(reference) for trial configurations.
  // Ambiguous intervals are split along the direction of largest Jacobian
  // variation. Stop conservatively for almost singular or unresolved maps.
  const root = coefficients(maps);
  let budget = 256;
  function check(j: MapVertices, r: MapVertices | undefined, depth: number): boolean {
    const c = depth === 0 ? root : coefficients(j),
      base = r && coefficients(r);
    const margin = c.map((v, i) => sign * v - threshold * (base ? sign * base[i]! : 1));
    if (!margin.every(Number.isFinite)) return false;
    if (margin.every((v) => v > 0)) return true;
    if (depth >= 16 || --budget < 0 || basis.some((ids, i) => ids.length === 1 && margin[i]! <= 0))
      return false;
    let a = 0,
      b = 1,
      spread = 0;
    for (const [p, q] of edges) {
      let distance = 0;
      for (const i of axes) for (const k of axes) distance += (j[p]![i]![k]! - j[q]![i]![k]!) ** 2;
      if (distance > spread) {
        a = p;
        b = q;
        spread = distance;
      }
    }
    const reference = r && bisect(r, a, b);
    return bisect(j, a, b).every((half, i) => check(half, reference?.[i], depth + 1));
  }
  if (!check(maps, rest, 0))
    throw new InvalidDeformation('Folded, singular or unresolved quadratic tetrahedron');
  return root;
}

// Positive degree-five tetrahedron quadrature. Weights are normalized to 1.
const rule: { l: number[]; w: number }[] = (
  [
    [0.7217942490673263, 0.09273525031089122, 0.07349304311636196],
    [0.06734224221009817, 0.3108859192633006, 0.11268792571801585],
  ] as const
).flatMap(([a, b, w]) => corners.map((i) => ({ l: corners.map((j) => (i === j ? a : b)), w })));
for (const [a, b] of edges)
  rule.push({
    l: corners.map((i) => (i === a || i === b ? 0.04550370412564965 : 0.45449629587435036)),
    w: 0.042546020777081466,
  });

// The Chrono 10 linear stiffness uses rounded coordinates and equal weights.
const fourPoint = corners.map((i) => ({
  l: corners.map((j) => (i === j ? 0.5854102 : 0.1381966)),
  w: 0.25,
}));
export function quadraticTetra(points: Matrix, convention: 'isoparametric' | 'chrono-10') {
  const maps = jacobians(points);
  const sign = Math.sign(det(at(maps, center)));
  const size = Math.max(...points.map((p) => length(sub(p, points[0]!))));
  const threshold = 64 * Number.EPSILON * size ** 3;
  certify(maps, sign, threshold);
  const integrate = (j: MapVertices, samples: typeof rule) =>
    samples.map(({ l, w }) => {
      const { determinant, gradients } = point(j, l);
      return {
        volume: (sign * determinant * w) / 6,
        coordinates: l.slice(1),
        gradients,
        ...(j !== maps && { physicalGradients: point(maps, l).gradients }),
      };
    });
  let integration = integrate(maps, rule);
  const volume = integration.reduce((sum, p) => sum + p.volume, 0);
  let massVolume = volume;
  let stiffnessMaps: MapVertices | undefined;
  if (convention === 'chrono-10') {
    // The native Jacobian adds the affine corner map to the isoparametric
    // one, then doubles the strain gradient and divides the weight by 8.
    // This is equivalent to the standard rule on a half-offset map.
    const cornerMap = points.slice(1, 4).map((x) => sub(x, points[0]!));
    massVolume = (sign * det(cornerMap)) / 6;
    if (!(massVolume > threshold / 6))
      throw new RangeError('Invalid corner volume for Chrono 10 convention');
    stiffnessMaps = maps.map((m) => m.map((v, k) => scale(add(v, cornerMap[k]!), 0.5)));
    certify(stiffnessMaps, sign, threshold);
    integration = integrate(stiffnessMaps, fourPoint);
  }
  return {
    volume,
    gradients: point(stiffnessMaps ?? maps, center).gradients,
    quadratic: { maps, sign, integration, massVolume, ...(stiffnessMaps && { stiffnessMaps }) },
  };
}

export function checkQuadraticTrial(geometry: TetraGeometry, displacement: Matrix) {
  const { maps, sign } = geometry;
  const current = jacobians(displacement).map((m, i) => m.map((c, k) => add(c, maps[i]![k]!)));
  return certify(current, sign, 1e-12, maps);
}

type TetraMesh = Pick<Structure, 'elements' | 'rest' | 'displacement' | 'velocity'>;
function getElement(s: TetraMesh, index: number) {
  const element = s.elements[index];
  if (!Number.isSafeInteger(index) || element?.type !== 'tetra')
    throw new RangeError('Expected tetrahedron index');
  return element;
}

export function tetraGradients(
  element: { readonly gradients: Matrix; readonly quadratic?: TetraGeometry },
  l: Vec,
  stress = false
) {
  const g = element.quadratic;
  if (!g) return element.gradients;
  return point(stress && g.stiffnessMaps ? g.stiffnessMaps : g.maps, l).gradients;
}

export function barycentric(coordinates: Vec) {
  const x = vector('tetrahedral coordinates', coordinates);
  const first = 1 - (x[0]! + x[1]! + x[2]!);
  if (first < -8 * Number.EPSILON || x.some((v) => v < 0 || v > 1))
    throw new RangeError('Point outside tetrahedron');
  return [Math.max(0, first), ...x];
}

/** Physical volume in m³ for the current or trial displacement, integrating
 * the complete determinant and rejecting folded configurations. */
export function tetraVolume(
  s: TetraMesh,
  index: number,
  displacement: Float64Array = s.displacement
) {
  const e = getElement(s, index);
  if (displacement.length !== s.rest.length)
    throw new RangeError('Expected one displacement per degree of freedom');
  const u = e.nodes.map((i) => Array.from(displacement.subarray(3 * i, 3 * i + 3)));
  if (e.quadratic) {
    const c = checkQuadraticTrial(e.quadratic, u);
    // The twenty cubic Bernstein basis functions each integrate to 1/120.
    return e.quadratic.sign * c.reduce((sum, k) => sum + k / 120, 0);
  }
  const map = axes.map((i) =>
    axes.map((k) =>
      u.reduce((sum, v, a) => sum + (v[i]! - u[0]![i]!) * e.gradients[a]![k]!, Number(i === k))
    )
  );
  const ratio = det(map);
  if (!Number.isFinite(ratio) || ratio <= 1e-12)
    throw new InvalidDeformation('Collapsed or inverted tetrahedron');
  return scalar('deformed volume', ratio * e.volume);
}

/** Interpolate the state at (r,s,t), the barycentric coordinates of B,C,D.
 * Weights and reference gradients follow the element connectivity. */
export function tetraPoint(s: TetraMesh, index: number, coordinates: Vec) {
  const e = getElement(s, index);
  const l = barycentric(coordinates);
  const weights = values(l, !!e.quadratic);
  const interpolate = (field: Float64Array) =>
    axes.map((k) => e.nodes.reduce((sum, id, i) => sum + field[3 * id + k]! * weights[i]!, 0));
  const rest = interpolate(s.rest),
    displacement = interpolate(s.displacement);
  return {
    rest,
    displacement,
    position: add(rest, displacement),
    velocity: interpolate(s.velocity),
    weights,
    gradients: tetraGradients(e, l),
  };
}

// Degree-five triangle quadrature, with positive normalized weights.
export const triangleQuadrature = [
  { l: [1 / 3, 1 / 3, 1 / 3], w: 0.225 },
  ...axes.map((i) => ({
    l: axes.map((k) => (i === k ? 0.05971587178977 : 0.470142064105115)),
    w: 0.132394152788506,
  })),
  ...axes.map((i) => ({
    l: axes.map((k) => (i === k ? 0.797426985353087 : 0.101286507323456)),
    w: 0.125939180544827,
  })),
];
const triangle = triangleQuadrature;

/** Equivalent nodal forces in element order (xyz triples) on the reference
 * face opposite the given local corner. Positive pressure points inward.
 * A traction vector specifies force per reference area in world coordinates.
 * A callback receives the interpolated reference position in metres.
 * The returned dead loads are independent of the current displacement. */
export function tetraFaceForces(
  s: TetraMesh,
  index: number,
  opposite: number,
  traction: number | Vec | ((position: Vec) => number | Vec)
): Float64Array {
  const element = getElement(s, index);
  if (!Number.isSafeInteger(opposite) || opposite < 0 || opposite > 3)
    throw new RangeError('Expected local corner 0 to 3');
  const points = element.nodes.map((n) => Array.from(s.rest.subarray(3 * n, 3 * n + 3)));
  const relative = points.map((p) => sub(p, points[0]!));
  const face = corners.filter((i) => i !== opposite);
  const out = new Float64Array(3 * points.length);
  for (const { l: uv, w } of triangle) {
    const l = corners.map((i) => (i === opposite ? 0 : uv[face.indexOf(i)]!));
    const weights = values(l, !!element.quadratic);
    const tr = typeof traction === 'function' ? traction(weighted(points, weights)) : traction;
    const load = typeof tr === 'number' ? scalar('pressure', tr, 'finite') : vector('traction', tr);
    const g = derivatives(l, !!element.quadratic);
    const tangent = (i: number, j: number) =>
      weighted(
        relative,
        g.map((v) => (j === 0 ? 0 : v[j - 1]!) - (i === 0 ? 0 : v[i - 1]!))
      );
    const a = face[0]!;
    const normal = cross(tangent(a, face[1]!), tangent(a, face[2]!));
    const direction = dot(normal, tangent(a, opposite)) > 0 ? 1 : -1;
    const force =
      typeof load === 'number' ? scale(normal, direction * load) : scale(load, length(normal));
    for (const [n, v] of weights.entries())
      for (const i of axes) out[3 * n + i]! += 0.5 * w * v * force[i]!;
  }
  return finite(out);
}
