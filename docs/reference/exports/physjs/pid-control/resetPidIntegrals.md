[PhysJS Reference](../../index.md) / [PID Control](index.md) / resetPidIntegrals

# resetPidIntegrals

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:132`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/pid.ts#L132)

**Usage**

```ts
resetPidIntegrals(controller, selected?)
```

`resetPidIntegrals(controller, selected?)` zeroes the accumulated integral errors in `controller.integral` for the `selected` axes, or for all axes when `selected` is omitted.

## Import

```ts
import { resetPidIntegrals } from '@danielsimonjr/physjs';
```

## Details

- When `selected` is omitted, every entry of `controller.integral` is set to `0` (3 entries in 2-D: `['x', 'y', 'angZ']`; 6 entries in 3-D: `['x', 'y', 'z', 'angX', 'angY', 'angZ']`).
- When `selected` is given, it must be an array of distinct axis names valid for `controller.dims`; duplicate or out-of-dimension axis names throw a `RangeError`.
- `controller.axes` and `controller.gains` are left unchanged, and the function returns `undefined`.

### TypeScript signatures

```ts
function resetPidIntegrals(controller: PidController, selected?: readonly PidAxis[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createPidController, createWorld, pidCorrection, resetPidIntegrals } from '@danielsimonjr/physjs';
```

### Basic Examples

Accumulate linear integral error over a sample and clear all integrals.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 0, ki: 1, kd: 0 });
pidCorrection(world, ctrl, { position: [2, 4] }, 0.5);
assert.deepEqual(ctrl.integral, [1, 2, 0]);
resetPidIntegrals(ctrl);
assert.deepEqual(ctrl.integral, [0, 0, 0]);
console.log(ctrl.integral);
```
**Out[1]=**
```text
[0,0,0]
```

### Scope

Reset only `'x'` while keeping the `'y'` and rotational (`angZ`, radians) integrals intact.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 0, ki: 1, kd: 0 });
pidCorrection(world, ctrl, { position: [2, 4], rotation: [1] }, 0.5);
resetPidIntegrals(ctrl, ['x']);
assert.equal(ctrl.integral[0], 0);
assert.equal(ctrl.integral[1], 2);
assert.ok(Math.abs(ctrl.integral[2] - 0.5) < 1e-12);
console.log(ctrl.integral.map((v) => Number(v.toFixed(2))));
```
**Out[2]=**
```text
[0,2,0.5]
```

### Properties and Relations

After resetting integrals, a pure integral controller (`kp = 0, kd = 0`) outputs `0` when the body is already at the target.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 0, ki: 2, kd: 0 });
pidCorrection(world, ctrl, { position: [1, 2, 3] }, 0.5);
resetPidIntegrals(ctrl);
const out = pidCorrection(world, ctrl, { position: [0, 0, 0] }, 0.5);
assert.deepEqual(out.linear, [0, 0, 0]);
console.log(out.linear);
```
**Out[3]=**
```text
[0,0,0]
```

### Possible Issues

Passing an axis invalid for `controller.dims` throws a `RangeError` and leaves `controller.integral` unchanged.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 0, ki: 1, kd: 0 });
pidCorrection(world, ctrl, { position: [2, 0] }, 0.5);
let message = '';
try {
  resetPidIntegrals(ctrl, ['angX']);
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: expected distinct PID axes in this dimension');
assert.equal(ctrl.integral[0], 1);
console.log(message, ctrl.integral[0]);
```
**Out[4]=**
```text
RangeError: expected distinct PID axes in this dimension 1
```

## See Also

See [`createPidController`](createPidController.md), [`pidCorrection`](pidCorrection.md), [`applyPidCorrection`](applyPidCorrection.md), and [`setPidGains`](setPidGains.md).

[`createPidController`](createPidController.md) · [`pidCorrection`](pidCorrection.md) · [`applyPidCorrection`](applyPidCorrection.md) · [`setPidGains`](setPidGains.md) · [`setPidAxes`](setPidAxes.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L132`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/pid.ts#L132)

<!-- END GENERATED -->
