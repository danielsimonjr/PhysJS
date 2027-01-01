[PhysJS Reference](../../index.md) / [World](index.md) / restore

# restore

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:311`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/snapshot.ts#L311)

**Usage**

```ts
restore(world, data)
```

Replace the world's state with the state recorded in a compatible snapshot.

## Import

```ts
import { restore } from '@danielsimonjr/physjs';
```

## Details

- Pass the `ArrayBuffer` from `snapshot` or a `Uint8Array` over its bytes.
- The operation checks snapshot header values against the destination world and rejects unexpected trailing bytes.
- A successful restore replaces the recorded state and resets the world query index.

### TypeScript signatures

```ts
function restore(world: World, data: ArrayBuffer | Uint8Array): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { restore, createWorld, addBody, snapshot, step, getPosition, setPosition } from '@danielsimonjr/physjs';
```

### Basic Examples

Rewind the world clock to a saved snapshot.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const saved = snapshot(world);
step(world, 0.25);
assert.equal(world.time, 0.25);
restore(world, saved);
assert.equal(world.time, 0);
console.log(world.time);
```
**Out[1]=**
```text
0
```

### Scope

Restore a `Uint8Array` view of snapshot bytes.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const saved = new Uint8Array(snapshot(world));
step(world, 0.125);
restore(world, saved);
assert.equal(world.steps, 0);
assert.equal(world.time, 0);
console.log(world.steps, world.time);
```
**Out[2]=**
```text
0 0
```

### Properties and Relations

The body pose returns to its saved value.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
setPosition(world, body, [2, 3]);
const saved = snapshot(world);
setPosition(world, body, [7, 8]);
restore(world, saved);
const position = getPosition(world, body);
assert.deepEqual(position, [2, 3]);
console.log(JSON.stringify(position));
```
**Out[3]=**
```text
[2,3]
```

### Possible Issues

A snapshot from a different world dimensionality is rejected.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const other = createWorld({ dims: 3 });
const saved = snapshot(other);
assert.throws(() => restore(world, saved), RangeError);
assert.equal(world.time, 0);
console.log(world.time);
```
**Out[4]=**
```text
0
```

## See Also

[`snapshot`](snapshot.md) · [`step`](step.md) · [`createWorld`](createWorld.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/snapshot.ts#L311`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/snapshot.ts#L311)

<!-- END GENERATED -->
