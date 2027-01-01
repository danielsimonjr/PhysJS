[PhysJS Reference](../../index.md) / [Joints](index.md) / getPogoState

# getPogoState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1073`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L1073)

**Usage**

```ts
getPogoState(world, handle)
```

`getPogoState(world, handle)` returns the live projected `{ length, velocity, impulse }` of a 2-D `pogo` joint (`length` in m along `bodyB`'s world axis, internal spring `velocity` in m/s, and last normal `impulse` in N s).

## Import

```ts
import { getPogoState } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `pogo` joint (`RangeError("expected a pogo")` otherwise).
- Projects `(anchorB_world - anchorA_world)` onto `directionToWorld(bodyB, localAxisB)` and returns `{ length, velocity, impulse }`.

### TypeScript signatures

```ts
function getPogoState(world: World, handle: JointHandle): { length: number; velocity: number; impulse: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getPogoState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read a compressed 2-D pogo joint before and after one step under gravity.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -9.81] });
const ground = addBody(world, { type: 'static' });
const hopper = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [0, 0.8] });
const j = addJoint(world, {
  type: 'pogo', bodyA: ground, bodyB: hopper, anchorA: [0, 0], anchorB: [0, 0.8],
  normal: [0, 1], maxCompressionForce: 1000, restLength: 1.0, hertz: 4, dampingRatio: 0.5
});
const s0 = getPogoState(world, j);
step(world, 0.02);
const s1 = getPogoState(world, j);
assert.ok(Math.abs(s0.length - 0.8) < 1e-12);
assert.ok(s1.impulse > 0);
console.log(Number(s0.length.toFixed(2)), s1.impulse > 0);
```
**Out[1]=**
```text
0.8 true
```

### Scope

Read the vertical projection of the anchor separation with a horizontal offset.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -9.81] });
const ground = addBody(world, { type: 'static' });
const hopper = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [0.5, 1.2] });
const j = addJoint(world, {
  type: 'pogo', bodyA: ground, bodyB: hopper, anchorA: [0, 0], anchorB: [0.5, 1.2],
  normal: [0, 1], maxCompressionForce: 1000, restLength: 1.0, hertz: 4, dampingRatio: 0.5
});
const st = getPogoState(world, j);
assert.ok(Math.abs(st.length - 1.2) < 1e-12);
assert.equal(st.impulse, 0);
console.log(Number(st.length.toFixed(2)), st.impulse);
```
**Out[2]=**
```text
1.2 0
```

### Properties and Relations

With the default zero tension limit, an extended pogo produces zero impulse in this unloaded setup.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const hopper = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [0, 1.5] });
const j = addJoint(world, {
  type: 'pogo', bodyA: ground, bodyB: hopper, anchorA: [0, 0], anchorB: [0, 1.5],
  normal: [0, 1], maxCompressionForce: 1000, restLength: 1.0, hertz: 4, dampingRatio: 0.5
});
step(world, 0.02);
const st = getPogoState(world, j);
assert.ok(Math.abs(st.length - 1.5) < 1e-12);
assert.equal(Math.abs(st.impulse), 0);
console.log(Number(st.length.toFixed(2)), Math.abs(st.impulse));
```
**Out[3]=**
```text
1.5 0
```

### Possible Issues

Passing a non-pogo joint throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
const h = addJoint(world, { type: 'revolute', bodyA: a, bodyB: b, anchorA: [0, 0] });
let errName = '';
try { getPogoState(world, h); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`setPogoSpring`](setPogoSpring.md) to retune the pogo and [`addJoint`](addJoint.md) to create it.

[`setPogoSpring`](setPogoSpring.md) · [`addJoint`](addJoint.md) · [`getJointReaction`](getJointReaction.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1073`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/joints.ts#L1073)

<!-- END GENERATED -->
