/**
 * Per-collider Chrono Smooth Contact (SMC) material laws:
 * - Normal force models: Hertz + Tsuji-Tanaka-Ishida viscoelastic damping,
 *   Flores hysteresis damping, and Silbert-Luding Hooke linear compliance.
 * - Adhesion models: Constant force and DMT (2 * pi * R* * deltaGamma).
 * - Tangential Mindlin elastic stick-slip displacement history.
 */
import type { ColliderRecord, ShapeDescriptor, World } from '@danielsimonjr/physjs-core';
import { add, dot, length, scale, sub, type Vec } from '../collision/vector';

/** SMC normal force law selector. */
export type SmcForceModel = 'hertz' | 'hooke' | 'flores';
/** SMC tangential displacement history selector. */
export type SmcTangentialModel = 'none' | 'oneStep' | 'multiStep';
/** SMC adhesion law selector. */
export type SmcAdhesionModel = 'constant' | 'dmt';

/** Resolved composite SMC properties for an active contact pair. */
export interface SmcPairParams {
  readonly eEff: number;
  readonly gEff: number;
  readonly rEff: number;
  readonly mEff: number;
  readonly restitution: number;
  readonly adhesionForce: number;
  readonly forceModel: SmcForceModel;
  readonly tangentialModel: SmcTangentialModel;
  readonly characteristicVelocity: number;
}

/** Evaluated normal and tangential stiffness/damping coefficients at overlap `depth`. */
export interface SmcPointEvaluation {
  readonly fnElastic: number;
  readonly sn: number;
  readonly cn: number;
  readonly kt: number;
  readonly ct: number;
  readonly adhesionForce: number;
}

const DEFAULT_POISSON = 0.3;
const DEFAULT_CHAR_VELOCITY = 1;
const DEFAULT_CHAR_RADIUS = 0.05;
const SQRT_5_6 = Math.sqrt(5 / 6);

/** Local surface curvature radius of a shape, or `Infinity` for flat facets. */
export function shapeCurvatureRadius(shape: ShapeDescriptor): number {
  switch (shape.type) {
    case 'sphere':
    case 'circle':
    case 'capsule':
    case 'capsule2d':
    case 'cylinder':
    case 'cone':
      return shape.radius;
    case 'roundedCylinder':
    case 'roundedCone':
      return shape.radius + shape.borderRadius;
    case 'roundedBox':
    case 'roundedRectangle':
    case 'roundedPolygon':
    case 'roundedTriangle':
    case 'roundedConvexPolyhedron':
      return shape.borderRadius;
    default:
      return Infinity;
  }
}

/**
 * Resolve composite SMC parameters for a pair of colliders.
 * Returns `undefined` if neither collider opts into finite `youngModulus`.
 */
export function resolveSmcPair(
  world: World,
  colA: ColliderRecord,
  colB: ColliderRecord,
  invMassA: number,
  invMassB: number,
  restitution: number,
  adhesionCoeff: number
): SmcPairParams | undefined {
  if (colA.youngModulus === undefined && colB.youngModulus === undefined) return undefined;
  const eA = colA.youngModulus ?? Infinity;
  const eB = colB.youngModulus ?? Infinity;
  if (!Number.isFinite(eA) && !Number.isFinite(eB)) return undefined;

  const nuA = colA.poissonRatio ?? DEFAULT_POISSON;
  const nuB = colB.poissonRatio ?? DEFAULT_POISSON;
  const invE =
    (Number.isFinite(eA) ? (1 - nuA * nuA) / eA : 0) +
    (Number.isFinite(eB) ? (1 - nuB * nuB) / eB : 0);
  const invG =
    (Number.isFinite(eA) ? (2 * (2 - nuA) * (1 + nuA)) / eA : 0) +
    (Number.isFinite(eB) ? (2 * (2 - nuB) * (1 + nuB)) / eB : 0);
  if (!(invE > 0) || !(invG > 0)) return undefined;

  const eEff = 1 / invE;
  const gEff = 1 / invG;
  const opts = world.solver.options;
  const rA = shapeCurvatureRadius(colA.shape);
  const rB = shapeCurvatureRadius(colB.shape);
  const invR = (Number.isFinite(rA) ? 1 / rA : 0) + (Number.isFinite(rB) ? 1 / rB : 0);
  const rEff = invR > 0 ? 1 / invR : (opts?.characteristicRadius ?? DEFAULT_CHAR_RADIUS);

  const invM = invMassA + invMassB;
  const mEff = invM > 0 ? 1 / invM : 1;

  const adhesionModel: SmcAdhesionModel = opts?.adhesionModel ?? 'constant';
  const adhesionForce =
    adhesionModel === 'dmt' ? 2 * Math.PI * rEff * adhesionCoeff : adhesionCoeff;

  return {
    eEff,
    gEff,
    rEff,
    mEff,
    restitution,
    adhesionForce,
    forceModel: opts?.contactForceModel ?? 'hertz',
    tangentialModel: opts?.tangentialDisplacementModel ?? 'multiStep',
    characteristicVelocity: opts?.characteristicImpactVelocity ?? DEFAULT_CHAR_VELOCITY,
  };
}

/** Evaluate SMC elastic force, tangent stiffness, and normal/tangential damping at `depth > 0`. */
export function evaluateSmc(
  pair: SmcPairParams,
  depth: number,
  impactSpeed: number
): SmcPointEvaluation {
  if (!(depth > 0)) {
    return { fnElastic: 0, sn: 0, cn: 0, kt: 0, ct: 0, adhesionForce: 0 };
  }
  const { eEff, gEff, rEff, mEff, restitution: e, adhesionForce, forceModel } = pair;
  const beta =
    e >= 1
      ? 0
      : e <= 0
        ? 1
        : -Math.log(e) / Math.sqrt(Math.log(e) * Math.log(e) + Math.PI * Math.PI);

  if (forceModel === 'hooke') {
    const vc = pair.characteristicVelocity;
    const sqrtR = Math.sqrt(rEff);
    const kn =
      (16 / 15) * sqrtR * eEff * Math.pow((15 * mEff * vc * vc) / (16 * sqrtR * eEff), 0.2);
    const fnElastic = kn * depth;
    const cn = 2 * beta * Math.sqrt(kn * mEff);
    const kt = (2 / 7) * kn;
    const ct = 2 * beta * Math.sqrt(kt * mEff);
    return { fnElastic, sn: kn, cn, kt, ct, adhesionForce };
  }

  const a = Math.sqrt(rEff * depth);
  const fnElastic = (4 / 3) * eEff * a * depth;
  const sn = 2 * eEff * a;
  const kt = 8 * gEff * a;
  const ct = 2 * SQRT_5_6 * beta * Math.sqrt(kt * mEff);

  let cn: number;
  if (forceModel === 'flores' && e > 1e-4) {
    // Floor impactSpeed by the equivalent elastic separation speed sqrt(2*U/mEff)
    // so an initially overlapped contact at rest does not blow up the Flores dashpot.
    const vElastic = Math.sqrt((4 * fnElastic * depth) / (5 * mEff));
    const v0 = Math.max(impactSpeed, vElastic);
    cn = v0 > 0 ? ((8 * (1 - e)) / (5 * e * v0)) * fnElastic : 0;
  } else {
    cn = 2 * SQRT_5_6 * beta * Math.sqrt(sn * mEff);
  }

  return { fnElastic, sn, cn, kt, ct, adhesionForce };
}

/**
 * Project a cached world-space tangential shear vector onto the new contact tangent plane
 * while preserving its length across small contact normal rotations (Luding/Chrono).
 */
export function projectShear(
  prevShear: readonly [number, number, number],
  normal: Vec
): [number, number, number] {
  const prevLen = length(prevShear);
  if (!(prevLen > 1e-15)) return [0, 0, 0];
  const proj = sub(prevShear, scale(normal, dot(prevShear, normal)));
  const projLen = length(proj);
  if (!(projLen > 1e-12)) return [0, 0, 0];
  const rescaled = scale(proj, prevLen / projLen);
  return [rescaled[0]!, rescaled[1]!, rescaled[2]!];
}

/**
 * Advance Mindlin tangential displacement history over one step and clamp on Coulomb slip
 * so accumulated elastic shear never winds up during steady sliding.
 */
export function updateShearHistory(
  projShear: readonly [number, number, number],
  t1: Vec,
  t2: Vec,
  vt1: number,
  vt2: number,
  dt: number,
  kt: number,
  tangentialImpulseNorm: number,
  frictionLimit: number,
  model: SmcTangentialModel
): [number, number, number] {
  if (model !== 'multiStep') return [0, 0, 0];
  if (!(frictionLimit > 0) || !(kt > 0)) return [0, 0, 0];
  const delta = add(scale(t1, vt1 * dt), scale(t2, vt2 * dt));
  const trial = add(projShear, delta);
  const trialLen = length(trial);
  if (!(trialLen > 1e-15)) return [0, 0, 0];
  const maxShear = frictionLimit / (dt * kt);
  if (tangentialImpulseNorm >= frictionLimit - 1e-12 && trialLen > maxShear) {
    const clamped = scale(trial, maxShear / trialLen);
    return [clamped[0]!, clamped[1]!, clamped[2]!];
  }
  return [trial[0]!, trial[1]!, trial[2]!];
}
