import { expect, it } from 'bun:test';
import { add, scale, dot, sub } from '../src/collision/vector';
import { worldInverseInertia } from '../src/dynamics/sample';
import {
  applyImpulse,
  coupledRow,
  makeRow,
  rowSpeed,
  type Row,
  type SolverBody,
} from '../src/dynamics/solver';
import { takesImpulse } from '../src/dynamics/partition';

// Recompute the inverse response for every update with the full MathTS
// vector functions to check the prepared and transferred responses.
function reference(row: Row, amount: number) {
  for (const [body, axis, impulse] of [
    [row.a, row.angularA, -amount],
    [row.b, row.angularB, amount],
  ] as const) {
    if (!takesImpulse(body)) continue;
    const dw = worldInverseInertia(
      body.rotation,
      body.inverseInertia,
      axis,
      body.angularLocked,
      body.worldTensor
    );
    const dv = scale(row.linear, impulse * body.inverseMass);
    for (let k = 0; k < 3; k++) if (body.locked?.[k]) dv[k] = 0;
    body.v.splice(0, 3, ...add(body.v, dv));
    body.w.splice(0, 3, ...add(body.w, scale(dw, impulse)));
  }
  if (row.coupled) reference(row.coupled, amount);
}

function speed(row: Row): number {
  return (
    dot(row.linear, sub(row.b.v, row.a.v)) +
    dot(row.angularB, row.b.w) -
    dot(row.angularA, row.a.w) +
    (row.coupled ? speed(row.coupled) : 0)
  );
}

it('retains velocity aliases and exact coupled responses across locks and worker transfers', () => {
  let state = 2731;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2147483648 - 1;
  }
  const vector = () => [random(), random(), random()];
  for (let scenario = 0; scenario < 96; scenario++) {
    const body = (slot: number): SolverBody => ({
      slot,
      position: vector(),
      rotation: [0.5, -0.5, 0.5, 0.5],
      v: vector(),
      w: vector(),
      inverseMass: slot === 0 ? 0 : Math.abs(random()),
      inverseInertia: [0.34, 0.73, 1.1],
      ...(slot === 0 && scenario % 2 === 0 && { rotationOnly: true }),
      ...(scenario % 3 === 0 && { locked: [false, true, scenario % 2 === 0] }),
      ...(scenario % 4 === 0 && { angularLocked: slot === 1 ? true : [false, false, true] }),
      ...(scenario % 5 === 0 && { worldTensor: [1, 0.1, 0, 0.1, 2, -0.25, 0, -0.25, 3] }),
    });
    const a = body(0),
      b = body(1),
      c = body(2);
    const make = (l: SolverBody, r: SolverBody) =>
      makeRow(l, r, vector(), vector(), vector(), () => 0);
    const row = structuredClone(coupledRow(make(a, b), make(b, c), 0));
    const baseline = structuredClone(row);
    const v = row.b.v,
      w = row.b.w;
    for (let sweep = 0; sweep < 8; sweep++) {
      const impulse = random();
      expect(rowSpeed(row)).toBe(speed(baseline));
      applyImpulse(row, impulse);
      reference(baseline, impulse);
    }
    expect(row.b.v).toBe(v);
    expect(row.coupled!.a.w).toBe(w);
    expect(row).toEqual(baseline);
  }
});
