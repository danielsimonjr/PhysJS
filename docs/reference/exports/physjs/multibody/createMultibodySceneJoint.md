[PhysJS Reference](../../index.md) / [Multibody](index.md) / createMultibodySceneJoint

# createMultibodySceneJoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-joints.ts:54`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/multibody/scene-joints.ts#L54)

**Usage**

```ts
createMultibodySceneJoint(sceneA, sceneB, descriptor)
```

`createMultibodySceneJoint(sceneA, sceneB, descriptor)` creates a frozen cross-mechanism constraint (`MultibodySceneJoint`) connecting `linkA` in `sceneA` to `linkB` in `sceneB` inside the same `world` (supporting `point`, `distance`, `rope`, `angular`, `fixed`, `revolute`, `prismatic`, `gear`, `pulley`, and guided cables) to pass into `stepMultibodyScenes`.

## Import

```ts
import { createMultibodySceneJoint } from '@danielsimonjr/physjs';
```

## Details

- Requires `sceneA.world === sceneB.world` and distinct mechanisms (`sceneA.multibody !== sceneB.multibody`, except for guided cables with `guides`), non-empty string `id`, and valid `linkA`/`linkB` IDs.
- Other fields, most of them specific to a joint type, are `anchorA`, `anchorB`, `length`/`maxLength`, `stiffness`/`damping`, `axis`, `limits`, `drive`, `referenceRotation`, `radiusA`/`radiusB`/`ratio`, `guides` (rope only), `stabilization`, and boolean `collideConnected` (default `false`). A `distance` joint requires `length`, and a `rope` requires `length` or `maxLength`.
- `anchorA` and `anchorB` are offsets in each link's centre-of-mass frame (default origin). `axis` is in `linkA`'s frame for `revolute` (default +Z) and `prismatic` (default +X), and in world coordinates for `gear` and `pulley`. `referenceRotation` is the zero orientation of B in A axes, `[w, x, y, z]`, captured from the current poses by default.

### TypeScript signatures

```ts
function createMultibodySceneJoint(a: MultibodyScene, b: MultibodyScene, descriptor: MultibodySceneJointDescriptor): MultibodySceneJoint
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createMultibodySceneJoint, createWorld, multibodySceneJointState, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Connect two multibody mechanisms with a `distance` scene joint and step them together.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'rod', type: 'distance', linkA: 'a', linkB: 'b',
  anchorA: [0, 0, 0], anchorB: [0, 0, 0], length: 2
});
stepMultibodyScenes([sc1, sc2], 0.05, { joints: [sj] });
const st = multibodySceneJointState(sj);
assert.equal(sj.id, 'rod');
assert.equal(sj.type, 'distance');
assert.ok(Math.abs(st.error) < 1e-5);
console.log(sj.id, sj.type, Math.abs(st.error) < 1e-5);
```
**Out[1]=**
```text
rod distance true
```

### Scope

Create a cross-mechanism revolute joint with travel limits in radians.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'pin', type: 'revolute', linkA: 'a', linkB: 'b',
  anchorA: [0.5, 0, 0], anchorB: [-0.5, 0, 0], axis: [0, 0, 1],
  limits: [-1, 1]
});
assert.equal(sj.type, 'revolute');
assert.equal(sj.collideConnected, false);
console.log(sj.type, sj.collideConnected);
```
**Out[2]=**
```text
revolute false
```

### Properties and Relations

The returned `MultibodySceneJoint` object is frozen.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'tie', type: 'point', linkA: 'a', linkB: 'b', anchorA: [0.5, 0, 0], anchorB: [-0.5, 0, 0]
});
assert.equal(Object.isFrozen(sj), true);
console.log(Object.isFrozen(sj));
```
**Out[3]=**
```text
true
```

### Possible Issues

Joining a mechanism to itself (without `guides`), mechanisms in different worlds, or an unknown link throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const otherWorld = createWorld({ dims: 3, gravity: [0, 0, 0] });
const scOther = createMultibodyScene(otherWorld, m2, new Map());
const errs = [];
for (const fn of [
  () => createMultibodySceneJoint(sc1, sc1, { id: 'j1', type: 'point', linkA: 'a', linkB: 'a' }),
  () => createMultibodySceneJoint(sc1, scOther, { id: 'j2', type: 'point', linkA: 'a', linkB: 'b' }),
  () => createMultibodySceneJoint(sc1, sc2, { id: 'j3', type: 'point', linkA: 'nope', linkB: 'b' })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`multibodySceneJointState`](multibodySceneJointState.md), [`setMultibodySceneJointDrive`](setMultibodySceneJointDrive.md), and [`stepMultibodyScenes`](stepMultibodyScenes.md).

[`multibodySceneJointState`](multibodySceneJointState.md) · [`setMultibodySceneJointDrive`](setMultibodySceneJointDrive.md) · [`stepMultibodyScenes`](stepMultibodyScenes.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-joints.ts#L54`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/multibody/scene-joints.ts#L54)

<!-- END GENERATED -->
