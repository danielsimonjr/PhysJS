[PhysJS Reference](../../index.md) / [Dynamics](index.md) / updateRayVehicle

# updateRayVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:235`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L235)

**Usage**

```ts
updateRayVehicle(world, car, dt, filter?)
```

`updateRayVehicle(world, car, dt, filter?)` casts the wheel rays, applies the suspension, drive, brake and side impulses to the chassis, and returns one contact record for each wheel. Call it before each `step` with the same `dt`.

## Import

```ts
import { updateRayVehicle } from '@danielsimonjr/physjs';
```

## Details

- Each ray starts at the wheel anchor and has the length `radius + restLength`. The chassis is excluded from the rays. `filter` can exclude more colliders. Sensors are hit unless the filter excludes them.
- The suspension force is `mass * (stiffness * depth - damping * speed)` when the ray is along the road normal, and not less than 0. The impulse is that force times `dt`, with the force limited to `maxForce`.
- The side impulse reduces the side slip. The forward impulse comes from `engineForce * dt`, or from the brake when the engine force is 0.
- The tyre impulses of a wheel are limited together: `hypot(0.5 * forward, side)` is not greater than `frictionSlip * suspensionForce * dt`. A forward impulse without a side impulse can thus reach twice that value.
- The velocity of the chassis changes at the call. The road gets no reaction impulse, also when it is a dynamic body.
- A contact has `hardPoint`, `point`, `normal`, `hit` (only when the ray hit), `length`, `suspensionForce` (N, without the limit), the three impulses (N s) and the rolling angle `rotation` (rad).
- A wheel in the air continues to roll. Its rolling increment decreases by 1 % in each update.
- The chassis must be an enabled dynamic body of a 3-D world, and `dt` must be positive. If not, the call throws a `RangeError`. The chassis and the wheels do not change after an error.
- The controller stores the chassis handle, which holds no world identity. With another world, `updateRayVehicle` can drive an unrelated dynamic body that has the same handle.

### TypeScript signatures

```ts
function updateRayVehicle(world: World, car: RayVehicle, dt: number, filter?: Omit<QueryFilter, "excludeBody">): RayVehicleContact[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createRayVehicle, createWorld, getLinearVelocity, getPosition, setPosition, setRayVehicleWheel, step, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

One wheel with a depth of 0.1 m and a stiffness of 100 on 1 kg. The suspension force is 10 N.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
const [contact] = updateRayVehicle(world, car, 1 / 60);
assert.ok(Math.abs(contact.suspensionForce - 10) < 1e-6);
assert.ok(Math.abs(contact.length - 0.7) < 1e-9);
console.log(contact.suspensionForce.toFixed(4), contact.length.toFixed(4));
```
**Out[1]=**
```text
10.0000 0.7000
```

### Scope

Drive the vehicle. An engine force of 6 N for one update of 1/60 s gives 0.1 m/s along x.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setRayVehicleWheel(car, 0, { engineForce: 6 });
updateRayVehicle(world, car, 1 / 60);
const vx = getLinearVelocity(world, chassis)[0];
assert.ok(Math.abs(vx - 0.1) < 1e-9);
console.log(vx.toFixed(6));
```
**Out[2]=**
```text
0.100000
```

A wheel that does not reach the road has no `hit` and a force of 0 N.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
setPosition(world, chassis, [0, 5, 0]);
const [contact] = updateRayVehicle(world, car, 1 / 60);
assert.equal('hit' in contact, false);
assert.equal(contact.suspensionForce, 0);
console.log('hit' in contact, contact.suspensionForce);
```
**Out[3]=**
```text
false 0
```

### Properties and Relations

The suspension of 10 N carries the weight of 1 kg at 10 m/s^2. After the update and one step, the vertical speed is 0 m/s.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
updateRayVehicle(world, car, 1 / 60);
step(world, 1 / 60);
const vy = Math.abs(getLinearVelocity(world, chassis)[1]);
assert.ok(vy < 1e-9);
console.log(vy.toFixed(6));
```
**Out[4]=**
```text
0.000000
```

### Possible Issues

The function does not step the world. The velocity changes, but the height stays 1 m until `step`.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const road = addBody(world, { type: 'static', position: [0, -0.5, 0] });
addCollider(world, road, { shape: { type: 'box', halfExtents: [50, 0.5, 50] }, density: 1 });
const chassis = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, chassis, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 1 });
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [0, 0, 1], restLength: 0.8, radius: 0.3, stiffness: 100 };
const car = createRayVehicle(world, chassis, { wheels: [wheel] });
updateRayVehicle(world, car, 1 / 60);
const y = getPosition(world, chassis)[1];
const vy = getLinearVelocity(world, chassis)[1];
assert.equal(y, 1);
assert.ok(Math.abs(vy - 10 / 60) < 1e-9);
console.log(y, vy.toFixed(6));
```
**Out[5]=**
```text
1 0.166667
```

The controller carries no world identity. With another world, it drives the unrelated second body of that world.

**In[6]:=**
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
const speeds = [getLinearVelocity(world, chassis)[1], getLinearVelocity(other, bystander)[1]];
assert.equal(speeds[0], 0);
assert.ok(Math.abs(speeds[1] - 10 / 60) < 1e-9);
console.log(speeds.map((x) => x.toFixed(6)));
```
**Out[6]=**
```text
["0.000000","0.166667"]
```

## See Also

See [`createRayVehicle`](createRayVehicle.md), [`setRayVehicleWheel`](setRayVehicleWheel.md) for the driver input, [`step`](../world/step.md), and [`applyRayWheel`](applyRayWheel.md) for a wheel that uses forces.

[`createRayVehicle`](createRayVehicle.md) · [`setRayVehicleWheel`](setRayVehicleWheel.md) · [`step`](../world/step.md) · [`applyRayWheel`](applyRayWheel.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L235`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L235)

<!-- END GENERATED -->
