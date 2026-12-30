/** Affine, signed coordinate couplings. Resolve names before constructing solver rows. */
import { quaternionFromAxisAngle, quaternionMultiply } from '@danielsimonjr/mathts-functions';
import type { JointHandle, World } from '@danielsimonjr/physjs-core';
import { rejectUnknownKeys, requireRecord } from '../world/validate';
import type { ScenarioJoint } from '../scenario';

/** Signed affine relation between scalar coordinates. Defaults are k = 1 and b = 0. */
export interface JointMimic {
  readonly joint: string;
  readonly multiplier?: number;
  readonly offset?: number;
  /** Free travel on each side of the nominal relation in follower units. */
  readonly backlash?: number;
}

export type ResolvedMimic = JointMimic & { readonly multiplier: number; readonly offset: number };

interface Input {
  readonly id: string;
  readonly type: string;
  readonly mimic?: JointMimic;
  readonly limits?: ArrayLike<number>;
}

const fields = new Set(['joint', 'multiplier', 'offset', 'backlash']);
const scalar = (joint: Input) => ['hinge', 'revolute', 'prismatic'].includes(joint.type);

/** Reverse topological traversal intersects every descendant's travel interval
 * in the source coordinate. A forward pass then propagates a feasible home pose. */
export function mimicGraph(input: ReadonlyMap<string, Input>) {
  const edges = new Map<string, ResolvedMimic>();
  const bounds = new Map<string, { lo: number; hi: number }>();
  const names = new Set<string>();
  const register = (j: Input) => {
    if (!scalar(j)) throw new RangeError('mimic requires scalar joints');
    if (names.has(j.id)) return;
    names.add(j.id);
    bounds.set(j.id, { lo: j.limits?.[0] ?? -Infinity, hi: j.limits?.[1] ?? Infinity });
  };
  for (const { id, mimic } of input.values()) {
    if (mimic === undefined) continue;
    requireRecord('mimic', mimic);
    rejectUnknownKeys('mimic', mimic, fields);
    const { joint, multiplier = 1, offset = 0, backlash = 0 } = mimic;
    const source = input.get(joint);
    if (!source) throw new RangeError('unknown mimic joint ' + joint);
    if (!Number.isFinite(multiplier) || !Number.isFinite(offset))
      throw new RangeError('expected finite mimic parameters');
    if (!Number.isFinite(backlash) || backlash < 0)
      throw new RangeError('expected nonnegative finite mimic backlash');
    register(source);
    register(input.get(id)!);
    edges.set(id, { joint, multiplier, offset, ...(backlash > 0 && { backlash }) });
  }
  const order = new Set<string>();
  for (const id of names) {
    const path = new Set<string>();
    let next: string | undefined = id;
    while (next !== undefined && !order.has(next)) {
      if (path.has(next)) throw new RangeError('mimic joint cycle');
      path.add(next);
      next = edges.get(next)?.joint;
    }
    for (const name of [...path].reverse()) order.add(name);
  }
  for (const name of [...order].reverse()) {
    const edge = edges.get(name);
    if (!edge) continue;
    const { multiplier: k, offset, backlash = 0 } = edge;
    const { lo, hi } = bounds.get(name)!;
    const parent = bounds.get(edge.joint)!;
    if (k === 0) {
      if (offset < lo - backlash || offset > hi + backlash)
        throw new RangeError('incompatible constant mimic offset');
      continue;
    }
    // The nominal follower coordinate can lie just outside the feasible
    // interval when one flank of the clearance still overlaps that interval.
    const a = (lo - offset - backlash) / k,
      b = (hi - offset + backlash) / k;
    parent.lo = Math.max(parent.lo, Math.min(a, b));
    parent.hi = Math.min(parent.hi, Math.max(a, b));
  }
  const home = new Map<string, number>();
  for (const id of order) {
    const { lo, hi } = bounds.get(id)!;
    const edge = edges.get(id);
    const value = edge ? edge.multiplier * home.get(edge.joint)! + edge.offset : 0;
    const q = Math.min(hi, Math.max(lo, value));
    if (lo > hi || !Number.isFinite(q) || !Number.isFinite(value))
      throw new RangeError('incompatible mimic limits');
    home.set(id, q);
  }
  return { home, edges, bounds };
}

/** Bind forward references only after all joint handles are known. */
export function bindMimics(
  world: World,
  input: ReadonlyMap<string, ScenarioJoint>,
  handles: ReadonlyMap<string, JointHandle>,
  { home, edges }: ReturnType<typeof mimicGraph>
) {
  const records = world.joints.byHandle;
  for (const { id, initialAngle } of input.values()) {
    if (!home.has(id) && initialAngle === undefined) continue;
    const handle = handles.get(id)!;
    const joint = records.get(handle)!;
    const edge = edges.get(id);
    const rotary = joint.type === 'hinge' || joint.type === 'revolute';
    if (initialAngle !== undefined && (!rotary || !Number.isFinite(initialAngle)))
      throw new RangeError('initialAngle requires a finite hinge angle');
    if (rotary && joint.unwrappedAngle === undefined)
      throw new RangeError('mimic and initialAngle require continuousAngle on rotary joints');
    const angle = initialAngle ?? 0;
    const reference =
      angle === 0
        ? joint.reference
        : quaternionMultiply(quaternionFromAxisAngle([...joint.localAxisA], -angle), [
            ...joint.reference,
          ]);
    records.set(handle, {
      ...joint,
      ...(rotary && {
        unwrappedAngle: angle,
        reference: [reference[0]!, reference[1]!, reference[2]!, reference[3]!] as const,
      }),
      ...(edge && {
        mimic: {
          ...edge,
          joint: handles.get(edge.joint)!,
        },
      }),
    });
  }
}
