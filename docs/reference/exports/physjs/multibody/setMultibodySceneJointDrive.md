[PhysJS Reference](../../index.md) / [Multibody](index.md) / setMultibodySceneJointDrive

# setMultibodySceneJointDrive

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-joints.ts:135`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/scene-joints.ts#L135)

**Usage**

```ts
setMultibodySceneJointDrive(joint, drive?)
```

`setMultibodySceneJointDrive(joint, drive?)` sets or replaces the PD servo (`{ target, speed?, stiffness, damping, maxEffort }`) on a drivable `MultibodySceneJoint` (`revolute` or `prismatic`), or disconnects the actuator when `drive` is omitted.

## Import

```ts
import { setMultibodySceneJointDrive } from '@danielsimonjr/physjs';
```

## Details

- Validates `joint.type` and `drive` via `sceneDrive(joint.type, drive)` (non-drivable joint types such as `point` or `fixed` throw `TypeError`, even when `drive` is omitted).
- A `revolute` `target` must lie in [-π, π] radians (`RangeError` otherwise), and `stiffness` and `damping` cannot both be zero.

### TypeScript signatures

```ts
function setMultibodySceneJointDrive(joint: MultibodySceneJoint, drive?: MultibodyDrive): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createMultibodySceneJoint, createWorld, multibodySceneJointState, setMultibodySceneJointDrive, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Install a hinge drive on a cross-mechanism scene joint and step to drive the relative angle.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map());
const sc2 = createMultibodyScene(world, m2, new Map());
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'h', type: 'revolute', linkA: 'a', linkB: 'b',
  axis: [0, 0, 1]
});
setMultibodySceneJointDrive(sj, { target: 0.5, stiffness: 40, damping: 10, maxEffort: 50 });
stepMultibodyScenes([sc1, sc2], 0.05, { joints: [sj] });
const st = multibodySceneJointState(sj);
assert.ok(st.coordinate > 0);
console.log(st.coordinate > 0);
```
**Out[1]=**
```text
true
```

### Scope

Omitting `drive` disconnects the actuator cleanly.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map());
const sc2 = createMultibodyScene(world, m2, new Map());
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'h', type: 'revolute', linkA: 'a', linkB: 'b',
  axis: [0, 0, 1],
  drive: { target: 0.5, stiffness: 40, damping: 10, maxEffort: 50 }
});
setMultibodySceneJointDrive(sj);
stepMultibodyScenes([sc1, sc2], 0.05, { joints: [sj] });
const st = multibodySceneJointState(sj);
assert.equal(st.coordinate, 0);
assert.equal(st.driveEffort, 0);
console.log(st.driveEffort);
```
**Out[2]=**
```text
0
```

### Properties and Relations

A prismatic cross-mechanism rail drive moves B toward a positive target in metres with a positive motor force.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'prismatic', axis: [1, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'prismatic', axis: [1, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map());
const sc2 = createMultibodyScene(world, m2, new Map());
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'rail', type: 'prismatic', linkA: 'a', linkB: 'b', axis: [1, 0, 0]
});
setMultibodySceneJointDrive(sj, { target: 0.2, stiffness: 50, damping: 10, maxEffort: 50 });
stepMultibodyScenes([sc1, sc2], 0.05, { joints: [sj] });
const st = multibodySceneJointState(sj);
assert.ok(st.coordinate > 0 && st.driveEffort > 0);
console.log(st.coordinate > 0 && st.driveEffort > 0);
```
**Out[3]=**
```text
true
```

### Possible Issues

Setting a drive on a `point` scene joint throws `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'p', type: 'point', linkA: 'a', linkB: 'b', anchorA: [0.5, 0, 0], anchorB: [-0.5, 0, 0]
});
let errName = '';
try { setMultibodySceneJointDrive(sj, { target: 0, stiffness: 10, damping: 1, maxEffort: 10 }); } catch (e) { errName = e.name; }
assert.equal(errName, 'TypeError');
console.log(errName);
```
**Out[4]=**
```text
TypeError
```

## See Also

See [`createMultibodySceneJoint`](createMultibodySceneJoint.md), [`multibodySceneJointState`](multibodySceneJointState.md), and [`setMultibodyDrive`](setMultibodyDrive.md).

[`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`multibodySceneJointState`](multibodySceneJointState.md) · [`setMultibodyDrive`](setMultibodyDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-joints.ts#L135`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/scene-joints.ts#L135)

<!-- END GENERATED -->
