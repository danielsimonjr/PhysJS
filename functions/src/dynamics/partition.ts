import type { SolverBatch, Row, SolverBody } from './solver';

// A dynamic rotor may have zero inverse translational mass but retain
// finite angular response. It must still connect the islands it drives.
/** Check for a body with inverse mass or rotational motion alone. */
export function takesImpulse(body: SolverBody) {
  return body.inverseMass !== 0 || body.rotationOnly === true;
}

/** Bodies and constraints in one connected solve group. */
export interface Island extends SolverBatch {
  extra: number;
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
  function connect(row: Row) {
    const a = row.a.source ?? row.a;
    const b = row.b.source ?? row.b;
    if (row.coupled) {
      const parts = [a, b];
      for (let pair: Row | undefined = row.coupled; pair; pair = pair.coupled)
        parts.push(pair.a, pair.b);
      const active = parts.filter(takesImpulse);
      if (active.length) {
        const x = root(active[0]!);
        for (const other of active.slice(1)) {
          const y = root(other);
          if (x !== y) parent.set(y, x);
        }
      }
      return;
    }
    if (!takesImpulse(a) || !takesImpulse(b)) return;
    const x = root(a),
      y = root(b);
    if (x !== y) parent.set(y, x);
  }
  for (const row of batch.joints) connect(row);
  for (const p of batch.points) connect(p.normal);
  const islands = new Map<SolverBody, Island>();
  function group(row: Row) {
    const a = row.a.source ?? row.a;
    const b = row.b.source ?? row.b;
    let owner = takesImpulse(a) ? a : b;
    let extra = Math.max(a.extra ?? 0, b.extra ?? 0);
    for (let pair = row.coupled; pair; pair = pair.coupled) {
      if (!takesImpulse(owner)) owner = takesImpulse(pair.a) ? pair.a : pair.b;
      extra = Math.max(extra, pair.a.extra ?? 0, pair.b.extra ?? 0);
    }
    const key = root(owner);
    let item = islands.get(key);
    if (!item) {
      item = { joints: [], points: [], iterations: batch.iterations, cost: 0, extra: 0 };
      islands.set(key, item);
    }
    item.extra = Math.max(item.extra, extra);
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
    item.cost += 3;
    for (const block of point.resistance) item.cost += block.rows.length;
    if (point.rolling && point.rolling.normals.at(-1) === point.normal)
      item.cost += point.rolling.rows.length;
  }
  return [...islands.values()];
}
