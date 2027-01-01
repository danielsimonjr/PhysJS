[PhysJS Reference](../../index.md) / [PID Control](index.md) / applyPidCorrection

# applyPidCorrection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:224`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/pid.ts#L224)

**Usage**

```ts
applyPidCorrection(world, controller, target, dt)
```

`applyPidCorrection(world, controller, target, dt)` computes the PID velocity correction for `controller.body`, updates `controller.integral`, adds the nonzero linear and angular corrections to the body's velocities, and returns `{ linear, angular }`.

## Import

```ts
import { applyPidCorrection } from '@danielsimonjr/physjs';
```

## Details

- All validation and gain calculations match `pidCorrection`: `dt` must be finite and positive, `world.dims` must match `controller.dims`, `controller.body` must be `'dynamic'`, and `target` must contain at least one of `position`, `linearVelocity`, `rotation`, or `angularVelocity`.
- Nonzero linear corrections are added to the body's world linear velocity via `setLinearVelocity` (m/s), and nonzero angular corrections are added to the body's world angular velocity via `setAngularVelocity` (rad/s). If all entries of a channel are `0`, its velocity setter is not called.
- In 3-D, `target.rotation` is a nonzero `[w, x, y, z]` quaternion (`2 * atan2` half-angle convention); in 2-D, it is a 1-element angle `[theta]` in radians about `+z`.
- Because corrections are applied directly as velocity increments before `step`, `maxCorrection` bounds the per-sample velocity change on each enabled axis in m/s or rad/s.
- Overflow in the added velocity or intermediate PID terms throws a `RangeError` before `controller.integral` is committed.

### TypeScript signatures

```ts
function applyPidCorrection(world: World, controller: PidController, target: PidTarget, dt: number): { linear: number[]; angular: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyPidCorrection, createPidController, createWorld, getAngularVelocity, getLinearVelocity } from '@danielsimonjr/physjs';
```

### Basic Examples

Apply a proportional-derivative linear correction in 2-D and observe the updated body velocity.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0], linearVelocity: [1, 0] });
const ctrl = createPidController(world, body, { kp: 3, ki: 0, kd: 1 });
const out = applyPidCorrection(world, ctrl, { position: [2, 0], linearVelocity: [0, 0] }, 0.1);
const vel = getLinearVelocity(world, body);
assert.deepEqual(out.linear, [5, 0]);
assert.deepEqual(vel, [6, 0]);
console.log(out.linear, vel);
```
**Out[1]=**
```text
[5,0] [6,0]
```

### Scope

Apply a 3-D angular correction toward a `pi / 2` rad rotation about `+z` using quaternion `[cos(pi/4), 0, 0, sin(pi/4)]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 2, ki: 0, kd: 0 });
const q = [Math.cos(Math.PI / 4), 0, 0, Math.sin(Math.PI / 4)];
const out = applyPidCorrection(world, ctrl, { rotation: q }, 0.1);
const w = getAngularVelocity(world, body);
assert.ok(Math.abs(out.angular[2] - Math.PI) < 1e-12);
assert.ok(Math.abs(w[2] - Math.PI) < 1e-12);
console.log(out.angular[2].toFixed(4), w[2].toFixed(4));
```
**Out[2]=**
```text
3.1416 3.1416
```

### Properties and Relations

`maxCorrection` clamps the per-sample velocity increment added to the body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(world, body, { kp: 10, ki: 0, kd: 0, maxCorrection: 2.5 });
const out = applyPidCorrection(world, ctrl, { position: [5, 0] }, 0.1);
const vel = getLinearVelocity(world, body);
assert.deepEqual(out.linear, [2.5, 0]);
assert.deepEqual(vel, [2.5, 0]);
console.log(out.linear, vel);
```
**Out[3]=**
```text
[2.5,0] [2.5,0]
```

### Possible Issues

Passing a world whose `dims` differs from `controller.dims` throws a `RangeError` without modifying the controller.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(w2, { type: 'dynamic', mass: 1 });
const ctrl = createPidController(w2, body, { kp: 1, ki: 1, kd: 0 });
let message = '';
try {
  applyPidCorrection(w3, ctrl, { position: [1, 0, 0] }, 0.1);
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(message, 'RangeError: invalid PID interval or dimension');
assert.deepEqual(ctrl.integral, [0, 0, 0]);
console.log(message);
```
**Out[4]=**
```text
RangeError: invalid PID interval or dimension
```

## See Also

See [`pidCorrection`](pidCorrection.md) to preview corrections without mutating the body, [`createPidController`](createPidController.md) to construct a controller, and [`setPidGains`](setPidGains.md) to retune gains.

[`pidCorrection`](pidCorrection.md) · [`createPidController`](createPidController.md) · [`setPidGains`](setPidGains.md) · [`setPidAxes`](setPidAxes.md) · [`resetPidIntegrals`](resetPidIntegrals.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L224`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/pid.ts#L224)

<!-- END GENERATED -->
