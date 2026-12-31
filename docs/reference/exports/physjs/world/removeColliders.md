[PhysJS Reference](../../index.md) / [World](index.md) / removeColliders

# removeColliders

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:773`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L773)

**Usage**

```ts
removeColliders(world, handles)
```

`removeColliders(world, handles)` detaches every named collider in one atomic pass: it validates all handles, re-aggregates the mass of each affected body against the remainder, and only then deletes the records and retires the stale contact caches.

## Import

```ts
import { removeColliders } from '@danielsimonjr/physjs';
```

## Details

- `handles` is an array of `ColliderHandle`s; duplicates collapse into one removal, an empty array does nothing, and handles may belong to different bodies - each affected body is checked and then updated within the single call.
- Validation runs for the whole batch before anything changes. Each handle must be live: a stale, already-removed, or foreign-world handle throws `RangeError: collider handle <N> is not live in this world`. A collider packed by a voxel grid throws `RangeError: edit the parent voxel grid instead of its packed collider`, and a chain segment throws `RangeError: remove the parent chain instead of its segment`; both must be removed through their owners.
- For each body that loses a mass-bearing part (`contributesMass` not `false`), the remaining parts plus any `additionalMass` are re-summed. The remainder must keep the compound centre of mass on the body origin (relative tolerance 1e-12) and, in a 3-D world, the principal inertia axes; otherwise the call throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false` (masses in kg; densities in kg/m^2 in a 2-D world, kg/m^3 in a 3-D world).
- Removal of the last mass-bearing part restores the body's initial mass and inertia (`Infinity`), exactly as a fresh dynamic body reports until its explicit mass is set.
- Removing a `contributesMass: false` part runs no aggregation, so an unbalanced solid remainder is never re-checked on its account; explicit `addBody` mass and inertia survive a removal of only massless parts. Static and kinematic bodies skip the mass step entirely.
- The commit clears contact impulses for every pair involving a removed collider, drops its box-topology proxies and manifolds, and wakes each removed collider's owning body plus every body of a still-touching pair - a sleeping body resting on the removed support is awake as soon as the call returns.
- Removed handles are retired: `world.colliders.next` never moves back, so `addColliders` mints fresh values and never re-issues a removed handle.
- `removeCollider(world, handle)` is exactly this call with a one-element array; `removeBody` detaches a body's parts through its own internal path; to change geometry while keeping the handle, use `setColliderShapes` instead of remove-then-add.

### TypeScript signatures

```ts
function removeColliders(world: World, handles: readonly ColliderHandle[]): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addColliders, createWorld, getCollider, getLinearVelocity, getMass, isSleeping, removeColliders, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Remove a two-part compound at once: the aggregate is recomputed, the body returns to infinite mass when nothing mass-bearing remains, and the records disappear.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const parts = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [-1, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [1, 0] },
]);
console.log(String(getMass(world, body)));
removeColliders(world, parts);
console.log(String(getMass(world, body)));
console.log(String(getCollider(world, parts[0])));
```
**Out[1]=**
```text
8
Infinity
undefined
```

A partial removal re-aggregates the body mass over the surviving parts; the kept record keeps its own mass.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const [a, b] = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 2 },
]);
console.log(String(getMass(world, body)));
removeColliders(world, [a]);
console.log(String(getMass(world, body)));
console.log(String(getCollider(world, b).mass));
```
**Out[2]=**
```text
12
8
8
```

### Scope

An empty array is a no-op and duplicate handles collapse into one removal; each removal still re-aggregates the remainder.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const [a, b] = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 2 },
]);
removeColliders(world, []);
console.log(String(getMass(world, body)));
removeColliders(world, [a, a]);
console.log(String(getMass(world, body)));
```
**Out[3]=**
```text
12
8
```

One call can span bodies: a massless part on a dynamic body and a solid part on a static body both go, and the dynamic body's explicit mass is untouched.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const left = addBody(world, { type: 'dynamic', mass: 3, inertia: [1] });
const right = addBody(world, { type: 'static' });
const ha = addCollider(world, left, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, contributesMass: false });
const hb = addCollider(world, right, { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1 });
removeColliders(world, [ha, hb]);
console.log([String(getMass(world, left)), String(getCollider(world, ha) ?? 'gone'), String(getCollider(world, hb) ?? 'gone')].join(' '));
```
**Out[4]=**
```text
3 gone gone
```

### Properties and Relations

`removeCollider` is the one-part form; a removed handle value is never re-issued because the world's collider counter only advances.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const a = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
const b = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeColliders(world, [a]);
const c = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log(JSON.stringify([a, b, c]));
```
**Out[5]=**
```text
[1,2,3]
```

Removing the support wakes the sleeper resting on it: the touching-pair dependents are woken during the commit, so the ball reads awake immediately after the call and the next step shows it falling.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const ground = addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'sphere', radius: 1 }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0, 2, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 1 }, density: 1 });
for (let i = 0; i < 180; i++) step(world, 1 / 60);
console.log(String(isSleeping(world, ball)));
removeColliders(world, [ground]);
step(world, 1 / 60);
console.log([String(isSleeping(world, ball)), String(getLinearVelocity(world, ball)[1] < 0)].join(' '));
```
**Out[6]=**
```text
true
false true
```

### Possible Issues

A remainder that unbalances the body is rejected before any mutation - the mass and the records are unchanged, and the balanced full removal then succeeds.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const [a, b] = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [-2, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 1] }, density: 1, offset: [2, 0] },
]);
console.log(String(getMass(world, body)));
try {
  removeColliders(world, [a]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(String(getMass(world, body)) + ' ' + String(getCollider(world, a) !== undefined));
removeColliders(world, [a, b]);
console.log(String(getMass(world, body)));
```
**Out[7]=**
```text
8
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
8 true
Infinity
```

Removal is not idempotent: a second call with the same handle, and a call with a never-minted value, both reject as not live.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const h = addCollider(world, ground, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeColliders(world, [h]);
for (const attempt of [h, 5]) {
  try {
    removeColliders(world, [attempt]);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
```
**Out[8]=**
```text
RangeError: collider handle 1 is not live in this world
RangeError: collider handle 5 is not live in this world
```

## See Also

See [`removeCollider`](removeCollider.md) for the one-part form, [`addColliders`](addColliders.md) for the matching atomic attach, [`getCollider`](getCollider.md) for reading a record back, and [`getMass`](getMass.md) for the aggregated body mass.

[`removeCollider`](removeCollider.md) · [`addColliders`](addColliders.md) · [`getCollider`](getCollider.md) · [`getMass`](getMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L773`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L773)

<!-- END GENERATED -->
