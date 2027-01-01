[PhysJS Reference](../../index.md) / [World](index.md) / setDensity

# setDensity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1220`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L1220)

**Usage**

```ts
setDensity(world, handle, density, options?)
```

`setDensity(world, handle, density, options?)` sets the density of a collider, in kg/m^3 (kg/m^2 in 2-D), and by default updates the mass and the inertia of its body.

## Import

```ts
import { setDensity } from '@danielsimonjr/physjs';
```

## Details

- The mass of the collider changes in proportion to the density. Its inertia changes in the same proportion when it has no mass override and when the centre of mass of the body does not move.
- A mass override of the collider is removed. The mass then comes from the shape and the density.
- The function also changes the record of a collider with `contributesMass: false`, but the body mass stays.
- By default, for a dynamic body without `massFrame: "automatic"`, the new total must keep the centre of mass at the body origin and, in 3-D, the principal axes. If not, the call throws a `RangeError` and nothing changes.
- `options.updateMass` is `true` by default. With `{ updateMass: false }`, only the collider record gets the new density, mass and inertia. The mass, the inertia and the automatic mass frame of the body stay, and there is no check of the total. The next collider edit that computes the mass of the body, or a call of `applyMassFromShapes`, uses all the mass-bearing colliders and does the check then. An unknown option field throws a `TypeError`, and so does an `updateMass` value that is not a boolean.
- The call can wake the body, and the bodies that are in contact with it or joined to it.
- `density` must be finite and greater than 0, or the call throws a `RangeError`.
- A packed collider of a voxel grid throws a `RangeError`. Change the grid instead.
- A collider handle is a counter value of one world and starts at 1. It holds no world identity. A handle from another world can name an unrelated live collider of `world`; the call then uses that collider and does not throw. A handle that names no live collider throws `RangeError: collider handle <h> is not a live collider in this world`.

### TypeScript signatures

```ts
function setDensity(world: World, handle: ColliderHandle, density: number, options?: MassUpdateOptions): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addColliders, createWorld, getBodyMassProperties, getCollider, getMass, setDensity } from '@danielsimonjr/physjs';
```

### Basic Examples

A square of 1 m^2 changes from 1 kg to 4 kg.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
const before = getMass(world, body);
setDensity(world, h, 4);
const after = getMass(world, body);
assert.deepEqual([before, after], [1, 4]);
console.log([before, after]);
```
**Out[1]=**
```text
[1,4]
```

### Scope

A mass override of 10 kg is removed. The mass becomes 2 kg.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1, massOverride: 10 });
const before = getMass(world, body);
setDensity(world, h, 2);
const after = getMass(world, body);
assert.deepEqual([before, after], [10, 2]);
console.log([before, after]);
```
**Out[2]=**
```text
[10,2]
```

### Properties and Relations

The inertia changes in the same proportion. A density of 3 times gives a moment of 3 times.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
const before = getBodyMassProperties(world, body).principalInertia[0];
setDensity(world, h, 3);
const after = getBodyMassProperties(world, body).principalInertia[0];
assert.ok(Math.abs(after / before - 3) < 1e-12);
console.log((after / before).toFixed(6));
```
**Out[3]=**
```text
3.000000
```

Change both parts of a compound to a density of 5, one at a time. After the first call with `updateMass: false`, the collider has 5 kg and the body still has 2 kg. The second call updates the body to 10 kg.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const [left, right] = addColliders(world, body, [-1, 1].map((x) => ({ shape, density: 1, offset: [x, 0] })));
setDensity(world, left, 5, { updateMass: false });
const part = getCollider(world, left).mass;
const deferred = getMass(world, body);
setDensity(world, right, 5);
const updated = getMass(world, body);
assert.deepEqual([part, deferred, updated], [5, 2, 10]);
assert.equal(getCollider(world, right).density, 5);
console.log([part, deferred, updated]);
```
**Out[4]=**
```text
[5,2,10]
```

### Possible Issues

A change of one part of a compound can move the centre of mass. The call throws, and the mass stays 2 kg. Change both parts with `setColliderShapes`, or use `updateMass: false` for the first part.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const shape = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const [h] = addColliders(world, body, [
  { shape, density: 1, offset: [-1, 0] },
  { shape, density: 1, offset: [1, 0] },
]);
let threw = false;
try {
  setDensity(world, h, 5);
} catch (error) {
  threw = error instanceof RangeError;
}
const mass = getMass(world, body);
assert.equal(threw, true);
assert.equal(mass, 2);
console.log(threw, mass);
```
**Out[5]=**
```text
true 2
```

A collider handle carries no world identity. A handle from world `a` changes the unrelated collider of world `b` to a density of 5.

**In[6]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const ca = addCollider(a, addBody(a, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
const cb = addCollider(b, addBody(b, { type: 'dynamic' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
setDensity(b, ca, 5);
const values = [getCollider(a, ca).density, getCollider(b, cb).density];
assert.deepEqual(values, [1, 5]);
console.log(values);
```
**Out[6]=**
```text
[1,5]
```

## See Also

See [`setColliderMass`](setColliderMass.md) for a fixed mass, [`setAdditionalMass`](setAdditionalMass.md) to add mass to the body, [`setColliderShapes`](setColliderShapes.md) for simultaneous edits, and [`getMass`](getMass.md).

[`setColliderMass`](setColliderMass.md) · [`setAdditionalMass`](setAdditionalMass.md) · [`setColliderShapes`](setColliderShapes.md) · [`getMass`](getMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1220`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/colliders.ts#L1220)

<!-- END GENERATED -->
