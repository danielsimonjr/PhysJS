[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / worldCounters

# worldCounters

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:166`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/diagnostics.ts#L166)

**Usage**

```ts
worldCounters(world)
```

`worldCounters(world)` returns a read-only `WorldCounters` snapshot summarizing storage, body/collider/joint topology, island counts, previous-step contact and cache counts, and BVH tree heights without running collision detection or mutating `world`.

## Import

```ts
import { worldCounters } from '@danielsimonjr/physjs';
```

## Details

- Reports clock and body counts: `time` (s), `steps`, `bodies` (live bodies), `bodyCapacity`, `static`, `kinematic`, `dynamic`, `awake` (enabled dynamic bodies with `asleep === 0`), `sleeping` (all live bodies with `asleep !== 0`), `disabled` (all live disabled bodies), and `islands` (connected components of enabled dynamic bodies linked by non-sensor touching pairs and enabled non-`'filter'` joints).
- Reports geometry and constraint counts: `colliders`, `enabled` (active colliders whose collider and owning body are both enabled), `sensors`, `chains`, `heightfields`, `voxelGrids`, and `joints`.
- Reports previous-step solver and diagnostics state: `touchingPairs` (solid pairs in `world.solver.touching`), `sensorPairs` (`sensor:` entries in `world.solver.touching`), `cachedPoints` (sum of warm-start cached rows across `world.solver.cache`), `queuedEvents` (`world.events.length`), `broadphaseTreeHeight`, and `queryTreeHeight`.
- Pure read-only inspection: it does not run broadphase or narrowphase detection, so `touchingPairs`, `sensorPairs`, and `cachedPoints` reflect the last completed `step`.

### TypeScript signatures

```ts
function worldCounters(world: World): WorldCounters
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addJoint, createWorld, setBodyEnabled, step, worldCounters } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect body, collider, and joint counters on a small 2-D world before and after stepping.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const ground = addBody(world, { type: 'static', position: [0, 0] });
addCollider(world, ground, { shape: { type: 'rectangle', halfExtents: [5, 0.5] }, density: 1 });
const box = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0.9] });
addCollider(world, box, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
const before = worldCounters(world);
step(world, 0.02);
const after = worldCounters(world);
assert.equal(before.bodies, 2);
assert.equal(before.static, 1);
assert.equal(before.dynamic, 1);
assert.equal(before.colliders, 2);
assert.equal(before.touchingPairs, 0);
assert.equal(after.steps, 1);
assert.equal(after.touchingPairs, 1);
assert.equal(after.cachedPoints, 2);
console.log(before.bodies, after.steps, after.touchingPairs, after.cachedPoints);
```
**Out[1]=**
```text
2 1 1 2
```

### Scope

Track `islands`, `disabled`, `sensors`, and `joints`: joining two enabled dynamic bodies merges them into one island while disabling a body excludes it from `awake` and `islands`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [2, 0] });
const c = addBody(world, { type: 'dynamic', mass: 1, position: [5, 0] });
addCollider(world, a, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: [0, 0], anchorB: [2, 0], restLength: 2 });
setBodyEnabled(world, c, false);
const counts = worldCounters(world);
assert.equal(counts.dynamic, 3);
assert.equal(counts.disabled, 1);
assert.equal(counts.awake, 2);
assert.equal(counts.islands, 1);
assert.equal(counts.sensors, 1);
assert.equal(counts.joints, 1);
console.log(counts.dynamic, counts.disabled, counts.awake, counts.islands, counts.sensors);
```
**Out[2]=**
```text
3 1 2 1 1
```

### Properties and Relations

`filter` joints do not merge dynamic islands, and `worldCounters` returns an empty zeroed topology on a fresh world.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const empty = worldCounters(world);
const a = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [3, 0, 0] });
addJoint(world, { type: 'filter', bodyA: a, bodyB: b, anchorA: [0, 0, 0], anchorB: [3, 0, 0] });
const withFilter = worldCounters(world);
assert.equal(empty.bodies, 0);
assert.equal(empty.islands, 0);
assert.equal(withFilter.joints, 1);
assert.equal(withFilter.islands, 2);
console.log(empty.bodies, withFilter.joints, withFilter.islands);
```
**Out[3]=**
```text
0 1 2
```

### Possible Issues

`worldCounters` does not run collision detection: overlapping bodies added without calling `step` still report `touchingPairs === 0` and `sensorPairs === 0`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0] });
const b = addBody(world, { type: 'static', position: [0, 0] });
addCollider(world, a, { shape: { type: 'circle', radius: 1 }, density: 1 });
addCollider(world, b, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const pre = worldCounters(world);
step(world, 0.01);
const post = worldCounters(world);
assert.equal(pre.touchingPairs, 0);
assert.equal(pre.sensorPairs, 0);
assert.equal(post.sensorPairs, 1);
console.log(pre.sensorPairs, post.sensorPairs);
```
**Out[4]=**
```text
0 1
```

## See Also

See [`debugDraw`](debugDraw.md) and [`debugRender`](debugRender.md) for visual scene diagnostics, and [`step`](../world/step.md).

[`debugDraw`](debugDraw.md) · [`debugRender`](debugRender.md) · [`step`](../world/step.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L166`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/diagnostics.ts#L166)

<!-- END GENERATED -->
