[PhysJS Reference](../../index.md) / [Collision](index.md) / getContactSimplexStats

# getContactSimplexStats

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/contact-simplex.ts:79`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/contact-simplex.ts#L79)

**Usage**

```ts
getContactSimplexStats(world)
```

`getContactSimplexStats(world)` reports the convex simplex work of the last outer contact pass on `world`: a frozen `ContactSimplexStats` snapshot of counters recorded by the most recent step, continuous search or recording replay.

## Import

```ts
import { getContactSimplexStats } from '@danielsimonjr/physjs';
```

## Details

- The return value is a frozen object with five counters: `evaluations` (eligible core distance evaluations, including threshold rechecks), `iterations` (planar edges, spatial GJK passes and seed checks; excludes EPA), `warmStarts` (verified hints that provided the final answer), `fallbacks` (hints rejected for geometric, contact-threshold or patch-ordering reasons) and `entries` (retained collider pairs after any invalidations). A state of all zeros is reported until a pass runs.
- The source is `world.solver.contactSimplices`. Only the outer contact pass of a scene step, a continuous step, `continuousImpact`, `firstImpact` or a recording replay writes it. Internal solver island substeps are excluded, and `findContacts` leaves it untouched: it binds its simplex work to the `simplexCache` query object it is given, if any.
- The counters appear only while simplex caching is enabled. A fresh world has `cacheContactSimplices` absent, so every counter reads 0 even after contact-rich steps. `setContactSimplexCaching(world, true)` turns the recording on; each subsequent step reports its own pass. `setContactSimplexCaching(world, false)` deletes the solver state, so the counters reset to 0.
- State is overwritten each recording pass, never accumulated. Stepping a pair out of the broadphase margin retires its retained entry, so `entries` drops; a step with no eligible pair reports `entries` 0. Stepping a pair back in relearns from a cold search: `warmStarts` 0 and, once only, `fallbacks` 0.
- `entries` counts only broadphase pairs whose search produced a separating simplex. Purely analytic pairs are never recorded, such as a sphere against a capsule or another sphere: both have 1-vertex cores, so the counters stay lower than the manifold count.
- An overlapping pair whose seed no longer separates cannot be recorded: the step reports `entries` 0 and `fallbacks` 1 when a retained hint exists, and remains cold until the shapes separate again.
- Shape edits, snapshot restores and geometry changes invalidate stale hints before the next pass, so `entries` may drop on the edit itself and the next pass relearns.
- This state is separate from the query-side cache of `createContactSimplexCache`: query `findContacts` counters live in `cache.stats` and never blend into the solver snapshot.

### TypeScript signatures

```ts
function getContactSimplexStats(world: World): ContactSimplexStats
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createContactSimplexCache, createWorld, findContacts, getContactSimplexStats, isContactSimplexCachingEnabled, setContactSimplexCaching, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh world has no recorded pass: all five counters read 0 and each snapshot is frozen.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
console.log(JSON.stringify(getContactSimplexStats(world)));
console.log(Object.isFrozen(getContactSimplexStats(world)));
```
**Out[1]=**
```text
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
true
```

With caching enabled, the first step records a cold search and the second confirms the retained hint in one evaluation.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
const cold = getContactSimplexStats(world);
console.log(cold.entries, cold.warmStarts, cold.fallbacks);
step(world, 0.001);
const warm = getContactSimplexStats(world);
console.log(warm.entries, warm.warmStarts, warm.evaluations);
```
**Out[2]=**
```text
1 0 0
1 1 1
```

### Scope

Simplex caching is off by default: steps produce contacts but report zero counters until the flag is enabled.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
step(world, 0.001);
console.log(JSON.stringify(getContactSimplexStats(world)));
setContactSimplexCaching(world, true);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
console.log(getContactSimplexStats(world).entries, getContactSimplexStats(world).warmStarts);
```
**Out[3]=**
```text
false
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
true
1 0
```

The snapshot describes the last pass only: a cold first pass reports no warm start, and retiring the pair from the margin range overwrites the retained entry.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
console.log(getContactSimplexStats(world).entries, getContactSimplexStats(world).warmStarts);
setPosition(world, ball, [100, 0, 0]);
step(world, 0.001);
const moved = getContactSimplexStats(world);
console.log(moved.entries, moved.warmStarts, moved.fallbacks);
```
**Out[4]=**
```text
1 0
0 0 0
```

### Properties and Relations

Query passes bind to their own cache and leave the solver snapshot at zero; a step records on the solver only.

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
console.log(cache.stats.warmStarts, cache.stats.entries);
console.log(JSON.stringify(getContactSimplexStats(world)));
step(world, 0.001);
console.log(getContactSimplexStats(world).entries, getContactSimplexStats(world).warmStarts);
console.log(cache.stats.warmStarts);
```
**Out[5]=**
```text
1 1
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
1 0
1
```

### Possible Issues

A pair that overlaps past a separating simplex cannot retain one: the step reports entries 0 and one fallback, even though the manifold still exists.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
console.log(getContactSimplexStats(world).entries, getContactSimplexStats(world).warmStarts);
setPosition(world, ball, [0.1, 0.2, 0]);
step(world, 0.001);
const sunk = getContactSimplexStats(world);
console.log(sunk.entries, sunk.warmStarts, sunk.fallbacks);
```
**Out[6]=**
```text
1 1
0 0 1
```

Turning the flag off clears the recorded state: counters reset to 0 and stay there across steps until caching is enabled again.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
console.log(getContactSimplexStats(world).warmStarts);
setContactSimplexCaching(world, false);
console.log(JSON.stringify(getContactSimplexStats(world)));
step(world, 0.001);
console.log(JSON.stringify(getContactSimplexStats(world)));
```
**Out[7]=**
```text
1
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
```

## See Also

See [`createContactSimplexCache`](createContactSimplexCache.md) for the query-side cache whose stats stay separate from this solver snapshot, [`setContactSimplexCaching`](setContactSimplexCaching.md) for the flag that turns the recording on, and [`findContacts`](findContacts.md) as the query that never writes it.

[`createContactSimplexCache`](createContactSimplexCache.md) · [`setContactSimplexCaching`](setContactSimplexCaching.md) · [`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) · [`findContacts`](findContacts.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contact-simplex.ts#L79`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/contact-simplex.ts#L79)

<!-- END GENERATED -->
