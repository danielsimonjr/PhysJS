[PhysJS Reference](../../index.md) / [World](index.md) / setDensity

# setDensity

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1051`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1051)

**Usage**

```ts
setDensity(world, handle, density)
```

`setDensity(world, handle, density)` changes one collider's density in place: it rescales or rebuilds the collider's mass, inertia and the owner body's mass picture while keeping the handle, geometry, pose, material and contact pairs untouched.

## Import

```ts
import { setDensity } from '@danielsimonjr/physjs';
```

## Details

- `density` is a finite number > 0, in kg/m^3 (or kg/m^2 for planar surfaces in 2-D). A non-number throws `TypeError: density must be a number; got <typeof>`, and 0, a negative value, NaN or Infinity throw `RangeError: density must be a finite number > 0; got <value>`, all naming `density`.
- The edit is validated atomically. A stale, removed or foreign collider handle throws `RangeError: collider handle N is not live in this world`, a packed voxel collider throws `RangeError: edit the parent voxel grid instead of its packed collider`, and every check runs before any store write, so a rejected call leaves the record, the body's mass picture and the handle unchanged.
- On a collider without a mass override on a body without a recorded mass frame, mass, each inertia entry and `crossInertia` (when present) scale by `density / old.density`; in 2-D the first two inertia entries are Infinity placeholders and are exempt from the finite check (`colliders.ts:1067`, `colliders.ts:1072`). The compound is then re-aggregated, so `getMass` and the body's principal inertia update at once.
- If the collider carries `massOverride`, or the body carries a recorded mass frame, the edit reroutes through the shape-edit path and rebuilds mass from geometry at the new density: the override drops (`massOverride` reads `undefined` afterward) and the rebuilt record stores the density (verified by the `reset` captures in `collider-inertia.test.ts:116`).
- After scaling, the mass must stay finite, every checked inertia entry must stay finite, and a formerly positive mass must not underflow to 0, otherwise the call throws `RangeError: density out of range`.
- Editing one part of a balanced compound on a default (principal) body shifts the compound's centre of mass and throws `RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false`; on a `massFrame: 'automatic'` body the body recenters onto the new centre instead.
- A `contributesMass: false` collider scales only its stored record; no body mass picture is rebuilt and no balance check runs.
- Geometry, offset, rotation, material, interaction masks and the handle are untouched; the body's cached contact impulses clear and physical colliders wake their bodies through the re-aggregation.
- The edit composes with `setAdditionalMass`: extra mass added on the body survives the rebuild and the mass frame re-averages the centres (`additional-mass.test.ts:113`).
- Companions: `setColliderMass` pins an explicit override (use `setDensity` to reset it), `setColliderShapes` takes a `density` field for compound edits, and `getCollider` / `getMass` read the result back.

### TypeScript signatures

```ts
function setDensity(world: World, handle: ColliderHandle, density: number): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addColliders, addVoxelGrid, applyAngularImpulse, createWorld, getAngularVelocity, getBodyMassFrame, getCollider, getMass, getVoxelColliders, removeCollider, setAdditionalMass, setColliderMass, setDensity } from '@danielsimonjr/physjs';
```

### Basic Examples

Change a sphere's density and read the record and the body mass back; mass and inertia scale with the density.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 2 });
const before = getCollider(world, handle);
setDensity(world, handle, 4);
const after = getCollider(world, handle);
console.log([before.density, before.mass.toPrecision(6), before.inertia[0].toPrecision(6)].join(' '));
console.log([after.density, after.mass.toPrecision(6), after.inertia[0].toPrecision(6)].join(' '));
console.log(getMass(world, body).toPrecision(6));
```
**Out[1]=**
```text
2 1.04720 0.104720
4 2.09440 0.209440
2.09440
```

Doubling the density of a 2-D rectangle doubles both the body mass and the planar moment of inertia.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [1, 2] }, density: 1 });
console.log([getMass(world, body).toPrecision(6), getCollider(world, handle).inertia[2].toPrecision(6)].join(' '));
setDensity(world, handle, 2);
console.log([getMass(world, body).toPrecision(6), getCollider(world, handle).inertia[2].toPrecision(6)].join(' '));
```
**Out[2]=**
```text
8.00000 13.3333
16.0000 26.6667
```

### Scope

A density edit is a live physical change: at double density the same angular impulse produces half the angular velocity.

**In[3]:=**
```ts
const worldA = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(worldA, { type: 'dynamic' });
const ah = addCollider(worldA, a, { shape: { type: 'circle', radius: 1 }, density: 1 });
applyAngularImpulse(worldA, a, [2]);
const worldB = createWorld({ dims: 2, gravity: [0, 0] });
const b = addBody(worldB, { type: 'dynamic' });
const bh = addCollider(worldB, b, { shape: { type: 'circle', radius: 1 }, density: 1 });
setDensity(worldB, bh, 2);
applyAngularImpulse(worldB, b, [2]);
console.log([getAngularVelocity(worldA, a)[0].toPrecision(6), getAngularVelocity(worldB, b)[0].toPrecision(6)].join(' '));
```
**Out[3]=**
```text
1.27324 0.636620
```

On a `massFrame: 'automatic'` body a density edit keeps the compound centre of mass; the recentered pose does not move.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, offset: [1, 0] });
console.log([getMass(world, body).toPrecision(6), getBodyMassFrame(world, body).position.join(',')].join(' '));
setDensity(world, handle, 3);
console.log([getMass(world, body).toPrecision(6), getBodyMassFrame(world, body).position.join(',')].join(' '));
```
**Out[4]=**
```text
3.14159 1,0
9.42478 1,0
```

### Properties and Relations

The edit composes with `setAdditionalMass`: added mass survives the rebuild and the mass frame re-averages the centres.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 / Math.PI, offset: [-1, 0] });
setAdditionalMass(world, body, { mass: 1, centroid: [1, 0], inertia: [2] });
console.log(getMass(world, body).toPrecision(6));
setDensity(world, handle, 3 / Math.PI);
console.log([getMass(world, body).toPrecision(6), getBodyMassFrame(world, body).position[0].toPrecision(6)].join(' '));
setAdditionalMass(world, body, 0);
console.log(getMass(world, body).toPrecision(6));
```
**Out[5]=**
```text
2.00000
4.00000 -0.500000
3.00000
```

Mass and inertia scale by the same factor, so the radius of gyration sqrt(I/m) is preserved.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const gyration = (h) => Math.sqrt(getCollider(world, h).inertia[2] / getMass(world, body)).toPrecision(6);
console.log(gyration(handle));
setDensity(world, handle, 4);
console.log(gyration(handle));
```
**Out[6]=**
```text
0.707107
0.707107
```

After `setColliderMass` pins an override, `setDensity` resets it: mass rebuilds from the geometry at the new density.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'box', halfExtents: [1, 2, 3] }, density: 1 });
setColliderMass(world, handle, 7);
console.log(getMass(world, body).toPrecision(6));
setDensity(world, handle, 2);
const record = getCollider(world, handle);
console.log([getMass(world, body).toPrecision(6), record.density.toPrecision(6), String(record.massOverride === undefined), record.inertia[2].toPrecision(6)].join(' '));
```
**Out[7]=**
```text
7.00000
96.0000 2.00000 true 160.000
```

### Possible Issues

The density value itself is the first gate: every non-positive, non-finite or non-number value throws and the record stays at density 1.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const attempt = (value) => {
  try {
    setDensity(world, handle, value);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(0);
attempt(-3);
attempt(NaN);
attempt(Infinity);
attempt('2');
console.log(getCollider(world, handle).density);
```
**Out[8]=**
```text
RangeError: density must be a finite number > 0; got 0
RangeError: density must be a finite number > 0; got -3
RangeError: density must be a finite number > 0; got NaN
RangeError: density must be a finite number > 0; got Infinity
TypeError: density must be a number; got string
1
```

A handle no longer live in the world is rejected before the density is read.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
removeCollider(world, handle);
try {
  setDensity(world, handle, 2);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: collider handle 1 is not live in this world
```

Raising one part of a balanced compound on a principal body shifts the centre of mass and throws; the body mass stays untouched.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handles = addColliders(world, body, [
  { shape: { type: 'rectangle', halfExtents: [1, 2] }, density: 1, offset: [1, 0] },
  { shape: { type: 'rectangle', halfExtents: [1, 2] }, density: 1, offset: [-1, 0] },
]);
try {
  setDensity(world, handles[0], 2);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(getMass(world, body).toPrecision(6));
```
**Out[10]=**
```text
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
16.0000
```

A scaled mass that overflows, and a formerly positive mass that underflows to 0, throw before any store write.

**In[11]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const tiny = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [1, 2] }, density: 1e-300 });
const huge = addCollider(world, body, { shape: { type: 'rectangle', halfExtents: [1, 2] }, density: 1e300 });
try {
  setDensity(world, tiny, 1e300);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  setDensity(world, huge, 1e-300);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log([getCollider(world, tiny).density, getCollider(world, huge).density].join(' '));
```
**Out[11]=**
```text
RangeError: density out of range
RangeError: density out of range
1e-300 1e+300
```

## See Also

Companions: `setColliderMass` pins an explicit mass override that `setDensity` resets, `setColliderShapes` takes a `density` field for compound edits, and `getCollider` / `getMass` read the result back.

[`setColliderMass`](setColliderMass.md) · [`setColliderShapes`](setColliderShapes.md) · [`getCollider`](getCollider.md) · [`getMass`](getMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1051`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L1051)

<!-- END GENERATED -->
