/** Transfer loads between an implicit ANCF cable and bound rigid bodies. */
import type { BodyHandle, World } from '@danielsimonjr/physjs-core';
import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { pointToLocal, pointToWorld } from '../collision/pose';
import { add, cross, sub, scale, length } from '../collision/vector';
import { rotationVector } from '../multibody/spherical';
import { getPosition, getAngularVelocity } from '../world/bodies';
import { originPose } from '../world/mass-frame';
import { fields } from './common';
import {
  stepAncfCable,
  stepSparseAncfCable,
  type AncfCable,
  type SparseAncfCable,
} from './ancf-cable';
import { coupleProbes } from './probe-coupling';
import type { ShellCouplingOptions, ShellCouplingReport } from './shell-coupling';
import type { SparseSolidSolverOptions } from './solid';

type Model = AncfCable | SparseAncfCable;
export interface AncfCableBinding {
  readonly sphere: number;
  readonly body: BodyHandle;
}
export interface AncfCableCoupling {
  readonly world: World;
  readonly cable: Model;
  readonly bindings: readonly (AncfCableBinding & { readonly offset: readonly number[] })[];
}
export interface AncfCableCouplingOptions extends Omit<ShellCouplingOptions, 'newton'> {
  /** Implicit cable solve settings. Sparse dynamics with probes use LU. */
  readonly newton?: Omit<SparseSolidSolverOptions, 'steps'>;
}
export type AncfCableCouplingReport = ShellCouplingReport;

/** Capture each configured probe's current center in its body's authored frame. */
export function createAncfCableCoupling(
  world: World,
  cable: Model,
  bindings: readonly AncfCableBinding[]
): AncfCableCoupling {
  if (world.dims !== 3 || !cable.sphereContact)
    throw new RangeError('Expected a 3D world and a cable with sphere probes');
  if (!Array.isArray(bindings) || !bindings.length)
    throw new TypeError('Expected cable sphere bindings');
  const available = new Set(cable.sphereContact.spheres.keys());
  const probes = cable.sphereContact.spheres;
  const bound = Array.from(bindings, (input: AncfCableBinding) => {
    fields('cable binding', input, ['sphere', 'body']);
    const { sphere, body } = input;
    if (!available.delete(sphere)) throw new RangeError('Expected distinct cable sphere indices');
    return { sphere, body, offset: pointToLocal(originPose(world, body), probes[sphere]!.center) };
  });
  return { world, cable, bindings: bound };
}

/** Advance both models atomically, iterating contact loads on dynamic bodies. */
export function stepCoupledAncfCable(
  coupling: AncfCableCoupling,
  dt: number,
  options: AncfCableCouplingOptions = {}
): AncfCableCouplingReport {
  const { world, cable, bindings } = coupling;
  const config = cable.sphereContact;
  if (!config) throw new RangeError('Missing cable contact configuration');
  const { newton = {} } = options;
  fields('cable coupling Newton options', newton, [
    'absoluteTolerance',
    'relativeTolerance',
    'maxIterations',
    ...(cable.type === 'sparse-ancf-cable' ? ['linear'] : []),
  ]);
  const bound = new Map(bindings.map((b) => [b.sphere, b.body]));
  return coupleProbes('cable', world, bindings, dt, options, (w, active, byBody) => {
    const spheres = config.spheres.slice();
    for (const { sphere, body, offset } of bindings) {
      const p = spheres[sphere];
      if (!p) throw new RangeError('Missing cable sphere');
      const before = originPose(world, body),
        after = originPose(w, body);
      const center = pointToWorld(before, offset);
      const end = pointToWorld(after, offset);
      const turn = rotationVector(quaternionMultiply([...after.rotation], [...before.inverse]));
      if (
        active.has(body) &&
        (length(turn) >= Math.PI - 1e-12 || dt * length(getAngularVelocity(w, body)) >= Math.PI)
      )
        throw new RangeError('Reduce the cable coupling angular step');
      spheres[sphere] = {
        ...p,
        enabled: p.enabled !== false && active.has(body),
        center,
        velocity: scale(sub(end, center), 1 / dt),
        angularVelocity: scale(turn, 1 / dt),
      };
    }
    // Preserve the MathTS CSR prototype. Only the changing state is copied.
    const s = {
      ...cable,
      sphereContact: { ...config, spheres },
      displacement: cable.displacement.slice(),
      velocity: cable.velocity.slice(),
      reaction: cable.reaction.slice(),
      previousLoad: cable.previousLoad.slice(),
    };
    if (s.type === 'ancf-cable') stepAncfCable(s, dt, newton);
    else stepSparseAncfCable(s, dt, newton);
    for (const p of s.lastContact!.points) {
      const body = bound.get(p.sphere);
      if (body === undefined) continue;
      const load = byBody.get(body)!;
      load.force = add(load.force, p.force);
      load.torque = add(
        load.torque,
        add(p.torque, cross(sub(p.center, getPosition(w, body)), p.force))
      );
    }
    return () => {
      for (const k of ['displacement', 'velocity', 'reaction', 'previousLoad'] as const)
        cable[k].set(s[k]);
      // Body enablement is temporary. Retain the author's per-probe setting.
      cable.sphereContact = {
        ...s.sphereContact,
        spheres: s.sphereContact.spheres.map((p, i) => ({
          ...p,
          enabled: config.spheres[i]!.enabled ?? true,
        })),
      };
      cable.lastContact = s.lastContact!;
      if (s.lastSelfContact) cable.lastSelfContact = s.lastSelfContact;
      cable.time = s.time;
    };
  });
}
