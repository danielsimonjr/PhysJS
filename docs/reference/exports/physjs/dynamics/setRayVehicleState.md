[PhysJS Reference](../../index.md) / [Dynamics](index.md) / setRayVehicleState

# setRayVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:214`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/ray-vehicle.ts#L214)

**Usage**

```ts
setRayVehicleState(car, state)
```

`setRayVehicleState(car, state)` replaces the settings and the rolling history of a ray vehicle with a record from `getRayVehicleState`. The chassis stays the same.

## Import

```ts
import { setRayVehicleState } from '@danielsimonjr/physjs';
```

## Details

- The wheels, the axes, the speed and the controller convention are replaced. The number of wheels can change.
- The record is checked and copied first. If a value is not valid, the call throws and the vehicle does not change.
- A record without `controllerConvention` removes the convention of the vehicle, so the default is used.
- The function does not change the world. Restore the world with `restore` for a full replay.
- The state of one vehicle can be given to another vehicle to copy its layout.

### TypeScript signatures

```ts
function setRayVehicleState(car: RayVehicle, state: RayVehicleState): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createRayVehicle, createWorld, getRayVehicleState, restore, setLinearVelocity, setRayVehicleState, setRayVehicleWheel, snapshot, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Restore a saved vehicle. The brake returns to 0 N s.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const saved = getRayVehicleState(car);
setRayVehicleWheel(car, 0, { brake: 5 });
setRayVehicleState(car, saved);
const { brake } = car.wheels[0].options;
assert.equal(brake, 0);
console.log(brake);
```
**Out[1]=**
```text
0
```

### Scope

Copy the layout of one vehicle to a vehicle without wheels. The second vehicle keeps its own chassis.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const second = createRayVehicle(world, body);
setRayVehicleState(second, getRayVehicleState(car));
assert.equal(second.wheels.length, 1);
assert.equal(second.chassis, body);
console.log(second.wheels.length, second.chassis === body);
```
**Out[2]=**
```text
1 true
```

### Properties and Relations

With the world snapshot, a replay gives the same rolling angle.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setLinearVelocity(world, chassis, [3, 0, 0]);
const savedWorld = snapshot(world);
const savedCar = getRayVehicleState(car);
const first = updateRayVehicle(world, car, 1 / 60)[0].rotation;
restore(world, savedWorld);
setRayVehicleState(car, savedCar);
const second = updateRayVehicle(world, car, 1 / 60)[0].rotation;
assert.equal(second, first);
assert.ok(Math.abs(first - 3 / 60 / 0.3) < 1e-9);
console.log(first.toFixed(6), second.toFixed(6));
```
**Out[3]=**
```text
0.166667 0.166667
```

### Possible Issues

A record that is not valid does not change the vehicle. It still has 1 wheel.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
let threw = false;
try {
  setRayVehicleState(car, { ...getRayVehicleState(car), upAxis: 0, wheels: [] });
} catch (error) {
  threw = error instanceof RangeError;
}
const count = car.wheels.length;
assert.equal(threw, true);
assert.equal(count, 1);
console.log(threw, count);
```
**Out[4]=**
```text
true 1
```

## See Also

See [`getRayVehicleState`](getRayVehicleState.md) to save the record, [`restore`](../world/restore.md) for the world, and [`setRayVehicleWheel`](setRayVehicleWheel.md) for one wheel.

[`getRayVehicleState`](getRayVehicleState.md) · [`restore`](../world/restore.md) · [`setRayVehicleWheel`](setRayVehicleWheel.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L214`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/ray-vehicle.ts#L214)

<!-- END GENERATED -->
