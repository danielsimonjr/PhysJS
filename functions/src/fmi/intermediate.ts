import type { Fmi3Description, Fmi3Variable } from './description';
import {
  readArrayValue,
  readValue,
  setter,
  type Fmi3Instance,
  type Fmi3Step,
  type Fmi3Values,
} from './instance';

/** Data supplied by the FMU while it is in Intermediate Update Mode. */
export interface Fmi3IntermediatePoint {
  readonly time: number;
  readonly setRequested: boolean;
  readonly getAllowed: boolean;
  readonly stepFinished: boolean;
  readonly canReturnEarly: boolean;
}

/** Binding contract. Keep the callback synchronous and propagate any error after leaving native code. */
export interface Fmi3IntermediateBinding {
  /** The value references supplied to fmi3InstantiateCoSimulation. */
  readonly references: ArrayLike<number>;
  doStep(
    start: number,
    dt: number,
    noRestore: boolean,
    update: (point: Fmi3IntermediatePoint) => number | undefined
  ): Fmi3Step;
}

export interface Fmi3IntermediateSample extends Fmi3IntermediatePoint {
  /** Copies of all registered outputs when getAllowed, empty otherwise. */
  readonly outputs: Fmi3Values;
}

export interface Fmi3IntermediateResponse {
  readonly inputs?: Fmi3Values;
  /** Request a return within this communication step. The FMU reports the actual time reached. */
  readonly earlyReturnTime?: number;
}

export type Fmi3IntermediateUpdate = (
  sample: Fmi3IntermediateSample
) => Fmi3IntermediateResponse | void;

function validate(model: Fmi3Description, vars: (Fmi3Variable | undefined)[]) {
  if (!model.providesIntermediateUpdate)
    throw new TypeError('FMU does not provide intermediate updates');
  const seen = new Set<number>();
  return vars.map((v) => {
    if (
      !v?.intermediateUpdate ||
      v.variability !== 'continuous' ||
      (v.type !== 'Float32' && v.type !== 'Float64') ||
      (v.causality !== 'input' && v.causality !== 'output')
    )
      throw new TypeError('expected an intermediate FMI input or output');
    if (seen.has(v.reference)) throw new TypeError('duplicate intermediate FMI reference');
    seen.add(v.reference);
    return v;
  });
}

/** Select the required intermediate variables before instantiating a co-simulation unit. */
export function fmi3IntermediateReferences(model: Fmi3Description, names: readonly string[]) {
  const byName = new Map(model.variables.map((v) => [v.name, v]));
  return Uint32Array.from(
    validate(
      model,
      names.map((name) => byName.get(name))
    ),
    (v) => v.reference
  );
}

export function intermediateStep(
  model: Fmi3Description,
  unit: Fmi3Instance,
  update: Fmi3IntermediateUpdate | undefined,
  allowEarly: boolean
) {
  if (update === undefined && !unit.intermediate)
    return (start: number, dt: number, locked: boolean) => unit.doStep(start, dt, locked);
  const binding = unit.intermediate;
  if (!binding || typeof binding.doStep !== 'function' || typeof update !== 'function')
    throw new TypeError('intermediate FMI updates require both a callback and a binding');
  const refs = new Map(model.variables.map((v) => [v.reference, v]));
  const registered = validate(
    model,
    Array.from(binding.references, (r) => refs.get(r))
  );
  const inputs = new Map(registered.filter((v) => v.causality === 'input').map((v) => [v.name, v]));
  const outputs = registered.filter((v) => v.causality === 'output');
  return (start: number, dt: number, locked: boolean) => {
    const end = start + dt;
    let accepted = start,
      active = true,
      inside = false;
    // FMI 3.0.2 §4.2.2 permits a retry before the last tentative point,
    // but never before the last finished internal step.
    const tolerance = Math.min(
      dt / 2,
      8 * Number.EPSILON * Math.max(Math.abs(start), Math.abs(end))
    );
    function check(t: number, lower: number) {
      if (!Number.isFinite(t) || t < lower - tolerance || t > end + tolerance)
        throw new RangeError('invalid intermediate FMI time');
    }
    try {
      return binding.doStep(start, dt, locked, (point) => {
        if (!active || inside) throw new Error('invalid intermediate FMI callback lifetime');
        inside = true;
        try {
          const { time, setRequested, getAllowed, stepFinished, canReturnEarly } = point;
          check(time, accepted);
          if (
            ![setRequested, getAllowed, stepFinished, canReturnEarly].every(
              (x) => typeof x === 'boolean'
            )
          )
            throw new TypeError('invalid intermediate FMI flags');
          if (stepFinished) accepted = Math.max(time, accepted);
          const early =
            canReturnEarly && allowEarly && !!model.canReturnEarlyAfterIntermediateUpdate;
          const values = getAllowed
            ? Object.fromEntries(
                outputs.map((v) => [v.name, v.array ? readArrayValue(unit, v) : readValue(unit, v)])
              )
            : {};
          const response = update({
            time,
            setRequested,
            getAllowed,
            stepFinished,
            canReturnEarly: early,
            outputs: values,
          });
          if (response === undefined) return;
          if (!response || typeof response !== 'object' || 'then' in response)
            throw new TypeError('expected synchronous intermediate FMI response');
          const { earlyReturnTime, inputs: assignments } = response;
          if (earlyReturnTime !== undefined) {
            if (!early) throw new Error('intermediate FMI early return not permitted');
            check(earlyReturnTime, start);
          }
          // The importer must complete all reads before writing. Prepare the
          // entire batch before touching the FMU, including vector widths.
          const writes = Object.entries(assignments ?? {}).map(([name, value]) => {
            const v = inputs.get(name);
            if (!setRequested || !v)
              throw new Error('intermediate FMI input not permitted: ' + name);
            return setter(unit, v, value);
          });
          for (const write of writes) write();
          return earlyReturnTime;
        } finally {
          inside = false;
        }
      });
    } finally {
      active = false;
    }
  };
}
