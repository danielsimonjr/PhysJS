[PhysJS Reference](../../index.md) / [World](index.md) / snapshot

# snapshot

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:263`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/snapshot.ts#L263)

**Usage**

```ts
snapshot(world)
```

`snapshot(world)` returns the complete state of `world` as a new `ArrayBuffer`. `restore` puts a world back into this state.

## Import

```ts
import { snapshot } from '@danielsimonjr/physjs';
```

## Details

- The data contains every field of the world: bodies, colliders, joints, solver state, queued events, time and step count.
- Numbers are stored as float64 values and typed arrays are stored byte for byte. No precision is lost.
- The solver keeps contact impulses between steps. They are part of the data, so a restored world continues exactly as the original world did.
- A header records the format number, the names of the body fields, the dimension and the integrator. `restore` throws a `RangeError` when one of them is different in the target world.
- The call does not change the world. Two calls without a change between them give equal bytes.
- A handle that was live at the time of the snapshot is valid after a restore, because the slots, the generations and the handle counters are part of the data. Do not use a handle that was made after the snapshot. A later object can get the same value.
- Step hooks and application data outside the world are not part of the data. Supply the hooks again at each step.
- The size depends on the body capacity of the world and not only on the number of live bodies, because complete columns are stored.
- A world that holds a function, a `bigint`, a symbol or `null` throws a `TypeError`.

### TypeScript signatures

```ts
function snapshot(world: World): ArrayBuffer
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, bodyCount, checksum, createWorld, drainEvents, getPosition, hasBody, restore, sleepBody, snapshot, step, wakeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Save a falling body, do 3 more steps, and go back. The time returns to 0.1 s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.1);
const saved = snapshot(world);
const y = getPosition(world, body)[1];
for (let i = 0; i < 3; i++) step(world, 0.1);
restore(world, saved);
assert.equal(world.time, 0.1);
assert.equal(getPosition(world, body)[1], y);
console.log(world.time);
```
**Out[1]=**
```text
0.1
```

### Scope

The buffer can be restored into a different world with the same dimension and integrator. The copy has 1 body.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic', mass: 2, position: [1, 2, 3] });
const copy = createWorld({ dims: 3 });
restore(copy, snapshot(world));
const position = getPosition(copy, body);
assert.deepEqual(position, [1, 2, 3]);
assert.equal(bodyCount(copy), 1);
console.log(position);
```
**Out[2]=**
```text
[1,2,3]
```

### Properties and Relations

A replay from a snapshot is exact. After 20 steps the checksum is the same in both runs.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static', position: [0, -1] });
addCollider(world, floor, { shape: { type: 'rectangle', halfExtents: [5, 1] }, density: 1 });
const box = addBody(world, { type: 'dynamic', position: [0, 0.6], linearVelocity: [1, 0] });
addCollider(world, box, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
const run = () => {
  for (let i = 0; i < 20; i++) step(world, 1 / 60);
  return checksum(world);
};
for (let i = 0; i < 10; i++) step(world, 1 / 60);
const saved = snapshot(world);
const first = run();
restore(world, saved);
const equal = run() === first;
assert.equal(equal, true);
console.log(equal);
```
**Out[3]=**
```text
true
```

A world with a capacity of 64 bodies gives a larger buffer than a world with a capacity of 8, although both are empty.

**In[4]:=**
```ts
const small = snapshot(createWorld({ dims: 2, initialBodyCapacity: 8 }));
const large = snapshot(createWorld({ dims: 2, initialBodyCapacity: 64 }));
const larger = large.byteLength > small.byteLength;
assert.equal(larger, true);
console.log(larger);
```
**Out[4]=**
```text
true
```

### Possible Issues

Queued events are part of the state. An event that was read after the snapshot comes back after the restore, so 1 event is read 2 times.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
drainEvents(world);
wakeBody(world, body);
const saved = snapshot(world);
const first = drainEvents(world).map((e) => e.type);
restore(world, saved);
const second = drainEvents(world).map((e) => e.type);
assert.deepEqual([first, second], [['wake'], ['wake']]);
console.log(first, second);
```
**Out[5]=**
```text
["wake"] ["wake"]
```

A snapshot of a 2-D world does not fit a 3-D world. `restore` throws a `RangeError`.

**In[6]:=**
```ts
const saved = snapshot(createWorld({ dims: 2 }));
const target = createWorld({ dims: 3 });
let message = '';
try {
  restore(target, saved);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: snapshot dims is 2; this world needs 3');
console.log(message);
```
**Out[6]=**
```text
RangeError: snapshot dims is 2; this world needs 3
```

A handle that was made after the snapshot is not valid after the restore. The next body gets the same value.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const saved = snapshot(world);
const late = addBody(world, { type: 'static' });
restore(world, saved);
const live = hasBody(world, late);
const reused = addBody(world, { type: 'dynamic', mass: 1 }) === late;
assert.deepEqual([live, reused], [false, true]);
console.log(live, reused);
```
**Out[7]=**
```text
false true
```

## See Also

See [`restore`](restore.md) for the reverse operation, [`checksum`](checksum.md) for a short value of the same bytes, [`createWorld`](createWorld.md), [`drainEvents`](drainEvents.md), and [`step`](step.md).

[`restore`](restore.md) · [`checksum`](checksum.md) · [`createWorld`](createWorld.md) · [`drainEvents`](drainEvents.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/snapshot.ts#L263`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/snapshot.ts#L263)

<!-- END GENERATED -->
