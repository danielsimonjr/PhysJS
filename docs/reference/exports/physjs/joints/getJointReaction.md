[PhysJS Reference](../../index.md) / [Joints](index.md) / getJointReaction

# getJointReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:1575`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L1575)

**Usage**

```ts
getJointReaction(world, handle, source?)
```

`getJointReaction(world, handle, source?)` returns the last step's mean constraint `{ force, torque }` acting on `bodyB` at its anchor in world coordinates (`N` and `N m`), either as the total reaction or filtered by a specific coupling `source`.

## Import

```ts
import { getJointReaction } from '@danielsimonjr/physjs';
```

## Details

- Optional `source` may be `"motor"`, `"spring"`, `"steering"`, `"mimic"`, `"planetary"`, `"clutch"`, `"torqueConverter"`, `"shaftEngine"`, or `"shaftGearbox"`. Any other non-`undefined` string throws `RangeError("unknown joint reaction source")`.
- Returns `{ force: [fx, fy], torque: [tz] }` in 2-D and `{ force: [fx, fy, fz], torque: [tx, ty, tz] }` in 3-D, defaulting to zeros before the first step or when the requested source did not apply.

### TypeScript signatures

```ts
function getJointReaction(world: World, handle: JointHandle, source?: "motor" | "spring" | "steering" | "mimic" | "planetary" | "clutch" | "torqueConverter" | "shaftEngine" | "shaftGearbox"): { force: number[]; torque: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getJointReaction, setJointMotor, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the upward gravity support reaction force of a 3-D fixed joint holding a `2 kg` mass.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const anchor = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'fixed', bodyA: anchor, bodyB: load, anchorA: [0, 0, 0] });
step(world, 0.05);
const r = getJointReaction(world, j);
assert.ok(Math.abs(r.force[1] - 20) < 1e-6);
assert.equal(r.torque.length, 3);
console.log(Number(r.force[1].toFixed(2)), r.torque.length);
```
**Out[1]=**
```text
20 3
```

### Scope

Query only the `"motor"` reaction contribution on a driven hinge joint.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [0, 0, 1] });
setJointMotor(world, j, 2, 10);
step(world, 0.1);
const mr = getJointReaction(world, j, 'motor');
assert.ok(Math.abs(mr.torque[2] - 10) < 1e-6);
console.log(Number(mr.torque[2].toFixed(2)));
```
**Out[2]=**
```text
10
```

### Properties and Relations

In 2-D, `force` has 2 components (`[fx, fy]`) and `torque` has 1 component (`[tz]`).

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 3, inertia: [1] });
const j = addJoint(world, { type: 'revolute', bodyA: a, bodyB: b, anchorA: [0, 0] });
step(world, 0.05);
const r = getJointReaction(world, j);
assert.equal(r.force.length, 2);
assert.equal(r.torque.length, 1);
assert.ok(Math.abs(r.force[1] - 30) < 1e-6);
console.log(r.force.length, r.torque.length, Number(r.force[1].toFixed(2)));
```
**Out[3]=**
```text
2 1 30
```

### Possible Issues

An unknown `source` string or stale joint handle throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, 0, 0] });
const errs = [];
for (const fn of [
  () => getJointReaction(world, j, 'unknown'),
  () => getJointReaction(world, 9999)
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

See [`getJointCoordinate`](getJointCoordinate.md) and [`getJoint`](getJoint.md) for joint inspection.

[`getJointCoordinate`](getJointCoordinate.md) · [`getJoint`](getJoint.md) · [`setJointMotor`](setJointMotor.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L1575`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/joints.ts#L1575)

<!-- END GENERATED -->
