// Optional host for trusted, synchronous FMI 2 libraries on Linux x86-64 with Bun.
// Supply an absolute library path explicitly. Loading a library executes native code.
import { CString, JSCallback, dlopen, ptr } from 'bun:ffi';
import { isAbsolute } from 'node:path';

const P = 'ptr',
  I = 'i32',
  D = 'f64',
  N = 'u64';
const statuses = ['ok', 'warning', 'discard', 'error', 'fatal'];
function check(code) {
  const name = statuses[code];
  if (code !== 0 && code !== 1) throw new Error('FMI 2 status ' + (name ?? code));
  return name;
}
import { cString, stateSymbols, bindState } from './fmi-native-state.mjs';
function definition(model) {
  const defs = {};
  function add(name, args = [], returns = I) {
    defs['fmi2' + name] = { args: [P, ...args], returns };
  }
  add('Instantiate', [I, P, P, P, I, I], P);
  add('FreeInstance', [], 'void');
  add('SetupExperiment', [I, D, D, I, D]);
  if (model.maxOutputDerivativeOrder) add('GetRealOutputDerivatives', [P, N, P, P]);
  if (model.providesDirectionalDerivatives) add('GetDirectionalDerivative', [P, N, P, N, P, P]);
  for (const name of ['EnterInitializationMode', 'ExitInitializationMode', 'Terminate', 'Reset'])
    add(name);
  for (const type of ['Real', 'Boolean', 'String', 'Integer']) {
    add('Get' + type, [P, N, P]);
    add('Set' + type, [P, N, P]);
  }
  if (model.mode === 'CoSimulation') add('DoStep', [D, D, I]);
  else {
    for (const name of [
      'GetContinuousStates',
      'SetContinuousStates',
      'GetDerivatives',
      'GetEventIndicators',
    ])
      add(name, [P, N]);
    add('EnterContinuousTimeMode');
    add('EnterEventMode');
    add('NewDiscreteStates', [P]);
    add('SetTime', [D]);
    if (model.needsCompletedStep) add('CompletedIntegratorStep', [I, P, P]);
  }
  if (model.serializedState) {
    stateSymbols(add, 2);
  }
  return defs;
}

/** Close the returned host in a finally block, even after failed initialization. */
export function openFmi2Library(model, path, { name = 'trial', resourceURI } = {}) {
  if (
    process.platform !== 'linux' ||
    process.arch !== 'x64' ||
    !isAbsolute(path) ||
    path.includes('\0')
  )
    throw new Error('expected an absolute Linux x86-64 shared library path');
  const title = cString(name),
    guid = cString(model.guid),
    resources = resourceURI === undefined ? null : cString(resourceURI);
  const library = dlopen(path, definition(model)),
    s = library.symbols;
  let libc, logger, component;
  // The callback table and the arguments of instantiate must stay alive.
  const callbacks = new BigUint64Array(5);
  function close() {
    if (component) s.fmi2FreeInstance(component);
    component = null;
    logger?.close();
    libc?.close();
    library.close();
  }
  try {
    libc = dlopen('libc.so.6', {
      calloc: { args: [N, N], returns: P },
      free: { args: [P], returns: 'void' },
    });
    // Ignore optional variadic logging. This host only runs on the calling thread.
    logger = new JSCallback(() => {}, { args: [P, P, I, P, P], returns: 'void' });
    callbacks.set([
      BigInt(logger.ptr),
      BigInt(libc.symbols.calloc.ptr),
      BigInt(libc.symbols.free.ptr),
    ]);
    component = s.fmi2Instantiate(
      title,
      Number(model.mode === 'CoSimulation'),
      guid,
      resources,
      callbacks,
      0,
      0
    );
    if (!component) throw new Error('FMI 2 instantiation failed');
  } catch (error) {
    close();
    throw error;
  }
  function invoke(method, ...args) {
    if (!component) throw new Error('closed FMI 2 library');
    return check(s['fmi2' + method](component, ...args));
  }
  function get(type, refs, values) {
    if (refs.length) invoke('Get' + type, refs, refs.length, values);
    return values;
  }
  function set(type, refs, values) {
    if (refs.length !== values.length) throw new RangeError('FMI 2 value count mismatch');
    return refs.length ? invoke('Set' + type, refs, refs.length, values) : 'ok';
  }
  function vector(method, n) {
    const values = new Float64Array(n);
    if (n) invoke(method, values, n);
    return values;
  }
  const instance = {
    setupExperiment: (tol, t, end) =>
      invoke(
        'SetupExperiment',
        Number(tol !== undefined),
        tol ?? 0,
        t,
        Number(end !== undefined),
        end ?? 0
      ),
    enterInitializationMode: () => invoke('EnterInitializationMode'),
    exitInitializationMode: () => invoke('ExitInitializationMode'),
    terminate: () => invoke('Terminate'),
    reset: () => invoke('Reset'),
    ...(model.maxOutputDerivativeOrder && {
      getRealOutputDerivatives(refs, orders) {
        if (refs.length !== orders.length) throw new RangeError('invalid FMI 2 derivative orders');
        const out = new Float64Array(refs.length);
        invoke('GetRealOutputDerivatives', refs, refs.length, orders, out);
        return out;
      },
    }),
    ...(model.providesDirectionalDerivatives && {
      getDirectionalDerivative(unknowns, knowns, seed) {
        if (knowns.length !== seed.length) throw new RangeError('invalid FMI 2 seed length');
        const out = new Float64Array(unknowns.length);
        invoke(
          'GetDirectionalDerivative',
          unknowns,
          unknowns.length,
          knowns,
          knowns.length,
          seed,
          out
        );
        return out;
      },
    }),
    getReal: (r) => get('Real', r, new Float64Array(r.length)),
    setReal: (r, v) => set('Real', r, v),
    getInteger: (r) => get('Integer', r, new Int32Array(r.length)),
    setInteger: (r, v) => set('Integer', r, v),
    getBoolean: (r) => Array.from(get('Boolean', r, new Int32Array(r.length)), Boolean),
    setBoolean: (r, v) => set('Boolean', r, Int32Array.from(v, Number)),
    getString: (r) =>
      Array.from(get('String', r, new BigUint64Array(r.length)), (p) =>
        String(new CString(Number(p)))
      ),
    setString(r, v) {
      const strings = v.map(cString);
      const code = set(
        'String',
        r,
        BigUint64Array.from(strings, (b) => BigInt(ptr(b)))
      );
      // Keep string storage live through the synchronous native call.
      for (const b of strings) b.fill(0);
      return code;
    },
  };
  if (model.mode === 'CoSimulation')
    instance.doStep = (t, h, locked) => invoke('DoStep', t, h, Number(locked));
  else
    Object.assign(instance, {
      setTime: (t) => invoke('SetTime', t),
      getContinuousStates: (n) => vector('GetContinuousStates', n),
      setContinuousStates: (x) => invoke('SetContinuousStates', x, x.length),
      getDerivatives: (n) => vector('GetDerivatives', n),
      getEventIndicators: (n) => vector('GetEventIndicators', n),
      enterEventMode: () => invoke('EnterEventMode'),
      enterContinuousTimeMode: () => invoke('EnterContinuousTimeMode'),
      newDiscreteStates() {
        const info = new Int32Array(8);
        invoke('NewDiscreteStates', info);
        return {
          newDiscreteStatesNeeded: !!info[0],
          terminateSimulation: !!info[1],
          ...(info[4] && { nextEventTime: new Float64Array(info.buffer)[3] }),
        };
      },
      completedIntegratorStep(locked) {
        const event = new Int32Array(1),
          end = new Int32Array(1);
        invoke('CompletedIntegratorStep', Number(locked), event, end);
        return { enterEventMode: !!event[0], terminateSimulation: !!end[0] };
      },
    });
  if (model.serializedState) bindState(instance, invoke, 2);
  return {
    instance,
    close() {
      if (!component) return;
      close();
      callbacks.fill(0n);
    },
  };
}
