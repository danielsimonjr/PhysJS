import type { NumericInput } from '@danielsimonjr/physjs-core';
import { getBodyType, getLinearVelocity, getPosition } from '../world/bodies';
import { requireSlot } from '../world/handles';
import { readValue } from '../world/validate';
import { applyForce } from '../dynamics/loads';
import { applyImpulse } from '../dynamics/actions';
import { faceKey, type SoftSkin } from './soft-binding';
import { isClosed } from './soft-volume';

/** Buffers for the deformed skin geometry. */
export interface SoftSkinBuffers {
  readonly topologyVersion: number;
  /** World-space vectors, tightly packed with one XY or XYZ tuple per vertex. */
  readonly positions: Float32Array;
  readonly velocities: Float32Array;
  readonly normals: Float32Array;
  /** Only surviving primitives. elementIds maps draw order to original primitive IDs. */
  readonly indices: Uint32Array;
  readonly elementIds: Uint32Array;
  readonly activeVertices: Uint8Array;
  readonly closed: boolean;
}

interface State {
  buffers: SoftSkinBuffers;
  active: Uint8Array;
  first: Int32Array;
  coordinates: number[][];
}

const states = new WeakMap<SoftSkin, State>();

function topology(skin: SoftSkin): State {
  const { body, vertices, elements } = skin;
  const prior = states.get(skin);
  if (prior?.buffers.topologyVersion === body.topologyVersion) return prior;
  const d = body.world.dims,
    n = vertices.length;
  const surface = new Set(body.surface.map(faceKey));
  const faces: number[][] = [],
    live: number[] = [];
  const active = new Uint8Array(elements.length),
    activeVertices = new Uint8Array(n);
  const first = new Int32Array(n).fill(-1);
  for (const [i, f] of elements.entries()) {
    const exists =
      typeof f.support === 'string'
        ? surface.has(f.support)
        : f.support.every((group) => group.some((j) => body.cells[j]!.active));
    if (!exists || f.links?.some((id) => !body.edges[id]!.active)) continue;
    for (const v of f.vertices) {
      activeVertices[v] = 1;
      if (first[v] === -1) first[v] = i;
    }
    faces.push([...f.vertices]);
    active[i] = 1;
    live.push(i);
  }
  const buffers: SoftSkinBuffers = {
    topologyVersion: body.topologyVersion,
    positions: prior?.buffers.positions ?? new Float32Array(n * d),
    velocities: prior?.buffers.velocities ?? new Float32Array(n * d),
    normals: prior?.buffers.normals ?? new Float32Array(n * d),
    indices: new Uint32Array(faces.flat()),
    elementIds: new Uint32Array(live),
    activeVertices,
    closed: isClosed(faces),
  };
  const coordinates = prior?.coordinates ?? vertices.map(() => new Array<number>(d).fill(0));
  const state = { buffers, active, coordinates, first };
  states.set(skin, state);
  return state;
}

/** Interpolate coordinates from the bound vertices. */
export function interpolate(
  x: readonly number[][],
  particles: readonly number[],
  weights: readonly number[],
  out: number[]
) {
  const base = x[particles[0]!]!;
  for (let k = 0; k < out.length; k++) {
    let v = base[k]!;
    for (let i = 1; i < particles.length; i++)
      v += weights[i]! * (x[particles[i]!]![k]! - base[k]!);
    out[k] = v;
  }
  return out;
}

/** Keep picking independent of the precision and lifetime of rendering buffers. */
export function geometry(skin: SoftSkin) {
  const state = topology(skin);
  const { body, vertices } = skin;
  const x = body.particles.map((h) => getPosition(body.world, h));
  for (const [id, v] of vertices.entries()) {
    const p = state.coordinates[id]!;
    if (state.first[id] === -1) p.fill(0);
    else interpolate(x, v.particles, v.weights, p);
  }
  return state;
}

/** Right normal in 2D or oriented doubled area in 3D. */
export function facetNormal(x: number[][], out: number[]) {
  const a = x[0]!,
    b = x[1]!;
  const dx = b[0]! - a[0]!,
    dy = b[1]! - a[1]!;
  if (x.length === 2) {
    out[0] = dy;
    out[1] = -dx;
  } else {
    const c = x[2]!;
    const dz = b[2]! - a[2]!,
      u = c[0]! - a[0]!,
      v = c[1]! - a[1]!,
      w = c[2]! - a[2]!;
    out[0] = dy * w - dz * v;
    out[1] = dz * u - dx * w;
    out[2] = dx * v - dy * u;
  }
  return out;
}

/** Refresh reusable graphics buffers, with length/area-weighted vertex normals. */
export function updateSoftSkin(skin: SoftSkin): SoftSkinBuffers {
  const { buffers, coordinates, first } = geometry(skin);
  const { positions, velocities, normals, elementIds } = buffers;
  const { body, vertices } = skin;
  const d = body.world.dims;
  const speeds = body.particles.map((h) => getLinearVelocity(body.world, h));
  const scratch = new Array<number>(d).fill(0);
  for (const [i, v] of vertices.entries()) {
    positions.set(coordinates[i]!, i * d);
    if (first[i] === -1) scratch.fill(0);
    else interpolate(speeds, v.particles, v.weights, scratch);
    velocities.set(scratch, d * i);
  }
  normals.fill(0);
  for (const id of elementIds) {
    const f = skin.elements[id]!.vertices;
    facetNormal(
      f.map((v) => coordinates[v]!),
      scratch
    );
    for (const i of f) for (let k = 0; k < d; k++) normals[d * i + k]! += scratch[k]!;
  }
  for (let i = 0; i < normals.length; i += d) {
    const len = Math.hypot(normals[i]!, normals[i + 1]!, d === 3 ? normals[i + 2]! : 0);
    if (len) for (let k = 0; k < d; k++) normals[i + k]! /= len;
  }
  if (
    !positions.every(Number.isFinite) ||
    !velocities.every(Number.isFinite) ||
    !normals.every(Number.isFinite)
  )
    throw new RangeError('skin exceeds graphics buffer range');
  return buffers;
}

/** Sample on a deforming skin. */
export interface SoftSkinPoint {
  readonly skin: SoftSkin;
  /** Original element ID, stable across index compaction. */
  readonly element: number;
  readonly barycentric: readonly number[];
  readonly topologyVersion: number;
  readonly point: readonly number[];
  readonly velocity: readonly number[];
  readonly particles: readonly number[];
  readonly weights: readonly number[];
}

/** Use the private activity mask rather than caller-writable render indices. */
export function* liveSkinElements(skin: SoftSkin): Generator<[number, readonly number[]]> {
  const { active } = topology(skin);
  for (const [i, face] of skin.elements.entries()) if (active[i]) yield [i, face.vertices];
}

/** Compose facet and host coordinates before evaluating mass or transferring impulse. */
export function skinWeights(skin: SoftSkin, face: readonly number[], b: readonly number[]) {
  const { vertices } = skin;
  const contributions = new Map<number, number>();
  for (const [i, id] of face.entries()) {
    const v = vertices[id]!;
    if (!b[i]) continue;
    for (const [j, p] of v.particles.entries())
      contributions.set(p, (contributions.get(p) ?? 0) + b[i]! * v.weights[j]!);
  }
  const particles = [...contributions.keys()],
    weights = [...contributions.values()];
  return { particles, weights };
}

/** Evaluate an element material point, combining shared host particle weights. */
export function sampleSoftSkin(
  skin: SoftSkin,
  element: number,
  barycentric: NumericInput
): SoftSkinPoint {
  const { body } = skin;
  const d = body.world.dims;
  if (!Number.isInteger(element) || !topology(skin).active[element])
    throw new RangeError('inactive skin element');
  const face = skin.elements[element]!.vertices;
  const b = readValue('barycentric', barycentric, { components: d, rule: 'nonNegative' });
  const sum = b.reduce((x, y) => x + y, 0);
  if (Math.abs(sum - 1) > 1e-6) throw new RangeError('skin weights must sum to one');
  for (let i = 0; i < b.length; i++) b[i]! /= sum;
  const { particles, weights } = skinWeights(skin, face, b);
  const point = new Array<number>(d).fill(0),
    velocity = [...point];
  for (const [i, id] of particles.entries()) {
    const h = body.particles[id]!;
    const q = getPosition(body.world, h),
      v = getLinearVelocity(body.world, h);
    for (let k = 0; k < d; k++) {
      point[k]! += weights[i]! * q[k]!;
      velocity[k]! += weights[i]! * v[k]!;
    }
  }
  return {
    skin,
    element,
    barycentric: b,
    topologyVersion: body.topologyVersion,
    point,
    velocity,
    particles,
    weights,
  };
}

/** Read the binding of an indexed skin vertex. */
export function softSkinVertex(skin: SoftSkin, index: number) {
  const i = topology(skin).first[index];
  if (!Number.isInteger(index) || i === undefined || i < 0)
    throw new RangeError('inactive skin vertex');
  return sampleSoftSkin(
    skin,
    i,
    skin.elements[i]!.vertices.map((v) => Number(v === index))
  );
}

function transfer(material: SoftSkinPoint, load: NumericInput, impulse: boolean) {
  const { skin, element, barycentric, topologyVersion } = material;
  const { body } = skin,
    { world } = body;
  if (topologyVersion !== body.topologyVersion)
    throw new RangeError('resample after topology changes');
  const { particles, weights } = sampleSoftSkin(skin, element, barycentric);
  const value = readValue('skin load', load, { components: world.dims, rule: 'finite' });
  const mobile = value.map(() => 0),
    pinned = value.map(() => 0);
  const { inverseMass, linearVelocity, force } = world.bodies.fields;
  // Validate every receiver before changing any velocity or force accumulator.
  const changes = particles.map((id, i) => {
    const h = body.particles[id]!,
      slot = requireSlot(world.bodies, h);
    const type = getBodyType(world, h);
    const amount = value.map((v) => v * weights[i]!);
    const target = type === 'kinematic-position' ? pinned : mobile;
    if (target === mobile) {
      if (type !== 'dynamic' || world.locks?.get(h)?.translation.some(Boolean))
        throw new RangeError('invalid mobile particle');
      for (const [k, v] of amount.entries()) {
        const j = 3 * slot + k;
        if (!Number.isFinite(impulse ? linearVelocity[j]! + inverseMass[slot]! * v : force[j]! + v))
          throw new RangeError('skin load overflow');
      }
    }
    amount.forEach((x, k) => (target[k]! += x));
    return { h, amount, free: target === mobile };
  });
  for (const { h, amount, free } of changes)
    if (free) (impulse ? applyImpulse : applyForce)(world, h, amount);
  return { mobile, pinned };
}

/** Distribute a point force in N by the transpose of the embedding map. */
export function applySoftSkinForce(point: SoftSkinPoint, force: NumericInput) {
  return transfer(point, force, false);
}

/** Distribute an instantaneous impulse in N s. The returned pinned share goes to supports. */
export function applySoftSkinImpulse(point: SoftSkinPoint, impulse: NumericInput) {
  return transfer(point, impulse, true);
}
