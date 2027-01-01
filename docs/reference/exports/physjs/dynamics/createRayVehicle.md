[PhysJS Reference](../../index.md) / [Dynamics](index.md) / createRayVehicle

# createRayVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:166`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/ray-vehicle.ts#L166)

**Usage**

```ts
createRayVehicle(world, chassis, options?)
```

`createRayVehicle(world, chassis, options?)` creates a vehicle controller for a dynamic body of a 3-D world. Each wheel is a suspension ray that applies impulses to the chassis.

## Import

```ts
import { createRayVehicle } from '@danielsimonjr/physjs';
```

## Details

- `options.wheels` is a list of wheel settings, as for `addRayVehicleWheel`. You can also add wheels later.
- `upAxis` and `forwardAxis` are the chassis axes 0, 1 or 2 for x, y and z. The defaults are 1 (y up) and 0 (x forward). They must be different.
- `controllerConvention: "rapier"` uses the ray normals and the wake rules of Rapier. The default is `"physjs"`.
- The controller is a plain object with `chassis`, `upAxis`, `forwardAxis`, `speed`, `wheels` and, when it was set, `controllerConvention`. It is not part of the world, so `snapshot` does not save it. Use `getRayVehicleState`.
- The function does not change the world. The wheels carry and drive the chassis only when you call `updateRayVehicle` before each step.
- A body that is not dynamic, or a 2-D world, throws a `RangeError`. An unknown option throws an error.
- The controller stores the chassis handle, which holds no world identity. With another world, `updateRayVehicle` can drive an unrelated dynamic body that has the same handle.

### TypeScript signatures

```ts
function createRayVehicle(world: World, chassis: BodyHandle, options?: RayVehicleOptions): RayVehicle
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createRayVehicle, createWorld, getLinearVelocity, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a vehicle with 1 wheel.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const { wheels, speed } = car;
assert.equal(wheels.length, 1);
assert.equal(speed, 0);
console.log(wheels.length, speed);
```
**Out[1]=**
```text
1 0
```

### Scope

Use z as the forward axis.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { forwardAxis: 2 });
const axes = [car.upAxis, car.forwardAxis];
assert.deepEqual(axes, [1, 2]);
console.log(axes);
```
**Out[2]=**
```text
[1,2]
```

### Properties and Relations

The creation does not move the chassis. Only the update changes its velocity: 0 and then 10 / 60 = 0.166667 m/s upward.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const before = getLinearVelocity(world, chassis)[1];
updateRayVehicle(world, car, 1 / 60);
const after = getLinearVelocity(world, chassis)[1];
assert.equal(before, 0);
assert.ok(Math.abs(after - 10 / 60) < 1e-9);
console.log(before, after.toFixed(6));
```
**Out[3]=**
```text
0 0.166667
```

### Possible Issues

The chassis must be dynamic.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
let message = '';
try {
  createRayVehicle(world, road);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: expected a dynamic 3D chassis');
console.log(message);
```
**Out[4]=**
```text
RangeError: expected a dynamic 3D chassis
```

The controller carries no world identity. Used with another world, it drives the unrelated second body of that world.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const other = createWorld({ dims: 3, gravity: [0, 0, 0] });
addCollider(other, addBody(other, { type: 'static', position: [0, -0.5, 0] }), { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const bystander = addBody(other, { type: 'dynamic', mass: 1, position: [0, 1, 0] });
updateRayVehicle(other, car, 1 / 60);
const vy = getLinearVelocity(other, bystander)[1];
assert.equal(bystander, car.chassis);
assert.ok(Math.abs(vy - 10 / 60) < 1e-9);
console.log(vy.toFixed(6));
```
**Out[5]=**
```text
0.166667
```

## See Also

See [`addRayVehicleWheel`](addRayVehicleWheel.md) for the wheel settings, [`updateRayVehicle`](updateRayVehicle.md) to drive it, [`getRayVehicleState`](getRayVehicleState.md) to save it, and [`applyRayWheel`](applyRayWheel.md) for a single wheel with forces.

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`updateRayVehicle`](updateRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`applyRayWheel`](applyRayWheel.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L166`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/dynamics/ray-vehicle.ts#L166)

<!-- END GENERATED -->
