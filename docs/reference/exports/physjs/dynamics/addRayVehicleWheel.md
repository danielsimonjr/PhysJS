[PhysJS Reference](../../index.md) / [Dynamics](index.md) / addRayVehicleWheel

# addRayVehicleWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:185`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L185)

**Usage**

```ts
addRayVehicleWheel(car, options)
```

`addRayVehicleWheel(car, options)` validates one ray-vehicle wheel, appends it to `car.wheels` at zero rolling angle and returns its zero-based index.

## Import

```ts
import { addRayVehicleWheel } from '@danielsimonjr/physjs';
```

## Details

- Works on a controller built by `createRayVehicle` (or loaded from a scenario); it reads no world and touches no body, so the wheel only acts once `updateRayVehicle` runs.
- `anchor` is the suspension hard point in the authored chassis frame, in metres, as a 3-number array `[x, y, z]`.
- `direction` is the suspension ray axis (down from the anchor) and `axle` is the wheel spin axis. Both are normalized to unit length when stored; an axis already within 4 machine epsilons of unit length keeps its components bit for bit. A direction or axle that is zero, non-finite, or parallel to the other (cross-product length at most 1e-9) throws `RangeError: invalid wheel axes`.
- `restLength` is the suspension travel length in metres and must be a finite number >= 0; `radius` is the wheel radius in metres and must be a finite number > 0. Every geometry field accepts a plain array or a typed array.
- Optional coefficients and their defaults: `maxTravel` 5, `stiffness` 5.88, `compression` 0.83, `relaxation` 0.88, `maxForce` 6000 (N), `frictionSlip` 10.5, `sideStiffness` 1, `steering` 0 (rad, about the negative suspension direction), `engineForce` 0 (N) and `brake` 0 (N s impulse limit per update). All must be finite and non-negative except `steering` and `engineForce`, which accept any finite number.
- A failed validation appends nothing: `car.wheels` keeps its length. Unknown option names throw `TypeError` naming the field, wrong-length vectors throw `TypeError`, and values that break their rule throw `RangeError` repeating the field label and the rule.
- `createRayVehicle` appends every entry of its `wheels` option with this call, so indices run 0, 1, 2, ... in option order.
- `updateRayVehicle` casts one ray per wheel and returns one `RayVehicleContact` per wheel in index order; the stored `rotation` (radians) accumulates from 0 while `setRayVehicleWheel` edits settings in place and preserves the rolling angle.

### TypeScript signatures

```ts
function addRayVehicleWheel(car: RayVehicle, options: RayVehicleWheelOptions): number
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addRayVehicleWheel, createRayVehicle, createWorld, getRayVehicleState, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Append two wheels to an empty controller and read back the returned indices.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800, position: [0, 0.6, 0] });
const car = createRayVehicle(world, chassis);
const front = addRayVehicleWheel(car, {
  anchor: [0.55, 0, 0.9],
  direction: [0, -1, 0],
  axle: [-1, 0, 0],
  restLength: 0.5,
  radius: 0.3,
});
const rear = addRayVehicleWheel(car, {
  anchor: [-0.55, 0, 0.9],
  direction: [0, -1, 0],
  axle: [-1, 0, 0],
  restLength: 0.5,
  radius: 0.3,
});
console.log(JSON.stringify({ count: car.wheels.length, front, rear }));
```
**Out[1]=**
```text
{"count":2,"front":0,"rear":1}
```

A stored wheel starts at rotation 0 radians and keeps the normalized settings.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
const id = addRayVehicleWheel(car, {
  anchor: [0, 0, 0.9],
  direction: [0, -1, 0],
  axle: [-1, 0, 0],
  restLength: 0.5,
  radius: 0.3,
  engineForce: 900,
  brake: 2,
});
const w = getRayVehicleState(car).wheels[id];
console.log(JSON.stringify([w.rotation, w.deltaRotation, w.options.axle, w.options.stiffness, w.options.maxForce, w.options.engineForce, w.options.brake, w.options.frictionSlip]));
```
**Out[2]=**
```text
[0,0,[-1,0,0],5.88,6000,900,2,10.5]
```

### Scope

Omitted coefficients fall back to the controller defaults, per unit chassis mass for the spring and damper.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, {
  anchor: [0, 0, 0.9],
  direction: [0, -1, 0],
  axle: [-1, 0, 0],
  restLength: 0.5,
  radius: 0.3,
});
const o = getRayVehicleState(car).wheels[0].options;
console.log(JSON.stringify({ maxTravel: o.maxTravel, stiffness: o.stiffness, compression: o.compression, relaxation: o.relaxation, maxForce: o.maxForce, frictionSlip: o.frictionSlip, sideStiffness: o.sideStiffness, steering: o.steering, engineForce: o.engineForce, brake: o.brake }));
```
**Out[3]=**
```text
{"maxTravel":5,"stiffness":5.88,"compression":0.83,"relaxation":0.88,"maxForce":6000,"frictionSlip":10.5,"sideStiffness":1,"steering":0,"engineForce":0,"brake":0}
```

Geometry is validated and normalized at append time, before any step touches the world.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, {
  anchor: [0.7, 0.08, 0.84],
  direction: new Float64Array([0, -1, 0]),
  axle: [-1, 0, 0],
  restLength: 0.5,
  radius: 0.3,
});
const o = getRayVehicleState(car).wheels[0].options;
console.log(JSON.stringify([Array.from(o.direction), Array.from(o.anchor)]));
```
**Out[4]=**
```text
[[0,-1,0],[0.7,0.08,0.84]]
```

### Properties and Relations

createRayVehicle fills its wheels option with addRayVehicleWheel, so both paths store the same wheel records.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const geo = {
  anchor: [0.55, 0, 0.9],
  direction: [0, -1, 0],
  axle: [-1, 0, 0],
  restLength: 0.5,
  radius: 0.3,
};
const built = createRayVehicle(world, chassis, { wheels: [{ ...geo }, { ...geo, anchor: [-0.55, 0, 0.9] }] });
const appended = createRayVehicle(world, chassis);
const i0 = addRayVehicleWheel(appended, geo);
const i1 = addRayVehicleWheel(appended, { ...geo, anchor: [-0.55, 0, 0.9] });
const all = getRayVehicleState(built).wheels;
const same = all.every(
  (w, i) => JSON.stringify(w) === JSON.stringify(getRayVehicleState(appended).wheels[i])
);
console.log(JSON.stringify({ i0, i1, same }));
```
**Out[5]=**
```text
{"i0":0,"i1":1,"same":true}
```

An appended wheel joins the update immediately: updateRayVehicle casts one ray per wheel and returns one contact per wheel.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
const chassis = addBody(world, {
  type: 'dynamic',
  mass: 100,
  inertia: [30, 30, 30],
  position: [0, 0.7, 0],
  linearVelocity: [0, 0, 1],
});
addCollider(world, chassis, { shape: { type: 'sphere', radius: 0.4 }, density: 1, contributesMass: false });
const car = createRayVehicle(world, chassis, { forwardAxis: 2 });
addRayVehicleWheel(car, { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 });
const contacts = updateRayVehicle(world, car, 0.02);
console.log(JSON.stringify({ wheels: car.wheels.length, contacts: contacts.length, hit: contacts[0].hit !== undefined, rotation: car.wheels[0].rotation.toFixed(4) }));
```
**Out[6]=**
```text
{"wheels":1,"contacts":1,"hit":true,"rotation":"0.0667"}
```

### Possible Issues

Degenerate axes, an off-rule value and a negative radius all throw before anything is appended.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
const geo = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const attempt = (o) => {
  try {
    addRayVehicleWheel(car, o);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt({ ...geo, axle: [0, -1, 0] });
attempt({ ...geo, radius: -0.3 });
attempt({ ...geo, engineForce: NaN });
attempt({ ...geo, direction: [0, 0, 0] });
console.log('wheels: ' + car.wheels.length);
```
**Out[7]=**
```text
RangeError: invalid wheel axes
RangeError: radius must be a finite number > 0; got -0.3
RangeError: wheel engineForce must be a finite number; got NaN
RangeError: invalid wheel axes
wheels: 0
```

Unknown option names and wrong-length geometry are TypeErrors naming the offending field.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
const geo = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const attempt = (o) => {
  try {
    addRayVehicleWheel(car, o);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt({ ...geo, spring: 10 });
attempt({ ...geo, anchor: [1, 0] });
```
**Out[8]=**
```text
TypeError: ray wheel has no field "spring"; known fields: anchor, direction, axle, restLength, radius, maxTravel, stiffness, compression, relaxation, maxForce, frictionSlip, sideStiffness, steering, engineForce, brake
TypeError: wheel anchor must be an array of 3 numbers; got [1,0]
```

## See Also

See [`createRayVehicle`](createRayVehicle.md) for the controller that appends these wheels, [`setRayVehicleWheel`](setRayVehicleWheel.md) for editing settings in place while keeping the rolling angle, [`getRayVehicleState`](getRayVehicleState.md) and [`setRayVehicleState`](setRayVehicleState.md) for copying controller state, and [`updateRayVehicle`](updateRayVehicle.md) for the per-wheel ray cast and impulses.

[`createRayVehicle`](createRayVehicle.md) · [`setRayVehicleWheel`](setRayVehicleWheel.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`setRayVehicleState`](setRayVehicleState.md) · [`updateRayVehicle`](updateRayVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L185`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L185)

<!-- END GENERATED -->
