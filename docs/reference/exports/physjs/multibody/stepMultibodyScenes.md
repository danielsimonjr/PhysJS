[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepMultibodyScenes

# stepMultibodyScenes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:238`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene.ts#L238)

**Usage**

```ts
stepMultibodyScenes(scenes, dt, options?)
```

`stepMultibodyScenes(scenes, dt, options?)` advances one or more `MultibodySceneEntry` mechanisms sharing a common `world` together in one atomic step, supporting cross-mechanism `joints`, a shared `shaftNetwork`, `continuous` swept impacts, and `coupleRigidBodies`, returning `MultibodySceneContact[]`.

## Import

```ts
import { stepMultibodyScenes } from '@danielsimonjr/physjs';
```

## Details

- Requires a non-empty array `scenes` (`TypeError` otherwise). All entries must share one `world` (`RangeError` otherwise). Each entry can carry its own `efforts` and `selfCollision`.
- `options` supports `iterations`, `rigidStepper`, `joints` (`MultibodySceneJoint[]`), `shaftNetwork` (`MultibodyShaftNetwork`), `coupleRigidBodies`, and `continuous`.
- Returned `MultibodySceneContact` records add `sceneA` and `sceneB` indices to disambiguate link IDs across mechanisms (`undefined` for ordinary rigid bodies).

### TypeScript signatures

```ts
function stepMultibodyScenes(scenes: readonly MultibodySceneEntry[], dt: number, options?: MultibodyScenesOptions): MultibodySceneContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createWorld, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance two independent multibody mechanisms in one shared world with per-scene generalized efforts. The second hinge has inertia 1.25 kg·m² about its axis, including the contribution from its 0.5 m COM offset.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const contacts = stepMultibodyScenes([
  { ...sc1, efforts: [2] },
  { ...sc2, efforts: [-3] }
], 0.1);
assert.equal(contacts.length, 0);
assert.equal(m1.time, 0.1);
assert.equal(m2.time, 0.1);
assert.ok(Math.abs(m2.velocity[0] - (-0.24)) < 1e-9);
console.log(m1.time, m2.time, Number(m2.velocity[0].toFixed(2)));
```
**Out[1]=**
```text
0.1 0.1 -0.24
```

### Scope

Set the shared solver's iteration count in the options.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const contacts = stepMultibodyScenes([sc1, sc2], 0.05, { iterations: 8 });
assert.equal(contacts.length, 0);
assert.equal(world.time, 0.05);
console.log(contacts.length, world.time);
```
**Out[2]=**
```text
0 0.05
```

### Properties and Relations

Advances all mechanisms and the shared world to the exact same `time`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
stepMultibodyScenes([sc1, sc2], 0.04);
assert.equal(world.time, 0.04);
assert.equal(m1.time, world.time);
assert.equal(m2.time, world.time);
console.log(m1.time, m2.time, world.time);
```
**Out[3]=**
```text
0.04 0.04 0.04
```

### Possible Issues

An empty `scenes` array or unknown option key throws `TypeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const errs = [];
for (const fn of [
  () => stepMultibodyScenes([], 0.05),
  () => stepMultibodyScenes([sc1], 0.05, { bogus: 1 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","TypeError"]
```

## See Also

See [`createMultibodySceneJoint`](createMultibodySceneJoint.md), [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md), and [`snapshotMultibodyScenes`](snapshotMultibodyScenes.md).

[`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`snapshotMultibodyScenes`](snapshotMultibodyScenes.md) · [`stepMultibodyScene`](stepMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L238`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/scene.ts#L238)

<!-- END GENERATED -->
