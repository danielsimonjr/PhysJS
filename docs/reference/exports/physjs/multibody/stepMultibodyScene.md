[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepMultibodyScene

# stepMultibodyScene

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene.ts:203`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene.ts#L203)

**Usage**

```ts
stepMultibodyScene(scene, dt, options?)
```

`stepMultibodyScene(scene, dt, options?)` advances a single `MultibodyScene` and its surrounding rigid `world` together by `dt` seconds with impulse-level contact coupling, returning `MultibodyContact[]`.

## Import

```ts
import { stepMultibodyScene } from '@danielsimonjr/physjs';
```

## Details

- Accepts `options = { efforts?, iterations?, rigidStepper?, selfCollision?, coupleRigidBodies?, continuous? }` (rejecting unknown keys with `TypeError`).
- Synchronizes proxy bodies, resolves contacts between multibody links and rigid/static bodies (plus link self-collisions, where `selfCollision` defaults to `"nonAdjacent"`, and coupled dynamic rigid stacks when `coupleRigidBodies` is `true`), advances both `scene.multibody` and `scene.world` atomically, and returns solved link contacts.

### TypeScript signatures

```ts
function stepMultibodyScene(scene: MultibodyScene, dt: number, options?: MultibodySceneOptions): MultibodyContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createMultibody, createMultibodyScene, createWorld, stepMultibodyScene } from '@danielsimonjr/physjs';
```

### Basic Examples

Rest a floating-base multibody sphere on a static floor under gravity and verify ground contact.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const floor = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 0.5, 5] }, density: 1 });
const mb = createMultibody({
  gravity: [0, -10, 0],
  floatingBase: { id: 'ball', mass: 1, inertia: [0.1, 0.1, 0.1], position: [0, 0.25, 0], rotation: [1, 0, 0, 0] },
  links: []
});
const scene = createMultibodyScene(world, mb, new Map([['ball', [{ shape: { type: 'sphere', radius: 0.25 }, density: 1 }]]]));
const contacts = stepMultibodyScene(scene, 0.02);
assert.ok(contacts.length > 0);
assert.equal(mb.time, 0.02);
assert.equal(world.time, 0.02);
console.log(contacts.length > 0, mb.time, world.time);
```
**Out[1]=**
```text
true 0.02 0.02
```

### Scope

Pass external generalized `efforts` to drive the mechanism during the coupled step.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const mb = createMultibody({
  gravity: [0, 0, 0],
  links: [{ id: 'arm', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }]
});
const scene = createMultibodyScene(world, mb, new Map());
const contacts = stepMultibodyScene(scene, 0.1, { efforts: [5] });
assert.equal(contacts.length, 0);
assert.ok(Math.abs(mb.velocity[0] - 0.5) < 1e-12);
console.log(contacts.length, Number(mb.velocity[0].toFixed(2)));
```
**Out[2]=**
```text
0 0.5
```

### Properties and Relations

Advances `scene.multibody.time` and `scene.world.time` in lockstep.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const mb = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const scene = createMultibodyScene(world, mb, new Map());
stepMultibodyScene(scene, 0.05);
assert.equal(mb.time, world.time);
console.log(mb.time, world.time);
```
**Out[3]=**
```text
0.05 0.05
```

### Possible Issues

Unknown option keys throw `TypeError`, and non-positive `dt` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const mb = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }] });
const scene = createMultibodyScene(world, mb, new Map());
const errs = [];
for (const fn of [
  () => stepMultibodyScene(scene, 0.05, { extra: true }),
  () => stepMultibodyScene(scene, 0)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError"]
```

## See Also

See [`stepMultibodyScenes`](stepMultibodyScenes.md) for multiple coupled mechanisms and [`createMultibodyScene`](createMultibodyScene.md).

[`stepMultibodyScenes`](stepMultibodyScenes.md) · [`createMultibodyScene`](createMultibodyScene.md) · [`stepMultibody`](stepMultibody.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene.ts#L203`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/scene.ts#L203)

<!-- END GENERATED -->
