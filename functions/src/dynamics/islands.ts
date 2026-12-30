import { takesImpulse } from './partition';
import { solveRows, type SolverBatch, type SolverBody } from './solver';
import type { Island } from './partition';
export { partition } from './partition';

/** Greedy balancing by total row updates. Ordering within each island stays fixed. */
export function distribute(islands: Island[], count: number) {
  const jobs: Island[] = Array.from({ length: Math.min(count, islands.length) }, () => ({
    cost: 0,
    extra: 0,
    iterations: islands[0]!.iterations,
    joints: [],
    points: [],
  }));
  const work = (item: Island) => item.cost * (item.iterations + item.extra);
  for (const item of [...islands].sort((a, b) => work(b) - work(a))) {
    const job = jobs.reduce((a, b) => (a.cost <= b.cost ? a : b));
    for (const row of item.joints) job.joints.push(row);
    for (const p of item.points) job.points.push(p);
    job.cost += work(item);
  }
  return jobs;
}

/** Velocity state and impulses are the only fields modified in a sweep. */
function layout(batch: SolverBatch) {
  const rows = [...batch.joints];
  for (const p of batch.points) {
    rows.push(p.normal, ...p.tangents);
    for (const r of p.resistance) rows.push(...r.rows);
    if (p.rolling && p.rolling.normals.at(-1) === p.normal) rows.push(...p.rolling.rows);
  }
  const bodies = new Set<SolverBody>();
  for (const row of rows) {
    if (takesImpulse(row.a)) bodies.add(row.a);
    if (takesImpulse(row.b)) bodies.add(row.b);
    for (let pair = row.coupled; pair; pair = pair.coupled) {
      if (takesImpulse(pair.a)) bodies.add(pair.a);
      if (takesImpulse(pair.b)) bodies.add(pair.b);
    }
  }
  return { bodies, rows, size: 6 * bodies.size + rows.length };
}

/** Structured-clone messages keep shared SolverBody references within a job. */
export interface IslandJob {
  readonly id: number;
  readonly batch: SolverBatch;
}

/** Result of partitioning the active dynamics into islands. */
export interface IslandResult {
  readonly id: number;
  readonly values: Float64Array;
}

/** Worker entry point. Operates on an isolated copy of the job's constraint graph. */
export function solveIslandJob(job: IslandJob): IslandResult {
  solveRows(job.batch);
  const { rows, bodies, size } = layout(job.batch);
  const values = new Float64Array(size);
  let index = 0;
  for (const body of bodies) {
    values.set(body.v, index);
    values.set(body.w, index + 3);
    index += 6;
  }
  for (const row of rows) values[index++] = row.impulse;
  return { id: job.id, values };
}

/** Restore onto the original row objects, including those retained by joint readback. */
export function applyIslandResult(batch: SolverBatch, values: Float64Array) {
  const { rows, bodies, size } = layout(batch);
  if (!(values instanceof Float64Array) || values.length !== size || !values.every(Number.isFinite))
    throw new RangeError('invalid island result');
  let index = 0;
  for (const body of bodies) {
    for (let i = 0; i < 3; i++) {
      body.v[i] = values[index + i]!;
      body.w[i] = values[index + i + 3]!;
    }
    index += 6;
  }
  for (const row of rows) row.impulse = values[index++]!;
}
