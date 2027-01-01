[PhysJS Reference](../../index.md) / [Multibody](index.md) / restoreMultibodyScenes

# restoreMultibodyScenes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/checkpoint.ts:335`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/checkpoint.ts#L335)

**Usage**

```ts
restoreMultibodyScenes(scenes, data, options?)
```

`restoreMultibodyScenes(scenes, data, options?)` validates a binary `"PHYSJS-MULTIBODY"` checkpoint (`ArrayBuffer` or `Uint8Array`) against the live rigid and reduced topology and atomically restores both `world` and every participating mechanism, joint, and shaft network.

## Import

```ts
import { restoreMultibodyScenes } from '@danielsimonjr/physjs';
```

## Details

- Verifies the `"PHYSJS-MULTIBODY"` magic tag, checks the reduced topology against the live scenes, checks the rigid topology on a trial world restored from the saved bytes, and validates non-negative `world.time` and `world.steps` before mutating any live state. The bytes must come from a trusted source.
- Throws `RangeError` if the packet is invalid or topology does not match, leaving the world and mechanisms untouched.

### TypeScript signatures

```ts
function restoreMultibodyScenes(scenes: readonly MultibodyScene[], data: ArrayBuffer | Uint8Array, options?: MultibodyCheckpointOptions): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createWorld, restoreMultibodyScenes, snapshotMultibodyScenes, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Restore a saved checkpoint after advancing and verify coordinates, velocities, and time revert cleanly.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const snap = snapshotMultibodyScenes([sc1, sc2]);
stepMultibodyScenes([sc1, sc2], 0.2);
assert.ok(m1.position[0] > 1);
restoreMultibodyScenes([sc1, sc2], snap);
assert.equal(m1.position[0], 0);
assert.equal(m1.velocity[0], 10);
assert.equal(world.time, 0);
console.log(m1.position[0], m1.velocity[0], world.time);
```
**Out[1]=**
```text
0 10 0
```

### Scope

Accepts either `ArrayBuffer` or `Uint8Array` views of the checkpoint bytes.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const snap = new Uint8Array(snapshotMultibodyScenes([sc1, sc2]));
stepMultibodyScenes([sc1, sc2], 0.1);
restoreMultibodyScenes([sc1, sc2], snap);
assert.equal(world.time, 0);
console.log(world.time);
```
**Out[2]=**
```text
0
```

### Properties and Relations

A restore that fails on a mismatched scene list leaves the live state untouched.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const snap = snapshotMultibodyScenes([sc1]);
stepMultibodyScenes([sc1, sc2], 0.1);
let errName = '';
try { restoreMultibodyScenes([sc1, sc2], snap); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
assert.equal(world.time, 0.1);
assert.equal(m1.time, 0.1);
assert.ok(m1.position[0] > 0);
console.log(errName, world.time);
```
**Out[3]=**
```text
RangeError 0.1
```

### Possible Issues

Bytes that are not a multibody checkpoint throw `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
let errName = '';
try { restoreMultibodyScenes([sc1, sc2], new Uint8Array([1, 2, 3, 4])); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`snapshotMultibodyScenes`](snapshotMultibodyScenes.md) to capture checkpoints and [`stepMultibodyScenes`](stepMultibodyScenes.md).

[`snapshotMultibodyScenes`](snapshotMultibodyScenes.md) · [`stepMultibodyScenes`](stepMultibodyScenes.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/checkpoint.ts#L335`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/checkpoint.ts#L335)

<!-- END GENERATED -->
