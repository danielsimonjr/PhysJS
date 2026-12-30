/** Piecewise-linear elastic bump and rebound buffers. */
import type { JointHandle, JointRecord, World } from '@danielsimonjr/physjs-core';
import { dot, length } from './collision/vector';
import { fields, scalar } from './continuum/common';
import { getJoint, getJointReaction, replaceJoint } from './joints/joints';
import { readValue } from './world/validate';

/** Positive engagement lengths and [penetration, force] tables in metres and N. */
export type VehicleSuspensionStops = NonNullable<JointRecord['travelStops']>;

export interface VehicleStopState {
  /** Engaged buffer at the current position. */
  readonly engaged: 'bump' | 'rebound' | 'none';
  /** Current penetration into the buffer (m). */
  readonly depth: number;
  /** Last applied force (N). Positive pushes the guides or shock eyes apart. */
  readonly force: number;
  /** Signed force (N) and stored energy (J) evaluated at current depth. */
  readonly elasticForce: number;
  readonly elasticEnergy: number;
}

export function checkedStops(stops: VehicleSuspensionStops, limits?: readonly number[]) {
  fields('suspension stops', stops, ['bump', 'rebound']);
  function check(input: NonNullable<VehicleSuspensionStops['bump']>) {
    fields('suspension stop', input, ['length', 'curve']);
    const length = scalar('stop length', input.length);
    if (limits && (length <= limits[0]! || length >= limits[1]!))
      throw new RangeError('stop length must be inside the hard travel range');
    if (!Array.isArray(input.curve) || input.curve.length < 2)
      throw new RangeError('stop curve requires two or more points');
    let x = 0,
      y = 0;
    const curve = Array.from(input.curve, (point, i) => {
      const pair = readValue('stop curve point', point, { components: 2, rule: 'nonNegative' });
      const a = pair[0]!,
        b = pair[1]!;
      if (i === 0 ? a !== 0 || b !== 0 : a <= x || b < y || !Number.isFinite((b - y) / (a - x)))
        throw new RangeError(
          'stop curve must start at [0,0] with increasing depths and nondecreasing forces'
        );
      x = a;
      y = b;
      return Object.freeze(pair);
    });
    if (!(y > 0)) throw new RangeError('stop needs a positive final force');
    return Object.freeze({ length, curve: Object.freeze(curve) });
  }
  if (stops.bump === undefined && stops.rebound === undefined)
    throw new RangeError('expected a bump or rebound stop');
  const bump = stops.bump !== undefined ? check(stops.bump) : undefined;
  const rebound = stops.rebound !== undefined ? check(stops.rebound) : undefined;
  if (bump && rebound && bump.length >= rebound.length)
    throw new RangeError('bump must engage at a shorter length than rebound');
  return Object.freeze({ ...(bump && { bump }), ...(rebound && { rebound }) });
}

export function attachStops(
  world: World,
  joint: JointHandle,
  travelStops?: VehicleSuspensionStops
) {
  if (travelStops) replaceJoint(world, joint, { ...getJoint(world, joint)!, travelStops });
}

export function stopState(
  world: World,
  joint: JointHandle,
  stops: VehicleSuspensionStops,
  position: number,
  direction: readonly number[]
): VehicleStopState {
  const engaged =
    stops.bump && position < stops.bump.length
      ? 'bump'
      : stops.rebound && position > stops.rebound.length
        ? 'rebound'
        : 'none';
  const stop = engaged === 'none' ? undefined : stops[engaged];
  const depth = stop ? Math.abs(stop.length - position) : 0;
  let energy = 0,
    x = 0,
    y = 0;
  // Integrate the continuous piecewise-linear force with a constant tail.
  if (stop)
    for (let i = 1; i < stop.curve.length && x < depth; i++) {
      const p = stop.curve[i]!,
        width = Math.min(depth, p[0]!) - x;
      const end = y + (p[1]! - y) * (width / (p[0]! - x));
      energy += 0.5 * (y + end) * width;
      y = end;
      if (depth <= p[0]!) {
        x = depth;
        break;
      }
      x = p[0]!;
    }
  const reaction = getJointReaction(world, joint, 'spring').force;
  return {
    engaged,
    depth,
    force: Math.sign(dot(reaction, direction)) * length(reaction),
    elasticForce: engaged === 'rebound' ? -y : y,
    elasticEnergy: energy + y * (depth - x),
  };
}
