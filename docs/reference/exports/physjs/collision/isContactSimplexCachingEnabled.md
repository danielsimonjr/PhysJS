[PhysJS Reference](../../index.md) / [Collision](index.md) / isContactSimplexCachingEnabled

# isContactSimplexCachingEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/contact-simplex.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/contact-simplex.ts#L74)

**Usage**

```ts
isContactSimplexCachingEnabled(world)
```

`isContactSimplexCachingEnabled(world)` reports the solver-level simplex caching flag of `world`: true only when the world's solver options set `cacheContactSimplices` to the literal boolean true, checked separately from manifold and impulse recycling.

## Import

```ts
import { isContactSimplexCachingEnabled } from '@danielsimonjr/physjs';
```

## Details

- The read is `world.solver.options?.cacheContactSimplices === true`. Strict equality against the boolean true means an absent option reads false; the function never throws and never mutates `world`: `world.solver.contactSimplices` and every counter reported by `getContactSimplexStats` are left untouched.
- A fresh world has the option absent, so the flag reads false. It turns on through `createWorld({ solver: { cacheContactSimplices: true } })`, through `setContactSimplexCaching(world, true)`, or by loading a JSON or YAML scenario whose `world.solver.cacheContactSimplices` is true. A non-boolean value is rejected with a `TypeError` by both `createWorld` and `setContactSimplexCaching`, so the flag only ever reports booleans.
- `setContactSimplexCaching(world, false)` additionally deletes `world.solver.contactSimplices`, so the recorded pass state disappears with the flag: counters reported by `getContactSimplexStats` reset to 0 and stay there until caching is enabled again. Repeat calls with the same value are idempotent, and enabling preserves any other solver options the world already carries.
- The solver flag is independent of contact reuse settings: `recycleContacts` and `contactRecycleDistance` govern manifold and impulse recycling without touching this flag, and the caller-owned `simplexCache` object of a `findContacts` query records its own stats, never this one.
- `serializeScenario` writes the option back as `world.solver.cacheContactSimplices`, so the flag round-trips through JSON and YAML scenarios via `loadScenario`.

### TypeScript signatures

```ts
function isContactSimplexCachingEnabled(world: World): boolean
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getContactSimplexStats, isContactSimplexCachingEnabled, loadScenario, serializeScenario, setContactSimplexCaching, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh world reports false; the flag follows both the constructor option and setContactSimplexCaching.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
console.log(isContactSimplexCachingEnabled(world));
const preset = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { cacheContactSimplices: true } });
console.log(isContactSimplexCachingEnabled(preset));
setContactSimplexCaching(world, true);
console.log(isContactSimplexCachingEnabled(world));
setContactSimplexCaching(world, false);
console.log(isContactSimplexCachingEnabled(world));
```
**Out[1]=**
```text
false
true
true
false
```

Repeated writes of the same value are idempotent and leave the flag unchanged.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
setContactSimplexCaching(world, true);
setContactSimplexCaching(world, true);
console.log(isContactSimplexCachingEnabled(world));
setContactSimplexCaching(world, false);
setContactSimplexCaching(world, false);
console.log(isContactSimplexCachingEnabled(world));
```
**Out[2]=**
```text
true
false
```

### Scope

The flag round-trips through scenarios: a loaded JSON world carries it, serializeScenario preserves it across YAML, and a fresh world without the option stays false.

**In[3]:=**
```ts
const source = JSON.stringify({
  version: 1,
  world: { dims: 2, solver: { cacheContactSimplices: true } },
  assets: [],
  instances: [],
});
const trial = loadScenario(source, 'json');
console.log(isContactSimplexCachingEnabled(trial.world));
const round = loadScenario(serializeScenario(trial.scenario, 'yaml'), 'yaml');
console.log(isContactSimplexCachingEnabled(round.world));
console.log(isContactSimplexCachingEnabled(createWorld({ dims: 2 })));
```
**Out[3]=**
```text
true
true
false
```

The read is side-effect free: the option stays as stored and no solver state appears.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
console.log(isContactSimplexCachingEnabled(world), world.solver.options?.cacheContactSimplices);
step(world, 0.001);
console.log(isContactSimplexCachingEnabled(world), world.solver.options?.cacheContactSimplices);
```
**Out[4]=**
```text
false undefined
false undefined
```

### Properties and Relations

The counters of getContactSimplexStats exist only while the flag is on: steps before enabling stay at zero, and the pass after enabling records its own search.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08 } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
console.log(isContactSimplexCachingEnabled(world), JSON.stringify(getContactSimplexStats(world)));
setContactSimplexCaching(world, true);
console.log(isContactSimplexCachingEnabled(world));
step(world, 0.001);
console.log(getContactSimplexStats(world).entries, getContactSimplexStats(world).warmStarts);
```
**Out[5]=**
```text
false {"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
true
1 0
```

### Possible Issues

Disabling the flag also deletes the recorded pass state, so the counters reset instead of freezing at their last values.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
step(world, 0.001);
console.log(isContactSimplexCachingEnabled(world), getContactSimplexStats(world).warmStarts);
setContactSimplexCaching(world, false);
console.log(isContactSimplexCachingEnabled(world), JSON.stringify(getContactSimplexStats(world)));
```
**Out[6]=**
```text
true 1
false {"evaluations":0,"iterations":0,"warmStarts":0,"fallbacks":0,"entries":0}
```

The flag reports the option, not the health of the retained hints: entries can drop to 0 while the flag stays true.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { broadphase: 'tree', contactMargin: 0.08, cacheContactSimplices: true } });
const ground = addBody(world, { type: 'static' });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [0.9, 0.65, 0.75] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [1.1, -0.4, 0.23] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.22 }, density: 1 });
step(world, 0.001);
console.log(isContactSimplexCachingEnabled(world), getContactSimplexStats(world).entries);
setPosition(world, ball, [100, 0, 0]);
step(world, 0.001);
const moved = getContactSimplexStats(world);
console.log(isContactSimplexCachingEnabled(world), moved.entries, moved.warmStarts, moved.fallbacks);
```
**Out[7]=**
```text
true 1
true 0 0 0
```

## See Also

See [`setContactSimplexCaching`](setContactSimplexCaching.md) for the setter that turns the flag on and deletes the recorded state when turned off, [`getContactSimplexStats`](getContactSimplexStats.md) for the counters that appear only while the flag is on, [`createContactSimplexCache`](createContactSimplexCache.md) for the query-side cache that runs independently of this flag, and [`createWorld`](createWorld.md) for setting the option at construction.

[`setContactSimplexCaching`](setContactSimplexCaching.md) · [`getContactSimplexStats`](getContactSimplexStats.md) · [`createContactSimplexCache`](createContactSimplexCache.md) · [`createWorld`](../world/createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/contact-simplex.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/contact-simplex.ts#L74)

<!-- END GENERATED -->
