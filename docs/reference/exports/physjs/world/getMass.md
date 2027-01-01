[PhysJS Reference](../../index.md) / [World](index.md) / getMass

# getMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:300`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/bodies.ts#L300)

**Usage**

```ts
getMass(world, handle)
```

`getMass(world, handle)` returns the body's mass in kg, read straight from the live mass column: the descriptor, collider-derived or overridden value for a dynamic body, `Infinity` for every other body type and for a dynamic body that no mass source has filled yet.

## Import

```ts
import { getMass } from '@danielsimonjr/physjs';
```

## Details

- The return value is a scalar number in kilograms. Mass is invariant under the planar projection, so a 2-D world reads the same column as a 3-D world; there is no planar form of this field.
- A dynamic body gets its mass from one of the mass sources: an explicit `mass` on the `addBody` descriptor, the aggregate of its mass-bearing colliders (shape volume through density, or a `massOverride`), the extra load from `setAdditionalMass`, and an explicit `setMassProperties` call. Until at least one source fills the column, the value stays `Infinity`. `setMassProperties` with a mass of 0 or `Infinity` also gives `Infinity`. Such a body has zero inverse mass, so impulses, contacts and gravity cannot change its linear velocity.
- Every edit of a mass-bearing collider (`addCollider`, `removeColliders`, `setDensity`, `setColliderMass`, `setColliderShapes`) and every effective `setAdditionalMass` call recomputes the total as colliders plus additional mass. The recomputed total replaces an explicit descriptor `mass` or a `setMassProperties` value; it is not added to them. With the option `updateMass: false`, `addCollider`, `addColliders`, `removeCollider`, `removeColliders` and `setDensity` do not recompute it; `applyMassFromShapes` does that later.
- A body that is not dynamic (`static`, `kinematic-position`, `kinematic-velocity`) always reports `Infinity`. `addBody` checks a given `mass` on such a body but silently ignores it: the column keeps its default, with no error.
- `setBodyType` to a non-dynamic type writes `Infinity` over the previous value; switching back to `dynamic` refits the mass from the body's colliders and its additional mass, and does not bring back an explicit `mass`.
- When the last mass-bearing collider of a dynamic body is removed, the mass returns to `Infinity` only if the body has no additional mass. With a positive scalar additional mass, the mass stays at that value and the inertia becomes infinite, so the body translates but does not rotate. With a full additional-mass object, the mass and the inertia come from that object.
- A handle that names no live body in `world`, such as the handle of a removed body, throws `RangeError: body handle <handle> is not a live body in this world`. The check accepts only a safe non-negative integer whose slot is alive in `world` and whose generation matches.
- A body handle carries a slot index and a generation, but no world identity. A handle from another world is not detected when `world` holds a live body with the same number: `getMass` then returns the mass of that unrelated body.
- The read is O(1) with no allocation and does not wake the body. The derived `inverseMass` column (`1 / mass`, `0` on `Infinity`) is what the solver uses. `getBodyMassProperties(world, handle).mass` reads the same column, so the two agree exactly.
- Companion reads of the mass model: `getAdditionalMass`, `getBodyMassFrame` (the centre-of-mass frame relative to the authored frame), and `getBodyMassProperties` (full principal and world response tensors).

### TypeScript signatures

```ts
function getMass(world: World, handle: BodyHandle): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyImpulse, applyMassFromShapes, createWorld, getBodyMassProperties, getBodyType, getLinearVelocity, getMass, removeBody, removeColliders, setAdditionalMass, setBodyType, setColliderMass, setMassProperties } from '@danielsimonjr/physjs';
```

### Basic Examples

A dynamic body reads its explicit descriptor mass; a body of any other type reads `Infinity`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(world, { type: 'dynamic', mass: 2 });
const ground = addBody(world, { type: 'static' });
assert.equal(getMass(world, ball), 2);
assert.equal(getMass(world, ground), Infinity);
console.log([String(getMass(world, ball)), String(getMass(world, ground))].join(' '));
```
**Out[1]=**
```text
2 Infinity
```

Collider mass overrides and `setColliderMass` refit the total on every edit.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const masses = [getMass(world, body)];
const lead = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 2 });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, massOverride: 3 });
masses.push(getMass(world, body));
setColliderMass(world, lead, 4);
masses.push(getMass(world, body));
assert.equal(masses[0], Infinity);
assert.ok(Math.abs(masses[1] - (2 + 3)) < 1e-6);
assert.ok(Math.abs(masses[2] - (4 + 3)) < 1e-6);
console.log(masses.map(String).join('\n'));
```
**Out[2]=**
```text
Infinity
5
7
```

### Scope

The handle must name a live body. After a removal the old handle throws, even when a new 3 kg body takes the freed slot; the new body has its own handle.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const removed = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, removed);
const replacement = addBody(world, { type: 'dynamic', mass: 3 });
const errorOf = (run) => {
  try {
    run();
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const message = errorOf(() => getMass(world, removed));
assert.equal(message, 'RangeError: body handle 0 is not a live body in this world');
assert.equal(getMass(world, replacement), 3);
console.log(message);
console.log(String(getMass(world, replacement)));
```
**Out[3]=**
```text
RangeError: body handle 0 is not a live body in this world
3
```

`getBodyMassProperties(world, handle).mass` reads the same column, so the two agree exactly.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [0.5] });
const mass = getMass(world, body);
assert.equal(mass, 2);
assert.equal(getBodyMassProperties(world, body).mass, mass);
console.log([String(mass), String(getBodyMassProperties(world, body).mass)].join(' '));
```
**Out[4]=**
```text
2 2
```

### Properties and Relations

An additional load (`setAdditionalMass`) adds on top of the collider aggregate, and a load of 0 removes itself again.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 2 });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, massOverride: 3 });
setAdditionalMass(world, body, 2.25);
const loaded = getMass(world, body);
setAdditionalMass(world, body, 0);
const unloaded = getMass(world, body);
assert.ok(Math.abs(loaded - (2 + 3 + 2.25)) < 1e-6);
assert.ok(Math.abs(unloaded - (2 + 3)) < 1e-6);
console.log(String(loaded));
console.log(String(unloaded));
```
**Out[5]=**
```text
7.25
5
```

`setMassProperties` overrides the collider-derived mass only until the next mass-bearing collider edit: 2 kg from the collider, then 6 kg from the override, then 4 kg from the edited collider.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const part = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 2 });
const masses = [getMass(world, body)];
setMassProperties(world, body, 6, [1]);
masses.push(getMass(world, body));
setColliderMass(world, part, 4);
masses.push(getMass(world, body));
assert.ok(Math.abs(masses[0] - 2) < 1e-6);
assert.ok(Math.abs(masses[1] - 6) < 1e-6);
assert.ok(Math.abs(masses[2] - 4) < 1e-6);
console.log(masses.map(String).join(' '));
```
**Out[6]=**
```text
2 6 4
```

`setBodyType` to a non-dynamic type parks the mass at `Infinity`; the return trip to `dynamic` refits it from the colliders.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 2 });
const before = getMass(world, body);
setBodyType(world, body, 'kinematic-velocity');
const parked = getMass(world, body);
setBodyType(world, body, 'dynamic');
const refit = getMass(world, body);
assert.ok(Math.abs(before - 2) < 1e-6);
assert.equal(parked, Infinity);
assert.ok(Math.abs(refit - 2) < 1e-6);
console.log([before, parked, refit].map(String).join(' '));
```
**Out[7]=**
```text
2 Infinity 2
```

### Possible Issues

A `mass` given on a body that is not dynamic is checked but silently ignored, with no error.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const mover = addBody(world, { type: 'kinematic-velocity', mass: 5, linearVelocity: [1, 0] });
assert.equal(getMass(world, mover), Infinity);
console.log([getBodyType(world, mover), String(getMass(world, mover))].join(' '));
```
**Out[8]=**
```text
kinematic-velocity Infinity
```

A dynamic body with no mass source keeps `Infinity`, and an impulse on it changes no velocity: `getMass` is the warning sign.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(world, { type: 'dynamic' });
applyImpulse(world, ball, [10, 0]);
const velocity = getLinearVelocity(world, ball);
assert.equal(getMass(world, ball), Infinity);
assert.ok(velocity.every((x) => Math.abs(x) < 1e-6));
console.log([String(getMass(world, ball)), JSON.stringify(velocity)].join(' '));
```
**Out[9]=**
```text
Infinity [0,0]
```

Removal of the last collider does not always return the mass to `Infinity`. A scalar additional mass of 2.25 kg stays on the body until you clear it with 0.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const part = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 2 });
setAdditionalMass(world, body, 2.25);
const masses = [getMass(world, body)];
removeColliders(world, [part]);
masses.push(getMass(world, body));
setAdditionalMass(world, body, 0);
masses.push(getMass(world, body));
assert.ok(Math.abs(masses[0] - (2 + 2.25)) < 1e-6);
assert.ok(Math.abs(masses[1] - 2.25) < 1e-6);
assert.equal(masses[2], Infinity);
console.log(masses.map(String).join('\n'));
```
**Out[10]=**
```text
4.25
2.25
Infinity
```

A collider that was added with `updateMass: false` does not change the mass. It stays 1 kg until `applyMassFromShapes` computes 3 kg from the collider.

**In[11]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const part = { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 3 };
addCollider(world, body, part, { updateMass: false });
const masses = [getMass(world, body)];
applyMassFromShapes(world, body);
masses.push(getMass(world, body));
assert.deepEqual(masses, [1, 3]);
console.log(masses);
```
**Out[11]=**
```text
[1,3]
```

A handle from another world is not always rejected. The first body of every new world has the same handle number, so a read from world `b` returns the 7 kg of the unrelated body there, and not the 1 kg of the intended body. The read throws only when no live body in the world has that number, as in the empty world `c`.

**In[12]:=**
```ts
const [a, b, c] = [1, 2, 3].map(() => createWorld({ dims: 2, gravity: [0, 0] }));
const intended = addBody(a, { type: 'dynamic', mass: 1 });
const unrelated = addBody(b, { type: 'dynamic', mass: 7 });
assert.equal(intended, unrelated);
const errorOf = (run) => {
  try {
    run();
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const wrongMass = getMass(b, intended);
const message = errorOf(() => getMass(c, intended));
assert.equal(getMass(a, intended), 1);
assert.equal(wrongMass, 7);
assert.equal(message, 'RangeError: body handle 0 is not a live body in this world');
console.log(String(wrongMass));
console.log(message);
```
**Out[12]=**
```text
7
RangeError: body handle 0 is not a live body in this world
```

## See Also

See [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) for the full mass and inertia response, [`setAdditionalMass`](setAdditionalMass.md) and [`getAdditionalMass`](getAdditionalMass.md) for extra loads on top of the collider aggregate, [`addCollider`](addCollider.md), [`setColliderMass`](setColliderMass.md), [`setDensity`](setDensity.md) and [`setMassProperties`](setMassProperties.md) for the mass sources, [`setBodyType`](setBodyType.md) for the mobility changes that park and refit the mass, and [`removeBody`](removeBody.md) for stale handles.

[`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`setAdditionalMass`](setAdditionalMass.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`addCollider`](addCollider.md) · [`setColliderMass`](setColliderMass.md) · [`setDensity`](setDensity.md) · [`setMassProperties`](setMassProperties.md) · [`setBodyType`](setBodyType.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L300`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/world/bodies.ts#L300)

<!-- END GENERATED -->
