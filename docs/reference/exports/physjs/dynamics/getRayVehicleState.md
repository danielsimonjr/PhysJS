[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getRayVehicleState

# getRayVehicleState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:200`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/ray-vehicle.ts#L200)

**Usage**

```ts
getRayVehicleState(car)
```

`getRayVehicleState(car)` returns a copy of the settings and the rolling history of a ray vehicle, without the chassis handle.

## Import

```ts
import { getRayVehicleState } from '@danielsimonjr/physjs';
```

## Details

- The record has `upAxis`, `forwardAxis`, `speed` (m/s), `wheels` and, when it was set, `controllerConvention`. Each wheel has `options`, `rotation` and `deltaRotation` in radians.
- The controller is not part of a world snapshot. Save this record together with `snapshot(world)`.
- The record is plain data, so it can be stored as JSON when all values are finite.
- The copy is independent. A later change of the vehicle does not change it.
- The function checks each value, and throws an error when the vehicle data is not valid.
- The function does not read the world, so the result has no pose and no velocity of the chassis. `speed` is the value from before the last update.

### TypeScript signatures

```ts
function getRayVehicleState(car: RayVehicleState): RayVehicleState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createRayVehicle, createWorld, getRayVehicleState, setLinearVelocity, setRayVehicleState, setRayVehicleWheel, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Save a new vehicle. It has 1 wheel at a rolling angle of 0.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const state = getRayVehicleState(car);
const summary = [state.wheels.length, state.wheels[0].rotation, 'chassis' in state];
assert.deepEqual(summary, [1, 0, false]);
console.log(summary);
```
**Out[1]=**
```text
[1,0,false]
```

### Scope

The state survives JSON.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const state = getRayVehicleState(car);
const copy = JSON.parse(JSON.stringify(state));
assert.deepEqual(copy, state);
assert.equal(copy.wheels[0].options.stiffness, 100);
console.log(copy.wheels[0].options.stiffness);
```
**Out[2]=**
```text
100
```

### Properties and Relations

`setRayVehicleState` restores the record. The engine force returns to 6 N.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setRayVehicleWheel(car, 0, { engineForce: 6 });
const saved = getRayVehicleState(car);
setRayVehicleWheel(car, 0, { engineForce: 0 });
setRayVehicleState(car, saved);
const { engineForce } = car.wheels[0].options;
assert.equal(engineForce, 6);
console.log(engineForce);
```
**Out[3]=**
```text
6
```

### Possible Issues

`speed` is the speed before the last update, not the current speed. The chassis moves at 2 m/s, and the value is 0 until an update.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setLinearVelocity(world, chassis, [2, 0, 0]);
const before = getRayVehicleState(car).speed;
updateRayVehicle(world, car, 1 / 60);
const after = getRayVehicleState(car).speed;
assert.deepEqual([before, after], [0, 2]);
console.log(before, after);
```
**Out[4]=**
```text
0 2
```

## See Also

See [`setRayVehicleState`](setRayVehicleState.md) to restore the record, [`snapshot`](../world/snapshot.md) for the world, and [`createRayVehicle`](createRayVehicle.md).

[`setRayVehicleState`](setRayVehicleState.md) · [`snapshot`](../world/snapshot.md) · [`createRayVehicle`](createRayVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L200`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/ray-vehicle.ts#L200)

<!-- END GENERATED -->
