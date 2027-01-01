[PhysJS Reference](../../index.md) / [PID Control](index.md) / setPidAxes

# setPidAxes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:115`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/pid.ts#L115)

**Usage**

```ts
setPidAxes(controller, enabled)
```

`setPidAxes(controller, enabled)` replaces `controller.axes` in place with a validated copy of the active PID axis list.

## Import

```ts
import { setPidAxes } from '@danielsimonjr/physjs';
```

## Details

- `enabled` must be an array of distinct axis names valid for `controller.dims`: a subset of `['x', 'y', 'angZ']` in 2-D or `['x', 'y', 'z', 'angX', 'angY', 'angZ']` in 3-D. Invalid, out-of-dimension, or duplicate axis names throw a `RangeError`.
- An empty array `[]` is accepted and causes `pidCorrection` and `applyPidCorrection` to return zero on every axis.
- Disabling an axis stops its velocity output, but unlocked axes in a targeted domain still integrate pose error in `controller.integral` on subsequent calls to `pidCorrection` or `applyPidCorrection`.
- Existing gains in `controller.gains` and accumulated errors in `controller.integral` are preserved, and the caller's `enabled` array is shallow-copied.

### TypeScript signatures

```ts
function setPidAxes(controller: PidController, enabled: readonly PidAxis[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createPidController, createWorld, pidCorrection, setPidAxes } from '@danielsimonjr/physjs';
```

### Basic Examples

Restrict a 2-D controller to drive only the `'x'` axis.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 2, ki: 0, kd: 0 });
setPidAxes(ctrl, ['x']);
const out = pidCorrection(world, ctrl, { position: [3, 5] }, 0.1);
assert.deepEqual(ctrl.axes, ['x']);
assert.deepEqual(out.linear, [6, 0]);
console.log(ctrl.axes, out.linear);
```
**Out[1]=**
```text
["x"] [6,0]
```

### Scope

Enable only the rotational axis `angZ` in a 3-D world (angular error in radians from `[w, x, y, z]` quaternions).

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 1, ki: 0, kd: 0 });
setPidAxes(ctrl, ['angZ']);
const q = [Math.cos(0.5), 0, 0, Math.sin(0.5)];
const out = pidCorrection(world, ctrl, { position: [4, 0, 0], rotation: q }, 0.1);
assert.deepEqual(out.linear, [0, 0, 0]);
assert.ok(Math.abs(out.angular[2] - 1) < 1e-12);
console.log(out.linear, out.angular[2].toFixed(2));
```
**Out[2]=**
```text
[0,0,0] 1.00
```

### Properties and Relations

Disabled unlocked axes still accumulate integral error while producing `0` output.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 1, ki: 2, kd: 0 });
setPidAxes(ctrl, ['x']);
const out = pidCorrection(world, ctrl, { position: [1, 4] }, 0.5);
assert.deepEqual(out.linear, [2, 0]);
assert.deepEqual(ctrl.integral, [0.5, 2, 0]);
console.log(out.linear, ctrl.integral);
```
**Out[3]=**
```text
[2,0] [0.5,2,0]
```

### Possible Issues

Selecting a 3-D axis on a 2-D controller or passing duplicate axes throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 1, ki: 0, kd: 0 });
let e1 = '';
try {
  setPidAxes(ctrl, ['z']);
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  setPidAxes(ctrl, ['x', 'x']);
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: expected distinct PID axes in this dimension');
assert.equal(e2, 'RangeError: expected distinct PID axes in this dimension');
console.log(e1);
```
**Out[4]=**
```text
RangeError: expected distinct PID axes in this dimension
```

## See Also

See [`createPidController`](createPidController.md), [`setPidGains`](setPidGains.md), [`resetPidIntegrals`](resetPidIntegrals.md), and [`pidCorrection`](pidCorrection.md).

[`createPidController`](createPidController.md) · [`setPidGains`](setPidGains.md) · [`resetPidIntegrals`](resetPidIntegrals.md) · [`pidCorrection`](pidCorrection.md) · [`applyPidCorrection`](applyPidCorrection.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L115`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/pid.ts#L115)

<!-- END GENERATED -->
