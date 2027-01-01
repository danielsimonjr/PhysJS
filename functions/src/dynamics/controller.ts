import { COLLISION_DEFAULTS } from '@danielsimonjr/physjs-core';
import type {
  World,
  ShapeDescriptor,
  NumericInput,
  BodyHandle,
  RayHit,
} from '@danielsimonjr/physjs-core';
import { readWorldVector } from '../world/planar';
import {
  shapeCast,
  characterContacts,
  characterContactPatches,
  raycast,
  visitShapeHits,
  type CastOptions,
  type ShapeHit,
  type ShapeCastHit,
} from '../collision/queries';
import { add, dot, sub, scale, unit, length, cross } from '../collision/vector';
import { applyImpulse, velocityAtPoint } from './actions';
import { PendingLoads, requireEnabledChassis } from './pending-loads';
import { bodyPose, directionToLocal, directionToWorld, pointToWorld } from '../collision/pose';
import { getKinematicMotion } from '../world/targets';
import { getBodyType, getMass } from '../world/bodies';
import { requireSlot, activeCollider } from '../world/handles';
import { worldInverseInertia } from './sample';

/** Step climbing controls for a character. */
export interface CharacterAutostep {
  /** Maximum rise and minimum unobstructed tread depth, in metres. */
  readonly maxHeight: number;
  readonly minWidth: number;
  /** Permit a movable obstacle to serve as a stair. Defaults to false. */
  readonly includeDynamicBodies?: boolean;
}

/** Settings for character motion and obstacle handling. */
export interface CharacterOptions extends Omit<CastOptions, 'pivot' | 'angularDisplacement'> {
  readonly autostep?: CharacterAutostep;
  /** Seconds of kinematic point velocity to transfer after a blocking hit. Default zero. */
  readonly platformDt?: number;
  /** Carry a standing or horizontally moving character on a supporting kinematic platform when `platformDt > 0`, and suppress inward pull on descending platforms. Default false (preserves Rapier 0.21 blocking-hit-only behavior). */
  readonly carryStanding?: boolean;
  /** Extra distance beyond skin used for support, without snapping the character. Default zero. */
  readonly groundPrediction?: number;
  /** Total correction budget in metres for a stationary overlapping character. Default zero. */
  readonly maxRecovery?: number;
  readonly maxSlides?: number;
  /** Steepest walkable slope from horizontal, radians. */
  readonly maxSlope?: number;
  /** Minimum slope in radians where a downward input induces sliding. Default zero. */
  readonly minSlideSlope?: number;
  /** Separate the next slide from the surface by this many metres. Defaults to zero. */
  readonly normalNudge?: number;
  /** Continue sliding after contact. False stops at the first blocking hit. */
  readonly slide?: boolean;
  /** Maximum downward search distance after moving. */
  readonly snapToGround?: number;
  readonly up?: NumericInput;
}

/** Result of a character movement query. */
export interface CharacterMove {
  readonly position: number[];
  readonly translation: number[];
  readonly grounded: boolean;
  readonly hits: ShapeHit[];
}

/** Contact detected during character motion. */
export interface CharacterHit extends ShapeCastHit {
  /** Displacement of this segment up to impact. */
  readonly applied: number[];
  /** Displacement left on this segment, before projection. */
  readonly remaining: number[];
}

/** Proposed character displacement before the move commits. */
export interface CharacterProposal extends CharacterMove {
  /** An upward-facing surface supports the character, even if too steep to climb. */
  readonly supported: boolean;
  readonly hits: CharacterHit[];
}

/** Inward motion below this fraction is rounding. The sweep blocks motion above 1e-9. */
const SLIDE_PLANE_TOL = 1e-10;
const FLAT_NORMAL_EPS = 1e-5;
const GRAZE_SIN_MAX = 0.01;
const GRAZE_NORMAL_TOL = 1e-4;

interface SlidePlane {
  readonly normal: number[];
  readonly anchor: number[];
  readonly collider: ShapeHit['collider'];
  /** Horizontal normal of a face above `maxSlope`. It blocks the push when the motion would climb. */
  readonly wall?: number[] | undefined;
  /** Uphill direction of a gentle slope that holds the character by `minSlideSlope`. */
  readonly uphill?: number[] | undefined;
}

interface GrazingLift {
  readonly normal: readonly number[];
  readonly point: readonly number[];
  readonly projected: readonly number[];
  readonly lift: number;
}

/** Project onto the active planes, then apply the slope rules of every plane to the result. */
function slideOnPlanes(
  rest: number[],
  planes: readonly SlidePlane[],
  up: readonly number[],
  dims: number
): number[] {
  const walls = planes.flatMap((pl) => (pl.wall ? [{ ...pl, normal: pl.wall }] : []));
  let push = rest;
  let active = planes;
  let motion = projectOntoPlanes(push, active, dims);
  const climbs = () => dot(motion, up) > COLLISION_DEFAULTS.tolerance;
  let blocked = false,
    held = false;
  // Each rule only adds constraints, so each needs to start at most once.
  for (let pass = 0; pass < 2; pass++) {
    if (!blocked && walls.length && climbs()) {
      blocked = true;
      // Remove the push into the steep faces first, so that a downward part still slides.
      push = projectOntoPlanes(push, walls, dims);
      motion = projectOntoPlanes(push, active, dims);
      if (!climbs()) continue;
      active = [...active, ...walls];
    } else if (!held && dot(motion, up) < -1e-7 && planes.some((pl) => pl.uphill)) {
      held = true;
      active = [
        ...active,
        ...planes.flatMap((pl) => (pl.uphill ? [{ ...pl, normal: pl.uphill }] : [])),
        // Another plane can push the held motion off the slope. It must not rise.
        { ...planes[0]!, normal: scale(up, -1) },
      ];
    } else break;
    motion = projectOntoPlanes(push, active, dims);
  }
  return motion;
}

/** Exact Euclidean projection of `rest` onto the convex cone { v : v . n_k >= 0 }. */
function projectOntoPlanes(rest: number[], planes: readonly SlidePlane[], dims: number): number[] {
  const feasible = (v: number[]) => {
    const tol = SLIDE_PLANE_TOL * Math.max(1, length(v));
    for (const pl of planes) {
      if (dot(v, pl.normal) < -tol) return false;
    }
    return true;
  };
  if (feasible(rest)) return rest;
  let best = [0, 0, 0];
  let bestSq = 0;
  const consider = (v: number[]) => {
    if (!feasible(v)) return;
    const sq = dot(v, v);
    if (sq > bestSq) {
      best = v;
      bestSq = sq;
    }
  };
  for (let i = 0; i < planes.length; i++) {
    const ni = planes[i]!.normal;
    consider(sub(rest, scale(ni, dot(rest, ni))));
  }
  if (dims === 3) {
    for (let i = 0; i < planes.length; i++) {
      const ni = planes[i]!.normal;
      for (let j = i + 1; j < planes.length; j++) {
        // Nearly opposite walls still leave the corridor direction free.
        const dir = unit(cross(ni, planes[j]!.normal), 1e-9);
        if (dir) consider(scale(dir, dot(rest, dir)));
      }
    }
  }
  return best;
}

/** Outward bisector nudge strictly clearing every active plane, or undefined on opposing walls. */
function creaseNudge(planes: readonly SlidePlane[], nudge: number): number[] | undefined {
  let sum = [0, 0, 0];
  for (const pl of planes) sum = add(sum, pl.normal);
  const dir = unit(sum, 1e-6);
  if (!dir) return undefined;
  for (const pl of planes) {
    if (dot(dir, pl.normal) <= 1e-3) return undefined;
  }
  return scale(dir, nudge);
}

/** Sort the contacts of a non-box mover closest-first with a rotation-invariant local tangent
 * tie-breaker. This includes contacts on a local axis of the obstacle, because the manifold order
 * of such a face changes with its world orientation. */
function orderObliqueContacts(
  world: World,
  body: BodyHandle,
  normal: readonly number[],
  contacts: readonly { point: number[]; gap: number }[]
): { point: number[]; gap: number }[] {
  if (contacts.length <= 1) return contacts.slice();
  const pose = bodyPose(world, body);
  const localNormal = directionToLocal(pose, normal);
  let t1: number[];
  let t2: number[];
  if (world.dims === 2) {
    t1 = [-localNormal[1]!, localNormal[0]!, 0];
    t2 = [0, 0, 1];
  } else {
    const ref = Math.abs(localNormal[0]!) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    t1 = unit(cross(localNormal, ref)) ?? [1, 0, 0];
    t2 = cross(localNormal, t1);
  }
  const rank = (point: number[]) => {
    const d = directionToLocal(pose, sub(world.dims === 2 ? [...point, 0] : point, pose.position));
    if (world.dims === 2) return dot(d, t1);
    const a = Math.atan2(dot(d, t2), dot(d, t1));
    // Rounding must not move a contact on the first tangent to the end of the turn.
    return a < -1e-9 ? a + 2 * Math.PI : a;
  };
  // Equal keys, not pairwise tolerances, keep the order transitive.
  return contacts
    .map((contact) => ({
      contact,
      level: Math.round(contact.gap / 1e-7),
      angle: rank(contact.point),
    }))
    .sort((u, v) => u.level - v.level || u.angle - v.angle)
    .map(({ contact }) => contact);
}

/** Sweep and slide a convex character. Returns a proposal without mutating the world. */
export function moveCharacter(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  displacement: NumericInput,
  options: CharacterOptions = {}
): CharacterProposal {
  return proposeCharacter(world, shape, position, displacement, options);
}

function proposeCharacter(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  displacement: NumericInput,
  options: CharacterOptions,
  onHit?: (at: number[], normal: readonly number[], remaining: number[]) => void
): CharacterProposal {
  const start = readWorldVector(world, 'position', position);
  let delta = readWorldVector(world, 'displacement', displacement);
  const up = options.up ? unit(readWorldVector(world, 'up', options.up)) : [0, 1, 0];
  const stairs = options.autostep;
  if (
    stairs &&
    (![stairs.maxHeight, stairs.minWidth].every((x) => x > 0 && Number.isFinite(x)) ||
      (stairs.includeDynamicBodies !== undefined &&
        typeof stairs.includeDynamicBodies !== 'boolean'))
  )
    throw new RangeError('invalid autostep options');
  const limit = options.maxSlides ?? 5,
    slope = options.maxSlope ?? Math.PI / 4,
    slideSlope = options.minSlideSlope ?? 0,
    nudge = options.normalNudge ?? 0,
    snap = options.snapToGround ?? 0,
    platformDt = options.platformDt ?? 0,
    prediction = options.groundPrediction ?? 0,
    recovery = options.maxRecovery ?? 0;
  if (
    !up ||
    ![platformDt, prediction, recovery].every((x) => Number.isFinite(x) && x >= 0) ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 64 ||
    !(snap >= 0 && Number.isFinite(snap)) ||
    !(Number.isFinite(nudge) && nudge >= 0) ||
    !(Number.isFinite(slideSlope) && slideSlope >= 0 && slideSlope <= Math.PI / 2) ||
    (options.slide !== undefined && typeof options.slide !== 'boolean') ||
    (options.carryStanding !== undefined && typeof options.carryStanding !== 'boolean') ||
    !(Number.isFinite(slope) && slope >= 0 && slope <= Math.PI / 2)
  )
    throw new RangeError('invalid character options');
  const cast = { excludeSensors: true, ...options, skin: options.skin ?? 0.001, slide: true };
  const trim = (v: number[]) => v.slice(0, world.dims);
  const hits: CharacterHit[] = [];
  function record(hit: ShapeCastHit, travel: number[]) {
    const applied = scale(travel, hit.fraction);
    const remaining = scale(travel, 1 - hit.fraction);
    hits.push({ ...hit, applied: trim(applied), remaining: trim(remaining) });
    return { applied, remaining };
  }
  let p = start,
    grounded = false,
    supported = false;
  // Outward nudges, each with the number of hits before it. A later hit on a face
  // brings the shape back to the skin and clears the earlier separation from that face.
  const nudges: { after: number; shift: number[] }[] = [];
  let firstHit = 0;
  const nudgeClearance = (from: number, normal: readonly number[]) =>
    nudges.reduce((sum, n) => (n.after > from ? sum + Math.max(0, dot(n.shift, normal)) : sum), 0);
  let grazingProbe = 0;
  const grazingLifts: GrazingLift[] = [];
  const jumping = dot(delta, up) > 0;
  const walkable = Math.cos(slope);
  // Allow for normal noise as an angle. A fixed cosine margin is a large angle near zero slope.
  const walkableLimit = Math.cos(Math.min(Math.PI / 2, slope + FLAT_NORMAL_EPS));
  const isGround = (alignment: number) =>
    alignment > COLLISION_DEFAULTS.tolerance && alignment >= walkableLimit;
  const probe = (origin: number[], direction: number[]) =>
    shapeCast(world, shape, trim(origin), trim(direction), cast);
  const blocksSteepClimb = (alignment: number) =>
    !jumping && alignment > 0 && alignment < walkableLimit;
  const slideLimit = Math.cos(slideSlope);
  const canHoldOnSlope = (alignment: number, horizontal: number[]) =>
    slideSlope > 0 && alignment > slideLimit && length(horizontal) > FLAT_NORMAL_EPS;

  const probeSlide = (origin: number[], direction: number[]) => {
    if (options.slide === false || ((jumping || slope === Math.PI / 2) && slideSlope === 0))
      return probe(origin, direction);
    const tolerance = COLLISION_DEFAULTS.tolerance / Math.max(1, length(direction));
    const candidates: ShapeCastHit[] = [];
    let fraction = 1;
    visitShapeHits(
      world,
      shape,
      trim(origin),
      trim(direction),
      (hit) => {
        candidates.push(hit);
        fraction = Math.min(fraction, hit.fraction);
        return Math.min(1, fraction + tolerance);
      },
      cast
    );
    if (candidates.length < 2) return candidates[0];
    candidates.sort((a, b) => a.fraction - b.fraction || a.collider - b.collider);
    const first = candidates[0]!;
    // A slide can separate from another touching face before the next sweep.
    // Choose a slope face from the tied hits before projecting the motion.
    const preferred = candidates
      .filter((hit) => {
        if (hit.fraction - first.fraction > tolerance) return false;
        const alignment = dot(up, hit.normal);
        const horizontal = sub(hit.normal, scale(up, alignment));
        return (
          blocksSteepClimb(alignment) ||
          (canHoldOnSlope(alignment, horizontal) && dot(direction, horizontal) <= 0)
        );
      })
      .sort(
        (a, b) =>
          a.normal[0] - b.normal[0] || a.normal[1] - b.normal[1] || a.normal[2] - b.normal[2]
      )[0];
    return preferred ? { ...preferred, fraction: first.fraction, distance: first.distance } : first;
  };

  const supports = (gap: number) => characterContacts(world, shape, trim(p), cast, gap);
  if (recovery && length(delta) <= 1e-5) {
    // Re-query after each projection. Two close faces can oppose each other,
    // so cap the accumulated correction as well as the number of passes.
    let budget = recovery;
    for (let pass = 0; pass < 4 && budget > 0; pass++) {
      const hit = supports(0)
        .filter((s) => s.gap < -1e-5)
        .sort((a, b) => a.gap - b.gap)[0];
      if (!hit) break;
      const distance = Math.min(budget, cast.skin - hit.gap);
      p = add(p, scale(hit.normal, distance));
      budget -= distance;
    }
  }
  const carried = [0, 0, 0];
  function carry(standingOnly = false, preventInward = false) {
    const margin = cast.skin + prediction + COLLISION_DEFAULTS.tolerance;
    const requested = delta;
    // The caller and the slide planes keep the old vector.
    delta = delta.slice();
    const patches = characterContactPatches(world, shape, trim(p), cast, margin);
    for (const { body, normal, contacts } of patches) {
      const type = getBodyType(world, body);
      if (type !== 'kinematic-position' && type !== 'kinematic-velocity') continue;
      if (
        standingOnly &&
        (dot(up!, normal) >= -COLLISION_DEFAULTS.tolerance ||
          dot(requested, normal) > COLLISION_DEFAULTS.tolerance)
      )
        continue;
      const active = contacts.filter((c) => c.gap <= margin);
      if (!active.length) continue;
      const travel = (point: number[]) => {
        const v =
          type === 'kinematic-position'
            ? getKinematicMotion(world, body, point).pointVelocity!
            : velocityAtPoint(world, body, point);
        return scale(world.dims === 2 ? [...v, 0] : v, platformDt);
      };
      // Projecting sequentially onto one common normal leaves the last
      // witness's normal motion. Tangential motion uses the patch centroid.
      const last = travel(active[active.length - 1]!.point);
      const normalDelta = dot(sub(last, delta), normal);
      // Only a surface below the character can descend from it. Walls and ceilings transfer
      // their normal motion in both directions.
      const supporting = dot(up!, normal) < -COLLISION_DEFAULTS.tolerance;
      if (!supporting || (!standingOnly && !preventInward) || normalDelta < 0)
        delta = add(delta, scale(normal, normalDelta));
      const center =
        active.length === 1
          ? last
          : travel(
              scale(
                active.reduce((sum, c) => add(sum, c.point), Array<number>(world.dims).fill(0)),
                1 / active.length
              )
            );
      const tangent = sub(center, scale(normal, dot(center, normal)));
      for (let j = 0; j < 3; j++) {
        if (Math.abs(tangent[j]!) > Math.abs(carried[j]!)) {
          delta[j] = delta[j]! + tangent[j]! - carried[j]!;
          carried[j] = tangent[j]!;
        }
      }
    }
    if (!delta.every(Number.isFinite)) throw new RangeError('non-finite platform movement');
  }

  function climb(hit: ShapeHit, rest: number[], vertical: number[]) {
    if (
      !stairs ||
      jumping ||
      (!stairs.includeDynamicBodies && getBodyType(world, hit.body) === 'dynamic')
    )
      return;
    const across = sub(rest, scale(vertical, dot(rest, vertical)));
    const heading = unit(across, 1e-9);
    if (!heading || dot(heading, hit.normal) >= 0) return;
    const floor = probe(p, scale(vertical, -1e-6));
    if (!floor || dot(floor.normal, vertical) < walkable) return;
    // A sweep exactly tangent to the highest permitted tread must clear
    // the same numerical tolerance used to identify contact.
    const clearance = stairs.maxHeight + 4 * COLLISION_DEFAULTS.tolerance;
    const lift = scale(vertical, clearance);
    if (probe(p, lift)) return;
    // Check clearance and support at the requested tread depth, measured
    // from the obstacle's face rather than from the character's centre.
    const front = Math.max(0, dot(sub(hit.point, p), heading));
    const width = front + stairs.minWidth;
    const raised = add(p, lift);
    const test = scale(heading, width);
    if (probe(raised, test)) return;
    const landing = probe(add(raised, test), scale(lift, -1));
    if (
      !landing ||
      dot(landing.normal, vertical) < walkable ||
      (!stairs.includeDynamicBodies && getBodyType(world, landing.body) === 'dynamic')
    )
      return;
    const rise = clearance - landing.distance;
    if (rise <= 1e-8) return;
    // A broad character can bridge a narrow ledge during a downward sweep.
    // Require support under the far end of the tread as well.
    const foot = add(hit.point, scale(heading, stairs.minWidth));
    const surface = raycast(
      world,
      trim(add(foot, lift)),
      trim(scale(vertical, -1)),
      stairs.maxHeight * 2 + cast.skin,
      cast
    );
    if (
      !surface ||
      dot(surface.normal, vertical) < walkable ||
      Math.abs(dot(sub(surface.point, landing.point), vertical)) > cast.skin + 1e-6
    )
      return;
    const forward = scale(heading, Math.min(length(across), width));
    const lifted = add(p, scale(vertical, rise));
    const obstruction = probe(add(raised, forward), scale(vertical, -landing.distance));
    if (obstruction && obstruction.distance < landing.distance - 1e-8) return;
    return { position: add(lifted, forward), remaining: sub(rest, forward) };
  }
  const initialDelta = delta;
  const activePlanes: SlidePlane[] = [];
  const planeKeepDist = Math.max(cast.skin, nudge) + 1e-5;
  if (platformDt && options.carryStanding && !jumping) carry(true, true);
  // The motion still to make, before its projection on the active planes.
  let intent = delta;
  for (let i = 0; i < limit; i++) {
    const hit = probeSlide(p, delta);
    if (!hit) {
      p = add(p, delta);
      break;
    }
    const { applied, remaining: rest } = record(hit, delta);
    p = add(p, applied);
    intent = sub(intent, applied);
    onHit?.(trim(p), hit.normal, rest);
    const alignment = Math.min(1, Math.max(-1, dot(up, hit.normal)));
    if (isGround(alignment)) grounded = true;
    if (alignment > COLLISION_DEFAULTS.tolerance) supported = true;
    if (options.slide === false) break;
    if (stairs && alignment >= -1e-6 && alignment < 1 - COLLISION_DEFAULTS.tolerance) {
      const stepUp = climb(hit, rest, up);
      if (stepUp) {
        p = stepUp.position;
        delta = stepUp.remaining;
        intent = delta;
        activePlanes.length = 0;
        nudges.length = 0;
        firstHit = hits.length;
        grazingLifts.length = 0;
        grazingProbe = 0;
        continue;
      }
    }
    const single = sub(rest, scale(hit.normal, Math.min(0, dot(rest, hit.normal))));
    const planeNormal = hit.normal.slice();
    const horizontal = sub(hit.normal, scale(up, alignment));
    // Steep faces must not turn a horizontal push into uphill motion.
    const wall = blocksSteepClimb(alignment) ? unit(horizontal, FLAT_NORMAL_EPS) : undefined;
    const steepHorizontal = dot(single, up) > COLLISION_DEFAULTS.tolerance ? wall : undefined;
    const appliedLen = length(applied);
    const planeCount = activePlanes.length;
    if (appliedLen > planeKeepDist) {
      activePlanes.length = 0;
    } else {
      for (let k = activePlanes.length - 1; k >= 0; k--) {
        const pl = activePlanes[k]!;
        if (dot(sub(p, pl.anchor), pl.normal) > planeKeepDist) activePlanes.splice(k, 1);
      }
    }
    // After the shape leaves a plane, the part which that plane removed is gone.
    if (!activePlanes.length || activePlanes.length < planeCount) intent = rest;
    const existing = activePlanes.findIndex(
      (pl) =>
        (pl.collider === hit.collider && dot(pl.normal, planeNormal) > 1 - 1e-6) ||
        dot(pl.normal, planeNormal) > 1 - 1e-10
    );
    const repeatedZeroHit = existing >= 0 && appliedLen <= 1e-12;
    // Suppress only downhill drift caused by pushing into a gentle slope.
    // A requested downhill step and the independent cross-slope component survive.
    // On several planes, a wall can turn an uphill push downhill. That is not a request.
    const several = activePlanes.length > (existing >= 0 ? 1 : 0);
    const pushes = several ? [intent, initialDelta] : [rest];
    const uphill =
      canHoldOnSlope(alignment, horizontal) && pushes.some((push) => dot(push, horizontal) <= 0)
        ? unit(sub(up, scale(hit.normal, alignment)), FLAT_NORMAL_EPS)
        : undefined;
    const plane = { normal: planeNormal, anchor: p, collider: hit.collider, wall, uphill };
    if (existing >= 0) activePlanes[existing] = plane;
    else activePlanes.push(plane);
    if (activePlanes.length === 1) {
      delta = steepHorizontal
        ? sub(rest, scale(steepHorizontal, Math.min(0, dot(rest, steepHorizontal))))
        : single;
      if (uphill && dot(delta, up) < -1e-7) delta = sub(delta, scale(uphill, dot(delta, uphill)));
    } else {
      // Project the motion before the earlier planes cut it. The projection then does not
      // depend on which of two simultaneous planes the sweep reports first.
      delta = slideOnPlanes(intent, activePlanes, up, world.dims);
    }
    if (!jumping && alignment > COLLISION_DEFAULTS.tolerance && !steepHorizontal) {
      const restLen = length(rest);
      const closing = -dot(rest, hit.normal);
      const liftedUp = dot(delta, up) > Math.max(0, dot(rest, up)) + 1e-12;
      const grazedPrevSupport = hits.some(
        (h, idx) =>
          idx < hits.length - 1 &&
          dot(up, h.normal) > COLLISION_DEFAULTS.tolerance &&
          dot(h.normal, hit.normal) >= 1 - GRAZE_NORMAL_TOL
      );
      if (
        restLen > 1e-9 &&
        closing > 0 &&
        closing <= restLen * GRAZE_SIN_MAX &&
        (liftedUp || grazedPrevSupport)
      ) {
        grazingLifts.push({
          normal: hit.normal,
          point: hit.point,
          projected: delta.slice(),
          lift: closing,
        });
        grazingProbe += closing / alignment;
      }
    }
    if (activePlanes.length === 1) {
      // Sweep the nudge with the next segment to respect nearby obstacles.
      if (nudge) {
        const shift = scale(hit.normal, nudge);
        delta = add(delta, shift);
        nudges.push({ after: hits.length, shift });
      }
    } else if (nudge && length(delta) >= 1e-9) {
      const outNudge = creaseNudge(activePlanes, nudge);
      if (outNudge) {
        delta = add(delta, outNudge);
        nudges.push({ after: hits.length, shift: outNudge });
      }
    }
    const beforeCarry = delta;
    if (platformDt) carry(false, Boolean(options.carryStanding));
    const carryChanged =
      platformDt > 0 && length(sub(delta, beforeCarry)) > COLLISION_DEFAULTS.tolerance;
    if (carryChanged) intent = delta;
    if (length(delta) < 1e-9) break;
    if (repeatedZeroHit && !carryChanged && length(sub(delta, rest)) <= 1e-9) break;
  }
  if (!jumping) {
    // Account for an outward nudge or grazing-edge lift without increasing the requested snap.
    // The distance down to a face is its normal separation over its upward alignment.
    const nudgeProbe = hits.reduce((most, h, k) => {
      const alignment = dot(up, h.normal);
      return k >= firstHit && alignment > COLLISION_DEFAULTS.tolerance
        ? Math.max(most, nudgeClearance(k, h.normal) / alignment)
        : most;
    }, 0);
    const extraProbe =
      nudgeProbe > 0 || grazingProbe > 0
        ? nudgeProbe + grazingProbe + COLLISION_DEFAULTS.tolerance
        : 0;
    const down = scale(up, -Math.max(snap, Math.max(1e-7, extraProbe)));
    const support = probe(p, down);
    const sameOrCoplanarHit = (h: CharacterHit, sup: ShapeCastHit) =>
      h.collider === sup.collider ||
      (dot(h.normal, sup.normal) >= 1 - GRAZE_NORMAL_TOL &&
        Math.abs(dot(sub(sup.point, h.point), sup.normal)) <= COLLISION_DEFAULTS.tolerance);
    let grazingMargin = 0;
    if (support && grazingLifts.length) {
      for (const g of grazingLifts) {
        if (
          dot(g.normal, support.normal) >= 1 - GRAZE_NORMAL_TOL &&
          Math.abs(dot(sub(support.point, g.point), support.normal)) <=
            COLLISION_DEFAULTS.tolerance * 2
        ) {
          const drift = dot(g.projected, sub(support.normal, g.normal));
          if (drift > 0) grazingMargin += Math.min(g.lift, drift);
        }
      }
    }
    const normalGap = support ? support.distance * dot(up, support.normal) : Infinity;
    let lastSupport = -1;
    if (support)
      for (let k = firstHit; k < hits.length; k++)
        if (sameOrCoplanarHit(hits[k]!, support)) lastSupport = k;
    const nudgeAllowance =
      support && lastSupport >= 0 ? nudgeClearance(lastSupport, support.normal) : 0;
    // Only the face (or a coplanar continuation) that supplied the nudge or grazing lift
    // can use its extra separation.
    const hit =
      support &&
      (support.distance <= Math.max(1e-7, snap) ||
        ((nudgeAllowance > 0 || grazingMargin > 0) &&
          normalGap <= nudgeAllowance + grazingMargin + COLLISION_DEFAULTS.tolerance))
        ? support
        : undefined;
    supported = !!hit && dot(up, hit.normal) > COLLISION_DEFAULTS.tolerance;
    grounded = !!hit && isGround(dot(up, hit.normal));
    if (hit && grounded && snap > 0 && hit.distance <= snap) {
      p = add(p, scale(down, hit.fraction));
      record(hit, down);
    }
  }
  if (prediction) {
    const faces = supports(cast.skin + prediction);
    supported = faces.some((s) => dot(s.normal, up) >= 1e-3);
    grounded = faces.some((s) => dot(s.normal, up) >= Math.max(walkableLimit, 1e-3));
  }
  return { position: trim(p), translation: trim(sub(p, start)), grounded, supported, hits };
}

/** Parameters for a kinematic character that can push nearby dynamic obstacles. */
export interface CharacterPushOptions extends CharacterOptions {
  /** Mass used in the pairwise impulse, kg. */
  readonly mass: number;
  /** Duration of the attempted movement, seconds. */
  readonly dt: number;
  /** Extend the push search this many metres beyond the skin. Default 0.05. */
  readonly pushPrediction?: number;
}

/** A single impulse applied to a dynamic obstacle, in world coordinates. */
export interface CharacterPush {
  readonly body: BodyHandle;
  readonly collider: ShapeHit['collider'];
  readonly point: readonly number[];
  readonly impulse: readonly number[];
}

/**
 * Propose a kinematic move and push dynamic neighbours with the untravelled normal motion.
 * The character stays at its original pose. Obstacle velocities and wake events are committed
 * only after all casts and all sequential impulse updates have succeeded.
 */
export function moveCharacterAndPush(
  world: World,
  shape: ShapeDescriptor,
  position: NumericInput,
  displacement: NumericInput,
  options: CharacterPushOptions
) {
  const { mass, dt, pushPrediction = 0.05 } = options;
  const margin = (options.skin ?? 0.001) + pushPrediction;
  if (
    !(mass > 0 && dt > 0 && pushPrediction >= 0) ||
    ![mass, dt, margin, 1 / dt].every(Number.isFinite)
  )
    throw new RangeError('invalid character push parameters');
  if (
    options.trajectory !== undefined ||
    options.endRotation !== undefined ||
    options.tangents !== undefined
  )
    throw new TypeError('character pushes require a translation');
  const filter = { ...options, excludeSensors: true };
  const batches: { transfer: number[]; patches: ReturnType<typeof characterContactPatches> }[] = [];
  const proposal = proposeCharacter(
    world,
    shape,
    position,
    displacement,
    filter,
    (at, normal, remaining) => {
      const transfer = scale(normal, dot(normal, remaining) / dt);
      if (!transfer.every(Number.isFinite)) throw new RangeError('non-finite character push');
      const patches = characterContactPatches(world, shape, at, filter, margin).filter(
        (p) => getBodyType(world, p.body) === 'dynamic'
      );
      if (patches.length) batches.push({ transfer, patches });
    }
  );
  const pushes: CharacterPush[] = [];
  if (batches.length) {
    // Stage only the columns affected by impulses. The next witness sees the spin
    // and translation produced by all earlier witnesses in the same proposal.
    const fields = world.bodies.fields;
    const staged = {
      ...fields,
      linearVelocity: fields.linearVelocity.slice(),
      angularVelocity: fields.angularVelocity.slice(),
      sleepTimer: fields.sleepTimer.slice(),
      asleep: fields.asleep.slice(),
    };
    const trial: World = { ...world, events: [], bodies: { ...world.bodies, fields: staged } };
    const nonBoxShape = shape.type !== 'rectangle' && shape.type !== 'box';
    for (const { transfer, patches } of batches)
      for (const { body, collider, normal, contacts } of patches) {
        const bodyMass = getMass(trial, body);
        if (!(bodyMass > 0)) continue;
        const reduced = 1 / (1 / mass + 1 / bodyMass);
        const ordered = nonBoxShape
          ? orderObliqueContacts(trial, body, normal, contacts)
          : contacts;
        for (const { point } of ordered) {
          const v = readWorldVector(trial, 'point velocity', velocityAtPoint(trial, body, point));
          const speed = dot(sub(transfer, v), normal);
          if (speed <= 0) continue;
          const impulse = scale(normal, speed * reduced).slice(0, world.dims);
          applyImpulse(trial, body, impulse, point);
          pushes.push({ body, collider, point, impulse });
        }
      }
    for (const key of ['linearVelocity', 'angularVelocity', 'asleep', 'sleepTimer'] as const)
      fields[key].set(staged[key]);
    for (const event of trial.events) world.events.push(event);
  }
  return { ...proposal, pushes };
}

/**
 * Apply frictionless, inelastic impulses to the dynamic bodies hit by a
 * character proposal. Returns the character velocity after equal recoil.
 * Supply the attempted velocity (m/s), before sliding, and finite mass (kg).
 */
export function solveCharacterCollisionImpulses(
  world: World,
  move: CharacterMove,
  velocity: NumericInput,
  mass: number
): number[] {
  if (!(mass > 0 && Number.isFinite(mass))) throw new RangeError('invalid character mass');
  let v = readWorldVector(world, 'velocity', velocity);
  for (const hit of move.hits) {
    const c = world.colliders.byHandle.get(hit.collider);
    if (
      !c ||
      c.body !== hit.body ||
      c.sensor ||
      !activeCollider(world, c) ||
      getBodyType(world, c.body) !== 'dynamic'
    )
      continue;
    const n = hit.normal;
    const point = hit.point.slice(0, world.dims);
    const other = readWorldVector(world, 'velocity', velocityAtPoint(world, c.body, point));
    const closing = dot(sub(other, v), n);
    if (closing <= 0) continue;
    const slot = requireSlot(world.bodies, c.body);
    const { inverseMass, inverseInertia } = world.bodies.fields;
    const lock = world.locks?.get(c.body);
    const free = n.map((x, i) => (lock?.translation[i] ? 0 : x));
    const pose = bodyPose(world, c.body);
    const rCrossN = cross(sub(hit.point, pose.position), n);
    const principal = Array.from(inverseInertia.subarray(3 * slot, 3 * slot + 3));
    const spin = dot(
      rCrossN,
      worldInverseInertia(pose.rotation, principal, rCrossN, lock?.rotation)
    );
    const response = dot(free, free) * inverseMass[slot]! + spin;
    if (response <= 0) continue;
    const impulse = scale(n, closing / (1 / mass + response));
    applyImpulse(world, c.body, scale(impulse, -1).slice(0, world.dims), point);
    v = add(v, scale(impulse, 1 / mass));
  }
  return v.slice(0, world.dims);
}

/** Wheel modeled with a suspension ray. */
export interface RayWheel {
  /** Suspension top and unit axes in chassis coordinates. */
  readonly anchor: NumericInput;
  readonly direction: NumericInput;
  readonly forward: NumericInput;
  readonly radius: number;
  readonly restLength: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly friction: number;
  /** Lateral viscous resistance, N s/m. */
  readonly cornering: number;
  /** Positive along forward, N. */
  readonly drive?: number;
  /** Resistance to rolling, N s/m. */
  readonly brake?: number;
}
/** Contact detected along a wheel ray. */
export interface WheelContact {
  readonly hit: RayHit;
  readonly compression: number;
  readonly normalLoad: number;
  readonly force: number[];
}

/** Sample a wheel's suspension and traction without applying loads or waking either body. */
export function previewRayWheel(
  world: World,
  chassis: BodyHandle,
  wheel: RayWheel
): WheelContact | undefined {
  if (world.dims !== 3 || getBodyType(world, chassis) !== 'dynamic')
    throw new RangeError('expected a dynamic 3D chassis');
  const {
    radius,
    restLength,
    stiffness,
    damping,
    cornering,
    friction,
    drive = 0,
    brake = 0,
  } = wheel;
  if (
    ![radius, restLength, stiffness, damping, cornering, friction, brake].every(
      (x) => Number.isFinite(x) && x >= 0
    ) ||
    radius === 0 ||
    !Number.isFinite(drive)
  )
    throw new RangeError('invalid wheel parameters');
  const pose = bodyPose(world, chassis);
  const anchor = pointToWorld(pose, readWorldVector(world, 'anchor', wheel.anchor));
  const down = unit(directionToWorld(pose, readWorldVector(world, 'direction', wheel.direction)));
  const heading = unit(directionToWorld(pose, readWorldVector(world, 'forward', wheel.forward)));
  if (!down || !heading || length(cross(down, heading)) < 1e-9)
    throw new RangeError('invalid wheel axes');
  const hit = raycast(world, anchor, down, radius + restLength, {
    excludeBody: chassis,
    excludeSensors: true,
  });
  if (!hit) return;
  const n = hit.normal;
  const side = unit(cross(n, heading), 1e-9);
  if (!side || dot(n, down) >= -1e-6) return;
  const forward = cross(side, n);
  const v = sub(
    velocityAtPoint(world, chassis, hit.point),
    velocityAtPoint(world, hit.body, hit.point)
  );
  const compression = Math.min(restLength, radius + restLength - hit.distance);
  const normalLoad = Math.max(0, stiffness * compression - damping * dot(v, n));
  const traction = add(
    scale(forward, drive - brake * dot(v, forward)),
    scale(side, -cornering * dot(v, side))
  );
  const demand = length(traction);
  const force = add(
    scale(n, normalLoad),
    scale(traction, demand > 0 ? Math.min(1, (friction * normalLoad) / demand) : 0)
  );
  if (!Number.isFinite(normalLoad) || !force.every(Number.isFinite))
    throw new RangeError('wheel force overflow');
  return { hit, compression, normalLoad, force };
}

/** Apply a spring-damper suspension and friction-limited tyre forces before each chassis step. */
export function applyRayWheel(
  world: World,
  chassis: BodyHandle,
  wheel: RayWheel
): WheelContact | undefined {
  requireEnabledChassis(world, chassis);
  const contact = previewRayWheel(world, chassis, wheel);
  if (!contact) return;
  const loads = new PendingLoads(world);
  loads.contact(chassis, contact.hit.body, contact.force, contact.hit.point);
  loads.commit();
  return contact;
}
