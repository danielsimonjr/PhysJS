import type { Fmi3IntermediateBinding } from './intermediate';
import { valueCount, type Fmi3Variable } from './description';

export type Fmi3Status = 'ok' | 'warning' | 'discard' | 'error' | 'fatal';
export interface Fmi3Step {
  readonly lastSuccessfulTime: number;
  readonly eventHandlingNeeded: boolean;
  readonly terminateSimulation: boolean;
  readonly earlyReturn: boolean;
}

/** Synchronous Reference FMUs co-simulation WIT binding. */
export interface Fmi3Instance extends Fmi3Component {
  readonly intermediate?: Fmi3IntermediateBinding;
  enterEventMode?(): Fmi3Status;
  enterStepMode?(): Fmi3Status;
  updateDiscreteStates?(): {
    newDiscreteStatesNeeded: boolean;
    terminateSimulation: boolean;
    nextEventTimeDefined: boolean;
    nextEventTime?: number;
  };
  doStep(
    currentCommunicationPoint: number,
    communicationStepSize: number,
    noSetFmuStatePriorToCurrentPoint: boolean
  ): Fmi3Step;
}

/** The optional fourth argument counts scalar results for native FMI 3 arrays. */
export type FmiDerivative = (
  unknowns: Uint32Array,
  knowns: Uint32Array,
  seed: Float64Array,
  count?: number
) => Float64Array;

export interface Fmi3Component {
  getDirectionalDerivative?: FmiDerivative;
  getAdjointDerivative?: FmiDerivative;
  /** WIT reference/order pairs with optional flattened native result width. */
  getOutputDerivatives?(requests: [number, number][], count?: number): Float64Array;
  enterConfigurationMode?(): Fmi3Status;
  exitConfigurationMode?(): Fmi3Status;
  enterInitializationMode(
    tolerance: number | undefined,
    startTime: number,
    stopTime: number | undefined
  ): Fmi3Status;
  exitInitializationMode(): Fmi3Status;
  getFmuState?(): Uint8Array;
  setFmuState?(bytes: Uint8Array): Fmi3Status;
  terminate(): Fmi3Status;
  reset(): Fmi3Status;
  getFloat64(ref: Uint32Array, count?: number): Float64Array;
  getFloat32?(ref: Uint32Array, count?: number): Float32Array;
  getInt8?(ref: Uint32Array, count?: number): Int8Array;
  getUint8?(ref: Uint32Array, count?: number): Uint8Array;
  getInt16?(ref: Uint32Array, count?: number): Int16Array;
  getUint16?(ref: Uint32Array, count?: number): Uint16Array;
  getInt32?(ref: Uint32Array, count?: number): Int32Array;
  getUint32?(ref: Uint32Array, count?: number): Uint32Array;
  getInt64?(ref: Uint32Array, count?: number): BigInt64Array;
  getUint64?(ref: Uint32Array, count?: number): BigUint64Array;
  getBoolean?(ref: Uint32Array, count?: number): boolean[];
  getString?(ref: Uint32Array, count?: number): string[];
  getBinary?(ref: Uint32Array, count?: number): Uint8Array[];
  setFloat64(ref: Uint32Array, data: Float64Array): Fmi3Status;
  setFloat32?(ref: Uint32Array, data: Float32Array): Fmi3Status;
  setInt8?(ref: Uint32Array, data: Int8Array): Fmi3Status;
  setUint8?(ref: Uint32Array, data: Uint8Array): Fmi3Status;
  setInt16?(ref: Uint32Array, data: Int16Array): Fmi3Status;
  setUint16?(ref: Uint32Array, data: Uint16Array): Fmi3Status;
  setInt32?(ref: Uint32Array, data: Int32Array): Fmi3Status;
  setUint32?(ref: Uint32Array, data: Uint32Array): Fmi3Status;
  setInt64?(ref: Uint32Array, data: BigInt64Array): Fmi3Status;
  setUint64?(ref: Uint32Array, data: BigUint64Array): Fmi3Status;
  setBoolean?(ref: Uint32Array, data: boolean[]): Fmi3Status;
  setString?(ref: Uint32Array, data: string[]): Fmi3Status;
  setBinary?(ref: Uint32Array, data: Uint8Array[]): Fmi3Status;
}

export type Fmi3Value = number | bigint | string | boolean | Uint8Array;
/** Arrays are flat, with the last dimension varying fastest. */
export type Fmi3Array =
  | readonly Fmi3Value[]
  | Float64Array
  | Float32Array
  | Int8Array
  | Uint8Array
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | BigInt64Array
  | BigUint64Array;
export type Fmi3Values = Readonly<Record<string, Fmi3Value | Fmi3Array>>;

export function status(code: Fmi3Status | undefined, action: string) {
  if (code !== 'ok' && code !== 'warning')
    throw new Error(action + ' returned FMI status ' + (code ?? 'unsupported'));
}

function accessor(v: Fmi3Variable) {
  if (v.type === 'Clock') throw new TypeError('expected a non-clock FMI scalar for ' + v.name);
  switch (v.type) {
    case 'Enumeration':
      return 'Int64';
    case 'UInt8':
      return 'Uint8';
    case 'UInt16':
      return 'Uint16';
    case 'UInt32':
      return 'Uint32';
    case 'UInt64':
      return 'Uint64';
    default:
      return v.type;
  }
}

export function readValue(fmu: Fmi3Component, v: Fmi3Variable): Fmi3Value {
  if (v.array) throw new TypeError('expected scalar FMI variable ' + v.name);
  const key = `get${accessor(v)}` as const;
  const data = fmu[key]?.(Uint32Array.of(v.reference));
  if (data?.length !== 1) throw new Error('expected a scalar result from ' + key);
  const value = data[0]!;
  return value instanceof Uint8Array ? new Uint8Array(value) : value;
}

/** Bindings may reuse output memory. Copy both the list and any binary payloads. */
export function readArrayValue(fmu: Fmi3Component, v: Fmi3Variable): Fmi3Value[] {
  if (!v.array) throw new TypeError('expected array FMI variable ' + v.name);
  const n = valueCount(v);
  const key = `get${accessor(v)}` as const;
  if (!n) return [];
  const data = fmu[key]?.(Uint32Array.of(v.reference), n);
  if (data?.length !== n) throw new Error('unexpected array length from ' + key);
  return Array.from<Fmi3Value, Fmi3Value>(data, (x) =>
    x instanceof Uint8Array ? new Uint8Array(x) : x
  );
}

function integer(x: Fmi3Value, min: number, max: number) {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < min || x > max)
    throw new RangeError('integer outside FMI range');
  return x;
}

/** Validate all values before making the first setter call. */
export function setter(
  fmu: Fmi3Component,
  v: Fmi3Variable,
  value: Fmi3Value | Fmi3Array
): () => void {
  let values: Fmi3Value[];
  if (v.array) {
    if (!Array.isArray(value) && !ArrayBuffer.isView(value))
      throw new TypeError('expected flat FMI array ' + v.name);
    if (value.length !== valueCount(v))
      throw new RangeError('incorrect FMI array length for ' + v.name);
    values = Array.from<Fmi3Value>(value);
    if (!values.length) return () => {};
  } else {
    if (Array.isArray(value) || (ArrayBuffer.isView(value) && !(value instanceof Uint8Array)))
      throw new TypeError('expected scalar FMI value ' + v.name);
    values = [value as Fmi3Value];
  }
  const ref = Uint32Array.of(v.reference);
  const type = accessor(v);
  const key = `set${type}` as const;
  if (!fmu[key]) throw new TypeError('missing FMI method ' + key);
  function apply<T>(set: ((refs: Uint32Array, values: T) => Fmi3Status) | undefined, data: T) {
    return () => status(set!.call(fmu, ref, data), key);
  }
  switch (type) {
    case 'Float32':
    case 'Float64': {
      const numbers = values.map((x) => {
        if (typeof x !== 'number' || !Number.isFinite(type === 'Float32' ? Math.fround(x) : x))
          throw new RangeError('expected a finite FMI number');
        return x;
      });
      return type === 'Float32'
        ? apply(fmu.setFloat32, Float32Array.from(numbers))
        : apply(fmu.setFloat64, Float64Array.from(numbers));
    }
    case 'Int8':
      return apply(
        fmu.setInt8,
        Int8Array.from(values, (x) => integer(x, -128, 127))
      );
    case 'Uint8':
      return apply(
        fmu.setUint8,
        Uint8Array.from(values, (x) => integer(x, 0, 255))
      );
    case 'Int16':
      return apply(
        fmu.setInt16,
        Int16Array.from(values, (x) => integer(x, -32768, 32767))
      );
    case 'Uint16':
      return apply(
        fmu.setUint16,
        Uint16Array.from(values, (x) => integer(x, 0, 65535))
      );
    case 'Int32':
      return apply(
        fmu.setInt32,
        Int32Array.from(values, (x) => integer(x, -2147483648, 2147483647))
      );
    case 'Uint32':
      return apply(
        fmu.setUint32,
        Uint32Array.from(values, (x) => integer(x, 0, 4294967295))
      );
    case 'Int64':
    case 'Uint64': {
      const integers = values.map((x) => {
        if (
          typeof x !== 'bigint' ||
          (type === 'Int64' ? BigInt.asIntN(64, x) : BigInt.asUintN(64, x)) !== x
        )
          throw new RangeError('expected an in-range 64-bit bigint');
        return x;
      });
      return type === 'Int64'
        ? apply(fmu.setInt64, BigInt64Array.from(integers))
        : apply(fmu.setUint64, BigUint64Array.from(integers));
    }
    case 'String':
      return apply(
        fmu.setString,
        values.map((x) => {
          if (typeof x !== 'string' || x.includes('\0'))
            throw new TypeError('expected an FMI string');
          return x;
        })
      );
    case 'Boolean':
      return apply(
        fmu.setBoolean,
        values.map((x) => {
          if (typeof x !== 'boolean') throw new TypeError('expected an FMI boolean');
          return x;
        })
      );
    case 'Binary':
      return apply(
        fmu.setBinary,
        values.map((x) => {
          if (!(x instanceof Uint8Array)) throw new TypeError('expected FMI bytes');
          return new Uint8Array(x);
        })
      );
  }
}
