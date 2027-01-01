[PhysJS Reference](../../index.md) / [Joints](index.md) / getTransmissionState

# getTransmissionState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:823`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L823)

**Usage**

```ts
getTransmissionState(world, handle)
```

`getTransmissionState(world, handle)` returns the live pitch-point geometry (`pointA`, `pointB`, common tangent `direction`) and signed surface speeds (`speedA`, `speedB`, `slip = speedB - speedA` in m/s) for a `gear`, `pulley` or `rackPinion` joint, or `undefined` if there is currently no valid line of contact.

## Import

```ts
import { getTransmissionState } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `gear`, `pulley` or `rackPinion` joint (`joint.transmission` present; throws `RangeError("expected a gear or pulley joint")` otherwise).
- Returns vectors sliced to `world.dims` (`2` in 2-D, `3` in 3-D). `slip` measures `speedB - speedA` along `direction`.

### TypeScript signatures

```ts
function getTransmissionState(world: World, handle: JointHandle): { pointA: number[]; pointB: number[]; direction: number[]; speedA: number; speedB: number; slip: number; } | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getTransmissionState } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect pitch contact points and surface speeds of a 2-D `gear` joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [0, 0], angularVelocity: [2] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [3, 0], angularVelocity: [-1] });
const j = addJoint(world, {
  type: 'gear', bodyA: a, bodyB: b, anchorA: [0, 0], anchorB: [3, 0],
  ratio: 0.5
});
const st = getTransmissionState(world, j);
assert.ok(st !== undefined);
assert.deepEqual(st.pointA, [1, 0]);
assert.deepEqual(st.pointB, [1, 0]);
assert.ok(Math.abs(st.speedA - 2) < 1e-12);
assert.ok(Math.abs(st.speedB - 2) < 1e-12);
assert.ok(Math.abs(st.slip) < 1e-12);
console.log(Number(st.speedA.toFixed(2)), Number(st.speedB.toFixed(2)), Number(st.slip.toFixed(4)));
```
**Out[1]=**
```text
2 2 0
```

### Scope

Works for 3-D `pulley` joints as well, returning 3-component points and tangent direction.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [0, 0, 0], angularVelocity: [0, 0, 4] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [4, 0, 0], angularVelocity: [0, 0, 2] });
const j = addJoint(world, {
  type: 'pulley', bodyA: a, bodyB: b, anchorA: [0, 0, 0], anchorB: [4, 0, 0],
  axis: [0, 0, 1], radiusA: 0.5, radiusB: 1.0
});
const st = getTransmissionState(world, j);
assert.ok(st !== undefined && st.direction.length === 3);
assert.equal(st.pointA.length, 3);
assert.equal(st.pointB.length, 3);
assert.ok(Math.abs(st.slip) < 1e-12);
console.log(st.direction.length, Number(st.slip.toFixed(4)));
```
**Out[2]=**
```text
3 0
```

### Properties and Relations

Reports nonzero `slip = speedB - speedA` whenever the two wheels have mismatched tangential surface speeds.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [0, 0], angularVelocity: [3] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [2, 0], angularVelocity: [0] });
const j = addJoint(world, {
  type: 'gear', bodyA: a, bodyB: b, anchorA: [0, 0], anchorB: [2, 0],
  ratio: 1
});
const st = getTransmissionState(world, j);
assert.equal(st.slip, st.speedB - st.speedA);
assert.equal(st.speedA, 3);
assert.equal(st.speedB, 0);
assert.equal(st.slip, -3);
console.log(st.speedA, st.speedB, st.slip);
```
**Out[3]=**
```text
3 0 -3
```

### Possible Issues

Calling `getTransmissionState` on a joint with no shaft transmission throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const h = addJoint(world, { type: 'revolute', bodyA: a, bodyB: b, anchorA: [0, 0] });
let errName = '';
try { getTransmissionState(world, h); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addJoint`](addJoint.md) to create `gear`, `pulley` and `rackPinion` joints and [`addPlanetary`](addPlanetary.md) for three-shaft epicyclic gearsets.

[`addJoint`](addJoint.md) · [`addPlanetary`](addPlanetary.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L823`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L823)

<!-- END GENERATED -->
