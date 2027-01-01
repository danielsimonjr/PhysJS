import type { World } from '@danielsimonjr/physjs-core';
import { solveCollisionJob, readCollisionResult, type CollisionJob } from '../collision/jobs';
import { boxSubsteps } from '../dynamics/box-settings';
import { beginBoxFrame, beginStep, beginDetection, beginIslandStep } from './step';
import { hasIslandSubsteps } from './island-step';
import { physicsSnapshot } from './snapshot';
import { pruneUserData } from './user-data';
import { createWasmPhases } from '../wasm';
import { solveRows, type StepHooks } from '../dynamics/solver';
import {
  applyIslandResult,
  solveIslandJob,
  distribute,
  partition,
  type IslandJob,
  type IslandResult,
} from '../dynamics/islands';

export type { CollisionJob };
/** Work assigned to a parallel physics worker. */
export type PhysicsJob = IslandJob | CollisionJob;
/** Result returned by a physics worker. */
export type PhysicsResult = IslandResult;

/** Worker entry point for both contact generation and constraint sweeps. */
export function runPhysicsJob(job: PhysicsJob): PhysicsResult {
  return 'pairs' in job ? solveCollisionJob(job) : solveIslandJob(job);
}

type Receiver = (value: unknown) => void;
type MessageReceiver = (event: { data: unknown }) => void;

/** A dedicated Worker or MessagePort using either web or Node messaging. */
export type SolverWorker = { postMessage(value: PhysicsJob): void } & (
  | {
      addEventListener(type: 'message', fn: MessageReceiver): void;
      removeEventListener(type: 'message', fn: MessageReceiver): void;
    }
  | {
      on(type: 'message' | 'error' | 'exit', fn: Receiver): unknown;
      off(type: 'message' | 'error' | 'exit', fn: Receiver): unknown;
    }
);

/** Scheduling controls for a parallel solve. */
export interface ParallelOptions {
  /** Use the embedded AssemblyScript integrator on the caller. */
  readonly wasm?: boolean;
  /** Use the local solver below this many constraint rows. Defaults to 0. */
  readonly minRows?: number;
  /** Offload narrowphase at or above this many uncached pairs. Omit for local detection. */
  readonly minPairs?: number;
  /** Reject a stalled job after this many milliseconds. Defaults to 30 s. */
  readonly timeoutMs?: number;
}

/** Measurements from the constraint solver. */
export interface SolverReport {
  /** Independent groups with at least one velocity constraint. */
  readonly islands: number;
  /** Projected rows per solver iteration. */
  readonly rows: number;
  /** Worker messages for constraint solving. Zero for a local solve. */
  readonly jobs: number;
  /** Worker messages for contact generation. */
  readonly collisionJobs: number;
}

let sequence = 0;
const inFlight = new WeakSet<World>();

function dispatch(worker: SolverWorker, job: PhysicsJob, timeout: number, signal: AbortSignal) {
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
      reject(error instanceof Error ? error : new Error('physics worker stopped'));
    };
    const timer = setTimeout(() => fail(new Error('physics worker timed out')), timeout);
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
  const { timeoutMs = 30000, minRows = 0, minPairs } = options;
  const pool = [...workers];
  if (
    !pool.length ||
    new Set(pool).size !== pool.length ||
    !Number.isSafeInteger(minRows) ||
    minRows < 0 ||
    (minPairs !== undefined && (!Number.isSafeInteger(minPairs) || minPairs < 0)) ||
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs < 1 ||
    timeoutMs > 2147483647
  )
    throw new RangeError('expected distinct workers and valid parallel options');
  const phases = options.wasm ? createWasmPhases() : undefined;
  return async (world: World, dt: number, hooks?: StepHooks): Promise<SolverReport> => {
    if (inFlight.has(world)) throw new Error('world has a pending step');
    inFlight.add(world);
    const abort = new AbortController();
    try {
      const initial = new Uint8Array(physicsSnapshot(world));
      const trial = structuredClone(world);
      const { start, plan } = beginDetection(trial, dt, hooks);
      const { pending: pairs, margin, planar } = plan;
      const collisionJobs =
        minPairs === undefined || pairs.length < minPairs || pool.length < 2 || pairs.length < 2
          ? 0
          : Math.min(pool.length, pairs.length);
      const ranges = Array.from({ length: collisionJobs }, (_, i) => {
        const begin = Math.floor((i * pairs.length) / collisionJobs);
        const end = Math.floor(((i + 1) * pairs.length) / collisionJobs);
        return {
          id: ++sequence,
          pairs: pairs.slice(begin, end),
          margin,
          planar,
          ...(plan.simplices && { simplices: plan.simplices.slice(begin, end) }),
        };
      });
      const detection = collisionJobs
        ? plan.finish(
            (
              await Promise.all(
                ranges.map(async (job, i) => {
                  const result = await dispatch(pool[i]!, job, timeoutMs, abort.signal);
                  return readCollisionResult(job, result);
                })
              )
            ).flat()
          )
        : plan.finish();
      function publish() {
        const now = new Uint8Array(physicsSnapshot(world));
        if (now.length !== initial.length || !now.every((x, i) => x === initial[i]))
          throw new Error('world changed during parallel step');
        delete world.targets;
        Object.assign(world, trial);
        pruneUserData(world);
      }
      if (hasIslandSubsteps(trial)) {
        // Contacts may be generated by workers. Keep the serial integrator
        // for each trajectory because it depends on the last solve's output.
        let summary: SolverReport;
        const report = beginIslandStep(
          trial,
          dt,
          phases?.velocity,
          phases?.position,
          {
            ...hooks,
            profile(p) {
              summary = { rows: p.rows, islands: p.islands, jobs: 0, collisionJobs };
              hooks?.profile?.(p);
            },
          },
          { start, detection, collisionJobs }
        );
        publish();
        report();
        return summary!;
      }
      const collision = { start, detection, collisionJobs };
      const multi =
        boxSubsteps(hooks?.contactResponse) > 1
          ? beginBoxFrame(trial, dt, phases?.velocity, phases?.position, hooks!, collision)
          : undefined;
      let rowCount = 0,
        jobCount = 0,
        islandCount = 0;
      let report: () => void;
      for (let k = 0; k < (multi?.count ?? 1); k++) {
        const pending = multi
          ? multi.begin(k)
          : beginStep(trial, dt, phases?.velocity, phases?.position, hooks, undefined, collision);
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

        rowCount += rows;
        jobCount += jobs.length;
        if (!k) islandCount = islands.length;
        report = pending.finish(jobs.length);
        if (multi) report();
      }
      if (multi) report = multi.finish();
      publish();
      report!();
      return { rows: rowCount, islands: islandCount, jobs: jobCount, collisionJobs };
    } finally {
      abort.abort();
      inFlight.delete(world);
    }
  };
}
