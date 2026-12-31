[PhysJS Reference](../../index.md) / [Collision](index.md) / setContactSimplexCaching

# setContactSimplexCaching

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/contact-simplex.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/contact-simplex.ts#L65)

**Usage**

```ts
setContactSimplexCaching(world, enabled)
```

`setContactSimplexCaching(world, enabled)` turns the solver-level recording of convex search hints on or off for `world`: a `true` write arms the outer contact pass to retain separating simplices, a `false` write also deletes the retained state so the counters reset.

## Import

```ts
import { setContactSimplexCaching } from '@danielsimonjr/physjs';
```

## Details

- The write is `world.solver.options.cacheContactSimplices = enabled`, read back by `isContactSimplexCachingEnabled`. The flag is read first and the option is assigned only when the value actually changes, so repeated writes of the same value are idempotent and leave `world.solver.contactSimplices` untouched. When the world has no solver options object yet, the assignment starts from the solver defaults plus `warmStart: true` and `sleeping: true`; an existing options object is spread, so every other option the world carries is preserved.
- `enabled` is checked to be a boolean before anything is read or written; any other value, including 0 and 1, throws `TypeError: expected a boolean simplex caching flag` and leaves the flag, the retained simplex state and all contacts unchanged.
- A `false` write additionally runs `delete world.solver.contactSimplices`, so the retained hints recorded by the last outer contact pass disappear with the flag: every counter reported by `getContactSimplexStats` resets to 0 and, because the flag is off, keeps reporting zeros across subsequent steps until caching is enabled again. The first pass after a fresh enable is cold, so `warmStarts` returns 0 before warm-starting resumes on the following passes.
- Only the outer contact pass of a step, a continuous step or a recording replay is affected; internal solver island substeps are excluded, and the flag never gates `findContacts`, whose optional `simplexCache` object records its own counters independent of this flag.
- The flag is the same option that `createWorld({ solver: { cacheContactSimplices: true } })` sets and that a JSON or YAML scenario round-trips as `world.solver.cacheContactSimplices` through `loadScenario` and `serializeScenario`, so runtime writes, constructor options and scenario sources stay interchangeable.
- The recording stops and starts without affecting contacts, manifolds or impulse recycling: contacts are produced identically whether the flag is on or off; only the retained search hints and the counters change.

### TypeScript signatures

```ts
function setContactSimplexCaching(world: World, enabled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createContactSimplexCache, createWorld, findContacts, getContactSimplexStats, isContactSimplexCachingEnabled, setContactSimplexCaching, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Enabling at runtime arms the recording: a fresh world reads false, the first step records a cold search and the second confirms the hint in one evaluation.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
console.log(isContactSimplexCachingEnabled(world));
setContactSimplexCaching(world, true);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
const cold = getContactSimplexStats(world);
console.log(cold.entries, cold.warmStarts, cold.fallbacks);
step(world, 0.001);
const warm = getContactSimplexStats(world);
console.log(warm.entries, warm.warmStarts, warm.evaluations);
```
**Out[1]=**
```text
false
true
1 0 0
1 1 1
```

Repeated writes of the same value are idempotent, the written option is a boolean literal, and every other solver option the world already carries is preserved.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, contactRecycleDistance: 0.01 } });
setContactSimplexCaching(world, true);
setContactSimplexCaching(world, true);
console.log(isContactSimplexCachingEnabled(world), world.solver.options?.cacheContactSimplices, world.solver.options?.contactMargin, world.solver.options?.contactRecycleDistance);
setContactSimplexCaching(world, false);
setContactSimplexCaching(world, false);
console.log(isContactSimplexCachingEnabled(world), world.solver.options?.cacheContactSimplices, world.solver.options?.contactMargin, world.solver.options?.contactRecycleDistance);
```
**Out[2]=**
```text
true true 0.08 0.01
false false 0.08 0.01
```

### Scope

A false write deletes the retained state mid-stream: counters reset to 0 and stay there across steps until the flag is enabled again, and the first pass after re-enabling is cold.

**In[3]:=**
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
setContactSimplexCaching(world, true);
step(world, 0.001);
console.log(getContactSimplexStats(world).entries, getContactSimplexStats(world).warmStarts);
```
**Out[3]=**
```text
1
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
1 0
```

The solver flag never gates findContacts: a query-side cache warm-starts while the flag is off, and the write leaves both counters untouched.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
const cache = createContactSimplexCache();
findContacts(world, { margin: 0.08, simplexCache: cache });
findContacts(world, { margin: 0.08, simplexCache: cache });
console.log(cache.stats.warmStarts, cache.stats.entries);
console.log(JSON.stringify(getContactSimplexStats(world)));
setContactSimplexCaching(world, true);
console.log(isContactSimplexCachingEnabled(world), cache.stats.warmStarts, JSON.stringify(getContactSimplexStats(world)));
```
**Out[4]=**
```text
1 1
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
true 1 {"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
```

### Properties and Relations

A repeat enable while the recording already runs keeps the retained hints: warm starts continue instead of restarting cold.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
step(world, 0.001);
console.log(getContactSimplexStats(world).entries, getContactSimplexStats(world).warmStarts);
setContactSimplexCaching(world, true);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
const again = getContactSimplexStats(world);
console.log(again.entries, again.warmStarts, again.evaluations);
```
**Out[5]=**
```text
1 1
true
1 1 1
```

### Possible Issues

A non-boolean flag is rejected before anything is read or written: the recorded state and the flag survive unchanged.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
const before = JSON.stringify(getContactSimplexStats(world));
try {
  setContactSimplexCaching(world, 1);
} catch (e) {
  console.log(e.name, e.message);
}
console.log(JSON.stringify(getContactSimplexStats(world)) === before, isContactSimplexCachingEnabled(world));
```
**Out[6]=**
```text
TypeError expected a boolean simplex caching flag
true true
```

Disabling a world that never had the option writes nothing back: the options object stays absent while the flag reads false.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
setContactSimplexCaching(world, false);
console.log(isContactSimplexCachingEnabled(world), world.solver.options?.cacheContactSimplices, JSON.stringify(getContactSimplexStats(world)));
```
**Out[7]=**
```text
false undefined {"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
```

## See Also

See [`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) for the read side of the same flag, [`getContactSimplexStats`](getContactSimplexStats.md) for the retained pass state that a `false` write deletes, [`createContactSimplexCache`](createContactSimplexCache.md) for the query-side cache that runs independently of this flag, and [`createWorld`](createWorld.md) for setting the option at construction.

[`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) · [`getContactSimplexStats`](getContactSimplexStats.md) · [`createContactSimplexCache`](createContactSimplexCache.md) · [`createWorld`](../world/createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contact-simplex.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/contact-simplex.ts#L65)

<!-- END GENERATED -->
