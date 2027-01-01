[PhysJS Reference](../../index.md) / [Collision](index.md) / setTerrainGeometry

# setTerrainGeometry

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/terrain.ts:398`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/terrain.ts#L398)

**Usage**

```ts
setTerrainGeometry(world, handles, descriptors)
```

`setTerrainGeometry(world, handles, descriptors)` replaces the geometry of a set of `triangle` or `segment2d` colliders on one body. The handles stay the same.

## Import

```ts
import { setTerrainGeometry } from '@danielsimonjr/physjs';
```

## Details

- `descriptors[i]` gives the new shape, offset and rotation for `handles[i]`. Make the descriptors with `triangleMesh`, `heightfield` or `chain2d`.
- Only the geometry changes. The colliders keep their material, masks, contact skin, sensor flag, enabled flag and `fixInternalEdges` setting. These values in the new descriptors have no effect.
- For a segment, the one-sided setting and the neighbour points also come from the descriptor. A descriptor without `oneSided` gives a two-sided segment.
- For a triangle, `oneSided` in the descriptor replaces the setting of the face. A descriptor without `oneSided` keeps it.
- The two lists must have the same length. All handles must be live, on the same body, and of the same shape type as their descriptor. If not, the call throws a `RangeError`. A hole or a `NaN` height in a `heightfield` grid changes the number of descriptors.
- The operation is atomic, and empty lists do nothing.
- An edit of a solid, enabled face wakes its body, and the bodies that it touches or now reaches, when the solver groups accept the pair. Sensors, disabled faces and faces of a disabled body wake no body.
- A segment of an attached chain throws a `RangeError`. Use `setChainVertices` for it.
- A face of a live heightfield from `addHeightfield` throws `RangeError: edit the parent heightfield instead of its collider`. Use `setHeightfieldHeights` for it.
- A collider handle holds no world identity. A handle from another world can name an unrelated face of `world`; the call then changes that face and does not throw.

### TypeScript signatures

```ts
function setTerrainGeometry(world: World, handles: readonly ColliderHandle[], descriptors: readonly ColliderDescriptor[]): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addColliders, addHeightfield, chain2d, createWorld, getCollider, getHeightfieldColliders, heightfield, raycast, setTerrainGeometry, triangleMesh } from '@danielsimonjr/physjs';
```

### Basic Examples

Raise a 2 by 2 height field from 0 m to 3 m. A ray from 10 m above then travels 7 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const handles = addColliders(world, body, heightfield([[0, 0], [0, 0]]));
setTerrainGeometry(world, handles, heightfield([[3, 3], [3, 3]]));
const { distance } = raycast(world, [0.25, 10, 0.5], [0, -1, 0]);
assert.equal(handles.length, 2);
assert.ok(Math.abs(distance - 7) < 1e-9);
console.log(handles.length, distance.toFixed(6));
```
**Out[1]=**
```text
2 7.000000
```

### Scope

Move a 2-D polyline up by 1 m. The offset of the first segment is `[0.5, 1, 0]`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const handles = addColliders(world, body, chain2d([[0, 0], [1, 0], [2, 0]]));
setTerrainGeometry(world, handles, chain2d([[0, 1], [1, 1], [2, 1]]));
const { offset } = getCollider(world, handles[0]);
assert.deepEqual(offset, [0.5, 1, 0]);
console.log(offset);
```
**Out[2]=**
```text
[0.5,1,0]
```

### Properties and Relations

The friction of 0.9 stays, although the new descriptor has a friction of 0.1.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const vertices = [[0, 0, 0], [0, 0, 1], [1, 0, 0]];
const handles = addColliders(world, body, triangleMesh(vertices, [0, 1, 2], { friction: 0.9 }));
setTerrainGeometry(world, handles, triangleMesh(vertices, [0, 1, 2], { friction: 0.1 }));
const { friction } = getCollider(world, handles[0]);
assert.equal(friction, 0.9);
console.log(friction);
```
**Out[3]=**
```text
0.9
```

A one-sided triangle stays one-sided when the new descriptor has no `oneSided` field. The value `false` makes it two-sided.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const vertices = [[0, 0, 0], [0, 0, 1], [1, 0, 0]];
const handles = addColliders(world, body, triangleMesh(vertices, [0, 1, 2], { oneSided: true }));
setTerrainGeometry(world, handles, triangleMesh(vertices, [0, 1, 2]));
const kept = getCollider(world, handles[0]).oneSided;
setTerrainGeometry(world, handles, triangleMesh(vertices, [0, 1, 2], { oneSided: false }));
const replaced = getCollider(world, handles[0]).oneSided;
assert.deepEqual([kept, replaced], [true, false]);
console.log([kept, replaced]);
```
**Out[4]=**
```text
[true,false]
```

### Possible Issues

The number of faces cannot change. A mesh with 1 face does not accept 2 descriptors.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const vertices = [[0, 0, 0], [0, 0, 1], [1, 0, 0]];
const handles = addColliders(world, body, triangleMesh(vertices, [0, 1, 2]));
const next = heightfield([[0, 0], [0, 0]]);
assert.equal(next.length, 2);
let message = '';
try {
  setTerrainGeometry(world, handles, next);
} catch (error) {
  message = error.message;
}
assert.equal(message, 'expected one terrain descriptor per handle');
assert.equal(handles.length, 1);
console.log(message);
```
**Out[5]=**
```text
expected one terrain descriptor per handle
```

A live heightfield owns its faces, so the call rejects them.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const terrain = addHeightfield(world, addBody(world, { type: 'static' }), [[0, 0], [0, 0]]);
const handles = getHeightfieldColliders(world, terrain);
let message = '';
try {
  setTerrainGeometry(world, handles, heightfield([[1, 1], [1, 1]]));
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: edit the parent heightfield instead of its collider');
console.log(message);
```
**Out[6]=**
```text
RangeError: edit the parent heightfield instead of its collider
```

A handle carries no world identity. The handle from world `a` changes the unrelated triangle of world `b`, which moves up by 2 m.

**In[7]:=**
```ts
const a = createWorld({ dims: 3 });
const b = createWorld({ dims: 3 });
const flat = triangleMesh([[0, 0, 0], [0, 0, 3], [3, 0, 0]], [0, 1, 2]);
const ha = addColliders(a, addBody(a, { type: 'static' }), flat);
const hb = addColliders(b, addBody(b, { type: 'static' }), flat);
setTerrainGeometry(b, ha, triangleMesh([[0, 2, 0], [0, 2, 3], [3, 2, 0]], [0, 1, 2]));
const heights = [getCollider(a, ha[0]).offset[1], getCollider(b, hb[0]).offset[1]];
assert.deepEqual(heights, [0, 2]);
console.log(heights);
```
**Out[7]=**
```text
[0,2]
```

## See Also

See [`setTriangleMeshVertices`](setTriangleMeshVertices.md) for a bound mesh, [`triangleMesh`](triangleMesh.md) and [`heightfield`](heightfield.md) for the descriptors, and [`setColliderShapes`](../world/setColliderShapes.md) for other shapes.

[`setTriangleMeshVertices`](setTriangleMeshVertices.md) · [`triangleMesh`](triangleMesh.md) · [`heightfield`](heightfield.md) · [`setColliderShapes`](../world/setColliderShapes.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/terrain.ts#L398`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/collision/terrain.ts#L398)

<!-- END GENERATED -->
