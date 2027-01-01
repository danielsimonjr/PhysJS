[PhysJS Reference](../../index.md) / [World](index.md) / setMassProperties

# setMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:257`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/functions/src/world/mobility.ts#L257)

**Usage**

```ts
setMassProperties(world, body, mass, inertia, options?)
```

`setMassProperties(world, body, mass, inertia, options?)` sets the mass, in kg, and the inertia, in kg m^2, of a dynamic body.

## Import

```ts
import { setMassProperties } from '@danielsimonjr/physjs';
```

## Details

- `inertia` is `[Iz]` in 2-D. In 3-D it is the 3 principal moments `[Ix, Iy, Iz]` in the frame of `getRotation`, or a full tensor of 9 numbers, row by row, in the authored body frame.
- The function changes a full tensor to principal moments and a mass frame. `getRotation` then gives the principal axes. The authored pose from `getBodyOriginPose` stays.
- The values replace the values from the colliders. The next change of a mass-bearing collider computes them from the colliders again, unless that change uses `updateMass: false`.
- A mass of 0 or `Infinity` makes a body that can only turn. Forces, impulses and gravity do not change its linear velocity, and `getMass` gives `Infinity`.
- With a moment of 0 or `Infinity`, torques and impulses cannot change the spin about that principal axis. The same is true for a direction in which a full tensor has no inertia. A spin that exists continues.
- `options.singular` is `"pseudoinverse"` by default: only the axes without a usable moment have no response. With `"zero"`, one such axis in 3-D removes the response about all axes.
- `options.centerOfMass` is the centre of mass in the authored body frame, in metres. The value of `getPosition` moves to that point, and the authored pose stays. Without this option the centre of mass does not change.
- A tensor or a `centerOfMass` that changes the mass frame has the same effect as `massFrame: "automatic"`: later changes of mass-bearing colliders move the frame to their centre of mass.
- When you supply three principal moments to `setMassProperties`, the existing mass-frame orientation stays. The moments use its axes.
- In 3-D, `rawInertiaTensor` is the optional symmetric tensor in body coordinates, given as rows. An authored full tensor or a moment vector with a zero or infinite moment can supply this property.
- If the mass frame is turned and a moment is `Infinity`, there is no finite matrix in body coordinates. The `rawInertiaTensor` property is absent. With aligned frames, the raw diagonal can include `Infinity`.
- Each call replaces or clears the earlier raw tensor.
- When Box replay applies a recorded mass command, the command clears the earlier `rawInertiaTensor`.
- The body wakes, and its stored contact impulses are cleared. The velocities do not change.
- The function does not check if the moments are possible for a real body. It checks only that a full tensor is symmetric and positive semidefinite.
- A negative or `NaN` mass or moment throws a `RangeError`. So does a mass that is too small to invert, a full tensor that is not finite, not symmetric or not positive semidefinite, an unknown `singular` name, and a body that is not dynamic.
- A value of the wrong type or length, or an unknown option, throws a `TypeError`.
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws `RangeError: body handle <h> is not a live body in this world`.

### TypeScript signatures

```ts
function setMassProperties(world: World, body: BodyHandle, mass: number, inertia: NumericInput, options?: MassPropertiesOptions): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyAngularImpulse, applyForce, createWorld, getAngularVelocity, getBodyMassProperties, getBodyOriginPose, getLinearVelocity, getMass, getPosition, getRotation, setDensity, setMassProperties, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Set 4 kg and 2 kg m^2.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
setMassProperties(world, body, 4, [2]);
const { mass, principalInertia } = getBodyMassProperties(world, body);
assert.deepEqual([mass, principalInertia], [4, [2]]);
console.log(mass, principalInertia);
```
**Out[1]=**
```text
4 [2]
```

### Scope

In 3-D, infinite moments about x and z let the body turn only about its y axis.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
setMassProperties(world, body, 1, [Infinity, 2, Infinity]);
applyAngularImpulse(world, body, [4, 4, 4]);
const w = getAngularVelocity(world, body);
assert.deepEqual(w, [0, 2, 0]);
console.log(w);
```
**Out[2]=**
```text
[0,2,0]
```

Set a full tensor. The principal moments are 1, 2 and 4 kg m^2, and `rawInertiaTensor` gives the authored rows.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
setMassProperties(world, body, 2, [1, 0, 0, 0, 3, 1, 0, 1, 3]);
const { rawInertiaTensor, principalInertia } = getBodyMassProperties(world, body);
const moments = principalInertia.toSorted((a, b) => a - b);
assert.deepEqual(rawInertiaTensor, [[1, 0, 0], [0, 3, 1], [0, 1, 3]]);
assert.ok([1, 2, 4].every((x, i) => Math.abs(moments[i] - x) < 1e-9));
console.log(rawInertiaTensor, moments.map((x) => x.toFixed(6)));
```
**Out[3]=**
```text
[[1,0,0],[0,3,1],[0,1,3]] ["1.000000","2.000000","4.000000"]
```

An infinite moment in a turned mass frame leaves the frame in place and clears the raw tensor.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const inertiaTensor = [1, 0, 0, 0, 3, 1, 0, 1, 3];
const body = addBody(world, { type: 'dynamic', mass: 1, inertiaTensor });
const before = getRotation(world, body);
assert.ok(before.slice(1).some((component) => Math.abs(component) > 1e-9));
assert.ok('rawInertiaTensor' in getBodyMassProperties(world, body));
setMassProperties(world, body, 1, [Infinity, 3, 5]);
const after = getBodyMassProperties(world, body);
assert.deepEqual(getRotation(world, body), before);
assert.deepEqual(after.principalInertia, [Infinity, 3, 5]);
const hasRawTensor = 'rawInertiaTensor' in after;
assert.equal(hasRawTensor, false);
console.log(String(after.principalInertia[0]), hasRawTensor);
```
**Out[4]=**
```text
Infinity false
```

Move the centre of mass 1 m along x. `getPosition` changes from `[5, 0]` to `[6, 0]`, and the authored origin stays at `[5, 0]`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, position: [5, 0] });
setMassProperties(world, body, 2, [1], { centerOfMass: [1, 0] });
const centre = getPosition(world, body);
const origin = getBodyOriginPose(world, body).position;
assert.deepEqual([centre, origin], [[6, 0], [5, 0]]);
console.log(centre, origin);
```
**Out[5]=**
```text
[6,0] [5,0]
```

### Properties and Relations

A force of 8 N on 4 kg gives 2 m/s after 1 s.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setMassProperties(world, body, 4, [1]);
applyForce(world, body, [8, 0]);
step(world, 1);
const v = getLinearVelocity(world, body);
assert.deepEqual(v, [2, 0]);
console.log(v);
```
**Out[6]=**
```text
[2,0]
```

Compare the two `singular` values for the moments `[1, 0, 4]`. The inverse moments are `[1, 0, 0.25]` with `"pseudoinverse"` and `[0, 0, 0]` with `"zero"`.

**In[7]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
const inverses = ['pseudoinverse', 'zero'].map((singular) => {
  setMassProperties(world, body, 1, [1, 0, 4], { singular });
  return getBodyMassProperties(world, body).inversePrincipalInertia;
});
assert.deepEqual(inverses, [[1, 0, 0.25], [0, 0, 0]]);
console.log(inverses);
```
**Out[7]=**
```text
[[1,0,0.25],[0,0,0]]
```

### Possible Issues

A later collider edit removes the values. The mass changes from 50 kg to 2 kg.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const h = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [0.5, 0.5] }, density: 1 });
setMassProperties(world, body, 50, [1]);
const set = getMass(world, body);
setDensity(world, h, 2);
const edited = getMass(world, body);
assert.deepEqual([set, edited], [50, 2]);
console.log([set, edited]);
```
**Out[8]=**
```text
[50,2]
```

A mass of 0 does not make a light body. The mass reads as `Infinity`, and gravity and an 8 N force leave the velocity at `[0, 0]`. An angular impulse of 4 N m s still gives 2 rad/s.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const wheel = addBody(world, { type: 'dynamic' });
setMassProperties(world, wheel, 0, [2]);
applyForce(world, wheel, [8, 0]);
applyAngularImpulse(world, wheel, [4]);
step(world, 1);
const v = getLinearVelocity(world, wheel).map((x) => x + 0);
const w = getAngularVelocity(world, wheel);
const mass = getMass(world, wheel);
assert.equal(mass, Infinity);
assert.deepEqual([v, w], [[0, 0], [2]]);
console.log(String(mass), v, w);
```
**Out[9]=**
```text
Infinity [0,0] [2]
```

Three ordinary moments clear the authored tensor. The first record has the entry 3 kg m^2, and the second record has no `rawInertiaTensor`.

**In[10]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'dynamic' });
setMassProperties(world, body, 1, [1, 0, 0, 0, 3, 1, 0, 1, 3]);
const first = getBodyMassProperties(world, body);
setMassProperties(world, body, 1, [1, 2, 4]);
const second = getBodyMassProperties(world, body);
assert.equal(first.rawInertiaTensor[1][1], 3);
assert.equal('rawInertiaTensor' in second, false);
console.log(first.rawInertiaTensor[1][1], 'rawInertiaTensor' in second);
```
**Out[10]=**
```text
3 false
```

A handle carries no world identity. The handle from world `a` changes the unrelated first body of world `b` to 9 kg.

**In[11]:=**
```ts
const a = createWorld({ dims: 2, gravity: [0, 0] });
const b = createWorld({ dims: 2, gravity: [0, 0] });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
const other = addBody(b, { type: 'dynamic', mass: 1 });
setMassProperties(b, fromA, 9, [1]);
const masses = [getMass(a, fromA), getMass(b, other)];
assert.deepEqual(masses, [1, 9]);
console.log(masses);
```
**Out[11]=**
```text
[1,9]
```

## See Also

See [`getBodyMassProperties`](../dynamics/getBodyMassProperties.md), [`getMass`](getMass.md), [`setAdditionalMass`](setAdditionalMass.md) to add to the collider mass, and [`setDensity`](setDensity.md).

[`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`getMass`](getMass.md) · [`setAdditionalMass`](setAdditionalMass.md) · [`setDensity`](setDensity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L257`](https://github.com/danielsimonjr/PhysJS/blob/1f192722cc935fb4669351a697abcc017e898335/functions/src/world/mobility.ts#L257)

<!-- END GENERATED -->
