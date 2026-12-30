// Shared reference integration data for the spatial FPM laws.
import { massRule, matrixShapes, type BeamProfile } from './tapered-beam';
import {
  cosseratLaw,
  cosseratTrial,
  type CosseratLaw,
  type CosseratPlasticity,
  type CosseratResponse,
} from './cosserat';
import type { SpatialMember } from './spatial-element';
import type { beamDifferential, Vector } from './beam-differential';
import { sectionEnergy } from './section-differential';
import { scalar, fields } from './common';

type M = number[][];
type Plastic = NonNullable<CosseratLaw['plasticity']>;
export interface FpmPlasticLaw {
  readonly historyRule: CosseratLaw['historyRule'];
  readonly start: Plastic;
  readonly end: Plastic;
  readonly count: number;
}

/** Trial return at a material station, before any global state transfer. */
export interface FpmPlasticStation extends CosseratResponse {
  /** Fraction of reference length and weight in metres. */
  readonly t: number;
  readonly weight: number;
}

export function fpmPlasticLaw(
  profile: BeamProfile,
  start: CosseratPlasticity,
  end: Partial<CosseratPlasticity> | undefined,
  offset: number,
  historyRule: CosseratLaw['historyRule'] = 'converged'
): FpmPlasticLaw {
  if (end !== undefined)
    fields('FPM endPlasticity', end, ['yield', 'hardening', 'kinematicHardening']);
  const compile = (plasticity: CosseratPlasticity) =>
    cosseratLaw(
      undefined,
      {
        rigidityMatrix: profile.start.rigidityMatrix!,
        endRigidityMatrix: profile.end.rigidityMatrix!,
        plasticity,
      },
      offset
    ).plasticity!;
  let count = 0;
  massRule(profile, () => count++);
  const first = compile(start);
  return {
    historyRule,
    start: first,
    end: end === undefined ? first : compile({ ...start, ...end }),
    count,
  };
}

function stationLaw(law: FpmPlasticLaw, t: number, C: M): CosseratLaw {
  const mix = (key: 'yield' | 'hardening' | 'kinematicHardening') =>
    law.start[key].map((x, i) => (1 - t) * x + t * law.end[key][i]!);
  return {
    rigidity: C.map((row, i) => row[i]!),
    rigidityMatrix: C,
    momentRule: 'variational',
    historyRule: law.historyRule,
    plasticity: {
      yield: mix('yield'),
      hardening: mix('hardening'),
      kinematicHardening: mix('kinematicHardening'),
      offset: law.start.offset,
    },
  };
}

export interface Station {
  law?: CosseratLaw;
  t: number;
  weight: number;
  shape: M;
  strain: M;
  mass: number;
  offset: number[];
  tensor: M;
  damping?: M;
}

// Keep compiled quadrature out of the checkpoint identity. A reconstructed
// beam retains the reference profile, mass rule and damping factors.
const cache = new WeakMap<SpatialMember, Station[]>();
export function fpmStations(member: SpatialMember) {
  const cached = cache.get(member);
  if (cached) return cached;
  const profile = member.profile!,
    factors = member.dynamics?.factors;
  const points: Station[] = [];
  massRule(profile, (t, w) => {
    const {
      shape,
      strain,
      massMatrix: m,
      rigidityMatrix: C,
    } = matrixShapes(profile, member.length, t);
    const mu = m[0]![0]!,
      y = -m[0]![5]! / mu,
      z = m[0]![4]! / mu;
    // The consistent reference operator acts at the line. Evolve world
    // linear momentum at the centroid and spin about that centroid.
    const yy = m[4]![4]! - mu * z * z,
      zz = m[5]![5]! - mu * y * y,
      h = m[4]![5]! + mu * y * z;
    const b = factors?.[0].map((v, i) => (1 - t) * v + t * factors[1][i]!);
    const damping =
      b && C.map((r, i) => r.map((v, j) => scalar('FPM damping', b[i]! * v * b[j]!, 'finite')));
    points.push({
      t,
      weight: w * member.length,
      shape,
      strain,
      mass: mu,
      offset: [0, y, z],
      tensor: [
        [yy + zz, 0, 0],
        [0, yy, h],
        [0, h, zz],
      ],
      ...(damping && { damping }),
      ...(member.fpmPlastic && { law: stationLaw(member.fpmPlastic, t, C) }),
    });
  });
  if (member.fpmPlastic) points.sort((a, b) => a.t - b.t);
  cache.set(member, points);
  return points;
}

/** Assemble the incremental potential from accepted histories. The
 * corotating deformation already removes the rigid motion of end A, so
 * the final six columns of each strain operator are sufficient. */
export function fpmTrial(
  D: ReturnType<typeof beamDifferential>,
  member: SpatialMember,
  d: Vector,
  history: Float64Array
) {
  const stations: FpmPlasticStation[] = [];
  let energy = D.variable(0),
    axialForce = 0,
    torsionMoment = 0;
  for (const [j, p] of fpmStations(member).entries()) {
    const strain = p.strain.map((row) =>
      d.reduce((sum, x, i) => D.linear(sum, x, row[6 + i]!), D.variable(0))
    );
    const response = cosseratTrial(p.law!, D.values(strain), history, j, p.t);
    stations.push({ ...response, t: p.t, weight: p.weight });
    // The elastic part is reported separately. Derivatives come from the
    // incremental potential, with the material and geometric tangent terms.
    energy = D.linear(energy, sectionEnergy(D, strain, response, p.weight), 2);
    energy[0]! += 2 * p.weight * response.elastic;
    for (const [i, value] of response.stress.entries()) {
      axialForce += p.weight * value * p.strain[i]![6]!;
      torsionMoment += p.weight * value * p.strain[i]![9]!;
    }
  }
  return { energy, axialForce, torsionMoment, stations };
}
