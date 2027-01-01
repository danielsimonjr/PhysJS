/**
 * Validation and principal-axis diagonalization for manual mass and full 3x3
 * symmetric positive-semidefinite (including rank-deficient/singular) inertia tensors.
 */
import {
  eigSym3,
  mat3ToQuat,
  quaternionConjugate,
  quaternionNormalize,
  quaternionToRotationMatrix,
  rotateTensor,
} from '@danielsimonjr/mathts-functions';
import type { NumericInput, World } from '@danielsimonjr/physjs-core';

function readNumberList(label: string, value: unknown): ArrayLike<unknown> {
  if (Array.isArray(value) || (ArrayBuffer.isView(value) && !(value instanceof DataView)))
    return value as ArrayLike<unknown>;
  throw new TypeError(`${label} must be an array or typed array of numbers`);
}

/** How singular or rank-deficient inertia tensors are inverted. */
export type SingularInertiaPolicy = 'pseudoinverse' | 'zero';

/** Diagonalized principal moments and principal-axis orientation in authored coordinates. */
export interface ResolvedInertia {
  readonly inertia: [number, number, number];
  readonly rotation: [number, number, number, number];
  readonly isMatrix: boolean;
  /** Symmetrized 9-entry row-major 3x3 tensor as authored (present for 3x3 or singular diagonal inputs). */
  readonly rawTensor?: readonly number[];
}

const IDENTITY_ROTATION: [number, number, number, number] = [1, 0, 0, 0];
const IMMOBILE_INERTIA: [number, number, number] = [Infinity, Infinity, Infinity];

/**
 * Validate a manual body mass for `setMassProperties`.
 * Accepts `0` or `Infinity` (infinite translational mass / spin-only body,
 * stored internally as `Infinity` so `inverseMass === 0`) or a positive finite mass.
 */
export function readManualMass(mass: number): number {
  if (typeof mass !== 'number') throw new TypeError('mass must be a number');
  if (Number.isNaN(mass) || mass < 0) throw new RangeError('mass must be non-negative or Infinity');
  if (mass === 0 || mass === Infinity) return Infinity;
  if (!Number.isFinite(1 / mass)) throw new RangeError('mass is too small to invert');
  return mass;
}

function readSingularPolicy(singular?: SingularInertiaPolicy): SingularInertiaPolicy {
  if (singular === undefined) return 'pseudoinverse';
  if (singular !== 'pseudoinverse' && singular !== 'zero')
    throw new RangeError("singular must be 'pseudoinverse' or 'zero'");
  return singular;
}

function diagonalEntry(label: string, value: number): number {
  if (typeof value !== 'number') throw new TypeError(`${label} entries must be numbers`);
  if (Number.isNaN(value) || value < 0)
    throw new RangeError(`${label} entries must be non-negative or Infinity`);
  if (value === 0 || value === Infinity || !Number.isFinite(1 / value)) return Infinity;
  return value;
}

/**
 * Express a raw tensor given along the principal axes in body coordinates.
 * An infinite moment about a turned axis has no finite matrix form, so that
 * tensor is dropped.
 */
export function rawTensorInBody(
  tensor: readonly number[] | undefined,
  frame: readonly number[] | undefined
): readonly number[] | undefined {
  if (!tensor || !frame || (frame[1] === 0 && frame[2] === 0 && frame[3] === 0)) return tensor;
  if (!tensor.every(Number.isFinite)) return undefined;
  const out = new Array<number>(9);
  rotateTensor(out, quaternionToRotationMatrix(quaternionConjugate([...frame])).flat(), [
    ...tensor,
  ]);
  // Remove rotation roundoff from the mirrored entries.
  out[3] = out[1]!;
  out[6] = out[2]!;
  out[7] = out[5]!;
  return out;
}

/**
 * Validate and diagonalize a diagonal moment vector or full 3x3 symmetric PSD
 * inertia tensor (9 row-major entries in 3D).
 */
export function resolveInertia(
  world: World,
  input: NumericInput,
  singular?: SingularInertiaPolicy,
  requireMatrix = false
): ResolvedInertia {
  const policy = readSingularPolicy(singular);
  const label = requireMatrix ? 'inertiaTensor' : 'inertia';
  const raw = readNumberList(label, input);

  if (world.dims === 2) {
    if (requireMatrix) throw new RangeError('inertiaTensor requires a 3D world');
    if (raw.length !== 1) throw new TypeError(`inertia expects 1 value in 2D; got ${raw.length}`);
    const iz = diagonalEntry('inertia', raw[0] as number);
    return {
      inertia: [Infinity, Infinity, iz],
      rotation: [...IDENTITY_ROTATION],
      isMatrix: false,
    };
  }

  if (raw.length === 3 && !requireMatrix) {
    const r0 = raw[0] as number;
    const r1 = raw[1] as number;
    const r2 = raw[2] as number;
    const m0 = diagonalEntry('inertia', r0);
    const m1 = diagonalEntry('inertia', r1);
    const m2 = diagonalEntry('inertia', r2);
    const isSingular = !Number.isFinite(m0) || !Number.isFinite(m1) || !Number.isFinite(m2);
    const rawTensor = isSingular ? [r0, 0, 0, 0, r1, 0, 0, 0, r2] : undefined;
    if (policy === 'zero' && isSingular)
      return {
        inertia: [...IMMOBILE_INERTIA],
        rotation: [...IDENTITY_ROTATION],
        isMatrix: false,
        ...(rawTensor && { rawTensor }),
      };
    return {
      inertia: [m0, m1, m2],
      rotation: [...IDENTITY_ROTATION],
      isMatrix: false,
      ...(rawTensor && { rawTensor }),
    };
  }

  if (raw.length !== 9) {
    throw new TypeError(
      requireMatrix
        ? `inertiaTensor expects 9 row-major entries in 3D; got ${raw.length}`
        : `inertia expects 3 principal moments or 9 row-major tensor entries in 3D; got ${raw.length}`
    );
  }

  const tensor = new Array<number>(9);
  let maxAbs = 0;
  for (let i = 0; i < 9; i++) {
    const v = raw[i]!;
    if (typeof v !== 'number') throw new TypeError(`${label} entries must be numbers`);
    if (!Number.isFinite(v)) throw new RangeError(`${label} entries must be finite`);
    tensor[i] = v;
    const a = Math.abs(v);
    if (a > maxAbs) maxAbs = a;
  }

  if (maxAbs === 0) {
    return {
      inertia: [...IMMOBILE_INERTIA],
      rotation: [...IDENTITY_ROTATION],
      isMatrix: true,
      rawTensor: [...tensor],
    };
  }

  const symTol = 1e-6 * Math.max(1, maxAbs);
  let coupled = false;
  for (const [i, j] of [
    [0, 1],
    [0, 2],
    [1, 2],
  ] as const) {
    const a = tensor[3 * i + j]!;
    const b = tensor[3 * j + i]!;
    if (Math.abs(a - b) > symTol) throw new RangeError(`${label} must be symmetric`);
    const avg = 0.5 * (a + b);
    tensor[3 * i + j] = avg;
    tensor[3 * j + i] = avg;
    if (avg !== 0) coupled = true;
  }

  const negTol = -1e-9 * maxAbs;
  if (tensor[0]! < negTol || tensor[4]! < negTol || tensor[8]! < negTol)
    throw new RangeError(`${label} must be positive semidefinite`);

  const nullTol = 1e-12 * maxAbs;
  let eigen: number[];
  let rotation: [number, number, number, number] = [...IDENTITY_ROTATION];

  if (!coupled) {
    eigen = [tensor[0]!, tensor[4]!, tensor[8]!];
  } else {
    eigen = new Array<number>(3);
    const axes = new Array<number>(9);
    // Plain JS arrays avoid Bun 1.4.2 Float64Array NaN bug in MathTS eigSym3.
    eigSym3(eigen, axes, [...tensor]);
    if (!eigen.every(Number.isFinite) || !axes.every(Number.isFinite))
      throw new RangeError(`failed to diagonalize ${label}`);
    const q = quaternionNormalize(mat3ToQuat(new Array<number>(4), axes));
    if (!q.every(Number.isFinite)) throw new RangeError(`invalid principal axes for ${label}`);
    rotation = [q[0]!, q[1]!, q[2]!, q[3]!];
  }

  if (eigen.some((v) => v < negTol)) throw new RangeError(`${label} must be positive semidefinite`);

  const principal: [number, number, number] = [
    eigen[0]! <= nullTol || !Number.isFinite(1 / eigen[0]!) ? Infinity : eigen[0]!,
    eigen[1]! <= nullTol || !Number.isFinite(1 / eigen[1]!) ? Infinity : eigen[1]!,
    eigen[2]! <= nullTol || !Number.isFinite(1 / eigen[2]!) ? Infinity : eigen[2]!,
  ];

  if (
    policy === 'zero' &&
    (!Number.isFinite(principal[0]) ||
      !Number.isFinite(principal[1]) ||
      !Number.isFinite(principal[2]))
  ) {
    return {
      inertia: [...IMMOBILE_INERTIA],
      rotation: [...IDENTITY_ROTATION],
      isMatrix: true,
      rawTensor: [...tensor],
    };
  }

  if (
    !Number.isFinite(principal[0]) &&
    !Number.isFinite(principal[1]) &&
    !Number.isFinite(principal[2])
  ) {
    return {
      inertia: [...IMMOBILE_INERTIA],
      rotation: [...IDENTITY_ROTATION],
      isMatrix: true,
      rawTensor: [...tensor],
    };
  }

  return { inertia: principal, rotation, isMatrix: true, rawTensor: [...tensor] };
}
