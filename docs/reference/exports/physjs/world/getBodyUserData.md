[PhysJS Reference](../../index.md) / [World](index.md) / getBodyUserData

# getBodyUserData

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:185`](https://github.com/danielsimonjr/PhysJS/blob/bbb4c1eb4d9b731f6b34750d4df5fc2a25d10075/functions/src/world/bodies.ts#L185)

**Usage**

```ts
getBodyUserData(world, body)
```

Read the application metadata for a live body. Return `undefined` if the body has no metadata.

## Import

```ts
import { getBodyUserData } from '@danielsimonjr/physjs';
```

## Details

- Use the body's `userData` descriptor field to set the initial value.
- An object comes back as the same reference. A stored `null` remains `null`.
- The function throws a `RangeError` if the handle no longer identifies a live body.

### TypeScript signatures

```ts
function getBodyUserData(world: World, body: BodyHandle): unknown
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createWorld, getBodyUserData, removeBody, setBodyUserData } from '@danielsimonjr/physjs';
```

### Basic Examples

Read metadata supplied when you add a body.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const metadata = { label: 'platform' };
const body = addBody(world, { type: 'static', userData: metadata });
const current = getBodyUserData(world, body);
assert.equal(current, metadata);
console.log(current.label);
```
**Out[1]=**
```text
platform
```

### Scope

Compare absent metadata with an explicit null value.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
const withNull = addBody(world, { type: 'static', userData: null });
const absent = getBodyUserData(world, body);
const present = getBodyUserData(world, withNull);
assert.equal(absent, undefined);
assert.equal(present, null);
console.log(absent === undefined, present === null);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Read the most recent value after a setter call.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static', userData: 'idle' });
setBodyUserData(world, body, 'active');
const current = getBodyUserData(world, body);
assert.equal(current, 'active');
console.log(current);
```
**Out[3]=**
```text
active
```

### Possible Issues

A removed body's handle throws a RangeError.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
removeBody(world, body);
assert.throws(() => getBodyUserData(world, body), RangeError);
console.log('stale body rejected');
```
**Out[4]=**
```text
stale body rejected
```

## See Also

[`addBody`](addBody.md) · [`setBodyUserData`](setBodyUserData.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L185`](https://github.com/danielsimonjr/PhysJS/blob/bbb4c1eb4d9b731f6b34750d4df5fc2a25d10075/functions/src/world/bodies.ts#L185)

<!-- END GENERATED -->
