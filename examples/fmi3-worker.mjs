// Child process of fmi3-bridge.c. The ABI is local to little-endian Linux x86-64.
// FD 3 is a private full-duplex socket. stdout/stderr remain available to the host.
import { readFileSync, readSync, writeSync } from 'node:fs';
import {
  createWasmStepper,
  exportFmi3Scenario,
  exportFmi3ModelExchange,
} from '@danielsimonjr/physjs';

const { scenario, options, backend } = JSON.parse(
  readFileSync(new URL('./model.json', import.meta.url), 'utf8')
);
const exchange = backend === 'me';
const model = (exchange ? exportFmi3ModelExchange : exportFmi3Scenario)(scenario, options);
const instance = model.instantiate(backend === 'wasm' ? createWasmStepper() : undefined);
const max = 64 * 1024 * 1024;
function read(size) {
  const data = new Uint8Array(size);
  for (let n = 0; n < size;) {
    const bytes = readSync(3, data, n, size - n);
    if (!bytes) process.exit(0);
    n += bytes;
  }
  return data;
}
function write(view) {
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  for (let n = 0; n < bytes.length;) {
    const count = writeSync(3, bytes, n, bytes.length - n);
    if (!count) process.exit(1);
    n += count;
  }
}
function dispatch(code, bytes) {
  const buffer = bytes.buffer;
  switch (code) {
    case 20:
    case 0:
      if ((code === 20) !== exchange) throw Error('wrong FMI mode');
      if (new TextDecoder().decode(bytes) !== model.description.instantiationToken)
        throw Error('FMU token mismatch');
      break;
    case 1: {
      const [t, tolerance, stop] = new Float64Array(buffer);
      instance.enterInitializationMode(
        Number.isNaN(tolerance) ? undefined : tolerance,
        t,
        Number.isNaN(stop) ? undefined : stop
      );
      break;
    }
    case 2:
      instance.exitInitializationMode();
      break;
    case 3:
      instance.terminate();
      break;
    case 4:
      instance.reset();
      break;
    case 5:
      return instance.getFloat64(new Uint32Array(buffer));
    case 6: {
      const n = bytes.length / 12;
      instance.setFloat64(new Uint32Array(buffer, 8 * n), new Float64Array(buffer, 0, n));
      break;
    }
    case 7: {
      const [t, h, noRestore] = new Float64Array(buffer);
      const result = instance.doStep(t, h, Boolean(noRestore));
      return Float64Array.of(result.lastSuccessfulTime);
    }
    case 8:
      return instance.getFmuState();
    case 9:
      instance.setFmuState(bytes);
      break;
    case 10:
      instance.enterEventMode();
      break;
    case 11:
      instance.updateDiscreteStates();
      break;
    case 12:
      instance.enterContinuousTimeMode();
      break;
    case 13:
      instance.completedIntegratorStep(!!bytes[0]);
      break;
    case 14:
      instance.setTime(new Float64Array(buffer)[0]);
      break;
    case 15:
      instance.setContinuousStates(new Float64Array(buffer));
      break;
    case 16:
      return instance.getContinuousStates(new Uint32Array(buffer)[0]);
    case 17:
      return instance.getContinuousStateDerivatives(new Uint32Array(buffer)[0]);
    case 18:
      return instance.getEventIndicators(new Uint32Array(buffer)[0]);
    case 19:
      if (!exchange) throw Error('expected model exchange');
      return Uint32Array.of(model.description.continuousStateCount);
    default:
      throw Error('unsupported FMU command');
  }
  return new Uint8Array(0);
}
for (;;) {
  const [code, length] = new Uint32Array(read(8).buffer);
  if (length > max) process.exit(1);
  const data = read(length);
  let reply;
  try {
    reply = dispatch(code, data);
    if (reply.byteLength > max) throw Error('oversize FMU response');
  } catch (error) {
    write(Uint32Array.of(1, 0));
    continue;
  }
  write(Uint32Array.of(0, reply.byteLength));
  write(reply);
}
