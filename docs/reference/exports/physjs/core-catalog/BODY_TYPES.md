[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / BODY_TYPES

# BODY_TYPES

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/body-types.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/catalog/body-types.ts#L27)

**Usage**

```ts
BODY_TYPES
```

`BODY_TYPES` is the frozen list of the four body types. Each record has a `name` and two flags, `integrates` and `dynamic`, that tell `step` how to treat the body.

## Import

```ts
import { BODY_TYPES } from '@danielsimonjr/physjs';
```

## Details

- `integrates`: the step moves the body by its own velocities.
- `dynamic`: gravity, forces, torques and damping act on the body, and it uses mass and inertia. The mass of the other types is infinite.
- `static` has neither flag. `dynamic` has both. `kinematic-position` has neither: it moves by targets and by the functions that set a pose, not by a velocity. `kinematic-velocity` has `integrates` only.
- The order of the list is the order of the type index in the body store.
- The list and its records are frozen. A write in strict mode throws a `TypeError`.
- The names are the values that `addBody`, `setBodyType` and `getBodyType` use.

### TypeScript signatures

```ts
const BODY_TYPES: readonly [{ readonly name: 'static'; readonly integrates: false; readonly dynamic: false; }, { readonly name: 'dynamic'; readonly integrates: true; readonly dynamic: true; }, { readonly name: 'kinematic-position'; readonly integrates: false; readonly dynamic: false; }, { readonly name: 'kinematic-velocity'; readonly integrates: true; readonly dynamic: false; }]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, BODY_TYPES, createWorld, getMass } from '@danielsimonjr/physjs';
```

### Basic Examples

List the 4 names.

**In[1]:=**
```ts
const names = BODY_TYPES.map((t) => t.name);
assert.deepEqual(names, ['static', 'dynamic', 'kinematic-position', 'kinematic-velocity']);
assert.equal(names.length, 4);
console.log(names);
```
**Out[1]=**
```text
["static","dynamic","kinematic-position","kinematic-velocity"]
```

### Scope

Find the types that move by their velocity.

**In[2]:=**
```ts
const moving = BODY_TYPES.filter((t) => t.integrates).map((t) => t.name);
assert.deepEqual(moving, ['dynamic', 'kinematic-velocity']);
console.log(moving);
```
**Out[2]=**
```text
["dynamic","kinematic-velocity"]
```

### Properties and Relations

Only a type with `dynamic` keeps the mass of the descriptor. The masses are Infinity, 2, Infinity and Infinity.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const masses = BODY_TYPES.map((t) => getMass(world, addBody(world, { type: t.name, mass: 2 })));
assert.deepEqual(masses, [Infinity, 2, Infinity, Infinity]);
console.log(masses.map(String));
```
**Out[3]=**
```text
["Infinity","2","Infinity","Infinity"]
```

### Possible Issues

The records are frozen. A write throws.

**In[4]:=**
```ts
'use strict';
let name = '';
try {
  BODY_TYPES[0].dynamic = true;
} catch (error) {
  name = error.name;
}
const { dynamic } = BODY_TYPES[0];
assert.equal(name, 'TypeError');
assert.equal(dynamic, false);
console.log(name, dynamic);
```
**Out[4]=**
```text
TypeError false
```

## See Also

See [`addBody`](../world/addBody.md) to make a body of a type, [`getBodyType`](../world/getBodyType.md) and [`setBodyType`](../world/setBodyType.md).

[`addBody`](../world/addBody.md) · [`getBodyType`](../world/getBodyType.md) · [`setBodyType`](../world/setBodyType.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/body-types.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/catalog/body-types.ts#L27)

<!-- END GENERATED -->
