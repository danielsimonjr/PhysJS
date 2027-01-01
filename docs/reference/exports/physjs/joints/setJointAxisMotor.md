[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointAxisMotor

# setJointAxisMotor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:667`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L667)

**Usage**

```ts
setJointAxisMotor(world, handle, axis, motor?)
```

`setJointAxisMotor(world, handle, axis, motor?)` sets or replaces the per-axis motor/servo on a `generic` or `spherical` joint along `axis` (`LinX`, `LinY`, `LinZ`, `AngX`, `AngY`, `AngZ`), or disengages it when `motor` is omitted.

## Import

```ts
import { setJointAxisMotor } from '@danielsimonjr/physjs';
```

## Details

- Validates that `axis` is valid for `joint.type` and `world.dims` (angular axes only on spherical, only `AngZ` angular in 2-D, unlocked axes on generic) and that `axis` is not locked by `lockedAxes`.
- Accepts a `JointAxisMotor` velocity drive (`{ speed, maxEffort }`) or position servo (`{ target, stiffness, maxEffort }` with optional `damping`; an angular `target` lies strictly between `-pi` and `pi` except on a continuous axis), preserving any existing `limits` on the same axis.
- Omitting `motor` clears only the motor on `axis` (keeping its limits if present) and wakes both connected bodies.

### TypeScript signatures

```ts
function setJointAxisMotor(world: World, handle: JointHandle, axis: JointAxis, motor?: JointAxisMotor): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { JointAxesMask, addBody, addJoint, createWorld, getJoint, getJointAxisCoordinate, setJointAxisMotor, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Drive the `LinX` axis of a 3-D generic joint at `2 m/s` and verify its velocity after stepping.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0],
  lockedAxes: JointAxesMask.LinY | JointAxesMask.LinZ | JointAxesMask.AngX | JointAxesMask.AngY | JointAxesMask.AngZ
});
setJointAxisMotor(world, j, 'LinX', { speed: 2, maxEffort: 50 });
step(world, 0.1);
const c = getJointAxisCoordinate(world, j, 'LinX');
assert.ok(Math.abs(c.speed - 2) < 1e-6);
assert.ok(Math.abs(c.position - 0.2) < 1e-4);
console.log(Number(c.speed.toFixed(4)), Number(c.position.toFixed(4)));
```
**Out[1]=**
```text
2 0.2
```

### Scope

Disengage the axis motor by omitting the fourth argument.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], lockedAxes: 0 });
setJointAxisMotor(world, j, 'AngZ', { speed: 1, maxEffort: 10 });
setJointAxisMotor(world, j, 'AngZ');
assert.equal(getJoint(world, j).axisControls, undefined);
const c = getJointAxisCoordinate(world, j, 'AngZ');
assert.ok(Math.abs(c.speed) < 1e-12);
console.log(Math.abs(c.speed));
```
**Out[2]=**
```text
0
```

### Properties and Relations

Supports per-axis position servo (`target`, `stiffness`, `damping`, `maxEffort`) on an angular axis (`AngZ`, radians).

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0],
  lockedAxes: JointAxesMask.LinX | JointAxesMask.LinY | JointAxesMask.LinZ | JointAxesMask.AngX | JointAxesMask.AngY
});
setJointAxisMotor(world, j, 'AngZ', { target: 0.5, stiffness: 50, damping: 10, maxEffort: 50 });
step(world, 0.1);
const c = getJointAxisCoordinate(world, j, 'AngZ');
assert.ok(c.position > 0 && c.speed > 0);
console.log(c.position > 0, c.speed > 0);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Attaching a motor to a locked axis or on an unsupported joint type throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const gen = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], lockedAxes: JointAxesMask.LinX });
const dist = addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const errs = [];
for (const fn of [
  () => setJointAxisMotor(world, gen, 'LinX', { speed: 1, maxEffort: 10 }),
  () => setJointAxisMotor(world, dist, 'LinX', { speed: 1, maxEffort: 10 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`setJointAxisLimits`](setJointAxisLimits.md), [`getJointAxisCoordinate`](getJointAxisCoordinate.md), and [`setJointLockedAxes`](setJointLockedAxes.md).

[`setJointAxisLimits`](setJointAxisLimits.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`setJointLockedAxes`](setJointLockedAxes.md) · [`setJointMotor`](setJointMotor.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L667`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L667)

<!-- END GENERATED -->
