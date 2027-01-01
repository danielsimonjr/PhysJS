[PhysJS Reference](../../index.md) / [Collision](index.md) / getContactSimplexStats

# getContactSimplexStats

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/contact-simplex.ts:79`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/contact-simplex.ts#L79)

**Usage**

```ts
getContactSimplexStats(world)
```

`getContactSimplexStats(world)` returns a frozen `ContactSimplexStats` object with the convex search counters that the last outer contact pass stored on `world`. All the counters are 0 until a step runs with simplex caching enabled.

## Import

```ts
import { getContactSimplexStats } from '@danielsimonjr/physjs';
```

## Details

- The result has five counters. `evaluations` counts eligible core distance evaluations, and a recheck at a contact threshold or of a multi-point patch counts as one more. `iterations` counts planar edge visits, spatial GJK passes and hint checks, without EPA. `warmStarts` counts the hints that gave the final answer. `fallbacks` counts the hints that a pass tried and rejected. `entries` is the number of collider pairs with a stored hint.
- The function reads `world.solver.contactSimplices`. A discrete step with caching enabled writes that state, on the reference, WASM and parallel steppers and in the replay of a Box recording. Island substeps from `additionalSolverIterations` do not add to the counters.
- `stepContinuous` advances the world in one or more accepted substeps, and the counters describe the last of them. The sweeps for the time of impact do not write to `world`. Their counters go to the `simplexCache` option, if the call has one.
- Caching is off by default. `setContactSimplexCaching(world, true)` or the solver option `cacheContactSimplices` enables it for the next step. `setContactSimplexCaching(world, false)` deletes the stored state, so all the counters become 0.
- Each pass replaces the counters and does not add to the previous values. A pair that leaves the broadphase candidates loses its hint. If the pair comes back, its first search is cold and counts neither a warm start nor a fallback.
- A pair gets an entry only if its search finds a separating simplex between the cores and its patch has at most one contact point. In a 3D world, a pair of point or segment cores (spheres and capsules) has a direct solution and is not counted. In a 2D world, only a circle against a circle is skipped for this reason. Half-spaces, cones, cylinders and colliders with the `box2d` corner policy are not counted either.
- Rounded shapes can touch or overlap while their cores stay apart, and such a pair can keep its entry. If the cores overlap, the pass stores no hint, and it counts a fallback if it tried a previous hint.
- An edit that makes a pair stale removes its hint at once, for example a new shape, a new contact skin, a sensor change, a disabled collider or a removed collider. `entries` then drops immediately, but the other four counters keep the values of the last pass until the next step.
- `snapshot` and `restore` include the hints and the counters, so a restored world continues with the hints that it had when the snapshot was taken.
- If contact recycling reuses a manifold, the pair keeps its hint but adds nothing to the search counters.
- `findContacts` does not change these counters. With its `simplexCache` option, it writes to `cache.stats` of the `createContactSimplexCache` object instead.

### TypeScript signatures

```ts
function getContactSimplexStats(world: World): ContactSimplexStats
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { addBody, addCollider, createContactSimplexCache, createWorld, findContacts, getContactSimplexStats, isContactSimplexCachingEnabled, restore, setColliderShape, setContactSimplexCaching, setPosition, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh world has no recorded pass: all five counters are 0 and the returned object is frozen.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const stats = getContactSimplexStats(world);
assert.deepEqual(stats, { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, entries: 0 });
assert.equal(Object.isFrozen(stats), true);
console.log(JSON.stringify(stats));
console.log(Object.isFrozen(stats));
```
**Out[1]=**
```text
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
true
```

With caching enabled, the first step does a cold search and stores 1 entry. The second step confirms the hint with 1 evaluation and counts 1 warm start.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
const cold = getContactSimplexStats(world);
assert.deepEqual([cold.entries, cold.warmStarts, cold.fallbacks], [1, 0, 0]);
console.log(cold.entries, cold.warmStarts, cold.fallbacks);
step(world, 0.001);
const warm = getContactSimplexStats(world);
assert.deepEqual([warm.entries, warm.warmStarts, warm.evaluations], [1, 1, 1]);
console.log(warm.entries, warm.warmStarts, warm.evaluations);
```
**Out[2]=**
```text
1 0 0
1 1 1
```

### Scope

Simplex caching is off by default: all the counters are 0 after two steps. The first step after the flag is enabled stores 1 entry with 0 warm starts.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
assert.equal(isContactSimplexCachingEnabled(world), false);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
step(world, 0.001);
assert.deepEqual(getContactSimplexStats(world), { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, entries: 0 });
console.log(JSON.stringify(getContactSimplexStats(world)));
setContactSimplexCaching(world, true);
assert.equal(isContactSimplexCachingEnabled(world), true);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
const { entries, warmStarts } = getContactSimplexStats(world);
assert.deepEqual([entries, warmStarts], [1, 0]);
console.log(entries, warmStarts);
```
**Out[3]=**
```text
false
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
true
1 0
```

The counters describe the last pass only: when the ball moves to x = 100 m, the next step has no candidate pair, so the entries drop from 1 to 0 with 0 warm starts and 0 fallbacks.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
const first = getContactSimplexStats(world);
assert.deepEqual([first.entries, first.warmStarts], [1, 0]);
console.log(first.entries, first.warmStarts);
setPosition(world, ball, [100, 0, 0]);
step(world, 0.001);
const moved = getContactSimplexStats(world);
assert.deepEqual([moved.entries, moved.warmStarts, moved.fallbacks], [0, 0, 0]);
console.log(moved.entries, moved.warmStarts, moved.fallbacks);
```
**Out[4]=**
```text
1 0
0 0 0
```

### Properties and Relations

Two findContacts calls record 1 warm start and 1 entry on their own cache and leave the solver counters at 0. The step then stores 1 entry with 0 warm starts on the solver and does not change the cache.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
const cache = createContactSimplexCache();
findContacts(world, { margin: 0.08, simplexCache: cache });
findContacts(world, { margin: 0.08, simplexCache: cache });
assert.deepEqual([cache.stats.warmStarts, cache.stats.entries], [1, 1]);
console.log(cache.stats.warmStarts, cache.stats.entries);
assert.deepEqual(getContactSimplexStats(world), { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, entries: 0 });
console.log(JSON.stringify(getContactSimplexStats(world)));
step(world, 0.001);
const { entries, warmStarts } = getContactSimplexStats(world);
assert.deepEqual([entries, warmStarts], [1, 0]);
console.log(entries, warmStarts);
assert.equal(cache.stats.warmStarts, 1);
console.log(cache.stats.warmStarts);
```
**Out[5]=**
```text
1 1
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
1 0
1
```

Each line shows the entries and the warm starts. A shape edit removes the hint at once but keeps the warm start of the last pass (0 1). A restore brings back the hint of the snapshot (1 0), and the next step uses it (1 1).

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
const box = addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
const read = () => {
  const { entries, warmStarts } = getContactSimplexStats(world);
  return [entries, warmStarts];
};
step(world, 0.001);
const saved = snapshot(world);
step(world, 0.001);
const rows = [read()];
setColliderShape(world, box, { type: 'box', halfExtents: [0.91, 0.65, 0.75] });
rows.push(read());
restore(world, saved);
rows.push(read());
step(world, 0.001);
rows.push(read());
assert.deepEqual(rows, [[1, 1], [0, 1], [1, 0], [1, 1]]);
console.log(rows.map((row) => row.join(' ')).join('\n'));
```
**Out[6]=**
```text
1 1
0 1
1 0
1 1
```

### Possible Issues

A pair with overlapping cores has no separating simplex to store: the step reports 0 entries, 0 warm starts and 1 fallback, although findContacts still returns 1 manifold.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
const warm = getContactSimplexStats(world);
assert.deepEqual([warm.entries, warm.warmStarts], [1, 1]);
console.log(warm.entries, warm.warmStarts);
setPosition(world, ball, [0.1, 0.2, 0]);
assert.equal(findContacts(world).length, 1);
step(world, 0.001);
const sunk = getContactSimplexStats(world);
assert.deepEqual([sunk.entries, sunk.warmStarts, sunk.fallbacks], [0, 0, 1]);
console.log(sunk.entries, sunk.warmStarts, sunk.fallbacks);
```
**Out[7]=**
```text
1 1
0 0 1
```

A call that disables caching deletes the stored state: the counters go from 1 warm start to all 0, and a later step without caching leaves them at 0.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
const zeros = { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, entries: 0 };
step(world, 0.001);
step(world, 0.001);
assert.equal(getContactSimplexStats(world).warmStarts, 1);
console.log(getContactSimplexStats(world).warmStarts);
setContactSimplexCaching(world, false);
assert.deepEqual(getContactSimplexStats(world), zeros);
console.log(JSON.stringify(getContactSimplexStats(world)));
step(world, 0.001);
assert.deepEqual(getContactSimplexStats(world), zeros);
console.log(JSON.stringify(getContactSimplexStats(world)));
```
**Out[8]=**
```text
1
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
```

## See Also

See [`setContactSimplexCaching`](setContactSimplexCaching.md) for the call that enables the counters or deletes them, [`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) for the flag, [`createContactSimplexCache`](createContactSimplexCache.md) for the query-side cache with separate counters, and [`findContacts`](findContacts.md) for the query that does not change the solver counters.

[`createContactSimplexCache`](createContactSimplexCache.md) · [`setContactSimplexCaching`](setContactSimplexCaching.md) · [`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) · [`findContacts`](findContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contact-simplex.ts#L79`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/collision/contact-simplex.ts#L79)

<!-- END GENERATED -->
