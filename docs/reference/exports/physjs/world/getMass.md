[PhysJS Reference](../../index.md) / [World](index.md) / getMass

# getMass

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:246`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L246)

**Usage**

```ts
getMass(world, handle)
```

`getMass(world, handle)` returns the body's mass in kg, read straight from the live mass column: the descriptor or collider-derived value for a dynamic body, `Infinity` for every other body type and for a dynamic body that no mass source has filled yet.

## Import

```ts
import { getMass } from '@danielsimonjr/physjs';
```

## Details

- The return value is a scalar number in kilograms. Mass is invariant under the planar projection, so a 2-D world reads the same column as a 3-D world; there is no planar form of this field.
- A dynamic body gets its mass from one of the mass sources: an explicit `mass` on the `addBody` descriptor, the collider aggregate built by `addCollider`, `setDensity`, `setColliderMass` (shape volume through density, or a `massOverride`), and the extra load from `setAdditionalMass`. Until at least one source fills the column, the value stays `Infinity` and the body has zero inverse mass, so impulses and contacts cannot move it.
- A body that is not dynamic (`static`, `kinematic-position`, `kinematic-velocity`) always reports `Infinity`. `addBody` checks a given `mass` on such a body but silently ignores it: the column keeps its default, with no error.
- `setBodyType` to a non-dynamic type writes `Infinity` over the previous value; switching back to `dynamic` refits the mass from the body's colliders and its additional mass. A dynamic body whose colliders are all removed returns to `Infinity`.
- An unknown, stale, removed or foreign handle throws `RangeError: body handle <handle> is stale or not from this world`. The check accepts only a safe non-negative integer whose slot is alive in this world and whose generation matches; any other handle folds into the same error.
- The read is O(1) with no allocation and does not wake the body. The derived `inverseMass` column (`1 / mass`, `0` on `Infinity`) is what the solver uses. `getBodyMassProperties(world, handle).mass` reads the same column, so the two agree exactly.
- Companion reads of the mass model: `getAdditionalMass`, `getBodyMassFrame` (the centre-of-mass frame recorded by `massFrame: 'automatic'`), and `getBodyMassProperties` (full principal and world response tensors).

### TypeScript signatures

```ts
function getMass(world: World, handle: BodyHandle): number
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, applyImpulse, createWorld, getBodyMassProperties, getBodyType, getLinearVelocity, getMass, removeBody, setAdditionalMass, setBodyType, setColliderMass } from '@danielsimonjr/physjs';
```

### Basic Examples

A dynamic body reads its explicit descriptor mass; a body of any other type reads `Infinity`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(world, { type: 'dynamic', mass: 2 });
const ground = addBody(world, { type: 'static' });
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
console.log(String(getMass(world, body)));
const lead = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 2 });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1, massOverride: 3 });
console.log(String(getMass(world, body)));
setColliderMass(world, lead, 4);
console.log(String(getMass(world, body)));
```
**Out[2]=**
```text
Infinity
5
7
```

### Scope

The handle must name a live body of this world: a removal and a foreign world both throw, and name the handle.

**In[3]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const h = addBody(a, { type: 'dynamic', mass: 1 });
removeBody(a, h);
try { getMass(a, h); } catch (e) { console.log(e.name + ': ' + e.message); }
const b = createWorld({ dims: 2, gravity: [0, 0] });
try { getMass(b, h); } catch (e) { console.log(e.name + ': ' + e.message); }
```
**Out[3]=**
```text
RangeError: body handle 0 is stale or not from this world
RangeError: body handle 0 is stale or not from this world
```

`getBodyMassProperties(world, handle).mass` reads the same column, so the two agree exactly.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [0.5] });
console.log([String(getMass(world, body)), String(getBodyMassProperties(world, body).mass)].join(' '));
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
console.log(String(getMass(world, body)));
setAdditionalMass(world, body, 0);
console.log(String(getMass(world, body)));
```
**Out[5]=**
```text
7.25
5
```

`setBodyType` to a non-dynamic type parks the mass at `Infinity`; the return trip to `dynamic` refits it from the colliders.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, massOverride: 2 });
const before = String(getMass(world, body));
setBodyType(world, body, 'kinematic-velocity');
const parked = String(getMass(world, body));
setBodyType(world, body, 'dynamic');
const refit = String(getMass(world, body));
console.log([before, parked, refit].join(' '));
```
**Out[6]=**
```text
2 Infinity 2
```

### Possible Issues

A `mass` given on a body that is not dynamic is checked but silently ignored, with no error.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const mover = addBody(world, { type: 'kinematic-velocity', mass: 5, linearVelocity: [1, 0] });
console.log([getBodyType(world, mover), String(getMass(world, mover))].join(' '));
```
**Out[7]=**
```text
kinematic-velocity Infinity
```

A dynamic body with no mass source keeps `Infinity`, and an impulse on it changes no velocity: `getMass` is the warning sign.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ball = addBody(world, { type: 'dynamic' });
applyImpulse(world, ball, [10, 0]);
console.log([String(getMass(world, ball)), JSON.stringify(getLinearVelocity(world, ball))].join(' '));
```
**Out[8]=**
```text
Infinity [0,0]
```

## See Also

See [`getBodyMassProperties`](getBodyMassProperties.md) for the full mass and inertia response, [`setAdditionalMass`](setAdditionalMass.md) and [`getAdditionalMass`](getAdditionalMass.md) for extra loads on top of the collider aggregate, [`addCollider`](addCollider.md), [`setColliderMass`](setColliderMass.md) and [`setDensity`](setDensity.md) for the mass sources, [`setBodyType`](setBodyType.md) for the mobility changes that park and refit the mass, and [`removeBody`](removeBody.md) for stale handles.

[`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`setAdditionalMass`](setAdditionalMass.md) · [`getAdditionalMass`](getAdditionalMass.md) · [`addCollider`](addCollider.md) · [`setColliderMass`](setColliderMass.md) · [`setDensity`](setDensity.md) · [`setBodyType`](setBodyType.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L246`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L246)

<!-- END GENERATED -->
