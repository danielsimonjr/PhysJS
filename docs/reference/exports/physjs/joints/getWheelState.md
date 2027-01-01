[PhysJS Reference](../../index.md) / [Joints](index.md) / getWheelState

# getWheelState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1191`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L1191)

**Usage**

```ts
getWheelState(world, handle)
```

`getWheelState(world, handle)` returns the live `{ travel, steeringAngle, spinSpeed }` of a 2-D or 3-D `wheel` joint (`travel` in m along the suspension axis, `steeringAngle` in rad, and `spinSpeed` in rad/s about the wheel axle).

## Import

```ts
import { getWheelState } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `wheel` joint (`RangeError("expected a wheel")` otherwise).
- `travel` is the signed anchor separation along body A's suspension axis; it does not subtract `restLength`.
- In 2-D (`!joint.axle`), reports `steeringAngle: 0` and `spinSpeed = wz_B - wz_A`. In 3-D, computes `steeringAngle` and spin axle via `wheelCoordinates` and projects `wb - wa` onto the current world axle.

### TypeScript signatures

```ts
function getWheelState(world: World, handle: JointHandle): { travel: number; steeringAngle: number; spinSpeed: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getWheelState } from '@danielsimonjr/physjs';
```

### Basic Examples

Read suspension travel, steering angle, and spin speed on a 3-D spinning wheel joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1], angularVelocity: [5, 0, 0] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0]
});
const st = getWheelState(world, j);
assert.equal(st.travel, 0);
assert.equal(st.steeringAngle, 0);
assert.equal(st.spinSpeed, 5);
console.log(st.travel, st.steeringAngle, st.spinSpeed);
```
**Out[1]=**
```text
0 0 5
```

### Scope

In 2-D, `steeringAngle` is always `0` and `spinSpeed` is relative angular velocity about `+Z`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const chassis = addBody(world, { type: 'static' });
const wheel = addBody(world, { type: 'dynamic', mass: 5, inertia: [0.5], angularVelocity: [3] });
const j = addJoint(world, { type: 'wheel', bodyA: chassis, bodyB: wheel, anchorA: [0, 0], axis: [0, 1] });
const st = getWheelState(world, j);
assert.equal(st.steeringAngle, 0);
assert.equal(st.spinSpeed, 3);
console.log(st.steeringAngle, st.spinSpeed);
```
**Out[2]=**
```text
0 3
```

### Properties and Relations

Anchors separated along the suspension axis appear directly in `travel`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static', position: [0, 0, 0] });
const hub = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1], position: [0, 0.25, 0] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0], anchorB: [0, 0.25, 0],
  axis: [0, 1, 0], axle: [1, 0, 0]
});
const st = getWheelState(world, j);
assert.ok(Math.abs(st.travel - 0.25) < 1e-12);
console.log(Number(st.travel.toFixed(2)));
```
**Out[3]=**
```text
0.25
```

### Possible Issues

Calling `getWheelState` on a non-wheel joint throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
let errName = '';
try { getWheelState(world, h); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setWheelSuspension`](setWheelSuspension.md), [`setWheelSteering`](setWheelSteering.md), and [`setWheelSteeringLimits`](setWheelSteeringLimits.md).

[`setWheelSuspension`](setWheelSuspension.md) · [`setWheelSteering`](setWheelSteering.md) · [`setWheelSteeringLimits`](setWheelSteeringLimits.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1191`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L1191)

<!-- END GENERATED -->
