[PhysJS Reference](../../index.md) / [World](index.md) / snapshot

# snapshot

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:263`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/snapshot.ts#L263)

**Usage**

```ts
snapshot(world)
```

`snapshot(world)` encodes the complete current state of `world` into a byte buffer and returns it as an independently owned `ArrayBuffer`.

## Import

```ts
import { snapshot } from '@danielsimonjr/physjs';
```

## Details

- The bytes hold one header record followed by the whole world record (`{ ...world }`): the header stores `magic: 'PHYSJS-SNAPSHOT'`, `format: SNAPSHOT_FORMAT`, `fields` (the `BODY_FIELDS` column names joined with commas), `dims` and `integrator`; the world record stores `time` (s), `steps`, gravity (m/s^2), bodies, colliders, joints, solver options and caches, axis locks, queued kinematic targets and the undrained event queue. `restore` and `checksum` are the supported consumers.
- The codec writes numbers as exact little-endian float64 bits (so `-0` and `Infinity` survive round trips), strings as UTF-8 with a direct ASCII fast path, and typed arrays verbatim. Arrays, maps and plain objects are written and read back in insertion order. Supported value kinds are `undefined`, `number`, `string`, `boolean`, `array`, `object`, `Map`, `Float64Array`, `Uint32Array` and `Uint8Array`; any other value raises `TypeError: snapshot cannot store a <typeof>`. World records built through the normal API contain none of these.
- The encoding is deterministic: object and map entries are written in insertion order, so two worlds built by the same sequence of calls against the same options serialize to byte-identical buffers and give equal `checksum` digests. Bit-identical bytes across different JavaScript engines are not guaranteed.
- The writer buffer starts at 4 KiB plus one column block per alive body and doubles on demand, and `result()` slices the exact encoded length, so `byteLength` is the real encoded size: it grows with body, collider, joint and solver records rather than a fixed stride. Every call re-encodes the whole world from scratch; take one snapshot and reuse the buffer instead of calling it per frame.
- The returned buffer is a standalone copy with no reference to `world`: later steps, edits and removals never change saved bytes, and one snapshot can restore into many worlds any number of times, as an `ArrayBuffer` or as a `Uint8Array` view over the same bytes at any offset.
- State outside the world is not in the bytes: a sensor manager needs `snapshotSensors` with `restoreSensors`, and a loaded scenario with its controllers needs `snapshotScenario` with `restoreScenario`.

### TypeScript signatures

```ts
function snapshot(world: World): ArrayBuffer
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, drainEvents, getPosition, restore, sleepBody, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

The result is an `ArrayBuffer` with the encoded world bytes.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const saved = snapshot(world);
console.log(saved instanceof ArrayBuffer, saved.byteLength > 0);
```
**Out[1]=**
```text
true true
```

Save a world, advance it, and return to the saved positions, time and step count.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, 5] });
const saved = snapshot(world);
step(world, 0.5);
console.log(JSON.stringify([getPosition(world, ball), world.time]));
restore(world, saved);
console.log(JSON.stringify(getPosition(world, ball)));
```
**Out[2]=**
```text
[[0,2.5],0.5]
[0,5]
```

### Scope

The encoding is deterministic: two worlds built by the same call sequence serialize to bytes with the same checksum.

**In[3]:=**
```ts
const build = () => {
  const world = createWorld({ dims: 3 });
  const body = addBody(world, { type: 'dynamic', mass: 2, linearVelocity: [1, 2, 3] });
  addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
  step(world, 1 / 60);
  return world;
};
console.log(checksum(build()) === checksum(build()));
```
**Out[3]=**
```text
true
```

The encoded size covers the whole world record, so colliders enlarge the byte length, not just body motion.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const bare = snapshot(world).byteLength;
const body = addBody(world, { type: 'dynamic', mass: 1 });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const after = snapshot(world).byteLength;
console.log([bare > 0, after > bare]);
```
**Out[4]=**
```text
[true,true]
```

The bytes begin with the header record, which opens with the `PHYSJS-SNAPSHOT` magic string.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const head = new TextDecoder().decode(new Uint8Array(snapshot(world)).subarray(0, 64));
console.log(head.includes('PHYSJS-SNAPSHOT'));
```
**Out[5]=**
```text
true
```

### Properties and Relations

`checksum(world)` is the 32-bit FNV-1a digest of exactly the bytes that `snapshot(world)` returns.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
addBody(world, { type: 'static', position: [1, 2] });
const bytes = new Uint8Array(snapshot(world));
let hash = 0x811c9dc5;
for (const byte of bytes) hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
console.log(checksum(world) === hash.toString(16).padStart(8, '0'));
```
**Out[6]=**
```text
true
```

A restored world re-serializes to the same bytes: snapshot, step, restore, and the snapshot taken now is byte-identical to the saved one.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
const saved = snapshot(world);
step(world, 0.01);
restore(world, saved);
const before = new Uint8Array(saved);
const after = new Uint8Array(snapshot(world));
console.log(before.length === after.length && before.every((b, i) => b === after[i]));
```
**Out[7]=**
```text
true
```

### Possible Issues

A snapshot is a frozen copy: steps taken after it pass silently, and `restore` goes back to the saved instant, discarding the intervening motion.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, 10] });
const saved = snapshot(world);
for (let i = 0; i < 10; i++) step(world, 1 / 60);
restore(world, saved);
console.log(JSON.stringify([getPosition(world, ball), world.time]));
```
**Out[8]=**
```text
[[0,10],0]
```

The undrained event queue is part of the saved bytes, so events drained after the snapshot are queued again by a later `restore`.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'dynamic', mass: 1 });
sleepBody(world, body);
const saved = snapshot(world);
console.log(JSON.stringify(drainEvents(world).map((event) => event.type)));
restore(world, saved);
console.log(JSON.stringify(drainEvents(world).map((event) => event.type)));
```
**Out[9]=**
```text
["sleep"]
["sleep"]
```

The saved bytes are bound to the header of the world that took them; a snapshot of another dimension does not restore and throws a `RangeError`.

**In[10]:=**
```ts
const flat = createWorld({ dims: 2 });
const space = createWorld({ dims: 3 });
try {
  restore(space, snapshot(flat));
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[10]=**
```text
RangeError: snapshot dims is 2; this world needs 3
```

## See Also

See [`restore`](restore.md) for putting the saved state back and the `RangeError` it can raise, [`checksum`](checksum.md) for the FNV-1a digest over these bytes, and [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) for the format version recorded in the header.

[`restore`](restore.md) · [`checksum`](checksum.md) · [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) · [`createWorld`](createWorld.md) · [`step`](step.md) · [`restoreScenario`](../scenarios/restoreScenario.md) · [`restoreSensors`](../acquisition/restoreSensors.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/snapshot.ts#L263`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/snapshot.ts#L263)

<!-- END GENERATED -->
