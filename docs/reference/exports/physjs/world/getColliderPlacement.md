[PhysJS Reference](../../index.md) / [World](index.md) / getColliderPlacement

# getColliderPlacement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mass-frame.ts:118`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mass-frame.ts#L118)

**Usage**

```ts
getColliderPlacement(world, handle)
```

`getColliderPlacement(world, handle)` returns `{ offset, rotation }`: the collider's placement in the body's original (authored) frame, with `offset` in m and `rotation` as `[angle]` in 2D or `[w, x, y, z]` in 3D, in the form a subsequent `setColliderPoses` edit accepts. Throws `RangeError` when the handle is not a live collider.

## Import

```ts
import { getColliderPlacement } from '@danielsimonjr/physjs';
```

## Details

- The call reads back the authored coordinates that `addCollider` stored, not the solver frame: `offset` is in the frame `getBodyOriginPose` reports, so off-centre compounds keep their authored numbers even though the solver origin sits on the centre of mass that `getPosition` reports.
- Units and projection: `offset` is in m, `[x, y]` in a 2D world and `[x, y, z]` in 3D. `rotation` is one angle in radians about +z, wrapped to (-pi, pi], in 2D, or a `[w, x, y, z]` unit quaternion in 3D.
- Only a body created with `massFrame: 'automatic'` keeps a stored authored pose per collider. On such a body every mass edit, shape replacement or body-type change rederives the record and the solver frame from that pose through a recentre, so the placement stays the authored coordinates; `snapshot` and `restore` replay it identically.
- Any other body carries no authored pose, so the call reports the collider record's local `offset` and `rotation` directly, which equal the descriptor values. A collider authored without `offset` defaults to `[0, 0]` or `[0, 0, 0]`, and without `rotation` defaults to `[0]` or `[1, 0, 0, 0]`.
- The call is pure inspection: it writes no field and wakes no body, and both returned arrays are detached copies, so writing into them changes nothing.
- A removed or foreign handle is not in the world's collider table and throws `RangeError: expected live collider`.
- `getColliderPlacement` pairs with `getColliderPose`, which reports the world pose of the collider in the solver frame: for an off-centre compound the two differ, while for a centred collider on a body without a frame they agree.

### TypeScript signatures

```ts
function getColliderPlacement(world: World, handle: ColliderHandle): { offset: number[]; rotation: number[]; }
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getColliderPlacement, getColliderPose, removeCollider, setColliderPoses } from '@danielsimonjr/physjs';
```

### Basic Examples

An automatic body's centre of mass sits at [11, 0], so the collider's solver-frame pose is [12, 0], while its placement stays the authored offset [2, 0]. Arrays round to 1e-6.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic', position: [10, 0] });
const part = { shape: { type: 'circle', radius: 0.5 }, density: 1 };
addCollider(world, body, { ...part, offset: [-2, 0], massOverride: 1 });
const right = addCollider(world, body, { ...part, offset: [2, 0], massOverride: 3 });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const placement = getColliderPlacement(world, right);
const pose = getColliderPose(world, right);
console.log(JSON.stringify({ placement: { offset: r(placement.offset), rotation: r(placement.rotation) }, solverPose: r(pose.position) }));
```
**Out[1]=**
```text
{"placement":{"offset":[2,0],"rotation":[0]},"solverPose":[12,0]}
```

In a 3D world the placement returns the authored offset and the full `[w, x, y, z]` quaternion regardless of the body's own pose. Arrays round to 1e-6.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, {
  type: 'dynamic',
  massFrame: 'automatic',
  position: [2, 1, -1],
  rotation: [Math.cos(0.4), 0, 0, Math.sin(0.4)],
});
const arm = addCollider(world, body, {
  density: 1,
  shape: { type: 'box', halfExtents: [0.2, 0.3, 0.1] },
  massOverride: 2,
  offset: [1, 0, 0],
  rotation: [0, 0, 0, 1],
});
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const placement = getColliderPlacement(world, arm);
console.log(JSON.stringify({ offset: r(placement.offset), rotation: r(placement.rotation) }));
```
**Out[2]=**
```text
{"offset":[1,0,0],"rotation":[0,0,0,1]}
```

### Scope

A collider on a body without `massFrame: 'automatic'` has no stored authored pose: the call reports the record's local offset and rotation, and a collider authored without either reports the identity defaults. Arrays round to 1e-6.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const ball = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const shifted = addCollider(world, body, {
  shape: { type: 'sphere', radius: 0.5 },
  density: 1,
  offset: [0.5, -0.25, 2],
  rotation: [0, 1, 0, 0],
});
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const plain = getColliderPlacement(world, ball);
const authored = getColliderPlacement(world, shifted);
console.log(
  JSON.stringify({
    defaults: [r(plain.offset), r(plain.rotation)],
    authored: [r(authored.offset), r(authored.rotation)],
  })
);
```
**Out[3]=**
```text
{"defaults":[[0,0,0],[1,0,0,0]],"authored":[[0.5,-0.25,2],[0,1,0,0]]}
```

In a 2D world the placement keeps the planar shape: `[x, y]` plus one angle, and an authored angle larger than pi wraps into (-pi, pi]. Arrays round to 1e-6.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const spoke = addCollider(world, body, {
  shape: { type: 'circle', radius: 0.25 },
  density: 1,
  offset: [3, 1],
  rotation: [1.2],
});
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const placement = getColliderPlacement(world, spoke);
console.log(JSON.stringify({ offset: r(placement.offset), rotation: r(placement.rotation) }));
```
**Out[4]=**
```text
{"offset":[3,1],"rotation":[1.2]}
```

### Properties and Relations

A `setColliderPoses` edit writes the placement: after the collider's world position moves to [6, 2] on a body resting at [4, 0], the placement reports the new local offset [2, 2]. Arrays round to 1e-6.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [4, 0] });
const spoke = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const before = r(getColliderPlacement(world, spoke).offset);
setColliderPoses(world, [{ handle: spoke, position: [6, 2] }]);
const after = r(getColliderPlacement(world, spoke).offset);
console.log(JSON.stringify({ before, after }));
```
**Out[5]=**
```text
{"before":[0,0],"after":[2,2]}
```

On an automatic body the placement resolves through the original frame, not the solver frame: an edit to the world pose [2, 3, 0] turns into the authored offset [1, -3, 1] under the 120-degree body rotation, and the captured pre-edit copy keeps [1, 0, 0]. Arrays round to 1e-6.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, {
  type: 'dynamic',
  massFrame: 'automatic',
  position: [1, 2, 3],
  rotation: [0.5, 0.5, 0.5, 0.5],
});
const box = { density: 1, shape: { type: 'box', halfExtents: [0.4, 0.3, 0.5] }, massOverride: 2 };
const arm = addCollider(world, body, { ...box, offset: [1, 0, 0] });
const tag = addCollider(world, body, { ...box, offset: [0, -0.5, 0] });
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const captured = r(getColliderPlacement(world, arm).offset);
setColliderPoses(world, [
  { handle: arm, position: [2, 3, 0] },
  { handle: tag, rotation: [0, 0, 1, 0], position: [-1, 0, 1] },
]);
const edited = r(getColliderPlacement(world, arm).offset);
console.log(JSON.stringify({ captured, edited }));
```
**Out[6]=**
```text
{"captured":[1,0,0],"edited":[1,-3,1]}
```

### Possible Issues

A removed or foreign handle is not a live collider and throws instead of returning a placement.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const spoke = addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
removeCollider(world, spoke);
try {
  getColliderPlacement(world, spoke);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: expected live collider
```

The returned arrays are detached copies: writing into them is silently discarded and the next call still reads the stored placement. Arrays round to 1e-6.

**In[8]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const arm = addCollider(world, body, {
  density: 1,
  shape: { type: 'sphere', radius: 0.5 },
  massOverride: 2,
  offset: [1, 0, 0],
});
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const captured = getColliderPlacement(world, arm);
captured.offset[0] = 99;
const fresh = getColliderPlacement(world, arm);
console.log(JSON.stringify({ fresh: r(fresh.offset), mutated: captured.offset[0] }));
```
**Out[8]=**
```text
{"fresh":[1,0,0],"mutated":99}
```

## See Also

See [`getColliderPose`](getColliderPose.md) for the collider's solver-frame pose, [`setColliderPoses`](setColliderPoses.md) for the edit that writes a new placement, [`getBodyOriginPose`](getBodyOriginPose.md) for the frame the placement resolves in, and [`getCollider`](getCollider.md) and [`addCollider`](addCollider.md) for the record and its authored fields.

[`getColliderPose`](getColliderPose.md) · [`setColliderPoses`](setColliderPoses.md) · [`getBodyOriginPose`](getBodyOriginPose.md) · [`getBodyMassFrame`](getBodyMassFrame.md) · [`getCollider`](getCollider.md) · [`addCollider`](addCollider.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mass-frame.ts#L118`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mass-frame.ts#L118)

<!-- END GENERATED -->
