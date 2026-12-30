/** Box's last mass-derived motion bounds, independent of live collision bounds. */
import type { BodyHandle, ColliderRecord, World } from '@danielsimonjr/physjs-core';
import { quaternionMultiply, quaternionRotate } from '@danielsimonjr/mathts-functions';
import type { BoxBodyFrame } from './box-mass';
import { directionToLocal, makePose, type Pose } from './collision/pose';
import { shapeProxy } from './collision/proxy';
import { sub } from './collision/vector';
import { getBodyType } from './world/bodies';

const F = Math.fround;
const product = (a: number, b: number) => F(F(a) * F(b));

// The threshold comparison is inclusive. Rounding only the final norm
// can change which side a vector one float from the threshold falls on.
function magnitude(v: readonly number[]) {
  let squared = 0;
  for (const x of v) squared = F(squared + product(x, x));
  return F(Math.sqrt(squared));
}
function arc(w: readonly number[], r: readonly number[]) {
  const x = Math.abs(w[0]!),
    y = Math.abs(w[1]!),
    z = Math.abs(w[2]!);
  return magnitude([
    F(product(y, r[2]!) + product(z, r[1]!)),
    F(product(z, r[0]!) + product(x, r[2]!)),
    F(product(x, r[1]!) + product(y, r[0]!)),
  ]);
}

/** Express the core relative to the mass centre in native body axes. */
function include(r: number[], c: ColliderRecord, frame?: BoxBodyFrame) {
  const offset = Array.from(c.offset ?? [0, 0, 0]);
  const rotation = Array.from(c.rotation ?? [1, 0, 0, 0]);
  const pose = frame
    ? makePose(
        quaternionRotate([...frame.rotation], offset),
        quaternionMultiply([...frame.rotation], rotation)
      )
    : makePose(offset, rotation);
  const p = shapeProxy(c.shape, pose);
  if (p.halfSpace) return;
  if (r.length === 1) {
    for (const v of p.planar ?? []) r[0] = Math.max(r[0]!, F(magnitude(v) + F(p.radius)));
    return;
  }
  for (let k = 0; k < 3; k++) {
    let value: number;
    // Box3D 0.1.0 subtracts the centre a second time for spheres and
    // takes a signed upper endpoint for capsules. These asymmetric rules
    // are confined to sleep and never shrink geometric or sweep bounds.
    if (c.shape.type === 'sphere') {
      value = Math.abs(F(F(F(p.center[k]!) + F(p.radius)) - F(frame?.center[k] ?? 0)));
    } else if (c.shape.type === 'capsule' && p.ends) {
      value = F(F(Math.max(p.ends[0][k]!, p.ends[1][k]!)) + F(p.radius));
    } else {
      const axis = [0, 0, 0];
      axis[k] = 1;
      const high = p.support(axis)[k]!;
      axis[k] = -1;
      const low = p.support(axis)[k]!;
      value = F(Math.max(high, -low) + p.radius);
    }
    r[k] = Math.max(r[k]!, value);
  }
}

export class BoxSleepMotion {
  private readonly bounds = new Map<BodyHandle, readonly number[]>();
  constructor(
    private readonly world: World,
    private readonly bodies: ReadonlyMap<bigint, BodyHandle>,
    private readonly frames: ReadonlyMap<BodyHandle, BoxBodyFrame>,
    initial?: ReadonlyMap<BodyHandle, readonly number[]>
  ) {
    if (initial === undefined) return;
    const invalid = () => new RangeError('invalid Box sleep extents');
    if (!(initial instanceof Map) || initial.size !== bodies.size) throw invalid();
    for (const b of bodies.values()) {
      const r = initial.get(b);
      if (
        !Array.isArray(r) ||
        r.length !== (world.dims === 2 ? 1 : 3) ||
        !Array.from(r).every((x) => Number.isFinite(x) && x >= 0 && Number.isFinite(F(x)))
      )
        throw invalid();
      this.bounds.set(b, [...r]);
    }
  }
  forget(body: BodyHandle) {
    this.bounds.delete(body);
  }
  /** Defer reconstruction until needed. A deferred shape edit must
   * preserve the pre-edit extent, even if both commands share a frame. */
  mass(body: BodyHandle, update: boolean) {
    if (update) this.forget(body);
    else if (!this.bounds.has(body)) this.refresh();
  }
  refresh() {
    if (this.bounds.size === this.bodies.size) return;
    const missing = new Map<BodyHandle, number[]>();
    for (const b of this.bodies.values()) {
      if (this.bounds.has(b)) continue;
      const r = this.world.dims === 2 ? [0] : [0, 0, 0];
      this.bounds.set(b, r);
      if (getBodyType(this.world, b) !== 'static') missing.set(b, r);
    }
    for (const c of this.world.colliders.byHandle.values()) {
      const r = missing.get(c.body);
      if (r && c.enabled !== false) include(r, c, this.frames.get(c.body));
    }
  }
  checkpoint() {
    this.refresh();
    return new Map([...this.bounds].map(([body, r]) => [body, r.slice()] as const));
  }
  /** A target command uses a componentwise angular scale in spatial
   * worlds. The subsequent sleep test uses a local motion arc. */
  target(b: BodyHandle, v: number[], omega: number[]) {
    this.refresh();
    const r = this.bounds.get(b)!;
    const spin =
      r.length === 1
        ? product(Math.abs(omega[0]!), r[0]!)
        : magnitude(omega.map((w, k) => product(w, r[k]!)));
    return F(magnitude(v) + spin);
  }
  speed(b: BodyHandle, start: Pose, end: Pose, v: number[], omega: number[], dt: number) {
    const r = this.bounds.get(b)!;
    const turn = quaternionMultiply([...end.rotation], [...start.inverse]);
    let spin: number, swept: number;
    if (r.length === 1) {
      spin = product(Math.abs(omega[0]!), r[0]!);
      swept = product(2 * Math.abs(turn[0]! * turn[3]!), r[0]!);
    } else {
      const frame = this.frames.get(b);
      const local = (vector: number[]) => {
        const w = directionToLocal(start, vector);
        return frame ? quaternionRotate([...frame.rotation], w) : w;
      };
      spin = arc(local(omega), r);
      swept = 2 * arc(local(turn.slice(1)), r);
    }
    const travel = F(magnitude(sub(end.position, start.position)) + swept);
    return Math.max(F(magnitude(v) + spin), product(0.5 * F(1 / dt), travel));
  }
}
