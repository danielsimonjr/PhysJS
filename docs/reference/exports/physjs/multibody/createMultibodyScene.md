[PhysJS Reference](../../index.md) / [Multibody](index.md) / createMultibodyScene

# createMultibodyScene

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:75`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene.ts#L75)

**Usage**

```ts
createMultibodyScene(world, multibody, colliders)
```

`createMultibodyScene(world, multibody, colliders)` attaches body-local `ColliderDescriptor[]` lists onto `kinematic-position` proxy bodies positioned at selected link COM frames inside an existing `world`, returning a `MultibodyScene` (`{ world, multibody, bodies }`).

## Import

```ts
import { createMultibodyScene } from '@danielsimonjr/physjs';
```

## Details

- Validates every key in `colliders` against `multibody.links` (`RangeError("unknown link <id>")`) and requires an array value (`TypeError("expected collider list")`).
- Wraps body/collider creation in a world snapshot rollback so any failure leaves `world` unmodified. Synchronizes proxy poses immediately via `forwardKinematics`.

### TypeScript signatures

```ts
function createMultibodyScene(world: World, multibody: Multibody, colliders: ReadonlyMap<string, readonly ColliderDescriptor[]>): MultibodyScene
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { bodyCount, getBodyType, createMultibody, createMultibodyScene, createWorld, getPosition } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach a box collider to a pendulum link inside an existing 3-D world and verify its proxy body COM pose.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const mb = createMultibody({
  gravity: [0, -10, 0],
  links: [{ id: 'arm', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 2, inertia: [0.3, 0.3, 0.5] }]
});
const scene = createMultibodyScene(world, mb, new Map([
  ['arm', [{ shape: { type: 'box', halfExtents: [0.5, 0.05, 0.05] }, density: 1 }]]
]));
assert.equal(scene.bodies.size, 1);
assert.deepEqual(getPosition(world, scene.bodies.get('arm')), [0.5, 0, 0]);
console.log(scene.bodies.size, JSON.stringify(getPosition(world, scene.bodies.get('arm'))));
```
**Out[1]=**
```text
1 [0.5,0,0]
```

### Scope

Supports an empty collider map (no proxy bodies created) or selective collision on specific links.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const mb = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const scene = createMultibodyScene(world, mb, new Map());
assert.equal(scene.bodies.size, 0);
assert.equal(bodyCount(world), 0);
console.log(scene.bodies.size, bodyCount(world));
```
**Out[2]=**
```text
0 0
```

### Properties and Relations

Proxy bodies are created with `type: "kinematic-position"` in `scene.world`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const mb = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const scene = createMultibodyScene(world, mb, new Map([['a', [{ shape: { type: 'sphere', radius: 0.2 }, density: 1 }]]]));
const type = getBodyType(world, scene.bodies.get('a'));
assert.equal(type, 'kinematic-position');
console.log(type);
```
**Out[3]=**
```text
kinematic-position
```

### Possible Issues

Unknown link ID or non-array collider value throws and rolls back `world` atomically.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const mb = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const errs = [];
for (const map of [new Map([['missing', []]]), new Map([['a', 'not-array']])]) {
  try { createMultibodyScene(world, mb, map); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
assert.equal(bodyCount(world), 0);
console.log(JSON.stringify(errs), bodyCount(world));
```
**Out[4]=**
```text
["RangeError","TypeError"] 0
```

## See Also

See [`stepMultibodyScene`](stepMultibodyScene.md), [`stepMultibodyScenes`](stepMultibodyScenes.md), and [`createUrdfMultibodyScene`](createUrdfMultibodyScene.md).

[`stepMultibodyScene`](stepMultibodyScene.md) · [`stepMultibodyScenes`](stepMultibodyScenes.md) · [`createUrdfMultibodyScene`](createUrdfMultibodyScene.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L75`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene.ts#L75)

<!-- END GENERATED -->
