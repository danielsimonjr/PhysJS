import type { SoftBody } from './soft-body';

// Keep particle history separate from stress, which may relax, and local
// element numbering, which changes when fragments acquire separate owners.
const history = new WeakMap<SoftBody, Set<number>>();

export function softDamage(s: SoftBody) {
  return history.get(s) as ReadonlySet<number> | undefined;
}
export function restoreSoftDamage(s: SoftBody, indices: readonly number[]) {
  if (!Array.isArray(indices) || indices.length > s.particles.length)
    throw new RangeError('invalid soft damage history');
  const damage = new Set<number>();
  for (const i of indices) {
    if (!Number.isSafeInteger(i) || i < 0 || i >= s.particles.length || damage.has(i))
      throw new RangeError('invalid damaged particle');
    damage.add(i);
  }
  if (damage.size) history.set(s, damage);
  else history.delete(s);
}
export function tearDamage(
  s: SoftBody,
  seed: readonly number[],
  copies: readonly (readonly [number, number])[] = []
) {
  const damage = history.get(s) ?? new Set<number>();
  for (const i of seed) damage.add(i);
  for (const [source, copy] of copies) if (damage.has(source)) damage.add(copy);
  if (damage.size) history.set(s, damage);
}
