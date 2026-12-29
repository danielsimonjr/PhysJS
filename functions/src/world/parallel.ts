import type { World } from '@danielsimonjr/physjs-core';
import { beginStep } from './step';
import { snapshot } from './snapshot';
import { createWasmPhases } from '../wasm';
import { solveRows, type StepHooks } from '../dynamics/solver';
import {
  applyIslandResult,
  distribute,
  partition,
  type IslandJob,
  type IslandResult,
} from '../dynamics/islands';

type Receiver = (value: unknown) => void;
type MessageReceiver = (event: { data: unknown }) => void;

/** A dedicated Worker or MessagePort using either web or Node messaging. */
export type SolverWorker = { postMessage(value: IslandJob): void } & (
  | {
      addEventListener(type: 'message', fn: MessageReceiver): void;
      removeEventListener(type: 'message', fn: MessageReceiver): void;
    }
  | {
      on(type: 'message' | 'error' | 'exit', fn: Receiver): unknown;
      off(type: 'message' | 'error' | 'exit', fn: Receiver): unknown;
    }
);

export interface ParallelOptions {
  /** Use the embedded AssemblyScript integrator on the caller. */
  readonly wasm?: boolean;
  /** Use the local solver below this many constraint rows. Defaults to 0. */
  readonly minRows?: number;
  /** Reject a stalled job after this many milliseconds. Defaults to 30 s. */
  readonly timeoutMs?: number;
}

export interface SolverReport {
  /** Independent groups with at least one velocity constraint. */
  readonly islands: number;
  /** Projected rows per solver iteration. */
  readonly rows: number;
  /** Number of worker messages. Zero for a local solve. */
  readonly jobs: number;
}

let sequence = 0;
const inFlight = new WeakSet<World>();

function dispatch(worker: SolverWorker, job: IslandJob, timeout: number, signal: AbortSignal) {
  return new Promise<Float64Array>((resolve, reject) => {
    function receive(message: unknown) {
      const result = message as IslandResult | undefined;
      if (result?.id !== job.id) return;
      detach();
      resolve(result.values);
    }
    const event: MessageReceiver = (e) => receive(e.data);
    const fail = (error: unknown) => {
      detach();
      reject(error instanceof Error ? error : new Error('island worker stopped'));
    };
    const timer = setTimeout(() => fail(new Error('island worker timed out')), timeout);
    function detach() {
      clearTimeout(timer);
      signal.removeEventListener('abort', fail);
      if ('on' in worker) {
        worker.off('message', receive);
        worker.off('error', fail);
        worker.off('exit', fail);
      } else worker.removeEventListener('message', event);
    }
    signal.addEventListener('abort', fail);
    if ('on' in worker) {
      worker.on('message', receive);
      worker.on('error', fail);
      worker.on('exit', fail);
    } else worker.addEventListener('message', event);
    try {
      worker.postMessage(job);
    } catch (error) {
      fail(error);
    }
  });
}

/** Advance a private trial. Publish only once all worker results have been validated. */
export function createParallelStepper(
  workers: readonly SolverWorker[],
  options: ParallelOptions = {}
) {
  const { timeoutMs = 30000, minRows = 0 } = options;
  const pool = [...workers];
  if (
    !pool.length ||
    new Set(pool).size !== pool.length ||
    !Number.isSafeInteger(minRows) ||
    minRows < 0 ||
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > 2147483647
  )
    throw new RangeError('expected distinct workers and valid parallel options');
  const wasm = options.wasm ? createWasmPhases() : undefined;
  return async (world: World, dt: number, hooks?: StepHooks): Promise<SolverReport> => {
    if (inFlight.has(world)) throw new Error('world has a pending step');
    inFlight.add(world);
    const abort = new AbortController();
    try {
      const initial = new Uint8Array(snapshot(world));
      const trial = structuredClone(world);
      const phases = world.integrator === 'semi-implicit-euler' ? wasm : undefined;
      const pending = beginStep(trial, dt, phases?.velocity, phases?.position, hooks);
      const islands = partition(pending.batch);
      const rows = islands.reduce((s, item) => s + item.cost, 0);
      const jobs =
        rows < minRows || islands.length < 2 || pool.length < 2
          ? []
          : distribute(islands, pool.length);
      if (!jobs.length) solveRows(pending.batch);
      else {
        const solutions = await Promise.all(
          jobs.map((batch, i) =>
            dispatch(pool[i]!, { id: ++sequence, batch }, timeoutMs, abort.signal)
          )
        );
        jobs.forEach((job, i) => applyIslandResult(job, solutions[i]!));
      }
      const report = pending.finish(jobs.length);
      const now = new Uint8Array(snapshot(world));
      if (now.length !== initial.length || !now.every((x, i) => x === initial[i]))
        throw new Error('world changed during parallel step');
      delete world.targets;
      Object.assign(world, trial);
      report();
      return { rows, islands: islands.length, jobs: jobs.length };
    } finally {
      abort.abort();
      inFlight.delete(world);
    }
  };
}
