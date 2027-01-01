[PhysJS Reference](../../index.md) / [PID Control](index.md) / pidCorrection

# pidCorrection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:214`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/pid.ts#L214)

**Usage**

```ts
pidCorrection(world, controller, target, dt)
```

`pidCorrection(world, controller, target, dt)` samples the world-frame pose and velocity error of `controller.body`, updates `controller.integral`, and returns `{ linear, angular }` velocity corrections without modifying the body.

## Import

```ts
import { pidCorrection } from '@danielsimonjr/physjs';
```

## Details

- `dt` is the positive finite sample interval in seconds and `world.dims` must equal `controller.dims`; otherwise a `RangeError` is thrown. `controller.body` must still be a live `'dynamic'` body.
- `target` is a record containing at least one of `position` (m), `linearVelocity` (m/s), `rotation` (`[angle]` in radians about `+z` in 2-D, or a nonzero `[w, x, y, z]` quaternion in 3-D), or `angularVelocity` (rad/s). Unknown keys throw a `TypeError`; an empty target throws a `RangeError`.
- For each unlocked axis in a targeted domain (linear when `position` or `linearVelocity` is set; angular when `rotation` or `angularVelocity` is set), the accumulated error updates in place as `clamp(integral + dt * error, integralLimit)`, and enabled axes output `clamp(kp * error + ki * integral + kd * rate, maxCorrection)`.
- An axis disabled via `controller.axes` returns `0` but still accumulates `controller.integral` unless the body axis is locked via `setAxisLocks`; a locked body axis returns `0` and leaves its integral unchanged.
- In 3-D, orientation error is computed from `normalize(target.rotation) * conjugate(body.rotation)`. Under `'shortest'` (default), `q` and `-q` produce the same principal rotation vector in radians (`2 * atan2` half-angle); under `'quaternion'`, the sign of `target.rotation` is preserved up to `2 * pi` rad. A zero-norm target quaternion throws a `RangeError`.
- Calling `pidCorrection` mutates `controller.integral` in place while leaving the body's velocities untouched. Non-finite intermediate calculations throw a `RangeError`.

### TypeScript signatures

```ts
function pidCorrection(world: World, controller: PidController, target: PidTarget, dt: number): { linear: number[]; angular: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createPidController, createWorld, getLinearVelocity, pidCorrection, setAxisLocks } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute a 2-D linear PID correction for a 2 m offset over `dt = 0.5` s without changing the body's velocity.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0] });
const ctrl = createPidController(world, body, { kp: 2, ki: 1, kd: 0 });
const out = pidCorrection(world, ctrl, { position: [2, 0] }, 0.5);
const vel = getLinearVelocity(world, body);
assert.deepEqual(out.linear, [5, 0]);
assert.deepEqual(out.angular, [0]);
assert.deepEqual(vel, [0, 0]);
assert.equal(ctrl.integral[0], 1);
console.log(out.linear, vel, ctrl.integral[0]);
```
**Out[1]=**
```text
[5,0] [0,0] 1
```

### Scope

Compare `'shortest'` and `'quaternion'` paths in 3-D when targeting `-q`, where `q` is a `pi / 2` rad rotation about `+z`. `'shortest'` turns `+pi / 2` rad and `'quaternion'` follows the sign and turns `-3 * pi / 2` rad.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const cShort = createPidController(world, body, { kp: 1, ki: 0, kd: 0, rotationPath: 'shortest' });
const cQuat = createPidController(world, body, { kp: 1, ki: 0, kd: 0, rotationPath: 'quaternion' });
const half = Math.PI / 4;
const qNeg = [-Math.cos(half), 0, 0, -Math.sin(half)];
const rShort = pidCorrection(world, cShort, { rotation: qNeg }, 0.1).angular[2];
const rQuat = pidCorrection(world, cQuat, { rotation: qNeg }, 0.1).angular[2];
assert.ok(Math.abs(rShort - Math.PI / 2) < 1e-12);
assert.ok(Math.abs(rQuat + 1.5 * Math.PI) < 1e-12);
console.log(rShort.toFixed(4), rQuat.toFixed(4));
```
**Out[2]=**
```text
1.5708 -4.7124
```

### Properties and Relations

Locked body axes return `0` and do not accumulate integral error.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { translation: [true, false] });
const ctrl = createPidController(world, body, { kp: 1, ki: 2, kd: 0 });
const out = pidCorrection(world, ctrl, { position: [3, 4] }, 0.5);
assert.deepEqual(out.linear, [0, 8]);
assert.deepEqual(ctrl.integral.slice(0, 2), [0, 2]);
console.log(out.linear, ctrl.integral.slice(0, 2));
```
**Out[3]=**
```text
[0,8] [0,2]
```

### Possible Issues

A non-positive `dt`, an empty target, or a zero-norm 3-D target quaternion throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 1, ki: 0, kd: 0 });
const errors = [];
for (const fn of [
  () => pidCorrection(world, ctrl, { position: [1, 0, 0] }, 0),
  () => pidCorrection(world, ctrl, {}, 0.1),
  () => pidCorrection(world, ctrl, { rotation: [0, 0, 0, 0] }, 0.1),
]) {
  try {
    fn();
  } catch (err) {
    errors.push(err.name + ': ' + err.message);
  }
}
assert.deepEqual(errors, [
  'RangeError: invalid PID interval or dimension',
  'RangeError: missing PID target',
  'RangeError: expected a nonzero PID rotation',
]);
console.log(errors.length);
console.log(errors.join(' | '));
```
**Out[4]=**
```text
3
RangeError: invalid PID interval or dimension | RangeError: missing PID target | RangeError: expected a nonzero PID rotation
```

## See Also

See [`applyPidCorrection`](applyPidCorrection.md) to apply the velocity change directly, [`createPidController`](createPidController.md) to initialize a controller, and [`resetPidIntegrals`](resetPidIntegrals.md) to clear accumulated error.

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`resetPidIntegrals`](resetPidIntegrals.md) · [`setPidAxes`](setPidAxes.md) · [`setPidGains`](setPidGains.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L214`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/pid.ts#L214)

<!-- END GENERATED -->
