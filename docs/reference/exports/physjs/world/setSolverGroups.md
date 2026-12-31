[PhysJS Reference](../../index.md) / [World](index.md) / setSolverGroups

# setSolverGroups

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:929`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L929)

**Usage**

```ts
setSolverGroups(world, handle, value)
```

`setSolverGroups(world, handle, value)` replaces the `solverGroups` masks of one live collider with the validated `{ membership, filter }` record in `value`, choosing which other colliders it may exchange impulses with: contacts, events and queries are unaffected, but a pair whose solver groups do not match receives no impulses.

## Import

```ts
import { setSolverGroups } from '@danielsimonjr/physjs';
```

## Details

- `value` is an `InteractionGroups` record with two unsigned 32-bit integer masks, `membership` and `filter`. The call validates the record and stores a fresh `{ membership, filter }` object on the collider record.
- Solver groups are the impulse gate. A contacting pair is solved only when `(A.membership & B.filter) !== 0` and `(B.membership & A.filter) !== 0` (`groupsMatch`); a pair filtered out gets no impulses and no position correction, so each body keeps its own velocity and trajectory through the overlap.
- A collider with no recorded `solverGroups` reads back as `undefined` and evaluates as membership `0xffffffff` and filter `0xffffffff`, so every detected pair is solved. `{ membership: 0, filter: 0 }` filters the collider out of every pair, as does any filter of 0.
- Contact detection, events and queries use `collisionGroups` only: `contactBegin` and `contactEnd` still emit for a solver-filtered pair, and `findContacts` still reports it. The two fields are independent gates stored on the same record.
- The edit wakes the collider's body and the bodies of pairs touching it so their support re-solves, and it clears the warm-start contact impulses of every pair involving the handle so those pairs restart cold at the next step. Box interop proxies are not dropped (a `setCollisionGroups` edit drops them), because detection is unchanged.
- Every call builds a fresh record, so even an identical-value edit clears the collider's warm-start impulses; unlike the pair-mask setters, there is no no-op comparison.
- Validation is ordered and atomic: object check (`TypeError: solverGroups must be an object; got <value>`), unknown keys (`TypeError: solverGroups has no field "<key>"; known fields: membership, filter`), then both masks as integers in [0, 4294967295] (`RangeError: solverGroups masks must be unsigned 32-bit integers`), with `membership` checked before `filter`. A rejected record leaves the collider unchanged.
- The handle must name a live collider: a stale, removed, foreign or body handle throws `RangeError: collider handle <n> is not live in this world`, and a collider packed inside a voxel grid throws `RangeError: edit the parent voxel grid instead of its packed collider`.
- `addCollider` can author `solverGroups` at creation with the same record; `setCollisionGroups` stores the same shape on the detection gate. Chains and voxel grids carry their own copies of the field on their segments and cells.

### TypeScript signatures

```ts
function setSolverGroups(world: World, handle: ColliderHandle, value: InteractionGroups): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, drainEvents, findContacts, getCollider, getLinearVelocity, getPosition, removeCollider, setSolverGroups, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Filter the wall out of the solver before first contact: the overlap is still detected, but the ball passes through without losing velocity.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0], linearVelocity: [-1, 0] });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setSolverGroups(world, wall, { membership: 1, filter: 0 });
step(world, 0.01);
console.log(drainEvents(world).map((e) => e.type).join(','));
console.log(Math.round(getPosition(world, body)[0] * 100) / 100);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
contactBegin
1.49
[-1,0]
```

Toggle the solver gate on a solved pair: with default groups the contact is solved and cached, and after filtering the cached contact drops to zero while the pair is still detected.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0], linearVelocity: [-1, 0] });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
step(world, 0.01);
const solved = world.solver.cache.size;
setSolverGroups(world, wall, { membership: 1, filter: 0 });
step(world, 0.01);
console.log(JSON.stringify([solved, world.solver.cache.size, findContacts(world).length]));
```
**Out[2]=**
```text
[1,0,1]
```

### Scope

Both directions of `groupsMatch` must pass: membership matched on its own, then filter matched on its own, each still leaves the pair unsolved.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setSolverGroups(world, wall, { membership: 2, filter: 2 });
setSolverGroups(world, ball, { membership: 1, filter: 1 });
step(world, 0.01);
console.log(world.solver.cache.size);
setSolverGroups(world, ball, { membership: 2, filter: 1 });
step(world, 0.01);
console.log(world.solver.cache.size);
setSolverGroups(world, ball, { membership: 2, filter: 2 });
step(world, 0.01);
console.log(world.solver.cache.size);
```
**Out[3]=**
```text
0
0
1
```

The stored record is readable through `getCollider`, and every call stores a fresh object: two identical-value edits produce records that compare equal by value but not by identity.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log(String(getCollider(world, wall).solverGroups));
setSolverGroups(world, wall, { membership: 1, filter: 0 });
const first = getCollider(world, wall).solverGroups;
setSolverGroups(world, wall, { membership: 1, filter: 0 });
const second = getCollider(world, wall).solverGroups;
console.log(JSON.stringify([first, second, first === second]));
```
**Out[4]=**
```text
undefined
[{"membership":1,"filter":0},{"membership":1,"filter":0},false]
```

### Properties and Relations

`setSolverGroups` gates impulses on an already-detected pair: `findContacts` keeps reporting the pair both blocked and solved, while the solver cache flips.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const body = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const ball = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
setSolverGroups(world, ball, { membership: 0, filter: 0 });
step(world, 0.01);
console.log(JSON.stringify([findContacts(world).length, world.solver.cache.size]));
setSolverGroups(world, ball, { membership: 1, filter: 1 });
step(world, 0.01);
console.log(JSON.stringify([findContacts(world).length, world.solver.cache.size]));
```
**Out[5]=**
```text
[1,0]
[1,1]
```

The two gates live on the same record: `solverGroups` is set while `collisionGroups` on the same collider stays untouched.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
setSolverGroups(world, wall, { membership: 1, filter: 0 });
const record = getCollider(world, wall);
console.log(JSON.stringify([record.collisionGroups, record.solverGroups]));
```
**Out[6]=**
```text
[null,{"membership":1,"filter":0}]
```

### Possible Issues

Masks must be unsigned 32-bit integers, checked in membership-then-filter order; unknown keys and non-objects throw before anything is stored.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
const wall = addCollider(world, support, { shape: { type: 'circle', radius: 1 }, density: 1 });
const attempt = (groups) => {
  try {
    setSolverGroups(world, wall, groups);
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
console.log(String(getCollider(world, wall).solverGroups));
```
**Out[7]=**
```text
RangeError: solverGroups masks must be unsigned 32-bit integers
RangeError: solverGroups masks must be unsigned 32-bit integers
RangeError: solverGroups masks must be unsigned 32-bit integers
RangeError: solverGroups masks must be unsigned 32-bit integers
TypeError: solverGroups has no field "group"; known fields: membership, filter
TypeError: solverGroups must be an object; got undefined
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
  setSolverGroups(world, ball, { membership: 1, filter: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  setSolverGroups(world, body, { membership: 1, filter: 1 });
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

See [`setCollisionGroups`](setCollisionGroups.md) for the detection gate that these impulse masks leave untouched, [`addCollider`](addCollider.md) to author both masks at creation, [`getCollider`](getCollider.md) to read the stored record back, [`setSensor`](setSensor.md) for the contact-to-sensor switch, and [`findContacts`](findContacts.md) to verify that a solver-filtered pair is still detected.

[`setCollisionGroups`](setCollisionGroups.md) · [`addCollider`](addCollider.md) · [`getCollider`](getCollider.md) · [`setSensor`](setSensor.md) · [`findContacts`](../collision/findContacts.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L929`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L929)

<!-- END GENERATED -->
