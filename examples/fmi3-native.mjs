// Optional host for trusted, synchronous FMI 3 libraries on Linux x86-64 with Bun.
// Supply the absolute shared-library path. Loading the file executes native code.
import { CString, JSCallback, dlopen, ptr, toArrayBuffer } from 'bun:ffi';
import { fmi3IntermediateReferences } from '@danielsimonjr/physjs';
import { isAbsolute } from 'node:path';
import { cString, stateSymbols, bindState } from './fmi-native-state.mjs';

const P = 'ptr',
  B = 'bool',
  D = 'f64',
  N = 'u64',
  I = 'i32';
const types = {
  Float64: Float64Array,
  Float32: Float32Array,
  Int8: Int8Array,
  UInt8: Uint8Array,
  Int16: Int16Array,
  UInt16: Uint16Array,
  Int32: Int32Array,
  UInt32: Uint32Array,
  Int64: BigInt64Array,
  UInt64: BigUint64Array,
};
function definitions(model, exchange, eventModeUsed) {
  const defs = {};
  function add(method, args = [], returns = I) {
    defs['fmi3' + method] = { args: [P, ...args], returns };
  }
  if (model.mode === 'ScheduledExecution') {
    add('InstantiateScheduledExecution', [P, P, B, B, P, P, P, P, P], P);
    add('ActivateModelPartition', ['u32', D]);
    add('GetClock', [P, N, P]);
    add('GetIntervalDecimal', [P, N, P, P]);
    add('GetShiftDecimal', [P, N, P]);
    add('SetIntervalDecimal', [P, N, P]);
  } else if (exchange) {
    add('InstantiateModelExchange', [P, P, B, B, P, P], P);
    add('EnterContinuousTimeMode');
    add('SetTime', [D]);
    for (const method of [
      'GetContinuousStates',
      'SetContinuousStates',
      'GetContinuousStateDerivatives',
      'GetEventIndicators',
    ])
      add(method, [P, N]);
    if (model.needsCompletedStep) add('CompletedIntegratorStep', [B, P, P]);
  } else {
    add('InstantiateCoSimulation', [P, P, B, B, B, B, P, N, P, P, P], P);
    add('DoStep', [D, D, B, P, P, P, P]);
  }
  if (exchange || eventModeUsed) {
    add('EnterEventMode');
    add('UpdateDiscreteStates', [P, P, P, P, P, P]);
    if (!exchange) add('EnterStepMode');
  }
  if (model.variables.some((v) => v.causality === 'structuralParameter')) {
    add('EnterConfigurationMode');
    add('ExitConfigurationMode');
  }
  add('EnterInitializationMode', [B, D, D, B, D]);
  add('ExitInitializationMode');
  add('Reset');
  add('Terminate');
  add('FreeInstance', [], 'void');
  for (const name of [...Object.keys(types), 'Boolean', 'String']) {
    add('Get' + name, [P, N, P, N]);
    add('Set' + name, [P, N, P, N]);
  }
  for (const action of ['Get', 'Set']) add(action + 'Binary', [P, N, P, P, N]);
  for (const type of ['Directional', 'Adjoint']) {
    if (model['provides' + type + 'Derivatives'])
      add('Get' + type + 'Derivative', [P, N, P, N, P, N, P, N]);
  }
  if (model.maxOutputDerivativeOrder) add('GetOutputDerivatives', [P, N, P, P, N]);
  if (model.serializedState) stateSymbols(add, 3);
  return defs;
}
export function openFmi3Library(
  model,
  path,
  {
    name = 'trial',
    resourcePath,
    intermediateVariables,
    eventModeUsed = false,
    earlyReturnAllowed = false,
  } = {}
) {
  if (
    process.platform !== 'linux' ||
    process.arch !== 'x64' ||
    !isAbsolute(path) ||
    path.includes('\0')
  )
    throw new Error('expected an absolute Linux x86-64 shared library path');
  const exchange = model.mode === 'ModelExchange';
  if ((eventModeUsed && !model.hasEventMode) || (earlyReturnAllowed && model.mode))
    throw new TypeError('unsupported FMI co-simulation options');
  const title = cString(name),
    token = cString(model.instantiationToken),
    resources = resourcePath === undefined ? null : cString(resourcePath);
  const references =
    intermediateVariables === undefined
      ? undefined
      : fmi3IntermediateReferences(model, intermediateVariables);
  const lib = dlopen(path, definitions(model, exchange, eventModeUsed)),
    s = lib.symbols;
  let component, log, clock, intermediate, update, failure;
  function close() {
    if (component) s.fmi3FreeInstance(component);
    component = null;
    clock?.close();
    intermediate?.close();
    log?.close();
    lib.close();
  }
  try {
    log = new JSCallback(() => {}, { args: [P, I, P, P], returns: 'void' });
    if (references) {
      intermediate = new JSCallback(
        (_env, time, setRequested, getAllowed, stepFinished, canReturnEarly, request, when) => {
          // Never throw across the ABI. Decline early return on failure and
          // report the first callback exception once fmi3DoStep unwinds.
          try {
            if (request) new Uint8Array(toArrayBuffer(request, 0, 1))[0] = 0;
            if (failure) return;
            if (!update) throw new Error('unexpected intermediate update');
            const result = update({
              time,
              setRequested: !!setRequested,
              getAllowed: !!getAllowed,
              stepFinished: !!stepFinished,
              canReturnEarly: !!canReturnEarly,
            });
            if (result !== undefined) {
              if (!request || !when) throw new Error('missing early return pointers');
              new Float64Array(toArrayBuffer(when, 0, 8))[0] = result;
              new Uint8Array(toArrayBuffer(request, 0, 1))[0] = 1;
            }
          } catch (error) {
            failure = { error };
          }
        },
        { args: [P, D, B, B, B, B, P, P], returns: 'void' }
      );
    }
    if (model.mode === 'ScheduledExecution') {
      // Synchronous, non-preemptive execution. Drain clock data before
      // returning to the FMU and keep JS errors on this side of the ABI.
      clock = new JSCallback(
        () => {
          try {
            if (!update) throw new Error('unexpected clock notification');
            update();
          } catch (error) {
            failure = { error };
          }
        },
        { args: [P], returns: 'void' }
      );
      component = s.fmi3InstantiateScheduledExecution(
        title,
        token,
        resources,
        false,
        false,
        null,
        log.ptr,
        clock.ptr,
        null,
        null
      );
    } else
      component = exchange
        ? s.fmi3InstantiateModelExchange(title, token, resources, false, false, null, log.ptr)
        : s.fmi3InstantiateCoSimulation(
            title,
            token,
            resources,
            false,
            false,
            eventModeUsed,
            earlyReturnAllowed,
            references?.length ? references : null,
            references?.length ?? 0,
            null,
            log.ptr,
            intermediate?.ptr ?? null
          );
    if (!component) throw new Error('FMI 3 instantiation failed');
  } catch (err) {
    close();
    throw err;
  }
  function call(name, ...args) {
    if (!component) throw new Error('closed FMI 3 library');
    const result = s['fmi3' + name](component, ...args);
    if (result > 1 || result < 0) throw new Error(name + ' returned FMI status ' + result);
    return result === 0 ? 'ok' : 'warning';
  }
  function get(type, r, out) {
    if (r.length) call('Get' + type, r, r.length, out, out.length);
    return out;
  }
  function set(type, r, values) {
    return r.length ? call('Set' + type, r, r.length, values, values.length) : 'ok';
  }
  const instance = {
    ...(s.fmi3EnterConfigurationMode && {
      enterConfigurationMode: () => call('EnterConfigurationMode'),
      exitConfigurationMode: () => call('ExitConfigurationMode'),
    }),
    enterInitializationMode: (tol, t, end) =>
      call('EnterInitializationMode', tol !== undefined, tol ?? 0, t, end !== undefined, end ?? 0),
    exitInitializationMode: () => call('ExitInitializationMode'),
    terminate: () => call('Terminate'),
    reset: () => call('Reset'),
    getBoolean: (r, n = r.length) => Array.from(get('Boolean', r, new Uint8Array(n)), Boolean),
    setBoolean: (r, v) => set('Boolean', r, Uint8Array.from(v, Number)),
    getString: (r, n = r.length) =>
      Array.from(get('String', r, new BigUint64Array(n)), (p) => String(new CString(Number(p)))),
    setString(r, v) {
      const strings = v.map(cString);
      const result = set(
        'String',
        r,
        BigUint64Array.from(strings, (b) => BigInt(ptr(b)))
      );
      for (const b of strings) b.fill(0);
      return result;
    },
    getBinary(r, n = r.length) {
      const sizes = new BigUint64Array(n),
        pointers = new BigUint64Array(n);
      if (r.length) call('GetBinary', r, r.length, sizes, pointers, n);
      return Array.from(sizes, (n, i) =>
        n
          ? new Uint8Array(toArrayBuffer(Number(pointers[i]), 0, Number(n))).slice()
          : new Uint8Array()
      );
    },
    setBinary(r, v) {
      const data = v.map((bytes) => (bytes.length ? bytes.slice() : new Uint8Array(1)));
      const result = r.length
        ? call(
            'SetBinary',
            r,
            r.length,
            BigUint64Array.from(v, (b) => BigInt(b.length)),
            BigUint64Array.from(data, (b) => BigInt(ptr(b))),
            v.length
          )
        : 'ok';
      for (const b of data) b.fill(0);
      return result;
    },
  };
  for (const [name, ArrayType] of Object.entries(types)) {
    const suffix = name.replace('UInt', 'Uint');
    instance['get' + suffix] = (r, n = r.length) => get(name, r, new ArrayType(n));
    instance['set' + suffix] = (r, v) => set(name, r, v);
  }
  for (const type of ['Directional', 'Adjoint']) {
    if (!model['provides' + type + 'Derivatives']) continue;
    instance['get' + type + 'Derivative'] = (unknowns, knowns, seed, n) => {
      const out = new Float64Array(n ?? (type === 'Directional' ? unknowns : knowns).length);
      call(
        'Get' + type + 'Derivative',
        unknowns,
        unknowns.length,
        knowns,
        knowns.length,
        seed,
        seed.length,
        out,
        out.length
      );
      return out;
    };
  }
  if (model.maxOutputDerivativeOrder) {
    instance.getOutputDerivatives = (requests, n = requests.length) => {
      const refs = Uint32Array.from(requests, ([ref]) => ref);
      const orders = Int32Array.from(requests, ([, order]) => order);
      const out = new Float64Array(n);
      call('GetOutputDerivatives', refs, refs.length, orders, out, out.length);
      return out;
    };
  }
  function vector(name, n) {
    const data = new Float64Array(n);
    if (n) call(name, data, n);
    return data;
  }
  if (model.mode === 'ScheduledExecution') {
    Object.assign(instance, {
      activateModelPartition(reference, t, callback) {
        if (update) throw new Error('recursive activation');
        failure = undefined;
        update = callback;
        try {
          const result = call('ActivateModelPartition', reference, t);
          if (failure) throw failure.error;
          return result;
        } finally {
          update = undefined;
        }
      },
      getClock(refs) {
        const data = new Uint8Array(refs.length);
        if (refs.length) call('GetClock', refs, refs.length, data);
        return Array.from(data, Boolean);
      },
      getIntervalDecimal(ref) {
        const value = new Float64Array(1),
          code = new Int32Array(1);
        call('GetIntervalDecimal', Uint32Array.of(ref), 1, value, code);
        return { interval: value[0], qualifier: ['unknown', 'unchanged', 'changed'][code[0]] };
      },
      getShiftDecimal(ref) {
        const value = new Float64Array(1);
        call('GetShiftDecimal', Uint32Array.of(ref), 1, value);
        return value[0];
      },
      setIntervalDecimal: (ref, h) =>
        call('SetIntervalDecimal', Uint32Array.of(ref), 1, Float64Array.of(h)),
    });
  } else if (exchange) {
    const initialCount = model.continuousStateCount ?? model.continuousStates.length;
    Object.assign(instance, {
      setTime: (t) => call('SetTime', t),
      setContinuousStates: (x) => call('SetContinuousStates', x, x.length),
      getContinuousStates: (n = initialCount) => vector('GetContinuousStates', n),
      getContinuousStateDerivatives: (n = initialCount) =>
        vector('GetContinuousStateDerivatives', n),
      getEventIndicators: (n = model.eventIndicators) => vector('GetEventIndicators', n),
      enterContinuousTimeMode: () => call('EnterContinuousTimeMode'),
      completedIntegratorStep(locked) {
        const event = new Uint8Array(1),
          end = new Uint8Array(1);
        call('CompletedIntegratorStep', locked, event, end);
        return { enterEventMode: !!event[0], terminateSimulation: !!end[0] };
      },
    });
  } else
    instance.doStep = (t, h, locked) => {
      const event = new Uint8Array(1),
        end = new Uint8Array(1),
        early = new Uint8Array(1),
        time = new Float64Array(1);
      call('DoStep', t, h, locked, event, end, early, time);
      return {
        lastSuccessfulTime: time[0],
        eventHandlingNeeded: !!event[0],
        terminateSimulation: !!end[0],
        earlyReturn: !!early[0],
      };
    };
  if (references)
    instance.intermediate = {
      references: Object.freeze(Array.from(references)),
      doStep(t, h, locked, callback) {
        if (update) throw new Error('recursive intermediate step');
        failure = undefined;
        update = callback;
        try {
          const result = instance.doStep(t, h, locked);
          if (failure) throw failure.error;
          return result;
        } finally {
          update = undefined;
        }
      },
    };
  if (exchange || eventModeUsed)
    Object.assign(instance, {
      ...(eventModeUsed && { enterStepMode: () => call('EnterStepMode') }),
      enterEventMode: () => call('EnterEventMode'),
      updateDiscreteStates() {
        const flags = Array.from({ length: 5 }, () => new Uint8Array(1)),
          time = new Float64Array(1);
        call('UpdateDiscreteStates', ...flags, time);
        return {
          newDiscreteStatesNeeded: !!flags[0][0],
          terminateSimulation: !!flags[1][0],
          nextEventTimeDefined: !!flags[4][0],
          nextEventTime: time[0],
        };
      },
    });
  if (model.serializedState) bindState(instance, call, 3);
  return {
    instance,
    close() {
      if (component) close();
    },
  };
}
