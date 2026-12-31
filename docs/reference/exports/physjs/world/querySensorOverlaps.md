[PhysJS Reference](../../index.md) / [World](index.md) / querySensorOverlaps

# querySensorOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:150`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L150)

**Usage**

```ts
querySensorOverlaps(world, sensor, filter?, options?)
```

`querySensorOverlaps(world, sensor, filter?, options?)` tests the sensor collider `sensor` against all other colliders at the current poses, and returns the handles of the colliders that overlap it.

## Import

```ts
import { querySensorOverlaps } from '@danielsimonjr/physjs';
```

## Details

- The function does a new test. It gives the correct result after `setPosition` or after the motion of a step, when the stored list of `getSensorOverlaps` is old.
- An overlap needs at least one contact point with a depth of 0 or more. The contact margin of the query is 0.
- `filter` receives a `ContactManifold` with `colliderA`, `colliderB`, `bodyA`, `bodyB`, `normal` and `points`. A pair is kept when the function returns a true value. Give the same function as the `filter` hook of the step to get the same exclusions.
- The query uses the collision groups and the active collision types. It skips the other colliders of the body that owns the sensor.
- A joint with `collideConnected` off excludes the pair of its bodies. Set `options.includeJointExcluded` to `true` to test these pairs too.
- The query does not call the `filterIntersectionPair` hook.
- Disabled colliders and colliders of disabled bodies are omitted. A disabled sensor gives an empty array.
- A collider that is not a sensor throws a `RangeError`. A `filter` that is not a function, or an `includeJointExcluded` that is not a boolean, throws a `TypeError`.
- A collider handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live collider of `world`. The call then uses that collider and does not throw. A handle that names no live collider of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function querySensorOverlaps(world: World, sensor: ColliderHandle, filter?: StepHooks["filter"], options?: { readonly includeJointExcluded?: boolean; }): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addJoint, checksum, createWorld, getSensorOverlaps, querySensorOverlaps, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A teleport puts a ball inside the zone. The query finds 1 collider without a step.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const zone = addBody(world, { type: 'static' });
const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const ball = addBody(world, { type: 'dynamic', position: [9, 0] });
const part = addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const before = querySensorOverlaps(world, sensor);
setPosition(world, ball, [1.2, 0]);
const after = querySensorOverlaps(world, sensor);
assert.deepEqual(before, []);
assert.deepEqual(after, [part]);
console.log(before.length, after.length);
```
**Out[1]=**
```text
0 1
```

### Scope

A filter sees the manifold. This filter keeps only overlaps deeper than 0.5 m, so 1 of the 2 balls stays.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const zone = addBody(world, { type: 'static' });
const sensor = addCollider(world, zone, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
const parts = [0.5, 1.4].map((x) => {
  const ball = addBody(world, { type: 'dynamic', position: [x, 0, 0] });
  return addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
});
const all = querySensorOverlaps(world, sensor);
const deep = querySensorOverlaps(world, sensor, (m) => m.points.some((p) => p.depth > 0.5));
assert.deepEqual(all, parts);
assert.deepEqual(deep, [parts[0]]);
console.log(all.length, deep.length);
```
**Out[2]=**
```text
2 1
```

A joint excludes the pair of its bodies by default. `includeJointExcluded` changes the count from 0 to 1.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const frame = addBody(world, { type: 'static' });
const sensor = addCollider(world, frame, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const arm = addBody(world, { type: 'dynamic', position: [0.5, 0] });
addCollider(world, arm, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addJoint(world, { type: 'distance', bodyA: frame, bodyB: arm, anchorA: [0, 0], anchorB: [0.5, 0] });
const normal = querySensorOverlaps(world, sensor).length;
const joined = querySensorOverlaps(world, sensor, undefined, { includeJointExcluded: true }).length;
assert.deepEqual([normal, joined], [0, 1]);
console.log({ normal, joined });
```
**Out[3]=**
```text
{"normal":0,"joined":1}
```

### Properties and Relations

The query changes no world state, so the checksum stays the same.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const zone = addBody(world, { type: 'static' });
const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const ball = addBody(world, { type: 'dynamic' });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const before = checksum(world);
const visitors = querySensorOverlaps(world, sensor);
const unchanged = checksum(world) === before;
assert.equal(visitors.length, 1);
assert.equal(unchanged, true);
console.log(unchanged);
```
**Out[4]=**
```text
true
```

### Possible Issues

The query does not know the hooks of the last step. A pair that a step filter removed comes back when the query has no filter: the counts are 0 and 1.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const zone = addBody(world, { type: 'static' });
const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const ball = addBody(world, { type: 'dynamic' });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const filter = () => false;
step(world, 0.01, { filter });
const stored = getSensorOverlaps(world, sensor).length;
const unfiltered = querySensorOverlaps(world, sensor).length;
assert.deepEqual([stored, unfiltered], [0, 1]);
assert.equal(querySensorOverlaps(world, sensor, filter).length, 0);
console.log({ stored, unfiltered });
```
**Out[5]=**
```text
{"stored":0,"unfiltered":1}
```

A collider handle carries no world identity. A handle from world `a` queries an unrelated sensor of world `b` and finds 1 collider.

**In[6]:=**
```ts
const make = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const zone = addBody(world, { type: 'static' });
  const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
  return { world, sensor };
};
const a = make();
const b = make();
const ball = addBody(b.world, { type: 'dynamic' });
addCollider(b.world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const count = querySensorOverlaps(b.world, a.sensor).length;
assert.equal(count, 1);
console.log(count);
```
**Out[6]=**
```text
1
```

## See Also

See [`getSensorOverlaps`](getSensorOverlaps.md) for the overlaps of the last step, [`overlap`](../collision/overlap.md) for a query with a free shape, [`setSensor`](setSensor.md), [`setPosition`](setPosition.md), and [`addJoint`](../joints/addJoint.md).

[`getSensorOverlaps`](getSensorOverlaps.md) · [`overlap`](../collision/overlap.md) · [`setSensor`](setSensor.md) · [`setPosition`](setPosition.md) · [`addJoint`](../joints/addJoint.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L150`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L150)

<!-- END GENERATED -->
