[PhysJS Reference](../../index.md) / [Dynamics](index.md) / setRayVehicleState

# setRayVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:214`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L214)

**Usage**

```ts
setRayVehicleState(car, state)
```

`setRayVehicleState(car, state)` restores a validated, self-contained controller state — axes, signed speed (m/s), `controllerConvention` and every wheel's settings plus rolling history (rad) — onto an existing ray-vehicle controller without retargeting its `chassis`.

## Import

```ts
import { setRayVehicleState } from '@danielsimonjr/physjs';
```

## Details

- The whole state is validated and re-normalized through `getRayVehicleState` before anything is written, so a failing restore leaves `car` bit-for-bit unchanged: no partial axes, no torn wheel list. The validation set matches snapshot reads — distinct axes 0/1/2, an optional `physjs`/`rapier` convention, finite `speed`, a proper `wheels` array and, per wheel, the full `wheelOptions` rule set plus finite `rotation` and `deltaRotation`.
- The write copies `upAxis`, `forwardAxis`, `speed`, `wheels` and a present `controllerConvention` onto `car` and never touches `chassis`, so the controller keeps driving the body it was created on. The function reads no world state and does not check body type, dimensions or enabled state — those gates belong to `updateRayVehicle`.
- A state without a `controllerConvention` key deletes the key from the target, which reverts an earlier `rapier` controller to the default `physjs` convention (and its waking rule); a present convention is copied verbatim. This is the supported way to switch a controller between the two conventions after creation.
- `car.wheels` is replaced by the state's fresh, normalized wheel array, not merged: the entry count becomes `state.wheels.length` and every wheel object is new, so wheel indices and option objects held from before the call detach. Per-wheel retunes go through `setRayVehicleWheel`, wholesale reshapes through this function.
- Rolling history is restored exactly, so checkpoint replay continues where it stopped: `rotation` and `deltaRotation` (rad) and the signed `speed` (m/s) come back from the snapshot instead of restarting at 0. Already unit-length `direction` and `axle` vectors keep their exact stored bits, because re-normalization skips vectors whose norm is within 4 `Number.EPSILON` of 1.
- `getRayVehicleState` is the complementary reader, and its errors are also this function's: `TypeError: expected ray wheels` for a non-array wheel list, `RangeError: expected distinct vehicle axes`, `RangeError: invalid ray vehicle convention`, `RangeError: vehicle speed must be a finite number; got ...`, `RangeError: wheel rotation must be a finite number; got ...` and `TypeError: ray wheel has no field "..."` for a planted wheel field.

### TypeScript signatures

```ts
function setRayVehicleState(car: RayVehicle, state: RayVehicleState): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, createRayVehicle, createWorld, getLinearVelocity, getRayVehicleState, setLinearVelocity, setRayVehicleState, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Restore a snapshot onto a second controller: convention, axes, signed speed and rolling history transfer, the chassis handle does not.

**In[1]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const other = addBody(world, { type: 'dynamic', mass: 10, inertia: [3, 3, 3] });
const wheel = { anchor: [0.15, 0, 0.125], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const source = createRayVehicle(world, chassis, { forwardAxis: 2, controllerConvention: 'rapier', wheels: [wheel] });
source.speed = -3;
source.wheels[0].rotation = -1.5;
const car = createRayVehicle(world, other, { wheels: [wheel] });
setRayVehicleState(car, getRayVehicleState(source));
console.log(JSON.stringify([car.controllerConvention, car.upAxis, car.forwardAxis, car.speed, car.wheels[0].rotation]));
console.log(JSON.stringify([car.chassis === other, car.chassis === chassis]));
```
**Out[1]=**
```text
["rapier",1,2,-3,-1.5]
[true,false]
```

Restore a hand-built checkpoint: the settings come back normalized and the rolling history continues from the recorded values.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const car = createRayVehicle(world, chassis);
setRayVehicleState(car, {
  upAxis: 2,
  forwardAxis: 1,
  speed: -4.5,
  wheels: [
    {
      options: { anchor: [0.2, 0, 0.3], direction: [0, -2, 0], axle: [-2, 0, 0], restLength: 0.4, radius: 0.3 },
      rotation: 12.25,
      deltaRotation: -0.02,
    },
  ],
});
console.log(JSON.stringify(getRayVehicleState(car)));
```
**Out[2]=**
```text
{"upAxis":2,"forwardAxis":1,"speed":-4.5,"wheels":[{"options":{"anchor":[0.2,0,0.3],"direction":[0,-1,0],"axle":[-1,0,0],"restLength":0.4,"radius":0.3,"maxTravel":5,"stiffness":5.88,"compression":0.83,"relaxation":0.88,"maxForce":6000,"frictionSlip":10.5,"sideStiffness":1,"steering":0,"engineForce":0,"brake":0},"rotation":12.25,"deltaRotation":-0.02}]}
```

### Scope

The wheel array is replaced wholesale: old wheel objects are detached from the controller after a restore.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const before = car.wheels;
setRayVehicleState(car, getRayVehicleState(car));
console.log(JSON.stringify([car.wheels !== before, car.wheels[0].options === before[0].options, before.length]));
before[0].options.engineForce = 7;
console.log(JSON.stringify([car.wheels[0].options.engineForce, before[0].options.engineForce]));
```
**Out[3]=**
```text
[true,false,1]
[0,7]
```

A state without a convention key clears the target's convention; a state with one copies it back.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const other = addBody(world, { type: 'dynamic', mass: 10, inertia: [3, 3, 3] });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { controllerConvention: 'rapier', wheels: [wheel] });
const plain = createRayVehicle(world, other);
setRayVehicleState(car, getRayVehicleState(plain));
console.log(JSON.stringify(['controllerConvention' in car]));
const rapier = createRayVehicle(world, other, { controllerConvention: 'rapier' });
setRayVehicleState(car, getRayVehicleState(rapier));
console.log(JSON.stringify([car.controllerConvention, 'controllerConvention' in car]));
```
**Out[4]=**
```text
[false]
["rapier",true]
```

### Properties and Relations

A restore round trips with the snapshot reader: two different cars read back the identical canonical state.

**In[5]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30] });
const other = addBody(world, { type: 'dynamic', mass: 10, inertia: [3, 3, 3] });
const wheel = { anchor: [0.15, 0, 0.125], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3, steering: 0.25, brake: 25 };
const car = createRayVehicle(world, chassis, { controllerConvention: 'rapier', wheels: [wheel] });
const saved = getRayVehicleState(car);
setRayVehicleState(car, saved);
console.log(JSON.stringify(JSON.stringify(getRayVehicleState(car)) === JSON.stringify(saved)));
```
**Out[5]=**
```text
true
```

updateRayVehicle writes the signed speed and rolling angles back onto the controller, so an earlier snapshot rewinds them.

**In[6]:=**
```ts
const world = createWorld({ dims: 3 });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30], position: [0, 5, 0] });
setLinearVelocity(world, chassis, [2, 0, 0]);
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const saved = getRayVehicleState(car);
const contacts = updateRayVehicle(world, car, 0.02);
console.log(JSON.stringify([contacts.length, car.speed, car.wheels[0].rotation, car.wheels[0].deltaRotation]));
setRayVehicleState(car, saved);
console.log(JSON.stringify([car.speed, car.wheels[0].rotation, car.wheels[0].deltaRotation]));
```
**Out[6]=**
```text
[1,2,0,0]
[0,0,0]
```

### Possible Issues

Validation runs before the write, so any damaged field throws and the target stays exactly as it was.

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
const saved = getRayVehicleState(car);
attempt(() => setRayVehicleState(car, { ...saved, speed: NaN }));
attempt(() => setRayVehicleState(car, { ...saved, upAxis: 2, forwardAxis: 2 }));
attempt(() => setRayVehicleState(car, { ...saved, controllerConvention: 'bad' }));
attempt(() => setRayVehicleState(car, { ...saved, wheels: true }));
attempt(() => setRayVehicleState(car, { ...saved, wheels: [{ options: saved.wheels[0].options, rotation: Infinity, deltaRotation: 0 }] }));
console.log(JSON.stringify([car.speed, car.wheels[0].rotation, car.wheels.length]));
```
**Out[7]=**
```text
RangeError: vehicle speed must be a finite number; got NaN
RangeError: expected distinct vehicle axes
RangeError: invalid ray vehicle convention
TypeError: expected ray wheels
RangeError: wheel rotation must be a finite number; got Infinity
[0,0,1]
```

A planted wheel field with an unknown name fails on restore even though the value itself is harmless.

**In[8]:=**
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
const car = createRayVehicle(world, chassis);
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const planted = {
  upAxis: 1,
  forwardAxis: 0,
  speed: 0,
  wheels: [{ options: { ...wheel, drive: 4 }, rotation: 0, deltaRotation: 0 }],
};
attempt(() => setRayVehicleState(car, planted));
console.log(JSON.stringify([car.wheels.length, car.speed]));
```
**Out[8]=**
```text
TypeError: ray wheel has no field "drive"; known fields: anchor, direction, axle, restLength, radius, maxTravel, stiffness, compression, relaxation, maxForce, frictionSlip, sideStiffness, steering, engineForce, brake
[0,0]
```

## See Also

See [`getRayVehicleState`](getRayVehicleState.md) for the read whose validation and canonical form this writer reuses, [`createRayVehicle`](createRayVehicle.md) for building a controller with the state's fields, [`setRayVehicleWheel`](setRayVehicleWheel.md) and [`addRayVehicleWheel`](addRayVehicleWheel.md) for per-wheel edits instead of a wholesale restore, and [`updateRayVehicle`](updateRayVehicle.md) for the step that refreshes `speed` and the rolling angles before a snapshot.

[`getRayVehicleState`](getRayVehicleState.md) · [`createRayVehicle`](createRayVehicle.md) · [`setRayVehicleWheel`](setRayVehicleWheel.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`updateRayVehicle`](updateRayVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L214`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L214)

<!-- END GENERATED -->
