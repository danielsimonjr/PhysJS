[PhysJS Reference](../../index.md) / [World](index.md) / addCollider

# addCollider

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:735`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L735)

**Usage**

```ts
addCollider(world, body, descriptor)
```

`addCollider(world, body, descriptor)` validates one `ColliderDescriptor` in full, attaches the shape to the body, updates its mass picture, and returns the new collider handle; a rejected descriptor or an unbalanced compound leaves the world unchanged.

## Import

```ts
import { addCollider } from '@danielsimonjr/physjs';
```

## Details

- `shape` is required and must name a type in the `SHAPES` catalog, with every parameter checked by its rule: a 3-D shape in a 2-D world throws `RangeError: sphere is a 3-D shape; this world is 2-D`, and the reverse names the 2-D shape; `radius: 0` throws `RangeError: sphere.radius must be a finite number > 0; got 0`.
- `density` is required: a finite number > 0, in kg/m^3. Omitting it throws `TypeError: density must be a number; got undefined`, and 0 throws `RangeError: density must be a finite number > 0; got 0`.
- Mass comes from MathTS `massProperties` for the shape and density. Rounded shapes (those with `borderRadius`) include the border by default; `massModel: 'full' | 'core'` selects between them, and `massModel: 'core'` on a rounded triangle stores a massless surface with `contributesMass: false`. `massModel: 'firstVertex'` needs a planar triangle and throws `RangeError: massModel firstVertex needs a planar triangle` otherwise. Any other `massModel` value on a shape without `borderRadius` throws `RangeError: massModel must be full or core on a rounded shape`.
- `triangle`, `segment2d`, `halfSpace` and `halfSpace2d` are surfaces: each stores `contributesMass: false` and contributes mass 0, rejects an explicit `contributesMass: true` with `RangeError: a surface collider cannot contribute mass`, and rejects `massOverride` with `RangeError: massOverride requires a solid collider`. A `halfSpace` on a dynamic body is only legal as a carrier with `massOverride` as a full `ColliderMassProperties` object; otherwise `addCollider` throws `RangeError: a dynamic half-space requires explicit mass and inertia`.
- On a dynamic body a mass-bearing collider replaces explicit `mass` and `inertia`: the body mass becomes the summed collider mass and the inertia the summed moments about the body origin. For a default (principal) body the compound must keep the body origin as centre of mass (`RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false`) and the body axes as principal axes (`RangeError: compound axes must be principal inertia axes; use contributesMass: false for explicit inertia`).
- On a `massFrame: 'automatic'` body `offset` recenters the body onto the compound's centre of mass instead of throwing; on a static or `kinematic-velocity` body the collider mass is recorded but the body mass stays untouched, and there is no balance check.
- `offset` is a body-local displacement in metres: `[x, y, z]` in a 3-D world, `[x, y]` in a 2-D world. It shifts the collider's inertia to the body origin with the parallel-axis theorem. `rotation` is the local orientation: a unit quaternion `[w, x, y, z]` in 3-D (normalized on input), `[angle]` about +z in 2-D. A rotated collider's inertia tensor is re-expressed along body axes; on a dynamic body its principal axes must then line up with the body's.
- `contributesMass: false` keeps the explicit `mass` of a dynamic body (no mass is added and no balance check runs). `sensor: true` stores an event-only collider: it produces `sensorBegin`/`sensorEnd` transitions instead of force-producing contacts and does not wake the body.
- `enabled` defaults to true; a disabled collider stays in the store with its mass and is skipped by contacts and queries until `setColliderEnabled` restores it. `collisionGroups` and `solverGroups` default to all-accept masks. `activeCollisionTypes`, `activeEvents` and `activeHooks` are bitwise OR masks. `contactSkin` is an outward stand-off in metres (>= 0); `contactForceThreshold` (N) and `hitSpeedThreshold` (m/s) gate contact events.
- Material fields default from `MATERIAL_FIELDS`: `friction` 0.5, `restitution` 0, `rollingResistance` 0, `rollingFriction` 0, `spinningFriction` 0. Each rule per field is `geometricMean` (friction) or `max` (the rest), and `combine` replaces per-field rules for this collider.
- `fixInternalEdges: true` suppresses internal contact normals between opted-in faceted parts of one body (box, rectangle, polygon, convex polyhedron) and throws `RangeError: fixInternalEdges needs a box, rectangle, polygon or convex polyhedron` on any other shape.
- Validation is atomic and ordered: object check, unknown keys (`TypeError: collider descriptor has no field "<key>"; known fields: shape, density, surfaceVelocity, combine, sensor, contactSkin, contactForceThreshold, hitSpeedThreshold, enabled, offset, rotation, massModel, massOverride, fixInternalEdges, contributesMass, oneSided, cornerPolicy, ghostBefore, ghostAfter, activeCollisionTypes, activeEvents, activeHooks, collisionGroups, solverGroups, friction, rollingResistance, rollingFriction, spinningFriction, restitution`), `shape` validation, then `density`, `massModel`, fixInternalEdges, surface rules, `massOverride`, mass ranges, the non-centred-shape check, `offset`/`rotation`, materials and interaction settings, then the compound mass balance. The collider handle is minted only after every check passes, so `getCollider(world, 1)` stays `undefined` after a rejected call.
- Every vector field takes an `ArrayLike<number>` (array or typed array). The handle is a sequential integer minted from 1 (`create-world` initializes `colliders.next` to 1), unique and not reused after `removeCollider`.
- A physical new collider (enabled, not a sensor) wakes its body. A sleeping body also wakes at once when the new collider's `contactSkin` or a half-space would reach its skin; bare unpadded solids defer wake propagation to the velocity phase.

### TypeScript signatures

```ts
function addCollider(world: World, body: BodyHandle, descriptor: ColliderDescriptor): ColliderHandle
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addColliders, createWorld, getBodyMassFrame, getCollider, getColliderPose, getPosition, getMass, removeBody, removeCollider, setDensity } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach a sphere with a material to a dynamic body and read the stored record back.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 2, friction: 0.8, restitution: 0.3 });
const record = getCollider(world, handle);
console.log(JSON.stringify([handle, record.shape, record.density, record.friction, record.restitution, record.mass > 0]));
console.log(getMass(world, body).toPrecision(6));
```
**Out[1]=**
```text
[1,{"type":"sphere","radius":0.5},2,0.8,0.3,true]
1.04720
```

A mass-bearing collider on a static body records its mass on the collider only; the body's mass column stays at the infinity placeholder.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static' });
const handle = addCollider(world, ground, { shape: { type: 'box', halfExtents: [10, 0.5, 10] }, density: 1000 });
console.log([getCollider(world, handle).mass.toPrecision(6), String(getMass(world, ground))].join(' '));
```
**Out[2]=**
```text
400000 Infinity
```

### Scope

In a 2-D world `offset` takes `[x, y]` and the collider mass is recorded but ignored on a kinematic body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const mover = addBody(world, { type: 'kinematic-velocity' });
const handle = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1, offset: [2, 3] });
const pose = getColliderPose(world, handle);
console.log([String(getMass(world, mover)), pose.position.join(','), getCollider(world, handle).offset.join(',')].join(' '));
```
**Out[3]=**
```text
Infinity 2,3 2,3,0
```

A shape's dimension must match the world's.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
try {
  addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
RangeError: sphere is a 3-D shape; this world is 2-D
```

On a `massFrame: 'automatic'` body an offset collider recenters the body onto the compound centre of mass and the collider stores a zero local offset.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const car = addBody(world, { type: 'dynamic', massFrame: 'automatic' });
addCollider(world, car, { shape: { type: 'circle', radius: 0.5 }, density: 2, offset: [-2, 3] });
const frame = getBodyMassFrame(world, car);
console.log([frame.position.join(','), getPosition(world, car).join(','), getCollider(world, 1).offset.join(',')].join(' '));
```
**Out[5]=**
```text
-2,3 -2,3 0,0,0
```

Surface shapes contribute no mass: the segment stores `contributesMass: false` and the dynamic body keeps its explicit mass.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 3 });
addCollider(world, body, { shape: { type: 'segment2d', vertices: [[-5, 0], [5, 0]] }, density: 1 });
const record = getCollider(world, 1);
console.log([record.contributesMass === false, String(getMass(world, body))].join(' '));
```
**Out[6]=**
```text
true 3
```

### Properties and Relations

A mass-bearing collider replaces the explicit mass of a dynamic body with the geometry-derived value.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 5 });
const before = String(getMass(world, body));
addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 2 });
console.log([before, getMass(world, body).toPrecision(6)].join(' '));
```
**Out[7]=**
```text
5 1.04720
```

Handles are minted in order, so `addCollider` is exactly `addColliders(world, body, [descriptor])` on a one-element array.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const a = addColliders(world, body, [{ shape: { type: 'sphere', radius: 1 }, density: 1 }])[0];
const b = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
console.log([a, b].join(' '));
```
**Out[8]=**
```text
1 2
```

Removing the only mass-bearing collider recomputes the compound, and the body returns to its infinity placeholder mass.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 2 });
removeCollider(world, handle);
console.log(String(getMass(world, body)));
```
**Out[9]=**
```text
Infinity
```

A `sensor: true` collider with `contributesMass: false` adds an event-only probe and leaves the explicit mass in place.

**In[10]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 5 });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true, contributesMass: false });
console.log([String(getMass(world, body)), getCollider(world, handle).sensor].join(' '));
```
**Out[10]=**
```text
5 true
```

`setDensity` re-derives the collider mass and the body total in place, without replacing the handle.

**In[11]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
const handle = addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 2 });
const before = getMass(world, body).toPrecision(6);
setDensity(world, handle, 4);
console.log([before, getMass(world, body).toPrecision(6)].join(' '));
```
**Out[11]=**
```text
1.04720 2.09440
```

### Possible Issues

Every rule violation throws before the handle is minted, so `getCollider` stays `undefined` with the world unchanged.

**In[12]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (descriptor) => {
  try {
    addCollider(world, body, descriptor);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt({ shape: { type: 'sphere', radius: 0.5 }, density: 2, bounce: 1 });
attempt({ shape: { type: 'sphere', radius: 0.5 } });
attempt({ shape: { type: 'sphere', radius: 0 }, density: 1 });
attempt({ shape: { type: 'sphere', radius: 0.5 }, density: 0 });
attempt({ shape: { type: 'sphere', radius: 0.5 }, density: 1, massModel: 'core' });
attempt({ shape: { type: 'sphere', radius: 0.5 }, density: 1, massModel: 'firstVertex' });
console.log(getCollider(world, 1) ?? 'none');
```
**Out[12]=**
```text
TypeError: collider descriptor has no field "bounce"; known fields: shape, density, surfaceVelocity, combine, sensor, contactSkin, contactForceThreshold, hitSpeedThreshold, enabled, offset, rotation, massModel, massOverride, fixInternalEdges, contributesMass, oneSided, cornerPolicy, ghostBefore, ghostAfter, activeCollisionTypes, activeEvents, activeHooks, collisionGroups, solverGroups, friction, rollingResistance, rollingFriction, spinningFriction, restitution
TypeError: density must be a number; got undefined
RangeError: sphere.radius must be a finite number > 0; got 0
RangeError: density must be a finite number > 0; got 0
RangeError: massModel must be full or core on a rounded shape
RangeError: massModel firstVertex needs a planar triangle
none
```

On a default (principal) body `addCollider` with one offset part, or a part rotated away from the body axes, breaks the compound balance and throws.

**In[13]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1, offset: [1, 0, 0] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  addCollider(world, body, { shape: { type: 'box', halfExtents: [0.5, 0.25, 0.1] }, density: 1, rotation: [Math.cos(Math.PI / 8), 0, 0, Math.sin(Math.PI / 8)] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[13]=**
```text
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
RangeError: compound axes must be principal inertia axes; use contributesMass: false for explicit inertia
```

Surface shapes accept no mass contribution: `contributesMass: true` and `massOverride` throw, and a half-space on a dynamic body needs full explicit properties.

**In[14]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 3 });
const attempt = (descriptor) => {
  try {
    addCollider(world, body, descriptor);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt({ shape: { type: 'segment2d', vertices: [[-5, 0], [5, 0]] }, density: 1, contributesMass: true });
attempt({ shape: { type: 'segment2d', vertices: [[-5, 0], [5, 0]] }, density: 1, massOverride: 2 });
attempt({ shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
console.log(String(getMass(world, body)));
```
**Out[14]=**
```text
RangeError: a surface collider cannot contribute mass
RangeError: massOverride requires a solid collider
RangeError: a dynamic half-space requires explicit mass and inertia
3
```

A stale body handle is rejected before the descriptor is read.

**In[15]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, body);
try {
  addCollider(world, body, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[15]=**
```text
RangeError: body handle 0 is stale or not from this world
```

## See Also

See [`addColliders`](addColliders.md) for attaching several parts balanced at once, [`removeCollider`](removeCollider.md) and [`setColliderShapes`](setColliderShapes.md) for later edits, [`setDensity`](setDensity.md) and [`setColliderMass`](setColliderMass.md) for mass changes, [`getCollider`](getCollider.md), [`getColliderPose`](getColliderPose.md) and [`getColliderPlacement`](getColliderPlacement.md) for reading a collider back, and [`setAdditionalMass`](setAdditionalMass.md) for extra mass without collision geometry.

[`addColliders`](addColliders.md) · [`removeCollider`](removeCollider.md) · [`setDensity`](setDensity.md) · [`setColliderMass`](setColliderMass.md) · [`getCollider`](getCollider.md) · [`getColliderPose`](getColliderPose.md) · [`getColliderPlacement`](getColliderPlacement.md) · [`setAdditionalMass`](setAdditionalMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L735`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/colliders.ts#L735)

<!-- END GENERATED -->
