/**
 * Live editable 2D and 3D heightfields attached to a body.
 * Cell collider handles remain stable across height edits, holes can be opened
 * or closed dynamically, and per-cell material palettes persist across edits.
 */
import {
  COLLISION_DEFAULTS,
  MATERIAL_FIELDS,
  type BodyHandle,
  type ColliderDescriptor,
  type ColliderHandle,
  type HeightfieldHandle,
  type HeightfieldMaterial,
  type HeightfieldRecord,
  type NumericInput,
  type World,
} from '@danielsimonjr/physjs-core';
import { checkCornerPolicy } from '../collision/chain';
import { validateShape } from '../collision/shapes';
import type {
  Heightfield2dOptions,
  HeightfieldOptions,
  SurfaceOptions,
  TerrainMaterial,
} from '../collision/terrain';
import {
  commitHeightfieldParts,
  getCollider,
  readMaterial,
  setColliderMaterial,
} from './colliders';
import { requireSlot } from './handles';
import { readValue, rejectUnknownKeys, requireRecord } from './validate';

const sharedOptionKeys = [
  ...Object.keys(MATERIAL_FIELDS),
  'origin',
  'spacing',
  'holes',
  'materials',
  'materialIds',
  'combine',
  'surfaceVelocity',
  'sensor',
  'contactSkin',
  'enabled',
  'activeCollisionTypes',
  'activeEvents',
  'activeHooks',
  'collisionGroups',
  'solverGroups',
  'contactForceThreshold',
  'hitSpeedThreshold',
] as const;

const options2dKeys = new Set([...sharedOptionKeys, 'oneSided', 'cornerPolicy']);
const options3dKeys = new Set([...sharedOptionKeys, 'clockwise', 'fixInternalEdges']);

function live(world: World, handle: HeightfieldHandle): HeightfieldRecord {
  const hf = world.colliders.heightfields?.byHandle.get(handle);
  if (!hf) throw new RangeError(`heightfield handle ${handle} is not live in this world`);
  return hf;
}

function readSample(label: string, value: unknown): number {
  if (typeof value !== 'number' || (!Number.isFinite(value) && !Number.isNaN(value)))
    throw new RangeError(`${label} must be a finite number or NaN`);
  return value;
}

function readIndex(label: string, value: unknown, paletteLength: number): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value >= paletteLength
  )
    throw new RangeError(`${label} must be an integer in [0, ${paletteLength - 1}]`);
  return value;
}

function readHeights2d(input: unknown, expectedCols?: number): Float64Array {
  const arr = input as NumericInput;
  if (!arr || !Number.isSafeInteger(arr.length) || arr.length < 2)
    throw new RangeError('expected at least 2 height samples');
  if (expectedCols !== undefined && arr.length !== expectedCols)
    throw new RangeError(`expected ${expectedCols} height samples`);
  const out = new Float64Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = readSample(`heights[${i}]`, arr[i]);
  return out;
}

function readHeights3d(
  input: unknown,
  expectedCols?: number,
  expectedRows?: number
): { readonly heights: Float64Array; readonly cols: number; readonly rows: number } {
  if (!Array.isArray(input) || input.length < 2 || !(input[0]?.length >= 2))
    throw new RangeError('expected a rectangular grid at least 2 by 2');
  const rows = input.length;
  const cols = input[0]!.length as number;
  if (expectedRows !== undefined && rows !== expectedRows)
    throw new RangeError(`expected ${expectedRows} heightfield rows`);
  if (expectedCols !== undefined && cols !== expectedCols)
    throw new RangeError(`expected ${expectedCols} heightfield columns`);
  const heights = new Float64Array(rows * cols);
  for (let z = 0; z < rows; z++) {
    const row = input[z] as NumericInput | undefined;
    if (!row || !Number.isSafeInteger(row.length) || row.length !== cols)
      throw new RangeError(`heights[${z}] must have length ${cols}`);
    for (let x = 0; x < cols; x++)
      heights[z * cols + x] = readSample(`heights[${z}][${x}]`, row[x]);
  }
  return { heights, cols, rows };
}

function readHoles2d(holes: unknown, cells: number): Uint8Array | undefined {
  if (holes === undefined) return undefined;
  if (!Array.isArray(holes) || holes.length !== cells)
    throw new RangeError(`expected holes array of length ${cells}`);
  const out = new Uint8Array(cells);
  for (let i = 0; i < cells; i++) {
    if (typeof holes[i] !== 'boolean') throw new TypeError(`holes[${i}] must be boolean`);
    out[i] = holes[i] ? 1 : 0;
  }
  return out;
}

function readHoles3d(holes: unknown, cellRows: number, cellCols: number): Uint8Array | undefined {
  if (holes === undefined) return undefined;
  if (!Array.isArray(holes) || holes.length !== cellRows)
    throw new RangeError(`expected holes with ${cellRows} rows`);
  const out = new Uint8Array(cellRows * cellCols);
  for (let z = 0; z < cellRows; z++) {
    const row = holes[z];
    if (!Array.isArray(row) || row.length !== cellCols)
      throw new RangeError(`holes[${z}] must have length ${cellCols}`);
    for (let x = 0; x < cellCols; x++) {
      if (typeof row[x] !== 'boolean') throw new TypeError(`holes[${z}][${x}] must be boolean`);
      out[z * cellCols + x] = row[x] ? 1 : 0;
    }
  }
  return out;
}

function buildFace(vertices: number[][], options: SurfaceOptions): ColliderDescriptor {
  const offset = vertices[0]!.map((_, k) =>
    vertices.reduce((sum, v) => sum + v[k]! / vertices.length, 0)
  );
  const centered = vertices.map((v) => v.map((x, k) => x - offset[k]!));
  const shape =
    vertices.length === 2
      ? { type: 'segment2d' as const, vertices: [centered[0]!, centered[1]!] as const }
      : {
          type: 'triangle' as const,
          vertices: [centered[0]!, centered[1]!, centered[2]!] as const,
        };
  validateShape(shape);
  return { ...options, shape, offset, density: 1, contributesMass: false };
}

function buildSlots(
  record: Omit<HeightfieldRecord, 'cellHandles' | 'handles'>
): (ColliderDescriptor | undefined)[] {
  const { dims, heights, size, origin, spacing, holes, materials, materialIds, settings } = record;
  if (dims === 2) {
    const cols = size[0]!;
    const cells = cols - 1;
    const dx = spacing[0]!;
    const solid = new Uint8Array(cells);
    for (let i = 0; i < cells; i++) {
      const isHole = holes?.[i] === 1 || Number.isNaN(heights[i]!) || Number.isNaN(heights[i + 1]!);
      solid[i] = isHole ? 0 : 1;
    }
    const pt = (i: number) => [origin[0]! + i * dx, origin[1]! + heights[i]!];
    const slots: (ColliderDescriptor | undefined)[] = new Array(cells);
    for (let i = 0; i < cells; i++) {
      if (!solid[i]) continue;
      const mat = materials ? materials[materialIds ? materialIds[i]! : 0] : undefined;
      const opts: SurfaceOptions = mat ? { ...settings, ...mat } : settings;
      if (!record.oneSided) {
        slots[i] = buildFace([pt(i), pt(i + 1)], opts);
        continue;
      }
      const seg = buildFace([pt(i + 1), pt(i)], opts);
      const off = seg.offset!;
      const local = (p: number[]) => [p[0]! - off[0]!, p[1]! - off[1]!];
      const hasBefore = i + 1 < cells && solid[i + 1] === 1;
      const hasAfter = i > 0 && solid[i - 1] === 1;
      const before = hasBefore && dx > COLLISION_DEFAULTS.tolerance ? local(pt(i + 2)) : undefined;
      const after = hasAfter && dx > COLLISION_DEFAULTS.tolerance ? local(pt(i - 1)) : undefined;
      slots[i] = {
        ...seg,
        oneSided: true,
        ...(record.cornerPolicy !== undefined && { cornerPolicy: record.cornerPolicy }),
        ...(before !== undefined && { ghostBefore: before }),
        ...(after !== undefined && { ghostAfter: after }),
      };
    }
    return slots;
  }

  const cols = size[0]!;
  const rows = size[1]!;
  const cellCols = cols - 1;
  const cellRows = rows - 1;
  const vertex = (z: number, x: number) => [
    origin[0]! + x * spacing[0]!,
    origin[1]! + heights[z * cols + x]!,
    origin[2]! + z * spacing[1]!,
  ];
  const slots: (ColliderDescriptor | undefined)[] = new Array(cellRows * cellCols * 2);
  for (let z = 0; z < cellRows; z++) {
    for (let x = 0; x < cellCols; x++) {
      const cell = z * cellCols + x;
      const h00 = heights[z * cols + x]!;
      const h10 = heights[z * cols + x + 1]!;
      const h01 = heights[(z + 1) * cols + x]!;
      const h11 = heights[(z + 1) * cols + x + 1]!;
      if (
        holes?.[cell] === 1 ||
        Number.isNaN(h00) ||
        Number.isNaN(h10) ||
        Number.isNaN(h01) ||
        Number.isNaN(h11)
      )
        continue;
      const mat = materials ? materials[materialIds ? materialIds[cell]! : 0] : undefined;
      const opts: SurfaceOptions = mat ? { ...settings, ...mat } : settings;
      const a = vertex(z, x);
      const b = vertex(z, x + 1);
      const c = vertex(z + 1, x);
      const d = vertex(z + 1, x + 1);
      if (record.clockwise) {
        slots[cell * 2] = buildFace([a, c, b], opts);
        slots[cell * 2 + 1] = buildFace([b, c, d], opts);
      } else {
        slots[cell * 2] = buildFace([a, c, d], opts);
        slots[cell * 2 + 1] = buildFace([a, d, b], opts);
      }
    }
  }
  return slots;
}

/**
 * Attach a live editable 2D or 3D heightfield to `body`.
 * In 2D worlds pass a 1D height array (`NumericInput`); in 3D worlds pass row-major `NumericInput[]`.
 */
export function addHeightfield(
  world: World,
  body: BodyHandle,
  heights: NumericInput | readonly NumericInput[],
  options: HeightfieldOptions | Heightfield2dOptions = {}
): HeightfieldHandle {
  requireSlot(world.bodies, body);
  requireRecord('heightfield options', options);
  const id = (world.colliders.heightfields?.next ?? 1) as HeightfieldHandle;

  if (world.dims === 2) {
    rejectUnknownKeys('heightfield options', options, options2dKeys);
    const opts = options as Heightfield2dOptions;
    const {
      origin = [0, 0],
      spacing = 1,
      oneSided = false,
      cornerPolicy,
      holes,
      materials,
      materialIds,
      ...surface
    } = opts;
    if (typeof oneSided !== 'boolean') throw new TypeError('oneSided must be boolean');
    checkCornerPolicy(cornerPolicy, oneSided);
    const base = readValue('origin', origin, { components: 2, rule: 'finite' });
    const dx = readValue('spacing', spacing, { components: 1, scalar: true, rule: 'positive' })[0]!;
    const flat = readHeights2d(heights);
    const cols = flat.length;
    const cells = cols - 1;
    const holeMask = readHoles2d(holes, cells);
    let palette: readonly HeightfieldMaterial[] | undefined;
    let matIds: Uint32Array | undefined;
    if (materials !== undefined) {
      if (!Array.isArray(materials) || materials.length === 0)
        throw new RangeError('materials must be a non-empty array');
      if (materials.length > 1 && materialIds === undefined)
        throw new RangeError('materialIds is required when multiple materials are supplied');
      palette = Array.from(materials, readMaterial);
      matIds = new Uint32Array(cells);
      if (materialIds !== undefined) {
        if (!Number.isSafeInteger(materialIds.length) || materialIds.length !== cells)
          throw new RangeError(`expected materialIds of length ${cells}`);
        for (let i = 0; i < cells; i++)
          matIds[i] = readIndex(`materialIds[${i}]`, materialIds[i], palette.length);
      }
    } else if (materialIds !== undefined) {
      throw new RangeError('materialIds requires materials');
    }

    const baseRecord: Omit<HeightfieldRecord, 'cellHandles' | 'handles'> = {
      body,
      dims: 2,
      heights: flat,
      size: [cols],
      origin: base,
      spacing: [dx],
      ...(holeMask !== undefined && { holes: holeMask }),
      ...(palette !== undefined && { materials: palette }),
      ...(matIds !== undefined && { materialIds: matIds }),
      oneSided,
      ...(cornerPolicy !== undefined && { cornerPolicy }),
      settings: structuredClone(surface),
    };
    const slots = buildSlots(baseRecord);
    const { handles, cellHandles } = commitHeightfieldParts(
      world,
      body,
      id,
      [],
      slots,
      new Uint32Array(cells)
    );
    const store = (world.colliders.heightfields ??= { next: 1, byHandle: new Map() });
    store.byHandle.set(id, { ...baseRecord, cellHandles, handles });
    store.next++;
    return id;
  }

  rejectUnknownKeys('heightfield options', options, options3dKeys);
  const opts = options as HeightfieldOptions;
  const {
    origin = [0, 0, 0],
    spacing = [1, 1],
    holes,
    materials,
    materialIds,
    clockwise = false,
    ...surface
  } = opts;
  if (typeof clockwise !== 'boolean') throw new TypeError('clockwise must be boolean');
  const base = readValue('origin', origin, { components: 3, rule: 'finite' });
  const step = readValue('spacing', spacing, { components: 2, rule: 'positive' });
  const parsed = readHeights3d(heights);
  const cellRows = parsed.rows - 1;
  const cellCols = parsed.cols - 1;
  const cells = cellRows * cellCols;
  const holeMask = readHoles3d(holes, cellRows, cellCols);
  let palette: readonly HeightfieldMaterial[] | undefined;
  let matIds: Uint32Array | undefined;
  if (materials !== undefined) {
    if (!Array.isArray(materials) || materials.length === 0)
      throw new RangeError('materials must be a non-empty array');
    if (materials.length > 1 && materialIds === undefined)
      throw new RangeError('materialIds is required when multiple materials are supplied');
    palette = Array.from(materials, readMaterial);
    matIds = new Uint32Array(cells);
    if (materialIds !== undefined) {
      if (!Array.isArray(materialIds) || materialIds.length !== cellRows)
        throw new RangeError(`expected materialIds with ${cellRows} rows`);
      for (let z = 0; z < cellRows; z++) {
        const row = materialIds[z];
        if (!row || !Number.isSafeInteger(row.length) || row.length !== cellCols)
          throw new RangeError(`materialIds[${z}] must have length ${cellCols}`);
        for (let x = 0; x < cellCols; x++)
          matIds[z * cellCols + x] = readIndex(`materialIds[${z}][${x}]`, row[x], palette.length);
      }
    }
  } else if (materialIds !== undefined) {
    throw new RangeError('materialIds requires materials');
  }

  const baseRecord: Omit<HeightfieldRecord, 'cellHandles' | 'handles'> = {
    body,
    dims: 3,
    heights: parsed.heights,
    size: [parsed.cols, parsed.rows],
    origin: base,
    spacing: step,
    ...(holeMask !== undefined && { holes: holeMask }),
    ...(palette !== undefined && { materials: palette }),
    ...(matIds !== undefined && { materialIds: matIds }),
    ...(clockwise && { clockwise: true }),
    settings: structuredClone(surface),
  };
  const slots = buildSlots(baseRecord);
  const { handles, cellHandles } = commitHeightfieldParts(
    world,
    body,
    id,
    [],
    slots,
    new Uint32Array(cells * 2)
  );
  const store = (world.colliders.heightfields ??= { next: 1, byHandle: new Map() });
  store.byHandle.set(id, { ...baseRecord, cellHandles, handles });
  store.next++;
  return id;
}

/** Update the height samples of a live heightfield, preserving surviving per-cell collider handles. */
export function setHeightfieldHeights(
  world: World,
  handle: HeightfieldHandle,
  heights: NumericInput | readonly NumericInput[]
): void {
  const old = live(world, handle);
  const nextHeights =
    old.dims === 2
      ? readHeights2d(heights, old.size[0]!)
      : readHeights3d(heights, old.size[0]!, old.size[1]!).heights;
  const nextBase: Omit<HeightfieldRecord, 'cellHandles' | 'handles'> = {
    ...old,
    heights: nextHeights,
  };
  const slots = buildSlots(nextBase);
  const { handles, cellHandles } = commitHeightfieldParts(
    world,
    old.body,
    handle,
    old.handles,
    slots,
    old.cellHandles
  );
  world.colliders.heightfields!.byHandle.set(handle, { ...nextBase, cellHandles, handles });
}

/** Replace or clear the cell-level hole mask on a live heightfield. */
export function setHeightfieldHoles(
  world: World,
  handle: HeightfieldHandle,
  holes: readonly boolean[] | readonly (readonly boolean[])[] | undefined
): void {
  const old = live(world, handle);
  const nextHoles =
    old.dims === 2
      ? readHoles2d(holes, old.size[0]! - 1)
      : readHoles3d(holes, old.size[1]! - 1, old.size[0]! - 1);
  const { holes: _prev, ...rest } = old;
  const nextBase: Omit<HeightfieldRecord, 'cellHandles' | 'handles'> = {
    ...rest,
    ...(nextHoles !== undefined && { holes: nextHoles }),
  };
  const slots = buildSlots(nextBase);
  const { handles, cellHandles } = commitHeightfieldParts(
    world,
    old.body,
    handle,
    old.handles,
    slots,
    old.cellHandles
  );
  world.colliders.heightfields!.byHandle.set(handle, { ...nextBase, cellHandles, handles });
}

const materialKeys = Object.keys(MATERIAL_FIELDS) as (keyof HeightfieldMaterial)[];

function mergeMaterial(
  base: HeightfieldMaterial,
  patch: Partial<HeightfieldMaterial>
): HeightfieldMaterial {
  const out: Record<string, number> = {};
  for (const key of materialKeys) {
    const val = key in patch ? patch[key] : base[key];
    if (val !== undefined) out[key] = val;
  }
  return out as HeightfieldMaterial;
}

function materialsEqual(a: HeightfieldMaterial, b: HeightfieldMaterial): boolean {
  for (const key of materialKeys) {
    if (!Object.is(a[key], b[key])) return false;
  }
  return true;
}

/**
 * Update surface material coefficients for one heightfield cell (`col` in 2D, `[row, col]` in 3D)
 * or for the entire heightfield when `cell` is omitted. Persists across subsequent hole/height edits.
 */
export function setHeightfieldMaterial(
  world: World,
  handle: HeightfieldHandle,
  material: TerrainMaterial,
  cell?: number | readonly [number, number]
): void {
  const old = live(world, handle);
  const patch = readMaterial(material);
  if (cell === undefined) {
    for (const h of old.handles) setColliderMaterial(world, h, patch);
    const nextSettings = { ...old.settings, ...patch };
    let nextPalette: HeightfieldMaterial[] | undefined;
    let nextIds: Uint32Array | undefined = old.materialIds;
    if (old.materials !== undefined) {
      nextPalette = [];
      const remap = new Uint32Array(old.materials.length);
      for (let i = 0; i < old.materials.length; i++) {
        const merged = mergeMaterial(old.materials[i]!, patch);
        let idx = nextPalette.findIndex((m) => materialsEqual(m, merged));
        if (idx < 0) {
          idx = nextPalette.length;
          nextPalette.push(merged);
        }
        remap[i] = idx;
      }
      if (old.materialIds !== undefined) {
        nextIds = new Uint32Array(old.materialIds.length);
        for (let i = 0; i < old.materialIds.length; i++) nextIds[i] = remap[old.materialIds[i]!]!;
      }
    }
    world.colliders.heightfields!.byHandle.set(handle, {
      ...old,
      settings: nextSettings,
      ...(nextPalette !== undefined && { materials: nextPalette }),
      ...(nextIds !== undefined && { materialIds: nextIds }),
    });
    return;
  }

  let cellIndex: number;
  const totalCells = old.dims === 2 ? old.size[0]! - 1 : (old.size[1]! - 1) * (old.size[0]! - 1);
  if (old.dims === 2) {
    if (typeof cell !== 'number' || !Number.isSafeInteger(cell) || cell < 0 || cell >= totalCells)
      throw new RangeError(`invalid 2D heightfield cell index ${String(cell)}`);
    cellIndex = cell;
  } else {
    const cellRows = old.size[1]! - 1;
    const cellCols = old.size[0]! - 1;
    if (
      !Array.isArray(cell) ||
      cell.length !== 2 ||
      !Number.isSafeInteger(cell[0]) ||
      !Number.isSafeInteger(cell[1]) ||
      cell[0]! < 0 ||
      cell[0]! >= cellRows ||
      cell[1]! < 0 ||
      cell[1]! >= cellCols
    )
      throw new RangeError(`invalid 3D heightfield cell [${String(cell)}]`);
    cellIndex = cell[0]! * cellCols + cell[1]!;
  }

  const stride = old.dims === 2 ? 1 : 2;
  for (let k = 0; k < stride; k++) {
    const h = old.cellHandles[cellIndex * stride + k]!;
    if (h) setColliderMaterial(world, h as ColliderHandle, patch);
  }

  const oldId = old.materialIds ? old.materialIds[cellIndex]! : 0;
  const baseMat = old.materials?.[oldId] ?? {};
  const nextMat = mergeMaterial(baseMat, patch);
  if (materialsEqual(baseMat, nextMat)) return;

  const palette: HeightfieldMaterial[] = old.materials ? [...old.materials] : [{}];
  const ids = old.materialIds ? new Uint32Array(old.materialIds) : new Uint32Array(totalCells);
  let oldShared = false;
  for (let i = 0; i < ids.length; i++) {
    if (i !== cellIndex && ids[i] === oldId) {
      oldShared = true;
      break;
    }
  }
  const matchIdx = palette.findIndex((m) => materialsEqual(m, nextMat));
  if (matchIdx >= 0) {
    ids[cellIndex] = matchIdx;
    if (!oldShared && oldId !== matchIdx) {
      palette.splice(oldId, 1);
      for (let i = 0; i < ids.length; i++) {
        if (ids[i]! > oldId) ids[i] = ids[i]! - 1;
      }
    }
  } else if (!oldShared) {
    palette[oldId] = nextMat;
  } else {
    ids[cellIndex] = palette.length;
    palette.push(nextMat);
  }
  world.colliders.heightfields!.byHandle.set(handle, {
    ...old,
    materials: palette,
    materialIds: ids,
  });
}

/** Return an independent copy of a live heightfield's stored state, or `undefined` if stale. */
export function getHeightfield(
  world: World,
  handle: HeightfieldHandle
): HeightfieldRecord | undefined {
  const hf = world.colliders.heightfields?.byHandle.get(handle);
  return hf && structuredClone(hf);
}

/** Whether `handle` names a live heightfield in `world`. */
export function hasHeightfield(world: World, handle: HeightfieldHandle): boolean {
  return world.colliders.heightfields?.byHandle.has(handle) ?? false;
}

/** List the live collider handles currently owned by a heightfield. */
export function getHeightfieldColliders(world: World, handle: HeightfieldHandle): ColliderHandle[] {
  return [...live(world, handle).handles];
}

/** Find the heightfield that owns `collider`, or `undefined`. */
export function getParentHeightfield(
  world: World,
  collider: ColliderHandle
): HeightfieldHandle | undefined {
  return getCollider(world, collider)?.parentHeightfield;
}

/** List the live heightfields attached to `body`. */
export function getBodyHeightfields(world: World, body: BodyHandle): HeightfieldHandle[] {
  requireSlot(world.bodies, body);
  const out: HeightfieldHandle[] = [];
  const store = world.colliders.heightfields;
  if (store) for (const [id, hf] of store.byHandle) if (hf.body === body) out.push(id);
  return out;
}

/** Detach all colliders of a live heightfield without disturbing other colliders on the body. */
export function removeHeightfield(world: World, handle: HeightfieldHandle): void {
  const hf = live(world, handle);
  commitHeightfieldParts(world, hf.body, handle, hf.handles, [], new Uint32Array(0));
  world.colliders.heightfields!.byHandle.delete(handle);
}
