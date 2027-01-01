[PhysJS Reference](../../index.md) / [PID Control](index.md) / createPidController

# createPidController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/pid.ts#L92)

**Usage**

```ts
createPidController(world, body, options)
```

`createPidController(world, body, options)` creates a world-frame pose and velocity PID controller bound to dynamic body `body` in `world`.

## Import

```ts
import { createPidController } from '@danielsimonjr/physjs';
```

## Details

- `body` must be a live `'dynamic'` body in `world`. A static body, kinematic body, or invalid handle throws a `RangeError`.
- `options` specifies `kp`, `ki`, and `kd` (all finite numbers `>= 0`), plus optional non-negative finite `integralLimit` and `maxCorrection` caps. Unknown option keys throw a `TypeError`; negative or non-finite gain values throw a `RangeError`.
- `axes` selects the enabled axes from `['x', 'y', 'angZ']` in 2-D or `['x', 'y', 'z', 'angX', 'angY', 'angZ']` in 3-D, defaulting to all axes of `world.dims`. Duplicate or out-of-dimension axis names throw a `RangeError`.
- `rotationPath` defaults to `'shortest'`, which maps unit quaternions `[w, x, y, z]` and their negation to the same principal rotation vector in radians (`2 * atan2` half-angle convention). `'quaternion'` is accepted only in 3-D and follows the target quaternion sign up to one full revolution (`2 * pi` rad); specifying `'quaternion'` in 2-D throws a `RangeError`.
- The returned `PidController` is a plain data object holding `{ body, dims, rotationPath, axes, gains, integral }`, with one copy of the initial gains and a `0` integral entry for every axis of `world.dims` (3 in 2-D, 6 in 3-D).
- A body handle carries a slot index and generation without world identity, so a handle from another world can resolve to an unrelated live dynamic body in `world`.

### TypeScript signatures

```ts
function createPidController(world: World, body: BodyHandle, options: PidOptions): PidController
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createPidController, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a 3-D PID controller with default axes and zeroed integrals.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 4, ki: 0.5, kd: 1 });
assert.equal(ctrl.dims, 3);
assert.equal(ctrl.rotationPath, 'shortest');
assert.deepEqual(ctrl.axes, ['x', 'y', 'z', 'angX', 'angY', 'angZ']);
assert.deepEqual(ctrl.integral, [0, 0, 0, 0, 0, 0]);
console.log(ctrl.dims, ctrl.axes.length, ctrl.rotationPath);
```
**Out[1]=**
```text
3 6 shortest
```

### Scope

Configure a 2-D controller restricted to `['x', 'angZ']` with caps on integral error and per-sample velocity change.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, {
  kp: 2,
  ki: 1,
  kd: 0.5,
  integralLimit: 3,
  maxCorrection: 5,
  axes: ['x', 'angZ'],
});
assert.equal(ctrl.dims, 2);
assert.deepEqual(ctrl.axes, ['x', 'angZ']);
assert.equal(ctrl.gains.length, 3);
assert.equal(ctrl.gains[0].maxCorrection, 5);
console.log(ctrl.axes, ctrl.gains.length, ctrl.gains[0].maxCorrection);
```
**Out[2]=**
```text
["x","angZ"] 3 5
```

### Properties and Relations

Each axis receives an independent copy of the gains so mutating one entry does not alter the others.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, {
  kp: 3,
  ki: 0,
  kd: 1,
  rotationPath: 'quaternion',
});
const independent = ctrl.gains[0] !== ctrl.gains[1];
assert.equal(independent, true);
assert.equal(ctrl.rotationPath, 'quaternion');
console.log(independent, ctrl.rotationPath);
```
**Out[3]=**
```text
true quaternion
```

### Possible Issues

A static body or the `'quaternion'` rotation path in 2-D throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
const dyn = addBody(world, { type: 'dynamic', mass: 1 });
let e1 = '';
try {
  createPidController(world, wall, { kp: 1, ki: 0, kd: 0 });
} catch (err) {
  e1 = err.name + ': ' + err.message;
}
let e2 = '';
try {
  createPidController(world, dyn, { kp: 1, ki: 0, kd: 0, rotationPath: 'quaternion' });
} catch (err) {
  e2 = err.name + ': ' + err.message;
}
assert.equal(e1, 'RangeError: PID requires a dynamic body');
assert.equal(e2, 'RangeError: invalid PID rotation path');
console.log(e1);
console.log(e2);
```
**Out[4]=**
```text
RangeError: PID requires a dynamic body
RangeError: invalid PID rotation path
```

## See Also

See [`pidCorrection`](pidCorrection.md) and [`applyPidCorrection`](applyPidCorrection.md) to evaluate and apply feedback, and [`setPidAxes`](setPidAxes.md), [`setPidGains`](setPidGains.md), and [`resetPidIntegrals`](resetPidIntegrals.md) to adjust controller state.

[`pidCorrection`](pidCorrection.md) · [`applyPidCorrection`](applyPidCorrection.md) · [`setPidAxes`](setPidAxes.md) · [`setPidGains`](setPidGains.md) · [`resetPidIntegrals`](resetPidIntegrals.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/pid.ts#L92)

<!-- END GENERATED -->
