[PhysJS Reference](../../index.md) / [Joints](index.md) / setJointAxisLimits

# setJointAxisLimits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:555`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L555)

**Usage**

```ts
setJointAxisLimits(world, handle, axis, limits?)
```

`setJointAxisLimits(world, handle, axis, limits?)` sets or replaces the `[lower, upper]` stops on a single unlocked axis of a `generic` or `spherical` joint, or releases those stops when `limits` is omitted.

## Import

```ts
import { setJointAxisLimits } from '@danielsimonjr/physjs';
```

## Details

- Validates `axis` against `joint.type`, `world.dims`, and `lockedAxes`, and validates `[lower, upper]` (`lower <= upper`; angular axes in radians and strictly between `-pi` and `pi` except on a continuous axis, linear axes in metres). A spherical joint takes only angular axes, and a 2-D world only `AngZ` as an angular axis.
- Preserves any existing `motor` configured on the same axis and wakes both connected bodies.

### TypeScript signatures

```ts
function setJointAxisLimits(world: World, handle: JointHandle, axis: JointAxis, limits?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setJointAxisLimits } from '@danielsimonjr/physjs';
```

### Basic Examples

Set and then clear travel stops on `LinX` of a generic joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], lockedAxes: 0 });
setJointAxisLimits(world, j, 'LinX', [-0.5, 0.5]);
const set = getJoint(world, j).axisControls.LinX.limits;
setJointAxisLimits(world, j, 'LinX');
const cleared = getJoint(world, j).axisControls;
assert.deepEqual(set, [-0.5, 0.5]);
assert.equal(cleared, undefined);
console.log(JSON.stringify(set), cleared);
```
**Out[1]=**
```text
[-0.5,0.5] undefined
```

### Scope

Set angular limits (radians) on `AngZ` in a 2-D generic joint.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const j = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0], lockedAxes: 0 });
setJointAxisLimits(world, j, 'AngZ', [-0.4, 0.4]);
assert.deepEqual(getJoint(world, j).axisControls.AngZ.limits, [-0.4, 0.4]);
console.log(JSON.stringify(getJoint(world, j).axisControls.AngZ.limits));
```
**Out[2]=**
```text
[-0.4,0.4]
```

### Properties and Relations

Clearing limits on an axis leaves an existing motor on that same axis intact.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0, 0], lockedAxes: 0,
  axisControls: { LinX: { motor: { speed: 1, maxEffort: 10 }, limits: [-1, 1] } }
});
setJointAxisLimits(world, j, 'LinX');
const ctrl = getJoint(world, j).axisControls.LinX;
assert.equal(ctrl.limits, undefined);
assert.equal(ctrl.motor.speed, 1);
console.log(ctrl.limits, ctrl.motor.speed);
```
**Out[3]=**
```text
undefined 1
```

### Possible Issues

Inverted bounds (`lower > upper`) or a 3-D axis in a 2-D world throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const j = addJoint(world, { type: 'generic', bodyA: a, bodyB: b, anchorA: [0, 0], lockedAxes: 0 });
const errs = [];
for (const fn of [
  () => setJointAxisLimits(world, j, 'LinX', [1, -1]),
  () => setJointAxisLimits(world, j, 'LinZ', [-1, 1])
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

See [`setJointAxisMotor`](setJointAxisMotor.md) and [`setJointLimits`](setJointLimits.md) for single-axis joints.

[`setJointAxisMotor`](setJointAxisMotor.md) · [`setJointLimits`](setJointLimits.md) · [`setJointLockedAxes`](setJointLockedAxes.md) · [`getJointAxisCoordinate`](getJointAxisCoordinate.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L555`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L555)

<!-- END GENERATED -->
