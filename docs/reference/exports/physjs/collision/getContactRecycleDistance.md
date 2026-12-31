[PhysJS Reference](../../index.md) / [Collision](index.md) / getContactRecycleDistance

# getContactRecycleDistance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/recycle.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/recycle.ts#L35)

**Usage**

```ts
getContactRecycleDistance(world)
```

`getContactRecycleDistance(world)` returns the world's cached-contact transport threshold in metres, the value `setContactRecycleDistance` wrote, or 0 when recycling is off.

## Import

```ts
import { getContactRecycleDistance } from '@danielsimonjr/physjs';
```

## Details

- The threshold is the maximum relative pose change, in metres, within which a cached contact manifold may be transported between steps without a fresh narrowphase search. A positive value enables moving-pair recycling; 0 disables it.
- A fresh world returns 0: `SOLVER_DEFAULTS` has no `contactRecycleDistance`, so recycling is off unless it is set through `createWorld({ solver: { contactRecycleDistance } })` or `setContactRecycleDistance`.
- The return value reads `world.solver.options` fresh on every call: 0 when `recycleContacts` is explicitly `false`, otherwise the stored `contactRecycleDistance` or 0 when absent.
- The internal flag `solver.options.recycleContacts` is written only by `setContactRecycleDistance`, as `distance > 0`; `createWorld` stores the distance without the flag, so reading the flag there gives `undefined` and the getter still reports the stored distance.
- Zero with `recycleContacts` explicitly `true` is meaningful: recycling stays enabled but only exact pose matches survive the transport test, in which only common rigid motion cancels.
- The getter never validates and never throws. Every invalid input is rejected before a value can be stored: `setContactRecycleDistance` and `createWorld` raise a `TypeError` for a non-number and a `RangeError: ... must be a finite number >= 0` for a negative, `Infinity` or `NaN` distance.
- Per-body opt-outs through `setBodyContactRecycling` are an independent permission layer and do not change this global threshold.

### TypeScript signatures

```ts
function getContactRecycleDistance(world: World): number
```

## Examples

Additional imports for these examples

```ts
import { createWorld, getContactRecycleDistance, setContactRecycleDistance, addBody, setBodyContactRecycling, isBodyContactRecyclingEnabled } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh world recycles nothing, so the reading is 0.

**In[1]:=**
```ts
const w = createWorld({ dims: 2 });
console.log(getContactRecycleDistance(w));
```
**Out[1]=**
```text
0
```

The reading follows the threshold: configured at creation, rewritten by setContactRecycleDistance, and 0 again when that setter disables it.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.0035 } });
console.log(getContactRecycleDistance(w));
setContactRecycleDistance(w, 0.01);
console.log(getContactRecycleDistance(w));
setContactRecycleDistance(w, 0);
console.log(getContactRecycleDistance(w));
```
**Out[2]=**
```text
0.0035
0.01
0
```

### Scope

The getter is the global gate for moving-pair recycling; each step reuses cached manifolds only when this distance is positive.

**In[3]:=**
```ts
const off = createWorld({ dims: 2, solver: { contactRecycleDistance: 0 } });
const on = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.0035 } });
console.log(getContactRecycleDistance(off), getContactRecycleDistance(on));
setContactRecycleDistance(off, 0.0035);
console.log(getContactRecycleDistance(off));
```
**Out[3]=**
```text
0 0.0035
0.0035
```

The threshold stays global while per-body exclusions are tracked separately: excluding one body leaves the distance untouched.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.0035 } });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
console.log(getContactRecycleDistance(w));
console.log(isBodyContactRecyclingEnabled(w, body));
```
**Out[4]=**
```text
0.0035
false
```

### Properties and Relations

Configuring through createWorld and through setContactRecycleDistance produce the same reading.

**In[5]:=**
```ts
const configured = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.005 } });
setContactRecycleDistance(configured, 0.009);
const viaSetter = createWorld({ dims: 2 });
setContactRecycleDistance(viaSetter, 0.009);
console.log(getContactRecycleDistance(configured) === getContactRecycleDistance(viaSetter));
console.log(getContactRecycleDistance(configured));
```
**Out[5]=**
```text
true
0.009
```

After a setContactRecycleDistance call, the internal flag `solver.options.recycleContacts` mirrors `distance > 0`: true for a positive distance, false for the disabling 0.

**In[6]:=**
```ts
const w = createWorld({ dims: 2 });
setContactRecycleDistance(w, 0.0035);
console.log(w.solver.options.recycleContacts, getContactRecycleDistance(w));
setContactRecycleDistance(w, 0);
console.log(w.solver.options.recycleContacts, getContactRecycleDistance(w));
```
**Out[6]=**
```text
true 0.0035
false 0
```

### Possible Issues

An explicit `recycleContacts: false` wins over a positive configured distance and masks it as 0.

**In[7]:=**
```ts
const w = createWorld({ dims: 3, solver: { contactRecycleDistance: 0.0035, recycleContacts: false } });
console.log(getContactRecycleDistance(w));
```
**Out[7]=**
```text
0
```

The getter itself never throws, but a value outside the rule can never reach it: both writers reject a negative and a non-finite distance with a RangeError.

**In[8]:=**
```ts
const w = createWorld({ dims: 2 });
for (const bad of [-1, Infinity]) {
  try {
    setContactRecycleDistance(w, bad);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
console.log(getContactRecycleDistance(w));
```
**Out[8]=**
```text
RangeError: contactRecycleDistance must be a finite number >= 0; got -1
RangeError: contactRecycleDistance must be a finite number >= 0; got Infinity
0
```

## See Also

See [`setContactRecycleDistance`](setContactRecycleDistance.md), the only writer of the value read here, [`setBodyContactRecycling`](setBodyContactRecycling.md) and [`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) for the per-body opt-out layer, and [`createWorld`](createWorld.md) for the option that seeds both.

[`setContactRecycleDistance`](setContactRecycleDistance.md) · [`setBodyContactRecycling`](setBodyContactRecycling.md) · [`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) · [`createWorld`](../world/createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/recycle.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/recycle.ts#L35)

<!-- END GENERATED -->
