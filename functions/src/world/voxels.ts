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
import { originPose } from './mass-frame';
import { voxelBox, voxelBoundary } from '../collision/voxel-patch';
import { latticeShift, parallelFrames } from '../collision/voxel-contact';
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
  'activeCollisionTypes',
  'activeEvents',
  'activeHooks',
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

function matchInteraction(a: VoxelGridRecord, b: VoxelGridRecord) {
  const u = a.settings,
    v = b.settings;
  const sameGroups = (name: 'collisionGroups' | 'solverGroups') =>
    (['membership', 'filter'] as const).every((k) => {
      return (u[name]?.[k] ?? 0xffffffff) === (v[name]?.[k] ?? 0xffffffff);
    });
  if (
    (u.enabled === false) !== (v.enabled === false) ||
    !!u.sensor !== !!v.sensor ||
    u.activeCollisionTypes !== v.activeCollisionTypes ||
    (u.contactSkin ?? 0) !== (v.contactSkin ?? 0) ||
    !sameGroups('collisionGroups') ||
    !sameGroups('solverGroups')
  )
    throw new RangeError('neighboring voxels require matching interaction settings');
}

function shiftOf(world: World, a: VoxelGridRecord, b: VoxelGridRecord, stored?: readonly number[]) {
  if (compare(a.voxelSize, b.voxelSize))
    throw new RangeError('neighboring voxel grids must share a voxel size');
  matchInteraction(a, b);
  // An edit to a temporarily separated pair still refers to the rest lattice.
  if (stored) return stored;
  const A = a.body === b.body ? undefined : originPose(world, a.body);
  const B = a.body === b.body ? undefined : originPose(world, b.body);
  if (A && B && !parallelFrames(A, B)) throw new RangeError('voxel body axes must be aligned');
  const shift = latticeShift(a, b, A, B);
  if (!shift) throw new RangeError('voxel origins must differ by whole cells');
  return shift;
}

type Packed = ReturnType<typeof pack>;
/** One rectangular occlusion patch per adjacent packed box, even if the
 * shared area spans thousands of individual cells. */
function hiddenFaces(
  box: Box,
  size: readonly number[],
  sources: readonly {
    shift: readonly number[];
    packed: Packed;
    owner?: { body: BodyHandle; offset: readonly number[] };
  }[],
  handles: ReadonlyMap<Box, ColliderHandle>
) {
  if (sources.length === 1 && sources[0]!.packed.boxes.length === 1) return { hidden: [] };
  const adjacent: NonNullable<VoxelBlock['adjacent']>[number][] = [];
  const seen = new Set<Box>();
  const patches: VoxelBlock['hidden'][number][] = [];
  const center = size.map((_, k) => (box.min[k]! + box.max[k]!) / 2);
  for (const { shift, packed, owner } of sources) {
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
          const patch: VoxelBlock['hidden'][number] = [axis, side, lo, hi];
          if (owner) adjacent.push({ ...owner, collider: handles.get(neighbor)!, patch });
          else patches.push(patch);
        }
      return true;
    });
  }
  return { hidden: patches, ...(adjacent.length && { adjacent }) };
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

function sameAdjacent(a: VoxelBlock['adjacent'] = [], b: VoxelBlock['adjacent'] = []) {
  return (
    a.length === b.length &&
    a.every((p, i) => {
      const q = b[i]!;
      return (
        p.collider === q.collider &&
        p.body === q.body &&
        compare(p.offset, q.offset) === 0 &&
        samePatches([p.patch], [q.patch])
      );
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
  // Surface coverage depends on current poses. Retire cached impulses on
  // both sides even when a packed neighbor keeps exactly the same bounds.
  const stale = new Set<VoxelGridHandle>();
  for (const [id, grid] of changes) {
    for (const peer of [
      ...(grid?.surfaceNeighbors ?? []),
      ...(store.byHandle.get(id)?.surfaceNeighbors ?? []),
    ]) {
      stale.add(id);
      stale.add(peer);
    }
  }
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
  // Reserve handles in grid order before calculating either side of a cross-body patch.
  // A neighbor of a repacked grid can itself border an otherwise untouched grid.
  const handles = new Map<Box, ColliderHandle>();
  const parts = new Map<
    ColliderHandle,
    { body: BodyHandle; descriptor: ColliderDescriptor; voxel: VoxelBlock }
  >();
  const removed = new Set<ColliderHandle>();
  let next = world.colliders.next;
  for (const [id, grid] of pending) {
    const prior = new Map<string, ColliderHandle>();
    for (const h of store.byHandle.get(id)?.handles ?? []) {
      removed.add(h);
      prior.set(key(world.colliders.byHandle.get(h)!.voxel!.min), h);
    }
    if (!grid) continue;
    const ids = boxesOf(id).boxes.map((box) => {
      const h = prior.get(key(box.min)) ?? (next++ as ColliderHandle);
      removed.delete(h);
      handles.set(box, h);
      return h;
    });
    pending.set(id, { ...grid, handles: ids });
  }
  for (const [id, grid] of pending) {
    if (!grid) continue;
    const old = store.byHandle.get(id);
    const packedGrid = boxesOf(id);
    for (const peer of grid.surfaceNeighbors ?? []) {
      const other = after(peer);
      matchInteraction(grid, other);
      if (!changes.has(id) || (changes.has(peer) && id > peer)) continue;
      if (old?.cells === grid.cells && old.surfaceNeighbors?.includes(peer)) continue;
      const first = originPose(world, grid.body);
      const second = originPose(world, other.body);
      const parts = boxesOf(peer).boxes.map((b) => voxelBox(second, other, b));
      for (const b of packedGrid.boxes) {
        const current = voxelBox(first, grid, b);
        if (parts.some((p) => voxelBoundary(current, p) === 'overlap'))
          throw new RangeError('linked voxel surfaces must not overlap');
      }
    }
    const sources = [
      { shift: grid.origin.map(() => 0), packed: packedGrid },
      ...grid.neighbors
        .filter((n) => !grid.surfaceNeighbors?.includes(n))
        .map((neighbor) => {
          const other = after(neighbor);
          const shift = shiftOf(world, grid, other, grid.neighborShifts?.get(neighbor));
          const packed = boxesOf(neighbor);
          if (other.body === grid.body) return { shift, packed };
          if (!pending.has(neighbor))
            packed.boxes.forEach((box, i) => handles.set(box, other.handles[i]!));
          const offset = grid.origin.map(
            (x, k) => x - other.origin[k]! + shift[k]! * grid.voxelSize[k]!
          );
          return { shift, packed, owner: { body: other.body, offset } };
        }),
    ];
    if (!grid.cells.length && grid.settings !== old?.settings)
      validateVoxelTemplate(
        world,
        descriptor(grid, { min: grid.origin.map(() => 0), max: grid.origin.map(() => 1) })
      );
    for (const box of packedGrid.boxes) {
      const h = handles.get(box)!;
      const voxel: VoxelBlock = {
        grid: id,
        ...box,
        // Even a box with no contact at the rest offset may cover a face
        // after a linked chunk moves. It must bypass manifold recycling.
        ...((grid.neighborShifts?.size || grid.surfaceNeighbors?.length) && { adjacent: [] }),
        ...hiddenFaces(box, grid.voxelSize, sources, handles),
      };
      const previous = world.colliders.byHandle.get(h)?.voxel;
      if (
        stale.has(id) ||
        !previous ||
        old?.settings !== grid.settings ||
        compare(previous.max, voxel.max) ||
        !samePatches(previous.hidden, voxel.hidden) ||
        !!previous.adjacent !== !!voxel.adjacent ||
        !sameAdjacent(previous.adjacent, voxel.adjacent)
      )
        parts.set(h, { body: grid.body, voxel, descriptor: descriptor(grid, box) });
    }
  }
  if (removed.size || parts.size) commitVoxelBoxes(world, next, removed, parts);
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
  if (A.surfaceNeighbors?.includes(b))
    throw new RangeError('separate voxel surfaces before combining lattices');
  const delta = shiftOf(world, A, B, A.neighborShifts?.get(b));
  if (shift !== undefined && compare(delta, index(shift, world.dims)))
    throw new RangeError('voxel shift does not match origins');
  if (A.neighbors.includes(b)) return;
  const join = (grid: VoxelGridRecord, id: VoxelGridHandle, offset: readonly number[]) => ({
    ...grid,
    ...(A.body !== B.body && { neighborShifts: new Map(grid.neighborShifts).set(id, offset) }),
    neighbors: [...grid.neighbors, id].sort((x, y) => x - y),
  });
  publish(
    world,
    new Map([
      [a, join(A, b, delta)],
      [
        b,
        join(
          B,
          a,
          delta.map((v) => (v === 0 ? 0 : -v))
        ),
      ],
    ])
  );
}

/** Link disjoint chunks by the positive-area portion of their touching
 * faces. Cell sizes, tangential offsets and local axes may differ. */
export function linkVoxelSurfaces(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void {
  if (a === b) throw new RangeError('a voxel grid cannot be its own neighbor');
  const A = live(world, a),
    B = live(world, b);
  if (A.surfaceNeighbors?.includes(b)) return;
  if (A.neighbors.includes(b))
    throw new RangeError('separate voxel lattices before linking surfaces');
  function join(grid: VoxelGridRecord, id: VoxelGridHandle) {
    return {
      ...grid,
      neighbors: [...grid.neighbors, id].sort((x, y) => x - y),
      surfaceNeighbors: [...(grid.surfaceNeighbors ?? []), id].sort((x, y) => x - y),
    };
  }
  publish(
    world,
    new Map([
      [a, join(A, b)],
      [b, join(B, a)],
    ])
  );
}

/** Adopt the current relative shift for future occupancy edits and cached
 * patches. An invalid alignment or overlap leaves both grids untouched. */
export function realignVoxelStates(world: World, a: VoxelGridHandle, b: VoxelGridHandle): void {
  const A = live(world, a),
    B = live(world, b);
  const before = A.neighborShifts?.get(b);
  if (!before || !B.neighborShifts?.has(a))
    throw new RangeError('expected linked grids on distinct bodies');
  const shift = shiftOf(world, A, B);
  if (!compare(before, shift)) return;
  publish(
    world,
    new Map([
      [a, { ...A, neighborShifts: new Map(A.neighborShifts).set(b, shift) }],
      [
        b,
        {
          ...B,
          neighborShifts: new Map(B.neighborShifts).set(
            a,
            shift.map((n) => (n === 0 ? 0 : -n))
          ),
        },
      ],
    ])
  );
}

function excluding(grid: VoxelGridRecord, id: VoxelGridHandle) {
  const { neighborShifts, surfaceNeighbors, ...rest } = grid;
  const surfaces = surfaceNeighbors?.filter((h) => h !== id);
  const shifts = new Map(neighborShifts);
  shifts.delete(id);
  return {
    ...rest,
    ...(shifts.size && { neighborShifts: shifts }),
    ...(surfaces?.length && { surfaceNeighbors: surfaces }),
    neighbors: grid.neighbors.filter((h) => h !== id),
  };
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

/** Repair external neighbors before the owner's collider and slot handles disappear. */
export function detachVoxelNeighbors(world: World, body: BodyHandle) {
  const store = world.colliders.voxels;
  if (!store) return;
  const changes = new Map<VoxelGridHandle, VoxelGridRecord>();
  for (const [id, g] of store.byHandle)
    if (g.body === body)
      for (const other of g.neighbors)
        if (live(world, other).body !== body)
          changes.set(other, excluding(changes.get(other) ?? live(world, other), id));
  if (changes.size) publish(world, changes);
}
