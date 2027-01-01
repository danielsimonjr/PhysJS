[PhysJS Reference](../../index.md) / [Collision](index.md) / isContactSimplexCachingEnabled

# isContactSimplexCachingEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/contact-simplex.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/contact-simplex.ts#L74)

**Usage**

```ts
isContactSimplexCachingEnabled(world)
```

`isContactSimplexCachingEnabled(world)` reports the solver-level simplex caching flag of `world`: true only when the world's solver options set `cacheContactSimplices` to the boolean true. The flag is separate from manifold recycling and impulse warm starting.

## Import

```ts
import { isContactSimplexCachingEnabled } from '@danielsimonjr/physjs';
```

## Details

- The read is `world.solver.options?.cacheContactSimplices === true`, so an absent option reads false. The function does not change `world`, its stored search hints or the counters that `getContactSimplexStats` reports.
- A fresh world has no such option, so the flag reads false. It turns on through `createWorld({ solver: { cacheContactSimplices: true } })`, through `setContactSimplexCaching(world, true)`, or by loading a JSON or YAML scenario whose `world.solver.cacheContactSimplices` is true. `createWorld` and `setContactSimplexCaching` both reject a non-boolean value with a `TypeError`.
- `setContactSimplexCaching(world, false)` also deletes `world.solver.contactSimplices`, so the counters that `getContactSimplexStats` reports become 0. They stay 0 until a step runs with caching enabled again. A repeated call with the same value leaves the flag unchanged, and a change of the flag keeps the other solver options.
- The flag applies to the contact pass of a simulation step. A `findContacts` query does not read it: such a query reuses search hints only through its own `simplexCache` option, which keeps separate counters.
- The solver options `recycleContacts` and `contactRecycleDistance` control the reuse of contact manifolds, and `warmStart` controls impulses. None of them changes this flag.
- `serializeScenario` writes the scenario document that it receives, so `world.solver.cacheContactSimplices` survives a JSON or YAML round trip through `loadScenario`. It does not read a live world: a later `setContactSimplexCaching` call on the loaded world is not in the document. `snapshot` and `restore` do carry the live flag.

### TypeScript signatures

```ts
function isContactSimplexCachingEnabled(world: World): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { addBody, addCollider, createWorld, getContactSimplexStats, isContactSimplexCachingEnabled, loadScenario, serializeScenario, setContactSimplexCaching, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh world reports false; the flag follows both the constructor option and setContactSimplexCaching.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const preset = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { cacheContactSimplices: true } });
const flags = [isContactSimplexCachingEnabled(world), isContactSimplexCachingEnabled(preset)];
setContactSimplexCaching(world, true);
flags.push(isContactSimplexCachingEnabled(world));
setContactSimplexCaching(world, false);
flags.push(isContactSimplexCachingEnabled(world));
assert.deepEqual(flags, [false, true, true, false]);
console.log(flags.join('\n'));
```
**Out[1]=**
```text
false
true
true
false
```

Repeated writes of the same value leave the flag unchanged.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
setContactSimplexCaching(world, true);
setContactSimplexCaching(world, true);
assert.equal(isContactSimplexCachingEnabled(world), true);
console.log(isContactSimplexCachingEnabled(world));
setContactSimplexCaching(world, false);
setContactSimplexCaching(world, false);
assert.equal(isContactSimplexCachingEnabled(world), false);
console.log(isContactSimplexCachingEnabled(world));
```
**Out[2]=**
```text
true
false
```

### Scope

The option round-trips through scenarios: a loaded JSON world carries it, serializeScenario preserves it across YAML, and a fresh world without the option stays false.

**In[3]:=**
```ts
const source = JSON.stringify({
  version: 1,
  world: { dims: 2, solver: { cacheContactSimplices: true } },
  assets: [],
  instances: [],
});
const trial = loadScenario(source, 'json');
const round = loadScenario(serializeScenario(trial.scenario, 'yaml'), 'yaml');
const flags = [trial.world, round.world, createWorld({ dims: 2 })].map((w) => isContactSimplexCachingEnabled(w));
assert.deepEqual(flags, [true, true, false]);
console.log(flags.join('\n'));
```
**Out[3]=**
```text
true
true
false
```

While the option is absent, a step stores no search hints: the flag stays false, the option stays undefined and no solver state appears.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
console.log(isContactSimplexCachingEnabled(world), world.solver.options?.cacheContactSimplices);
step(world, 0.001);
assert.equal(isContactSimplexCachingEnabled(world), false);
assert.equal(world.solver.options?.cacheContactSimplices, undefined);
assert.equal(world.solver.contactSimplices, undefined);
console.log(isContactSimplexCachingEnabled(world), world.solver.options?.cacheContactSimplices);
```
**Out[4]=**
```text
false undefined
false undefined
```

### Properties and Relations

A step updates the counters of getContactSimplexStats only while the flag is on: they are all 0 after two steps with the flag off, and the first step after enabling stores 1 entry with 0 warm starts.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
assert.equal(isContactSimplexCachingEnabled(world), false);
assert.deepEqual(getContactSimplexStats(world), { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, entries: 0 });
console.log(isContactSimplexCachingEnabled(world), JSON.stringify(getContactSimplexStats(world)));
setContactSimplexCaching(world, true);
assert.equal(isContactSimplexCachingEnabled(world), true);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
const { entries, warmStarts } = getContactSimplexStats(world);
assert.equal(entries, 1);
assert.equal(warmStarts, 0);
console.log(entries, warmStarts);
```
**Out[5]=**
```text
false {"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
true
1 0
```

### Possible Issues

Disabling the flag also deletes the recorded pass state: the second step records 1 warm start, and after the disable call every counter is 0.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
assert.equal(isContactSimplexCachingEnabled(world), true);
assert.equal(getContactSimplexStats(world).warmStarts, 1);
console.log(isContactSimplexCachingEnabled(world), getContactSimplexStats(world).warmStarts);
setContactSimplexCaching(world, false);
assert.equal(isContactSimplexCachingEnabled(world), false);
assert.deepEqual(getContactSimplexStats(world), { evaluations: 0, iterations: 0, warmStarts: 0, fallbacks: 0, entries: 0 });
console.log(isContactSimplexCachingEnabled(world), JSON.stringify(getContactSimplexStats(world)));
```
**Out[6]=**
```text
true 1
false {"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
```

The flag reports the option, not the stored hints: when the ball moves to x = 100 m, the entries drop from 1 to 0, with 0 warm starts and 0 fallbacks, while the flag stays true.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
assert.equal(isContactSimplexCachingEnabled(world), true);
assert.equal(getContactSimplexStats(world).entries, 1);
console.log(isContactSimplexCachingEnabled(world), getContactSimplexStats(world).entries);
setPosition(world, ball, [100, 0, 0]);
step(world, 0.001);
const moved = getContactSimplexStats(world);
assert.equal(isContactSimplexCachingEnabled(world), true);
assert.equal(moved.entries, 0);
assert.equal(moved.warmStarts, 0);
assert.equal(moved.fallbacks, 0);
console.log(isContactSimplexCachingEnabled(world), moved.entries, moved.warmStarts, moved.fallbacks);
```
**Out[7]=**
```text
true 1
true 0 0 0
```

## See Also

See [`setContactSimplexCaching`](setContactSimplexCaching.md) for the setter that turns the flag on and deletes the recorded state when turned off, [`getContactSimplexStats`](getContactSimplexStats.md) for the counters of the last contact pass, which are 0 while the flag is off, [`createContactSimplexCache`](createContactSimplexCache.md) for the query-side cache that works independently of this flag, and [`createWorld`](../world/createWorld.md) for setting the option at construction.

[`setContactSimplexCaching`](setContactSimplexCaching.md) · [`getContactSimplexStats`](getContactSimplexStats.md) · [`createContactSimplexCache`](createContactSimplexCache.md) · [`createWorld`](../world/createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contact-simplex.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/collision/contact-simplex.ts#L74)

<!-- END GENERATED -->
