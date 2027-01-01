[PhysJS Reference](../../index.md) / [World](index.md) / checksum

# checksum

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:335`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/snapshot.ts#L335)

**Usage**

```ts
checksum(world)
```

`checksum(world)` returns a 32-bit FNV-1a hash of the physical state of `world`, as a string of 8 hexadecimal digits.

## Import

```ts
import { checksum } from '@danielsimonjr/physjs';
```

## Details

- The hash covers the bodies, colliders, joints, solver state, queued events, time and step count. The encoding is the same as in `snapshot`, but the hash does not include the `userData` of the host.
- Two worlds with the same physical state have the same checksum, also when their `userData` is different. Use the value to test that a replay is exact.
- The hash starts at `0x811c9dc5`. For each byte it does an exclusive or, and then a multiplication by `0x01000193` modulo 2^32. The digits are lower case, with zeros added on the left.
- The call does not change the world.
- A value of 32 bits can be equal for different worlds. The hash is not a cryptographic hash. Compare the snapshots when the test must be exact. Snapshots include `userData`, so they can be different when the physical states are equal.
- The value depends on all stored physical state. The event queue, the body capacity and the order of the insertions have an effect, although the poses are equal.
- Equal checksums on two different JavaScript engines are not verified. For bit-identical results across engines, the source refers to MathTS #380.
- The function encodes the complete physical state at each call. The work grows with the size of that state.

### TypeScript signatures

```ts
function checksum(world: World): string
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, checksum, createWorld, drainEvents, restore, sleepBody, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

The checksum has 8 hexadecimal digits, and a step changes it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
addBody(world, { type: 'dynamic', mass: 1 });
const before = checksum(world);
step(world, 1 / 60);
const after = checksum(world);
assert.match(before, /^[0-9a-f]{8}$/);
assert.equal(before.length, 8);
assert.notEqual(after, before);
console.log(before.length, after !== before);
```
**Out[1]=**
```text
8 true
```

### Scope

Two worlds that get the same calls have the same checksum after 30 steps.

**In[2]:=**
```ts
const run = () => {
  const world = createWorld({ dims: 3 });
  const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
  addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', position: [0, 0.6, 0] });
  addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
  for (let i = 0; i < 30; i++) step(world, 1 / 60);
  return checksum(world);
};
const equal = run() === run();
assert.equal(equal, true);
console.log(equal);
```
**Out[2]=**
```text
true
```

### Properties and Relations

For a world without `userData`, the checksum is the FNV-1a hash of the snapshot bytes. A direct calculation gives the same 8 digits.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
addBody(world, { type: 'dynamic', mass: 1, position: [1, 2] });
let hash = 0x811c9dc5;
for (const byte of new Uint8Array(snapshot(world))) hash = Math.imul(hash ^ byte, 0x01000193);
const expected = (hash >>> 0).toString(16).padStart(8, '0');
const equal = checksum(world) === expected;
assert.equal(expected.length, 8);
assert.equal(equal, true);
console.log(equal);
```
**Out[3]=**
```text
true
```

The `userData` has no effect on the checksum. Three worlds that differ only in the `userData` of a body have 1 checksum, but 3 different snapshots.

**In[4]:=**
```ts
const make = (userData) => {
  const world = createWorld({ dims: 2 });
  addBody(world, { type: 'dynamic', mass: 1, userData });
  return world;
};
const worlds = [make(undefined), make({ hp: 10 }), make({ hp: 20 })];
const checksums = new Set(worlds.map((world) => checksum(world))).size;
const snapshots = new Set(worlds.map((world) => new Uint8Array(snapshot(world)).join(','))).size;
assert.equal(checksums, 1);
assert.equal(snapshots, 3);
console.log(checksums, snapshots);
```
**Out[4]=**
```text
1 3
```

`restore` brings the old checksum back.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
addBody(world, { type: 'dynamic', mass: 1 });
const saved = snapshot(world);
const before = checksum(world);
step(world, 0.1);
restore(world, saved);
const equal = checksum(world) === before;
assert.equal(equal, true);
console.log(equal);
```
**Out[5]=**
```text
true
```

### Possible Issues

The event queue is part of the state. A read of the events changes the checksum, although no body moves.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const before = checksum(world);
const events = drainEvents(world);
const changed = checksum(world) !== before;
assert.equal(events.length, 1);
assert.equal(changed, true);
console.log(changed);
```
**Out[6]=**
```text
true
```

The body capacity is part of the state. Two empty worlds with the capacities 8 and 64 have different checksums.

**In[7]:=**
```ts
const small = checksum(createWorld({ dims: 2, initialBodyCapacity: 8 }));
const large = checksum(createWorld({ dims: 2, initialBodyCapacity: 64 }));
const equal = small === large;
assert.equal(equal, false);
console.log(equal);
```
**Out[7]=**
```text
false
```

## See Also

See [`snapshot`](snapshot.md) for the complete bytes, which include `userData`, [`restore`](restore.md), [`step`](step.md), [`drainEvents`](drainEvents.md), and [`createParallelStepper`](createParallelStepper.md).

[`snapshot`](snapshot.md) · [`restore`](restore.md) · [`step`](step.md) · [`drainEvents`](drainEvents.md) · [`createParallelStepper`](createParallelStepper.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/snapshot.ts#L335`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/snapshot.ts#L335)

<!-- END GENERATED -->
