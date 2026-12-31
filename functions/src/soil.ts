import type { BodyHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import { bodyPose, directionToWorld, pointToWorld } from './collision/pose';
import { add, cross, scale, sub, unit } from './collision/vector';
import { fields, finite, scalar, vector } from './continuum/common';
import { PendingLoads } from './dynamics/pending-loads';
import { getAngularVelocity, getBodyType, getLinearVelocity } from './world/bodies';
import { sampleSoilGeometry, soilShapes, type SoilColliderFootprint } from './soil-geometry';
import { checkedShear, wheelPad, type SoilWheel, type SoilContactShear } from './soil-wheel';
import { checkFlow, transportSoil, type BulldozingOptions, type MixedCellStage } from './soil-flow';
import { readValue } from './world/validate';
import {
  type SoilLayer,
  type SoilMixingOptions,
  checkLayers,
  checkMaterialIndex,
  checkMixing,
  integrateStrata,
  materialMap,
  materialAt,
  columnResponse,
  contactDepth,
  localResponse,
} from './soil-layers';

export type { SoilWheel, SoilContactShear } from './soil-wheel';
export type { SoilLayer, SoilMixingOptions } from './soil-layers';
export type { SoilColliderFootprint } from './soil-geometry';
export type { BulldozingOptions } from './soil-flow';

/** Properties of a vertical soil column. */
export interface SoilMaterial {
  /** Bekker moduli. Pressure = (Kc / width + Kphi) * sinkage ** exponent. */
  readonly bekkerKc: number;
  readonly bekkerKphi: number;
  readonly exponent: number;
  /** Unloading stiffness in Pa/m. */
  readonly elasticStiffness: number;
  /** Optional vertical dashpot in Pa s/m. */
  readonly damping?: number;
  /** Mohr–Coulomb cohesion in Pa and friction angle in radians. */
  readonly cohesion: number;
  readonly frictionAngle: number;
  /** Janosi–Hanamoto shear displacement scale in m. */
  readonly shearLength: number;
}

/** Soil grid and material settings. */
export interface SoilOptions extends SoilMaterial {
  /** Optional deposition at the edges of ruts, followed by local slope relaxation. */
  readonly bulldozing?: BulldozingOptions;
  /** Minimum X, reference surface Y, minimum Z in m. */
  readonly origin: readonly number[];
  readonly columns: number;
  readonly rows: number;
  readonly cellSize: number;
  /** Collider and wheel rays along each horizontal axis of one cell, 1–8. Defaults to 1. */
  readonly samplesPerAxis?: number;
  /** Initial elevations relative to origin Y, in row-major order with X fastest. */
  readonly heights?: readonly number[];
  /** Additional materials. Each entry inherits unspecified properties from the base soil. */
  readonly materials?: readonly Partial<SoilMaterial>[];
  /** Row-major palette indices. Zero selects the base soil, one the first override. */
  readonly materialIndices?: readonly number[];
  /** Boundaries ordered by increasing depth below each reference elevation. */
  readonly layers?: readonly SoilLayer[];
  /** Accumulate material increments, or use the hit material at total depth. Default integrated. */
  readonly layerResponse?: 'integrated' | 'local';
  /** Optional vertical inter-layer mixing and conservative spoil composition transport. */
  readonly layerMixing?: SoilMixingOptions;
}

/** Current state of the deformable terrain. */
export interface Soil {
  readonly options: SoilOptions;
  /** Validated material palette, with the base soil at index zero. */
  readonly materials: readonly SoilMaterial[];
  /** Absolute reference elevations including transported material, total sinkage and permanent rut depth, in m. */
  readonly rest: Float64Array;
  readonly sinkage: Float64Array;
  readonly rut: Float64Array;
  readonly pressure: Float64Array;
  /** One signed X,Z pair of shear displacements per cell. */
  readonly shear: Float64Array;
  /** Active surface mixed-zone thickness per cell in m (present when layerMixing is enabled). */
  readonly mixDepth?: Float64Array;
  /** Row-major per-cell material volume fractions (length count * materials.length, present when layerMixing is enabled). */
  readonly composition?: Float64Array;
  /** Indices touched by the last footprint batch. */
  readonly active: Set<number>;
  time: number;
}

/** Local measurement of the soil state. */
export interface SoilSample {
  /** Index into soil.materials at the current deformed surface. */
  materialIndex: number;
  height: number;
  /** Surface normal from finite differences of deformed cell heights. */
  normal: number[];
  pressure: number;
  sinkage: number;
  rut: number;
  /** Accumulated shear displacement in world axes, m. */
  shear: number[];
  /** Surface mixed-zone thickness in m (present when layerMixing is enabled). */
  mixDepth?: number;
  /** Material volume fractions at the surface (present when layerMixing is enabled). */
  composition?: number[];
}

interface Rectangle {
  readonly shear?: SoilContactShear;
  readonly center: readonly number[];
  readonly width: number;
  readonly length: number;
  /** Rotation around +Y in radians, positive toward +X from +Z. */
  readonly yaw?: number;
  readonly velocity?: readonly number[];
}

/** Bottom surface in body coordinates. Velocity adds local tread motion to rigid motion. */
export interface SoilFootprint extends Rectangle {
  readonly body: BodyHandle;
}

/** Horizontal bottom surface with prescribed world center, velocity and angular velocity. */
export interface PrescribedFootprint extends Rectangle {
  readonly angularVelocity?: readonly number[];
}

/** Interaction between a collider and the soil. */
export interface SoilContact {
  /** Resultant world force in N, including traction. */
  force: number[];
  /** Moment in N m about the body origin or prescribed footprint center. */
  torque: number[];
  /** World pressure centroid, falling back to footprint center out of contact. */
  point: number[];
  /** Reaction direction of the vertical soil columns. */
  normal: number[];
  normalForce: number;
  /** Horizontal area in contact, m². */
  area: number;
  /** Mean pressure in Pa and mean sinkage in m over contact. */
  pressure: number;
  sinkage: number;
}

const materialFields = [
  'bekkerKc',
  'bekkerKphi',
  'exponent',
  'elasticStiffness',
  'damping',
  'cohesion',
  'frictionAngle',
  'shearLength',
];

function material(input: SoilMaterial): SoilMaterial {
  for (const key of ['exponent', 'elasticStiffness', 'shearLength'] as const)
    scalar(key, input[key]);
  for (const key of ['bekkerKc', 'bekkerKphi', 'cohesion', 'frictionAngle'] as const)
    scalar(key, input[key], 'nonNegative');
  if (input.bekkerKc === 0 && input.bekkerKphi === 0)
    throw new RangeError('Expected a nonzero Bekker modulus');
  if (input.frictionAngle >= Math.PI / 2) throw new RangeError('Friction angle must be below π/2');
  if (input.damping !== undefined) scalar('damping', input.damping, 'nonNegative');
  const {
    bekkerKc,
    bekkerKphi,
    exponent,
    elasticStiffness,
    damping = 0,
    cohesion,
    frictionAngle,
    shearLength,
  } = input;
  return Object.freeze({
    bekkerKc,
    bekkerKphi,
    exponent,
    elasticStiffness,
    damping,
    cohesion,
    frictionAngle,
    shearLength,
  });
}

/** Validate the inputs and initialize the soil grid. */
export function createSoil(input: SoilOptions): Soil {
  fields('soil', input, [
    'origin',
    'columns',
    'rows',
    'cellSize',
    'samplesPerAxis',
    'bulldozing',
    'heights',
    ...materialFields,
    'materials',
    'materialIndices',
    'layers',
    'layerResponse',
    'layerMixing',
  ]);
  const bulldozing = input.bulldozing === undefined ? undefined : checkFlow(input.bulldozing);
  const layerMixing = input.layerMixing === undefined ? undefined : checkMixing(input.layerMixing);
  const { columns, rows, cellSize, samplesPerAxis = 1 } = input;
  if (!Number.isInteger(samplesPerAxis) || samplesPerAxis < 1 || samplesPerAxis > 8)
    throw new RangeError('expected 1 to 8 soil samples per axis');
  if (
    !Number.isSafeInteger(columns) ||
    columns < 1 ||
    !Number.isSafeInteger(rows) ||
    rows < 1 ||
    !Number.isSafeInteger(columns * rows)
  )
    throw new RangeError('Expected positive integer soil dimensions');
  const origin = Object.freeze(vector('origin', input.origin));
  scalar('cellSize', cellSize);
  const base = material(input);
  const materials: SoilMaterial[] = [base];
  const count = columns * rows;
  let map: Pick<SoilOptions, 'materials' | 'materialIndices'> = {};
  if (input.materials !== undefined || input.materialIndices !== undefined) {
    if (!Array.isArray(input.materials) || !input.materials.length)
      throw new TypeError('Expected a non-empty soil material palette');
    const overrides = Array.from(input.materials, (entry: Partial<SoilMaterial>) => {
      fields('soil material', entry, materialFields);
      const copy = Object.freeze({ ...entry });
      materials.push(material({ ...base, ...copy }));
      return copy;
    });
    if (input.materialIndices === undefined && input.layers === undefined)
      throw new TypeError('Expected a soil material map or layers');
    map = {
      materials: Object.freeze(overrides),
      ...(input.materialIndices !== undefined && {
        materialIndices: materialMap(input.materialIndices, count, materials.length),
      }),
    };
  }
  const layers = checkLayers(input, count, materials.length);
  scalar('grid X extent', origin[0]! + columns * cellSize, 'finite');
  scalar('grid Z extent', origin[2]! + rows * cellSize, 'finite');
  const heights =
    input.heights === undefined
      ? undefined
      : Object.freeze(readValue('heights', input.heights, { components: count, rule: 'finite' }));
  const rest = new Float64Array(count).fill(origin[1]!);
  if (heights) for (let i = 0; i < count; i++) rest[i]! += heights[i]!;
  const options: SoilOptions = Object.freeze({
    ...input,
    ...map,
    ...(layers && { layers }),
    origin,
    ...(heights ? { heights } : {}),
    ...(bulldozing ? { bulldozing } : {}),
    ...(layerMixing ? { layerMixing } : {}),
  });
  let mixDepth: Float64Array | undefined;
  let composition: Float64Array | undefined;
  if (layerMixing) {
    const matCount = materials.length;
    mixDepth = new Float64Array(count).fill(layerMixing.initialDepth);
    composition = new Float64Array(count * matCount);
    for (let k = 0; k < count; k++) {
      const offset = k * matCount;
      if (layerMixing.initialDepth > 0) {
        const vols = integrateStrata(options, k, 0, layerMixing.initialDepth, matCount);
        for (let m = 0; m < matCount; m++)
          composition[offset + m] = vols[m]! / layerMixing.initialDepth;
      } else {
        const topMat = options.materialIndices?.[k] ?? 0;
        composition[offset + topMat] = 1;
      }
    }
  }
  return {
    options,
    materials: Object.freeze(materials),
    rest: finite(rest),
    sinkage: new Float64Array(count),
    rut: new Float64Array(count),
    pressure: new Float64Array(count),
    shear: new Float64Array(2 * count),
    ...(mixDepth && { mixDepth }),
    ...(composition && { composition }),
    active: new Set<number>(),
    time: 0,
  };
}

function cell(soil: Soil, x: number, z: number): number | undefined {
  scalar('x', x, 'finite');
  scalar('z', z, 'finite');
  const { origin, rows, columns, cellSize } = soil.options;
  const i = Math.floor((x - origin[0]!) / cellSize),
    j = Math.floor((z - origin[2]!) / cellSize);
  return i < 0 || j < 0 || i >= columns || j >= rows ? undefined : j * columns + i;
}

const elevation = (s: Soil, k: number): number => s.rest[k]! - s.sinkage[k]!;

/** Return the height at a grid location or undefined outside the grid. */
export function soilHeight(soil: Soil, x: number, z: number): number | undefined {
  const k = cell(soil, x, z);
  return k === undefined ? undefined : elevation(soil, k);
}

/** Rebounded elevation after elastic unloading, including permanent ruts and transported soil. */
export function soilUnloadedHeight(soil: Soil, x: number, z: number): number | undefined {
  const k = cell(soil, x, z);
  return k === undefined ? undefined : soil.rest[k]! - soil.rut[k]!;
}

/** Read the local soil state when the point lies inside the grid. */
export function soilSample(soil: Soil, x: number, z: number): SoilSample | undefined {
  const k = cell(soil, x, z);
  if (k === undefined) return undefined;
  const { columns, rows, cellSize } = soil.options;
  function gradient(index: number, count: number, stride: number): number {
    if (count === 1) return 0;
    const a = index === 0 ? 0 : -1,
      b = index === count - 1 ? 0 : 1;
    return (
      (elevation(soil, k! + b * stride) - elevation(soil, k! + a * stride)) / ((b - a) * cellSize)
    );
  }
  const dx = gradient(k % columns, columns, 1),
    dz = gradient(Math.floor(k / columns), rows, columns);
  const matCount = soil.materials.length;
  return {
    materialIndex: materialAt(soil, k, soil.sinkage[k]!),
    height: elevation(soil, k),
    normal: unit([-dx, 1, -dz])!,
    pressure: soil.pressure[k]!,
    sinkage: soil.sinkage[k]!,
    rut: soil.rut[k]!,
    shear: [soil.shear[2 * k]!, 0, soil.shear[2 * k + 1]!],
    ...(soil.mixDepth && { mixDepth: soil.mixDepth[k]! }),
    ...(soil.composition && {
      composition: Array.from(soil.composition.subarray(k * matCount, (k + 1) * matCount)),
    }),
  };
}

/** Material volume fractions at `(x, z)` in palette order, or `undefined` outside the grid. */
export function soilComposition(soil: Soil, x: number, z: number): number[] | undefined {
  const k = cell(soil, x, z);
  if (k === undefined) return undefined;
  const matCount = soil.materials.length;
  if (soil.composition) {
    return Array.from(soil.composition.subarray(k * matCount, (k + 1) * matCount));
  }
  const out = new Array<number>(matCount).fill(0);
  out[materialAt(soil, k, soil.sinkage[k]!)] = 1;
  return out;
}

/** Palette index at a specified depth or the current deformed surface. */
export function soilMaterialIndex(
  soil: Soil,
  x: number,
  z: number,
  depth?: number
): number | undefined {
  if (depth !== undefined) scalar('depth', depth, 'nonNegative');
  const k = cell(soil, x, z);
  return k === undefined ? undefined : materialAt(soil, k, depth ?? soil.sinkage[k]!);
}

/** Pressure in Pa under a trial tool at column (x,z), using its layers and rut. */
export function soilPressureAt(
  soil: Soil,
  x: number,
  z: number,
  depth: number,
  width: number,
  verticalVelocity = 0
): number | undefined {
  scalar('depth', depth, 'finite');
  scalar('width', width);
  scalar('verticalVelocity', verticalVelocity, 'finite');
  const k = cell(soil, x, z);
  return k === undefined
    ? undefined
    : columnResponse(soil, k, depth, width, soil.rut[k]!, verticalVelocity).pressure;
}

/** Pressure in Pa for one homogeneous material at total depth below the initial surface. Upward velocity unloads the soil. */
export function soilPressure(
  soil: Soil,
  depth: number,
  width: number,
  rut = 0,
  verticalVelocity = 0,
  materialIndex = 0
): number {
  scalar('depth', depth, 'finite');
  scalar('width', width);
  scalar('rut', rut, 'nonNegative');
  scalar('verticalVelocity', verticalVelocity, 'finite');
  checkMaterialIndex(materialIndex, soil.materials.length);
  return localResponse(soil.materials[materialIndex]!, depth, width, rut, verticalVelocity)
    .pressure;
}

/** Load applied to the soil. */
export type SoilLoad = SoilFootprint | SoilColliderFootprint;

interface Motion {
  shear?: SoilContactShear;
  center: number[];
  anchor: readonly number[];
  velocity: number[];
  spin: number[];
}

type Pad = Motion &
  (
    | { x: number[]; z: number[]; width: number; shapes?: never; wheel?: never }
    | { shapes: ColliderRecord[]; width?: number; wheel?: never }
    | { wheel: ReturnType<typeof wheelPad>['wheel']; width?: never; shapes?: never }
  );

function footprint(load: SoilLoad, world: World): Pad {
  if (!load || typeof load !== 'object' || !('colliders' in load)) return pad(load, world);
  fields('soil collider footprint', load, ['body', 'colliders', 'width', 'velocity', 'shear']);
  const { body, colliders, width } = load;
  const pose = bodyPose(world, body);
  const velocity =
    load.velocity === undefined ? [0, 0, 0] : vector('tread velocity', load.velocity);
  return {
    center: [...pose.position],
    anchor: pose.position,
    ...(load.shear !== undefined && { shear: checkedShear(load.shear) }),
    shapes: soilShapes(world, body, colliders),
    ...(width === undefined ? {} : { width: scalar('width', width) }),
    velocity: add(getLinearVelocity(world, body), directionToWorld(pose, velocity)),
    spin: getAngularVelocity(world, body),
  };
}

function pad(rectangle: Rectangle, world?: World): Pad {
  const rigid = world !== undefined;
  fields('footprint', rectangle, [
    'center',
    'width',
    'length',
    'yaw',
    'velocity',
    'shear',
    rigid ? 'body' : 'angularVelocity',
  ]);
  const shear = rectangle.shear === undefined ? undefined : checkedShear(rectangle.shear);
  const { yaw = 0 } = rectangle;
  scalar('yaw', yaw, 'finite');
  const width = scalar('width', rectangle.width),
    length = scalar('length', rectangle.length);
  const center = vector('center', rectangle.center);
  const velocity =
    rectangle.velocity === undefined ? [0, 0, 0] : vector('velocity', rectangle.velocity);
  const x = scale([Math.cos(yaw), 0, -Math.sin(yaw)], width / 2);
  const z = scale([Math.sin(yaw), 0, Math.cos(yaw)], length / 2);
  if (world) {
    const { body } = rectangle as SoilFootprint;
    if (world.bodies.disabled?.has(body)) throw new RangeError('disabled soil pad owner');
    if (getBodyType(world, body) !== 'dynamic')
      throw new RangeError('Expected a dynamic soil body');
    const pose = bodyPose(world, body);
    return {
      ...(shear && { shear }),
      center: pointToWorld(pose, center),
      anchor: pose.position,
      width,
      x: directionToWorld(pose, x),
      z: directionToWorld(pose, z),
      velocity: add(getLinearVelocity(world, body), directionToWorld(pose, velocity)),
      spin: getAngularVelocity(world, body),
    };
  }
  const { angularVelocity } = rectangle as PrescribedFootprint;
  const spin =
    angularVelocity === undefined ? [0, 0, 0] : vector('angularVelocity', angularVelocity);
  return { center, anchor: center, width, x, z, velocity, spin, ...(shear && { shear }) };
}

type Polygon = number[][];
type HalfPlane = (point: number[]) => number;

/** Clip a planar polygon against one half-space while retaining 3D elevations. */
function clip(points: Polygon, distance: HalfPlane): Polygon {
  if (!points.length) return [];
  const out: Polygon = [];
  let a = points.at(-1)!,
    da = distance(a);
  for (const b of points) {
    const db = distance(b);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push(a.map((v, i) => v + t * (b[i]! - v)));
    }
    if (db >= 0) out.push(b);
    a = b;
    da = db;
  }
  return out;
}

/** Area and centroid of the horizontal projection, integrating the linear pad height. */
function measure(points: Polygon): { area: number; point: number[] } | undefined {
  if (points.length < 3) return undefined;
  const a = points[0]!,
    moment = [0, 0, 0];
  let area = 0;
  for (let i = 2; i < points.length; i++) {
    const b = points[i - 1]!,
      c = points[i]!;
    const wedge = ((b[0]! - a[0]!) * (c[2]! - a[2]!) - (b[2]! - a[2]!) * (c[0]! - a[0]!)) / 2;
    if (wedge <= 0) continue;
    area += wedge;
    for (let d = 0; d < 3; d++) moment[d]! += (wedge * (a[d]! + b[d]! + c[d]!)) / 3;
  }
  return area > 0 ? { area, point: moment.map((v) => v / area) } : undefined;
}

/** Partition the portion outside a previously covered convex polygon. */
function uncovered(points: Polygon, mask: Polygon): Polygon[] {
  const pieces: Polygon[] = [];
  let remaining = points;
  let a = mask.at(-1)!;
  for (const b of mask) {
    const dx = b[0]! - a[0]!,
      dz = b[2]! - a[2]!;
    if (dx !== 0 || dz !== 0) {
      const side = (p: number[]) => dx * (p[2]! - a[2]!) - dz * (p[0]! - a[0]!);
      const outside = clip(remaining, (p) => -side(p));
      if (measure(outside)) pieces.push(outside);
      remaining = clip(remaining, side);
      if (!measure(remaining)) break;
    }
    a = b;
  }
  return pieces;
}

interface Patch {
  index: number;
  polygon: Polygon;
  height: number;
  width: number;
  sample?: { area: number; point: number[] };
}

function patches(soil: Soil, pads: Pad[], world?: World): Map<number, Patch[]> {
  const result = new Map<number, Patch[]>();
  const { origin, cellSize: h, columns, rows } = soil.options;
  for (const [index, p] of pads.entries()) {
    if (p.shapes || p.wheel) continue;
    const { center, x, z, width } = p;
    // Skip vertical projections with no area and upside-down bottom faces.
    if (x[0]! * z[2]! - x[2]! * z[0]! <= 0) continue;
    const corners = [
      sub(sub(center, x), z),
      sub(add(center, x), z),
      add(add(center, x), z),
      add(sub(center, x), z),
    ];
    const indices = (axis: number) =>
      corners.map((p) => Math.floor((p[axis]! - origin[axis]!) / h));
    const xs = indices(0),
      zs = indices(2);
    const lastX = Math.min(columns - 1, Math.max(...xs)),
      lastZ = Math.min(rows - 1, Math.max(...zs));
    for (let j = Math.max(0, Math.min(...zs)); j <= lastZ; j++) {
      const lowZ = origin[2]! + j * h;
      const strip = clip(
        clip(corners, (p) => p[2]! - lowZ),
        (p) => lowZ + h - p[2]!
      );
      for (let i = Math.max(0, Math.min(...xs)); i <= lastX; i++) {
        const k = j * columns + i,
          lowX = origin[0]! + i * h;
        const column = clip(
          clip(strip, (p) => p[0]! - lowX),
          (p) => lowX + h - p[0]!
        );
        const polygon = clip(column, (p) => soil.rest[k]! - soil.rut[k]! - p[1]!);
        const m = measure(polygon);
        if (!m || m.point[1]! >= soil.rest[k]! - soil.rut[k]!) continue;
        const patch = { index, polygon, height: m.point[1]!, width };
        const list = result.get(k);
        if (list) list.push(patch);
        else result.set(k, [patch]);
      }
    }
  }
  if (pads.some((p) => p.shapes || p.wheel)) {
    const side = h / (soil.options.samplesPerAxis ?? 1);
    const half = side / 2;
    for (const { index, cell, point, width } of sampleSoilGeometry(world, soil, pads).values()) {
      const [x, y, z] = point as [number, number, number];
      const sample = { point, area: side * side };
      const list = result.get(cell);
      const polygon = [
        [x - half, y, z - half],
        [x + half, y, z - half],
        [x + half, y, z + half],
        [x - half, y, z + half],
      ];
      const patch = { index, polygon, height: y, sample, width: width ?? 0 };
      if (list) list.push(patch);
      else result.set(cell, [patch]);
    }
  }
  return result;
}

// Split a sloping pad at every interface before computing the stress.
// Three symmetric points per triangle integrate force and moment exactly
// for affine pressure. Keep the original centroid rule for flat footprints.
function* layeredPatch(polygon: Polygon, soil: Soil, k: number) {
  const { layers } = soil.options;
  if (!layers || polygon.every((p) => p[1] === polygon[0]![1])) {
    const m = measure(polygon);
    if (m) {
      if (layers) m.point[1] = polygon[0]![1]!;
      yield m;
    }
    return;
  }
  let part = polygon;
  for (const layer of layers) {
    const y = soil.rest[k]! - layer.depth;
    if (!part.some((p) => p[1]! < y)) break;
    if (!part.some((p) => p[1]! > y)) continue;
    yield* inclinedSamples(clip(part, (p) => p[1]! - y));
    part = clip(part, (p) => y - p[1]!);
  }
  yield* inclinedSamples(part);
}

function* inclinedSamples(polygon: Polygon) {
  for (let i = 2; i < polygon.length; i++) {
    const points = [polygon[0]!, polygon[i - 1]!, polygon[i]!];
    const m = measure(points);
    if (!m) continue;
    for (const p of points) {
      const point = p.map((x, j) => (x + m.point[j]!) / 2);
      yield { area: m.area / 3, point };
    }
  }
}

// Disjoint ray samples can be integrated directly. If the cell also contains
// rectangular pads, clip the two representations against one common cover.
function* exposed(list: Patch[], soil: Soil, k: number) {
  if (list.every((p) => p.sample)) {
    for (const { index, sample, width } of list) yield { index, width, ...sample! };
    return;
  }
  const masks: Polygon[] = [];
  for (const { index, polygon, width } of list.sort(
    (a, b) => a.height - b.height || a.index - b.index
  )) {
    let parts = [polygon];
    for (const mask of masks) {
      parts = parts.flatMap((part) => uncovered(part, mask));
      if (!parts.length) break;
    }
    if (!parts.length) continue;
    masks.push(polygon);
    for (const part of parts)
      for (const m of layeredPatch(part, soil, k)) yield { index, width, ...m };
  }
}

interface Update {
  area: number;
  sinkage: number;
  rut: number;
  pressure: number;
  shearX: number;
  shearZ: number;
}

function tractionFactor(
  o: Pick<SoilMaterial, 'cohesion' | 'frictionAngle' | 'shearLength'>,
  pressure: number,
  slip: number,
  area: number
) {
  const limit = pressure > 0 ? o.cohesion + pressure * Math.tan(o.frictionAngle) : 0;
  return slip > 0 ? (area * limit * Math.expm1(-slip / o.shearLength)) / slip : 0;
}

function integrate(
  soil: Soil,
  pads: Pad[],
  dt: number,
  commit = true,
  prepare?: (contacts: SoilContact[]) => void,
  world?: World
): SoilContact[] {
  scalar('dt', dt);
  const time = scalar('time', soil.time + dt);
  const contacts: SoilContact[] = pads.map(() => ({
    point: [0, 0, 0],
    normal: [0, 1, 0],
    force: [0, 0, 0],
    torque: [0, 0, 0],
    normalForce: 0,
    area: 0,
    pressure: 0,
    sinkage: 0,
  }));
  const updates = new Map<number, Update>();
  for (const [k, list] of patches(soil, pads, world)) {
    const rut = soil.rut[k]!;
    const u: Update = { area: 0, sinkage: 0, rut, pressure: 0, shearX: 0, shearZ: 0 };
    for (const { index, point, area, width } of exposed(list, soil, k)) {
      const p = pads[index]!,
        result = contacts[index]!;
      const depth = contactDepth(soil, k, point[1]!);
      if (depth <= rut) continue;
      // For SCM wheels the receiving grid node sets the moment arm and
      // the slip velocity. The lower tread sets the new penetration.
      const node = p.wheel ? [point[0]!, soil.rest[k]! - soil.sinkage[k]!, point[2]!] : point;
      const arm = sub(node, p.anchor);
      const v = add(p.velocity, cross(p.spin, arm));
      const {
        material: o,
        pressure,
        rut: nextRut,
      } = columnResponse(soil, k, depth, width, rut, v[1]!);
      const support = pressure * area;
      const prevX = soil.shear[2 * k]!,
        prevZ = soil.shear[2 * k + 1]!;
      let jx = prevX + v[0]! * dt,
        jz = prevZ + v[2]! * dt;
      let slip = Math.hypot(jx, jz);
      if (p.wheel) {
        // SCM wheels accumulate scalar travel and oppose the instantaneous
        // slip direction, including after reversal. Keep the vector storage
        // for interpolation and restart, retaining travel during a stop.
        const speed = Math.hypot(v[0]!, v[2]!);
        if (speed > 0) {
          slip = Math.hypot(prevX, prevZ) + speed * dt;
          jx = (v[0]! / speed) * slip;
          jz = (v[2]! / speed) * slip;
        } else slip = 0;
      }
      let factor = tractionFactor(o, pressure, slip, area);
      const mix = p.shear;
      if (mix?.areaRatio)
        factor =
          (1 - mix.areaRatio) * factor + mix.areaRatio * tractionFactor(mix, pressure, slip, area);
      const force = [factor * jx, support, factor * jz];
      result.force = add(result.force, force);
      result.torque = add(result.torque, cross(arm, force));
      result.point = add(result.point, scale(node, support));
      result.normalForce += support;
      result.area += area;
      result.sinkage += area * depth;
      u.area += area;
      u.pressure += support;
      u.shearX += area * jx;
      u.shearZ += area * jz;
      u.sinkage = Math.max(u.sinkage, depth);
      // The dashpot dissipates energy but cannot deepen the permanent rut.
      u.rut = Math.max(u.rut, nextRut);
    }
    if (u.area > 0) {
      u.pressure /= u.area;
      u.shearX /= u.area;
      u.shearZ /= u.area;
      if (!Object.values(u).every(Number.isFinite)) throw new RangeError('Non-finite soil state');
      updates.set(k, u);
    }
  }
  for (const [i, c] of contacts.entries()) {
    c.point = c.normalForce > 0 ? scale(c.point, 1 / c.normalForce) : [...pads[i]!.center];
    if (c.area > 0) {
      c.pressure = c.normalForce / c.area;
      c.sinkage /= c.area;
    }
    if (
      ![...c.force, ...c.torque, ...c.point, c.area, c.pressure, c.sinkage, c.normalForce].every(
        Number.isFinite
      )
    )
      throw new RangeError('Non-finite footprint response');
  }
  const { bulldozing, layerMixing } = soil.options;
  let mixedStage: Map<number, MixedCellStage> | undefined;
  if (layerMixing && soil.mixDepth && soil.composition) {
    mixedStage = new Map<number, MixedCellStage>();
    const matCount = soil.materials.length;
    const shearFactor = layerMixing.shearMixingFactor ?? 0.5;
    const maxDepth = layerMixing.maxDepth ?? Infinity;
    for (const [k, u] of updates) {
      if (u.pressure <= 0) continue;
      const hPrev = soil.mixDepth[k]!;
      const deltaSlip = Math.hypot(
        u.shearX - soil.shear[2 * k]!,
        u.shearZ - soil.shear[2 * k + 1]!
      );
      const targetDepth = Math.min(maxDepth, Math.max(hPrev, u.sinkage + shearFactor * deltaSlip));
      const offset = k * matCount;
      const weights = new Array<number>(matCount);
      for (let m = 0; m < matCount; m++) weights[m] = soil.composition[offset + m]!;
      if (targetDepth > hPrev) {
        const entrained = integrateStrata(soil.options, k, hPrev, targetDepth, matCount);
        const hAvail = Math.max(0, hPrev - soil.rut[k]!);
        const dh = targetDepth - hPrev;
        const total = hAvail + dh;
        if (total > 0) {
          for (let m = 0; m < matCount; m++)
            weights[m] = (hAvail * weights[m]! + entrained[m]!) / total;
        }
        mixedStage.set(k, { depth: targetDepth, weights });
      } else {
        mixedStage.set(k, { depth: hPrev, weights });
      }
    }
  }
  const shifted = bulldozing ? transportSoil(soil, updates, bulldozing, mixedStage) : undefined;
  if (!commit) return contacts;
  prepare?.(contacts);
  // Commit only after the entire batch has been validated. Released cells rebound elastically.
  for (const k of soil.active) {
    soil.sinkage[k] = soil.rut[k]!;
    soil.pressure[k] = soil.shear[2 * k] = soil.shear[2 * k + 1] = 0;
  }
  soil.active.clear();
  for (const [k, u] of updates) {
    soil.sinkage[k] = u.sinkage;
    soil.rut[k] = u.rut;
    soil.pressure[k] = u.pressure;
    soil.shear[2 * k] = u.shearX;
    soil.shear[2 * k + 1] = u.shearZ;
    soil.active.add(k);
  }
  if (shifted) for (const [k, height] of shifted) soil.rest[k] = height;
  if (mixedStage && soil.mixDepth && soil.composition) {
    const matCount = soil.materials.length;
    for (const [k, stage] of mixedStage) {
      soil.mixDepth[k] = stage.depth;
      const offset = k * matCount;
      for (let m = 0; m < matCount; m++) soil.composition[offset + m] = stage.weights[m]!;
    }
  }
  soil.time = time;
  return contacts;
}

/** Advance one batch of prescribed rectangular footprints. Pass [] to unload the grid. */
export function stepSoil(
  soil: Soil,
  footprints: readonly PrescribedFootprint[],
  dt: number
): SoilContact[] {
  if (!Array.isArray(footprints)) throw new TypeError('Expected footprints');
  return integrate(
    soil,
    footprints.map((p) => pad(p)),
    dt
  );
}

/** Evaluate one complete batch of rotating cylinder treads without advancing the grid. */
export function previewSoilWheels(
  soil: Soil,
  wheels: readonly SoilWheel[],
  dt: number
): SoilContact[] {
  if (!Array.isArray(wheels)) throw new TypeError('Expected wheels');
  return integrate(soil, Array.from(wheels, wheelPad), dt, false);
}

/**
 * Advance the terrain once for all rotating cylinder treads.
 * An optional validator may reject the loads by throwing before the grid commits.
 * It must leave the contacts and soil unchanged.
 */
export function stepSoilWheels(
  soil: Soil,
  wheels: readonly SoilWheel[],
  dt: number,
  validate?: (contacts: readonly SoilContact[]) => void
): SoilContact[] {
  if (!Array.isArray(wheels)) throw new TypeError('Expected wheels');
  return integrate(soil, Array.from(wheels, wheelPad), dt, true, validate);
}

/** Validate geometry and body bindings without sampling the grid. */
export function validateSoilLoads(world: World, loads: readonly SoilLoad[]): void {
  if (world.dims !== 3) throw new RangeError('Expected a 3D world');
  if (!Array.isArray(loads)) throw new TypeError('Expected footprints');
  for (const p of loads) footprint(p, world);
}

/** Evaluate a hypothetical body-local batch without modifying the terrain or world. */
export function previewSoil(
  world: World,
  soil: Soil,
  footprints: readonly SoilLoad[],
  dt: number
): SoilContact[] {
  if (world.dims !== 3) throw new RangeError('Expected a 3D world');
  if (!Array.isArray(footprints)) throw new TypeError('Expected footprints');
  return integrate(
    soil,
    footprints.map((p) => footprint(p, world)),
    dt,
    false,
    undefined,
    world
  );
}

/** Apply body-local footprints in one batch, immediately before the matching 3D world step. */
export function applySoil(
  world: World,
  soil: Soil,
  footprints: readonly SoilLoad[],
  dt: number
): SoilContact[] {
  if (world.dims !== 3) throw new RangeError('Expected a 3D world');
  if (!Array.isArray(footprints)) throw new TypeError('Expected footprints');
  const loads = new PendingLoads(world);
  const contacts = integrate(
    soil,
    footprints.map((p) => footprint(p, world)),
    dt,
    true,
    (batch) => {
      for (const [i, c] of batch.entries()) {
        if (c.normalForce && getBodyType(world, footprints[i]!.body) === 'dynamic')
          loads.add(footprints[i]!.body, c.force, c.torque);
      }
    },
    world
  );
  loads.commit();
  return contacts;
}
