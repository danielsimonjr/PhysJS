import { disabledSlot } from './world/handles';
import { BODY_TYPES, type World } from '@danielsimonjr/physjs-core';
import { applyImpulse, type Row, type PairProjector } from './dynamics/solver';
import { INTEGRATORS, positionModel } from './dynamics/integrators';
import { loadAtSlot } from './dynamics/persistent-loads';
import { loadSample, SAMPLE_LAYOUT, torqueAcceleration } from './dynamics/sample';
import { advanceVelocity, advancePosition, step, stepWithPhases } from './world/step';
import { kernelBytes, simdKernelBytes } from './wasm-bytes';

// Keep the public types usable in ES2022 projects without the DOM library.
interface Kernel {
  memory: { buffer: ArrayBuffer };
  start(): number;
  projectPair(): void;
  velocity(n: number, dt: number, gx: number, gy: number, gz: number): void;
  position(n: number, dt: number): void;
}

declare const WebAssembly: {
  validate(bytes: Uint8Array): boolean;
  Module: new (bytes: Uint8Array) => object;
  Instance: new (module: object) => { exports: Kernel };
};

const BATCH = 256;
const VELOCITY_WIDTH = 16;
const POSITION_WIDTH = 6;

/** Settings for the WebAssembly integration kernel. */
export interface WasmOptions {
  /** Auto-select SIMD where the runtime validates the embedded kernel. */
  readonly simd?: 'auto' | 'required' | 'off';
}
/** Stepper backed by a WebAssembly instance. */
export type WasmStepper = typeof step & {
  readonly simd: boolean;
  /** Independent constraint pairs projected in the most recent call. */
  readonly constraintPairs: number;
};

/** Internal hooks let a scene insert its mechanism solve between the two rigid phases. */
export interface RigidPhases {
  velocity: typeof advanceVelocity;
  position: typeof advancePosition;
  pair?: PairProjector;
}
const wasmSteps = new WeakMap<typeof step, () => RigidPhases>();
const ordinary: RigidPhases = { velocity: advanceVelocity, position: advancePosition };
export function scenePhases(advance: typeof step = step): RigidPhases {
  if (advance === step) return ordinary;
  const select = wasmSteps.get(advance);
  if (!select) throw new TypeError('expected step or a PhysJS WebAssembly stepper');
  return select();
}

/**
 * Compiles the embedded AssemblyScript integrator once. Reuse the returned
 * function like step(world, dt). Use step directly if the runtime blocks WASM.
 */
export function createWasmStepper(options: WasmOptions = {}): WasmStepper {
  const { velocity, position, simd, projectPair } = createWasmPhases(options);
  let count = 0;
  const pair: PairProjector = (a, b, normals) => {
    projectPair(a, b, normals);
    count++;
  };
  const advance: typeof step = (world, dt, hooks) => {
    count = 0;
    stepWithPhases(world, dt, velocity, position, hooks, undefined, pair);
  };
  wasmSteps.set(advance, () => {
    count = 0;
    return { velocity, position, pair };
  });
  return Object.defineProperties(advance, {
    simd: { value: simd, enumerable: true },
    constraintPairs: { get: () => count, enumerable: true },
  }) as WasmStepper;
}

/** Initialize the integration phases with the selected SIMD mode. */
export function createWasmPhases(options: WasmOptions = {}) {
  const { simd: mode = 'auto' } = options;
  if (!['auto', 'required', 'off'].includes(mode)) throw new RangeError('invalid SIMD option');
  const simd = mode !== 'off' && WebAssembly.validate(simdKernelBytes);
  if (!simd && mode === 'required') throw new Error('WebAssembly SIMD unavailable');
  const kernel = new WebAssembly.Instance(
    new WebAssembly.Module(simd ? simdKernelBytes : kernelBytes)
  ).exports;
  const data = new Float64Array(kernel.memory.buffer, kernel.start(), BATCH * VELOCITY_WIDTH);
  const slots = new Uint32Array(BATCH);
  const sample = new Float64Array(SAMPLE_LAYOUT.length);
  const euler = INTEGRATORS['semi-implicit-euler'];

  function velocity(world: World, dt: number): void {
    const { bodies, gravity } = world;
    const deferDamping = INTEGRATORS[world.integrator].dampAfterMotion;
    const fields = bodies.fields;
    const { linearVelocity: v, angularVelocity: w, force } = fields;
    let count = 0;
    function flush(): void {
      kernel.velocity(count, dt, gravity[0]!, gravity[1]!, gravity[2]!);
      for (let i = 0; i < count; i++) {
        const offset = i * VELOCITY_WIDTH;
        const j = slots[i]!;
        for (let k = 0; k < 3; k++) {
          v[j + k] = data[offset + k]!;
          w[j + k] = data[offset + 9 + k]!;
        }
      }
      count = 0;
    }
    for (let slot = 0; slot < bodies.size; slot++) {
      if (!bodies.alive[slot] || disabledSlot(bodies, slot) || fields.asleep[slot]) continue;
      const row = BODY_TYPES[bodies.typeIndex[slot]!]!;
      if (!row.integrates) continue;
      const j = 3 * slot;
      // Retain the MathTS inertia transform for torque and reference semantics for kinematics.
      if (!row.dynamic) {
        loadSample(world, slot, row, dt, sample);
        euler.velocity(bodies, slot, sample, dt);
        continue;
      }
      const held = loadAtSlot(world, slot);
      const alpha = torqueAcceleration(world, slot, held?.torque);
      const offset = count * VELOCITY_WIDTH;
      slots[count++] = j;
      for (let k = 0; k < 3; k++) {
        data[offset + k] = v[j + k]!;
        data[offset + 3 + k] = force[j + k]! + (held?.force[k] ?? 0);
        data[offset + 9 + k] = w[j + k]!;
        data[offset + 13 + k] = alpha?.[k] ?? 0;
      }
      const im = fields.inverseMass[slot]!;
      data[offset + 6] = im;
      data[offset + 7] = im === 0 ? 0 : fields.gravityScale[slot]!;
      data[offset + 8] = deferDamping ? 0 : fields.linearDamping[slot]!;
      data[offset + 12] = deferDamping ? 0 : fields.angularDamping[slot]!;
      if (count === BATCH) flush();
    }
    if (count) flush();
  }

  function position(world: World, dt: number): void {
    const { bodies } = world;
    const { linearVelocity: v, angularVelocity: w, position: x, asleep } = bodies.fields;
    let count = 0;
    function flush(): void {
      kernel.position(count, dt);
      for (let i = 0; i < count; i++) {
        const j = slots[i]!;
        for (let k = 0; k < 3; k++) x[j + k] = data[i * POSITION_WIDTH + k]!;
      }
      count = 0;
    }
    for (let slot = 0; slot < bodies.size; slot++) {
      if (
        !bodies.alive[slot] ||
        disabledSlot(bodies, slot) ||
        asleep[slot] ||
        !BODY_TYPES[bodies.typeIndex[slot]!]!.integrates
      )
        continue;
      const j = 3 * slot;
      if (w[j] !== 0 || w[j + 1] !== 0 || w[j + 2] !== 0) {
        INTEGRATORS[positionModel(world, slot)].orient(bodies, slot, dt);
      }
      const offset = count * POSITION_WIDTH;
      slots[count++] = j;
      for (let k = 0; k < 3; k++) {
        data[offset + k] = x[j + k]!;
        data[offset + 3 + k] = v[j + k]!;
      }
      if (count === BATCH) flush();
    }
    if (count) flush();
  }

  // The integration scratch space is idle during constraint solving.
  // Pack each lane into alternating doubles in the same memory page.
  function pack(row: Row, lane: number, normal: boolean) {
    data[lane] = row.target;
    data[lane + 2] = row.impulse;
    data[lane + 4] = row.mass;
    data[lane + 6] = row.softness ?? 0;
    data[lane + 8] = normal ? 0 : (row.lower ?? -Infinity);
    data[lane + 10] = row.upper ?? Infinity;
    for (let k = 0; k < 3; k++) {
      const j = lane + 2 * k;
      data[j + 12] = row.linear[k]!;
      data[j + 18] = row.angularA[k]!;
      data[j + 24] = row.angularB[k]!;
      data[j + 30] = row.a.v[k]!;
      data[j + 36] = row.b.v[k]!;
      data[j + 42] = row.a.w[k]!;
      data[j + 48] = row.b.w[k]!;
    }
  }
  const projectPair: PairProjector = (a, b, normals) => {
    pack(a, 0, normals);
    pack(b, 1, normals);
    kernel.projectPair();
    const x = data[2]!,
      y = data[3]!;
    applyImpulse(a, x - a.impulse);
    a.impulse = x;
    applyImpulse(b, y - b.impulse);
    b.impulse = y;
  };
  return { velocity, position, simd, projectPair };
}
