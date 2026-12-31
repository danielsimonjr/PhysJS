[PhysJS Reference](../../index.md) / [Collision](index.md) / setBodyContactRecycling

# setBodyContactRecycling

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/recycle.ts:41`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/recycle.ts#L41)

**Usage**

```ts
setBodyContactRecycling(world, body, enabled)
```

`setBodyContactRecycling(world, body, enabled)` grants or withdraws per-body permission to reuse cached contact manifolds between steps; `enabled: false` also discards every cached contact witness of that body at once.

## Import

```ts
import { setBodyContactRecycling } from '@danielsimonjr/physjs';
```

## Details

- Validation runs before any state change: `requireSlot` first, so a removed, stale or foreign body handle raises `RangeError: body handle <h> is stale or not from this world`; then the flag is checked with `typeof`, raising `TypeError: expected a boolean recycling flag` for anything other than `true` or `false`.
- `enabled: true` removes `body` from the solver's per-body exclusion map `world.solver.freshContacts` (`?.delete`, so it is a no-op when the map or the entry is absent) and leaves every cached manifold untouched.
- `enabled: false` creates `world.solver.freshContacts` lazily, stores `body -> true`, and immediately deletes every cached manifold in `world.solver.manifolds` whose `bodyA` or `bodyB` is `body`. The cached witnesses are gone, so re-enabling does not instantly restore reuse; detection rebuilds the cache.
- The permission is read at the next contact detection, not at the call: every candidate pair with the excluded body on either side is tested fresh (`recycledManifolds: 0` in the step profile). Contacts are still computed, solved and reported for that pair, and events are unchanged; only the fresh manifold is withheld from `world.solver.manifolds`, so the pair stays uncached while the opt-out stands.
- Re-enabling therefore costs one detection step: the first step after `enabled: true` recomputes and stores fresh witnesses (`recycledManifolds: 0`), and the next step with unchanged poses recycles again (`recycledManifolds: 1`). A body switched on and off between two steps behaves as freshly excluded.
- The per-body layer is independent of the world-wide threshold from `setContactRecycleDistance` / `getContactRecycleDistance`: exclusion works with the threshold on or off, and the answer read back does not follow the threshold either.
- The state is durable: no step clears the entry. It is removed only by `setBodyContactRecycling(world, body, true)` or by `removeBody`, which deletes the entry with the body; a body re-added into the freed slot starts enabled.
- The exported form always discards cached witnesses. The retained recording variant `changeBodyRecycling(world, body, enabled, true)` (not exported from the top-level index) stores only the opt-out and leaves `world.solver.manifolds` untouched.
- No units and no physics parameters are involved: the third argument is a plain boolean permission, orthogonal to the metres-denominated `contactRecycleDistance` threshold that governs how far a cached manifold may be transported.

### TypeScript signatures

```ts
function setBodyContactRecycling(world: World, body: BodyHandle, enabled: boolean): void
```

## Examples

Additional imports for these examples

```ts
import { createWorld, addBody, addCollider, step, drainEvents, snapshot, restore, removeBody, setBodyContactRecycling, isBodyContactRecyclingEnabled, setContactRecycleDistance, getContactRecycleDistance } from '@danielsimonjr/physjs';
```

### Basic Examples

The opt-out deletes the body's cached witnesses at once, keeps detection fresh while it stands, and re-enabling rebuilds the cache one step later.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0], solver: { contactRecycleDistance: 0.0035, sleeping: false } });
const a = addBody(w, { type: 'dynamic' });
addCollider(w, a, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const b = addBody(w, { type: 'dynamic', position: [1, 0] });
addCollider(w, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const counts = [];
const tick = () => step(w, 0.01, { profile: (p) => counts.push(String(p.recycledManifolds)) });
tick();
tick();
setBodyContactRecycling(w, b, false);
console.log(w.solver.manifolds.size);
tick();
tick();
setBodyContactRecycling(w, b, true);
tick();
tick();
console.log(counts.join(' '));
```
**Out[1]=**
```text
0
0 1 0 0 0 1
```

Two independent contact pairs: only the pair touched by the opted-out body goes back to fresh detection; the untouched pair keeps recycling.

**In[2]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0], solver: { contactRecycleDistance: 0.0035, sleeping: false } });
const make = (x) => {
  const body = addBody(w, { type: 'dynamic', position: [x, 0] });
  addCollider(w, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  return body;
};
const a = make(0);
const b = make(1);
const c = make(4);
const d = make(5);
step(w, 0.01);
step(w, 0.01);
console.log(w.solver.manifolds.size);
setBodyContactRecycling(w, b, false);
step(w, 0.01, { profile: (p) => console.log('recycled', p.recycledManifolds) });
setBodyContactRecycling(w, c, false);
setBodyContactRecycling(w, d, false);
step(w, 0.01, { profile: (p) => console.log('recycled', p.recycledManifolds) });
```
**Out[2]=**
```text
2
recycled 1
recycled 0
```

### Scope

The per-body flag is an independent permission layer next to the world-wide threshold: the threshold can be zero while one body stays excluded and the other enabled.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0], solver: { contactRecycleDistance: 0.0035 } });
const a = addBody(w, { type: 'dynamic' });
const b = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, b, false);
setContactRecycleDistance(w, 0);
console.log(getContactRecycleDistance(w), isBodyContactRecyclingEnabled(w, a), isBodyContactRecyclingEnabled(w, b));
```
**Out[3]=**
```text
0 true false
```

The opt-out changes contact reuse, not contact existence: while a body is excluded its contacts are recomputed and solved every step and no contact events fire, so a persistent contact stays begun.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0], solver: { contactRecycleDistance: 0.0035, sleeping: false } });
const a = addBody(w, { type: 'dynamic' });
addCollider(w, a, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const b = addBody(w, { type: 'dynamic', position: [1, 0] });
addCollider(w, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(w, 0.01);
console.log(drainEvents(w).map((e) => e.type).join(','));
setBodyContactRecycling(w, b, false);
const lines = [];
for (let i = 0; i < 3; i++) {
  step(w, 0.01, { profile: (p) => lines.push('recycled ' + p.recycledManifolds) });
  lines.push('events ' + drainEvents(w).length);
}
console.log(lines.join('\n'));
```
**Out[4]=**
```text
contactBegin
recycled 0
events 0
recycled 0
events 0
recycled 0
events 0
```

### Properties and Relations

The companion reader `isBodyContactRecyclingEnabled` reports the recorded permission: the exclusion survives steps, clears on re-enable, and `removeBody` drops it with the body so a re-added body starts enabled.

**In[5]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'dynamic' });
setBodyContactRecycling(w, body, false);
step(w, 0.01);
step(w, 0.01);
console.log(isBodyContactRecyclingEnabled(w, body));
setBodyContactRecycling(w, body, true);
console.log(isBodyContactRecyclingEnabled(w, body));
removeBody(w, body);
const replacement = addBody(w, { type: 'dynamic' });
console.log(isBodyContactRecyclingEnabled(w, replacement));
```
**Out[5]=**
```text
false
true
true
```

The opt-out is part of the solver state that `snapshot` captures and `restore` puts back, so a restored world carries the same per-body exclusions again.

**In[6]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0], solver: { contactRecycleDistance: 0.0035, sleeping: false } });
const a = addBody(w, { type: 'dynamic' });
addCollider(w, a, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const b = addBody(w, { type: 'dynamic', position: [1, 0] });
addCollider(w, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(w, 0.01);
setBodyContactRecycling(w, b, false);
step(w, 0.01);
const saved = snapshot(w);
setBodyContactRecycling(w, b, true);
console.log(isBodyContactRecyclingEnabled(w, b));
restore(w, saved);
console.log(isBodyContactRecyclingEnabled(w, b));
```
**Out[6]=**
```text
true
false
```

### Possible Issues

Both arguments are validated before any state changes: the flag must be exactly `true` or `false`, and handle liveness is checked first, so a stale handle is reported as a `RangeError` even when the flag argument is also wrong.

**In[7]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(w, { type: 'dynamic' });
try {
  setBodyContactRecycling(w, body, 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
removeBody(w, body);
try {
  setBodyContactRecycling(w, body, false);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
TypeError: expected a boolean recycling flag
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) to read the per-body permission back, and [`setContactRecycleDistance`](setContactRecycleDistance.md) with [`getContactRecycleDistance`](getContactRecycleDistance.md) for the independent world-wide transport threshold that decides how far a cached manifold may move between steps.

[`isBodyContactRecyclingEnabled`](isBodyContactRecyclingEnabled.md) · [`setContactRecycleDistance`](setContactRecycleDistance.md) · [`getContactRecycleDistance`](getContactRecycleDistance.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/recycle.ts#L41`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/recycle.ts#L41)

<!-- END GENERATED -->
