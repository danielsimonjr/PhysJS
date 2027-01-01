[PhysJS Reference](../../index.md) / [PID Control](index.md) / setPidGains

# setPidGains

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/pid.ts#L120)

**Usage**

```ts
setPidGains(controller, settings, selected?)
```

`setPidGains(controller, settings, selected?)` replaces the PID gains and optional caps on the `selected` axes of `controller` (or all axes when `selected` is omitted) while preserving accumulated integrals.

## Import

```ts
import { setPidGains } from '@danielsimonjr/physjs';
```

## Details

- `settings` must be a record with finite non-negative `kp`, `ki`, and `kd`, plus optional finite non-negative `integralLimit` and `maxCorrection`. Unknown keys throw a `TypeError`; invalid or negative numbers throw a `RangeError`.
- When `selected` is omitted, every axis of `controller.dims` receives a copy of `settings`. When `selected` is provided, it must be an array of distinct axes valid for `controller.dims` (`['x', 'y', 'angZ']` in 2-D, `['x', 'y', 'z', 'angX', 'angY', 'angZ']` in 3-D); otherwise a `RangeError` is thrown.
- Each updated axis receives a fresh shallow copy of `settings`, replacing any prior `integralLimit` or `maxCorrection` on that axis.
- `controller.integral` is not cleared or clamped immediately; a newly installed `integralLimit` takes effect on the next `pidCorrection` or `applyPidCorrection` call.

### TypeScript signatures

```ts
function setPidGains(controller: PidController, settings: PidGains, selected?: readonly PidAxis[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createPidController, createWorld, pidCorrection, setPidGains } from '@danielsimonjr/physjs';
```

### Basic Examples

Retune gains on all axes of a 2-D controller.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 1, ki: 0, kd: 0 });
setPidGains(ctrl, { kp: 4, ki: 0.5, kd: 0.25 });
const out = pidCorrection(world, ctrl, { position: [2, 0] }, 0.5);
assert.equal(ctrl.gains[0].kp, 4);
assert.equal(ctrl.gains[2].kp, 4);
assert.deepEqual(out.linear, [8.5, 0]);
console.log(out.linear, ctrl.gains[2].kp);
```
**Out[1]=**
```text
[8.5,0] 4
```

### Scope

Assign distinct gains to rotational axes (`angZ`, error in radians from `[w, x, y, z]` quaternions) without changing linear axes.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 1, ki: 0, kd: 0 });
setPidGains(ctrl, { kp: 5, ki: 0, kd: 0 }, ['angZ']);
assert.equal(ctrl.gains[0].kp, 1);
assert.equal(ctrl.gains[5].kp, 5);
console.log(ctrl.gains[0].kp, ctrl.gains[5].kp);
```
**Out[2]=**
```text
1 5
```

### Properties and Relations

Changing gains preserves existing integral state rather than resetting it.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 1, ki: 1, kd: 0 });
pidCorrection(world, ctrl, { position: [2, 0] }, 0.5);
setPidGains(ctrl, { kp: 0, ki: 3, kd: 0 }, ['x']);
assert.equal(ctrl.integral[0], 1);
const out = pidCorrection(world, ctrl, { position: [0, 0] }, 0.5);
assert.deepEqual(out.linear, [3, 0]);
console.log(ctrl.integral[0], out.linear);
```
**Out[3]=**
```text
1 [3,0]
```

### Possible Issues

Negative gains throw a `RangeError` and unknown gain fields throw a `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 1, ki: 0, kd: 0 });
let e1 = '';
try {
  setPidGains(ctrl, { kp: -1, ki: 0, kd: 0 });
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  setPidGains(ctrl, { kp: 1, ki: 0, kd: 0, extra: 1 });
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: invalid PID kp');
assert.ok(e2.startsWith('TypeError: PID gains has no field "extra"'));
console.log(e1);
console.log(e2.split(';')[0]);
```
**Out[4]=**
```text
RangeError: invalid PID kp
TypeError: PID gains has no field "extra"
```

## See Also

See [`createPidController`](createPidController.md), [`setPidAxes`](setPidAxes.md), [`resetPidIntegrals`](resetPidIntegrals.md), and [`applyPidCorrection`](applyPidCorrection.md).

[`createPidController`](createPidController.md) · [`setPidAxes`](setPidAxes.md) · [`resetPidIntegrals`](resetPidIntegrals.md) · [`pidCorrection`](pidCorrection.md) · [`applyPidCorrection`](applyPidCorrection.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/pid.ts#L120)

<!-- END GENERATED -->
