[PhysJS Reference](../../index.md) / [Dynamics](index.md) / createRayVehicle

# createRayVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:166`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L166)

**Usage**

```ts
createRayVehicle(world, chassis, options?)
```

`createRayVehicle(world, chassis, options?)` attaches an impulse-based ray-cast vehicle controller to an existing dynamic 3-D body and returns the mutable `RayVehicle` controller with `speed` 0 and every wheel in `options.wheels` already validated.

## Import

```ts
import { createRayVehicle } from '@danielsimonjr/physjs';
```

## Details

- The result is a plain controller object: `chassis` (the body handle), `upAxis` (default 1, the y axis), `forwardAxis` (default 0, the x axis), `speed` (0 until `updateRayVehicle` runs), and `wheels` (`RayVehicleWheel[]`) in option order. `controllerConvention` is stored only when the option supplies it; the default behaviour is the `physjs` convention with no key.
- The chassis must be a `dynamic` body in a 3-D world. Violations throw `RangeError: expected a dynamic 3D chassis`. `updateRayVehicle` re-checks the constraint on every call, so a later type change or a disabled chassis fails there.
- `upAxis` and `forwardAxis` must each be 0, 1 or 2 and distinct (`RangeError: expected distinct vehicle axes`); `controllerConvention` accepts only `physjs` or `rapier` (`RangeError: invalid ray vehicle convention`). The `rapier` convention changes the interior-ray normal recovery and the waking rule in `updateRayVehicle`.
- Each entry of `options` and of each wheel is name-checked before use: unknown keys throw `TypeError` naming the field (`ray vehicle has no field "..."` / `ray wheel has no field "..."`), a non-array `wheels` throws `TypeError: expected ray wheels`, and every value rule is enforced on append.
- Wheel geometry and coefficients come from `addRayVehicleWheel`, which appends with the same rules: `anchor` in metres in the chassis frame, `direction` and `axle` normalized (zero, non-finite or parallel axes throw `RangeError: invalid wheel axes`), `restLength` in metres (>= 0), `radius` in metres (> 0), `maxTravel` 5 (m), `stiffness` 5.88, `compression` 0.83, `relaxation` 0.88, `maxForce` 6000 (N), `frictionSlip` 10.5, `sideStiffness` 1, `steering` 0 (rad, about the negative suspension direction), `engineForce` 0 (N) and `brake` 0 (N s impulse limit per update). `stiffness`, `compression` and `relaxation` act per unit chassis mass in the suspension law, so the default spring carries 5.88 * chassis mass N before geometry scaling.
- Creation touches the world only to read the body type: no rays are cast, no velocity is written, and no wheel has rotated. `updateRayVehicle(world, car, dt)` performs the per-wheel ray casts and applies the suspension and tyre impulses before the next `step`.
- `getRayVehicleState(car)` copies the controller state without the chassis handle and `setRayVehicleState(car, state)` restores it on the existing chassis, so one state can seed many controllers.

### TypeScript signatures

```ts
function createRayVehicle(world: World, chassis: BodyHandle, options?: RayVehicleOptions): RayVehicle
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addRayVehicleWheel, createRayVehicle, createWorld, getRayVehicleState, setRayVehicleState, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach a controller with no options and read back the default axes, speed and wheel count.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800, position: [0, 0.6, 0] });
const car = createRayVehicle(world, chassis);
console.log(JSON.stringify([car.chassis === chassis, car.upAxis, car.forwardAxis, car.speed, car.wheels.length]));
```
**Out[1]=**
```text
[true,1,0,0,0]
```

Build with wheels, append one more, and read the normalized settings and per-mass defaults of the first wheel.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800, position: [0, 0.6, 0] });
const wheel = { anchor: [0.55, 0, -0.9], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { forwardAxis: 2, wheels: [wheel] });
console.log(JSON.stringify([car.chassis === chassis, addRayVehicleWheel(car, wheel), car.wheels.length, car.speed]));
console.log(JSON.stringify(car.wheels[0].options));
```
**Out[2]=**
```text
[true,1,2,0]
{"anchor":[0.55,0,-0.9],"direction":[0,-1,0],"axle":[-1,0,0],"restLength":0.5,"radius":0.3,"maxTravel":5,"stiffness":5.88,"compression":0.83,"relaxation":0.88,"maxForce":6000,"frictionSlip":10.5,"sideStiffness":1,"steering":0,"engineForce":0,"brake":0}
```

### Scope

Only a dynamic body in a 3-D world can carry a controller; equal axes are rejected.

**In[3]:=**
```ts
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const kin = addBody(world, { type: 'kinematic-velocity' });
attempt(() => createRayVehicle(world, chassis, { forwardAxis: 1 }));
attempt(() => createRayVehicle(world, kin));
const flat = createWorld({ dims: 2 });
attempt(() => createRayVehicle(flat, addBody(flat, { type: 'dynamic', mass: 1 })));
```
**Out[3]=**
```text
RangeError: expected distinct vehicle axes
RangeError: expected a dynamic 3D chassis
RangeError: expected a dynamic 3D chassis
```

Unknown option and wheel fields, a non-array wheels option and a bad convention all throw before anything is built.

**In[4]:=**
```ts
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
attempt(() => createRayVehicle(world, chassis, { wheels: [wheel], drive: 4 }));
attempt(() => createRayVehicle(world, chassis, { wheels: true }));
attempt(() => createRayVehicle(world, chassis, { controllerConvention: 'bad' }));
attempt(() => createRayVehicle(world, chassis, { wheels: [{ ...wheel, drive: 4 }] }));
```
**Out[4]=**
```text
TypeError: ray vehicle has no field "drive"; known fields: upAxis, forwardAxis, wheels, controllerConvention
TypeError: expected ray wheels
RangeError: invalid ray vehicle convention
TypeError: ray wheel has no field "drive"; known fields: anchor, direction, axle, restLength, radius, maxTravel, stiffness, compression, relaxation, maxForce, frictionSlip, sideStiffness, steering, engineForce, brake
```

### Properties and Relations

getRayVehicleState copies the controller without the chassis, and setRayVehicleState restores it on a different one.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const other = addBody(world, { type: 'dynamic', mass: 10, inertia: [3, 3, 3] });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { forwardAxis: 2, wheels: [wheel] });
const state = getRayVehicleState(car);
const twin = createRayVehicle(world, other);
setRayVehicleState(twin, state);
console.log(JSON.stringify(['chassis' in state, twin.upAxis, twin.forwardAxis, twin.wheels.length, twin.chassis === other]));
```
**Out[5]=**
```text
[false,1,2,1,true]
```

updateRayVehicle casts one ray per wheel and returns one contact per wheel in the same order, with the speed recorded on the controller.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30], position: [0, 0.62, 0] });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { forwardAxis: 2, wheels: [wheel, { ...wheel, anchor: [0, 0, 0.9] }] });
const contacts = updateRayVehicle(world, car, 0.02);
console.log(JSON.stringify([contacts.length, contacts.every((r) => r.hit !== undefined), car.speed]));
```
**Out[6]=**
```text
[2,true,0]
```

### Possible Issues

Degenerate wheel geometry and coefficients that break their rule throw during creation.

**In[7]:=**
```ts
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
attempt(() => createRayVehicle(world, chassis, { wheels: [{ ...wheel, direction: [0, 0, 0] }] }));
attempt(() => createRayVehicle(world, chassis, { wheels: [{ ...wheel, axle: [0, 1, 0] }] }));
attempt(() => createRayVehicle(world, chassis, { wheels: [{ ...wheel, brake: -1 }] }));
```
**Out[7]=**
```text
RangeError: invalid wheel axes
RangeError: invalid wheel axes
RangeError: wheel brake must be a finite number >= 0; got -1
```

The spring and damper scale with chassis mass: identical options give a twice-as-heavy chassis twice the suspension load, so wheels need retuning per chassis.

**In[8]:=**
```ts
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const rig = (mass) => {
  const world = createWorld({ dims: 3 });
  const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
  addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
  const chassis = addBody(world, { type: 'dynamic', mass, inertia: [30, 30, 30], position: [0, 0.62, 0] });
  return { world, car: createRayVehicle(world, chassis, { wheels: [wheel] }) };
};
const a = rig(50), b = rig(100);
const f = updateRayVehicle(a.world, a.car, 0.02)[0].suspensionForce;
const g = updateRayVehicle(b.world, b.car, 0.02)[0].suspensionForce;
console.log(Math.abs(g - 2 * f) < 1e-9, a.car.wheels[0].options.stiffness, b.car.wheels[0].options.stiffness);
```
**Out[8]=**
```text
true 5.88 5.88
```

A controller with no wheels is valid and casts nothing: updateRayVehicle returns no contacts and the chassis motion is untouched.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30], position: [0, 5, 0] });
const car = createRayVehicle(world, chassis);
console.log(JSON.stringify([updateRayVehicle(world, car, 0.02).length, car.speed]));
```
**Out[9]=**
```text
[0,0]
```

## See Also

See [`addRayVehicleWheel`](addRayVehicleWheel.md) for appending wheels after creation, [`setRayVehicleWheel`](setRayVehicleWheel.md) for editing settings in place, [`getRayVehicleState`](getRayVehicleState.md) and [`setRayVehicleState`](setRayVehicleState.md) for copying the controller state without the chassis, and [`updateRayVehicle`](updateRayVehicle.md) for casting the rays and applying the impulses.

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`setRayVehicleWheel`](setRayVehicleWheel.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`setRayVehicleState`](setRayVehicleState.md) · [`updateRayVehicle`](updateRayVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L166`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L166)

<!-- END GENERATED -->
