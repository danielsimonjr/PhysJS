[PhysJS Reference](../../index.md) / [World](index.md) / setColliderPoses

# setColliderPoses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1462`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1462)

**Usage**

```ts
setColliderPoses(world, edits)
```

`setColliderPoses(world, edits)` moves several live colliders in one atomic batch while retaining every shape: each edit is a `{ handle, space?, position?, rotation? }` object, positions are metre vectors and rotations are radians in 2-D or unit quaternion-like vectors in 3-D, and the call returns `undefined` after recomputing the affected bodies' mass frames.

## Import

```ts
import { setColliderPoses } from '@danielsimonjr/physjs';
```

## Details

- Call form. `edits` is an array of `ColliderPoseEdit` objects with exactly the fields `handle`, `space`, `position` and `rotation`; `space` is `'world'` by default or `'body'`, and at least one of `position` and `rotation` is required. The function returns `undefined`. A `position` on a body-space edit is a body-origin offset in metres; a world-space `position` is the new world-frame position in metres.
- Rotation form. In a `dims: 2` world the rotation is a one-element angle array in radians and is stored wrapped to `(-pi, pi]`. In a `dims: 3` world it is a `[w, x, y, z]` vector: the entry is scaled by its largest absolute component and normalized, so any nonzero magnitude gives the same rotation. All-zero magnitudes and `NaN` throw `RangeError: rotation must be nonzero`.
- Frames. World-space edits compose through the body frame before the batch: each transform refers to the world before any mass frame changes, so two colliders of one body both name their targets in the original frame, never chained. A `space: 'body'` edit takes authored body-origin coordinates as-is; the parent frame conversion and rotation re-composition happen only for world-space edits.
- Mass frame and placement. On dynamic bodies with an automatic mass frame the centre of mass moves to the colliders' new configuration while the authored body-origin pose stays fixed (`getBodyOriginPose` is unchanged); `getColliderPlacement` reads the updated local offsets afterwards.
- Geometry and contacts. The call retains the current geometry: shapes are untouched, and only placement changes. Contact solver caches, cached manifolds and proxies for edited colliders are invalidated while pair event history survives until the next step, and sleeping bodies touched by the moved colliders wake so the next `step` evaluates the new contacts.
- Atomicity. Every edit is validated (`requireRecord`, unknown keys, liveness, space, presence, rotation magnitude) before any change lands; a failure anywhere retains the whole prior state unchanged, verifiable by an unchanged `checksum`.
- Errors. `edits` not an array throws `TypeError: collider poses must be an array`. Per edit: a non-object throws `TypeError: collider pose must be an object; got ...`; an unknown field throws `TypeError: collider pose has no field "k"; known fields: handle, space, position, rotation`; a handle not live in this world throws `RangeError: collider handle <n> is not live in this world`; a packed voxel collider throws `RangeError: edit the parent voxel grid instead of its packed collider`; other invalid values throw `RangeError: invalid collider pose space`, `RangeError: expected position or rotation` or `RangeError: rotation must be nonzero`.
- Relations. `setColliderShape` and `setColliderShapes` edit shapes instead of poses, `getColliderPose` and `getColliderPlacement` read back the composed and local results, and `snapshot` plus `restore` reproduce a batch deterministically bit for bit.

### TypeScript signatures

```ts
function setColliderPoses(world: World, edits: readonly ColliderPoseEdit[]): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, drainEvents, getBodyOriginPose, getColliderPlacement, getColliderPose, getPosition, isSleeping, restore, setColliderPoses, sleepBody, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Move and rotate one collider in world coordinates and read the composed pose back.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
setColliderPoses(world, [{ handle, position: [4, -1, 2], rotation: [0, 1, 0, 0] }]);
const pose = getColliderPose(world, handle);
console.log(pose.position.join(',') + ' ' + pose.rotation.join(','));
```
**Out[1]=**
```text
4,-1,2 0,1,0,0
```

In a 2-D world the rotation passes as a one-element angle array in radians.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.4] }, density: 1 });
setColliderPoses(world, [{ handle, position: [3, 0], rotation: [1.5] }]);
const pose = getColliderPose(world, handle);
console.log(pose.position.join(',') + ' ' + pose.rotation[0].toFixed(9));
```
**Out[2]=**
```text
3,0 1.500000000
```

A space: 'body' edit takes authored body-origin coordinates: the world pose composes the body frame around them.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', position: [10, 0, 0], rotation: [0, 0, 1, 0] });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, offset: [1, 0, 0] });
setColliderPoses(world, [{ handle, space: 'body', position: [2, 0, 0] }]);
const local = getColliderPlacement(world, handle).offset.map((x) => +x.toFixed(9));
const worldPose = getColliderPose(world, handle).position.map((x) => +x.toFixed(9));
console.log(local.join(',') + ' | ' + worldPose.join(','));
```
**Out[3]=**
```text
2,0,0 | 8,0,0
```

### Scope

Omitted fields are preserved: a rotation-only edit keeps the position, and a position-only edit keeps the rotation.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, offset: [1, 2, 3] });
setColliderPoses(world, [{ handle, rotation: [0, 0, 1, 0] }]);
const afterRotation = getColliderPose(world, handle);
setColliderPoses(world, [{ handle, position: [0, 0, 5] }]);
const afterPosition = getColliderPose(world, handle);
console.log(afterRotation.position.join(',') + ' ' + afterRotation.rotation.join(','));
console.log(afterPosition.position.join(',') + ' ' + afterPosition.rotation.join(','));
```
**Out[4]=**
```text
1,2,3 0,0,1,0
0,0,5 0,0,1,0
```

Moving a collider of one body wakes bodies sleeping against it, so the next step reports the new contacts.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const mover = addBody(world, { type: 'dynamic' });
const support = addBody(world, { type: 'static' });
const disk = { shape: { type: 'circle', radius: 0.5 }, density: 1 };
addCollider(world, mover, disk);
const pad = addCollider(world, support, { ...disk, offset: [-3, 0] });
sleepBody(world, mover);
setColliderPoses(world, [{ handle: pad, position: [-0.9, 0] }]);
const awake = !isSleeping(world, mover);
step(world, 0.01);
const began = drainEvents(world).some((e) => e.type === 'contactBegin');
console.log(String(awake) + ' ' + String(began));
```
**Out[5]=**
```text
true true
```

### Properties and Relations

Both edits of one batch refer to the frame before the call: the mass centre follows the colliders while the authored origin and the local representation stay consistent.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [1, 2, 3], rotation: [0.5, 0.5, 0.5, 0.5] });
const box = { shape: { type: 'box', halfExtents: [0.4, 0.3, 0.5] }, density: 1, massOverride: 2 };
const a = addCollider(world, body, { ...box, offset: [1, 0, 0] });
const c = addCollider(world, body, { ...box, offset: [0, -0.5, 0] });
setColliderPoses(world, [
  { handle: a, position: [2, 3, 0] },
  { handle: c, position: [-1, 0, 1], rotation: [0, 0, 1, 0] },
]);
const centre = getPosition(world, body).map((x) => +x.toFixed(9));
const origin = getBodyOriginPose(world, body).position.map((x) => +x.toFixed(9));
const local = getColliderPlacement(world, a).offset.map((x) => +x.toFixed(9));
console.log(centre.join(',') + ' | ' + origin.join(',') + ' | ' + local.join(','));
```
**Out[6]=**
```text
0.5,1.5,0.5 | 1,2,3 | 1,-3,1
```

Geometry is retained: the shape type survives the pose edit, and snapshot plus restore reproduce the batch bit for bit.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'box', halfExtents: [0.4, 0.3, 0.5] }, density: 1, offset: [1, 0, 0] });
const shapeType = getColliderPose(world, handle).shape.type;
const saved = snapshot(world);
setColliderPoses(world, [{ handle, position: [2, 3, 0], rotation: [0, 1, 0, 0] }]);
const after = checksum(world);
const typeAfter = getColliderPose(world, handle).shape.type;
restore(world, saved);
setColliderPoses(world, [{ handle, position: [2, 3, 0], rotation: [0, 1, 0, 0] }]);
console.log([String(shapeType === typeAfter), String(checksum(world) === after)].join(' '));
```
**Out[7]=**
```text
true true
```

### Possible Issues

Malformed edits fail with typed errors: wrong container type, unknown field, no editable field, an invalid space and a dead handle.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const checks = [
  [() => setColliderPoses(world, { handle }), 'not-array'],
  [() => setColliderPoses(world, [{ handle, scale: 2 }]), 'unknown-key'],
  [() => setColliderPoses(world, [{ handle }]), 'no-edit'],
  [() => setColliderPoses(world, [{ handle, space: 'local', position: [1, 0, 0] }]), 'bad-space'],
  [() => setColliderPoses(world, [{ handle: 42, position: [1, 0, 0] }]), 'dead-handle'],
];
for (const [run, label] of checks) {
  try {
    run();
    console.log(label + ': ok');
  } catch (e) {
    console.log(label + ': ' + e.name + ': ' + e.message);
  }
}
```
**Out[8]=**
```text
not-array: TypeError: collider poses must be an array
unknown-key: TypeError: collider pose has no field "scale"; known fields: handle, space, position, rotation
no-edit: RangeError: expected position or rotation
bad-space: RangeError: invalid collider pose space
dead-handle: RangeError: collider handle 42 is not live in this world
```

The batch is atomic: a valid edit beside a failing one lands nowhere and the whole prior state is retained.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, offset: [1, 0, 0] });
const before = checksum(world);
try {
  setColliderPoses(world, [
    { handle, position: [5, 0, 0] },
    { handle, rotation: [0, 0, 0, 0] },
  ]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(String(checksum(world) === before) + ' ' + getColliderPose(world, handle).position.join(','));
```
**Out[9]=**
```text
RangeError: rotation must be nonzero
true 1,0,0
```

## See Also

See [`addCollider`](addCollider.md) for how a collider's initial pose is authored, [`getColliderPose`](getColliderPose.md) and [`getColliderPlacement`](getColliderPlacement.md) for the world and body frame reads this edit changes, [`setColliderShape`](setColliderShape.md) and [`setColliderShapes`](setColliderShapes.md) for shape-only edits, and [`getBodyOriginPose`](getBodyOriginPose.md) for the authored frame the batch leaves fixed.

[`addCollider`](addCollider.md) · [`getColliderPose`](getColliderPose.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`setColliderShape`](setColliderShape.md) · [`setColliderShapes`](setColliderShapes.md) · [`getBodyOriginPose`](getBodyOriginPose.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1462`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1462)

<!-- END GENERATED -->
