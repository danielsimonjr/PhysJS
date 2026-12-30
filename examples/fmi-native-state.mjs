// Shared by the two Linux hosts. Handles never leave a live FMU.
export function cString(value) {
  if (typeof value !== 'string' || value.includes('\0')) throw new TypeError('expected a C string');
  return Buffer.from(value + '\0');
}

function method(name, version) {
  return version === 2
    ? name
    : name.replace('FMUstate', 'FMUState').replace('DeSerialize', 'Deserialize');
}
export function stateSymbols(define, version) {
  const P = 'ptr',
    N = 'u64';
  const add = (name, args) => define(method(name, version), args);
  add('GetFMUstate', [P]);
  add('SetFMUstate', [P]);
  add('FreeFMUstate', [P]);
  add('SerializedFMUstateSize', [P, P]);
  add('SerializeFMUstate', [P, P, N]);
  add('DeSerializeFMUstate', [P, N, P]);
}
export function bindState(instance, call, version) {
  const invoke = (name, ...args) => call(method(name, version), ...args);
  Object.assign(instance, {
    getFmuState() {
      const handle = new BigUint64Array(1),
        size = new BigUint64Array(1);
      try {
        invoke('GetFMUstate', handle);
        const p = Number(handle[0]);
        invoke('SerializedFMUstateSize', p, size);
        const data = new Uint8Array(Number(size[0]));
        invoke('SerializeFMUstate', p, data, data.length);
        return data;
      } finally {
        if (handle[0]) invoke('FreeFMUstate', handle);
      }
    },
    setFmuState(data) {
      const handle = new BigUint64Array(1);
      try {
        invoke('DeSerializeFMUstate', data, data.length, handle);
        return invoke('SetFMUstate', Number(handle[0]));
      } finally {
        if (handle[0]) invoke('FreeFMUstate', handle);
      }
    },
  });
}
