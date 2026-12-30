/** Low-rank inverse Broyden update on one time step's rigid / shell interface.
 * Each secant is in metres. The angular components are scaled by the bead radius.
 * An identity initial inverse corresponds to prescribing the last rigid motion.
 */
export function interfaceIteration(initial: number[]) {
  const terms: { direction: number[]; image: number[] }[] = [];
  let current = initial,
    previous: { x: number[]; error: number[] } | undefined;
  function apply(d: number[]) {
    const out = d.slice();
    for (const { direction, image } of terms) {
      const projection = direction.reduce((s, v, i) => s + v * d[i]!, 0);
      for (let i = 0; i < d.length; i++) out[i]! += projection * image[i]!;
    }
    return out;
  }
  return {
    get motion() {
      return current;
    },
    advance(error: number[]) {
      if (previous) {
        const { x, error: last } = previous;
        const change = error.map((r, i) => r - last[i]!);
        const norm = Math.hypot(...change);
        if (norm > 0) {
          const old = apply(change);
          // r = rigid(x) − x. Enforce B Δr = −Δx with a rank-one update.
          terms.push({
            direction: change.map((v) => v / norm),
            image: old.map((v, i) => (x[i]! - current[i]! - v) / norm),
          });
        }
      }
      previous = { x: current, error };
      const correction = apply(error);
      current = current.map((v, i) => v + correction[i]!);
      if (!current.every(Number.isFinite)) throw new RangeError('non-finite spindle update');
    },
  };
}
