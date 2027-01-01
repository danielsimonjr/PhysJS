[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointAxisCoordinate

# getJointAxisCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:708`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L708)

**Usage**

```ts
getJointAxisCoordinate(world, handle, axis)
```

`getJointAxisCoordinate(world, handle, axis)` returns the instantaneous `{ position, speed }` along a single `JointAxis` (`LinX`, `LinY`, `LinZ`, `AngX`, `AngY`, `AngZ`) of a `generic` or `spherical` joint (angular axes only on `spherical`).

## Import

```ts
import { getJointAxisCoordinate } from '@danielsimonjr/physjs';
```

## Details

- Linear axes report metres and m/s (velocity of anchor B relative to the point of body A at the same place, projected onto the axis carried by A); angular axes report radians and rad/s (`dot(direction, wb - wa)`, where `direction` is the gradient of the angle).
- Throws `RangeError` if `handle` is not a live `generic`/`spherical` joint or if `axis` is invalid for the joint type or `world.dims`.

### TypeScript signatures

```ts
function getJointAxisCoordinate(world: World, handle: JointHandle, axis: JointAxis): { position: number; speed: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJointAxisCoordinate } from '@danielsimonjr/physjs';
```

### Basic Examples

Read initial linear velocity and angular velocity along `LinX` and `AngZ` of a generic joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], linearVelocity: [3, 0, 0], angularVelocity: [0, 0, 2] });
const j = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], lockedAxes: 0 });
const lx = getJointAxisCoordinate(world, j, 'LinX');
const az = getJointAxisCoordinate(world, j, 'AngZ');
assert.equal(lx.position, 0);
assert.equal(lx.speed, 3);
assert.equal(az.speed, 2);
console.log(lx.speed, az.speed);
```
**Out[1]=**
```text
3 2
```

### Scope

Read the angular axis `AngX` on a 3-D `spherical` joint.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [1.5, 0, 0] });
const j = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const ax = getJointAxisCoordinate(world, j, 'AngX');
assert.equal(ax.position, 0);
assert.equal(ax.speed, 1.5);
console.log(ax.position, ax.speed);
```
**Out[2]=**
```text
0 1.5
```

### Properties and Relations

A 2-D world supports `LinX`, `LinY`, and `AngZ`; read `LinY`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], linearVelocity: [0, -4] });
const j = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0], lockedAxes: 0 });
const ly = getJointAxisCoordinate(world, j, 'LinY');
assert.equal(ly.speed, -4);
console.log(ly.speed);
```
**Out[3]=**
```text
-4
```

### Possible Issues

Querying `LinX` on a `spherical` joint or a non-generic/non-spherical joint throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const sph = addJoint(world, { type: 'spherical', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
const errs = [];
for (const fn of [
  () => getJointAxisCoordinate(world, sph, 'LinX'),
  () => getJointAxisCoordinate(world, h, 'AngY')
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

See [`getJointCoordinate`](getJointCoordinate.md) for scalar joints and [`setJointAxisMotor`](setJointAxisMotor.md) / [`setJointAxisLimits`](setJointAxisLimits.md).

[`getJointCoordinate`](getJointCoordinate.md) · [`setJointAxisMotor`](setJointAxisMotor.md) · [`setJointAxisLimits`](setJointAxisLimits.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L708`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L708)

<!-- END GENERATED -->
