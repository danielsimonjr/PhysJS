[PhysJS Reference](../../index.md) / [World](index.md) / getBodyType

# getBodyType

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:279`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/bodies.ts#L279)

**Usage**

```ts
getBodyType(world, handle)
```

`getBodyType(world, handle)` returns the type name of a body: `"static"`, `"dynamic"`, `"kinematic-position"` or `"kinematic-velocity"`.

## Import

```ts
import { getBodyType } from '@danielsimonjr/physjs';
```

## Details

- The result follows `setBodyType`.
- The names are the `name` values of `BODY_TYPES`, which also has the flags of each type.
- The type does not show if a body is enabled or asleep. Use `isBodyEnabled` and `isSleeping`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getBodyType(world: World, handle: BodyHandle): BodyTypeName
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, BODY_TYPES, createWorld, getBodyType, setBodyType } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the type of a body.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const type = getBodyType(world, body);
assert.equal(type, 'dynamic');
console.log(type);
```
**Out[1]=**
```text
dynamic
```

### Scope

The result changes with `setBodyType`.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodyType(world, body, 'static');
const type = getBodyType(world, body);
assert.equal(type, 'static');
console.log(type);
```
**Out[2]=**
```text
static
```

### Properties and Relations

Find the flags of the type in `BODY_TYPES`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'kinematic-velocity' });
const row = BODY_TYPES.find((t) => t.name === getBodyType(world, body));
const flags = [row.integrates, row.dynamic];
assert.deepEqual(flags, [true, false]);
console.log(flags);
```
**Out[3]=**
```text
[true,false]
```

### Possible Issues

A handle carries no world identity. The handle of the static body in world `a` reads the type of the unrelated dynamic body in world `b`.

**In[4]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'static' });
addBody(b, { type: 'dynamic', mass: 1 });
const type = getBodyType(b, fromA);
assert.equal(type, 'dynamic');
console.log(type);
```
**Out[4]=**
```text
dynamic
```

## See Also

See [`setBodyType`](setBodyType.md) to change the type, [`BODY_TYPES`](../core-catalog/BODY_TYPES.md) for the flags, and [`addBody`](addBody.md).

[`setBodyType`](setBodyType.md) · [`BODY_TYPES`](../core-catalog/BODY_TYPES.md) · [`addBody`](addBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L279`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/world/bodies.ts#L279)

<!-- END GENERATED -->
