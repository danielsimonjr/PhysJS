[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / debugRender

# debugRender

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:555`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/diagnostics.ts#L555)

**Usage**

```ts
debugRender(world, options?)
```

`debugRender(world, options?)` packs world-space wireframe line segments and per-vertex RGBA colors for the selected layers of `world` into `{ vertices: Float32Array, colors: Float32Array }` without modifying `world`.

## Import

```ts
import { debugRender } from '@danielsimonjr/physjs';
```

## Details

- `options` extends `QueryFilter` (`flags`, `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types`, `predicate`) with an optional `mode` bitmask from `DebugRenderMode` (`NONE`, `RIGID_BODY_AXES`, `COLLIDER_SHAPES`, `JOINTS`, `COLLIDER_AABBS`, `CONTACTS`, `DEFAULT`, `ALL`).
- `mode` defaults to `DebugRenderMode.DEFAULT` (`RIGID_BODY_AXES | COLLIDER_SHAPES | JOINTS`). A non-number `mode` throws `TypeError: mode must be a number`; a negative, non-safe-integer, or unknown-bit mask throws `RangeError: invalid DebugRenderMode mask`.
- Vertex packing matches `world.dims`: each line segment appends `2 * world.dims` floats to `vertices` (`[x0, y0, x1, y1]` in 2-D or `[x0, y0, z0, x1, y1, z1]` in 3-D, in metres) and `8` floats (`[r, g, b, 1, r, g, b, 1]`) to `colors`, so `vertices.length / (2 * world.dims) === colors.length / 8`.
- Unlike `debugDraw`, disabled bodies and disabled colliders remain rendered (desaturated to mid-range grey `(max(rgb) + min(rgb)) * 0.5`), and sleeping items are dimmed to `0.2 * rgb`. `COLLIDER_AABBS` skips any collider whose AABB is not finite, such as an unbounded `halfSpace`/`halfSpace2d`.
- Query filter predicates are evaluated once per collider; rejecting a collider also hides its owning body's axes and connected joints while leaving other accepted colliders visible.

### TypeScript signatures

```ts
function debugRender(world: World, options?: DebugRenderOptions): DebugRenderBuffers
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, DebugRenderMode, debugRender, setColliderEnabled } from '@danielsimonjr/physjs';
```

### Basic Examples

Render default wireframe layers (`RIGID_BODY_AXES | COLLIDER_SHAPES | JOINTS`) of a 2-D rectangle body and verify packed vertex and color buffer counts.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0] });
addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [1, 0.5] }, density: 1 });
const buffers = debugRender(world);
const segments = buffers.vertices.length / (2 * world.dims);
assert.equal(buffers.vertices instanceof Float32Array, true);
assert.equal(buffers.colors instanceof Float32Array, true);
assert.equal(segments, 6);
assert.equal(buffers.colors.length, segments * 8);
console.log(segments, buffers.vertices.length, buffers.colors.length);
```
**Out[1]=**
```text
6 24 48
```

### Scope

Select individual `DebugRenderMode` layers (`COLLIDER_AABBS`, `CONTACTS`, `NONE`) in 3-D and inspect segment counts.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [0, 0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [0.5, 0, 0] });
addCollider(world, a, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
addCollider(world, b, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const none = debugRender(world, { mode: DebugRenderMode.NONE });
const aabbs = debugRender(world, { mode: DebugRenderMode.COLLIDER_AABBS });
const contacts = debugRender(world, { mode: DebugRenderMode.CONTACTS });
const aabbSegs = aabbs.vertices.length / 6;
const contactSegs = contacts.vertices.length / 6;
assert.equal(none.vertices.length, 0);
assert.equal(none.colors.length, 0);
assert.equal(aabbSegs, 24);
assert.ok(contactSegs >= 2);
console.log(none.vertices.length, aabbSegs, contactSegs > 0);
```
**Out[2]=**
```text
0 24 true
```

### Properties and Relations

Disabled colliders remain visible in `debugRender` with grey RGB channels (`r === g === b`), and `excludeBody` filters out a body's geometry.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const col = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
setColliderEnabled(world, col, false);
const grey = debugRender(world, { mode: DebugRenderMode.COLLIDER_SHAPES });
const excluded = debugRender(world, { mode: DebugRenderMode.COLLIDER_SHAPES, excludeBody: body });
const isGrey = grey.colors[0] === grey.colors[1] && grey.colors[1] === grey.colors[2] && grey.colors[3] === 1;
assert.equal(grey.vertices.length, 16);
assert.equal(isGrey, true);
assert.equal(excluded.vertices.length, 0);
console.log(grey.vertices.length, isGrey, excluded.vertices.length);
```
**Out[3]=**
```text
16 true 0
```

### Possible Issues

Non-number `mode` throws `TypeError`, and unknown or negative bitmask values throw `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const errOf = (mode) => { try { debugRender(world, { mode }); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
const e1 = errOf('all');
const e2 = errOf(-1);
const e3 = errOf(1 << 10);
assert.equal(e1, 'TypeError: mode must be a number');
assert.equal(e2, 'RangeError: invalid DebugRenderMode mask');
assert.equal(e3, 'RangeError: invalid DebugRenderMode mask');
console.log(e1, '|', e2);
```
**Out[4]=**
```text
TypeError: mode must be a number | RangeError: invalid DebugRenderMode mask
```

## See Also

See [`debugDraw`](debugDraw.md) for callback-based rendering, [`DebugRenderBuffers`](../debug-rendering/DebugRenderBuffers.md) for the output buffer structure, and [`worldCounters`](worldCounters.md).

[`debugDraw`](debugDraw.md) · [`DebugRenderBuffers`](../debug-rendering/DebugRenderBuffers.md) · [`worldCounters`](worldCounters.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L555`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/diagnostics.ts#L555)

<!-- END GENERATED -->
