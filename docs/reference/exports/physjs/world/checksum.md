[PhysJS Reference](../../index.md) / [World](index.md) / checksum

# checksum

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:292`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/snapshot.ts#L292)

**Usage**

```ts
checksum(world)
```

`checksum(world)` compresses the world's snapshot bytes into a 32-bit FNV-1a hash and returns it as 8 lowercase hex digits. Equal world states give equal checksums; any stored state change gives a different one.

## Import

```ts
import { checksum } from '@danielsimonjr/physjs';
```

### Other imports

```ts
import { SNAPSHOT_FORMAT, snapshot, restore } from '@danielsimonjr/physjs';
```

## Details

- The hash is 32-bit FNV-1a over the exact bytes of `snapshot(world)`: the offset basis is 0x811c9dc5, each byte is folded with `Math.imul(hash ^ byte, 0x01000193)`, and the unsigned 32-bit result is returned as a zero-padded 8-digit lowercase hex string. The digest of a checksum equals `hash.toString(16).padStart(8, '0')` computed over `new Uint8Array(snapshot(world))`.
- The compressed bytes are the snapshot encoding, not a semantic view: the header (`PHYSJS-SNAPSHOT`, `SNAPSHOT_FORMAT`, the `BODY_FIELDS` layout, `dims`, `integrator`) plus the whole world record, with numbers as exact float64 bits and objects and maps in insertion order. The encoder is deterministic, so two worlds built with the same options serialize to identical bytes and get equal checksums.
- Every field the codec stores participates. Besides body positions and velocities that physics changes, `world.time` and `world.steps` advance on each `step` call, so a world that has stepped at all never matches a fresh one, even with no moving bodies.
- `restore(world, saved)` returns the checksum to the saved value because the restored world serializes to the same bytes. This makes checksum comparisons the cheap way to verify that a step sequence is deterministic or that a failed operation mutated nothing (failed calls roll back their writes).
- A 32-bit hash is not a cryptographic digest: the space is 2^32, so distinct states can collide, and a matching checksum does not prove the world is the expected one. Use `snapshot` bytes plus `restore` validation for untrusted data.
- Each call re-encodes the whole world and hashes it, at the cost of `snapshot` plus one pass over its bytes; the result is a plain string with no reference to the world.

### TypeScript signatures

```ts
function checksum(world: World): string
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, restore, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Checksum an empty world; the result is an 8-digit lowercase hex string.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const sum = checksum(world);
console.log(sum.length, /^[0-9a-f]{8}$/.test(sum));
```
**Out[1]=**
```text
8 true
```

Two fresh worlds built with the same options hash identically; after `step` advances `time` and `steps` they no longer match.

**In[2]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const freshEqual = checksum(a) === checksum(b);
step(b, 0.01);
console.log([freshEqual, checksum(a) === checksum(b)]);
```
**Out[2]=**
```text
[true,false]
```

### Scope

The checksum covers the whole world including colliders, not just body positions.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', position: [1, 0] });
const bare = checksum(world);
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(checksum(world) !== bare);
```
**Out[3]=**
```text
true
```

The checksum is a pure function of the current state: repeated calls agree until the world changes.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
console.log(checksum(world) === checksum(world));
step(world, 0.01);
console.log(world.steps);
```
**Out[4]=**
```text
true
1
```

### Properties and Relations

The checksum is exactly FNV-1a over the snapshot bytes, even after the body store grows.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, initialBodyCapacity: 1 });
for (let i = 0; i < 17; i++) {
  const b = addBody(world, { type: 'dynamic', position: [i * 0.9, 0] });
  addCollider(world, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
step(world, 0.01);
const saved = snapshot(world);
let hash = 0x811c9dc5;
for (const byte of new Uint8Array(saved)) hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
console.log(checksum(world) === hash.toString(16).padStart(8, '0'));
```
**Out[5]=**
```text
true
```

Stepping leaves the saved state, and restore brings the checksum back to it.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 1 });
const saved = snapshot(world);
const savedSum = checksum(world);
step(world, 0.01);
console.log(checksum(world) !== savedSum);
restore(world, saved);
console.log([checksum(world) === savedSum]);
```
**Out[6]=**
```text
true
[true]
```

### Possible Issues

A matching checksum does not certify every part you care about: time and steps count too, so a world that has merely stepped differs from an identical-looking fresh one. Reset both by restoring a saved snapshot.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'static' });
const freshSum = checksum(world);
restore(world, snapshot(world));
step(world, 0.01);
console.log(JSON.stringify([checksum(world) !== freshSum, world.time]));
```
**Out[7]=**
```text
[true,0.01]
```

checksum takes a world, not saved bytes: it cannot report on a snapshot ArrayBuffer until a world holds that state. Compare states by restoring into a second world and comparing checksums.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
addBody(world, { type: 'dynamic', mass: 1, position: [0, 1] });
step(world, 0.01);
const saved = snapshot(world);
const copy = createWorld({ dims: 2, gravity: [0, 0] });
console.log(checksum(copy) === checksum(world));
restore(copy, saved);
console.log(checksum(copy) === checksum(world));
```
**Out[8]=**
```text
false
true
```

## See Also

See [`snapshot`](snapshot.md) for the bytes the hash covers, [`restore`](restore.md) for putting a saved state back, and [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) for the format version that makes checksums comparable.

[`snapshot`](snapshot.md) · [`restore`](restore.md) · [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) · `encodeEnvelope` · `decodeEnvelope`

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/snapshot.ts#L292`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/snapshot.ts#L292)

<!-- END GENERATED -->
