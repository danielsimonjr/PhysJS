[PhysJS Reference](../../index.md) / [Joints](index.md) / setWheelSuspension

# setWheelSuspension

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1127`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L1127)

**Usage**

```ts
setWheelSuspension(world, handle, suspensionHertz, suspensionDampingRatio)
```

`setWheelSuspension(world, handle, suspensionHertz, suspensionDampingRatio)` switches a `wheel` joint's suspension to frequency-parameterized `suspensionHertz` (Hz) and `suspensionDampingRatio`, zeroing its absolute `stiffness` and `damping` fields and waking both bodies.

## Import

```ts
import { setWheelSuspension } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `wheel` joint (`RangeError("expected a wheel")` otherwise), non-negative `suspensionHertz`, and non-negative `suspensionDampingRatio`.
- Works for both 2-D and 3-D wheel joints.

### TypeScript signatures

```ts
function setWheelSuspension(world: World, handle: JointHandle, suspensionHertz: number, suspensionDampingRatio: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setWheelSuspension } from '@danielsimonjr/physjs';
```

### Basic Examples

Replace stiffness/damping on a 3-D wheel joint with a 4 Hz, 0.7 damping-ratio suspension.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 15, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0], stiffness: 5000, damping: 200
});
setWheelSuspension(world, j, 4, 0.7);
const rec = getJoint(world, j);
assert.equal(rec.stiffness, 0);
assert.equal(rec.damping, 0);
assert.equal(rec.suspension.hertz, 4);
assert.equal(rec.suspension.dampingRatio, 0.7);
console.log(rec.stiffness, rec.suspension.hertz, rec.suspension.dampingRatio);
```
**Out[1]=**
```text
0 4 0.7
```

### Scope

Also applies to 2-D `wheel` joints.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -9.81] });
const chassis = addBody(world, { type: 'static' });
const wheel = addBody(world, { type: 'dynamic', mass: 5, inertia: [0.5] });
const j = addJoint(world, { type: 'wheel', bodyA: chassis, bodyB: wheel, anchorA: [0, 0], axis: [0, 1] });
setWheelSuspension(world, j, 5, 0.6);
assert.equal(getJoint(world, j).suspension.hertz, 5);
assert.equal(getJoint(world, j).suspension.dampingRatio, 0.6);
console.log(getJoint(world, j).suspension.hertz, getJoint(world, j).suspension.dampingRatio);
```
**Out[2]=**
```text
5 0.6
```

### Properties and Relations

Preserves 3-D wheel steering settings (`axle`) while updating suspension.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 15, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0], steeringAngle: 0.2
});
setWheelSuspension(world, j, 3, 0.8);
assert.equal(getJoint(world, j).axle.steeringAngle, 0.2);
assert.equal(getJoint(world, j).suspension.hertz, 3);
console.log(getJoint(world, j).axle.steeringAngle, getJoint(world, j).suspension.hertz);
```
**Out[3]=**
```text
0.2 3
```

### Possible Issues

Calling on a non-wheel joint or passing negative `suspensionHertz` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const w = addJoint(world, { type: 'wheel', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0], axle: [1, 0, 0] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
const errs = [];
for (const fn of [
  () => setWheelSuspension(world, h, 4, 0.7),
  () => setWheelSuspension(world, w, -1, 0.7)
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

See [`getWheelState`](getWheelState.md), [`setWheelSteering`](setWheelSteering.md), and [`setWheelSteeringLimits`](setWheelSteeringLimits.md).

[`getWheelState`](getWheelState.md) · [`setWheelSteering`](setWheelSteering.md) · [`setWheelSteeringLimits`](setWheelSteeringLimits.md) · [`addJoint`](addJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1127`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L1127)

<!-- END GENERATED -->
