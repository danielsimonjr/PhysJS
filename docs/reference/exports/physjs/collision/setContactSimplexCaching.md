[PhysJS Reference](../../index.md) / [Collision](index.md) / setContactSimplexCaching

# setContactSimplexCaching

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/contact-simplex.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/contact-simplex.ts#L65)

**Usage**

```ts
setContactSimplexCaching(world, enabled)
```

`setContactSimplexCaching(world, enabled)` turns the reuse of convex search hints in the contact pass of a simulation step on or off for `world`. A `false` write also deletes the stored hints and their counters.

## Import

```ts
import { setContactSimplexCaching } from '@danielsimonjr/physjs';
```

## Details

- The call sets the solver option `cacheContactSimplices`, which `isContactSimplexCachingEnabled` reads back. If the flag changes, the call replaces `world.solver.options` with a copy that has the new value and keeps every other option. A repeated `true` write changes nothing, so the stored hints stay. If a world has no solver options object, the copy starts from the solver defaults with `warmStart: true` and `sleeping: true`. `createWorld` always makes that object.
- `enabled` must be a boolean. Any other value, for example 0 or 1, throws `TypeError: expected a boolean simplex caching flag` before the call reads or writes the world.
- Every `false` write deletes `world.solver.contactSimplices`, so all the counters that `getContactSimplexStats` reports become 0. They stay 0 until a step runs with caching enabled again. A `true` write does not change the counters. The first step after the flag is turned on has no hints, so it reports 0 warm starts.
- The flag applies to the outer contact pass of a discrete step, of each accepted substep of `stepContinuous`, and of a recording replay. Island substeps do not use it. `findContacts` does not read it: such a query reuses hints only through its own `simplexCache` option, which keeps separate counters.
- The option is the same one that `createWorld({ solver: { cacheContactSimplices: true } })` and a JSON or YAML scenario set. `serializeScenario` writes the scenario document that it receives and does not read a live world, so a later call of this function is not in the document. `snapshot` and `restore` do carry the live flag and the stored hints.
- Each hint is checked against the current poses before it is used, and a hint that fails gives an ordinary search. The contact result can differ from a run without caching by floating-point roundoff, so use the same setting when you compare replay checksums. The flag is separate from the reuse of contact manifolds (`recycleContacts` and `contactRecycleDistance`) and from impulse warm starting (`warmStart`).
- The call does not wake a body and does not run a contact pass. The new setting takes effect at the next step.

### TypeScript signatures

```ts
function setContactSimplexCaching(world: World, enabled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createContactSimplexCache, createWorld, findContacts, getContactSimplexStats, isContactSimplexCachingEnabled, setContactSimplexCaching, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A new world has the flag off. After the flag is turned on, the first step does a cold search and stores 1 entry. The second step confirms the hint with 1 evaluation and counts 1 warm start.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
assert.equal(isContactSimplexCachingEnabled(world), false);
console.log(isContactSimplexCachingEnabled(world));
setContactSimplexCaching(world, true);
assert.equal(isContactSimplexCachingEnabled(world), true);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
const cold = getContactSimplexStats(world);
assert.deepEqual([cold.entries, cold.warmStarts, cold.fallbacks], [1, 0, 0]);
console.log(cold.entries, cold.warmStarts, cold.fallbacks);
step(world, 0.001);
const warm = getContactSimplexStats(world);
assert.deepEqual([warm.entries, warm.warmStarts, warm.evaluations], [1, 1, 1]);
console.log(warm.entries, warm.warmStarts, warm.evaluations);
```
**Out[1]=**
```text
false
true
1 0 0
1 1 1
```

A repeated write of the same value leaves the flag unchanged. The other solver options keep their values: the contact margin stays 0.08 m and the recycle distance stays 0.01 m.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, contactRecycleDistance: 0.01 } });
const read = () => {
  const { cacheContactSimplices, contactMargin, contactRecycleDistance } = world.solver.options;
  return [isContactSimplexCachingEnabled(world), cacheContactSimplices, contactMargin, contactRecycleDistance];
};
setContactSimplexCaching(world, true);
setContactSimplexCaching(world, true);
assert.deepEqual(read(), [true, true, 0.08, 0.01]);
console.log(...read());
setContactSimplexCaching(world, false);
setContactSimplexCaching(world, false);
assert.deepEqual(read(), [false, false, 0.08, 0.01]);
console.log(...read());
```
**Out[2]=**
```text
true true 0.08 0.01
false false 0.08 0.01
```

### Scope

A `false` write deletes the stored state: the counters go from 1 warm start to all 0, and a step without caching leaves them at 0. The first step after the flag is turned on again is cold, with 1 entry and 0 warm starts.

**In[3]:=**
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
setContactSimplexCaching(world, true);
step(world, 0.001);
const { entries, warmStarts } = getContactSimplexStats(world);
assert.deepEqual([entries, warmStarts], [1, 0]);
console.log(entries, warmStarts);
```
**Out[3]=**
```text
1
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
1 0
```

The flag does not control `findContacts`: the second query counts 1 warm start and 1 entry on its own cache while the flag is off. A `true` write then changes neither the query counters nor the solver counters, which stay 0.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
const zeros = { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, entries: 0 };
const cache = createContactSimplexCache();
findContacts(world, { margin: 0.08, simplexCache: cache });
findContacts(world, { margin: 0.08, simplexCache: cache });
assert.deepEqual([cache.stats.warmStarts, cache.stats.entries], [1, 1]);
console.log(cache.stats.warmStarts, cache.stats.entries);
assert.deepEqual(getContactSimplexStats(world), zeros);
console.log(JSON.stringify(getContactSimplexStats(world)));
setContactSimplexCaching(world, true);
assert.equal(isContactSimplexCachingEnabled(world), true);
assert.equal(cache.stats.warmStarts, 1);
assert.deepEqual(getContactSimplexStats(world), zeros);
console.log(isContactSimplexCachingEnabled(world), cache.stats.warmStarts, JSON.stringify(getContactSimplexStats(world)));
```
**Out[4]=**
```text
1 1
{"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
true 1 {"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
```

### Properties and Relations

A repeated `true` write keeps the stored hints: the next step still counts 1 warm start with 1 evaluation and does not start cold.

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
const before = getContactSimplexStats(world);
assert.deepEqual([before.entries, before.warmStarts], [1, 1]);
console.log(before.entries, before.warmStarts);
setContactSimplexCaching(world, true);
assert.equal(isContactSimplexCachingEnabled(world), true);
assert.deepEqual(getContactSimplexStats(world), before);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
const again = getContactSimplexStats(world);
assert.deepEqual([again.entries, again.warmStarts, again.evaluations], [1, 1, 1]);
console.log(again.entries, again.warmStarts, again.evaluations);
```
**Out[5]=**
```text
1 1
true
1 1 1
```

### Possible Issues

A value that is not a boolean throws before any change: the counters and the flag stay as they were.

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
let message = 'accepted';
try {
  setContactSimplexCaching(world, 1);
} catch (e) {
  message = e.name + ' ' + e.message;
}
assert.equal(message, 'TypeError expected a boolean simplex caching flag');
console.log(message);
const same = JSON.stringify(getContactSimplexStats(world)) === before;
assert.equal(same, true);
assert.equal(isContactSimplexCachingEnabled(world), true);
console.log(same, isContactSimplexCachingEnabled(world));
```
**Out[6]=**
```text
TypeError expected a boolean simplex caching flag
true true
```

A `false` write on a world that never had the option does not add it: the option stays undefined, the flag reads false and all the counters are 0.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
setContactSimplexCaching(world, false);
assert.equal(isContactSimplexCachingEnabled(world), false);
assert.equal(world.solver.options.cacheContactSimplices, undefined);
assert.deepEqual(getContactSimplexStats(world), { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, entries: 0 });
console.log(isContactSimplexCachingEnabled(world), world.solver.options.cacheContactSimplices, JSON.stringify(getContactSimplexStats(world)));
```
**Out[7]=**
```text
false undefined {"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
```

## See Also

See [`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) to read the flag, [`getContactSimplexStats`](getContactSimplexStats.md) for the counters that a `false` write deletes, [`createContactSimplexCache`](createContactSimplexCache.md) for the query-side cache that works independently of this flag, and [`createWorld`](../world/createWorld.md) for setting the option at construction.

[`isContactSimplexCachingEnabled`](isContactSimplexCachingEnabled.md) · [`getContactSimplexStats`](getContactSimplexStats.md) · [`createContactSimplexCache`](createContactSimplexCache.md) · [`createWorld`](../world/createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contact-simplex.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/contact-simplex.ts#L65)

<!-- END GENERATED -->
