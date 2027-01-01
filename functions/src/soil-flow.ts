import { fields, scalar } from './continuum/common';
import type { Soil } from './soil';
import { integrateStrata } from './soil-layers';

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

/** Staged surface mixed-zone thickness and material volume fractions for one cell. */
export interface MixedCellStage {
  depth: number;
  weights: number[];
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

function readMixed(
  soil: Soil,
  staged: Map<number, MixedCellStage>,
  k: number,
  count: number
): MixedCellStage {
  let entry = staged.get(k);
  if (!entry) {
    const offset = k * count;
    const weights = new Array<number>(count);
    for (let m = 0; m < count; m++) weights[m] = soil.composition![offset + m]!;
    entry = { depth: soil.mixDepth![k]!, weights };
    staged.set(k, entry);
  }
  return entry;
}

/** Stage all elevation changes (and optional spoil composition transport) separately
 * from the plastic state. A failed force batch cannot leave an uncommitted berm on the grid. */
export function transportSoil(
  soil: Soil,
  updates: ReadonlyMap<number, { rut: number; pressure: number }>,
  options: BulldozingOptions,
  mixedStage?: Map<number, MixedCellStage>
): Map<number, number> {
  const { columns, cellSize } = soil.options;
  const { flowFactor, erosionAngle, iterations = 3, rings = 10 } = options;
  const heights = new Map<number, number>();
  if (flowFactor === 0) return heights;
  const mixing =
    mixedStage !== undefined && soil.composition !== undefined && soil.mixDepth !== undefined;
  const matCount = soil.materials.length;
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
    const spoil = mixing ? new Array<number>(matCount).fill(0) : undefined;
    for (const k of group) {
      const dr = Math.max(0, updates.get(k)!.rut - soil.rut[k]!);
      displaced += dr;
      if (mixing && dr > 0) {
        const src = readMixed(soil, mixedStage, k, matCount);
        for (let m = 0; m < matCount; m++) spoil![m]! += dr * src.weights[m]!;
      }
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
    for (const k of rim) {
      heights.set(
        k,
        scalar('raised soil level', (heights.get(k) ?? soil.rest[k]!) + raise, 'finite')
      );
      if (mixing && raise > 0 && displaced > 0) {
        const dst = readMixed(soil, mixedStage, k, matCount);
        const hAvail = Math.max(0, dst.depth - soil.rut[k]!);
        const total = hAvail + raise;
        for (let m = 0; m < matCount; m++) {
          const incoming = raise * (spoil![m]! / displaced);
          dst.weights[m] = (hAvail * dst.weights[m]! + incoming) / total;
        }
        dst.depth += raise;
      }
    }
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
  const matDelta = mixing ? new Map<number, number[]>() : undefined;
  for (let i = 0; i < iterations; i++) {
    delta.clear();
    matDelta?.clear();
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
        if (mixing) {
          const donor = flow > 0 ? k : j;
          const receiver = flow > 0 ? j : k;
          const amount = Math.abs(flow);
          const src = readMixed(soil, mixedStage, donor, matCount);
          let dOut = matDelta!.get(donor);
          if (!dOut) {
            dOut = new Array<number>(matCount).fill(0);
            matDelta!.set(donor, dOut);
          }
          let dIn = matDelta!.get(receiver);
          if (!dIn) {
            dIn = new Array<number>(matCount).fill(0);
            matDelta!.set(receiver, dIn);
          }
          for (let m = 0; m < matCount; m++) {
            const qm = amount * src.weights[m]!;
            dOut[m]! -= qm;
            dIn[m]! += qm;
          }
        }
      });
    }
    if (!delta.size) break;
    for (const [k, d] of delta) {
      heights.set(k, scalar('eroded soil level', heights.get(k)! + d, 'finite'));
      if (mixing) {
        const entry = readMixed(soil, mixedStage, k, matCount);
        const dm = matDelta!.get(k)!;
        const prevAvail = Math.max(0, entry.depth - soil.rut[k]!);
        let nextAvail = prevAvail + d;
        const vols = new Array<number>(matCount);
        if (nextAvail < 0) {
          // Eroded slightly past active mixed zone: entrain undisturbed substrate below.
          const deficit = -nextAvail;
          const entrained = integrateStrata(
            soil.options,
            k,
            entry.depth,
            entry.depth + deficit,
            matCount
          );
          for (let m = 0; m < matCount; m++)
            vols[m] = Math.max(0, prevAvail * entry.weights[m]! + dm[m]! + entrained[m]!);
          nextAvail = vols.reduce((s, x) => s + x, 0);
          entry.depth = soil.rut[k]! + nextAvail;
        } else {
          for (let m = 0; m < matCount; m++)
            vols[m] = Math.max(0, prevAvail * entry.weights[m]! + dm[m]!);
          entry.depth += d;
        }
        const sum = vols.reduce((s, x) => s + x, 0);
        if (sum > 0) {
          for (let m = 0; m < matCount; m++) entry.weights[m] = vols[m]! / sum;
        }
      }
    }
  }
  return heights;
}
