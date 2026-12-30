/** Independent torsion between each differential side gear and wheel. */
import type { NumericInput } from '@danielsimonjr/physjs-core';
import { fields, scalar } from './continuum/common';
import type { ShaftDrivelineOptions, ShaftNetwork } from './vehicle-driveline';
import { initialTwist, type ShaftFlexState, type TorsionalLink } from './vehicle-torsion';

/** Transverse half-shaft from a differential side gear to the existing wheel. */
export interface HalfShaftOptions {
  /** Additional inertia at the inboard end, relative to the chassis, kg m². */
  readonly inboardInertia: number;
  /** Torsional spring and optional viscous damping, N m/rad and N m s/rad. */
  readonly stiffness: number;
  readonly damping?: number;
  /** Attach the service brake to the wheel (default) or differential end. */
  readonly brake?: 'wheel' | 'inboard';
}

export interface AxleHalfShafts {
  readonly left?: HalfShaftOptions;
  readonly right?: HalfShaftOptions;
}

export const corners = ['frontLeft', 'frontRight', 'rearLeft', 'rearRight'] as const;
type Corner = (typeof corners)[number];
interface HalfShaft {
  readonly id: Corner;
  readonly wheel: number;
  readonly inboardBrake: boolean;
  readonly inertia: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly angle: number;
  readonly speed: number;
}

/** Recover the input-side coordinates before assembling the conical gears.
 * Each wheel's outboard angle is the local zero for an isolated stand tick. */
export function transverseShafts(
  drive: ShaftDrivelineOptions,
  speeds: NumericInput,
  state?: ShaftFlexState
) {
  const halves: HalfShaft[] = [];
  const angles = [0, 0, 0, 0],
    rates = Array.from(speeds);
  for (const [i, name] of (['front', 'rear'] as const).entries()) {
    const pair = drive[name]?.halfShafts;
    if (pair === undefined) continue;
    fields(name + ' halfShafts', pair, ['left', 'right']);
    if (pair.left === undefined && pair.right === undefined)
      throw new RangeError('expected at least one half-shaft');
    for (const [j, side] of (['left', 'right'] as const).entries()) {
      const setting = pair[side];
      if (setting === undefined) continue;
      const wheel = 2 * i + j,
        id = corners[wheel]!;
      fields(id + ' half-shaft', setting, ['inboardInertia', 'stiffness', 'damping', 'brake']);
      const { brake = 'wheel', damping = 0 } = setting;
      if (brake !== 'wheel' && brake !== 'inboard')
        throw new RangeError('expected wheel or inboard brake');
      const { twist, rate } = initialTwist(state, id);
      angles[wheel] = twist;
      rates[wheel] = scalar(id + ' inboard speed', speeds[wheel]! + rate, 'finite');
      halves.push({
        id,
        wheel,
        inboardBrake: brake === 'inboard',
        angle: twist,
        speed: rates[wheel]!,
        inertia: scalar(id + ' inboard inertia', setting.inboardInertia),
        stiffness: scalar(id + ' shaft stiffness', setting.stiffness),
        damping: scalar(id + ' shaft damping', damping, 'nonNegative'),
      });
    }
  }
  return { halves, angles, rates };
}

/** Append only transverse inner rotors. The existing four wheel coordinates
 * remain the driven ends. Case brakes act on exactly one rotor each. */
export function appendHalfShafts(
  network: ShaftNetwork,
  links: TorsionalLink[],
  halves: HalfShaft[]
) {
  const { ids, initial, inertias, clutches } = network;
  const wheels = ids.length + halves.length;
  for (const half of halves) {
    const { id, wheel, stiffness, damping } = half;
    links.push({ location: id, driving: ids.length, driven: wheels + wheel, stiffness, damping });
    if (network.coordinates) network.coordinates[ids.length] = half.angle;
    ids.push(id);
    inertias.push(half.inertia);
    initial.push(half.speed);
    if (half.inboardBrake) {
      const index = clutches.findIndex((c) => c.id === 'brake' + wheel);
      if (index !== -1) clutches[index] = { ...clutches[index]!, ports: [id, { fixed: true }] };
    }
  }
}
