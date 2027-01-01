[PhysJS Reference](../../index.md) / [World](index.md) / setBodyUserData

# setBodyUserData

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:191`](https://github.com/danielsimonjr/PhysJS/blob/bbb4c1eb4d9b731f6b34750d4df5fc2a25d10075/functions/src/world/bodies.ts#L191)

**Usage**

```ts
setBodyUserData(world, body, value)
```

Set or clear the application metadata for a live body.

## Import

```ts
import { setBodyUserData } from '@danielsimonjr/physjs';
```

## Details

- Pass `undefined` to clear the metadata. The setter stores `null` as a value.
- The setter stores the exact object reference. Use `getBodyUserData` to read the current value.
- The function throws a `RangeError` if the handle no longer identifies a live body.

### TypeScript signatures

```ts
function setBodyUserData(world: World, body: BodyHandle, value: unknown): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getBodyUserData, removeBody, setBodyUserData } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach an object and read it back.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const metadata = { label: 'platform' };
setBodyUserData(world, body, metadata);
const current = getBodyUserData(world, body);
assert.equal(current, metadata);
console.log(current.label);
```
**Out[1]=**
```text
platform
```

### Scope

Store null as a metadata value.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', userData: 'active' });
setBodyUserData(world, body, null);
const current = getBodyUserData(world, body);
assert.equal(current, null);
console.log(current === null);
```
**Out[2]=**
```text
true
```

### Properties and Relations

Clear metadata and verify that the getter returns undefined.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', userData: 'active' });
setBodyUserData(world, body, undefined);
const current = getBodyUserData(world, body);
assert.equal(current, undefined);
console.log(current === undefined);
```
**Out[3]=**
```text
true
```

### Possible Issues

A removed body's handle throws a RangeError.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
removeBody(world, body);
assert.throws(() => setBodyUserData(world, body, 'inactive'), RangeError);
console.log('stale body rejected');
```
**Out[4]=**
```text
stale body rejected
```

## See Also

[`addBody`](addBody.md) · [`getBodyUserData`](getBodyUserData.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L191`](https://github.com/danielsimonjr/PhysJS/blob/bbb4c1eb4d9b731f6b34750d4df5fc2a25d10075/functions/src/world/bodies.ts#L191)

<!-- END GENERATED -->
