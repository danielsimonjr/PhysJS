import { solveRows, type SolverBatch, type Row, type SolverBody } from './solver';

interface Island extends SolverBatch {
  cost: number;
}

/** Each dynamic body belongs to exactly one island of constraint rows.
 * Sharing a static floor or a prescribed platform does not couple two islands. */
export function partition(batch: SolverBatch) {
  const parent = new Map<SolverBody, SolverBody>();
  function root(body: SolverBody) {
    let result = body;
    while (parent.has(result)) result = parent.get(result)!;
    while (body !== result) {
      const next = parent.get(body)!;
      parent.set(body, result);
      body = next;
    }
    return result;
  }
  function connect({ a, b }: Row) {
    if (!a.inverseMass || !b.inverseMass) return;
    const x = root(a),
      y = root(b);
    if (x !== y) parent.set(y, x);
  }
  for (const row of batch.joints) connect(row);
  for (const p of batch.points) connect(p.normal);
  const islands = new Map<SolverBody, Island>();
  function group(row: Row) {
    const key = root(row.a.inverseMass ? row.a : row.b);
    let item = islands.get(key);
    if (!item) {
      item = { joints: [], points: [], iterations: batch.iterations, cost: 0 };
      islands.set(key, item);
    }
    return item;
  }
  for (const row of batch.joints) {
    const item = group(row);
    item.joints.push(row);
    item.cost++;
  }
  for (const point of batch.points) {
    const item = group(point.normal);
    item.points.push(point);
    item.cost += 3 + point.resistance.length + (point.rolling?.rows.length ?? 0);
  }
  return [...islands.values()];
}

/** Greedy balancing by row count. Ordering within each island stays fixed. */
export function distribute(islands: Island[], count: number) {
  const jobs: Island[] = Array.from({ length: Math.min(count, islands.length) }, () => ({
    cost: 0,
    iterations: islands[0]!.iterations,
    joints: [],
    points: [],
  }));
  for (const item of [...islands].sort((a, b) => b.cost - a.cost)) {
    const job = jobs.reduce((a, b) => (a.cost <= b.cost ? a : b));
    for (const row of item.joints) job.joints.push(row);
    for (const p of item.points) job.points.push(p);
    job.cost += item.cost;
  }
  return jobs;
}

/** Velocity state and impulses are the only fields modified in a sweep. */
function layout(batch: SolverBatch) {
  const rows = [...batch.joints];
  for (const p of batch.points) {
    rows.push(p.normal, ...p.tangents);
    for (const r of p.resistance) rows.push(r.row);
    if (p.rolling) rows.push(...p.rolling.rows);
  }
  const bodies = new Set<SolverBody>();
  for (const row of rows) {
    if (row.a.inverseMass) bodies.add(row.a);
    if (row.b.inverseMass) bodies.add(row.b);
  }
  return { bodies, rows, size: 6 * bodies.size + rows.length };
}

/** Structured-clone messages keep shared SolverBody references within a job. */
export interface IslandJob {
  readonly id: number;
  readonly batch: SolverBatch;
}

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
