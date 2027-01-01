[PhysJS Reference](../../index.md) / [Tires](index.md) / setShellTireState

# setShellTireState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:299`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/shell-tire.ts#L299)

**Usage**

```ts
setShellTireState(tire, state)
```

`setShellTireState(tire, state)` validates and atomically replaces all nodal `positions`, `rotations`, `velocities`, and `time` of a `ShellTire` from a detached `ShellTireState` snapshot.

## Import

```ts
import { setShellTireState } from '@danielsimonjr/physjs';
```

## Details

- Validates exact allowed keys (`time`, `positions`, `rotations`, `velocities`), non-negative finite `time`, finite array lengths matching `3*N`, `4*N`, and `6*N` (for `N = tire.reference.rest.length / 3`), and unit-norm scalar-first quaternions (`|hypot(w,x,y,z) - 1| <= 1e-10`).
- Stores freshly copied arrays on `tire.state` so later mutations to the caller's `state` object do not affect the tire.
- Throws `TypeError` for unknown keys or wrong array lengths, and `RangeError` for negative `time`, non-finite components, or non-unit quaternions, leaving `tire.state` unchanged on error.

### TypeScript signatures

```ts
function setShellTireState(tire: ShellTire, state: ShellTireState): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createShellTire, createWorld, getShellTireState, setShellTireState } from '@danielsimonjr/physjs';
```

### Basic Examples

Update `time` and restore a `ShellTireState` snapshot atomically.

**In[1]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
const snap = getShellTireState(tire);
setShellTireState(tire, { ...snap, time: 0.25 });
assert.equal(tire.state.time, 0.25);
console.log(tire.state.time);
```
**Out[1]=**
```text
0.25
```

### Scope

Round-trips identically with `getShellTireState`.

**In[2]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
const snap = getShellTireState(tire);
setShellTireState(tire, snap);
assert.deepEqual(getShellTireState(tire), snap);
assert.equal(getShellTireState(tire).positions.length, 180);
console.log(getShellTireState(tire).positions.length);
```
**Out[2]=**
```text
180
```

### Properties and Relations

Detaches input arrays so mutating the caller's snapshot after `setShellTireState` has no effect.

**In[3]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
const snap = getShellTireState(tire);
const x0 = snap.positions[0];
setShellTireState(tire, snap);
snap.positions[0] = -999;
assert.equal(tire.state.positions[0], x0);
console.log(tire.state.positions[0] === x0);
```
**Out[3]=**
```text
true
```

### Possible Issues

Negative `time`, non-unit quaternions, or truncated arrays throw without mutating `tire.state`.

**In[4]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.4, 0] });
const tire = createShellTire(world, rim, shellOpts);
const snap = getShellTireState(tire);
const errs = [];
for (const bad of [
  { ...snap, time: -1 },
  { ...snap, rotations: snap.rotations.map(() => 2) },
  { ...snap, positions: [0, 0, 0] }
]) {
  try { setShellTireState(tire, bad); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
assert.equal(tire.state.time, 0);
assert.deepEqual(getShellTireState(tire), snap);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"]
```

## See Also

See [`getShellTireState`](getShellTireState.md) to capture checkpoints and [`createShellTire`](createShellTire.md) to construct the shell tire.

[`getShellTireState`](getShellTireState.md) · [`createShellTire`](createShellTire.md) · [`applyShellTire`](applyShellTire.md) · [`stepShellTires`](stepShellTires.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L299`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/shell-tire.ts#L299)

<!-- END GENERATED -->
