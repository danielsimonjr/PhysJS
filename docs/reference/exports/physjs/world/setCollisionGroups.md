[PhysJS Reference](../../index.md) / [World](index.md) / setCollisionGroups

# setCollisionGroups

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:920`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L920)

**Usage**

```ts
setCollisionGroups(world, handle, value)
```

`setCollisionGroups(world, handle, value)` replaces the `collisionGroups` masks of one live collider with the validated `{ membership, filter }` record in `value`, choosing which other colliders it can form contacts with; a rejected record leaves the collider and the world unchanged.

## Import

```ts
import { setCollisionGroups } from '@danielsimonjr/physjs';
```

## Details

- `value` is an `InteractionGroups` record with two unsigned 32-bit integer masks, `membership` and `filter`. The call validates the record and stores a fresh `{ membership, filter }` object on the collider record.
- Two colliders A and B form contacts only when `(A.membership & B.filter) !== 0` and `(B.membership & A.filter) !== 0` -- both directions must pass (`groupsMatch`). A one-directional match blocks the pair. Mask bits are dimensionless; the high bit `0x80000000` is legal.
- A collider with no recorded `collisionGroups` reads back as `undefined` and evaluates as membership `0xffffffff` and filter `0xffffffff`, so it collides with everything. `{ membership: 0, filter: 0 }` excludes the collider from every pair, as does any filter of 0.
- The new masks gate broad-phase pair generation at once: `findContacts` reflects them before the next `step`. The collider's warm-start contact impulses are cleared on the edit, touching-pair transitions emit on the next step, and Box interop proxies are dropped so they rebuild from the new record when queries run.
- Every call builds a fresh record, so even an identical-value edit clears the collider's warm-start impulses. The pair-mask fields behind `setActiveCollisionTypes` and `setActiveHooks` compare before writing and skip such no-op edits; `setCollisionGroups` does not.
- Bodies resting on or touching the edited collider wake so their support re-solves. Sleeping pairs beyond direct contact are masked too: the broad-phase tree indexes sleeping candidates by `membership` and queries them with the collider's `filter`.
- Validation is ordered and atomic: object check (`TypeError: collisionGroups must be an object; got <value>`), unknown keys (`TypeError: collisionGroups has no field "<key>"; known fields: membership, filter`), then both masks as integers in [0, 4294967295] (`RangeError: collisionGroups masks must be unsigned 32-bit integers`), with `membership` checked before `filter`.
- The handle must name a live collider: a stale, removed, foreign or body handle throws `RangeError: collider handle <n> is not live in this world`, and a collider packed inside a voxel grid throws `RangeError: edit the parent voxel grid instead of its packed collider`.
- `collisionGroups` gate contact detection. `setSolverGroups` stores the same record shape on the separate impulse gate: contacts still form, but solver groups that do not match keep the pair impulse-free. `setActiveCollisionTypes` is an independent gate by body-type pair; the three masks combine.
- Masks also apply inside scene queries: a query filter carries `groups` in the same `InteractionGroups` shape and is tested with the same two-way rule against `collisionGroups`.

### TypeScript signatures

```ts
function setCollisionGroups(world: World, handle: ColliderHandle, value: InteractionGroups): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, findContacts, getCollider, removeCollider, setCollisionGroups, setSolverGroups, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Give two overlapping circles complementary masks, then admit the pair by matching the wall's filter to the ball's membership.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setCollisionGroups(world, wall, { membership: 1, filter: 2 });
setCollisionGroups(world, ball, { membership: 2, filter: 2 });
console.log(JSON.stringify([wall, ball, findContacts(world).length]));
setCollisionGroups(world, ball, { membership: 2, filter: 1 });
console.log(JSON.stringify([wall, ball, findContacts(world).length]));
```
**Out[1]=**
```text
[1,2,0]
[1,2,1]
```

Exclude one collider from every pair with zero masks and release it again.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 0.4, 0] });
addCollider(world, ground, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
console.log(JSON.stringify(findContacts(world).length));
setCollisionGroups(world, ball, { membership: 0, filter: 0 });
console.log(JSON.stringify(findContacts(world).length));
setCollisionGroups(world, ball, { membership: 1, filter: 1 });
console.log(JSON.stringify(findContacts(world).length));
```
**Out[2]=**
```text
1
0
1
```

### Scope

A one-directional match is not enough: the ball accepts the wall in one direction only, and the pair stays blocked until both directions pass.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setCollisionGroups(world, wall, { membership: 4, filter: 1 });
setCollisionGroups(world, ball, { membership: 1, filter: 2 });
console.log(JSON.stringify(findContacts(world).length));
setCollisionGroups(world, ball, { membership: 1, filter: 5 });
console.log(JSON.stringify(findContacts(world).length));
```
**Out[3]=**
```text
0
1
```

A collider edited for the first time switches from the default all-accept masks to the stored record readable through `getCollider`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static' });
const wall = addCollider(world, ground, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log(String(getCollider(world, wall).collisionGroups));
setCollisionGroups(world, wall, { membership: 1, filter: 2 });
console.log(JSON.stringify(getCollider(world, wall).collisionGroups));
```
**Out[4]=**
```text
undefined
{"membership":1,"filter":2}
```

### Properties and Relations

Collision groups gate detection; `setSolverGroups` gates impulses on an already-detected pair while contacts keep forming.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setCollisionGroups(world, wall, { membership: 0x80000000, filter: 2 });
setCollisionGroups(world, ball, { membership: 2, filter: 0x80000000 });
step(world, 0.01);
const before = [findContacts(world).length, world.solver.cache.size];
setSolverGroups(world, wall, { membership: 1, filter: 0 });
step(world, 0.01);
const after = [findContacts(world).length, world.solver.cache.size];
console.log(JSON.stringify([before, after]));
```
**Out[5]=**
```text
[[1,1],[1,0]]
```

The broad phase consumes the masks before narrowphase: a blocked collider contributes no candidate pairs to the step profile.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const counts = [];
step(world, 0.01, { profile: (p) => counts.push(p.candidatePairs) });
setCollisionGroups(world, ball, { membership: 1, filter: 0 });
step(world, 0.01, { profile: (p) => counts.push(p.candidatePairs) });
console.log(JSON.stringify(counts));
```
**Out[6]=**
```text
[1,0]
```

### Possible Issues

Masks must be unsigned 32-bit integers, checked in membership-then-filter order; unknown keys and non-objects throw before anything is stored.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const attempt = (groups) => {
  try {
    setCollisionGroups(world, ball, groups);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt({ membership: -1, filter: 1 });
attempt({ membership: 4294967296, filter: 1 });
attempt({ membership: 1, filter: 1.5 });
attempt({ membership: 1, filter: NaN });
attempt({ membership: 1, group: 3 });
attempt(undefined);
console.log(String(getCollider(world, ball).collisionGroups));
```
**Out[7]=**
```text
RangeError: collisionGroups masks must be unsigned 32-bit integers
RangeError: collisionGroups masks must be unsigned 32-bit integers
RangeError: collisionGroups masks must be unsigned 32-bit integers
RangeError: collisionGroups masks must be unsigned 32-bit integers
TypeError: collisionGroups has no field "group"; known fields: membership, filter
TypeError: collisionGroups must be an object; got undefined
undefined
```

Only live collider handles are accepted: a removed collider and a body handle both throw the not-live error.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeCollider(world, ball);
try {
  setCollisionGroups(world, ball, { membership: 1, filter: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  setCollisionGroups(world, body, { membership: 1, filter: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: collider handle 1 is not live in this world
RangeError: collider handle 0 is not live in this world
```

## See Also

See [`setSolverGroups`](setSolverGroups.md) for the impulse-only masks that leave contact detection on, [`setActiveCollisionTypes`](setActiveCollisionTypes.md) for the independent body-type gate, [`addCollider`](addCollider.md) to author masks at creation, [`getCollider`](getCollider.md) to read the stored record back, and [`findContacts`](findContacts.md) to test the resulting pair set.

[`setSolverGroups`](setSolverGroups.md) · [`setActiveCollisionTypes`](setActiveCollisionTypes.md) · [`addCollider`](addCollider.md) · [`getCollider`](getCollider.md) · [`findContacts`](../collision/findContacts.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L920`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L920)

<!-- END GENERATED -->
