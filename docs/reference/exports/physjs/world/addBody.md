[PhysJS Reference](../../index.md) / [World](index.md) / addBody

# addBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L120)

**Usage**

```ts
addBody(world, descriptor)
```

`addBody(world, descriptor)` checks the whole descriptor first, allocates one body slot of the given type, writes every body field (the given values, else the `BODY_FIELDS` defaults), and returns the body's generation-tagged handle; a rejected descriptor leaves the world unchanged.

## Import

```ts
import { addBody } from '@danielsimonjr/physjs';
```

## Details

- `type` is required and names one model in the `BODY_TYPES` catalog: `static` (does not integrate velocity, no mass response), `dynamic` (integrates velocity and responds to gravity, forces and contacts), `kinematic-position` (does not integrate; moved by kinematic targets), `kinematic-velocity` (integrates velocity from its own value, no mass response). An unknown name throws `RangeError: body type must be one of static, dynamic, kinematic-position, kinematic-velocity; got <name>`.
- Every other field is optional. The fields a descriptor may set, with units: `position` (world, m), `rotation` (unit quaternion `[w, x, y, z]`; `[angle]` about +z in 2-D), `linearVelocity` (m/s), `angularVelocity` (rad/s; the scalar z component in 2-D), `mass` (kg, scalar), `inertia` (principal moments about the centre of mass, kg m^2, along the body axes; the scalar moment about z in 2-D), `linearDamping` and `angularDamping` (1/s, >= 0, scalar), `gravityScale` (multiplier on world gravity; 0 is weightless, negative inverts), `enabled` and `massFrame`.
- Omitted fields take the `BODY_FIELDS` initial values: position `[0, 0, 0]`, rotation `[1, 0, 0, 0]`, both velocities zero, mass `Infinity`, inertia `[Infinity, Infinity, Infinity]`, both damping coefficients 0, `gravityScale` 1, `enabled` true and `massFrame` principal (no recorded mass frame).
- A dynamic body takes its mass and inertia from `addCollider` (shape and density, through MathTS `massProperties`) or from explicit `mass` and `inertia`. Until one of those supplies them, the mass stays `Infinity` and the body does not respond to impulses and contacts. On a body that is not dynamic, given `mass` and `inertia` are checked but silently ignored: the columns keep their infinity defaults.
- A velocity field must be zero on a body type that does not integrate it (`static`, `kinematic-position`); an all-zero velocity is accepted. Non-zero throws `RangeError: <name> must be zero on a <type> body, which does not integrate velocity`.
- `rotation` is normalized on input with MathTS `quaternionNormalize`; a zero quaternion throws `RangeError: rotation must be a non-zero quaternion [w, x, y, z]`.
- In a `dims: 2` world every field takes its planar form: vectors `[x, y]`, the rotations an angle about +z, the angular velocity one number, and the inertia one moment about z (the other two axes are locked by infinite inertia). The stored 3-D form lifts from the 2-D form with z = 0.
- `enabled: false` creates a paused body: it stays in the store and `bodyHandles` lists it, but `step`, collision detection, CCD and live queries skip it until `setBodyEnabled` resumes it.
- `massFrame: 'automatic'` records the authored origin frame (position `[0, 0, 0]`, rotation identity) when the body is created; `addCollider` and mass edits then recenter the body automatically while collider transforms stay relative to that authored frame. The default `'principal'` reorients the body onto the collider-derived principal axes instead.
- The handle packs the slot index and the slot's generation counter into the safe integer `generation * 2^24 + slot`; a fresh world mints handles 0, 1, 2, .... The store doubles its capacity in `addBody` when a slot overflows, and one world holds at most `MAX_BODIES` = 2^24 bodies.
- Validation order: object check, unknown keys, `enabled` boolean (`TypeError: body enabled must be boolean`), `massFrame` value (`TypeError: massFrame must be principal or automatic`), the type name, then each present field in table order. A non-object descriptor throws `TypeError: body descriptor must be an object; got <value>`; an unknown key throws `TypeError: body descriptor has no field "<key>"; known fields: type, enabled, massFrame, position, rotation, linearVelocity, angularVelocity, mass, inertia, linearDamping, angularDamping, gravityScale`.
- Field rules (from `VALUE_RULES`): position, rotation and both velocities finite; mass a finite number > 0; inertia a number > 0 per component (`Infinity` allowed, which locks that axis); damping a finite number >= 0; `gravityScale` finite. Scalar fields (`mass`, the damping coefficients, `gravityScale`) must be plain numbers, not arrays.
- Because the whole descriptor is checked before `allocateSlot` runs, any rejection is atomic: `bodyCount` and the snapshot stay unchanged. After a successful `addBody` the derived columns hold the reciprocals: `inverseMass = 1 / mass` (0 on an infinite mass) and `inverseInertia = 1 / inertia` per component.

### TypeScript signatures

```ts
function addBody(world: World, descriptor: BodyDescriptor): BodyHandle
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, bodyCount, createWorld, getAngularVelocity, getBodyType, getLinearVelocity, getMass, getPosition, getRotation, hasBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Add a dynamic body with an explicit pose and velocities, and read every field back.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ball = addBody(world, { type: 'dynamic', mass: 2, position: [0, 5, 0], linearVelocity: [1, 0, 0], angularVelocity: [0, 0, 2] });
console.log(JSON.stringify([ball, getPosition(world, ball), getLinearVelocity(world, ball), getAngularVelocity(world, ball), bodyCount(world)]));
```
**Out[1]=**
```text
[0,[0,5,0],[1,0,0],[0,0,2],1]
```

A static body with every field omitted: the defaults give type static, position, rotation and infinite mass.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'static' });
console.log(JSON.stringify([h, getBodyType(world, h), getPosition(world, h), getRotation(world, h)]));
console.log(String(getMass(world, h)));
```
**Out[2]=**
```text
[0,"static",[0,0,0],[1,0,0,0]]
Infinity
```

### Scope

In a 2-D world the descriptor takes the planar forms: position `[x, y]`, rotation `[angle]` about +z, angular velocity `[omega]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1, position: [3, 1], rotation: [0], angularVelocity: [0.5] });
console.log(JSON.stringify([getPosition(world, h), getRotation(world, h), getAngularVelocity(world, h)]));
```
**Out[3]=**
```text
[[3,1],[0],[0.5]]
```

A velocity must be all-zero on a body type that does not integrate it; a non-zero one throws and names the field.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'static', linearVelocity: [0, 0, 0] });
try {
  addBody(world, { type: 'static', linearVelocity: [1, 0, 0] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[4]=**
```text
RangeError: linearVelocity must be zero on a static body, which does not integrate velocity
```

`massFrame: 'automatic'` records the authored origin frame (identity pose) as the centre for every automatic recentering.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
addBody(world, { type: 'dynamic', mass: 1 });
const had = world.bodies.massFrames === undefined;
const auto = addBody(world, { type: 'dynamic', mass: 1, massFrame: 'automatic' });
const frame = world.bodies.massFrames.get(auto);
console.log(JSON.stringify([had, frame.position, frame.rotation, world.bodies.massFrames.size]));
```
**Out[5]=**
```text
[true,[0,0,0],[1,0,0,0],1]
```

### Properties and Relations

A dynamic body with no explicit mass gets its mass from its colliders: `Infinity` is the placeholder until `addCollider` writes the geometry-derived value.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ball = addBody(world, { type: 'dynamic' });
const before = getMass(world, ball);
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 2 });
const after = getMass(world, ball);
console.log([String(before), after > 0 && after < Infinity].join(' '));
```
**Out[6]=**
```text
Infinity true
```

`gravityScale` defaults to 1, so a dynamic body accelerates at the world gravity; scale 0 removes the gravity acceleration.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -1, 0] });
const normal = addBody(world, { type: 'dynamic', mass: 1 });
const weightless = addBody(world, { type: 'dynamic', mass: 1, gravityScale: 0 });
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, normal), getLinearVelocity(world, weightless)]));
```
**Out[7]=**
```text
[[0,-0.1,0],[0,0,0]]
```

### Possible Issues

Every rule violation throws before the slot allocation, so the world stays unchanged; the error names the offending field.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const attempt = (descriptor) => {
  try {
    addBody(world, descriptor);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt({ type: 'ghost' });
attempt({ type: 'dynamic', mass: 0 });
attempt({ type: 'static', position: [1, 2] });
attempt({ type: 'dynamic', mass: 1, inertia: [1, 0, 1] });
attempt({ type: 'static', centerOfMass: [0, 0, 0] });
attempt({ type: 'dynamic', massFrame: 'bogus' });
attempt({ type: 'dynamic', enabled: 1 });
console.log(bodyCount(world));
```
**Out[8]=**
```text
RangeError: body type must be one of static, dynamic, kinematic-position, kinematic-velocity; got ghost
RangeError: mass must be a finite number > 0; got 0
TypeError: position must be an array of 3 numbers; got [1,2]
RangeError: inertia[1] must be a number > 0 (Infinity allowed); got 0
TypeError: body descriptor has no field "centerOfMass"; known fields: type, enabled, massFrame, position, rotation, linearVelocity, angularVelocity, mass, inertia, linearDamping, angularDamping, gravityScale
TypeError: massFrame must be principal or automatic
TypeError: body enabled must be boolean
0
```

The rotation is normalized on input, but the all-zero quaternion has no direction: it throws instead.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
try {
  addBody(world, { type: 'static', rotation: [0, 0, 0, 0] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: rotation must be a non-zero quaternion [w, x, y, z]
```

`mass` on a body that is not dynamic is silently ignored, with no error: the body keeps infinite mass.

**In[10]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'static', mass: 5, gravityScale: 3 });
console.log([getBodyType(world, h), String(getMass(world, h))].join(' '));
```
**Out[10]=**
```text
static Infinity
```

## See Also

See [`createWorld`](createWorld.md) for the world `addBody` fills, [`addCollider`](addCollider.md) for the densified shape mass of a dynamic body, [`setBodyEnabled`](setBodyEnabled.md) for pausing and resuming, [`removeBody`](removeBody.md) for stale handles, and [`getMass`](getMass.md), [`getBodyType`](getBodyType.md) and [`hasBody`](hasBody.md) for reading a body back.

[`createWorld`](createWorld.md) · [`addCollider`](addCollider.md) · [`setBodyEnabled`](setBodyEnabled.md) · [`removeBody`](removeBody.md) · [`getMass`](getMass.md) · [`getBodyType`](getBodyType.md) · [`hasBody`](hasBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L120)

<!-- END GENERATED -->
