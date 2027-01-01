import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { scale } from '../collision/vector';
import { closureState, planetaryGeometry } from '../multibody/loops';
import { forwardDynamics } from '../multibody/dynamics';
import { checkedRotation, type Multibody, type MultibodyDrive } from '../multibody/model';
import { sphericalError } from '../multibody/spherical';
import type { LoadedScenario } from '../scenario';
import { linkMarkers } from './mechanisms';

// Use the continuous PD law, before time discretization and impulse bounds.
function derivatives(m: Multibody, efforts: Float64Array, out: Float64Array) {
  const { position: q, velocity: v } = m;
  function motor(
    i: number,
    error: number,
    speed: number,
    d: Pick<MultibodyDrive, 'stiffness' | 'damping' | 'maxEffort'>
  ) {
    const u = d.stiffness * error + d.damping * (speed - v[i]!);
    efforts[i]! += Math.max(-d.maxEffort, Math.min(d.maxEffort, u));
  }
  for (const { dof, qIndex, drive, floating, spherical } of m.links) {
    if (dof < 0) continue;
    if (!spherical && !floating) {
      out[qIndex] = v[dof]!;
      if (drive) motor(dof, drive.target - q[qIndex]!, drive.speed ?? 0, drive);
      continue;
    }
    if (floating) out.set(v.subarray(dof, dof + 3), qIndex);
    const a = qIndex + (floating ? 3 : 0);
    const b = dof + (floating ? 3 : 0);
    // Both rates left-multiply the relative orientation. The parent frame
    // is the world for a floating base, the preceding body for a ball joint.
    const rot = q.subarray(a, a + 4);
    const omega = [0, ...v.subarray(b, b + 3)];
    out.set(scale(quaternionMultiply(omega, Array.from(rot)), 0.5), a);
    const servo = spherical?.drive;
    if (servo) {
      const error = sphericalError(Array.from(servo.target), checkedRotation(rot));
      error.forEach((x, i) => motor(b + i, x, servo.speed?.[i] ?? 0, servo));
    }
  }
  out.set(forwardDynamics(m, efforts), q.length);
}

// The state of each mechanism is its complete position vector followed by
// its velocity vector. Fixed nodes consume no space. Use numerical labels
// because authored IDs need not be valid FMI structured identifiers.
export function exchangeTrees(
  scene: LoadedScenario,
  initial: number[],
  quaternions: number[],
  variable: (name: string, unit: string, rateUnit: string) => void
) {
  const reduced = scene.reduced;
  if (!reduced) return;
  if (reduced.joints.length || reduced.shaftNetwork)
    throw new TypeError('model exchange does not support cross-mechanism constraints');
  const entries = Array.from(reduced.mechanisms, ([id, entry], index) => {
    const m = entry.multibody;
    if (
      m.clutches?.length ||
      m.torqueConverters?.length ||
      m.shaftEngines?.length ||
      m.shaftGearboxes?.length ||
      m.planetaries?.some((p) => p.mesh || p.bearings) ||
      m.mimics?.some((c) => c.backlash) ||
      m.links.some(
        (l) => l.limits || l.spherical?.coneAngle !== undefined || l.spherical?.twistLimits
      )
    )
      throw new TypeError('model exchange cannot advance joint stops, backlash or shaft devices');
    // There is no projection impulse at initialization. Detect incompatible
    // initial conditions before integrating the acceleration-level equations.
    for (const loop of m.loops ?? []) {
      const { error, speed, angularError, angularSpeed } = closureState(loop, m, m);
      if ([error, speed, angularError, angularSpeed].some((x) => Math.abs(x) > 1e-9))
        throw new RangeError('inconsistent initial closure ' + loop.id);
    }
    for (const p of m.planetaries ?? []) {
      const { jac, error } = planetaryGeometry(m, p);
      const speed = jac.reduce((sum, c, i) => sum + c * m.velocity[i]!, 0);
      if (Math.abs(error) > 1e-9 || Math.abs(speed) > 1e-9)
        throw new RangeError('inconsistent initial planetary ' + p.id);
    }
    const start = initial.length,
      split = start + m.position.length,
      end = split + m.velocity.length;
    const labels = new Array<[string, string, string]>(end - start);
    for (const [j, { qIndex, dof, floating, rotary, spherical }] of m.links.entries()) {
      if (dof < 0) continue;
      const prefix = 'Tree' + (index + 1) + '.link' + (j + 1) + '.';
      const speed = m.position.length + dof;
      if (!floating && !spherical) {
        labels[qIndex] = rotary
          ? [prefix + 'angle', 'rad', '1/s']
          : [prefix + 'distance', 'm', 'm/s'];
        labels[speed] = rotary
          ? [prefix + 'omega', '1/s', '1/s2']
          : [prefix + 'speed', 'm/s', 'm/s2'];
        continue;
      }
      const shift = floating ? 3 : 0;
      quaternions.push(start + qIndex + shift);
      for (const [k, c] of Array.from('wxyz').entries())
        labels[qIndex + shift + k] = [prefix + 'q' + c, '1', '1/s'];
      for (const [k, c] of Array.from('xyz').entries()) {
        if (floating) {
          labels[qIndex + k] = [prefix + c, 'm', 'm/s'];
          labels[speed + k] = [prefix + 'v' + c, 'm/s', 'm/s2'];
        }
        labels[speed + shift + k] = [prefix + 'w' + c, '1/s', '1/s2'];
      }
    }
    initial.push(...m.position, ...m.velocity);
    for (const label of labels) variable(...label);
    return { id, entry, start, split, end };
  });
  return (time: number, x: Float64Array) => {
    // Share immutable topology only. Host solvers may evaluate arbitrarily
    // ordered stages and reject a step without restoring a checkpoint.
    const mechanisms = new Map(
      entries.map(({ id, entry, start, split, end }) => {
        const multibody = {
          ...entry.multibody,
          time,
          position: x.subarray(start, split),
          velocity: x.subarray(split, end),
        };
        return [id, { ...entry, multibody }] as const;
      })
    );
    const read = linkMarkers({ ...scene, reduced: { ...reduced, mechanisms } });
    const efforts = new Map<string, Float64Array>();
    return {
      read,
      efforts,
      write(out: Float64Array) {
        for (const { id, start, end } of entries) {
          const m = mechanisms.get(id)!.multibody;
          derivatives(
            m,
            efforts.get(id) ?? new Float64Array(m.velocity.length),
            out.subarray(start, end)
          );
        }
      },
    };
  };
}
