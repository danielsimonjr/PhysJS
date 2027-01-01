[PhysJS Reference](../../index.md) / [Multibody](index.md) / snapshotMultibodyScenes

# snapshotMultibodyScenes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/checkpoint.ts:358`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/checkpoint.ts#L358)

**Usage**

```ts
snapshotMultibodyScenes(scenes, options?)
```

`snapshotMultibodyScenes(scenes, options?)` serializes the shared rigid `world` together with the complete reduced state of all `scenes`, active cross-mechanism `joints`, and `shaftNetwork` into a binary `ArrayBuffer` checkpoint that restores into matching, already-assembled objects.

## Import

```ts
import { snapshotMultibodyScenes } from '@danielsimonjr/physjs';
```

## Details

- Encodes the rigid world snapshot (`snapshot(world)`) and reduced topology/values envelope tagged with `"PHYSJS-MULTIBODY"`.
- Pass `scenes` in the same stable order (and the same `options.joints` and `options.shaftNetwork`) when restoring with `restoreMultibodyScenes`.

### TypeScript signatures

```ts
function snapshotMultibodyScenes(scenes: readonly MultibodyScene[], options?: MultibodyCheckpointOptions): ArrayBuffer
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createWorld, restoreMultibodyScenes, snapshotMultibodyScenes, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Capture a binary checkpoint of two multibody scenes and verify it returns a non-empty `ArrayBuffer`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const bytes = snapshotMultibodyScenes([sc1, sc2]);
assert.equal(bytes instanceof ArrayBuffer, true);
assert.ok(bytes.byteLength > 0);
console.log(bytes instanceof ArrayBuffer, bytes.byteLength > 0);
```
**Out[1]=**
```text
true true
```

### Scope

Step forward, restore the checkpoint, and confirm that replay reproduces the same `m1` coordinate.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const snap = snapshotMultibodyScenes([sc1, sc2]);
stepMultibodyScenes([sc1, sc2], 0.1);
const pos1 = m1.position[0];
restoreMultibodyScenes([sc1, sc2], snap);
stepMultibodyScenes([sc1, sc2], 0.1);
assert.ok(Math.abs(pos1 - 1) < 1e-12);
assert.equal(m1.position[0], pos1);
console.log(Number(m1.position[0].toFixed(2)), m1.position[0] === pos1);
```
**Out[2]=**
```text
1 true
```

### Properties and Relations

Captures both `world.time` and each mechanism's `multibody.time` together.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
stepMultibodyScenes([sc1, sc2], 0.05);
const snap = snapshotMultibodyScenes([sc1, sc2]);
stepMultibodyScenes([sc1, sc2], 0.05);
restoreMultibodyScenes([sc1, sc2], snap);
assert.equal(world.time, 0.05);
assert.equal(m1.time, 0.05);
assert.equal(m2.time, 0.05);
console.log(world.time, m1.time);
```
**Out[3]=**
```text
0.05 0.05
```

### Possible Issues

Passing an empty `scenes` array throws `RangeError`.

**In[4]:=**
```ts
let errName = '';
try { snapshotMultibodyScenes([]); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`restoreMultibodyScenes`](restoreMultibodyScenes.md) to restore checkpoints and [`stepMultibodyScenes`](stepMultibodyScenes.md).

[`restoreMultibodyScenes`](restoreMultibodyScenes.md) · [`stepMultibodyScenes`](stepMultibodyScenes.md) · [`createMultibodyScene`](createMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/checkpoint.ts#L358`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/checkpoint.ts#L358)

<!-- END GENERATED -->
