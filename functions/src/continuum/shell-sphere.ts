/** Rigid spheres integrated in the same six-degree-of-freedom system as
 * a flexible shell. Contact acts directly on the bilinear panel. */
import { fields, scalar } from './common';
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

/** A spherical body centered at a dedicated spatial node. The node
 * supplies its mass, support and loading, with inertia 2mR²/5 by default. */
export interface ShellSphere {
  readonly node: number;
  readonly radius: number;
  /** Zero-based panel indices excluded from contact with this sphere. */
  readonly exclude?: readonly number[];
}

/** Rigid sphere to shell contact. Stiffnesses and dashpots are per
 * sphere, in N-based units in place of Pa-based surface coefficients. */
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

/** Force on the sphere at a single closest point on a panel. */
export interface ShellSpherePoint extends Omit<
  ShellContactPoint,
  'source' | 'sourceWeights' | 'station' | 'area' | 'pressure' | 'sourcePoint'
> {
  /** Index in sphereContact.spheres. */
  sphere: number;
  /** Spatial node at the sphere center. */
  node: number;
  center: number[];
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
    fields('shell sphere', sphere, ['node', 'radius', 'exclude']);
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
    return { node, radius, exclude: exclude.slice() };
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
  for (const { node, radius } of opt.spheres) {
    if (connected.has(node)) throw new RangeError('A rigid sphere node cannot be a shell corner');
    if (!mass[6 * node] && !mass[6 * node + 3]) {
      massless.add(node);
      continue;
    }
    const m = scalar('sphere mass', mass[6 * node]!);
    if (!mass[6 * node + 3]) mass.fill(0.4 * m * radius * radius, 6 * node + 3, 6 * node + 6);
  }
}

const xyz = [0, 1, 2];
function search(s: Model, opt: ShellSphereContact, u: Float64Array, swept: boolean) {
  const history = !!(opt.friction || opt.normalDamping);
  const panels = s.elements.map((p, i) => ({
    ...contactBox(s, p, i, -p.section.layers[0]!.bottom, u, swept, history),
    sphere: false,
  }));
  const spheres = opt.spheres.map(({ node, radius }, i) => ({
    ...contactBox(s, { nodes: [node] }, i, radius, u, swept, history),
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
    const hits: Hit[] = [];
    for (const i of source.neighbors) {
      const target = panels[i]!,
        h = source.radius + target.radius;
      const foot = (opt.surface === 'triangles' ? closestTriangles : closestPanel)(
        relative(target.x, source.x[0]!)
      );
      const gap = foot.distance - h;
      if (gap < -1e-13 * h) hits.push({ target, foot, gap });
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
      const { point, law } = contactStation(
        source,
        0,
        center,
        origin,
        hit,
        opt,
        old,
        false,
        dt,
        s.rotation,
        q,
        internal,
        add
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
        node: source.panel.nodes[0]!,
        center: centerPosition,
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

/** Check the swept center against the entire moving patch. */
export function validateSphereSweep(s: Model, opt: ShellSphereContact, u: Float64Array) {
  const { panels, spheres } = search(s, opt, u, true);
  for (const source of spheres)
    for (const i of source.neighbors) {
      const target = panels[i]!;
      checkPanelSweep(
        relative(target.start, source.start[0]!),
        relative(target.x, source.x[0]!),
        source.radius + target.radius,
        opt.maxPenetrationFraction ?? 0.9,
        opt.surface === 'triangles' ? closestTriangles : closestPanel
      );
    }
}
