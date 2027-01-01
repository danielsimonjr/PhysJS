[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointCoordinate

# getJointCoordinate

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:850`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L850)

**Usage**

```ts
getJointCoordinate(world, handle)
```

`getJointCoordinate(world, handle)` returns the instantaneous scalar `{ position, speed }` of a 1-DOF joint (`hinge`, `revolute`, `screw`, `planar` in radians and rad/s; `prismatic`, `pointOnLine`, `wheel` suspension, `distance`, `rope`, `spring`, `cylindrical` translation in metres and m/s).

## Import

```ts
import { getJointCoordinate } from '@danielsimonjr/physjs';
```

## Details

- For angular joints (`row.drive === "angular"`), returns `hingeAngle` (principal `(-pi, pi]`, or unwrapped for `continuousAngle: true` and `screw`) and `dot(wb - wa, worldAxis)`.
- For slider joints (`prismatic`, `pointOnLine`, `wheel`, `cylindrical`), projects anchor separation onto the world slide axis `axis` and includes the rotating-frame term `dot(offset, cross(wa, axis))`. For `distance`, `rope`, and `spring` joints, returns anchor separation length and radial opening rate.
- Throws `RangeError("joint has no scalar coordinate")` for multi-DOF or fully locked joints such as `fixed`, `generic`, `spherical`, `universal`, or `motor`.

### TypeScript signatures

```ts
function getJointCoordinate(world: World, handle: JointHandle): { position: number; speed: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJointCoordinate } from '@danielsimonjr/physjs';
```

### Basic Examples

Read hinge angle (rad) and angular velocity (rad/s) from a 3-D hinge joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 2.5] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1] });
const c = getJointCoordinate(world, j);
assert.equal(c.position, 0);
assert.equal(c.speed, 2.5);
console.log(c.position, c.speed);
```
**Out[1]=**
```text
0 2.5
```

### Scope

Read separation length and radial speed from a `spring` joint.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [0, 0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [3, 4, 0], linearVelocity: [0.6, 0.8, 0] });
const j = addJoint(world, { type: 'spring', bodyA: a, bodyB: b, anchorA: [0, 0, 0], anchorB: [3, 4, 0], stiffness: 10 });
const c = getJointCoordinate(world, j);
assert.equal(c.position, 5);
assert.ok(Math.abs(c.speed - 1) < 1e-12);
console.log(c.position, Number(c.speed.toFixed(4)));
```
**Out[2]=**
```text
5 1
```

### Properties and Relations

Read slider displacement and speed from a `prismatic` joint.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], linearVelocity: [4, 0, 0] });
const j = addJoint(world, { type: 'prismatic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
const c = getJointCoordinate(world, j);
assert.equal(c.position, 0);
assert.equal(c.speed, 4);
console.log(c.position, c.speed);
```
**Out[3]=**
```text
0 4
```

### Possible Issues

Calling `getJointCoordinate` on a `fixed` or `generic` joint throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const fix = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const gen = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], lockedAxes: 0 });
const errs = [];
for (const h of [fix, gen]) {
  try { getJointCoordinate(world, h); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`getJointAxisCoordinate`](getJointAxisCoordinate.md) for `generic`/`spherical` axes and [`setJointMotor`](setJointMotor.md) / [`setJointLimits`](setJointLimits.md).

[`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`setJointMotor`](setJointMotor.md) · [`setJointLimits`](setJointLimits.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L850`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L850)

<!-- END GENERATED -->
