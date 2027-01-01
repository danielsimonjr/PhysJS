[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointLockedAxes

# setJointLockedAxes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:514`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L514)

**Usage**

```ts
setJointLockedAxes(world, handle, mask)
```

`setJointLockedAxes(world, handle, mask)` replaces the locked-axis bitmask (`JointAxesMask`) of a live `generic` joint without resetting its reference pose, waking both connected bodies.

## Import

```ts
import { setJointLockedAxes } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `generic` joint (`RangeError("expected a generic joint")` otherwise) and a valid `JointAxesMask` integer for `world.dims` (`LinX | LinY | AngZ` in 2-D; all 6 axes in 3-D).
- Re-validates any existing `axisControls` so a locked axis cannot conflict with an active axis motor or axis limit.

### TypeScript signatures

```ts
function setJointLockedAxes(world: World, handle: JointHandle, mask: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { JointAxesMask, addBody, addJoint, createWorld, getJoint, setJointLockedAxes } from '@danielsimonjr/physjs';
```

### Basic Examples

Change a 3-D generic joint from locking all translations to locking only `LinX | LinY`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0],
  lockedAxes: JointAxesMask.LinX | JointAxesMask.LinY | JointAxesMask.LinZ
});
setJointLockedAxes(world, j, JointAxesMask.LinX | JointAxesMask.LinY);
assert.equal(getJoint(world, j).lockedAxes, JointAxesMask.LinX | JointAxesMask.LinY);
console.log(getJoint(world, j).lockedAxes);
```
**Out[1]=**
```text
3
```

### Scope

Setting `mask = 0` frees all six axes on a 3-D generic joint.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], lockedAxes: JointAxesMask.AngX });
setJointLockedAxes(world, j, 0);
assert.equal(getJoint(world, j).lockedAxes, 0);
console.log(getJoint(world, j).lockedAxes);
```
**Out[2]=**
```text
0
```

### Properties and Relations

Preserves non-conflicting `axisControls` on axes that remain unlocked.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0],
  lockedAxes: JointAxesMask.LinY,
  axisControls: { LinX: { limits: [-1, 1] } }
});
setJointLockedAxes(world, j, JointAxesMask.LinY | JointAxesMask.LinZ);
assert.deepEqual(getJoint(world, j).axisControls.LinX.limits, [-1, 1]);
console.log(getJoint(world, j).lockedAxes, JSON.stringify(getJoint(world, j).axisControls.LinX.limits));
```
**Out[3]=**
```text
6 [-1,1]
```

### Possible Issues

Using a non-generic joint or locking an axis that currently has `axisControls` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const hinge = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 1, 0] });
const gen = addJoint(world, {
  type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0],
  lockedAxes: 0, axisControls: { LinX: { limits: [-1, 1] } }
});
const errs = [];
for (const fn of [
  () => setJointLockedAxes(world, hinge, 0),
  () => setJointLockedAxes(world, gen, JointAxesMask.LinX)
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

See [`setJointAxisMotor`](setJointAxisMotor.md), [`setJointAxisLimits`](setJointAxisLimits.md), and [`getJointAxisCoordinate`](getJointAxisCoordinate.md) for generic joint axes.

[`setJointAxisMotor`](setJointAxisMotor.md) · [`setJointAxisLimits`](setJointAxisLimits.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md) · [`addJoint`](addJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L514`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L514)

<!-- END GENERATED -->
