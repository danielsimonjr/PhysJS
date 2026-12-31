[PhysJS Reference](../../index.md) / [Dynamics](index.md) / setRayVehicleWheel

# setRayVehicleWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:190`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L190)

**Usage**

```ts
setRayVehicleWheel(car, index, changes)
```

`setRayVehicleWheel(car, index, changes)` validates `changes` merged over the current options of wheel `index` and replaces the wheel's settings in place, preserving its rolling angle.

## Import

```ts
import { setRayVehicleWheel } from '@danielsimonjr/physjs';
```

## Details

- Works on a controller built by `createRayVehicle` (or loaded from a scenario): it edits `car.wheels[index].options` only, touches no world and no body, so a change acts when the next `updateRayVehicle` runs. Only `wheel.options` is replaced; the accumulated `rotation` (radians) and the airborne carry-over `deltaRotation` stay as they are.
- `index` must be an integer that names an existing wheel: a fractional, non-finite, negative or out-of-range index, or an empty controller, throws `RangeError: unknown vehicle wheel` and leaves every wheel unchanged.
- `changes` is a partial `RayVehicleWheelOptions` merged over the wheel's current, already validated options, so omitted keys keep their current values, including geometry normalized when the wheel was appended. The merged record is fully revalidated the same way `addRayVehicleWheel` validates a new wheel; because validation happens before assignment, any failed edit leaves the wheel exactly as before.
- `anchor` stays in metres in the authored chassis frame without normalization; `direction` and `axle` are re-normalized to unit length, and an already normalized axis keeps its components bit for bit. A zero, non-finite direction or axle, or one parallel to the other (cross-product length at most 1e-9), throws `RangeError: invalid wheel axes` before the merge is stored.
- Coefficient rules match `addRayVehicleWheel`: omitted keys may be supplied at any time and must stay finite and non-negative, except `steering` (radians about the negative suspension direction) and `engineForce` (N), which accept any finite number. Units: `maxForce` N, `brake` N s impulse limit per update; `stiffness`, `compression` and `relaxation` are per unit chassis mass. Rejected values throw `RangeError` repeating the field label and rule; unknown field names and wrong-length vectors throw `TypeError`.
- A typical use is retuning drive between updates, for example setting `engineForce`, `brake` and `steering` per frame before each `updateRayVehicle` call. Under the `rapier` convention a wheel whose `engineForce` is positive also wakes a sleeping chassis on the next update.
- Companions: `addRayVehicleWheel` appends a fresh wheel at rotation 0, `getRayVehicleState` copies settings and rolling history with this function's edits included, and `setRayVehicleState` restores them on a controller with the same chassis.

### TypeScript signatures

```ts
function setRayVehicleWheel(car: RayVehicle, index: number, changes: Partial<RayVehicleWheelOptions>): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addRayVehicleWheel, createRayVehicle, createWorld, getRayVehicleState, setRayVehicleState, setRayVehicleWheel, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Retune the front wheel of a two-wheel controller and read back the edited settings.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const geo = { anchor: [0.55, 0, 0.9], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { wheels: [geo, { ...geo, anchor: [-0.55, 0, 0.9] }] });
setRayVehicleWheel(car, 0, { radius: 0.35, engineForce: 500, steering: 0.2 });
const s = getRayVehicleState(car);
console.log(JSON.stringify({ front: { radius: s.wheels[0].options.radius, restLength: s.wheels[0].options.restLength, engineForce: s.wheels[0].options.engineForce, steering: s.wheels[0].options.steering }, rearRadius: s.wheels[1].options.radius }));
```
**Out[1]=**
```text
{"front":{"radius":0.35,"restLength":0.5,"engineForce":500,"steering":0.2},"rearRadius":0.3}
```

Replace wheel geometry with a non-unit suspension direction, which is normalized on store like at append time.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, { anchor: [0, 0, 0.9], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 });
setRayVehicleWheel(car, 0, { radius: 0.32, anchor: [0.7, 0.08, 0.84], direction: new Float64Array([0, -3, 0]) });
const o = getRayVehicleState(car).wheels[0].options;
console.log(JSON.stringify([o.radius, o.anchor, Array.from(o.direction), Array.from(o.axle)]));
```
**Out[2]=**
```text
[0.32,[0.7,0.08,0.84],[0,-1,0],[-1,0,0]]
```

### Scope

A partial change merges over the current options, so unsupplied keys keep their validated values.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, { anchor: [0, 0, 0.9], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 });
const before = getRayVehicleState(car).wheels[0].options;
setRayVehicleWheel(car, 0, { maxForce: 9000, brake: 0.5 });
const after = getRayVehicleState(car).wheels[0].options;
console.log(JSON.stringify({ kept: { direction: Array.from(after.direction), axle: Array.from(after.axle), restLength: after.restLength, radius: after.radius }, changed: { maxForce: after.maxForce, brake: after.brake }, sameGeometry: JSON.stringify([after.anchor, after.direction, after.axle, after.restLength, after.radius]) === JSON.stringify([before.anchor, before.direction, before.axle, before.restLength, before.radius]) }));
```
**Out[3]=**
```text
{"kept":{"direction":[0,-1,0],"axle":[-1,0,0],"restLength":0.5,"radius":0.3},"changed":{"maxForce":9000,"brake":0.5},"sameGeometry":true}
```

An edit takes effect on the next update: adding engine force produces a forward impulse where there was none.

**In[4]:=**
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
const before = updateRayVehicle(world, car, 0.02)[0].forwardImpulse;
setRayVehicleWheel(car, 0, { engineForce: 40 });
const after = updateRayVehicle(world, car, 0.02)[0].forwardImpulse;
console.log(JSON.stringify({ before, after }));
```
**Out[4]=**
```text
{"before":0,"after":0.8}
```

### Properties and Relations

Editing settings preserves the rolling angle accumulated by past updates, while an appended wheel starts at rotation 0.

**In[5]:=**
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
updateRayVehicle(world, car, 0.02);
const rotBefore = car.wheels[0].rotation;
setRayVehicleWheel(car, 0, { radius: 0.31, engineForce: 10 });
console.log(JSON.stringify({ rotationPreserved: car.wheels[0].rotation === rotBefore, editedRadius: car.wheels[0].options.radius, appendedIndex: addRayVehicleWheel(car, { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 }), appendedRotation: car.wheels[1].rotation }));
```
**Out[5]=**
```text
{"rotationPreserved":true,"editedRadius":0.31,"appendedIndex":1,"appendedRotation":0}
```

Edits travel with the controller state: getRayVehicleState copies them and setRayVehicleState carries them to a new controller.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, { anchor: [0, 0, 0.9], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 });
setRayVehicleWheel(car, 0, { stiffness: 30, brake: 1.5 });
const saved = getRayVehicleState(car);
const car2 = createRayVehicle(world, chassis);
setRayVehicleState(car2, saved);
const restored = getRayVehicleState(car2).wheels[0].options;
console.log(JSON.stringify({ carried: restored.stiffness === 30 && restored.brake === 1.5, sameState: JSON.stringify(getRayVehicleState(car2)) === JSON.stringify(saved) }));
```
**Out[6]=**
```text
{"carried":true,"sameState":true}
```

### Possible Issues

A fractional, negative or out-of-range index throws and leaves every wheel unchanged.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, { anchor: [0, 0, 0.9], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 });
const before = getRayVehicleState(car);
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setRayVehicleWheel(car, 1, { radius: 1 }));
attempt(() => setRayVehicleWheel(car, -1, { radius: 1 }));
attempt(() => setRayVehicleWheel(car, 0.5, { radius: 1 }));
console.log('unchanged: ' + (JSON.stringify(getRayVehicleState(car)) === JSON.stringify(before)));
```
**Out[7]=**
```text
RangeError: unknown vehicle wheel
RangeError: unknown vehicle wheel
RangeError: unknown vehicle wheel
unchanged: true
```

The merged record is fully revalidated, so an invalid change throws without storing anything.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const chassis = addBody(world, { type: 'dynamic', mass: 800 });
const car = createRayVehicle(world, chassis);
addRayVehicleWheel(car, { anchor: [0, 0, 0.9], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 });
const attempt = (fn) => {
  try {
    fn();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => setRayVehicleWheel(car, 0, { axle: [0, -1, 0] }));
attempt(() => setRayVehicleWheel(car, 0, { radius: -0.3 }));
attempt(() => setRayVehicleWheel(car, 0, { engineForce: NaN }));
attempt(() => setRayVehicleWheel(car, 0, { spring: 10 }));
attempt(() => setRayVehicleWheel(car, 0, { anchor: [1, 0] }));
```
**Out[8]=**
```text
RangeError: invalid wheel axes
RangeError: radius must be a finite number > 0; got -0.3
RangeError: wheel engineForce must be a finite number; got NaN
TypeError: ray wheel has no field "spring"; known fields: anchor, direction, axle, restLength, radius, maxTravel, stiffness, compression, relaxation, maxForce, frictionSlip, sideStiffness, steering, engineForce, brake
TypeError: wheel anchor must be an array of 3 numbers; got [1,0]
```

## See Also

See [`addRayVehicleWheel`](addRayVehicleWheel.md) for appending a fresh wheel, [`createRayVehicle`](createRayVehicle.md) for the controller that owns the wheels, [`getRayVehicleState`](getRayVehicleState.md) and [`setRayVehicleState`](setRayVehicleState.md) for copying controller state with these edits included, and [`updateRayVehicle`](updateRayVehicle.md) for the per-wheel ray cast and impulses an edit feeds.

[`addRayVehicleWheel`](addRayVehicleWheel.md) · [`createRayVehicle`](createRayVehicle.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`setRayVehicleState`](setRayVehicleState.md) · [`updateRayVehicle`](updateRayVehicle.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L190`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L190)

<!-- END GENERATED -->
