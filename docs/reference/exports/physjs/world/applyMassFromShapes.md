[PhysJS Reference](../../index.md) / [World](index.md) / applyMassFromShapes

# applyMassFromShapes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1169`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1169)

**Usage**

```ts
applyMassFromShapes(world, body)
```

Recompute mass properties from a body's current colliders and wake the body.

## Import

```ts
import { applyMassFromShapes } from '@danielsimonjr/physjs';
```

## Details

- The function requires a live body handle and calls the collider mass aggregation code.
- For a body configured with automatic mass framing, recalculation can update the mass frame.
- After rebuilding the mass properties, the function wakes the body.

### TypeScript signatures

```ts
function applyMassFromShapes(world: World, body: BodyHandle): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { applyMassFromShapes, createWorld, addBody, addCollider, getMass, setMassProperties, isSleeping, sleepBody, removeBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Restore shape-derived disk mass after setting a different mass by hand.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 2 });
setMassProperties(world, body, 5, [1]);
assert.equal(getMass(world, body), 5);
applyMassFromShapes(world, body);
const mass = getMass(world, body);
assert.ok(Math.abs(mass - 2 * Math.PI) < 1e-12);
console.log(mass.toFixed(6));
```
**Out[1]=**
```text
6.283185
```

### Scope

Restore the mass of a spatial sphere from its volume and density.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 2 });
setMassProperties(world, body, 5, [1, 1, 1]);
assert.equal(getMass(world, body), 5);
applyMassFromShapes(world, body);
const mass = getMass(world, body);
assert.ok(Math.abs(mass - 8 * Math.PI / 3) < 1e-12);
console.log(mass.toFixed(6));
```
**Out[2]=**
```text
8.377580
```

### Properties and Relations

Rebuilding mass from the same shape also wakes a sleeping body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 2 });
const before = getMass(world, body);
sleepBody(world, body);
assert.equal(isSleeping(world, body), true);
applyMassFromShapes(world, body);
const after = getMass(world, body);
const sleeping = isSleeping(world, body);
assert.equal(after, before);
assert.equal(sleeping, false);
console.log(sleeping);
```
**Out[3]=**
```text
false
```

### Possible Issues

A removed body cannot have its mass recomputed.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
removeBody(world, body);
assert.throws(() => applyMassFromShapes(world, body), RangeError);
console.log('removed body rejected');
```
**Out[4]=**
```text
removed body rejected
```

## See Also

[`getMass`](getMass.md) · [`addCollider`](addCollider.md) · [`setMassProperties`](setMassProperties.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1169`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1169)

<!-- END GENERATED -->
