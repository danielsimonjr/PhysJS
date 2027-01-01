[PhysJS Reference](../../index.md) / [Dynamics](index.md) / previewRayWheel

# previewRayWheel

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:808`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/controller.ts#L808)

**Usage**

```ts
previewRayWheel(world, chassis, wheel)
```

`previewRayWheel(world, chassis, wheel)` samples the suspension-ray contact of one wheel - compression, normal load and the total tyre force - from the chassis pose and velocities as they are right now, without applying loads or waking either body.

## Import

```ts
import { previewRayWheel } from '@danielsimonjr/physjs';
```

## Details

- The unit is the newton (N) for `normalLoad` and every component of `force`. `compression`, `radius`, `restLength` and `hit.distance` are metres. `stiffness` is N/m; `damping`, `cornering` and `brake` are N s/m; `drive` is N; `friction` has no unit. `drive` and `brake` are optional and default to 0.
- The suspension ray starts at the world anchor (the `anchor` chassis point lifted by the chassis pose) and points along the unit `direction` chassis axis, up to `radius + restLength` metres. The ray skips the chassis, sensors, disabled colliders and the colliders of disabled bodies. The wheel can rest on any other collider, static, kinematic or dynamic.
- `compression = min(restLength, radius + restLength - hit.distance)` is the suspension deflection already used. The remaining travel is `restLength - compression`. A bottomed-out wheel has `compression` equal to `restLength` and no remaining travel.
- `normalLoad = max(0, stiffness * compression - damping * dot(v, n))` with `v = velocityAtPoint(chassis, hit.point) - velocityAtPoint(hit.body, hit.point)`: a closing velocity (`dot(v, n) < 0`) raises the load and a separating velocity lowers it, so a wheel hitting a moving or dropped surface reads the change at once.
- Traction frame: `side = unit(cross(n, heading))` and `forward = cross(side, n)`, with `heading` the unit `forward` chassis axis. `traction = forward * (drive - brake * dot(v, forward)) + side * (-cornering * dot(v, side))`: `drive` pushes along forward, `brake` resists forward motion and `cornering` resists lateral slip. The Coulomb clamp `min(1, friction * normalLoad / |traction|)` scales traction to the grip limit, and `force = n * normalLoad + traction * clamp`.
- Checks run before any ray. Throws `RangeError` `expected a dynamic 3D chassis` in a 2-D world or for a non-dynamic chassis, `invalid wheel parameters` when a number is not finite, when a number other than `drive` is negative, or when `radius` is 0, and `invalid wheel axes` when `direction` or `forward` is zero or the two are parallel after the chassis transform.
- Returns `undefined`, without error, when the ray misses within `radius + restLength`, when the surface normal does not face the ray (`dot(n, down) >= -1e-6`), or when the side axis degenerates. No contact means no suspension, no traction and nothing to apply.
- Throws `RangeError` `wheel force overflow` when `normalLoad` or any component of `force` is not finite; nothing is written either way.
- The call is read-only: no load is queued, no sleeping body wakes and the world checksum is unchanged. [`applyRayWheel`](applyRayWheel.md) runs the same preview (it adds the enabled-chassis check), applies the returned `force` to the chassis at `hit.point` and returns the same contact. When the support `hit.body` is dynamic, `applyRayWheel` also applies the opposite force to the support at the same point. A static or kinematic support receives no load.

### TypeScript signatures

```ts
function previewRayWheel(world: World, chassis: BodyHandle, wheel: RayWheel): WheelContact | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyRayWheel, checksum, createWorld, getLinearVelocity, getMass, previewRayWheel, raycast, setBodyEnabled, setLinearVelocity, setPosition } from '@danielsimonjr/physjs';
```

### Basic Examples

A chassis of mass 1200 kg rests its wheel ray on the ground 0.62 m below the anchor; compression 0.1 m leaves 0.3 m of travel and gives a 3000 N normal load, and 500 N of drive adds a forward component.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
const r = (x) => Number(x.toFixed(6));
const c = previewRayWheel(world, chassis, wheel);
const near = (actual, expected) => Math.abs(actual - expected) < 1e-6;
assert.equal(getMass(world, chassis), 1200);
assert.ok(near(c.hit.distance, 0.62));
assert.ok(c.hit.point.every((x) => near(x, 0)));
assert.ok(c.hit.normal.every((x, k) => near(x, [0, 1, 0][k])));
assert.ok(near(c.compression, 0.1));
assert.ok(near(wheel.restLength - c.compression, 0.3));
assert.ok(near(c.normalLoad, 3000));
assert.ok(c.force.every((x, k) => near(x, [0, 3000, 500][k])));
console.log(JSON.stringify({ distance: r(c.hit.distance), point: c.hit.point.map(r), normal: c.hit.normal.map(r), compression: r(c.compression), normalLoad: r(c.normalLoad), force: c.force.map(r) }));
```
**Out[1]=**
```text
{"distance":0.62,"point":[0,0,0],"normal":[0,1,0],"compression":0.1,"normalLoad":3000,"force":[0,3000,500]}
```

A brake demand of |1000 N s/m x 8 m/s| = 8000 N exceeds the grip limit friction x normalLoad = 3000 N, so the traction is clamped to the limit.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
const braking = { ...wheel, drive: 0, brake: 1000 };
setLinearVelocity(world, chassis, [0, 0, 8]);
const r = (x) => Number(x.toFixed(6));
const c = previewRayWheel(world, chassis, braking);
const near = (actual, expected) => Math.abs(actual - expected) < 1e-6;
const demand = braking.brake * getLinearVelocity(world, chassis)[2];
assert.ok(near(demand, 8000));
assert.ok(near(braking.friction * c.normalLoad, 3000));
assert.ok(demand > braking.friction * c.normalLoad);
assert.ok(c.force.every((x, k) => near(x, [0, 3000, -3000][k])));
console.log(JSON.stringify({ normalLoad: r(c.normalLoad), force: c.force.map(r) }));
```
**Out[2]=**
```text
{"normalLoad":3000,"force":[0,3000,-3000]}
```

### Scope

The damping term uses the current relative velocity: a closing 4 m/s adds damping x 4 = 12000 N to the 3000 N spring term, read before any step.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
setLinearVelocity(world, chassis, [0, -4, 0]);
const r = (x) => Number(x.toFixed(6));
const c = previewRayWheel(world, chassis, wheel);
const near = (actual, expected) => Math.abs(actual - expected) < 1e-6;
const spring = wheel.stiffness * c.compression;
assert.ok(near(spring, 3000));
assert.ok(near(c.normalLoad - spring, 12000));
assert.ok(near(c.normalLoad, 15000));
assert.ok(c.force.every((x, k) => near(x, [0, 15000, 500][k])));
console.log(JSON.stringify({ normalLoad: r(c.normalLoad), force: c.force.map(r) }));
```
**Out[3]=**
```text
{"normalLoad":15000,"force":[0,15000,500]}
```

The sample is live against the current pose: lower the chassis and the ray distance, compression and load all follow without a step.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
setPosition(world, chassis, [0, 0.5, 0]);
const r = (x) => Number(x.toFixed(6));
const c = previewRayWheel(world, chassis, wheel);
const near = (actual, expected) => Math.abs(actual - expected) < 1e-6;
assert.ok(near(c.hit.distance, 0.5));
assert.ok(near(c.compression, 0.22));
assert.ok(near(c.normalLoad, 6600));
console.log(JSON.stringify({ distance: r(c.hit.distance), compression: r(c.compression), normalLoad: r(c.normalLoad) }));
```
**Out[4]=**
```text
{"distance":0.5,"compression":0.22,"normalLoad":6600}
```

### Properties and Relations

Preview is read-only - the checksum is unchanged - and [`applyRayWheel`](applyRayWheel.md) applies exactly the contact the preview returned.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
const before = checksum(world);
const c = previewRayWheel(world, chassis, wheel);
const unchanged = checksum(world) === before;
const applied = applyRayWheel(world, chassis, wheel);
assert.equal(unchanged, true);
assert.deepEqual(applied, c);
console.log(JSON.stringify({ unchanged, same: JSON.stringify(applied) === JSON.stringify(c) }));
```
**Out[5]=**
```text
{"unchanged":true,"same":true}
```

The returned hit is the [`raycast`](../collision/raycast.md) from the world anchor along the unit direction with the same exclusions, and compression follows `radius + restLength - hit.distance`.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
const c = previewRayWheel(world, chassis, wheel);
const hit = raycast(world, [0, 0.62, 0], [0, -1, 0], wheel.radius + wheel.restLength, { excludeBody: chassis, excludeSensors: true });
const r = (x) => Number(x.toFixed(6));
assert.equal(JSON.stringify(hit), JSON.stringify(c.hit));
assert.ok(Math.abs(c.compression - 0.1) < 1e-6);
assert.ok(Math.abs(wheel.radius + wheel.restLength - hit.distance - c.compression) < 1e-6);
console.log(JSON.stringify({ sameHit: JSON.stringify(hit) === JSON.stringify(c.hit), compression: r(0.32 + 0.4 - hit.distance) }));
```
**Out[6]=**
```text
{"sameHit":true,"compression":0.1}
```

### Possible Issues

A wheel out of the ray reach of `radius + restLength` returns `undefined`, not an error.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
const high = addBody(world, { type: 'dynamic', position: [0, 0.8, 0], mass: 1200 });
assert.equal(previewRayWheel(world, high, wheel), undefined);
console.log(String(previewRayWheel(world, high, wheel)));
```
**Out[7]=**
```text
undefined
```

A non-dynamic chassis, a zero `radius`, a negative `damping` and parallel wheel axes all throw before the ray.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
const kin = addBody(world, { type: 'kinematic-velocity', linearVelocity: [0, 0, 0] });
const errs = [];
const attempt = (body, w) => { try { previewRayWheel(world, body, w); errs.push('ok'); } catch (e) { errs.push(e.message); } };
attempt(kin, wheel);
attempt(chassis, { ...wheel, radius: 0 });
attempt(chassis, { ...wheel, damping: -3000 });
attempt(chassis, { ...wheel, forward: [0, -1, 0] });
assert.deepEqual(errs, ['expected a dynamic 3D chassis', 'invalid wheel parameters', 'invalid wheel parameters', 'invalid wheel axes']);
console.log(JSON.stringify(errs));
```
**Out[8]=**
```text
["expected a dynamic 3D chassis","invalid wheel parameters","invalid wheel parameters","invalid wheel axes"]
```

Preview runs on a disabled chassis, but its applying counterpart [`applyRayWheel`](applyRayWheel.md) refuses a disabled vehicle chassis.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
setBodyEnabled(world, chassis, false);
const c = previewRayWheel(world, chassis, wheel);
assert.ok(Math.abs(c.normalLoad - 3000) < 1e-6);
assert.throws(() => applyRayWheel(world, chassis, wheel), RangeError);
try {
  applyRayWheel(world, chassis, wheel);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(JSON.stringify({ normalLoad: Number(c.normalLoad.toFixed(6)) }));
```
**Out[9]=**
```text
RangeError: disabled vehicle chassis
{"normalLoad":3000}
```

An extreme closing velocity makes the damping term overflow to infinity, and the call throws instead of returning a non-finite force.

**In[10]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const ground = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, ground, { density: 1, shape: { type: 'box', halfExtents: [100, 1, 100] } });
const chassis = addBody(world, { type: 'dynamic', position: [0, 0.62, 0], mass: 1200, inertia: [800, 1500, 600] });
const wheel = { anchor: [0, 0, 0], forward: [0, 0, 1], direction: [0, -1, 0], radius: 0.32, restLength: 0.4, stiffness: 30000, damping: 3000, cornering: 6000, friction: 1, drive: 500 };
setLinearVelocity(world, chassis, [0, -1e308, 0]);
assert.equal(wheel.damping * 1e308, Infinity);
assert.throws(() => previewRayWheel(world, chassis, wheel), RangeError);
try {
  previewRayWheel(world, chassis, wheel);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[10]=**
```text
RangeError: wheel force overflow
```

## See Also

See [`applyRayWheel`](applyRayWheel.md) for the applying counterpart, [`raycast`](../collision/raycast.md) for the underlying ray query, and [`velocityAtPoint`](velocityAtPoint.md) for the point velocities that feed the damping, brake and cornering terms.

[`applyRayWheel`](applyRayWheel.md) · [`raycast`](../collision/raycast.md) · [`velocityAtPoint`](velocityAtPoint.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L808`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/controller.ts#L808)

<!-- END GENERATED -->
