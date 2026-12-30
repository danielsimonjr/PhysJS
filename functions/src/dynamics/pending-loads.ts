/** Validate a batch of loads, including previously accumulated loads, before waking any body. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { bodyPose } from '../collision/pose';
import { cross, neg, sub, type Vec } from '../collision/vector';
import { getBodyType, isBodyEnabled } from '../world/bodies';
import { requireSlot } from '../world/handles';
import { readColumn } from '../world/storage';
import { applyForce, applyTorque } from './loads';

// A paused chassis can still be configured, but must not load a live road or soil.
/** Check that the chassis is available for loading. */
export function requireEnabledChassis(world: World, chassis: BodyHandle): void {
  if (!isBodyEnabled(world, chassis)) throw new RangeError('disabled vehicle chassis');
}

/** Loads collected before the solver applies them. */
export class PendingLoads {
  private readonly totals = new Map<BodyHandle, { force: number[]; torque: number[] }>();
  private readonly entries: { body: BodyHandle; force: Vec; torque: Vec }[] = [];

  constructor(
    private readonly world: World,
    options: { planar?: boolean } = {}
  ) {
    if (!options.planar && world.dims !== 3) throw new RangeError('expected a 3D world');
  }

  /** Include an earlier load that another subsystem will commit first. */
  account(body: BodyHandle, force: Vec, torque: Vec) {
    let total = this.totals.get(body);
    if (!total) {
      const { bodies } = this.world;
      const slot = requireSlot(bodies, body);
      total = {
        force: readColumn(bodies, 'force', slot, [0, 0, 0]),
        torque: readColumn(bodies, 'torque', slot, [0, 0, 0]),
      };
      this.totals.set(body, total);
    }
    for (let k = 0; k < 3; k++) {
      total.force[k]! += force[k]!;
      total.torque[k]! += torque[k]!;
      if (!Number.isFinite(total.force[k]) || !Number.isFinite(total.torque[k]))
        throw new RangeError('body load overflow');
    }
  }

  add(body: BodyHandle, force: Vec, torque: Vec) {
    this.account(body, force, torque);
    this.entries.push({ body, force, torque });
  }

  atPoint(body: BodyHandle, force: Vec, point: Vec) {
    const arm = sub(point, bodyPose(this.world, body).position);
    this.add(body, force, cross(arm, force));
  }

  contact(body: BodyHandle, support: BodyHandle, force: Vec, point: Vec) {
    this.atPoint(body, force, point);
    if (getBodyType(this.world, support) === 'dynamic') this.atPoint(support, neg(force), point);
  }

  commit() {
    for (const { body, force, torque } of this.entries) {
      applyForce(this.world, body, this.world.dims === 2 ? force.slice(0, 2) : force);
      applyTorque(this.world, body, this.world.dims === 2 ? [torque[2]!] : torque);
    }
  }
}
