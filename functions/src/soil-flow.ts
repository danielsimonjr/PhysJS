import { fields, scalar } from './continuum/common';
import type { Soil } from './soil';

/** Settings for the flow of displaced soil. */
export interface BulldozingOptions {
  /** Deposited volume per unit of plastic compaction. May exceed one for loose spoil. */
  readonly flowFactor: number;
  /** Angle of repose in radians. */
  readonly erosionAngle: number;
  /** Number of conservative slope relaxation sweeps, default 3. */
  readonly iterations?: number;
  /** Number of additional rings beyond the perimeter, default 10. */
  readonly rings?: number;
}

/** Check and resolve the soil flow controls. */
export function checkFlow(input: BulldozingOptions): BulldozingOptions {
  fields('bulldozing', input, ['flowFactor', 'erosionAngle', 'iterations', 'rings']);
  scalar('flowFactor', input.flowFactor, 'nonNegative');
  if (scalar('erosionAngle', input.erosionAngle, 'nonNegative') >= Math.PI / 2)
    throw new RangeError('erosion angle must be below π/2');
  for (const key of ['iterations', 'rings'] as const) {
    const n = input[key];
    if (n !== undefined && (!Number.isSafeInteger(n) || n < 0))
      throw new RangeError('invalid bulldozing ' + key);
  }
  return Object.freeze({ ...input });
}

/** Stage all elevation changes separately from the plastic state. A failed force
 * batch cannot leave an uncommitted berm on the grid. */
export function transportSoil(
  soil: Soil,
  updates: ReadonlyMap<number, { rut: number; pressure: number }>,
  options: BulldozingOptions
): Map<number, number> {
  const { columns, cellSize } = soil.options;
  const { flowFactor, erosionAngle, iterations = 3, rings = 10 } = options;
  const heights = new Map<number, number>();
  if (flowFactor === 0) return heights;
  const neighbors = (k: number, visit: (j: number) => void) => {
    if (k % columns > 0) visit(k - 1);
    if (k % columns < columns - 1) visit(k + 1);
    if (k >= columns) visit(k - columns);
    if (k + columns < soil.rest.length) visit(k + columns);
  };
  const visited = new Set<number>();
  for (const [start, load] of updates) {
    if (visited.has(start) || load.pressure <= 0) continue;
    const group = [start],
      rim = new Set<number>();
    visited.add(start);
    let displaced = 0;
    for (const k of group) {
      displaced += Math.max(0, updates.get(k)!.rut - soil.rut[k]!);
      neighbors(k, (j) => {
        if (!updates.has(j)) rim.add(j);
        else if (!visited.has(j) && updates.get(j)!.pressure > 0) {
          visited.add(j);
          group.push(j);
        }
      });
    }
    // A fully covered finite bed has no free columns to receive material.
    if (!rim.size) continue;
    const raise = flowFactor * (displaced / rim.size);
    for (const k of rim)
      heights.set(
        k,
        scalar('raised soil level', (heights.get(k) ?? soil.rest[k]!) + raise, 'finite')
      );
  }
  if (!iterations || !heights.size) return heights;
  let frontier = [...heights.keys()];
  for (let level = 0; level < rings && frontier.length; level++) {
    const next: number[] = [];
    for (const k of frontier)
      neighbors(k, (j) => {
        if (heights.has(j) || updates.has(j)) return;
        heights.set(j, soil.rest[j]!);
        next.push(j);
      });
    frontier = next;
  }
  // Exchange excess height across each free edge once per pass. Simultaneous
  // equal and opposite changes conserve volume and preserve mirror symmetry.
  const threshold = cellSize * Math.tan(erosionAngle);
  const delta = new Map<number, number>();
  for (let i = 0; i < iterations; i++) {
    delta.clear();
    for (const [k, base] of heights) {
      const level = base - soil.rut[k]!;
      neighbors(k, (j) => {
        if (j <= k || !heights.has(j)) return;
        const difference = level - (heights.get(j)! - soil.rut[j]!);
        if (Math.abs(difference) <= threshold) return;
        // Two directed 1/8 transfers remove 1 - (3/4)^2 of a pair’s excess slope.
        const flow = Math.sign(difference) * (Math.abs(difference) - threshold) * (7 / 32);
        delta.set(k, (delta.get(k) ?? 0) - flow);
        delta.set(j, (delta.get(j) ?? 0) + flow);
      });
    }
    if (!delta.size) break;
    for (const [k, d] of delta)
      heights.set(k, scalar('eroded soil level', heights.get(k)! + d, 'finite'));
  }
  return heights;
}
