import type { SoftBody } from './soft-body';
import { fields } from './common';
import { validateMesh } from './soft-cell-split';
import { strandSides } from './soft-rope-split';

/** Limits for material-preserving tears of open strands. */
export interface SoftRopeFractureOptions {
  readonly minPiece?: number;
  /** Most highly stressed edges first. Loads over twice threshold bypass the limit. */
  readonly maxTearsPerStep?: number;
}

/** Mark structural strand edges or solid cells for the next accepted soft step. */
export interface SoftTearRequest extends SoftRopeFractureOptions {
  readonly edges?: readonly number[];
  readonly cells?: readonly number[];
}

const pending = new WeakMap<SoftBody, SoftTearRequest>();

export function ropeLimits(o: SoftRopeFractureOptions) {
  const minPiece = o.minPiece === undefined ? 3 : o.minPiece;
  const maxTearsPerStep =
    o.maxTearsPerStep === undefined ? Number.MAX_SAFE_INTEGER : o.maxTearsPerStep;
  if (
    !Number.isSafeInteger(minPiece) ||
    minPiece < 1 ||
    !Number.isSafeInteger(maxTearsPerStep) ||
    maxTearsPerStep < 0
  )
    throw new RangeError('invalid fracture limits');
  return { minPiece, maxTearsPerStep };
}

export function checkPending(s: SoftBody, r: SoftTearRequest) {
  fields('pending tears', r, ['edges', 'cells', 'minPiece', 'maxTearsPerStep']);
  ropeLimits(r);
  if (r.edges !== undefined) {
    if (!Array.isArray(r.edges) || !r.edges.length || r.cells !== undefined)
      throw new RangeError('expected only strand edges');
    for (const i of r.edges) strandSides(s, i);
  } else {
    if (!Array.isArray(r.cells) || !r.cells.length || r.maxTearsPerStep !== undefined)
      throw new RangeError('expected cell indices without an edge limit');
    validateMesh(s);
    for (const i of r.cells)
      if (!Number.isSafeInteger(i) || !s.cells[i]) throw new RangeError('invalid requested cell');
  }
}

/** Replace a body's next-step requests. Pass null to cancel them. */
export function setPendingSoftTears(s: SoftBody, request: SoftTearRequest | null) {
  if (request === null) {
    pending.delete(s);
    return;
  }
  checkPending(s, request);
  const key = request.edges ? 'edges' : 'cells';
  const indices = [...new Set(request[key]!)].sort((a, b) => a - b);
  pending.set(s, {
    [key]: indices,
    ...(request.minPiece !== undefined && { minPiece: request.minPiece }),
    ...(request.maxTearsPerStep !== undefined && { maxTearsPerStep: request.maxTearsPerStep }),
  });
}

/** Read a copy. Null means no requests are pending. */
export function getPendingSoftTears(s: SoftBody): SoftTearRequest | null {
  const r = pending.get(s);
  return r ? structuredClone(r) : null;
}
