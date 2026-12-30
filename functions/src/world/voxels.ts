/** Sparse body-local occupancy with packed solid proxies. Only occupied cells
 * and their face neighbors are visited. A distant outlier allocates no gap. */
import {
  MATERIAL_FIELDS,
  type BodyHandle,
  type ColliderDescriptor,
  type ColliderHandle,
  type NumericInput,
  type VoxelBlock,
  type VoxelGridHandle,
  type VoxelGridRecord,
  type VoxelSettings,
  type World,
} from '@danielsimonjr/physjs-core';
import { commitVoxelBoxes, validateVoxelTemplate } from './colliders';
import { requireSlot } from './handles';
import { readValue, rejectUnknownKeys, requireRecord } from './validate';

/** Rows and packed integers are grid indices. Packed floats are sample points
 * relative to the grid origin, converted by flooring each coordinate / size. */
export type VoxelData = readonly NumericInput[] | Int32Array | Float32Array | Float64Array;
/** Settings for a grid of voxel colliders. */
export interface VoxelOptions extends Partial<VoxelSettings> {
  /** Lower corner of cell zero in body-local metres. */
  readonly origin?: NumericInput;
}
/** Change to one cell of a voxel grid. */
export interface VoxelEdit {
  readonly cell: NumericInput;
  readonly filled: boolean;
}

const settingsKeys = new Set([
  ...Object.keys(MATERIAL_FIELDS),
  'density',
  'contributesMass',
  'contactSkin',
  'combine',
  'surfaceVelocity',
  'enabled',
  'sensor',
  'collisionGroups',
  'solverGroups',
  'hitSpeedThreshold',
  'contactForceThreshold',
]);
const optionKeys = new Set([...settingsKeys, 'origin']);
const editKeys = new Set(['cell', 'filled']);
const key = (p: readonly number[]) => p.join(',');
function compare(a: readonly number[], b: readonly number[]) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return 0;
}
function index(value: NumericInput, dims: number) {
  const p = readValue('voxel index', value, { components: dims, rule: 'finite' });
  if (p.some((x) => !Number.isInteger(x) || x < -2147483648 || x > 2147483647))
    throw new RangeError('voxel indices must be signed 32-bit integers');
  return p.map((x) => (x === 0 ? 0 : x));
}
function cellsOf(data: VoxelData, size: number[]) {
  const cells = new Map<string, number[]>();
  function add(value: NumericInput) {
    const cell = index(value, size.length);
    cells.set(key(cell), cell);
  }
  if (Array.isArray(data)) {
    for (const cell of data) add(cell);
  } else if (
    data instanceof Int32Array ||
    data instanceof Float32Array ||
    data instanceof Float64Array
  ) {
    if (data.length % size.length) throw new RangeError('incomplete voxel coordinate tuple');
    for (let i = 0; i < data.length; i += size.length) {
      const tuple = data.subarray(i, i + size.length);
      add(
        data instanceof Int32Array ? tuple : Array.from(tuple, (x, k) => Math.floor(x / size[k]!))
      );
    }
  } else throw new TypeError('expected voxel index rows or packed voxel data');
  return [...cells.values()].sort(compare);
}
function settingsFor(options: Partial<VoxelSettings>, dims: number): VoxelSettings {
  const copy = structuredClone(options);
  return {
    ...copy,
    density: options.density === undefined ? 1 : options.density,
    ...(options.surfaceVelocity !== undefined && {
      surfaceVelocity: readValue('surfaceVelocity', options.surfaceVelocity, {
        components: dims,
        rule: 'finite',
      }),
    }),
  };
}

function layout(data: VoxelData, voxelSize: NumericInput, options: VoxelOptions, dims: number) {
  if (dims !== 2 && dims !== 3) throw new RangeError('expected two or three voxel dimensions');
  requireRecord('voxel options', options);
  rejectUnknownKeys('voxel options', options, optionKeys);
  const { origin, ...settings } = options;
  const size = readValue('voxelSize', voxelSize, { components: dims, rule: 'positive' });
  return {
    voxelSize: size,
    origin:
      origin === undefined
        ? size.map(() => 0)
        : readValue('origin', origin, { components: dims, rule: 'finite' }),
    cells: cellsOf(data, size),
    settings: settingsFor(settings, dims),
  };
}

type Layout = Pick<VoxelGridRecord, 'origin' | 'voxelSize' | 'settings' | 'cells'>;
type Box = Pick<VoxelBlock, 'min' | 'max'>;

/** Inclusive lower, exclusive upper. The callback must not retain the scratch point. */
function everyCell(
  min: readonly number[],
  max: readonly number[],
  visit: (p: number[]) => boolean
) {
  const p = [...min];
  for (;;) {
    if (!visit(p)) return false;
    let k = 0;
    while (++p[k]! >= max[k]!) {
      p[k] = min[k]!;
      if (++k === p.length) return true;
    }
  }
}

/** Grow the first free cell across complete slices in X, then Y, then Z.
 * A sparse map also gives the packed owner of each cell for adjacency tests. */
function pack(cells: Layout['cells']) {
  const byCell = new Map<string, Box | undefined>(cells.map((c) => [key(c), undefined]));
  const boxes: Box[] = [];
  const free = (p: number[]) => {
    const id = key(p);
    return byCell.has(id) && !byCell.get(id);
  };
  for (const min of cells) {
    if (byCell.get(key(min))) continue;
    const max = min.map((x) => x + 1);
    for (let k = 0; k < min.length; k++) {
      const slice = [...min];
      for (;;) {
        slice[k] = max[k]!;
        max[k]!++;
        if (!everyCell(slice, max, free)) {
          max[k]!--;
          break;
        }
      }
    }
    const box = { min, max };
    boxes.push(box);
    everyCell(min, max, (p) => {
      byCell.set(key(p), box);
      return true;
    });
  }
  return { boxes, byCell };
}

function descriptor(grid: Layout, box: Box): ColliderDescriptor {
  const halfExtents = grid.voxelSize.map((s, k) => (s * (box.max[k]! - box.min[k]!)) / 2);
  const offset = grid.voxelSize.map(
    (s, k) => grid.origin[k]! + (s * (box.min[k]! + box.max[k]!)) / 2
  );
  if (
    halfExtents.some(
      (h, k) =>
        !Number.isFinite(h) ||
        !Number.isFinite(offset[k]) ||
        !(offset[k]! + h > offset[k]!) ||
        !(offset[k]! - h < offset[k]!)
    )
  )
    throw new RangeError('voxel bounds cannot be represented in metres');
  return {
    ...grid.settings,
    shape: { type: halfExtents.length === 2 ? 'rectangle' : 'box', halfExtents },
    offset,
  };
}

/** Produce plain solid descriptors for scenario assets or principalCompound.
 * Use addVoxelGrid for editable occupancy and shared-face filtering. */
export function voxels(
  data: VoxelData,
  voxelSize: NumericInput,
  options: VoxelOptions = {}
): ColliderDescriptor[] {
  const grid = layout(data, voxelSize, options, voxelSize.length);
  return pack(grid.cells).boxes.map((box) => descriptor(grid, box));
}

function live(world: World, id: VoxelGridHandle) {
  const grid = world.colliders.voxels?.byHandle.get(id);
  if (!grid) throw new RangeError('voxel grid handle is not live in this world');
  return grid;
}

/** An independent copy of the sparse occupancy, packed handles and coupling links. */
export function getVoxelGrid(world: World, id: VoxelGridHandle) {
  const grid = world.colliders.voxels?.byHandle.get(id);
  return grid && structuredClone(grid);
}

/** List the colliders of a live voxel grid. */
export function getVoxelColliders(world: World, id: VoxelGridHandle): ColliderHandle[] {
  return [...live(world, id).handles];
}

/** Find the voxel grid that owns a collider. */
export function getParentVoxelGrid(
  world: World,
  collider: ColliderHandle
): VoxelGridHandle | undefined {
  return world.colliders.byHandle.get(collider)?.voxel?.grid;
}

/** List the voxel grids attached to a body. */
export function getBodyVoxelGrids(world: World, body: BodyHandle): VoxelGridHandle[] {
  requireSlot(world.bodies, body);
  const ids: VoxelGridHandle[] = [];
  for (const [id, g] of world.colliders.voxels?.byHandle ?? []) if (g.body === body) ids.push(id);
  return ids;
}

/** Binary search on canonical integer coordinates. */
export function getVoxel(world: World, id: VoxelGridHandle, cell: NumericInput): boolean {
  const { cells } = live(world, id),
    point = index(cell, world.dims);
  let lo = 0,
    hi = cells.length;
  while (lo < hi) {
    const i = Math.floor((lo + hi) / 2);
    const delta = compare(cells[i]!, point);
    if (delta === 0) return true;
    if (delta < 0) lo = i + 1;
    else hi = i;
  }
  return false;
}

function shiftOf(a: VoxelGridRecord, b: VoxelGridRecord) {
  if (a.body !== b.body || compare(a.voxelSize, b.voxelSize))
    throw new RangeError('neighboring voxel grids must share one body and voxel size');
  const u = a.settings,
    v = b.settings;
  const sameGroups = (name: 'collisionGroups' | 'solverGroups') =>
    (['membership', 'filter'] as const).every((k) => {
      return (u[name]?.[k] ?? 0xffffffff) === (v[name]?.[k] ?? 0xffffffff);
    });
  if (
    (u.enabled === false) !== (v.enabled === false) ||
    !!u.sensor !== !!v.sensor ||
    (u.contactSkin ?? 0) !== (v.contactSkin ?? 0) ||
    !sameGroups('collisionGroups') ||
    !sameGroups('solverGroups')
  )
    throw new RangeError('neighboring voxels require matching interaction settings');
  return a.voxelSize.map((s, k) => {
    const delta = (b.origin[k]! - a.origin[k]!) / s;
    const nearest = Math.round(delta);
    if (
      !Number.isSafeInteger(nearest) ||
      Math.abs(delta - nearest) > 16 * Number.EPSILON * Math.max(1, Math.abs(delta))
    )
      throw new RangeError('voxel origins must differ by whole cells');
    return nearest;
  });
}

type Packed = ReturnType<typeof pack>;
/** One rectangular occlusion patch per adjacent packed box, even if the
 * shared area spans thousands of individual cells. */
function hiddenFaces(
  box: Box,
  size: readonly number[],
  sources: readonly { shift: number[]; packed: Packed }[]
) {
  if (sources.length === 1 && sources[0]!.packed.boxes.length === 1) return [];
  const seen = new Set<Box>();
  const patches: VoxelBlock['hidden'][number][] = [];
  const center = size.map((_, k) => (box.min[k]! + box.max[k]!) / 2);
  for (const { shift, packed } of sources) {
    everyCell(box.min, box.max, (cell) => {
      const local = cell.map((x, k) => x - shift[k]!);
      const at = packed.byCell.get(key(local));
      if (at && at !== box) throw new RangeError('coupled voxel grids must not overlap');
      for (let axis = 0; axis < size.length; axis++)
        for (const side of [-1, 1]) {
          if (cell[axis] !== (side < 0 ? box.min[axis] : box.max[axis]! - 1)) continue;
          local[axis]! += side;
          const neighbor = packed.byCell.get(key(local));
          local[axis]! -= side;
          if (!neighbor || seen.has(neighbor)) continue;
          seen.add(neighbor);
          const lo = box.min.map(
            (x, k) => (Math.max(x, neighbor.min[k]! + shift[k]!) - center[k]!) * size[k]!
          );
          const hi = box.max.map(
            (x, k) => (Math.min(x, neighbor.max[k]! + shift[k]!) - center[k]!) * size[k]!
          );
          patches.push([axis, side, lo, hi]);
        }
      return true;
    });
  }
  return patches;
}

function samePatches(a: VoxelBlock['hidden'], b: VoxelBlock['hidden']) {
  return (
    a.length === b.length &&
    a.every(([axis, sign, lo, hi], i) => {
      const [d, s, min, max] = b[i]!;
      return axis === d && sign === s && compare(lo, min) === 0 && compare(hi, max) === 0;
    })
  );
}

/** Repack only edited grids and their immediate neighbors. A surviving box
 * keeps its handle when its lower corner is unchanged. */
function publish(world: World, changes: Map<VoxelGridHandle, VoxelGridRecord | undefined>) {
  const store = world.colliders.voxels ?? {
    next: 1,
    byHandle: new Map<VoxelGridHandle, VoxelGridRecord>(),
  };
  const pending = new Map(changes);
  for (const grid of changes.values())
    for (const id of grid?.neighbors ?? []) if (!pending.has(id)) pending.set(id, live(world, id));
  const after = (id: VoxelGridHandle) => (pending.has(id) ? pending.get(id)! : live(world, id));
  const packed = new Map<VoxelGridHandle, Packed>();
  function boxesOf(id: VoxelGridHandle) {
    let packedGrid = packed.get(id);
    if (!packedGrid) {
      packedGrid = pack(after(id).cells);
      packed.set(id, packedGrid);
    }
    return packedGrid;
  }
  const parts = new Map<ColliderHandle, { descriptor: ColliderDescriptor; voxel: VoxelBlock }>();
  const removed = new Set<ColliderHandle>();
  let next = world.colliders.next;
  let body: BodyHandle | undefined;
  for (const [id, grid] of pending) {
    const old = store.byHandle.get(id);
    body = (grid ?? old)!.body;
    const prior = new Map<string, ColliderHandle>();
    for (const h of old?.handles ?? []) {
      removed.add(h);
      prior.set(key(world.colliders.byHandle.get(h)!.voxel!.min), h);
    }
    if (!grid) continue;
    const packedGrid = boxesOf(id);
    const sources = [
      { shift: grid.origin.map(() => 0), packed: packedGrid },
      ...grid.neighbors.map((neighbor) => ({
        shift: shiftOf(grid, after(neighbor)),
        packed: boxesOf(neighbor),
      })),
    ];
    if (!grid.cells.length && grid.settings !== old?.settings)
      validateVoxelTemplate(
        world,
        descriptor(grid, { min: grid.origin.map(() => 0), max: grid.origin.map(() => 1) })
      );
    const handles = packedGrid.boxes.map((box) => {
      const keep = prior.get(key(box.min));
      const h = keep ?? (next++ as ColliderHandle);
      removed.delete(h);
      const voxel = { grid: id, ...box, hidden: hiddenFaces(box, grid.voxelSize, sources) };
      const previous = world.colliders.byHandle.get(h)?.voxel;
      if (
        !previous ||
        old?.settings !== grid.settings ||
        compare(previous.max, voxel.max) ||
        !samePatches(previous.hidden, voxel.hidden)
      )
        parts.set(h, { voxel, descriptor: descriptor(grid, box) });
      return h;
    });
    pending.set(id, { ...grid, handles });
  }
  if (removed.size || parts.size) commitVoxelBoxes(world, body!, next, removed, parts);
  for (const [id, grid] of pending) {
    if (!grid) store.byHandle.delete(id);
    else {
      store.byHandle.set(id, grid);
      store.next = Math.max(store.next, id + 1);
    }
  }
  world.colliders.voxels = store;
}

/** Attach a sparse grid. Duplicate input cells count once. Ordinary compound
 * mass constraints apply, including after changes to the occupied cells. */
export function addVoxelGrid(
  world: World,
  body: BodyHandle,
  data: VoxelData,
  voxelSize: NumericInput,
  options: VoxelOptions = {}
): VoxelGridHandle {
  requireSlot(world.bodies, body);
  const id = (world.colliders.voxels?.next ?? 1) as VoxelGridHandle;
  const grid = {
    body,
    ...layout(data, voxelSize, options, world.dims),
    neighbors: [],
    handles: [],
  };
  publish(world, new Map([[id, grid]]));
  return id;
}

/** Apply an atomic batch, with the last edit for each cell taking precedence.
 * Coupled neighbors update automatically before this function returns. */
export function setVoxels(world: World, id: VoxelGridHandle, edits: readonly VoxelEdit[]): void {
  const grid = live(world, id);
  if (!Array.isArray(edits)) throw new TypeError('expected an array of voxel edits');
  const cells = new Map(grid.cells.map((p) => [key(p), p]));
  for (const entry of edits) {
    const edit: VoxelEdit = entry;
    requireRecord('voxel edit', edit);
    rejectUnknownKeys('voxel edit', edit, editKeys);
    const p = index(edit.cell, world.dims);
    if (typeof edit.filled !== 'boolean') throw new TypeError('filled must be boolean');
    if (edit.filled) cells.set(key(p), p);
    else cells.delete(key(p));
  }
  if (cells.size === grid.cells.length && grid.cells.every((c) => cells.has(key(c)))) return;
  publish(world, new Map([[id, { ...grid, cells: [...cells.values()].sort(compare) }]]));
}

/** Update a voxel and its collision representation. */
export function setVoxel(
  world: World,
  id: VoxelGridHandle,
  cell: NumericInput,
  filled: boolean
): void {
  setVoxels(world, id, [{ cell, filled }]);
}

/** Set shared material and filtering options for all current and future cells. */
export function setVoxelGridSettings(
  world: World,
  id: VoxelGridHandle,
  patch: Partial<VoxelSettings>
): void {
  const grid = live(world, id);
  requireRecord('voxel settings', patch);
  rejectUnknownKeys('voxel settings', patch, settingsKeys);
  publish(
    world,
    new Map([[id, { ...grid, settings: settingsFor({ ...grid.settings, ...patch }, world.dims) }]])
  );
}

/** Join aligned disjoint chunks. Optional shift is the origin of B relative
 * to A in integer cells. Physical edits propagate automatically in both directions. */
export function combineVoxelStates(
  world: World,
  a: VoxelGridHandle,
  b: VoxelGridHandle,
  shift?: NumericInput
): void {
  if (a === b) throw new RangeError('a voxel grid cannot be its own neighbor');
  const A = live(world, a),
    B = live(world, b);
  const delta = shiftOf(A, B);
  if (shift !== undefined && compare(delta, index(shift, world.dims)))
    throw new RangeError('voxel shift does not match origins');
  if (A.neighbors.includes(b)) return;
  const join = (grid: VoxelGridRecord, id: VoxelGridHandle) => ({
    ...grid,
    neighbors: [...grid.neighbors, id].sort((x, y) => x - y),
  });
  publish(
    world,
    new Map([
      [a, join(A, b)],
      [b, join(B, a)],
    ])
  );
}

function excluding(grid: VoxelGridRecord, id: VoxelGridHandle) {
  return { ...grid, neighbors: grid.neighbors.filter((h) => h !== id) };
}

/** Expose faces at the shared boundary and stop synchronizing future changes. */
export function separateVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void {
  const A = live(world, a),
    B = live(world, b);
  if (A.neighbors.includes(b))
    publish(
      world,
      new Map([
        [a, excluding(A, b)],
        [b, excluding(B, a)],
      ])
    );
}

/** Remove the grid and its associated collision geometry. */
export function removeVoxelGrid(world: World, id: VoxelGridHandle): void {
  const grid = live(world, id);
  const changes = new Map<VoxelGridHandle, VoxelGridRecord | undefined>([[id, undefined]]);
  for (const h of grid.neighbors) changes.set(h, excluding(live(world, h), id));
  publish(world, changes);
}
