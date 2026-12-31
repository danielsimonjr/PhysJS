[PhysJS Reference](../../index.md) / [World](index.md) / getColliderPose

# getColliderPose

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1440`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1440)

**Usage**

```ts
getColliderPose(world, handle)
```

`getColliderPose(world, handle)` returns a detached world-space shape and transform for direct geometry queries: the validated shape copy, the composed world position in metres as a `number[]` of length `world.dims`, and the composed world rotation as a unit wxyz quaternion in a 3-D world or as the angle about +z in radians in a 2-D world.

## Import

```ts
import { getColliderPose } from '@danielsimonjr/physjs';
```

## Details

- Pure read. The call never mutates the world: it looks the record up in `world.colliders.byHandle`, composes the pose and returns copies. It does not wake a sleeping body, does not invalidate cache, and works for every live collider in the store, including packed voxel grid colliders and chain segments; only edits on those must go through the parent.
- Composition. The world transform is `bodyPose(world, body) ∘ localPlacement`: the collider's body-relative `offset` in metres is rotated by the body's solver rotation and translated by the solver position. The frame is the solver's mass-centre frame: on a dynamic body with an automatic mass frame the composed result is the true world pose, while `getColliderPlacement` reads the same collider in the authored origin frame instead.
- Shape. `shape` is a plain-array copy in the MathTS shape form, rebuilt from the stored record with `copyShape`: `{ type: 'sphere', radius: 0.5 }`, `{ type: 'box', halfExtents: [0.5, 0.4, 0.8] }` and so on. It is detached from the store, so a later `setColliderShape` does not change an object read earlier.
- Detached result. Every call returns fresh arrays: `position` is a slice, `rotation` is a projection or copy, and `shape` is rebuilt. Mutating the returned object cannot touch the world state.
- Dimensionality. In a `dims: 2` world the position is `[x, y]` and the rotation is one number: the angle about +z in radians, wrapped to `(-pi, pi]`; the same `[angle]` one-element array form is also how 2-D rotation inputs are read everywhere. In a `dims: 3` world the position is `[x, y, z]` and the rotation is the `[w, x, y, z]` unit quaternion of the composed transform. A quaternion and its negation name one rotation (double cover), so compare rotations up to sign.
- Errors. A handle that is not live in this world throws `RangeError: collider handle <n> is not live in this world`. This includes a handle after `removeCollider` or `removeBody` and a handle that belongs to a different world. `getCollider` answers `undefined` for the same inputs; use it when absence is an expected branch.
- Relations. The result is shaped for `shapeContact`: pass two poses from `getColliderPose` to query contacts outside the stepping loop. `soft-cluster-proxy` uses the same read to place attached colliders on soft cluster proxies, and `setColliderPoses` is the inverse edit that moves a collider in world or body space.

### TypeScript signatures

```ts
function getColliderPose(world: World, handle: ColliderHandle): { shape: ShapeDescriptor; position: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, getCollider, getColliderPlacement, getColliderPose, removeCollider, setColliderPoses, shapeContact } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the world-space pose back: composed position, composed rotation and the detached shape copy.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, {
  shape: { type: 'box', halfExtents: [0.5, 0.4, 0.8] },
  density: 1,
  offset: [1, 0.5, 0],
  rotation: [0, 0, 1, 0],
});
const pose = getColliderPose(world, handle);
console.log([pose.position.join(','), pose.rotation.join(','), pose.shape.type + ' ' + pose.shape.halfExtents.join(',')].join(' | '));
```
**Out[1]=**
```text
1,0.5,0 | 0,0,1,0 | box 0.5,0.4,0.8
```

In a 2-D world the position is length 2 and the rotation is one scalar angle in radians.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, {
  shape: { type: 'rectangle', halfExtents: [0.5, 0.4] },
  density: 1,
  offset: [2, 3],
});
const pose = getColliderPose(world, handle);
console.log([pose.position.join(','), pose.rotation.join(','), pose.shape.type, pose.shape.halfExtents.join(',')].join(' '));
```
**Out[2]=**
```text
2,3 0 rectangle 0.5,0.4
```

### Properties and Relations

The pose is shaped for geometry queries outside the stepping loop: pass poses directly to shapeContact.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'static' });
const right = addBody(world, { type: 'static' });
const a = addCollider(world, left, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [10, 0] });
const b = addCollider(world, right, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [12.25, 0] });
const hit = shapeContact(getColliderPose(world, a), getColliderPose(world, b), 0.25);
console.log([hit.separation.toPrecision(6), String(shapeContact(getColliderPose(world, a), getColliderPose(world, b), 0.2))].join(' '));
```
**Out[3]=**
```text
0.250000 undefined
```

The result is detached: mutating it cannot touch the world, and the next read answers fresh values.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'box', halfExtents: [0.4, 0.3, 0.5] }, density: 1 });
const before = checksum(world);
const pose = getColliderPose(world, handle);
pose.position[0] = 100;
pose.shape.halfExtents[0] = 23;
console.log([before === checksum(world), getColliderPose(world, handle).position.join(',')].join(' '));
```
**Out[4]=**
```text
true 0,0,0
```

The pose reads the solver frame in world space; getColliderPlacement reads the same collider in the authored body frame.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', position: [10, 0, 0] });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, offset: [1, 0, 0] });
const pose = getColliderPose(world, handle);
const placement = getColliderPlacement(world, handle);
console.log([pose.position.join(','), placement.offset.join(',')].join(' | '));
```
**Out[5]=**
```text
11,0,0 | 1,0,0
```

### Scope

In a 2-D world the body rotation passes as the one-element array [4] and reads back wrapped to (-pi, pi]: -2.2831853.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static', rotation: [4] });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const pose = getColliderPose(world, handle);
console.log([pose.position.length, pose.rotation.length, pose.rotation[0].toPrecision(7)].join(' '));
```
**Out[6]=**
```text
2 1 -2.283185
```

setColliderPoses edits in world or body space; getColliderPose answers the resulting world transform.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
setColliderPoses(world, [{ handle, position: [4, -1, 2], rotation: [0, 1, 0, 0] }]);
const pose = getColliderPose(world, handle);
console.log([pose.position.join(','), pose.rotation.join(',')].join(' '));
```
**Out[7]=**
```text
4,-1,2 0,1,0,0
```

### Possible Issues

A non-live handle throws; any number, not only minted handles.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
for (const handle of [0, -1]) {
  try {
    getColliderPose(world, handle);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
```
**Out[8]=**
```text
RangeError: collider handle 0 is not live in this world
RangeError: collider handle -1 is not live in this world
```

After removeCollider the handle is dead: getCollider answers undefined, getColliderPose throws.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
removeCollider(world, handle);
console.log([String(getCollider(world, handle))].join(' '));
try {
  getColliderPose(world, handle);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
undefined
RangeError: collider handle 1 is not live in this world
```

## See Also

See [`addCollider`](addCollider.md) and [`addColliders`](addColliders.md) for what defines a collider, [`setColliderPoses`](setColliderPoses.md) for the inverse world or body space edit, [`getColliderPlacement`](getColliderPlacement.md) for the authored body frame read, [`getCollider`](getCollider.md) for the stored record, and [`shapeContact`](shapeContact.md) for the contact query this pose feeds.

[`addCollider`](addCollider.md) · [`addColliders`](addColliders.md) · [`setColliderPoses`](setColliderPoses.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`getCollider`](getCollider.md) · [`shapeContact`](../collision/shapeContact.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1440`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1440)

<!-- END GENERATED -->
