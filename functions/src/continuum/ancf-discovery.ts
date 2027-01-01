/** Automatic contact on a network of cubic ANCF spans. Sweep the
 * Bézier hulls, then project material stations onto entire strands. */
import type { AncfCable, SparseAncfCable } from './ancf-cable';
import { controls, cubic, subset } from './ancf-contact';
import { clear, pairControls, pairFoot } from './ancf-distance';
import { fields, finite, scalar } from './common';
import { InvalidDeformation } from './nonlinear';
import { checkPanelSweep } from './shell-distance';

type Model = AncfCable | SparseAncfCable;
type Elements = Model['elements'];
const axes = [0, 1, 2];
const gauss = [0.5 - 0.5 / Math.sqrt(3), 0.5 + 0.5 / Math.sqrt(3)];

/** Integrate twice with half weights. Each source interval has two
 * Gauss stations. Topology is always based on the complete network. */
export interface AncfCableLineOptions {
  /** Maximum nominal interval length (m). */
  readonly maxSpacing: number;
  /** Only these spans can contact each other. Defaults to all. */
  readonly elements?: readonly number[];
  /** Use all pairs, only self-contact or only inter-strand contact. */
  readonly scope?: 'all' | 'within' | 'between';
  /** Exclude nearby spans on the same strand up to this shortest
   * material path length between endpoints (m). Default one diameter.
   * Shared nodes are always excluded. */
  readonly exclusionLength?: number;
}
export interface AncfCableCandidate {
  /** Canonical sorted span indices. */
  readonly a: number;
  readonly b: number;
}
export interface AncfCableDiscovery {
  /** Sweep axis, 0 = x, 1 = y, 2 = z. */
  readonly axis: number;
  readonly spans: number;
  /** Number of pairs overlapping along the sweep axis, before filtering. */
  readonly tests: number;
  /** Conservative candidates, including swept bounds on a trial. */
  readonly candidates: readonly AncfCableCandidate[];
}
export interface AncfCableLineReport extends AncfCableDiscovery {
  /** Number of source stations visited (all target strands combined). */
  readonly stations: number;
  /** Number of station-to-span projections. */
  readonly projections: number;
  /** Candidate indices with geometric overlap but no sampled contact
   * in either direction between these spans and the opposite strand. */
  readonly unresolved: readonly number[];
}

function count(length: number, options: AncfCableLineOptions) {
  const n = Math.max(1, Math.ceil(length / options.maxSpacing));
  if (n > 65536) throw new RangeError('Too many cable integration intervals. Refine the mesh.');
  return n;
}

export function lineInput(options: AncfCableLineOptions, elements: Elements): AncfCableLineOptions {
  fields('automatic cable contact', options, [
    'maxSpacing',
    'scope',
    'exclusionLength',
    'elements',
  ]);
  scalar('maxSpacing', options.maxSpacing);
  if (options.exclusionLength !== undefined)
    scalar('exclusionLength', options.exclusionLength, 'nonNegative');
  if (options.scope !== undefined && !['all', 'within', 'between'].includes(options.scope))
    throw new RangeError('Unknown cable contact scope');
  const selected = subset(options.elements, elements.length);
  for (const i of selected) count(elements[i]!.length, options);
  return { ...options, ...(options.elements && { elements: selected }) };
}

interface Edge {
  to: number;
  length: number;
}
function network(m: Model) {
  const edges = Array.from({ length: m.rest.length / m.dofsPerNode }, (): Edge[] => []);
  for (const { nodes, length } of m.elements) {
    const a = nodes[0]!,
      b = nodes[1]!;
    edges[a]!.push({ to: b, length });
    edges[b]!.push({ to: a, length });
  }
  // A hinge connects distinct slope nodes with zero material distance.
  // Adjacent spans must remain excluded even with a zero cutoff.
  for (const { nodes } of m.hinges ?? [])
    for (const node of nodes.slice(1)) {
      edges[node]!.push({ to: nodes[0]!, length: 0 });
      edges[nodes[0]!]!.push({ to: node, length: 0 });
    }
  const labels = new Int32Array(edges.length).fill(-1);
  for (let root = 0; root < edges.length; root++) {
    if (labels[root] !== -1) continue;
    const stack = [root];
    labels[root] = root;
    while (stack.length) {
      for (const { to } of edges[stack.pop()!]!)
        if (labels[to] === -1) {
          labels[to] = root;
          stack.push(to);
        }
    }
  }
  const component = m.elements.map((e) => labels[e.nodes[0]!]!);
  // Bounded shortest paths from both ends. Nonnegative lengths permit
  // pruning as soon as a path exceeds the local exclusion radius.
  function neighborhood(i: number, cutoff: number) {
    const queue = [...m.elements[i]!.nodes];
    const distance = new Map(queue.map((node) => [node, 0]));
    for (let j = 0; j < queue.length; j++) {
      const node = queue[j]!;
      for (const edge of edges[node]!) {
        const d = distance.get(node)! + edge.length;
        if (d <= cutoff && d < (distance.get(edge.to) ?? Infinity)) {
          distance.set(edge.to, d);
          queue.push(edge.to);
        }
      }
    }
    return distance;
  }
  return { component, neighborhood };
}

function sweep(
  m: Model,
  u: Float64Array,
  options: AncfCableLineOptions,
  diameter: number,
  previous?: Float64Array
) {
  const { component, neighborhood } = network(m);
  const origin = [0, 0, 0];
  const bounds = subset(options.elements, m.elements.length).map((i) => {
    const e = m.elements[i]!;
    const hull = controls(m, u, e, origin);
    if (previous) hull.push(...controls(m, previous, e, origin));
    const high = axes.map((k) => Math.max(...hull.map((p) => p[k]!)));
    const low = axes.map((k) => Math.min(...hull.map((p) => p[k]!)));
    if (!high.every(Number.isFinite) || !low.every(Number.isFinite))
      throw new InvalidDeformation('Non-finite cable bounds');
    return { i, high, low };
  });
  // Choose the fewest one-dimensional overlaps, without visiting the
  // candidate pairs on the two more crowded axes.
  let axis = 0,
    tests = Infinity;
  for (const k of axes) {
    const ends = bounds.map((b) => b.high[k]!).sort((a, b) => a - b);
    const starts = bounds.map((b) => b.low[k]!).sort((a, b) => a - b);
    let n = 0,
      j = 0;
    for (const [i, x] of starts.entries()) {
      while (j < i && x - ends[j]! > diameter) j++;
      n += i - j;
    }
    if (n < tests) {
      axis = k;
      tests = n;
    }
  }
  const candidates: AncfCableCandidate[] = [];
  const active = new Set<(typeof bounds)[number]>();
  const cutoff = options.exclusionLength ?? diameter;
  bounds.sort((a, b) => a.low[axis]! - b.low[axis]! || a.i - b.i);
  for (const b of bounds) {
    let excluded: Map<number, number> | undefined;
    for (const a of active) {
      if (b.low[axis]! - a.high[axis]! > diameter) {
        active.delete(a);
        continue;
      }
      if (axes.some((k) => a.low[k]! - b.high[k]! > diameter || b.low[k]! - a.high[k]! > diameter))
        continue;
      if (component[a.i] === component[b.i]) {
        if (options.scope === 'between') continue;
        const local = (excluded ??= neighborhood(b.i, cutoff));
        if (m.elements[a.i]!.nodes.some((node) => local.has(node))) continue;
      } else if (options.scope === 'within') continue;
      candidates.push({ a: Math.min(a.i, b.i), b: Math.max(a.i, b.i) });
    }
    active.add(b);
  }
  candidates.sort((x, y) => x.a - y.a || x.b - y.b);
  return { component, discovery: { axis, spans: bounds.length, tests, candidates } };
}

/** Query current bounds, or swept bounds from the accepted displacement
 * to a trial displacement, using the model's automatic contact settings. */
export function discoverAncfCablePairs(m: Model, trial?: Float64Array): AncfCableDiscovery {
  const config = m.selfContact;
  if (!config || !('automatic' in config)) throw new RangeError('Expected automatic cable contact');
  if (trial !== undefined && (!(trial instanceof Float64Array) || trial.length !== m.rest.length))
    throw new RangeError('Invalid cable trial displacement');
  const options = lineInput(config.automatic, m.elements);
  const diameter = scalar('combined radius', 2 * scalar('cableRadius', config.cableRadius));
  return sweep(
    m,
    finite(trial ?? m.displacement),
    options,
    diameter,
    trial && finite(m.displacement)
  ).discovery;
}

type Hit = ReturnType<typeof pairFoot> & { a: number; b: number };
interface Target {
  b: number;
  pair: number;
}
interface Strand {
  targets: Target[];
  active: boolean;
}

export function lineContacts(
  m: Model,
  u: Float64Array,
  options: AncfCableLineOptions,
  diameter: number,
  maxPenetration: number,
  previous: Float64Array | undefined,
  record: (hit: Hit, pair: number, weight: number) => void
): AncfCableLineReport {
  const { component, discovery } = sweep(m, u, options, diameter, previous);
  const targets = new Map<number, Map<number, Strand>>();
  function link(a: number, b: number, pair: number) {
    let groups = targets.get(a);
    if (!groups) {
      groups = new Map();
      targets.set(a, groups);
    }
    const key = component[b]!;
    let strand = groups.get(key);
    if (!strand) {
      strand = { targets: [], active: false };
      groups.set(key, strand);
    }
    strand.targets.push({ b, pair });
  }
  for (const [i, { a, b }] of discovery.candidates.entries()) {
    const end = pairControls(m, u, a, b);
    if (previous) {
      const start = pairControls(m, previous, a, b);
      if (!clear([...start, ...end], diameter))
        checkPanelSweep(start, end, diameter, maxPenetration, pairFoot, 'cable');
    }
    if (clear(end, diameter)) continue;
    const minimum = diameter * (1 - maxPenetration);
    if (!previous && !clear(end, minimum) && pairFoot(end).distance < minimum)
      throw new InvalidDeformation('Excessive cable pair penetration');
    link(a, b, i);
    link(b, a, i);
  }
  let stations = 0,
    projections = 0;
  for (const [a, groups] of targets) {
    const e = m.elements[a]!,
      n = count(e.length, options);
    const weight = e.length / (4 * n);
    const origin = axes.map((k) => m.rest[e.dofs[k]!]! + u[e.dofs[k]!]!);
    const [p, q, r, w] = controls(m, u, e, origin);
    for (let i = 0; i < n; i++)
      for (const g of gauss) {
        stations++;
        const t = (i + g) / n,
          s = 1 - t;
        const center = axes.map(
          (k) =>
            origin[k]! +
            (s * s * (s * p![k]! + 3 * t * q![k]!) + t * t * (3 * s * r![k]! + t * w![k]!))
        );
        // A target knot belongs to just one nearest span. Separate
        // strands may each contribute a force at the same material point.
        for (const strand of groups.values()) {
          let best: Hit | undefined;
          let pair = -1;
          for (const target of strand.targets) {
            projections++;
            const b = target.b;
            const { parameter, delta, distance } = cubic(controls(m, u, m.elements[b]!, center));
            if (distance < (best?.distance ?? diameter)) {
              best = { a, b, t, u: parameter, delta, distance };
              pair = target.pair;
            }
          }
          if (!best) continue;
          record(best, pair, weight);
          strand.active = true;
        }
      }
  }
  // Do not silently accept a fully missed contact patch in a solve.
  // An adjacent target span can legitimately win a projection at a seam.
  const unresolved: number[] = [];
  for (const [i, { a, b }] of discovery.candidates.entries()) {
    const first = targets.get(a)?.get(component[b]!);
    if (!first || first.active || targets.get(b)?.get(component[a]!)?.active) continue;
    const end = pairControls(m, u, a, b);
    if (clear(end, diameter)) continue;
    const d = pairFoot(end).distance;
    if (d < diameter * (1 - maxPenetration))
      throw new InvalidDeformation('Excessive cable pair penetration');
    if (d < diameter * (1 - 1e-10)) unresolved.push(i);
  }
  if (previous && unresolved.length)
    throw new InvalidDeformation('Unresolved cable line contact. Reduce maxSpacing.');
  return { ...discovery, stations, projections, unresolved };
}
