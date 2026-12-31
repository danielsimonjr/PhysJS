[PhysJS Reference](../../index.md) / [Dynamics](index.md) / updateRayVehicle

# updateRayVehicle

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/ray-vehicle.ts:235`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L235)

**Usage**

```ts
updateRayVehicle(world, car, dt, filter?)
```

`updateRayVehicle(world, car, dt, filter?)` casts one suspension ray per wheel from the chassis, applies the suspension and tyre impulses to the chassis velocity before the next step, advances each wheel's rolling angle, and returns one `RayVehicleContact` per wheel in wheel order.

## Import

```ts
import { updateRayVehicle } from '@danielsimonjr/physjs';
```

## Details

- Call this every frame before `step` on a controller built by `createRayVehicle`. It reads no stored pose of its own: each ray starts at the wheel anchor transformed to world space, points along the suspension direction, and has distance `radius + restLength` metres. The chassis itself is excluded by `excludeBody`, so `filter` accepts only the remaining `QueryFilter` fields (`flags`, `excludeCollider`, `excludeSensors`, `groups`, `types`, `predicate`).
- On a hit, suspension compression is `depth = travel - hit.distance` clamped to `maxTravel` in metres and contact `length` is `restLength - depth`. The normal component is `suspensionForce = max(0, mass * (stiffness * depth * factor - damping * rate))` in newtons, where `factor` scales the spring and velocity demand by `1 / (-dot(normal, down))` for oblique rays, `rate` is the chassis approach speed along the contact normal (0 when the cosine is at most 0.1), and `damping` is `compression` when closing (`rate < 0`) and `relaxation` when opening. `stiffness`, `compression` and `relaxation` act per unit chassis mass, so the same wheel options carry double load on a double-mass chassis.
- `normalImpulse = min(maxForce, suspensionForce) * dt` is applied along the contact normal and is capped by `maxForce` (N s with dt in seconds). `suspensionForce` in the returned contact stays uncapped.
- Tyre impulses are also N s: an engine wheel produces `forwardImpulse = engineForce * dt`; when `engineForce` is 0 and `brake` is positive, braking solves the relative velocity along the contact forward direction with the combined longitudinal effective mass of chassis and struck body, divides the demand across all hit wheels, and clamps the result to `-brake` to `+brake`. The side impulse solves the relative lateral velocity with the combined lateral effective mass and coefficient `sideStiffness` (factor -0.2). Both impulses are rescaled together to satisfy the friction ellipse `hypot(forwardImpulse / 2, sideImpulse) <= suspensionForce * dt * frictionSlip`.
- Impulses are applied as `impulse = direction * magnitude` at the contact arm using the chassis effective mass matrix, so a drive impulse also spins the chassis about its inertia. All velocity changes are staged in a copy: they are committed to the world with `setLinearVelocity` and `setAngularVelocity` only when at least one impulse was applied, and only after every query, impulse and wheel angle is finite.
- `car.speed` is the signed magnitude in m/s of the pre-update chassis velocity: `length(v)` negated when the velocity points against the chassis forward axis.
- The rolling angle advances by `delta = dot(velocity at the hard point, forward) * dt / radius` in radians on a hit; on a miss the wheel carries `0.99 * delta` from the previous frame through `deltaRotation`, so a lifted wheel keeps spinning instead of stopping. The accumulated angle is stored on `car.wheels[i].rotation` and repeated in contact `rotation`.
- With the `rapier` convention, hits at distance 0 recover the struck surface's back normal by inverse ray without consulting other colliders or calling the filter predicate twice, velocity commits use the stored columns plus the axis-lock constraint pass, and the chassis wakes only when some wheel has positive `engineForce` (suspension and friction can still change stored velocity while asleep).
- The update is all-or-nothing: `dt` that is not a finite number > 0 (`RangeError: vehicle step must be a finite number > 0; got ...`), a chassis that is not dynamic in a 3-D world, a disabled chassis (`RangeError: disabled vehicle chassis`), a filter predicate that throws, or a non-finite result (`RangeError: wheel response overflow` / `vehicle velocity overflow`) leaves the controller state and the world exactly as they were.

### TypeScript signatures

```ts
function updateRayVehicle(world: World, car: RayVehicle, dt: number, filter?: Omit<QueryFilter, "excludeBody">): RayVehicleContact[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createRayVehicle, createWorld, getLinearVelocity, getRayVehicleState, QueryFilterFlags, setBodyEnabled, updateRayVehicle } from '@danielsimonjr/physjs';
```

### Basic Examples

Settle one wheel on a box floor and read the contact record.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30], position: [0, 0.62, 0] });
const car = createRayVehicle(world, chassis, {
  forwardAxis: 2,
  wheels: [{ anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 }],
});
const r = updateRayVehicle(world, car, 0.02)[0];
console.log(JSON.stringify({
  length: +r.length.toFixed(4),
  force: +r.suspensionForce.toFixed(4),
  impulse: +r.normalImpulse.toFixed(4),
  rotation: +r.rotation.toFixed(4),
  hit: r.hit !== undefined,
}));
```
**Out[1]=**
```text
{"length":0.32,"force":105.84,"impulse":2.1168,"rotation":0,"hit":true}
```

Rolling wheel: the contact reports the cast geometry in world space and the angle advanced in one frame.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
const chassis = addBody(world, {
  type: 'dynamic',
  mass: 100,
  inertia: [30, 30, 30],
  position: [0, 0.7, 0],
  linearVelocity: [0, 0, 1],
});
const car = createRayVehicle(world, chassis, {
  forwardAxis: 2,
  wheels: [{ anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 }],
});
const r = updateRayVehicle(world, car, 0.02)[0];
console.log(JSON.stringify({
  speed: car.speed,
  hardPoint: r.hardPoint.map((x) => +x.toFixed(2)),
  point: r.point.map((x) => +x.toFixed(2)),
  normal: r.normal.map((x) => +x.toFixed(2)),
  rotation: +r.rotation.toFixed(4),
}));
```
**Out[2]=**
```text
{"speed":1,"hardPoint":[0,0.7,0],"point":[0,0,0],"normal":[0,1,0],"rotation":0.0667}
```

### Scope

The step length must be a finite number > 0 and the chassis must still be enabled.

**In[3]:=**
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
attempt(() => updateRayVehicle(world, car, 0));
attempt(() => updateRayVehicle(world, car, NaN));
attempt(() => updateRayVehicle(world, car, Infinity));
setBodyEnabled(world, chassis, false);
attempt(() => updateRayVehicle(world, car, 0.02));
```
**Out[3]=**
```text
RangeError: vehicle step must be a finite number > 0; got 0
RangeError: vehicle step must be a finite number > 0; got NaN
RangeError: vehicle step must be a finite number > 0; got Infinity
RangeError: disabled vehicle chassis
```

A filter predicate that throws mid-update aborts the whole update: no velocity is committed and the controller keeps its state.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30], position: [0, 0.7, 0] });
const geo = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const car = createRayVehicle(world, chassis, { forwardAxis: 2, wheels: [geo, { ...geo, anchor: [0.3, 0, 0] }] });
const saved = getRayVehicleState(car);
const before = checksum(world);
let calls = 0;
try {
  updateRayVehicle(world, car, 0.02, {
    predicate() {
      if (++calls === 2) throw Error('second cast');
      return true;
    },
  });
} catch (e) {
  console.log(e.message);
}
console.log(JSON.stringify({
  calls,
  speed: car.speed,
  rotation: car.wheels[0].rotation,
  untouched:
    JSON.stringify(getRayVehicleState(car)) === JSON.stringify(saved) && checksum(world) === before,
}));
```
**Out[4]=**
```text
second cast
{"calls":2,"speed":0,"rotation":0,"untouched":true}
```

### Properties and Relations

Drive turns into a forwardImpulse of engineForce * dt applied at the contact, which spins the wheel and moves the chassis along its forward axis.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30], position: [0, 0.62, 0] });
const car = createRayVehicle(world, chassis, {
  forwardAxis: 2,
  wheels: [{ anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3, engineForce: 900 }],
});
const r = updateRayVehicle(world, car, 0.02)[0];
const v = getLinearVelocity(world, chassis);
console.log(JSON.stringify({
  forwardImpulse: +r.forwardImpulse.toFixed(3),
  speed: car.speed,
  vz: +v[2].toFixed(2),
  vy: +v[1].toFixed(4),
}));
```
**Out[5]=**
```text
{"forwardImpulse":18,"speed":0,"vz":0.18,"vy":0.0212}
```

An airborne miss carries 0.99 of the last rolling increment, so the wheel keeps turning while the suspension force drops to 0.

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
const car = createRayVehicle(world, chassis, {
  forwardAxis: 2,
  wheels: [{ anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 }],
});
const onRoad = updateRayVehicle(world, car, 0.02)[0];
const inAir = updateRayVehicle(world, car, 0.02, { flags: QueryFilterFlags.EXCLUDE_FIXED })[0];
console.log(JSON.stringify({
  hit: onRoad.hit !== undefined,
  length: +onRoad.length.toFixed(2),
  force: +onRoad.suspensionForce.toFixed(2),
  rotation: +onRoad.rotation.toFixed(4),
  airHit: inAir.hit !== undefined,
  airForce: inAir.suspensionForce,
  airRotation: +inAir.rotation.toFixed(4),
}));
```
**Out[6]=**
```text
{"hit":true,"length":0.4,"force":58.8,"rotation":0.0667,"airHit":false,"airForce":0,"airRotation":0.1327}
```

### Possible Issues

maxForce caps the applied impulse without telling the contact: suspensionForce stays uncapped while normalImpulse is clamped, and a low frictionSlip starves the drive.

**In[7]:=**
```ts
const geo = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const rig = (wheel) => {
  const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
  const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
  addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
  const chassis = addBody(world, { type: 'dynamic', mass: 100, inertia: [30, 30, 30], position: [0, 0.62, 0] });
  return { world, car: createRayVehicle(world, chassis, { forwardAxis: 2, wheels: [wheel] }) };
};
const hard = rig({ ...geo, maxForce: 50 });
const soft = rig({ ...geo, engineForce: 900, frictionSlip: 0.1 });
const h = updateRayVehicle(hard.world, hard.car, 0.02)[0];
const s = updateRayVehicle(soft.world, soft.car, 0.02)[0];
console.log(JSON.stringify({
  spring: +h.suspensionForce.toFixed(2),
  cappedImpulse: h.normalImpulse,
  drive: +s.forwardImpulse.toFixed(4),
}));
```
**Out[7]=**
```text
{"spring":105.84,"cappedImpulse":1,"drive":0.4234}
```

The spring and damper scale with chassis mass: identical wheel options give a twice-as-heavy chassis twice the suspension load, so wheels need retuning per chassis.

**In[8]:=**
```ts
const wheel = { anchor: [0, 0, 0], direction: [0, -1, 0], axle: [-1, 0, 0], restLength: 0.5, radius: 0.3 };
const rig = (mass) => {
  const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
  const ground = addBody(world, { type: 'static', position: [0, -0.25, 0] });
  addCollider(world, ground, { shape: { type: 'box', halfExtents: [40, 0.25, 40] }, density: 1, contributesMass: false });
  const chassis = addBody(world, { type: 'dynamic', mass, inertia: [30, 30, 30], position: [0, 0.62, 0] });
  return { world, car: createRayVehicle(world, chassis, { forwardAxis: 2, wheels: [{ ...wheel }] }) };
};
const a = rig(50), b = rig(100);
const f = updateRayVehicle(a.world, a.car, 0.02)[0].suspensionForce;
const g = updateRayVehicle(b.world, b.car, 0.02)[0].suspensionForce;
console.log(Math.abs(g - 2 * f) < 1e-9);
console.log(JSON.stringify([+f.toFixed(2), +g.toFixed(2)]));
```
**Out[8]=**
```text
true
[52.92,105.84]
```

## See Also

See [`createRayVehicle`](createRayVehicle.md) for the controller this advances, [`addRayVehicleWheel`](addRayVehicleWheel.md) and [`setRayVehicleWheel`](setRayVehicleWheel.md) for the wheel set it casts, [`getRayVehicleState`](getRayVehicleState.md) and [`setRayVehicleState`](setRayVehicleState.md) for copying and restoring controller state, and [`previewRayWheel`](previewRayWheel.md) and [`applyRayWheel`](applyRayWheel.md) for the single-wheel primitives.

[`createRayVehicle`](createRayVehicle.md) · [`addRayVehicleWheel`](addRayVehicleWheel.md) · [`setRayVehicleWheel`](setRayVehicleWheel.md) · [`getRayVehicleState`](getRayVehicleState.md) · [`setRayVehicleState`](setRayVehicleState.md) · [`previewRayWheel`](previewRayWheel.md) · [`applyRayWheel`](applyRayWheel.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/ray-vehicle.ts#L235`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/ray-vehicle.ts#L235)

<!-- END GENERATED -->
