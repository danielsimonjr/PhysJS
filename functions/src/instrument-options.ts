/** Shared validation for synchronous reads and acquisition configuration. */
import type { InteractionGroups } from '@danielsimonjr/physjs-core';
import type { ScanOptions, RadarOptions, DepthOptions } from './instruments';
import { scalar, fields } from './continuum/common';
import { readValue } from './world/validate';

function mask(groups?: InteractionGroups): void {
  if (groups === undefined) return;
  fields('groups', groups, ['membership', 'filter']);
  for (const value of [groups.membership, groups.filter]) {
    if (!Number.isInteger(value) || value < 0 || value > 0xffffffff)
      throw new RangeError('Expected unsigned 32-bit masks');
  }
}

function dimensions(width: number, height: number): void {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 1 ||
    height < 1 ||
    width * height > 4194304
  )
    throw new RangeError('Expected 1 to 4194304 rays per frame');
}

const SCAN_FIELDS = ['azimuths', 'elevations', 'minRange', 'maxRange', 'groups'];

/** Validate and resolve scanning instrument options. */
export function readScanOptions(options: ScanOptions, radar: boolean) {
  fields(radar ? 'radar' : 'lidar', options, radar ? [...SCAN_FIELDS, 'carrierHz'] : SCAN_FIELDS);
  if (radar) scalar('carrierHz', (options as RadarOptions).carrierHz);
  const { azimuths, elevations = [0], minRange = 0, maxRange, groups } = options;
  dimensions(azimuths.length, elevations.length);
  scalar('maxRange', maxRange);
  scalar('minRange', minRange, 'nonNegative');
  if (minRange > maxRange) throw new RangeError('minRange exceeds maxRange');
  const az = readValue('azimuths', azimuths, { components: azimuths.length, rule: 'finite' });
  const el = readValue('elevations', elevations, { components: elevations.length, rule: 'finite' });
  if (el.some((angle) => Math.abs(angle) > Math.PI / 2))
    throw new RangeError('Elevation outside [-π/2, π/2]');
  mask(groups);
  return { azimuths: az, elevations: el, minRange, maxRange, groups };
}

/** Validate and resolve depth sensor settings. */
export function readDepthOptions(options: DepthOptions) {
  fields('depth', options, ['width', 'height', 'verticalFov', 'near', 'far', 'groups']);
  const { width, height, verticalFov, near = 0, far, groups } = options;
  dimensions(width, height);
  scalar('verticalFov', verticalFov);
  scalar('near', near, 'nonNegative');
  scalar('far', far);
  if (verticalFov >= Math.PI || near >= far) throw new RangeError('Invalid pinhole frustum');
  mask(groups);
  return { width, height, verticalFov, near, far, groups };
}
