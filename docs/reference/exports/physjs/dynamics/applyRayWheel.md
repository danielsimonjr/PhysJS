[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyRayWheel

# applyRayWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:563`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/controller.ts#L563)

**Usage**

```ts
applyRayWheel(world, chassis, wheel)
```

`applyRayWheel(world, chassis, wheel)` applies a ray-cast wheel's spring-damper suspension load and friction-limited tyre forces to a dynamic 3-D chassis before the next step, and returns the `WheelContact` that produced them, or `undefined` when the suspension ray finds no surface.

## Import

```ts
import { applyRayWheel } from '@danielsimonjr/physjs';
```

## Details

- The wheel is defined in chassis coordinates. `anchor` is the suspension top point (m), `direction` the suspension axis cast downward, and `forward` the travel direction. All three follow the chassis rotation. `radius` and `restLength` are lengths (m), `stiffness` is N/m, `damping` and `cornering` are N s/m, `friction` is dimensionless, `drive` (N, positive along `forward`) and `brake` (N s/m) default to zero.
- The suspension casts one ray from the world `anchor` along the chassis `direction` for `radius + restLength` m, excluding the chassis itself and all sensors. With no hit the function applies nothing and returns `undefined`.
- Suspension: `compression = min(restLength, radius + restLength - hit.distance)` (m) and `normalLoad = max(0, stiffness * compression - damping * dot(v, n))` (N), where `n` is the surface normal (facing the ray origin) and `v` is the velocity of the chassis relative to the support body at the hit point. Closing motion (`dot(v, n) < 0`) raises the load; separating motion lowers it, to a floor of zero.
- Traction acts on the plane the ray hit. The forward force is `drive - brake * dot(v, forward)` (N); the lateral force is `-cornering * dot(v, side)` (N). The friction circle scales the combined traction vector so its magnitude never exceeds `friction * normalLoad`.
- The returned `force` (N, world frame) is `normalLoad * n` plus the clamped traction. It is applied at the hit point to the chassis, and an equal and opposite load is applied at the same point to the support body when that body is dynamic. Loads accumulate into the body force and torque accumulators that the next `step` consumes.
- The check order is: chassis enabled, dynamic 3-D chassis, wheel parameters, wheel axes, surface validity. Throws `RangeError('disabled vehicle chassis')` for a disabled chassis, `RangeError('expected a dynamic 3-D chassis')` for a 2-D world or a non-dynamic chassis, `RangeError('invalid wheel parameters')` when `radius`, `restLength`, `stiffness`, `damping`, `cornering`, `friction` or `brake` is non-finite or negative, when `radius` is zero, or when `drive` is non-finite, `RangeError('invalid wheel axes')` when `direction` or `forward` cannot be normalised or the two are parallel, and `RangeError('wheel force overflow')` when a computed load is non-finite. A hit whose normal is not against the ray direction also returns `undefined`. No load is written when a check fails.
- Related: `previewRayWheel` computes the same contact without applying loads or waking bodies; `addRayVehicleWheel` keeps per-wheel spin state on top of this model; `raycast` performs the underlying query; `applyVehicle` is the full vehicle built on these wheels.

### TypeScript signatures

```ts
function applyRayWheel(world: World, chassis: BodyHandle, wheel: RayWheel): WheelContact | undefined
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, applyRayWheel, createWorld, getLinearVelocity, previewRayWheel, setBodyEnabled, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A static chassis under compression returns the suspension load plus the friction-limited drive force.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 1, 0], mass: 10 });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
const contact = applyRayWheel(world, body, {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.25, restLength: 1, stiffness: 400, damping: 10,
  friction: 0.5, cornering: 20, drive: 100,
});
console.log(JSON.stringify({ force: contact.force, compression: contact.compression, normalLoad: contact.normalLoad }));
```
**Out[1]=**
```text
{"force":[50,100,0],"compression":0.25,"normalLoad":100}
```

One step consumes the applied load: a 50 N forward force raises the 10 kg chassis speed by F / m * dt.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 1, 0], mass: 10 });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
applyRayWheel(world, body, {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.25, restLength: 1, stiffness: 400, damping: 10,
  friction: 0.5, cornering: 20, drive: 100,
});
step(world, 0.1);
console.log(getLinearVelocity(world, body)[0]);
```
**Out[2]=**
```text
0.5
```

### Scope

Closing velocity raises the normal load through the damping term: dot(v, n) = -2 m/s adds damping * 2 N.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 1, 0], mass: 10, linearVelocity: [0, -2, 0] });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
const contact = applyRayWheel(world, body, {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.25, restLength: 1, stiffness: 400, damping: 10,
  friction: 0.5, cornering: 20,
});
console.log(JSON.stringify(contact.force));
```
**Out[3]=**
```text
[0,120,0]
```

An airborne wheel ray finds no surface, applies no load, and returns undefined.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 5, 0], mass: 10 });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
const contact = applyRayWheel(world, body, {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.25, restLength: 1, stiffness: 400, damping: 10,
  friction: 0.5, cornering: 20,
});
console.log(contact, JSON.stringify(Array.from(world.bodies.fields.force.slice(0, 3))));
```
**Out[4]=**
```text
undefined [0,0,0]
```

### Properties and Relations

The support body receives an equal and opposite load at the hit point.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 1, 0], mass: 10 });
const road = addBody(world, { type: 'dynamic', mass: 20, position: [0, -1, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1, contributesMass: false });
applyRayWheel(world, body, {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.25, restLength: 1, stiffness: 400, damping: 10,
  friction: 0.5, cornering: 20,
});
const f = world.bodies.fields.force;
console.log(JSON.stringify([Array.from(f.slice(0, 3)), Array.from(f.slice(3, 6))]));
```
**Out[5]=**
```text
[[0,100,0],[0,-100,0]]
```

previewRayWheel computes the same contact without touching the accumulators; applyRayWheel writes the load and returns the identical contact.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 1, 0], mass: 10 });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
const wheel = {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.25, restLength: 1, stiffness: 400, damping: 10,
  friction: 0.5, cornering: 20,
};
const previewed = previewRayWheel(world, body, wheel);
const before = Array.from(world.bodies.fields.force.slice(0, 3));
const applied = applyRayWheel(world, body, wheel);
const after = Array.from(world.bodies.fields.force.slice(0, 3));
console.log(JSON.stringify({ before, after, equal: JSON.stringify(applied) === JSON.stringify(previewed) }));
```
**Out[6]=**
```text
{"before":[0,0,0],"after":[0,100,0],"equal":true}
```

### Possible Issues

The friction circle clamps drive: friction 0.1 on a 100 N load caps the traction at 10 N.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 1, 0], mass: 10 });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
const contact = applyRayWheel(world, body, {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.25, restLength: 1, stiffness: 400, damping: 10,
  friction: 0.1, cornering: 20, drive: 100,
});
console.log(JSON.stringify(contact.force));
```
**Out[7]=**
```text
[10,100,0]
```

Validation throws before any query or load: a disabled chassis, a zero radius, and parallel axes each fail.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', position: [0, 1, 0], mass: 10 });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
const wheel = {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.25, restLength: 1, stiffness: 400, damping: 10,
  friction: 0.5, cornering: 20,
};
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
setBodyEnabled(world, body, false);
attempt(() => applyRayWheel(world, body, wheel));
setBodyEnabled(world, body, true);
attempt(() => applyRayWheel(world, body, { ...wheel, radius: 0 }));
attempt(() => applyRayWheel(world, body, { ...wheel, forward: [0, 1, 0] }));
```
**Out[8]=**
```text
RangeError: disabled vehicle chassis
RangeError: invalid wheel parameters
RangeError: invalid wheel axes
```

Only a dynamic chassis in a 3-D world is accepted.

**In[9]:=**
```ts
const plane = createWorld({ dims: 2, gravity: [0, -10] });
const flat = addBody(plane, { type: 'dynamic', mass: 1 });
const space = createWorld({ dims: 3, gravity: [0, -10, 0] });
const kin = addBody(space, { type: 'kinematic-velocity' });
const wheel = {
  anchor: [0, 0, 0], direction: [0, -1, 0], forward: [1, 0, 0],
  radius: 0.2, restLength: 1, stiffness: 100, damping: 0,
  friction: 1, cornering: 0,
};
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => applyRayWheel(plane, flat, wheel));
attempt(() => applyRayWheel(space, kin, wheel));
```
**Out[9]=**
```text
RangeError: expected a dynamic 3D chassis
RangeError: expected a dynamic 3D chassis
```

## See Also

See [`previewRayWheel`](previewRayWheel.md) for the same contact without side effects, [`addRayVehicleWheel`](addRayVehicleWheel.md) for the stateful per-wheel model, [`raycast`](raycast.md) for the underlying ray query, and [`applyVehicle`](applyVehicle.md) for the complete vehicle.

[`previewRayWheel`](previewRayWheel.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`raycast`](../collision/raycast.md) · [`applyVehicle`](../vehicles/applyVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L563`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/controller.ts#L563)

<!-- END GENERATED -->
