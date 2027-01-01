[PhysJS Reference](../../index.md) / [Multibody](index.md) / createMultibody

# createMultibody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:458`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L458)

**Usage**

```ts
createMultibody(descriptor)
```

`createMultibody(descriptor)` validates and compiles a reduced-coordinate articulated rigid-body tree (`Multibody`) with optional floating base, joint limits/drives/mimics, closed kinematic `loops`, and shaft devices (`planetaries`, `clutches`, `torqueConverters`, `shaftEngines`, `shaftGearboxes`).

## Import

```ts
import { createMultibody } from '@danielsimonjr/physjs';
```

## Details

- Requires a `links` array (it may be empty only with a `floatingBase`). Each `parent` must name an earlier link or the floating base; a link without `parent` attaches to the floating base, or to the world when there is none. Each `type` is `"fixed"`, `"revolute"`, `"hinge"`, `"prismatic"` or `"spherical"`, with positive `mass` and positive principal `inertia` that satisfies the triangle inequality.
- Allocates contiguous `position`, `velocity`, `motorEffort`, and `limitImpulse` `Float64Array` buffers. Floating bases occupy 7 position slots (`[x, y, z, qw, qx, qy, qz]` scalar-first unit quaternion) and 6 velocity DOFs; spherical joints occupy 4 position slots (`[w, x, y, z]`) and 3 velocity DOFs; scalar joints occupy 1 each.
- Validates optional `gravity` (default standard gravity along `-Y`, about `[0, -9.80665, 0]`), `loops`, `mimic` graphs, and internal shaft devices, initializing `time = 0`.

### TypeScript signatures

```ts
function createMultibody(descriptor: MultibodyDescriptor): Multibody
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a single-link planar pendulum multibody and inspect its generalized coordinates and initial time.

**In[1]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
assert.equal(arm.links.length, 1);
assert.equal(arm.position.length, 1);
assert.equal(arm.velocity.length, 1);
assert.equal(arm.time, 0);
console.log(arm.links.length, arm.position.length, arm.time);
```
**Out[1]=**
```text
1 1 0
```

### Scope

Create a floating-base multibody with a spherical child link (7+4=11 position entries, 6+3=9 velocity DOFs).

**In[2]:=**
```ts
const m = createMultibody({
  gravity: [0, -9.81, 0],
  floatingBase: { id: 'trunk', mass: 5, inertia: [1, 1, 1], position: [0, 1, 0], rotation: [1, 0, 0, 0] },
  links: [{ id: 'head', parent: 'trunk', type: 'spherical', origin: [0, 0.5, 0], mass: 1, inertia: [0.1, 0.1, 0.1] }]
});
assert.equal(m.position.length, 11);
assert.equal(m.velocity.length, 9);
console.log(m.position.length, m.velocity.length);
```
**Out[2]=**
```text
11 9
```

### Properties and Relations

Fixed links contribute inertia to their parent subtree without adding generalized DOFs.

**In[3]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'arm', type: 'hinge', axis: [0, 0, 1], mass: 2, inertia: [1, 1, 1] },
    { id: 'payload', parent: 'arm', type: 'fixed', origin: [1, 0, 0], mass: 3, inertia: [0.5, 0.5, 0.5] }
  ]
});
assert.equal(m.links.length, 2);
assert.equal(m.velocity.length, 1);
console.log(m.links.length, m.velocity.length);
```
**Out[3]=**
```text
2 1
```

### Possible Issues

A duplicate link ID throws `TypeError`. An unknown parent or a non-positive mass throws `RangeError`.

**In[4]:=**
```ts
const errs = [];
for (const desc of [
  { links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }, { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] },
  { links: [{ id: 'a', parent: 'missing', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] },
  { links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 0, inertia: [1, 1, 1] }] }
]) {
  try { createMultibody(desc); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError","RangeError"]
```

## See Also

See [`stepMultibody`](stepMultibody.md), [`forwardKinematics`](forwardKinematics.md), [`forwardDynamics`](forwardDynamics.md), and [`createMultibodyScene`](createMultibodyScene.md).

[`stepMultibody`](stepMultibody.md) · [`forwardKinematics`](forwardKinematics.md) · [`forwardDynamics`](forwardDynamics.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L458`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/model.ts#L458)

<!-- END GENERATED -->
