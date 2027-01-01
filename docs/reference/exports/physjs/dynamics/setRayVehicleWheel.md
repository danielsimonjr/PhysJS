[PhysJS Reference](../../index.md) / [Dynamics](index.md) / setRayVehicleWheel

# setRayVehicleWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:190`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/ray-vehicle.ts#L190)

**Usage**

```ts
setRayVehicleWheel(car, index, changes)
```

`setRayVehicleWheel(car, index, changes)` changes settings of one wheel of a ray vehicle. The rolling angle of the wheel stays.

## Import

```ts
import { setRayVehicleWheel } from '@danielsimonjr/physjs';
```

## Details

- `changes` has the fields of `addRayVehicleWheel`. A field that you omit keeps its value.
- Use it in each frame for the driver input: `steering` in radians, `engineForce` in N, and `brake` in N s for each update.
- A brake has no effect on a wheel whose `engineForce` is not 0.
- The new settings are checked together. If a value is not valid, the call throws and the wheel does not change.
- An index that names no wheel throws a `RangeError` (`unknown vehicle wheel`).
- The change is used by the next `updateRayVehicle`. The function does not wake the chassis.

### TypeScript signatures

```ts
function setRayVehicleWheel(car: RayVehicle, index: number, changes: Partial<RayVehicleWheelOptions>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createRayVehicle, createWorld, getLinearVelocity, setRayVehicleWheel, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Set an engine force of 6 N. The next update of 1/60 s gives a forward impulse of 0.1 N s.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setRayVehicleWheel(car, 0, { engineForce: 6 });
const [{ forwardImpulse }] = updateRayVehicle(world, car, 1 / 60);
assert.ok(Math.abs(forwardImpulse - 0.1) < 1e-9);
console.log(forwardImpulse.toFixed(6));
```
**Out[1]=**
```text
0.100000
```

### Scope

A steering angle of pi/2 turns the drive from +x to -z. The velocity has 0 m/s along x and -0.1 m/s along z.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setRayVehicleWheel(car, 0, { engineForce: 6, steering: Math.PI / 2 });
updateRayVehicle(world, car, 1 / 60);
const v = getLinearVelocity(world, chassis);
assert.ok(Math.abs(v[0]) < 1e-9 && Math.abs(v[2] + 0.1) < 1e-9);
console.log(Math.abs(v[0]).toFixed(6), v[2].toFixed(6));
```
**Out[2]=**
```text
0.000000 -0.100000
```

### Properties and Relations

The call is a patch. The stiffness stays 100.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setRayVehicleWheel(car, 0, { brake: 2 });
const { stiffness, brake } = car.wheels[0].options;
assert.deepEqual([stiffness, brake], [100, 2]);
console.log(stiffness, brake);
```
**Out[3]=**
```text
100 2
```

### Possible Issues

The engine force has priority over the brake. With both, the forward impulse is still 0.1 N s.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setRayVehicleWheel(car, 0, { engineForce: 6, brake: 100 });
const [{ forwardImpulse }] = updateRayVehicle(world, car, 1 / 60);
assert.ok(Math.abs(forwardImpulse - 0.1) < 1e-9);
console.log(forwardImpulse.toFixed(6));
```
**Out[4]=**
```text
0.100000
```

A vehicle with 1 wheel has no wheel 1.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
let message = '';
try {
  setRayVehicleWheel(car, 1, { brake: 1 });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: unknown vehicle wheel');
console.log(message);
```
**Out[5]=**
```text
RangeError: unknown vehicle wheel
```

## See Also

See [`addRayVehicleWheel`](addRayVehicleWheel.md) for the fields, [`updateRayVehicle`](updateRayVehicle.md) to use them, and [`getRayVehicleState`](getRayVehicleState.md).

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`updateRayVehicle`](updateRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L190`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/ray-vehicle.ts#L190)

<!-- END GENERATED -->
