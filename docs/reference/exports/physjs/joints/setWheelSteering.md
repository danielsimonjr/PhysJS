[PhysJS Reference](../../index.md) / [Joints](index.md) / setWheelSteering

# setWheelSteering

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1028`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L1028)

**Usage**

```ts
setWheelSteering(world, handle, steeringAngle, drive?)
```

`setWheelSteering(world, handle, steeringAngle, drive?)` sets the target steering angle (rad) around the suspension axis of a 3-D `wheel` joint, optionally replacing its steering spring/torque drive (`steeringHertz`, `steeringDampingRatio`, `maxSteeringTorque`).

## Import

```ts
import { setWheelSteering } from '@danielsimonjr/physjs';
```

## Details

- Requires a live 3-D `wheel` joint (`joint.axle` present; throws `RangeError("steering requires a 3D wheel")` for 2-D wheels or other joint types).
- `steeringAngle` is in radians. When `drive` is provided, rejects unknown keys with `TypeError` and replaces `steeringSpring` and `maxSteeringTorque`; omitting `drive` keeps the existing steering drive settings.

### TypeScript signatures

```ts
function setWheelSteering(world: World, handle: JointHandle, steeringAngle: number, drive?: SteeringDrive): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, getWheelState, setWheelSteering, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a 3-D wheel joint to steer to `0.3 rad` and step to observe wheel heading change.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0]
});
setWheelSteering(world, j, 0.3, { steeringHertz: 8, steeringDampingRatio: 0.9, maxSteeringTorque: 200 });
for (let i = 0; i < 20; i++) step(world, 0.02);
const st = getWheelState(world, j);
assert.ok(Math.abs(st.steeringAngle - 0.3) < 0.05);
console.log(Math.abs(st.steeringAngle - 0.3) < 0.05);
```
**Out[1]=**
```text
true
```

### Scope

Omitting `drive` updates only `steeringAngle` while preserving `steeringSpring` and `maxSteeringTorque`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0], steeringHertz: 6, steeringDampingRatio: 0.8, maxSteeringTorque: 150
});
setWheelSteering(world, j, -0.25);
const axle = getJoint(world, j).axle;
assert.equal(axle.steeringAngle, -0.25);
assert.equal(axle.maxSteeringTorque, 150);
assert.deepEqual(axle.steeringSpring, { hertz: 6, dampingRatio: 0.8 });
console.log(axle.steeringAngle, axle.maxSteeringTorque);
```
**Out[2]=**
```text
-0.25 150
```

### Properties and Relations

Preserves `steeringLimits` when updating steering angle or drive.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0], steeringLimits: [-0.5, 0.5]
});
setWheelSteering(world, j, 0.2);
assert.deepEqual(getJoint(world, j).axle.steeringLimits, [-0.5, 0.5]);
setWheelSteering(world, j, 0.1, { steeringHertz: 4 });
assert.deepEqual(getJoint(world, j).axle.steeringLimits, [-0.5, 0.5]);
console.log(JSON.stringify(getJoint(world, j).axle.steeringLimits));
```
**Out[3]=**
```text
[-0.5,0.5]
```

### Possible Issues

Calling on a 2-D wheel joint throws `RangeError`, and unknown `drive` keys throw `TypeError`.

**In[4]:=**
```ts
const w2 = createWorld({ dims: 2, gravity: [0, 0] });
const a2 = addBody(w2, { type: 'static' });
const b2 = addBody(w2, { type: 'dynamic', mass: 1, inertia: [1] });
const j2 = addJoint(w2, { type: 'wheel', bodyA: a2, bodyB: b2, anchorA: [0, 0], axis: [0, 1] });
const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a3 = addBody(w3, { type: 'static' });
const b3 = addBody(w3, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j3 = addJoint(w3, { type: 'wheel', bodyA: a3, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 1, 0], axle: [1, 0, 0] });
const errs = [];
for (const fn of [
  () => setWheelSteering(w2, j2, 0.1),
  () => setWheelSteering(w3, j3, 0.1, { stiffness: 100 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`setWheelSteeringLimits`](setWheelSteeringLimits.md), [`getWheelState`](getWheelState.md), and [`setWheelSuspension`](setWheelSuspension.md).

[`setWheelSteeringLimits`](setWheelSteeringLimits.md) · [`getWheelState`](getWheelState.md) · [`setWheelSuspension`](setWheelSuspension.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1028`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L1028)

<!-- END GENERATED -->
