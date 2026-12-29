import type { ColliderRecord } from '@danielsimonjr/physjs-core';

/** Sensors test actual overlaps even when the other collider has a skin. */
export function pairSkin(a: ColliderRecord, b: ColliderRecord) {
  return a.sensor || b.sensor ? 0 : (a.contactSkin ?? 0) + (b.contactSkin ?? 0);
}

/** Allow for roundoff when subtracting the stand-off from the geometric gap.
 * Preserve the original zero-skin comparisons exactly. */
export const skinRoundoff = (skin: number) =>
  skin === 0 ? 0 : 8 * Number.EPSILON * Math.max(1, skin);

/** Per-shape padding for contact broadphases. Scene queries keep geometric bounds. */
export function contactPadding(c: ColliderRecord) {
  const skin = c.sensor ? 0 : (c.contactSkin ?? 0);
  return skin + skinRoundoff(skin);
}
