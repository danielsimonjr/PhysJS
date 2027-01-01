[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / applyWind

# applyWind

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-wind.ts:56`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-wind.ts#L56)

**Usage**

```ts
applyWind(world, handle, velocity, options?)
```

`applyWind(world, handle, velocity, options?)` evaluates projected aerodynamic pressure loads in SI units on collider `handle` at its current pose, applies each load to the collider's body via `applyForceAtPoint`, and returns the resulting `WindLoad[]` array.

## Import

```ts
import { applyWind } from '@danielsimonjr/physjs';
```

## Details

- Supported collider shapes are `circle`, `sphere`, `capsule2d`, `capsule`, `polygon`, `roundedPolygon`, `rectangle`, `roundedRectangle`, `box`, `roundedBox`, `convexPolyhedron`, and `roundedConvexPolyhedron`. An unknown collider handle or unsupported shape throws a `RangeError`.
- `velocity` is the world wind velocity in m/s (`[vx, vy]` in 2-D, `[vx, vy, vz]` in 3-D). Each returned `WindLoad` has `{ point, force }` in world coordinates (m and N) matching `world.dims`.
- Relative flow is `wind - drag * velocityAtPoint`, dynamic pressure is `0.5 * density * min(|relative|, maxSpeed)^2`, and force is `(dir + lift * sideways) * pressure * projectedArea`, where `sideways = (normal · dir) * dir - normal`. Boxes and convex polyhedra sample the flow at each hull triangle centroid; all other shapes sample it once at the collider origin.
- `options` accepts `drag` (default `1`, finite), `lift` (default `0`, finite), `maxSpeed` (finite `>= 0` m/s; omit it for no cap, because an explicit `Infinity` is rejected), `density` (default `1.225`, finite `>= 0` kg/m³), and `wake` (default `true`, boolean). Unknown keys, non-boolean `wake` or a non-number option throw a `TypeError`; an out-of-range number throws a `RangeError`.
- Returns `[]` without applying forces when the collider is disabled, its body is disabled or non-dynamic, or `wake` is `false` and the body is sleeping. When `wake` is `true`, a sleeping dynamic body is woken even if no loads are generated.
- For `circle` and `capsule2d` the projected area is `2 * radius + |axis × dir|`; for `sphere` and `capsule` it is `pi * radius^2 + 2 * radius * |axis × dir|`. 2-D polygons and rectangles apply one load per windward edge midpoint (excluding corner rounding), and 3-D boxes and convex polyhedra apply one load per windward hull triangle centroid where `-dot(normal, dir) > 2^-23` (also excluding rounding).

### TypeScript signatures

```ts
function applyWind(world: World, handle: ColliderHandle, velocity: NumericInput, options?: WindOptions): WindLoad[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, applyWind, createWorld, getForce } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute and apply wind drag on a stationary 2-D circle of radius 0.5 m (`projectedArea = 1` m) in a 10 m/s wind with `density = 2` kg/m³.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const col = addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const loads = applyWind(world, col, [10, 0], { density: 2 });
const force = getForce(world, body);
assert.equal(loads.length, 1);
assert.ok(Math.abs(loads[0].force[0] - 100) < 1e-12);
assert.ok(Math.abs(force[0] - 100) < 1e-12);
console.log(loads.length, loads[0].force, force);
```
**Out[1]=**
```text
1 [100,0] [100,0]
```

### Scope

Apply 3-D wind to a unit-radius sphere (`projectedArea = pi` m²) with `maxSpeed` capping the relative speed used for dynamic pressure at 4 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const col = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const loads = applyWind(world, col, [20, 0, 0], { density: 2, maxSpeed: 4 });
const expected = 0.5 * 2 * 4 * 4 * Math.PI;
assert.equal(loads.length, 1);
assert.ok(Math.abs(loads[0].force[0] - expected) < 1e-12);
console.log(loads[0].force[0].toFixed(4));
```
**Out[2]=**
```text
50.2655
```

### Properties and Relations

A body moving at the wind velocity with default `drag = 1` experiences zero relative speed and produces no wind loads.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [5, 0] });
const col = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const loads = applyWind(world, col, [5, 0]);
assert.equal(loads.length, 0);
console.log(loads.length);
```
**Out[3]=**
```text
0
```

### Possible Issues

Wind on a static body returns `[]`, while an unsupported shape such as `segment2d` throws a `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
const circle = addCollider(world, wall, { shape: { type: 'circle', radius: 1 }, density: 1 });
const seg = addCollider(world, wall, { shape: { type: 'segment2d', vertices: [[-1, 0], [1, 0]] }, density: 1 });
const staticLoads = applyWind(world, circle, [10, 0]);
let message = '';
try {
  applyWind(world, seg, [10, 0]);
} catch (err) {
  message = err.name + ': ' + err.message;
}
assert.equal(staticLoads.length, 0);
assert.equal(message, 'RangeError: unsupported wind geometry');
console.log(staticLoads.length, message);
```
**Out[4]=**
```text
0 RangeError: unsupported wind geometry
```

## See Also

See [`applyForceAtPoint`](../dynamics/applyForceAtPoint.md) for direct point force application and [`applyForce`](../dynamics/applyForce.md) for body-centre force application.

[`applyForceAtPoint`](../dynamics/applyForceAtPoint.md) · [`applyForce`](../dynamics/applyForce.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-wind.ts#L56`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/box-wind.ts#L56)

<!-- END GENERATED -->
