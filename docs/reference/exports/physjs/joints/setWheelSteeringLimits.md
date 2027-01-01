[PhysJS Reference](../../index.md) / [Joints](index.md) / setWheelSteeringLimits

# setWheelSteeringLimits

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1175`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L1175)

**Usage**

```ts
setWheelSteeringLimits(world, handle, limits?)
```

`setWheelSteeringLimits(world, handle, limits?)` sets or replaces the `[min, max]` steering stops (rad) on a 3-D `wheel` joint independently of suspension travel and axle spin, or removes them when `limits` is omitted.

## Import

```ts
import { setWheelSteeringLimits } from '@danielsimonjr/physjs';
```

## Details

- Requires a live 3-D `wheel` joint (`joint.axle` present; throws `RangeError("steering requires a 3D wheel")` otherwise).
- Validates `[lower, upper]` in radians (`lower <= upper`, within `[-pi, pi]`) via `angularLimits` and wakes both connected bodies.

### TypeScript signatures

```ts
function setWheelSteeringLimits(world: World, handle: JointHandle, limits?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setWheelSteeringLimits } from '@danielsimonjr/physjs';
```

### Basic Examples

Set and then clear symmetric steering stops on a 3-D wheel joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0]
});
setWheelSteeringLimits(world, j, [-0.6, 0.6]);
const set = getJoint(world, j).axle.steeringLimits;
setWheelSteeringLimits(world, j);
const cleared = getJoint(world, j).axle.steeringLimits;
assert.deepEqual(set, [-0.6, 0.6]);
assert.equal(cleared, undefined);
console.log(JSON.stringify(set), cleared);
```
**Out[1]=**
```text
[-0.6,0.6] undefined
```

### Scope

Supports asymmetric steering lock stops such as `[-0.4, 0.7]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0]
});
setWheelSteeringLimits(world, j, [-0.4, 0.7]);
assert.deepEqual(getJoint(world, j).axle.steeringLimits, [-0.4, 0.7]);
console.log(JSON.stringify(getJoint(world, j).axle.steeringLimits));
```
**Out[2]=**
```text
[-0.4,0.7]
```

### Properties and Relations

Leaves `steeringAngle` and suspension settings untouched.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const chassis = addBody(world, { type: 'static' });
const hub = addBody(world, { type: 'dynamic', mass: 10, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'wheel', bodyA: chassis, bodyB: hub, anchorA: [0, 0, 0],
  axis: [0, 1, 0], axle: [1, 0, 0], steeringAngle: 0.15, suspensionHertz: 3
});
setWheelSteeringLimits(world, j, [-0.5, 0.5]);
assert.equal(getJoint(world, j).axle.steeringAngle, 0.15);
assert.equal(getJoint(world, j).suspension.hertz, 3);
console.log(getJoint(world, j).axle.steeringAngle);
```
**Out[3]=**
```text
0.15
```

### Possible Issues

Calling on a 2-D wheel or passing inverted bounds throws `RangeError`.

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
  () => setWheelSteeringLimits(w2, j2, [-0.5, 0.5]),
  () => setWheelSteeringLimits(w3, j3, [0.5, -0.5])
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

See [`setWheelSteering`](setWheelSteering.md) and [`getWheelState`](getWheelState.md) for 3-D wheel joints.

[`setWheelSteering`](setWheelSteering.md) · [`getWheelState`](getWheelState.md) · [`setWheelSuspension`](setWheelSuspension.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1175`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L1175)

<!-- END GENERATED -->
