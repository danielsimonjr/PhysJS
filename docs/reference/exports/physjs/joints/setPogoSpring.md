[PhysJS Reference](../../index.md) / [Joints](index.md) / setPogoSpring

# setPogoSpring

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1056`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L1056)

**Usage**

```ts
setPogoSpring(world, handle, restLength, hertz, dampingRatio)
```

`setPogoSpring(world, handle, restLength, hertz, dampingRatio)` retunes a 2-D `pogo` joint's `restLength` (m), spring frequency `hertz` (Hz), and `dampingRatio` without discarding its internal spring `velocity` or `impulse` state.

## Import

```ts
import { setPogoSpring } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `pogo` joint (`joint.pogo` present; throws `RangeError("expected a pogo")` otherwise).
- Supply a non-negative rest length, frequency, and damping ratio. A frequency of zero disables the spring response. The update preserves stored spring velocity and impulse.

### TypeScript signatures

```ts
function setPogoSpring(world: World, handle: JointHandle, restLength: number, hertz: number, dampingRatio: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJoint, setPogoSpring } from '@danielsimonjr/physjs';
```

### Basic Examples

Retune a 2-D pogo joint's rest length, frequency, and damping ratio.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -9.81] });
const ground = addBody(world, { type: 'static' });
const hopper = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [0, 1] });
const j = addJoint(world, {
  type: 'pogo', bodyA: ground, bodyB: hopper, anchorA: [0, 0], anchorB: [0, 1],
  normal: [0, 1], maxCompressionForce: 1000, restLength: 1, hertz: 3, dampingRatio: 0.5
});
setPogoSpring(world, j, 1.2, 5, 0.8);
const rec = getJoint(world, j);
assert.equal(rec.restLength, 1.2);
assert.equal(rec.pogo.hertz, 5);
assert.equal(rec.pogo.dampingRatio, 0.8);
console.log(rec.restLength, rec.pogo.hertz, rec.pogo.dampingRatio);
```
**Out[1]=**
```text
1.2 5 0.8
```

### Scope

Set the frequency to zero to disable the pogo spring response.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -9.81] });
const ground = addBody(world, { type: 'static' });
const hopper = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [0, 1] });
const j = addJoint(world, {
  type: 'pogo', bodyA: ground, bodyB: hopper, anchorA: [0, 0], anchorB: [0, 1],
  normal: [0, 1], maxCompressionForce: 1000, restLength: 1, hertz: 3, dampingRatio: 0.5
});
setPogoSpring(world, j, 0.8, 0, 0.4);
assert.equal(getJoint(world, j).restLength, 0.8);
assert.equal(getJoint(world, j).pogo.hertz, 0);
console.log(getJoint(world, j).restLength, getJoint(world, j).pogo.hertz);
```
**Out[2]=**
```text
0.8 0
```

### Properties and Relations

Retuning preserves the pogo's internal `velocity` and `impulse` accumulators.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -9.81] });
const ground = addBody(world, { type: 'static' });
const hopper = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [0, 0.8] });
const j = addJoint(world, {
  type: 'pogo', bodyA: ground, bodyB: hopper, anchorA: [0, 0], anchorB: [0, 0.8],
  normal: [0, 1], maxCompressionForce: 1000, restLength: 1, hertz: 4, dampingRatio: 0.5, velocity: 0.25, impulse: 2
});
const before = getJoint(world, j).pogo;
setPogoSpring(world, j, 1.1, 5, 0.6);
const after = getJoint(world, j).pogo;
assert.equal(before.velocity, 0.25);
assert.equal(before.impulse, 2);
assert.equal(after.velocity, before.velocity);
assert.equal(after.impulse, before.impulse);
console.log(after.velocity, after.impulse);
```
**Out[3]=**
```text
0.25 2
```

### Possible Issues

Calling on a non-pogo joint or passing negative `hertz` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [0, 1] });
const p = addJoint(world, { type: 'pogo', bodyA: a, bodyB: b, anchorA: [0, 0], anchorB: [0, 1], normal: [0, 1], maxCompressionForce: 1000, restLength: 1, hertz: 3, dampingRatio: 0.5 });
const s = addJoint(world, { type: 'spring', bodyA: a, bodyB: b, anchorA: [0, 0], anchorB: [0, 1], stiffness: 50 });
const errs = [];
for (const fn of [
  () => setPogoSpring(world, s, 1, 3, 0.5),
  () => setPogoSpring(world, p, 1, -1, 0.5)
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

See [`getPogoState`](getPogoState.md) to read pogo length, velocity, and impulse.

[`getPogoState`](getPogoState.md) · [`setJointSpring`](setJointSpring.md) · [`addJoint`](addJoint.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1056`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/joints.ts#L1056)

<!-- END GENERATED -->
