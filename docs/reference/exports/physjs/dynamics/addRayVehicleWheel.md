[PhysJS Reference](../../index.md) / [Dynamics](index.md) / addRayVehicleWheel

# addRayVehicleWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:185`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/ray-vehicle.ts#L185)

**Usage**

```ts
addRayVehicleWheel(car, options)
```

`addRayVehicleWheel(car, options)` adds a wheel to a ray vehicle and returns its index, which starts at 0.

## Import

```ts
import { addRayVehicleWheel } from '@danielsimonjr/physjs';
```

## Details

- `options` needs `anchor`, `direction`, `axle`, `restLength` and `radius`, in metres for the lengths.
- `anchor` (m), `direction` and `axle` are in the authored chassis frame. `direction` points from the chassis to the road. `direction` and `axle` are normalized and must not be parallel.
- The defaults are: `maxTravel` 5 m, `stiffness` 5.88, `compression` 0.83, `relaxation` 0.88, `maxForce` 6000 N, `frictionSlip` 10.5, `sideStiffness` 1, and 0 for `steering`, `engineForce` and `brake`.
- `stiffness`, `compression` and `relaxation` are per unit of chassis mass. When the ray is along the road normal, the suspension force is the chassis mass times `stiffness * depth - damping * speed`, and not less than 0. On a slope, the depth and the speed are divided by the cosine of the angle between the ray and the normal. When this cosine is 0.1 or less, the depth is multiplied by 10 and the damping is 0.
- `steering` is an angle in radians about the negative suspension direction. For a wheel that points down, a positive angle turns it counterclockwise when seen from above.
- `engineForce` is a force in N along the wheel. `brake` is the largest brake impulse for each update, in N s.
- The rolling angle of the new wheel is 0. The settings are copied, so a later change of `options` has no effect.
- A length, coefficient or axis that is not valid throws an error, and no wheel is added.

### TypeScript signatures

```ts
function addRayVehicleWheel(car: RayVehicle, options: RayVehicleWheelOptions): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addRayVehicleWheel, createRayVehicle, createWorld, setMassProperties, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Add 2 wheels. Their indices are 0 and 1.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis);
const indices = [addRayVehicleWheel(car, wheel), addRayVehicleWheel(car, { ...wheel, anchor: [1, 0, 0] })];
assert.deepEqual(indices, [0, 1]);
console.log(indices);
```
**Out[1]=**
```text
[0,1]
```

### Scope

Read some defaults from the stored settings.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3 });
const { stiffness, frictionSlip, maxForce } = car.wheels[0].options;
assert.deepEqual([stiffness, frictionSlip, maxForce], [5.88, 10.5, 6000]);
console.log(stiffness, frictionSlip, maxForce);
```
**Out[2]=**
```text
5.88 10.5 6000
```

### Properties and Relations

A direction is normalized. `[0, -2, 0]` becomes `[0, -1, 0]`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, { ...wheel, direction: [0, -2, 0] });
const direction = car.wheels[0].options.direction.map((x) => x + 0);
assert.deepEqual(direction, [0, -1, 0]);
console.log(direction);
```
**Out[3]=**
```text
[0,-1,0]
```

### Possible Issues

A direction parallel to the axle throws, and the vehicle has 0 wheels.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis);
let message = '';
try {
  addRayVehicleWheel(car, { ...wheel, axle: [0, 1, 0] });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: invalid wheel axes');
assert.equal(car.wheels.length, 0);
console.log(message, car.wheels.length);
```
**Out[4]=**
```text
RangeError: invalid wheel axes 0
```

The stiffness is per unit of mass. A chassis of 2 kg with a stiffness of 100 and a depth of 0.1 m gets 20 N, not 10 N.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setMassProperties(world, chassis, 2, [1, 1, 1]);
const [{ suspensionForce }] = updateRayVehicle(world, car, 1 / 60);
assert.ok(Math.abs(suspensionForce - 20) < 1e-6);
console.log(suspensionForce.toFixed(4));
```
**Out[5]=**
```text
20.0000
```

## See Also

See [`setRayVehicleWheel`](setRayVehicleWheel.md) to change a wheel, [`createRayVehicle`](createRayVehicle.md), and [`updateRayVehicle`](updateRayVehicle.md).

[`setRayVehicleWheel`](setRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`updateRayVehicle`](updateRayVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L185`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/ray-vehicle.ts#L185)

<!-- END GENERATED -->
