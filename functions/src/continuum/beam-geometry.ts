import { cross, length, sub, unit } from '../collision/vector';
import { fields, scalar, vector } from './common';
import { beamProfile, matrixProfile } from './tapered-beam';
import type { FpmBeamElement } from './beam-fpm';
import { beamShear } from './timoshenko';
import type { BeamElement } from './frame';

/** Validate section data and construct a right-handed reference basis. */
export function beamGeometry(beam: BeamElement, points: number[][]) {
  const properties = ['area', 'density', 'young', 'shear', 'iy', 'iz', 'torsion'] as const;
  const keys = [
    'shearRigidity',
    'elasticAngle',
    'massAngle',
    'iyz',
    'shearCoupling',
    'massProduct',
    'elasticCenter',
    'shearCenter',
    'massCenter',
    'massInertia',
    ...properties,
  ];
  fields('beam', beam, ['nodes', 'up', 'endSection', ...keys]);
  for (const key of properties) scalar(key, beam[key]);
  const { ids, edge, length: l, basis } = reference(beam, points);
  const transverse = beamShear(beam, l);
  let profile;
  if (
    beam.endSection !== undefined ||
    beam.elasticCenter !== undefined ||
    beam.shearCenter !== undefined ||
    beam.massCenter !== undefined ||
    beam.massInertia !== undefined ||
    beam.elasticAngle !== undefined ||
    beam.massAngle !== undefined ||
    beam.iyz !== undefined ||
    beam.shearCoupling !== undefined ||
    beam.massProduct !== undefined
  ) {
    if (!transverse && beam.shearCoupling !== undefined)
      throw new RangeError('shearCoupling requires shearRigidity');
    if (
      !transverse &&
      (beam.endSection !== undefined ||
        beam.elasticCenter !== undefined ||
        beam.shearCenter !== undefined)
    )
      throw new RangeError('Beam taper and elastic or shear center offsets require shearRigidity');
    if (beam.endSection !== undefined) fields('endSection', beam.endSection, keys);
    const end = { ...beam, ...beam.endSection };
    for (const key of properties) scalar('endSection.' + key, end[key]);
    profile = beamProfile(beam, end, l);
  }
  return { ids, edge, length: l, basis, transverse, profile };
}

function reference(beam: BeamElement | FpmBeamElement, points: number[][]) {
  const ids = beam.nodes;
  if (!Array.isArray(ids) || ids.length !== 2 || ids[0] === ids[1])
    throw new RangeError('Expected two distinct beam nodes');
  for (const id of ids)
    if (!Number.isInteger(id) || id < 0 || id >= points.length)
      throw new RangeError('Invalid beam node');
  const edge = sub(points[ids[1]!]!, points[ids[0]!]!);
  const l = scalar('beam length', length(edge));
  const x = unit(edge)!;
  const up = unit(vector('up', beam.up));
  const z = up && unit(cross(x, up), 1e-12);
  if (!z) throw new RangeError('Beam up must be transverse to its axis');
  const basis = [x, cross(z, x), z];
  return { ids, edge, length: l, basis };
}

/** Shared reference basis and constitutive data for conventional or FPM input. */
export function memberGeometry(beam: BeamElement | FpmBeamElement, points: number[][]) {
  if (beam && typeof beam === 'object' && 'rigidityMatrix' in beam) {
    const geometry = reference(beam, points);
    return { ...geometry, transverse: undefined, profile: matrixProfile(beam, geometry.length) };
  }
  return beamGeometry(beam, points);
}
