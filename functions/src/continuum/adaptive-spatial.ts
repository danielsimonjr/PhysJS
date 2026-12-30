import { stageBodySpin } from './beam-rotor';
import { stageBeamMomenta } from './spline-inertia';
import { advanceOrientation, sphericalError } from '../multibody/spherical';
import { scalar, finite } from './common';
import { InvalidDeformation } from './nonlinear';
import { cohesiveRemaining, cohesiveOpenings } from './cohesive';
import { coupledVelocity, nodeMomentum, rotaryMomentum, rotaryVelocity } from './spatial-inertia';
import { validateSpatial } from './spatial-system';
import {
  stepSpatialBeam,
  stepSparseSpatialBeam,
  type SpatialBeam,
  type SparseSpatialBeam,
} from './spatial-beam';
import {
  stepSpatialShell,
  stepSparseSpatialShell,
  type SpatialShell,
  type SparseSpatialShell,
} from './spatial-shell';
import type {
  AdaptiveMethod,
  AdaptiveModel,
  AdaptiveStepOptions,
  AdaptiveStepReport,
} from './adaptive';

/** Beam or shell model for adaptive spatial integration. */
export type AdaptiveSpatialModel =
  SpatialBeam | SparseSpatialBeam | SpatialShell | SparseSpatialShell;
type Model = AdaptiveSpatialModel;
/** Check whether the adaptive model is a spatial beam or shell. */
export function isSpatial(s: AdaptiveModel): s is Model {
  return (
    s.type === 'spatial-beam' ||
    s.type === 'sparse-spatial-beam' ||
    s.type === 'spatial-shell' ||
    s.type === 'sparse-spatial-shell'
  );
}

// Only constant geometry, materials and load targets are shared. Every trial
// owns its support, pressure and damage history, even if Newton converges.
function fork(s: Model): Model {
  const motion = {
    ...(s.faceState && {
      faceState: { ...s.faceState, multipliers: s.faceState.multipliers.slice() },
    }),
    plasticHistory: s.plasticHistory.slice(),
    displacement: s.displacement.slice(),
    rotation: s.rotation.slice(),
    velocity: s.velocity.slice(),
    reaction: s.reaction.slice(),
    previousLoad: s.previousLoad.slice(),
    ...(s.eccentric && {
      eccentric: { ...s.eccentric, previousGravity: s.eccentric.previousGravity.slice() },
    }),
    previousTorque: s.previousTorque.slice(),
    prescribed: s.prescribed.slice(),
    previousTarget: s.previousTarget.slice(),
  };
  if ('interfaces' in s)
    return {
      ...s,
      ...motion,
      previousPressure: s.previousPressure.slice(),
      ...(s.surfaceState && {
        surfaceState: { ...s.surfaceState, previous: s.surfaceState.previous.slice() },
      }),
      separationHistory: s.separationHistory.slice(),
      slidingHistory: s.slidingHistory.slice(),
    };
  const state = s.sliderState,
    w = s.wrenchState;
  return {
    ...s,
    ...motion,
    ...(w && {
      wrenchState: {
        ...w,
        at: w.at.slice(),
        previousAt: w.previousAt.slice(),
        previous: w.previous.slice(),
      },
    }),
    ...(state && {
      sliderState: {
        ...state,
        previous: state.previous.slice(),
        target: state.target.slice(),
        multipliers: state.multipliers.slice(),
      },
    }),
  };
}

const triple = (v: Float64Array, i: number) => Array.from(v.subarray(i, i + 3));
const orientation = (q: Float64Array, a: number) => Array.from(q.subarray(4 * a, 4 * a + 4));

// Quaternion chord distance converted to arc length. A sign flip or crossing
// a principal logarithm branch must not create an artificial error spike.
function distance(a: Float64Array, b: Float64Array, i: number) {
  const x = orientation(a, i),
    y = orientation(b, i);
  const chord = Math.min(
    Math.hypot(...x.map((v, j) => v - y[j]!)),
    Math.hypot(...x.map((v, j) => v + y[j]!))
  );
  return 4 * Math.asin(Math.min(1, chord / 2));
}
function magnitude(q: Float64Array, a: number) {
  const i = 4 * a;
  return 2 * Math.atan2(Math.hypot(q[i + 1]!, q[i + 2]!, q[i + 3]!), Math.abs(q[i]!));
}

/** Advance a spatial model with adaptive time steps. */
export function adaptiveSpatial(
  s: Model,
  dt: number,
  method: AdaptiveMethod,
  options: AdaptiveStepOptions,
  tol: { relative: number; displacement: number; velocity: number; strain: number },
  gamma: number
) {
  const {
    rotationTolerance = tol.displacement,
    angularVelocityTolerance = tol.velocity,
    separationTolerance = 1e-8,
    damageTolerance = 1e-6,
    newton = {},
  } = options;
  scalar('rotationTolerance', rotationTolerance);
  scalar('angularVelocityTolerance', angularVelocityTolerance);
  scalar('separationTolerance', separationTolerance);
  scalar('damageTolerance', damageTolerance);
  validateSpatial(s, s.displacement, s.rotation);
  finite(s.prescribed);
  finite(s.previousTarget);
  finite(s.localTorque);
  if ('interfaces' in s) {
    finite(s.pressure);
    finite(s.separationHistory);
    finite(s.slidingHistory);
    finite(s.plasticHistory);
    if ([s.selfContact, s.sphereContact].some((c) => c?.memory === 'one-step' && c.shearStiffness))
      throw new RangeError('One-step shell shear stiffness requires fixed time steps');
    if (s.interfaces.some((c) => c.sliding?.memory === 'one-step'))
      throw new RangeError('One-step sliding friction requires fixed time steps');
  }
  if ('sliderState' in s && s.sliderState?.guides.some((g) => g.rule === 'chrono-10'))
    throw new RangeError('Sampled sliders require fixed time steps');
  const freeRotations = new Uint8Array(s.rotation.length / 4);
  for (const i of s.free) {
    if (s.prescribed[i] !== 0) throw new RangeError('Prescribed motion requires fixed axes');
    if (i % 6 >= 3) freeRotations[Math.floor(i / 6)]!++;
  }
  // Interpolating the rotation vector between noncollinear targets drives
  // a varying spatial angular velocity. Its endpoint secant is only first
  // order even for the two-stage integrator. Collinear ramps are exact.
  const turningSupports: number[] = [];
  for (let a = 0; a < freeRotations.length; a++)
    if (!freeRotations[a]) {
      const i = 6 * a + 3;
      const r = triple(s.previousTarget, i),
        u = triple(s.prescribed, i);
      if (r.some((x, j) => x * u[(j + 1) % 3]! !== u[j]! * r[(j + 1) % 3]!))
        turningSupports.push(i);
    }
  function difference(a: Model, b: Model, start: Model, mid: Model) {
    let error = 0;
    function measure(x: number, y: number, floor: number) {
      error = Math.max(
        error,
        Math.abs(x - y) / (floor + tol.relative * Math.max(Math.abs(x), Math.abs(y)))
      );
    }
    for (const i of s.free) {
      const k = i % 6;
      if (k < 3) {
        const j = (i - k) / 2 + k;
        measure(a.displacement[j]!, b.displacement[j]!, tol.displacement);
      }
      measure(a.velocity[i]!, b.velocity[i]!, k < 3 ? tol.velocity : angularVelocityTolerance);
    }
    for (let node = 0; node < freeRotations.length; node++)
      if (freeRotations[node]) {
        const scale =
          rotationTolerance +
          tol.relative * Math.max(magnitude(a.rotation, node), magnitude(b.rotation, node));
        error = Math.max(error, distance(a.rotation, b.rotation, node) / scale);
      }
    for (const i of turningSupports) {
      const divisor = method === 'sdirk2' ? 3 : 1;
      for (let j = i; j < i + 3; j++) {
        const x = a.velocity[j]!,
          y = b.velocity[j]!;
        const scale = angularVelocityTolerance + tol.relative * Math.max(Math.abs(x), Math.abs(y));
        error = Math.max(error, (divisor * Math.abs(x - y)) / scale);
      }
    }
    for (const [i, x] of a.plasticHistory.entries()) measure(x, b.plasticHistory[i]!, tol.strain);
    if ('interfaces' in a && 'interfaces' in b) {
      for (const [opt, x, y] of [
        [a.selfContact, a.lastContact, b.lastContact],
        [a.sphereContact, a.lastSphereContact, b.lastSphereContact],
      ] as const) {
        if (!opt || (!opt.friction && !opt.normalDamping)) continue;
        const floor = options.contactEnergyTolerance ?? 1e-6;
        for (const key of ['dampingDissipation', 'frictionDissipation', 'elastic'] as const)
          measure(x?.[key] ?? 0, y?.[key] ?? 0, floor);
        // A shear reversal can leave total stored energy unchanged.
        // Compare vectors at common stations on the same panel pair.
        if (opt.memory === 'elastic' && x && y) {
          const key = (p: (typeof x.points)[number]) =>
            'sphere' in p
              ? [p.sphere, p.target].join('/')
              : [p.source, p.station, p.target].join('/');
          const fine = new Map(y.points.map((p) => [key(p), p.shear?.elasticSlip] as const));
          for (const p of x.points) {
            const other = fine.get(key(p));
            if (p.shear && other)
              for (let k = 0; k < 3; k++)
                measure(p.shear.elasticSlip[k]!, other[k]!, tol.displacement);
          }
        }
      }
    }
    if (
      'interfaces' in a &&
      'interfaces' in b &&
      'interfaces' in start &&
      'interfaces' in mid &&
      a.interfaces.length
    ) {
      const first = cohesiveOpenings(start),
        middle = cohesiveOpenings(mid),
        last = cohesiveOpenings(b);
      for (const [i, x] of a.separationHistory.entries()) {
        const law = a.interfaces[Math.floor(i / 4)]!,
          y = b.separationHistory[i]!;
        measure(x, y, separationTolerance);
        if (law.sliding) {
          for (let j = 0; j < 3; j++)
            measure(
              a.slidingHistory[4 * i + j]!,
              b.slidingHistory[4 * i + j]!,
              separationTolerance
            );
          // Normalize cumulative frictional work by fracture energy.
          measure(
            a.slidingHistory[4 * i + 3]! / law.fractureEnergy,
            b.slidingHistory[4 * i + 3]! / law.fractureEnergy,
            damageTolerance
          );
        }
        measure(1 - cohesiveRemaining(law, x), 1 - cohesiveRemaining(law, y), damageTolerance);
        // A fully released contact point has no remaining damage to localize.
        if ((law.sliding || a.selfContact) && y >= law.failure) continue;
        // The two endpoint histories can agree while missing a peak between
        // samples. Refine on a concave quadratic estimate, but commit only
        // values attained by a converged solve.
        const left = middle[i]! - first[i]!,
          right = last[i]! - middle[i]!;
        const linear = 3 * left - right,
          quadratic = 2 * (right - left);
        if (linear > 0 && linear + 2 * quadratic < 0) {
          const t = -linear / (2 * quadratic);
          const peak = first[i]! + 0.5 * linear * t;
          if (peak > y) {
            measure(peak, y, separationTolerance);
            measure(
              1 - cohesiveRemaining(law, peak),
              1 - cohesiveRemaining(law, y),
              damageTolerance
            );
          }
        }
      }
    }
    return error;
  }

  function targetAt(i: number, t: number) {
    const fraction = t / dt;
    return (1 - fraction) * s.previousTarget[i]! + fraction * s.prescribed[i]!;
  }
  function stage(work: Model, h: number, t: number, report: AdaptiveStepReport) {
    for (let i = 0; i < s.prescribed.length; i++) work.prescribed[i] = targetAt(i, t);
    if ('wrenchState' in work && work.wrenchState && 'wrenchState' in s && s.wrenchState) {
      const { previousAt, at } = s.wrenchState;
      for (let i = 0; i < at.length; i++)
        work.wrenchState.at[i] = (1 - t / dt) * previousAt[i]! + (t / dt) * at[i]!;
    }
    if ('sliderState' in work && work.sliderState && 'sliderState' in s && s.sliderState) {
      const { previous, target } = s.sliderState;
      for (let i = 0; i < target.length; i++)
        work.sliderState.target[i] = (1 - t / dt) * previous[i]! + (t / dt) * target[i]!;
    }
    report.solves++;
    if (work.type === 'spatial-beam') stepSpatialBeam(work, h, newton);
    else if (work.type === 'sparse-spatial-beam') stepSparseSpatialBeam(work, h, newton);
    else if (work.type === 'spatial-shell') stepSpatialShell(work, h, newton);
    else stepSparseSpatialShell(work, h, newton);
  }

  function checkTurn(omega: number[], h: number) {
    if (h * Math.hypot(...omega) >= Math.PI - 1e-8)
      throw new InvalidDeformation('Reduce the spatial angular increment');
  }
  function integrate(start: Model, h: number, target: number, report: AdaptiveStepReport) {
    const work = fork(start);
    // Bound the entire trial, including the extrapolated interval between
    // SDIRK stages. The backward Euler solver uses a principal logarithm.
    for (let a = 0; a < freeRotations.length; a++) {
      const i = 6 * a + 3;
      if (freeRotations[a]) checkTurn(triple(start.velocity, i), h);
      else
        checkTurn(
          [0, 1, 2].map((k) => targetAt(i + k, target) - start.previousTarget[i + k]!),
          1
        );
    }
    if (method === 'backward-euler') {
      stage(work, h, target, report);
    } else {
      // Stage two uses a product of exponentials in world axes. For smooth
      // angular rates the first omitted commutator is third order in h.
      const diagonal = gamma * h,
        ratio = (1 - gamma) / gamma;
      stage(work, diagonal, target - (1 - gamma) * h, report);
      const bodySpin = 'rotaryRule' in work && work.rotaryRule === 'chrono-10';
      const distributed =
        'lumpedRemainder' in work && work.lumpedRemainder && !('interfaces' in start)
          ? stageBeamMomenta(start, work, ratio)
          : undefined;
      for (let i = 0; i < work.displacement.length; i++) {
        const u = start.displacement[i]!;
        work.displacement[i] = u + ratio * (work.displacement[i]! - u);
      }
      for (let a = 0; a < freeRotations.length; a++) {
        const i = 6 * a + 3;
        const momentum = (model: Model) =>
          nodeMomentum(
            model,
            a,
            orientation(model.rotation, a),
            triple(model.velocity, i - 3),
            triple(model.velocity, i)
          );
        const coupled = !distributed && work.eccentric && momentum(work);
        if (freeRotations[a]) {
          const omega = triple(work.velocity, i);
          checkTurn(omega, h);
          const initial = orientation(start.rotation, a);
          const next = advanceOrientation(initial, omega, (1 - gamma) * h);
          if (bodySpin && freeRotations[a] === 3) {
            work.velocity.set(
              stageBodySpin(
                triple(start.velocity, i),
                initial,
                omega,
                orientation(work.rotation, a),
                next,
                ratio
              ),
              i
            );
          } else if (!distributed && !coupled && work.rotaryProducts && freeRotations[a] === 3) {
            // The rotational equation advances world angular momentum.
            // The base orientation changes between the stages. Extrapolate
            // that conserved variable, then solve J(next) ω = L at the new base.
            const old = rotaryMomentum(start, a, initial, triple(start.velocity, i));
            const stageOne = rotaryMomentum(work, a, orientation(work.rotation, a), omega);
            const momentum = old.map((v, k) => v + ratio * (stageOne[k]! - v));
            work.velocity.set(rotaryVelocity(work, a, next, momentum), i);
          }
          work.rotation.set(next, 4 * a);
        } else {
          // A prescribed rotation vector can change direction over the ramp.
          // Evaluate its exponential at the actual base of the second stage.
          const at = (t: number) =>
            advanceOrientation(
              [1, 0, 0, 0],
              [0, 1, 2].map((k) => targetAt(i + k, t)),
              1
            );
          const q = at(target - diagonal);
          work.previousTarget.set(
            [0, 1, 2].map((k) => targetAt(i + k, target - diagonal)),
            i
          );
          work.rotation.set(q, 4 * a);
          const previous = at(target - 2 * diagonal);
          work.velocity.set(
            sphericalError(q, previous).map((x) => x / diagonal),
            i
          );
        }
        if (coupled) {
          // At the synthetic stage base, transport both conserved momenta.
          // Velocities about an offset node depend on the new orientation.
          const old = momentum(start);
          const extrapolate = (x: number[], y: number[]) =>
            x.map((v, k) => v + ratio * (y[k]! - v));
          work.velocity.set(
            coupledVelocity(
              work,
              a,
              orientation(work.rotation, a),
              extrapolate(old.linear, coupled.linear),
              extrapolate(old.spin, coupled.spin)
            ),
            i - 3
          );
        }
      }
      if (!work.eccentric)
        for (const i of start.free) {
          // The effective inertia about a fixed hinge axis is constant.
          if (
            (bodySpin || work.rotaryProducts) &&
            i % 6 >= 3 &&
            freeRotations[Math.floor(i / 6)] === 3
          )
            continue;
          const v = start.velocity[i]!;
          work.velocity[i] = v + ratio * (work.velocity[i]! - v);
        }
      stage(distributed ?? work, diagonal, target, report);
    }
    for (let a = 0; a < freeRotations.length; a++)
      if (freeRotations[a]) checkTurn(triple(work.velocity, 6 * a + 3), h);
    work.time = start.time + h;
    return work;
  }
  function commit(accepted: Model) {
    if (s.faceState && accepted.faceState)
      s.faceState.multipliers.set(accepted.faceState.multipliers);
    if ('wrenchState' in s && s.wrenchState && 'wrenchState' in accepted && accepted.wrenchState) {
      s.wrenchState.previous.set(accepted.wrenchState.previous);
      s.wrenchState.previousAt.set(accepted.wrenchState.previousAt);
    }
    if ('sliderState' in s && s.sliderState && 'sliderState' in accepted && accepted.sliderState) {
      s.sliderState.previous.set(accepted.sliderState.previous);
      s.sliderState.multipliers.set(accepted.sliderState.multipliers);
    }
    s.rotation.set(accepted.rotation);
    s.plasticHistory.set(accepted.plasticHistory);
    s.previousTarget.set(accepted.previousTarget);
    s.previousTorque.set(accepted.previousTorque);
    if (s.eccentric && accepted.eccentric)
      s.eccentric.previousGravity.set(accepted.eccentric.previousGravity);
    if ('interfaces' in s && 'interfaces' in accepted) {
      s.previousPressure.set(accepted.previousPressure);
      if (s.surfaceState && accepted.surfaceState)
        s.surfaceState.previous.set(accepted.surfaceState.previous);
      s.separationHistory.set(accepted.separationHistory);
      s.slidingHistory.set(accepted.slidingHistory);

      if (accepted.lastContact) s.lastContact = accepted.lastContact;
      if (accepted.lastSphereContact) s.lastSphereContact = accepted.lastSphereContact;
    }
  }
  return { difference, integrate, commit };
}
