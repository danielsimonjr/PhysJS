[PhysJS Reference](../../index.md) / [World](index.md) / getBodyType

# getBodyType

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:241`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L241)

**Usage**

```ts
getBodyType(world, handle)
```

`getBodyType(world, handle)` returns the name of the body's motion-model type: one of `'static'`, `'dynamic'`, `'kinematic-position'` or `'kinematic-velocity'`.

## Import

```ts
import { getBodyType } from '@danielsimonjr/physjs';
```

## Details

- The returned name is a `BODY_TYPES` catalog entry name, carried verbatim from the type row the body's slot was created with (`BodyTypeName`). The lookup is an O(1) index read into the body store, not a search.
- The type is fixed by `addBody`'s `descriptor.type` and afterwards lives in the store's `typeIndex` column: `setBodyType` retypes a live body in place, and a `removeBody` followed by a new `addBody` is the other way to change it. `getBodyType` always reflects the type currently held by the slot.
- `'static'` and `'kinematic-position'` bodies do not integrate velocity; their recorded motion must stay zero, so `setLinearVelocity` and `setAngularVelocity` throw `RangeError` on them. `'kinematic-velocity'` integrates velocity but is not dynamic; only `'dynamic'` bodies carry finite mass and inertia and collide as movers.
- The same type row drives the rest of the engine: `getMass` reads `Infinity` on any body that is not dynamic, sleeping (`sleepBody`) applies only to `'dynamic'` bodies, and kinematic-position bodies accept `setKinematicTarget` commands (which temporarily retype them to `'kinematic-velocity'` inside the step, then back to `'kinematic-position'`).
- Soft-body particles created by `addChain` and friends are ordinary `'dynamic'` bodies; multibody scene roots and proxies read back as `'kinematic-position'`, `'static'` or `'dynamic'` according to how the scene authored them.
- `handle` must be live for `world`: a stale, removed, negative or foreign-world handle throws `RangeError: body handle <h> is stale or not from this world`, exactly like every other per-body accessor.
- `JSON.stringify` renders an `Infinity` mass as `null` (JSON has no Infinity literal); print such values with string interpolation instead.

### TypeScript signatures

```ts
function getBodyType(world: World, handle: BodyHandle): BodyTypeName
```

## Examples

Additional imports for these examples

```ts
import { addBody, createWorld, getBodyType, getMass, hasBody, isBodyEnabled, removeBody, setBodyEnabled, setBodyType, setLinearVelocity } from '@danielsimonjr/physjs';
```

### Basic Examples

Read the type of each body right after adding it: the name mirrors `descriptor.type` for all four catalog types.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const dyn = addBody(world, { type: 'dynamic', mass: 1 });
const st = addBody(world, { type: 'static' });
const kp = addBody(world, { type: 'kinematic-position', position: [1, 0, 0] });
const kv = addBody(world, { type: 'kinematic-velocity' });
console.log(getBodyType(world, dyn));
console.log(getBodyType(world, st));
console.log(getBodyType(world, kp));
console.log(getBodyType(world, kv));
```
**Out[1]=**
```text
dynamic
static
kinematic-position
kinematic-velocity
```

The type is dimension-independent: a 2-D world stores and reports body types the same way as a 3-D one.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(world, { type: 'dynamic', mass: 2, position: [1, 2] });
const floor = addBody(world, { type: 'static' });
console.log(JSON.stringify([getBodyType(world, ball), getBodyType(world, floor)]));
```
**Out[2]=**
```text
["dynamic","static"]
```

### Scope

A disabled body is still live: `getBodyType` reads its type even while the body is paused.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'kinematic-position', position: [0, 1, 0] });
setBodyEnabled(world, h, false);
console.log(JSON.stringify([getBodyType(world, h), isBodyEnabled(world, h), hasBody(world, h)]));
```
**Out[3]=**
```text
["kinematic-position",false,true]
```

A handle names its body inside one world only: feeding it to a second world (where no live slot matches it) throws.

**In[4]:=**
```ts
const w1 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(w1, { type: 'dynamic', mass: 1 });
console.log(getBodyType(w1, h));
try {
  getBodyType(w2, h);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
dynamic
RangeError: body handle 0 is stale or not from this world
```

### Properties and Relations

The type row drives the mass columns: only a `'dynamic'` body carries its finite mass, and every other type reads `Infinity` through `getMass`.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const st = addBody(world, { type: 'static' });
const dyn = addBody(world, { type: 'dynamic', mass: 4 });
console.log(getBodyType(world, st) + ', mass ' + getMass(world, st));
console.log(getBodyType(world, dyn) + ', mass ' + getMass(world, dyn));
```
**Out[5]=**
```text
static, mass Infinity
dynamic, mass 4
```

`setBodyType` retypes a live body in place and `getBodyType` follows; moving off `'dynamic'` sets the stored mass to `Infinity`, which string interpolation prints directly.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 4 });
setBodyType(world, h, 'kinematic-position');
console.log(getBodyType(world, h) + ', mass ' + getMass(world, h));
```
**Out[6]=**
```text
kinematic-position, mass Infinity
```

### Possible Issues

A removed handle is stale everywhere: `getBodyType` throws on it instead of returning a type.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, h);
try {
  getBodyType(world, h);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: body handle 0 is stale or not from this world
```

Non-integrating types (`'static'`, `'kinematic-position'`) record zero motion: writing a velocity on them throws, so a body typed `'kinematic-position'` is moved with targets, not `setLinearVelocity`.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const kp = addBody(world, { type: 'kinematic-position' });
try {
  setLinearVelocity(world, kp, [1, 0, 0]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: linearVelocity must be zero on a kinematic-position body, which does not integrate velocity
```

## See Also

See [`addBody`](addBody.md) for where the type is first fixed, [`setBodyType`](setBodyType.md) for retyping a live body, [`getMass`](getMass.md) for the mass column the type drives, [`hasBody`](hasBody.md) and [`isBodyEnabled`](isBodyEnabled.md) for the other per-handle body checks, and [`setKinematicTarget`](setKinematicTarget.md) for moving a `'kinematic-position'` body.

[`addBody`](addBody.md) · [`setBodyType`](setBodyType.md) · [`getMass`](getMass.md) · [`hasBody`](hasBody.md) · [`isBodyEnabled`](isBodyEnabled.md) · [`setBodyEnabled`](setBodyEnabled.md) · [`setKinematicTarget`](setKinematicTarget.md) · [`sleepBody`](sleepBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L241`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L241)

<!-- END GENERATED -->
