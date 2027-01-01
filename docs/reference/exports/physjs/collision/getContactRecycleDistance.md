[PhysJS Reference](../../index.md) / [Collision](index.md) / getContactRecycleDistance

# getContactRecycleDistance

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/recycle.ts:35`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/recycle.ts#L35)

**Usage**

```ts
getContactRecycleDistance(world)
```

`getContactRecycleDistance(world)` returns the effective threshold, in metres, for the reuse of a cached contact after a pair moves. It returns 0 when no moving pair can reuse a contact.

## Import

```ts
import { getContactRecycleDistance } from '@danielsimonjr/physjs';
```

## Details

- The threshold is the maximum relative motion, in metres, for which a step may transport a cached contact manifold to the new poses instead of running a fresh narrowphase search. It is a necessary condition, not a sufficient one: a relative turn, a sideways slip, a grazing depth, a sensor or a one-sided collider also forces a fresh search.
- A fresh world returns 0, because `SOLVER_DEFAULTS` has no `contactRecycleDistance`. Set a distance through `createWorld({ solver: { contactRecycleDistance } })` or `setContactRecycleDistance`.
- The function reads `world.solver.options` on every call: it returns 0 when `recycleContacts` is explicitly `false`, otherwise the stored `contactRecycleDistance`, or 0 when that option is absent.
- Two writers control the flag `recycleContacts`. `createWorld` stores it only when the `solver` option contains it. `setContactRecycleDistance` always writes it as `distance > 0`. When the flag is absent, a step enables recycling if the distance is positive.
- A return value of 0 does not always mean that recycling is off. With `recycleContacts: true` and no distance, a step still reuses a cached manifold when both poses are exactly unchanged. A call of `setContactRecycleDistance(world, 0)` turns off this reuse too.
- The getter does not change the world and does not validate the stored value. `setContactRecycleDistance` and `createWorld` reject an invalid distance: a non-number throws `TypeError`, and a negative, infinite or `NaN` distance throws `RangeError` with the text `must be a finite number >= 0`.
- Per-body opt-outs through `setBodyContactRecycling` are a separate permission and do not change this world threshold.

### TypeScript signatures

```ts
function getContactRecycleDistance(world: World): number
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { addBody, addCollider, createWorld, getContactRecycleDistance, isBodyContactRecyclingEnabled, setBodyContactRecycling, setContactRecycleDistance, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A fresh world has no recycling distance, so the reading is 0.

**In[1]:=**
```ts
const w = createWorld({ dims: 2 });
assert.equal(getContactRecycleDistance(w), 0);
console.log(getContactRecycleDistance(w));
```
**Out[1]=**
```text
0
```

The reading follows the threshold: 0.0035 m from the creation option, 0.01 m after `setContactRecycleDistance`, and 0 after that setter disables recycling.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.0035 } });
const readings = [getContactRecycleDistance(w)];
setContactRecycleDistance(w, 0.01);
readings.push(getContactRecycleDistance(w));
setContactRecycleDistance(w, 0);
readings.push(getContactRecycleDistance(w));
assert.deepEqual(readings, [0.0035, 0.01, 0]);
console.log(readings.join('\n'));
```
**Out[2]=**
```text
0.0035
0.01
0
```

### Scope

Each world has its own threshold: a world created with 0 reads 0 beside a world that reads 0.0035 m, until the setter changes it.

**In[3]:=**
```ts
const off = createWorld({ dims: 2, solver: { contactRecycleDistance: 0 } });
const on = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.0035 } });
assert.equal(getContactRecycleDistance(off), 0);
assert.equal(getContactRecycleDistance(on), 0.0035);
console.log(getContactRecycleDistance(off), getContactRecycleDistance(on));
setContactRecycleDistance(off, 0.0035);
assert.equal(getContactRecycleDistance(off), 0.0035);
console.log(getContactRecycleDistance(off));
```
**Out[3]=**
```text
0 0.0035
0.0035
```

The threshold belongs to the world, and per-body exclusions are stored separately: the exclusion of one body leaves the distance at 0.0035 m.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.0035 } });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
assert.equal(getContactRecycleDistance(w), 0.0035);
assert.equal(isBodyContactRecyclingEnabled(w, body), false);
console.log(getContactRecycleDistance(w));
console.log(isBodyContactRecyclingEnabled(w, body));
```
**Out[4]=**
```text
0.0035
false
```

### Properties and Relations

The setter replaces a distance from `createWorld`: a world created with 0.005 m and a world created without a distance both read 0.009 m after the same call.

**In[5]:=**
```ts
const configured = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.005 } });
assert.equal(getContactRecycleDistance(configured), 0.005);
setContactRecycleDistance(configured, 0.009);
const viaSetter = createWorld({ dims: 2 });
setContactRecycleDistance(viaSetter, 0.009);
assert.equal(getContactRecycleDistance(configured), 0.009);
assert.equal(getContactRecycleDistance(viaSetter), 0.009);
console.log(getContactRecycleDistance(configured) === getContactRecycleDistance(viaSetter));
console.log(getContactRecycleDistance(configured));
```
**Out[5]=**
```text
true
0.009
```

After a `setContactRecycleDistance` call, the flag `solver.options.recycleContacts` equals `distance > 0`: true for 0.0035 m and false for 0.

**In[6]:=**
```ts
const w = createWorld({ dims: 2 });
setContactRecycleDistance(w, 0.0035);
assert.equal(w.solver.options.recycleContacts, true);
assert.equal(getContactRecycleDistance(w), 0.0035);
console.log(w.solver.options.recycleContacts, getContactRecycleDistance(w));
setContactRecycleDistance(w, 0);
assert.equal(w.solver.options.recycleContacts, false);
assert.equal(getContactRecycleDistance(w), 0);
console.log(w.solver.options.recycleContacts, getContactRecycleDistance(w));
```
**Out[6]=**
```text
true 0.0035
false 0
```

### Possible Issues

An explicit `recycleContacts: false` hides a positive distance: the world stores 0.0035 m, but the reading is 0.

**In[7]:=**
```ts
const w = createWorld({ dims: 3, solver: { contactRecycleDistance: 0.0035, recycleContacts: false } });
assert.equal(w.solver.options.contactRecycleDistance, 0.0035);
assert.equal(getContactRecycleDistance(w), 0);
console.log(getContactRecycleDistance(w));
```
**Out[7]=**
```text
0
```

A reading of 0 does not prove that recycling is off: with `recycleContacts: true`, a resting ball reuses its manifold on step 2 because no pose changed. The recycled counts are 0 and then 1.

**In[8]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { recycleContacts: true } });
const floor = addBody(w, { type: 'static', position: [0, -1, 0] });
addCollider(w, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
const ball = addBody(w, { type: 'dynamic', position: [0, 0.5, 0] });
addCollider(w, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
const recycled = [];
const profile = (p) => {
  recycled.push(p.recycledManifolds);
};
step(w, 0.01, { profile });
step(w, 0.01, { profile });
assert.equal(getContactRecycleDistance(w), 0);
assert.deepEqual(recycled, [0, 1]);
console.log(JSON.stringify({ distance: getContactRecycleDistance(w), recycled }));
```
**Out[8]=**
```text
{"distance":0,"recycled":[0,1]}
```

An invalid distance does not reach the getter: `setContactRecycleDistance` rejects -1 and Infinity, `createWorld` rejects NaN, and the reading stays 0.

**In[9]:=**
```ts
const w = createWorld({ dims: 2 });
const errors = [];
for (const bad of [-1, Infinity]) {
  try {
    setContactRecycleDistance(w, bad);
  } catch (e) {
    errors.push(e.name + ': ' + e.message);
  }
}
assert.deepEqual(errors, [
  'RangeError: contactRecycleDistance must be a finite number >= 0; got -1',
  'RangeError: contactRecycleDistance must be a finite number >= 0; got Infinity',
]);
assert.throws(() => createWorld({ dims: 2, solver: { contactRecycleDistance: NaN } }), {
  name: 'RangeError',
  message: 'solver.contactRecycleDistance must be a finite number >= 0; got NaN',
});
assert.equal(getContactRecycleDistance(w), 0);
console.log(errors.join('\n'));
console.log(getContactRecycleDistance(w));
```
**Out[9]=**
```text
RangeError: contactRecycleDistance must be a finite number >= 0; got -1
RangeError: contactRecycleDistance must be a finite number >= 0; got Infinity
0
```

## See Also

See [`setContactRecycleDistance`](setContactRecycleDistance.md) to change the threshold of a live world, [`createWorld`](../world/createWorld.md) for the `solver` options `contactRecycleDistance` and `recycleContacts`, and [`setBodyContactRecycling`](setBodyContactRecycling.md) and [`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) for the per-body opt-out.

[`setContactRecycleDistance`](setContactRecycleDistance.md) · [`setBodyContactRecycling`](setBodyContactRecycling.md) · [`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) · [`createWorld`](../world/createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/recycle.ts#L35`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/collision/recycle.ts#L35)

<!-- END GENERATED -->
