/** Rotation-free triangle edge kinematics. Each side contributes a signed
 * normal gradient divided by the height above the shared edge. */
import { cross, dot, scale, sub, type Vec } from '../collision/vector';
import { InvalidDeformation } from './nonlinear';

type Points = readonly Vec[];
const axes = [0, 1, 2];
function side(p: Points, a: number, b: number, c: number, sign: number) {
  const edge = sub(p[c]!, p[b]!),
    arm = sub(p[a]!, p[b]!);
  const length = Math.hypot(...edge),
    axis = scale(edge, 1 / length);
  const areaVector = scale(cross(edge, arm), sign);
  const twiceArea = Math.hypot(...areaVector);
  if (!(
    twiceArea > 64 * Number.EPSILON * length * Math.hypot(...arm) && Number.isFinite(twiceArea)
  ))
    throw new InvalidDeformation('Collapsed triangle shell hinge');
  const normal = scale(areaVector, 1 / twiceArea);
  const projection = dot(arm, axis) / length;
  return {
    a,
    b,
    c,
    edge,
    arm,
    sign,
    axis,
    length,
    normal,
    twiceArea,
    height: twiceArea / length,
    projection,
  };
}
type Side = ReturnType<typeof side>;
const angle = (m: Side, n: Side) =>
  Math.atan2(dot(cross(m.normal, m.axis), n.normal), dot(m.normal, n.normal));
export function triangleHinge(
  reference: Points,
  i: number,
  opposite: number,
  grad: Vec,
  native: boolean
) {
  const b = (i + 1) % 3,
    c = (i + 2) % 3;
  const m = side(reference, i, b, c, 1),
    n = side(reference, opposite, b, c, -1);
  // 4 A / L times h_main / (h_main + h_neighbour), multiplying
  // the three components of the symmetric curvature dyad.
  const k = (2 * m.height * m.height) / (m.height + n.height);
  const x = grad[0]!,
    y = grad[1]!,
    sense = native ? 1 : -1;
  return {
    i,
    opposite,
    b,
    c,
    native,
    initial: angle(m, n),
    height: m.height,
    main: m.projection,
    other: n.projection,
    weight: [sense * k * x * x, sense * k * y * y, -2 * k * x * y],
  };
}
export type TriangleHinge = ReturnType<typeof triangleHinge>;

interface Gradient {
  actual: number[];
  work: number[];
  derivative: number[][];
}
// The native BST approximation retains the initial edge projections and
// uses the main triangle's reference height on both sides. The current
// angle derivative is still needed in the constitutive part of its tangent.
function contribute(
  g: Gradient,
  s: Side,
  referenceHeight: number,
  projection: number,
  native: boolean
) {
  const { a, b, c, normal, height, edge, arm, sign, twiceArea, length } = s;
  const ids = [a, b, c],
    q = s.projection;
  const actual = [1, q - 1, -q],
    used = native ? [1, projection - 1, -projection] : actual;
  const inverse = 1 / (native ? referenceHeight : height);
  for (const [i, row] of ids.entries())
    for (const k of axes) {
      g.actual[3 * row + k]! += (actual[i]! * normal[k]!) / height;
      g.work[3 * row + k]! += used[i]! * normal[k]! * inverse;
    }
  // Differentiate the two edge vectors in each coordinate direction.
  // dN = sign (dEdge × arm + edge × dArm), dn = (I − nnᵀ)dN / |N|.
  for (const col of ids) {
    const de = col === b ? -1 : col === c ? 1 : 0;
    const da = col === b ? -1 : col === a ? 1 : 0;
    const v = axes.map((k) => sign * (de * arm[k]! - da * edge[k]!));
    for (const j of axes) {
      const dv = [0, 0, 0];
      dv[(j + 1) % 3] = -v[(j + 2) % 3]!;
      dv[(j + 2) % 3] = v[(j + 1) % 3]!;
      const dArea = (dv[0]! * normal[0]! + dv[1]! * normal[1]! + dv[2]! * normal[2]!) / twiceArea;
      const dLength = (de * edge[j]!) / (length * length);
      const dh = native ? 0 : dLength - dArea;
      const dq = native ? 0 : (de * arm[j]! + da * edge[j]!) / (length * length) - 2 * q * dLength;
      for (const k of axes) {
        const dn = dv[k]! / twiceArea - normal[k]! * dArea;
        for (const [i, row] of ids.entries()) {
          const dw = row === b ? dq : row === c ? -dq : 0;
          g.derivative[3 * row + k]![3 * col + j]! +=
            inverse * (used[i]! * (dn + normal[k]! * dh) + normal[k]! * dw);
        }
      }
    }
  }
}
export function edgeBending(h: TriangleHinge, p: Points) {
  const { i, opposite, b, c, native } = h;
  const m = side(p, i, b, c, 1),
    n = side(p, opposite, b, c, -1);
  const current = angle(m, n);
  const raw = current - h.initial;
  const change = native ? raw : Math.atan2(Math.sin(raw), Math.cos(raw));
  if (Math.abs(Math.abs(native ? current : change) - Math.PI) < 1e-12)
    throw new InvalidDeformation('Ambiguous triangle shell fold');
  const zero = () => new Array<number>(3 * p.length).fill(0);
  const g = {
    actual: zero(),
    work: zero(),
    derivative: Array.from({ length: 3 * p.length }, zero),
  };
  contribute(g, m, h.height, h.main, native);
  contribute(g, n, h.height, h.other, native);
  return { current, change, ...g, weight: h.weight, index: i };
}
