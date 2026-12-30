import type { Fmi3Variable } from './description';

export type Fmi3Status = 'ok' | 'warning' | 'discard' | 'error' | 'fatal';
export interface Fmi3Step {
  readonly lastSuccessfulTime: number;
  readonly eventHandlingNeeded: boolean;
  readonly terminateSimulation: boolean;
  readonly earlyReturn: boolean;
}

/** The scalar subset of the Reference FMUs co-simulation WIT binding. */
export interface Fmi3Instance extends Fmi3Component {
  doStep(
    currentCommunicationPoint: number,
    communicationStepSize: number,
    noSetFmuStatePriorToCurrentPoint: boolean
  ): Fmi3Step;
}

export interface Fmi3Component {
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
  getFloat64(ref: Uint32Array): Float64Array;
  getFloat32?(ref: Uint32Array): Float32Array;
  getInt8?(ref: Uint32Array): Int8Array;
  getUint8?(ref: Uint32Array): Uint8Array;
  getInt16?(ref: Uint32Array): Int16Array;
  getUint16?(ref: Uint32Array): Uint16Array;
  getInt32?(ref: Uint32Array): Int32Array;
  getUint32?(ref: Uint32Array): Uint32Array;
  getInt64?(ref: Uint32Array): BigInt64Array;
  getUint64?(ref: Uint32Array): BigUint64Array;
  getBoolean?(ref: Uint32Array): boolean[];
  getString?(ref: Uint32Array): string[];
  getBinary?(ref: Uint32Array): Uint8Array[];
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
export type Fmi3Values = Readonly<Record<string, Fmi3Value>>;

export function status(code: Fmi3Status | undefined, action: string) {
  if (code !== 'ok' && code !== 'warning')
    throw new Error(action + ' returned FMI status ' + (code ?? 'unsupported'));
}

function accessor(v: Fmi3Variable) {
  if (v.array || v.type === 'Clock')
    throw new TypeError('expected a non-clock FMI scalar for ' + v.name);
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
  const key = `get${accessor(v)}` as const;
  const data = fmu[key]?.(Uint32Array.of(v.reference));
  if (data?.length !== 1) throw new Error('expected a scalar result from ' + key);
  const value = data[0]!;
  return value instanceof Uint8Array ? new Uint8Array(value) : value;
}

function integer(x: Fmi3Value, min: number, max: number) {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < min || x > max)
    throw new RangeError('integer outside FMI range');
  return x;
}

/** Validate all values before making the first setter call. */
export function setter(fmu: Fmi3Component, v: Fmi3Variable, x: Fmi3Value): () => void {
  const ref = Uint32Array.of(v.reference);
  const type = accessor(v);
  const key = `set${type}` as const;
  if (!fmu[key]) throw new TypeError('missing FMI method ' + key);
  function apply<T>(set: ((refs: Uint32Array, values: T) => Fmi3Status) | undefined, data: T) {
    return () => status(set!.call(fmu, ref, data), key);
  }
  switch (type) {
    case 'Float32':
    case 'Float64':
      if (typeof x !== 'number' || !Number.isFinite(type === 'Float32' ? Math.fround(x) : x))
        throw new RangeError('expected a finite FMI number');
      return type === 'Float32'
        ? apply(fmu.setFloat32, Float32Array.of(x))
        : apply(fmu.setFloat64, Float64Array.of(x));
    case 'Int8':
      return apply(fmu.setInt8, Int8Array.of(integer(x, -128, 127)));
    case 'Uint8':
      return apply(fmu.setUint8, Uint8Array.of(integer(x, 0, 255)));
    case 'Int16':
      return apply(fmu.setInt16, Int16Array.of(integer(x, -32768, 32767)));
    case 'Uint16':
      return apply(fmu.setUint16, Uint16Array.of(integer(x, 0, 65535)));
    case 'Int32':
      return apply(fmu.setInt32, Int32Array.of(integer(x, -2147483648, 2147483647)));
    case 'Uint32':
      return apply(fmu.setUint32, Uint32Array.of(integer(x, 0, 4294967295)));
    case 'Int64':
    case 'Uint64':
      if (
        typeof x !== 'bigint' ||
        (type === 'Int64' ? BigInt.asIntN(64, x) : BigInt.asUintN(64, x)) !== x
      )
        throw new RangeError('expected an in-range 64-bit bigint');
      return type === 'Int64'
        ? apply(fmu.setInt64, BigInt64Array.of(x))
        : apply(fmu.setUint64, BigUint64Array.of(x));
    case 'String':
      if (typeof x !== 'string' || x.includes('\0')) throw new TypeError('expected an FMI string');
      return apply(fmu.setString, [x]);
    case 'Boolean':
      if (typeof x !== 'boolean') throw new TypeError('expected an FMI boolean');
      return apply(fmu.setBoolean, [x]);
    case 'Binary':
      if (!(x instanceof Uint8Array)) throw new TypeError('expected FMI bytes');
      return apply(fmu.setBinary, [new Uint8Array(x)]);
  }
}
