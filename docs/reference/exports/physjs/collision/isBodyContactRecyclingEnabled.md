[PhysJS Reference](../../index.md) / [Collision](index.md) / isBodyContactRecyclingEnabled

# isBodyContactRecyclingEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/recycle.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/recycle.ts#L65)

**Usage**

```ts
isBodyContactRecyclingEnabled(world, body)
```

`isBodyContactRecyclingEnabled(world, body)` reports whether `body` may still reuse cached contact manifolds between steps: `true` by default, `false` once `setBodyContactRecycling` excluded that body.

## Import

```ts
import { isBodyContactRecyclingEnabled } from '@danielsimonjr/physjs';
```

## Details

- The answer is the complement of one membership test: `!world.solver.freshContacts?.has(body)`. The per-body exclusion map is the only state read, so a fresh world with no exclusions answers `true` for every live body.
- The only writer of a `false` answer is `setBodyContactRecycling(world, body, false)`, which stores the body in `solver.freshContacts` and additionally deletes every cached manifold that touches it. The recorded variant `changeBodyRecycling` shares that logic and is not exported from the top-level index.
- The exclusion is durable across steps: contact detection only reads `freshContacts` to rule pairs out of manifold reuse, it never removes an entry. The flag clears only through an explicit `setBodyContactRecycling(world, body, true)` or through `removeBody`, which drops the body's entry.
- The per-body permission is independent of the global recycling threshold from `setContactRecycleDistance` and `getContactRecycleDistance`: a body can be excluded while the world-wide threshold stays positive, and re-enabled while the world-wide recycling is off.
- `removeBody` invalidates the handle before any value is read: `requireSlot` raises `RangeError: body handle <h> is stale or not from this world` for a removed or foreign handle, so the report is never given for a body that is not alive in this world.
- The companion setter rejects a non-boolean flag with `TypeError: expected a boolean recycling flag` before any state changes.
- At detection time the exclusion suppresses manifold reuse only when neither member of a colliding pair is excluded; a pair is tested fresh whenever either body carries the exclusion.

### TypeScript signatures

```ts
function isBodyContactRecyclingEnabled(world: World, body: BodyHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import { createWorld, addBody, removeBody, step, setBodyContactRecycling, isBodyContactRecyclingEnabled, setContactRecycleDistance, getContactRecycleDistance } from '@danielsimonjr/physjs';
```

### Basic Examples

Every live body of a fresh world may recycle its contacts.

**In[1]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
console.log(isBodyContactRecyclingEnabled(w, body));
```
**Out[1]=**
```text
true
```

The report follows the per-body switch.

**In[2]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
console.log(isBodyContactRecyclingEnabled(w, body));
setBodyContactRecycling(w, body, true);
console.log(isBodyContactRecyclingEnabled(w, body));
```
**Out[2]=**
```text
false
true
```

### Scope

The permission is per body: excluding one body leaves every other body enabled.

**In[3]:=**
```ts
const w = createWorld({ dims: 2 });
const a = addBody(w, { type: 'dynamic' });
const b = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, b, false);
console.log(isBodyContactRecyclingEnabled(w, a), isBodyContactRecyclingEnabled(w, b));
```
**Out[3]=**
```text
true false
```

The exclusion survives steps: detection reads the map but no step clears an entry, so the report stays `false` until the flag is explicitly restored or the body is removed.

**In[4]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
step(w, 0.01);
console.log(isBodyContactRecyclingEnabled(w, body));
step(w, 0.01);
console.log(isBodyContactRecyclingEnabled(w, body));
```
**Out[4]=**
```text
false
false
```

### Properties and Relations

The report is the complement of membership in the solver's per-body exclusion map `world.solver.freshContacts`, which is created lazily by the first exclusion.

**In[5]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
console.log(isBodyContactRecyclingEnabled(w, body), w.solver.freshContacts === undefined);
setBodyContactRecycling(w, body, false);
console.log(isBodyContactRecyclingEnabled(w, body), w.solver.freshContacts.get(body));
```
**Out[5]=**
```text
true true
false true
```

The per-body flag is an independent permission layer next to the global threshold: turning the world-wide recycling off leaves the per-body answer untouched.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.0035 } });
const body = addBody(w, { type: 'dynamic' });
setContactRecycleDistance(w, 0);
console.log(getContactRecycleDistance(w), isBodyContactRecyclingEnabled(w, body));
setBodyContactRecycling(w, body, false);
console.log(getContactRecycleDistance(w), isBodyContactRecyclingEnabled(w, body));
```
**Out[6]=**
```text
0 true
0 false
```

### Possible Issues

The companion setter validates its flag: anything other than `true` or `false` raises a `TypeError` and changes nothing.

**In[7]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
try {
  setBodyContactRecycling(w, body, 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(isBodyContactRecyclingEnabled(w, body));
```
**Out[7]=**
```text
TypeError: expected a boolean recycling flag
true
```

Handle liveness is checked first: a removed body's handle is stale in every sense, so the question itself is rejected with a `RangeError`. A body re-added to the freed slot gets a fresh generation-tagged handle and recycles again.

**In[8]:=**
```ts
const w = createWorld({ dims: 3 });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
removeBody(w, body);
try {
  isBodyContactRecyclingEnabled(w, body);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const replacement = addBody(w, { type: 'dynamic' });
console.log(isBodyContactRecyclingEnabled(w, replacement));
```
**Out[8]=**
```text
RangeError: body handle 0 is stale or not from this world
true
```

## See Also

See [`setBodyContactRecycling`](setBodyContactRecycling.md), the only writer of the exclusion this function reads, [`getContactRecycleDistance`](getContactRecycleDistance.md) and [`setContactRecycleDistance`](setContactRecycleDistance.md) for the independent world-wide threshold, and [`getContactRecycleDistance`](getContactRecycleDistance.md) for how the two layers combine at detection time.

[`setBodyContactRecycling`](setBodyContactRecycling.md) · [`getContactRecycleDistance`](getContactRecycleDistance.md) · [`setContactRecycleDistance`](setContactRecycleDistance.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/recycle.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/recycle.ts#L65)

<!-- END GENERATED -->
