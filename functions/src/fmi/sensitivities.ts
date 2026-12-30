import { valueCount, type Fmi3Description, type Fmi3Variable } from './description';
import type { Fmi3Component } from './instance';

type Seed = Float64Array | readonly number[];

function copyResult(result: Float64Array, width: number) {
  if (
    !(result instanceof Float64Array) ||
    result.length !== width ||
    !result.every(Number.isFinite)
  )
    throw new RangeError('invalid FMI derivative result');
  return new Float64Array(result);
}

/** Products at the current communication point or accepted model-exchange state. */
export function sensitivities(
  model: Fmi3Description,
  instance: Fmi3Component,
  variable: (name: string) => Fmi3Variable,
  check: () => void
) {
  function ports(names: readonly string[]) {
    if (!Array.isArray(names) || !names.length) throw new RangeError('empty FMI derivative list');
    const refs = new Set<number>();
    let width = 0;
    for (const name of names) {
      const v = variable(name);
      if ((v.type !== 'Float64' && v.type !== 'Float32') || v.variability !== 'continuous')
        throw new TypeError('expected continuous real FMI variable ' + name);
      if (refs.has(v.reference)) throw new TypeError('repeated FMI derivative reference');
      refs.add(v.reference);
      const n = valueCount(v);
      width += n;
      if (!n || width > 0xffffffff) throw new RangeError('invalid FMI derivative width');
    }
    return { refs: Uint32Array.from(refs), width };
  }
  function product(
    unknowns: readonly string[],
    knowns: readonly string[],
    direction: 'forward' | 'reverse' | 'auto'
  ) {
    check();
    const y = ports(unknowns),
      x = ports(knowns);
    const forward = model.providesDirectionalDerivatives && instance.getDirectionalDerivative;
    const reverse = model.providesAdjointDerivatives && instance.getAdjointDerivative;
    const adjoint =
      direction === 'reverse' ||
      (direction === 'auto' && !!reverse && (y.width < x.width || !forward));
    const method = adjoint ? reverse : forward;
    if (!method)
      throw new TypeError(
        adjoint ? 'unsupported FMI adjoint derivative' : 'unsupported FMI directional derivative'
      );
    const evaluate = method.bind(instance);
    const input = adjoint ? y.width : x.width;
    const output = adjoint ? x.width : y.width;
    function apply(seed: Seed): Float64Array {
      if (seed.length !== input) throw new RangeError('incorrect FMI derivative seed length');
      const data = new Float64Array(input);
      for (let i = 0; i < input; i++) {
        if (!Number.isFinite(seed[i])) throw new RangeError('non-finite FMI derivative seed');
        data[i] = seed[i]!;
      }
      return copyResult(evaluate(y.refs, x.refs, data, output), output);
    }
    return { apply, input, output, adjoint, rows: y.width, columns: x.width };
  }
  return {
    /** Time derivatives of co-simulation outputs in request order. */
    outputDerivatives(requests: readonly (readonly [name: string, order: number])[]) {
      check();
      const max = model.maxOutputDerivativeOrder;
      if (!max || !instance.getOutputDerivatives)
        throw new TypeError('unsupported FMI output derivatives');
      if (!Array.isArray(requests) || !requests.length)
        throw new RangeError('empty FMI derivative list');
      let width = 0;
      const pairs: [number, number][] = [];
      for (const [name, order] of requests) {
        if (!Number.isInteger(order) || order < 1 || order > max || order > 0x7fffffff)
          throw new RangeError('invalid FMI output derivative order');
        const v = variable(name);
        if (
          v.causality !== 'output' ||
          v.variability !== 'continuous' ||
          (v.type !== 'Float32' && v.type !== 'Float64')
        )
          throw new TypeError('expected a continuous real FMI output');
        const n = valueCount(v);
        width += n;
        if (!n || width > 0xffffffff) throw new RangeError('invalid FMI derivative width');
        pairs.push([v.reference, order]);
      }
      return copyResult(instance.getOutputDerivatives(pairs, width), width);
    },
    /** Compute J times a perturbation in knowns, in flattened variable order. */
    directionalDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed) {
      return product(unknowns, knowns, 'forward').apply(seed);
    },
    /** Compute the transpose of J times a weighting of the unknowns. */
    adjointDerivative(unknowns: readonly string[], knowns: readonly string[], seed: Seed) {
      return product(unknowns, knowns, 'reverse').apply(seed);
    },
    /** Assemble the dense matrix, choosing the smaller available set of basis products. */
    jacobian(unknowns: readonly string[], knowns: readonly string[]) {
      const { apply, input, output, adjoint, rows, columns } = product(unknowns, knowns, 'auto');
      if (rows * columns > 0xffffffff) throw new RangeError('FMI Jacobian is too large');
      const data = new Float64Array(rows * columns);
      const seed = new Float64Array(input);
      for (let i = 0; i < input; i++) {
        seed[i] = 1;
        const result = apply(seed);
        seed[i] = 0;
        if (adjoint) data.set(result, i * columns);
        else for (let j = 0; j < output; j++) data[j * columns + i] = result[j]!;
      }
      return { rows, columns, data };
    },
  };
}
