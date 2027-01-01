[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / debugDraw

# debugDraw

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:510`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/diagnostics.ts#L510)

**Usage**

```ts
debugDraw(world, draw)
```

`debugDraw(world, draw)` traverses live bodies, active colliders, joints, and current contacts in `world`, invoking whichever optional callbacks are provided on `draw` without advancing or modifying `world`.

## Import

```ts
import { debugDraw } from '@danielsimonjr/physjs';
```

## Details

- `draw` is a `DebugDrawCallbacks` object with optional callbacks: `body(handle, type, position, rotation, sleeping)`, `aabb(handle, bounds)`, `line(handle, a, b)`, `shape(handle, shape, position, rotation, sensor)`, `joint(handle, anchorA, anchorB)`, and `contact(manifold)`.
- All positions and line endpoints are emitted as 3-element world `[x, y, z]` arrays in metres (with `z = 0` in 2-D), and all rotations (`body` and `shape` callbacks) are emitted as `[w, x, y, z]` unit quaternions (in 2-D, `[cos(angle / 2), 0, 0, sin(angle / 2)]` for angle in radians about `+z`).
- `body` visits every live body (including disabled bodies); `aabb`, `line`, and `shape` visit only active colliders (skipping disabled colliders and colliders on disabled bodies). `shape` receives a fresh copy (`copyShape`) of each collider's `ShapeDescriptor`.
- `joint` visits every live joint and emits world-space endpoints `anchorA` and `anchorB`. `contact` runs `findContacts` on a shallow copy of `world` with a cloned `broadphase.order` array so calling `debugDraw` never mutates broadphase state.

### TypeScript signatures

```ts
function debugDraw(world: World, draw: DebugDrawCallbacks): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addJoint, checksum, createWorld, debugDraw, setColliderEnabled } from '@danielsimonjr/physjs';
```

### Basic Examples

Collect body poses, collider wireframe edges, AABBs, and live contacts from a 2-D overlap without stepping the world.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static', position: [0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
addCollider(world, a, { shape: { type: 'rectangle', halfExtents: [0.6, 0.5] }, density: 1 });
addCollider(world, b, { shape: { type: 'rectangle', halfExtents: [0.6, 0.5] }, density: 1 });
let bodies = 0, lines = 0, aabbs = 0, contacts = 0;
debugDraw(world, {
  body: () => { bodies++; },
  line: () => { lines++; },
  aabb: () => { aabbs++; },
  contact: () => { contacts++; },
});
assert.equal(bodies, 2);
assert.equal(aabbs, 2);
assert.equal(lines, 8);
assert.equal(contacts, 1);
console.log(bodies, aabbs, lines, contacts);
```
**Out[1]=**
```text
2 2 8 1
```

### Scope

Verify 3-element world positions, `[w, x, y, z]` unit quaternions (even in 2-D), and joint anchor callbacks.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static', position: [1, 2], rotation: [Math.PI / 2] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [4, 2] });
addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: [1, 2], anchorB: [4, 2], restLength: 3 });
const bodyInfo = [];
const jointInfo = [];
debugDraw(world, {
  body: (_h, type, pos, rot) => bodyInfo.push({ type, pos, rot }),
  joint: (_h, pA, pB) => jointInfo.push({ pA, pB }),
});
assert.deepEqual(bodyInfo[0].pos, [1, 2, 0]);
assert.equal(bodyInfo[0].rot.length, 4);
assert.ok(Math.abs(bodyInfo[0].rot[0] - Math.SQRT1_2) < 1e-12);
assert.ok(Math.abs(bodyInfo[0].rot[1]) < 1e-12);
assert.ok(Math.abs(bodyInfo[0].rot[2]) < 1e-12);
assert.ok(Math.abs(bodyInfo[0].rot[3] - Math.SQRT1_2) < 1e-12);
assert.equal(jointInfo.length, 1);
assert.deepEqual(jointInfo[0].pA, [1, 2, 0]);
assert.deepEqual(jointInfo[0].pB, [4, 2, 0]);
console.log(bodyInfo[0].pos, bodyInfo[0].rot.map((v) => Number(v.toFixed(4))), jointInfo.length);
```
**Out[2]=**
```text
[1,2,0] [0.7071,0,0,0.7071] 1
```

### Properties and Relations

`debugDraw` leaves `world` checksum unchanged and passes fresh `shape` copies so mutating callback arguments does not affect world colliders.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static', position: [0, 0, 0] });
addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 2, 3] }, density: 1 });
const before = checksum(world);
debugDraw(world, {
  shape: (_h, s) => { s.halfExtents[0] = 999; },
  contact: () => {},
});
assert.equal(checksum(world), before);
let extent = 0;
debugDraw(world, { shape: (_h, s) => { extent = s.halfExtents[0]; } });
assert.equal(extent, 1);
console.log(checksum(world) === before);
```
**Out[3]=**
```text
true
```

### Possible Issues

Disabled colliders are skipped by `line`, `shape`, and `aabb` callbacks (whereas `debugRender` draws disabled colliders in grey).

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const col = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setColliderEnabled(world, col, false);
let lines = 0, shapes = 0, bodies = 0, aabbs = 0;
debugDraw(world, {
  body: () => { bodies++; },
  aabb: () => { aabbs++; },
  line: () => { lines++; },
  shape: () => { shapes++; },
});
assert.equal(bodies, 1);
assert.equal(lines, 0);
assert.equal(shapes, 0);
assert.equal(aabbs, 0);
console.log(bodies, lines, shapes);
```
**Out[4]=**
```text
1 0 0
```

## See Also

See [`DebugDrawCallbacks`](DebugDrawCallbacks.md) for callback signatures, [`debugRender`](debugRender.md) for packed GPU vertex/color line buffers, and [`worldCounters`](worldCounters.md).

[`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`debugRender`](debugRender.md) · [`worldCounters`](worldCounters.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L510`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/diagnostics.ts#L510)

<!-- END GENERATED -->
