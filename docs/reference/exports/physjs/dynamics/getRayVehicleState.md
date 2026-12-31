[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getRayVehicleState

# getRayVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:200`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L200)

**Usage**

```ts
getRayVehicleState(car)
```

`getRayVehicleState(car)` returns a validated, self-contained copy of a ray-vehicle controller state — axes, signed speed (m/s) and every wheel's normalized settings, rolling angle (rad) and carried increment (rad) — without the `chassis` handle.

## Import

```ts
import { getRayVehicleState } from '@danielsimonjr/physjs';
```

## Details

- The copy holds `upAxis`, `forwardAxis`, `speed` and `wheels`. `controllerConvention` is kept only when the input defines it; a default (`physjs`) controller copies no convention key. Because the `chassis` handle is dropped, a snapshot restores on any chassis with `setRayVehicleState`.
- The argument is an `RayVehicleState`, not necessarily a live controller: any object with `upAxis`, `forwardAxis`, `speed` and `wheels` works, so checkpoints (JSON, YAML, scenarios) read back as well as running controllers.
- Reading validates and re-normalizes everything: the axes must be distinct values of 0, 1, 2 (`RangeError: expected distinct vehicle axes`) and a present convention must be `physjs` or `rapier` (`RangeError: invalid ray vehicle convention`); `speed` must be finite (`RangeError: vehicle speed must be a finite number; got ...`); each `wheels` entry re-runs the full `wheelOptions` rule set — field name checks, `direction` and `axle` normalized to unit length (`RangeError: invalid wheel axes`), `restLength` >= 0, `radius` > 0, the ten coefficients with their defaults — then `rotation` (`wheel rotation`) and `deltaRotation` (`rolling increment`) are checked finite.
- Check order: the `wheels` array itself first (`TypeError: expected ray wheels`), then the axes, then `speed`, then per wheel the settings, `rotation` and finally `deltaRotation`, so the first failing field names the earliest damage. An unknown wheel field throws `TypeError: ray wheel has no field "..."`.
- `wheelOptions` fills absent coefficients with the defaults (`maxTravel` 5, `stiffness` 5.88, `compression` 0.83, `relaxation` 0.88, `maxForce` 6000, `frictionSlip` 10.5, `sideStiffness` 1, `steering` 0, `engineForce` 0, `brake` 0) and scales every vector to plain `number[]`, so repeated snapshots always produce the identical canonical form and are equal under JSON comparison after a `setRayVehicleState` round trip.
- `updateRayVehicle` writes the signed chassis speed and each wheel's `rotation` and `deltaRotation` back onto the controller after every step, so later snapshots of one car carry the live rolling history. The complementary writer is `setRayVehicleState`.

### TypeScript signatures

```ts
function getRayVehicleState(car: RayVehicleState): RayVehicleState
```

## Examples

Additional imports for these examples

```ts
import { addBody, createRayVehicle, createWorld, getRayVehicleState, setLinearVelocity, setRayVehicleState, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Snapshot a controller after creation: default axes, zero speed and the fully normalized wheel settings.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const wheel = { anchor: [0.15, 0, 0.125], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const state = getRayVehicleState(car);
console.log(JSON.stringify([state.upAxis, state.forwardAxis, state.speed, state.wheels.length]));
console.log(JSON.stringify(state));
```
**Out[1]=**
```text
[1,0,0,1]
{"upAxis":1,"forwardAxis":0,"speed":0,"wheels":[{"options":{"anchor":[0.15,0,0.125],"direction":[0,-1,0],"axle":[-1,0,0],"restLength":0.5,"radius":0.3,"maxTravel":5,"stiffness":5.88,"compression":0.83,"relaxation":0.88,"maxForce":6000,"frictionSlip":10.5,"sideStiffness":1,"steering":0,"engineForce":0,"brake":0},"rotation":0,"deltaRotation":0}]}
```

The convention key survives only when the controller defines it.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const other = addBody(world, { type: 'dynamic', mass: 10, inertia: [3, 3, 3] });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const strict = createRayVehicle(world, chassis, { controllerConvention: 'rapier', wheels: [wheel] });
const plain = createRayVehicle(world, other);
console.log(JSON.stringify(['controllerConvention' in getRayVehicleState(strict), getRayVehicleState(strict).controllerConvention]));
console.log(JSON.stringify(['controllerConvention' in getRayVehicleState(plain)]));
```
**Out[2]=**
```text
[true,"rapier"]
[false]
```

### Scope

The snapshot carries no chassis handle and is decoupled from the controller it came from.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const snapshot = getRayVehicleState(car);
snapshot.speed = -3;
snapshot.wheels[0].options.engineForce = 9;
console.log(JSON.stringify([car.speed, car.wheels[0].options.engineForce, 'chassis' in snapshot]));
```
**Out[3]=**
```text
[0,0,false]
```

A hand-built checkpoint reads back like a controller snapshot, and the vectors come back canonical.

**In[4]:=**
```ts
const checkpoint = {
  upAxis: 1,
  forwardAxis: 2,
  speed: -4,
  wheels: [
    {
      options: { anchor: [0, 0, 0], direction: [0, -2, 0], axle: [-2, 0, 0], restLength: 0.5, radius: 0.3 },
      rotation: 0.25,
      deltaRotation: -0.02,
    },
  ],
};
const state = getRayVehicleState(checkpoint);
console.log(JSON.stringify(state.wheels[0].options.direction));
console.log(JSON.stringify([state.upAxis, state.forwardAxis, state.speed, state.wheels[0].rotation, state.wheels[0].deltaRotation]));
```
**Out[4]=**
```text
[0,-1,0]
[1,2,-4,0.25,-0.02]
```

### Properties and Relations

A snapshot seeds a different controller through setRayVehicleState and survives the round trip unchanged.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const other = addBody(world, { type: 'dynamic', mass: 10, inertia: [3, 3, 3] });
const wheel = { anchor: [0.15, 0, 0.125], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { forwardAxis: 2, controllerConvention: 'rapier', wheels: [wheel] });
const saved = getRayVehicleState(car);
const twin = createRayVehicle(world, other);
setRayVehicleState(twin, saved);
console.log(JSON.stringify([twin.controllerConvention, twin.upAxis, twin.forwardAxis, twin.wheels.length]));
console.log(JSON.stringify(getRayVehicleState(twin)) === JSON.stringify(saved));
```
**Out[5]=**
```text
["rapier",1,2,1]
true
```

updateRayVehicle records the signed chassis speed on the controller, so the next snapshot reads the live value.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30], position: [0, 5, 0] });
setLinearVelocity(world, chassis, [2, 0, 0]);
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
console.log(JSON.stringify([getRayVehicleState(car).speed, updateRayVehicle(world, car, 0.02).length, getRayVehicleState(car).speed]));
```
**Out[6]=**
```text
[0,1,2]
```

### Possible Issues

Every read re-validates, so corrupt speeds, axes, conventions, wheel lists and rolling angles throw instead of producing a bad checkpoint.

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
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
attempt(() => getRayVehicleState({ ...car, speed: NaN }));
attempt(() => getRayVehicleState({ ...car, upAxis: 2, forwardAxis: 2 }));
attempt(() => getRayVehicleState({ ...car, controllerConvention: 'bad' }));
attempt(() => getRayVehicleState({ ...car, wheels: true }));
attempt(() => getRayVehicleState({ ...car, wheels: [{ options: car.wheels[0].options, rotation: NaN, deltaRotation: 0 }] }));
```
**Out[7]=**
```text
RangeError: vehicle speed must be a finite number; got NaN
RangeError: expected distinct vehicle axes
RangeError: invalid ray vehicle convention
TypeError: expected ray wheels
RangeError: wheel rotation must be a finite number; got NaN
```

A planted wheel field with an unknown name fails on readback even if the value itself is harmless.

**In[8]:=**
```ts
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const planted = {
  upAxis: 1,
  forwardAxis: 0,
  speed: 0,
  wheels: [{ options: { ...wheel, drive: 4 }, rotation: 0, deltaRotation: 0 }],
};
attempt(() => getRayVehicleState(planted));
```
**Out[8]=**
```text
TypeError: ray wheel has no field "drive"; known fields: anchor, direction, axle, restLength, radius, maxTravel, stiffness, compression, relaxation, maxForce, frictionSlip, sideStiffness, steering, engineForce, brake
```

## See Also

See [`createRayVehicle`](createRayVehicle.md) for the controller these states belong to, [`setRayVehicleState`](setRayVehicleState.md) for restoring a snapshot on an existing chassis, [`addRayVehicleWheel`](addRayVehicleWheel.md) and [`setRayVehicleWheel`](setRayVehicleWheel.md) for per-wheel edits, and [`updateRayVehicle`](updateRayVehicle.md) for the step that refreshes `speed` and the rolling angles before a read.

[`createRayVehicle`](createRayVehicle.md) · [`setRayVehicleState`](setRayVehicleState.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`setRayVehicleWheel`](setRayVehicleWheel.md) · [`updateRayVehicle`](updateRayVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L200`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L200)

<!-- END GENERATED -->
