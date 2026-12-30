/** Rigid spheres and capsules integrated in the same six-degree-of-freedom
 * system as a flexible shell. */
import { quaternionRotate } from '@danielsimonjr/mathts-functions';
import { fields, scalar, vector } from './common';
import { closestCapsule, checkCapsuleSweep, type CapsuleFoot } from './shell-capsule';
import {
  contactBox,
  contactStation,
  relative,
  readSelfContact,
  type ShellContactPoint,
  type ShellContactResponse,
  type Hit,
  type ShellSelfContact,
} from './shell-contact';
import { checkPanelSweep, closestPanel, closestTriangles } from './shell-distance';
import type { SpatialAdd } from './spatial-linear';
import type { Panel } from './cohesive';

/** A sphere or capsule centered at a dedicated spatial node. The node
 * supplies mass, support and loads. A sphere defaults to inertia 2mR²/5. */
export interface ShellSphere {
  readonly node: number;
  readonly radius: number;
  /** Optional capsule. Vector from center to one end of the cylindrical
   * section in the node's local frame, in metres. Nonzero. Supply explicit
   * scalar inertia for a massive capsule node or bind it to a World body. */
  readonly halfAxis?: readonly number[];
  /** Zero-based panel indices excluded from contact with this probe. */
  readonly exclude?: readonly number[];
}

/** Rigid sphere or capsule to shell contact. Stiffnesses and dashpots are per
 * probe, in N-based units in place of Pa-based surface coefficients. */
export interface ShellSphereContact extends Pick<ShellSelfContact, 'law' | 'friction' | 'memory'> {
  /** Normal stiffness in N/m for Hooke or N/m^(3/2) for Hertz. */
  readonly normalStiffness: number;
  /** Normal dashpot in N s/m for Hooke or N s/m^(3/2) for Hertz. */
  readonly normalDamping?: number;
  /** Tangential spring in N/m. Hertz scaling applies only to one-step memory. */
  readonly shearStiffness?: number;
  /** Tangential dashpot for one-step memory, in the same units as normalDamping. */
  readonly shearDamping?: number;
  /** Limit relative to the sphere radius plus the panel half thickness. Default 0.9. */
  readonly maxPenetrationFraction?: number;
  /** Use the complete bilinear patch or two triangles split on corners 2–4. */
  readonly surface?: 'bilinear' | 'triangles';
  readonly spheres: readonly ShellSphere[];
}

/** Force on a probe at a single closest point on a panel. */
export interface ShellSpherePoint extends Omit<
  ShellContactPoint,
  'source' | 'sourceWeights' | 'station' | 'area' | 'pressure' | 'sourcePoint'
> {
  /** Index in sphereContact.spheres. */
  sphere: number;
  /** Spatial node at the sphere or capsule center. */
  node: number;
  center: number[];
  /** Active point on the capsule spine, when configured. Parameter in
   * [-1,1]. The frictional source moment is measured about this point. */
  spine?: { position: number[]; parameter: number; feature: 'cap' | 'barrel' | 'parallel' };
  /** Nonnegative compressive force in N before tangential friction. */
  normalForce: number;
}
export interface ShellSphereResponse extends Omit<ShellContactResponse, 'points'> {
  points: ShellSpherePoint[];
}
interface Model {
  elements: readonly Panel[];
  rest: Float64Array;
  displacement: Float64Array;
  rotation: Float64Array;
  lastSphereContact?: ShellSphereResponse;
}

export function readSphereContact(
  input: ShellSphereContact | undefined,
  nodes: number,
  panels: number
): ShellSphereContact | undefined {
  if (input === undefined) return undefined;
  fields('shell sphereContact', input, [
    'spheres',
    'surface',
    'law',
    'normalStiffness',
    'normalDamping',
    'friction',
    'shearStiffness',
    'shearDamping',
    'memory',
    'maxPenetrationFraction',
  ]);
  const { spheres: given, surface = 'bilinear', ...settings } = input;
  if (surface !== 'bilinear' && surface !== 'triangles')
    throw new RangeError('Expected bilinear or triangles sphere contact surface');
  if (!Array.isArray(given) || given.length === 0)
    throw new TypeError('Expected a nonempty sphere list');
  const used = new Set<number>();
  const spheres = Array.from(given, (sphere: ShellSphere) => {
    fields('shell sphere', sphere, ['node', 'radius', 'halfAxis', 'exclude']);
    const { node, radius, exclude = [] } = sphere;
    if (!Number.isInteger(node) || node < 0 || node >= nodes || used.has(node))
      throw new RangeError('Expected a distinct node for each shell contact sphere');
    used.add(node);
    scalar('sphere radius', radius);
    if (
      !Array.isArray(exclude) ||
      new Set(exclude).size !== exclude.length ||
      Array.from(exclude).some((i) => !Number.isInteger(i) || i < 0 || i >= panels)
    )
      throw new RangeError('Expected distinct shell panel exclusions');
    const halfAxis =
      sphere.halfAxis === undefined ? undefined : vector('capsule halfAxis', sphere.halfAxis);
    if (halfAxis) {
      const h = scalar('capsule half length', Math.hypot(...halfAxis));
      scalar('capsule radius bound', radius + h);
      if (h < 1e-12 * radius) throw new RangeError('Use a sphere for a vanishing capsule halfAxis');
    }
    return { node, radius, exclude: exclude.slice(), ...(halfAxis && { halfAxis }) };
  });
  const { subdivisions: _n, exclude: _skip, ...law } = readSelfContact(settings, panels);
  return { spheres, surface, ...law };
}

export function initializeSpheres(
  opt: ShellSphereContact,
  panels: readonly Panel[],
  mass: Float64Array,
  massless: Set<number>
) {
  const connected = new Set(panels.flatMap((p) => p.nodes));
  for (const { node, radius, halfAxis } of opt.spheres) {
    if (connected.has(node)) throw new RangeError('A rigid sphere node cannot be a shell corner');
    if (!mass[6 * node] && !mass[6 * node + 3]) {
      massless.add(node);
      continue;
    }
    const m = scalar('sphere mass', mass[6 * node]!);
    if (halfAxis && !mass[6 * node + 3]) throw new RangeError('Supply an explicit capsule inertia');
    if (!mass[6 * node + 3]) mass.fill(0.4 * m * radius * radius, 6 * node + 3, 6 * node + 6);
  }
}

const xyz = [0, 1, 2];
const orientation = (q: Float64Array, node: number) =>
  Array.from(q.subarray(4 * node, 4 * node + 4));
function search(s: Model, opt: ShellSphereContact, u: Float64Array, swept: boolean) {
  const history = !!(opt.friction || opt.normalDamping);
  const panels = s.elements.map((p, i) => ({
    ...contactBox(s, p, i, -p.section.layers[0]!.bottom, u, swept, history),
    sphere: false,
  }));
  const spheres = opt.spheres.map(({ node, radius, halfAxis }, i) => ({
    // A conservative bound for any intermediate orientation.
    ...contactBox(
      s,
      { nodes: [node] },
      i,
      halfAxis ? radius + Math.hypot(...halfAxis) : radius,
      u,
      swept,
      history
    ),
    radius,
    sphere: true,
  }));
  const boxes = [...panels, ...spheres];
  const extent = xyz.map((k) => {
    let lo = Infinity,
      hi = -Infinity;
    for (const b of boxes) {
      lo = Math.min(lo, b.min[k]!);
      hi = Math.max(hi, b.max[k]!);
    }
    return hi - lo;
  });
  const axis = xyz.reduce((a, b) => (extent[a]! >= extent[b]! ? a : b));
  boxes.sort((a, b) => a.min[axis]! - b.min[axis]!);
  let candidates = 0;
  for (const [i, a] of boxes.entries())
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j]!;
      if (b.min[axis]! > a.max[axis]!) break;
      if (a.sphere === b.sphere || xyz.some((k) => a.min[k]! > b.max[k]! || b.min[k]! > a.max[k]!))
        continue;
      const source = a.sphere ? a : b,
        target = a.sphere ? b : a;
      if (opt.spheres[source.i]!.exclude?.includes(target.i)) continue;
      source.neighbors.push(target.i);
      candidates++;
    }
  return { panels, spheres, candidates };
}

// The generic station kernel accepts a single source node and the unit
// weight used here cancels its half-area convention. A sphere contributes
// one force, independent of the panel's area or number of Gauss points.
const center = { n: [1], jacobian: 2 };
export function assembleSphereContact(
  s: Model,
  opt: ShellSphereContact,
  u: Float64Array,
  q: Float64Array,
  dt: number,
  internal: Float64Array,
  add: SpatialAdd
): ShellSphereResponse {
  const { panels, spheres, candidates } = search(s, opt, u, false);
  const origin = xyz.map((k) => s.rest[k]! + u[k]!);
  const points: ShellSpherePoint[] = [];
  let elastic = 0,
    frictionDissipation = s.lastSphereContact?.frictionDissipation ?? 0,
    dampingDissipation = s.lastSphereContact?.dampingDissipation ?? 0;
  if (![frictionDissipation, dampingDissipation].every((x) => Number.isFinite(x) && x >= 0))
    throw new RangeError('Invalid sphere contact loss history');
  const previous = spheres.map(() => [] as ShellSpherePoint[]);
  for (const point of s.lastSphereContact?.points ?? []) {
    if (
      !Number.isInteger(point.sphere) ||
      !Number.isInteger(point.target) ||
      !panels[point.target] ||
      opt.spheres[point.sphere]?.node !== point.node ||
      !Number.isFinite(point.gap) ||
      (point.shear &&
        (!Number.isFinite(point.shear.elastic) ||
          point.shear.elastic < 0 ||
          point.shear.elasticSlip.length !== 3 ||
          !Array.from(point.shear.elasticSlip).every(Number.isFinite)))
    )
      throw new RangeError('Invalid sphere contact history');
    previous[point.sphere]!.push(point);
  }
  for (const source of spheres) {
    const prior = previous[source.i]!;
    const hits: (Hit & { spine?: CapsuleFoot })[] = [];
    const { node, halfAxis } = opt.spheres[source.i]!;
    const axis = halfAxis && quaternionRotate(orientation(q, node), [...halfAxis]);
    const previousAxis = halfAxis && quaternionRotate(orientation(s.rotation, node), [...halfAxis]);
    for (const i of source.neighbors) {
      const target = panels[i]!,
        h = source.radius + target.radius;
      const x = relative(target.x, source.x[0]!);
      const spine = axis && closestCapsule(x, axis, opt.surface === 'triangles');
      const foot = spine ?? (opt.surface === 'triangles' ? closestTriangles : closestPanel)(x);
      const gap = foot.distance - h;
      if (gap < -1e-13 * h) hits.push({ target, foot, gap, ...(spine && { spine }) });
    }
    hits.sort((a, b) => a.gap - b.gap || a.target.i - b.target.i);
    const used = new Set<number>();
    for (const hit of hits) {
      const nodes = hit.target.panel.nodes;
      if (nodes.some((n) => used.has(n))) continue;
      for (const node of nodes) used.add(node);
      let id = prior.findIndex((p) => p.target === hit.target.i);
      if (id < 0)
        id = prior.findIndex((p) => panels[p.target]!.panel.nodes.some((n) => nodes.includes(n)));
      const old = id < 0 ? undefined : prior.splice(id, 1)[0];
      const { spine } = hit;
      const witness =
        spine && axis && previousAxis
          ? { axis, previousAxis, parameter: spine.parameter, free: spine.feature === 'barrel' }
          : undefined;
      // The material point corresponding to this witness had the same
      // axial parameter in the previous configuration. Its old normal
      // indentation uses the previous minimum over the entire spine.
      const sample = witness
        ? {
            ...source,
            x: [source.x[0]!.map((v, j) => v + witness.parameter * witness.axis[j]!)],
            previous: [
              source.previous[0]!.map((v, j) => v + witness.parameter * witness.previousAxis[j]!),
            ],
          }
        : source;
      const firstGap =
        !old && witness && (opt.normalDamping || opt.friction)
          ? {
              gap:
                closestCapsule(
                  relative(hit.target.previous, source.previous[0]!),
                  witness.previousAxis,
                  opt.surface === 'triangles'
                ).distance -
                source.radius -
                hit.target.radius,
            }
          : undefined;
      const { point, law } = contactStation(
        sample,
        0,
        center,
        origin,
        hit,
        opt,
        old ?? firstGap,
        false,
        dt,
        s.rotation,
        q,
        internal,
        add,
        witness
      );
      const {
        source: sphere,
        sourcePoint: centerPosition,
        area: _area,
        station: _station,
        sourceWeights: _weights,
        pressure: normalForce,
        ...data
      } = point;
      points.push({
        ...data,
        sphere,
        node,
        center: spine ? source.x[0]!.map((v, j) => v + origin[j]!) : centerPosition,
        ...(spine && {
          spine: { position: centerPosition, parameter: spine.parameter, feature: spine.feature },
        }),
        normalForce,
      });
      elastic += law.elastic + (point.shear?.elastic ?? 0);
      dampingDissipation += law.loss;
      frictionDissipation += point.shear?.loss ?? 0;
    }
    for (const p of prior) frictionDissipation += p.shear?.elastic ?? 0;
  }
  return { points, candidates, elastic, frictionDissipation, dampingDissipation };
}

/** Check the swept center or rotating spine against the entire moving patch. */
export function validateSphereSweep(
  s: Model,
  opt: ShellSphereContact,
  u: Float64Array,
  q: Float64Array
) {
  const { panels, spheres } = search(s, opt, u, true);
  for (const source of spheres)
    for (const i of source.neighbors) {
      const target = panels[i]!;
      const start = relative(target.start, source.start[0]!);
      const end = relative(target.x, source.x[0]!);
      const { node, halfAxis } = opt.spheres[source.i]!;
      if (halfAxis)
        checkCapsuleSweep(
          start,
          end,
          halfAxis,
          orientation(s.rotation, node),
          orientation(q, node),
          source.radius + target.radius,
          opt.maxPenetrationFraction ?? 0.9,
          opt.surface === 'triangles'
        );
      else
        checkPanelSweep(
          start,
          end,
          source.radius + target.radius,
          opt.maxPenetrationFraction ?? 0.9,
          opt.surface === 'triangles' ? closestTriangles : closestPanel
        );
    }
}
