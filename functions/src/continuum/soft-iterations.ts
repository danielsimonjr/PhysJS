import { SOLVER_DEFAULTS, type World } from '@danielsimonjr/physjs-core';

export function checkSoftIterations(
  world: World,
  extra: number,
  base = world.solver.options?.iterations ?? SOLVER_DEFAULTS.iterations
) {
  if (!Number.isSafeInteger(extra) || extra < 0 || !Number.isSafeInteger(extra + base))
    throw new RangeError('additionalPgsIterations must be a nonnegative safe integer');
}
