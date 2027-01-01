[PhysJS Reference](../../index.md) / [Collision](index.md) / isBodyContactRecyclingEnabled

# isBodyContactRecyclingEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/recycle.ts:65`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/recycle.ts#L65)

**Usage**

```ts
isBodyContactRecyclingEnabled(world, body)
```

`isBodyContactRecyclingEnabled(world, body)` reports whether `body` has permission to reuse cached contact manifolds between steps: `true` by default, `false` after `setBodyContactRecycling` excluded that body.

## Import

```ts
import { isBodyContactRecyclingEnabled } from '@danielsimonjr/physjs';
```

## Details

- After the handle check, the answer is the complement of one membership test: `!world.solver.freshContacts?.has(body)`. A fresh world has no exclusion map, so it answers `true` for every live body.
- The answer is a permission, not a report of actual reuse. An ordinary `step` reuses manifolds only when `solver.recycleContacts` is `true`, or when that option is not set and `solver.contactRecycleDistance` is positive. `createWorld` sets neither by default, so a default world answers `true` and still tests every pair fresh.
- `setBodyContactRecycling(world, body, false)` is the call that makes the answer `false`. It stores the body in `solver.freshContacts` and deletes every cached manifold that touches the body. The recorded variant `changeBodyRecycling`, which a Box recording replay uses, shares that logic and is not exported from the top-level index.
- The exclusion is durable across steps: contact detection only reads `freshContacts` and never removes an entry. The entry clears through `setBodyContactRecycling(world, body, true)`, or through `removeBody`, which drops the body's entry. `restore` replaces the solver state, so the answer then follows the snapshot and can change in either direction.
- The per-body permission is independent of the world-wide threshold from `setContactRecycleDistance` and `getContactRecycleDistance`: a body can be excluded while the threshold is positive, and enabled while the world-wide recycling is off.
- A handle that names no live body in `world`, such as the handle of a removed body, raises `RangeError: body handle <h> is not a live body in this world`.
- A body handle carries a slot index and a generation, but no world identity. A handle from another world is not detected when `world` holds a live body with the same number: the answer is then about that unrelated body.
- In an ordinary `step`, a pair can reuse its cached manifold only when neither body is excluded; a pair is tested fresh whenever either body carries the exclusion.

### TypeScript signatures

```ts
function isBodyContactRecyclingEnabled(world: World, body: BodyHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { createWorld, addBody, removeBody, step, snapshot, restore, setBodyContactRecycling, isBodyContactRecyclingEnabled, setContactRecycleDistance, getContactRecycleDistance } from '@danielsimonjr/physjs';
```

### Basic Examples

Every live body of a fresh world has permission to recycle its contacts.

**In[1]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
const enabled = isBodyContactRecyclingEnabled(w, body);
assert.equal(enabled, true);
console.log(enabled);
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
const excluded = isBodyContactRecyclingEnabled(w, body);
setBodyContactRecycling(w, body, true);
const restored = isBodyContactRecyclingEnabled(w, body);
assert.deepEqual([excluded, restored], [false, true]);
console.log(excluded);
console.log(restored);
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
assert.equal(isBodyContactRecyclingEnabled(w, a), true);
assert.equal(isBodyContactRecyclingEnabled(w, b), false);
console.log(isBodyContactRecyclingEnabled(w, a), isBodyContactRecyclingEnabled(w, b));
```
**Out[3]=**
```text
true false
```

The exclusion survives steps: detection reads the map but no step clears an entry.

**In[4]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
step(w, 0.01);
const first = isBodyContactRecyclingEnabled(w, body);
step(w, 0.01);
const second = isBodyContactRecyclingEnabled(w, body);
assert.deepEqual([first, second], [false, false]);
console.log(first);
console.log(second);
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
assert.equal(isBodyContactRecyclingEnabled(w, body), true);
assert.equal(w.solver.freshContacts, undefined);
console.log(isBodyContactRecyclingEnabled(w, body), w.solver.freshContacts === undefined);
setBodyContactRecycling(w, body, false);
assert.equal(isBodyContactRecyclingEnabled(w, body), false);
assert.equal(w.solver.freshContacts.get(body), true);
console.log(isBodyContactRecyclingEnabled(w, body), w.solver.freshContacts.get(body));
```
**Out[5]=**
```text
true true
false true
```

The per-body flag is an independent permission next to the world-wide threshold: setting the threshold to 0 turns recycling off and leaves the per-body answer untouched.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, solver: { contactRecycleDistance: 0.0035 } });
const body = addBody(w, { type: 'dynamic' });
assert.equal(getContactRecycleDistance(w), 0.0035);
setContactRecycleDistance(w, 0);
assert.equal(getContactRecycleDistance(w), 0);
assert.equal(isBodyContactRecyclingEnabled(w, body), true);
console.log(getContactRecycleDistance(w), isBodyContactRecyclingEnabled(w, body));
setBodyContactRecycling(w, body, false);
assert.equal(getContactRecycleDistance(w), 0);
assert.equal(isBodyContactRecyclingEnabled(w, body), false);
console.log(getContactRecycleDistance(w), isBodyContactRecyclingEnabled(w, body));
```
**Out[6]=**
```text
0 true
0 false
```

`snapshot` captures the exclusions and `restore` puts them back, so the answer follows the restored state.

**In[7]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
const saved = snapshot(w);
setBodyContactRecycling(w, body, true);
const before = isBodyContactRecyclingEnabled(w, body);
restore(w, saved);
const after = isBodyContactRecyclingEnabled(w, body);
assert.deepEqual([before, after], [true, false]);
console.log(before);
console.log(after);
```
**Out[7]=**
```text
true
false
```

### Possible Issues

The companion setter validates its flag: anything other than `true` or `false` raises a `TypeError` and changes nothing.

**In[8]:=**
```ts
const w = createWorld({ dims: 2 });
const body = addBody(w, { type: 'dynamic' });
let text = 'no error';
try {
  setBodyContactRecycling(w, body, 1);
} catch (e) {
  text = e.name + ': ' + e.message;
}
assert.equal(text, 'TypeError: expected a boolean recycling flag');
assert.equal(isBodyContactRecyclingEnabled(w, body), true);
console.log(text);
console.log(isBodyContactRecyclingEnabled(w, body));
```
**Out[8]=**
```text
TypeError: expected a boolean recycling flag
true
```

The handle of a removed body is stale, so the call throws a `RangeError`. A body added into the freed slot gets a new handle and starts enabled.

**In[9]:=**
```ts
const w = createWorld({ dims: 3 });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
removeBody(w, body);
let text = 'no error';
try {
  isBodyContactRecyclingEnabled(w, body);
} catch (e) {
  text = e.name + ': ' + e.message;
}
assert.equal(text, 'RangeError: body handle 0 is not a live body in this world');
console.log(text);
const replacement = addBody(w, { type: 'dynamic' });
assert.notEqual(replacement, body);
assert.equal(isBodyContactRecyclingEnabled(w, replacement), true);
console.log(isBodyContactRecyclingEnabled(w, replacement));
```
**Out[9]=**
```text
RangeError: body handle 0 is not a live body in this world
true
```

A handle from another world is not always rejected. The first body of every new world has the same handle number, so a call with the wrong world reports on the unrelated body there.

**In[10]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const bodyOfA = addBody(a, { type: 'dynamic' });
const bodyOfB = addBody(b, { type: 'dynamic' });
assert.equal(bodyOfA, bodyOfB);
setBodyContactRecycling(a, bodyOfA, false);
const intended = isBodyContactRecyclingEnabled(a, bodyOfA);
const wrongWorld = isBodyContactRecyclingEnabled(b, bodyOfA);
assert.deepEqual([intended, wrongWorld], [false, true]);
console.log(intended, wrongWorld);
```
**Out[10]=**
```text
false true
```

## See Also

See [`setBodyContactRecycling`](setBodyContactRecycling.md) to change the permission that this function reads, and [`getContactRecycleDistance`](getContactRecycleDistance.md) with [`setContactRecycleDistance`](setContactRecycleDistance.md) for the independent world-wide threshold.

[`setBodyContactRecycling`](setBodyContactRecycling.md) · [`getContactRecycleDistance`](getContactRecycleDistance.md) · [`setContactRecycleDistance`](setContactRecycleDistance.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/recycle.ts#L65`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/recycle.ts#L65)

<!-- END GENERATED -->
