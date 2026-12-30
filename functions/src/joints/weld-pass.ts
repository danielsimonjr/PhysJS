import { takesImpulse } from '../dynamics/partition';
import { applyImpulse, rowSpeed, type JointResponse, type Row } from '../dynamics/solver';

/** Private replay state. A trial step may read the cache but cannot commit it. */
export const weldPass = Symbol('Box weld pass');
export interface WeldResponse extends JointResponse {
  readonly [weldPass]?: {
    readonly previous?: readonly number[];
    readonly remember?: (impulses: number[]) => void;
  };
}

// Both reference versions reserve three colours for static endpoints and the
// last slot for overflow. A 32-bit mask holds the full set.
const colours = 24,
  overflow = colours - 1,
  dynamicLimit = overflow - 3;

// Weld rows always use world coordinate axes. Spring construction can
// omit immovable directions, including planar Z and out-of-plane rotations.
// Keep a stable six-component wrench independent of the active row count.
export function weldComponent(row: Row) {
  const axis = row.linear.indexOf(1);
  return axis >= 0 ? axis : 3 + row.angularB.indexOf(1);
}

interface Block {
  rows: Row[];
  carry: NonNullable<WeldResponse[typeof weldPass]>;
  gain: number;
  moved: (() => Row[]) | undefined;
}

/** Rebuild independent weld batches. Moving pairs take the lowest free
 * colour, anchored pairs the highest. Overflow retains insertion order. */
export class WeldPass {
  private readonly blocks = new Map<number, Block[]>();
  private readonly occupied = new Map<number, number>();
  add(rows: Row[], carry: Block['carry'], gain: number, moved?: () => Row[]) {
    if (!rows.length) return;
    const { a, b } = rows[0]!;
    const slots = [a, b].filter(takesImpulse).map((body) => body.slot);
    const taken = slots.reduce((mask, s) => mask | (this.occupied.get(s) ?? 0), 0);
    const dynamic = slots.length === 2;
    let color = overflow;
    for (
      let i = dynamic ? 0 : overflow - 1;
      dynamic ? i < dynamicLimit : i > 0;
      i += dynamic ? 1 : -1
    ) {
      if (taken & (1 << i)) continue;
      color = i;
      break;
    }
    for (const slot of slots)
      this.occupied.set(slot, (this.occupied.get(slot) ?? 0) | (1 << color));
    const list = this.blocks.get(color) ?? [];
    list.push({ rows, carry, gain, moved });
    this.blocks.set(color, list);
  }
  compress() {
    for (let i = 0; i < colours; i++) {
      for (const { rows, carry } of this.blocks.get(i) ?? []) {
        if (!carry.previous) continue;
        for (const row of rows) {
          if (!row.mass) continue;
          row.impulse = carry.previous[weldComponent(row)]!;
          applyImpulse(row, row.impulse);
        }
      }
    }
    for (let i = 0; i < colours; i++) {
      for (const { rows, gain } of this.blocks.get(i) ?? []) {
        for (const row of rows) {
          // The rigid axes use the base frequency during compression. Explicit
          // weld springs have their own implicit diagonal and target.
          const speed = rowSpeed(row);
          const delta =
            row.softness === undefined
              ? (gain * row.mass * (row.target - speed) - row.impulse) / (1 + gain)
              : row.mass * (row.target - speed - row.softness * row.impulse);
          applyImpulse(row, delta);
          row.impulse += delta;
        }
      }
    }
  }
  relax() {
    for (let i = 0; i < colours; i++) {
      for (const { rows, carry, moved } of this.blocks.get(i) ?? []) {
        // Leave row.impulse at the biased value for this step's thresholds.
        // Only the relaxed impulse is reusable at the next step.
        const impulses = [0, 0, 0, 0, 0, 0];
        for (const row of rows) impulses[weldComponent(row)] = row.impulse;
        // Fresh spring targets use integrated separation. Rebuild the
        // changed Jacobians so their mass and velocity responses agree.
        for (const row of moved?.() ?? rows) {
          const axis = weldComponent(row);
          const delta =
            row.softness === undefined
              ? -row.mass * rowSpeed(row)
              : row.mass * (row.target - rowSpeed(row) - row.softness * impulses[axis]!);
          applyImpulse(row, delta);
          impulses[axis] = impulses[axis]! + delta;
        }
        carry.remember?.(impulses);
      }
    }
  }
}
