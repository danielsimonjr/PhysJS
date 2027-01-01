[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyImpulse

# applyImpulse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:118`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/actions.ts#L118)

**Usage**

```ts
applyImpulse(world, body, value, point?)
```

`applyImpulse(world, body, value, point?)` applies the world-frame impulse `value`, in N s, to a dynamic body and changes its velocity at the call. With `point`, it also applies the angular impulse `(point - centre) x value`.

## Import

```ts
import { applyImpulse } from '@danielsimonjr/physjs';
```

## Details

- The linear velocity changes by `value / mass`. The angular velocity changes by `R I^-1 R^T ((point - centre) x value)`.
- Without `point` the impulse acts at the centre of mass and the spin does not change.
- `value` and `point` have 3 components in a 3-D world and 2 components in a 2-D world. `point` is a world point.
- The change is immediate. No `step` is necessary, and the impulse is not multiplied by a time.
- Axis locks apply to the result: a locked translation or rotation axis keeps a velocity of zero.
- A sleeping body wakes, and a `wake` event is queued.
- A static or kinematic body does not change, and the call does not throw.
- A value of the wrong length or type throws a `TypeError`, and a component that is not finite throws a `RangeError`. A new velocity that is not finite throws a `RangeError` (`impulse overflow`). The velocities do not change in these cases.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function applyImpulse(world: World, body: BodyHandle, value: NumericInput, point?: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyForce, applyImpulse, createWorld, getAngularVelocity, getLinearVelocity, isSleeping, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

An impulse of 6 N s on 2 kg changes the velocity by 3 m/s at once.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
applyImpulse(world, body, [6, 0]);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [3, 0]);
console.log(v);
```
**Out[1]=**
```text
[3,0]
```

### Scope

With a point at an arm of 2 m, the impulse of 1 N s also gives a spin of 2 / 4 = 0.5 rad/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [4] });
applyImpulse(world, body, [0, 1], [2, 0]);
const motion = { v: getLinearVelocity(world, body), w: getAngularVelocity(world, body) };
assert.deepEqual(motion, { v: [0, 1], w: [0.5] });
console.log(motion);
```
**Out[2]=**
```text
{"v":[0,1],"w":[0.5]}
```

A sleeping body wakes.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const before = isSleeping(world, body);
applyImpulse(world, body, [1, 0]);
const after = isSleeping(world, body);
assert.equal(before, true);
assert.equal(after, false);
console.log({ before, after });
```
**Out[3]=**
```text
{"before":true,"after":false}
```

### Properties and Relations

An impulse equals a force that acts for the same product of force and time: both bodies reach 2 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [9, 0] });
applyImpulse(world, a, [2, 0]);
applyForce(world, b, [4, 0]);
step(world, 0.5);
const v = [getLinearVelocity(world, a), getLinearVelocity(world, b)];
assert.deepEqual(v, [[2, 0], [2, 0]]);
console.log(v);
```
**Out[4]=**
```text
[[2,0],[2,0]]
```

### Possible Issues

A kinematic body ignores the impulse without an error. Its velocity stays 1 m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const lift = addBody(world, { type: 'kinematic-velocity', linearVelocity: [0, 1] });
applyImpulse(world, lift, [100, 0]);
const v = getLinearVelocity(world, lift);
assert.deepEqual(v, [0, 1]);
console.log(v);
```
**Out[5]=**
```text
[0,1]
```

A handle carries no world identity. A handle from world `a` moves the unrelated first body of world `b` to 3 m/s.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
applyImpulse(b, fromA, [3, 0]);
const v = getLinearVelocity(b, other);
assert.deepEqual(v, [3, 0]);
console.log(v);
```
**Out[6]=**
```text
[3,0]
```

## See Also

See [`applyAngularImpulse`](applyAngularImpulse.md) for a pure angular impulse, [`applyForceAtPoint`](applyForceAtPoint.md) for a force that acts during the next step, [`effectiveMassAtPoint`](effectiveMassAtPoint.md) for the response at a point, and [`explode`](explode.md) for radial impulses.

[`applyAngularImpulse`](applyAngularImpulse.md) · [`applyForceAtPoint`](applyForceAtPoint.md) · [`effectiveMassAtPoint`](effectiveMassAtPoint.md) · [`explode`](explode.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L118`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/dynamics/actions.ts#L118)

<!-- END GENERATED -->
