[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyDrag

# applyDrag

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:145`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L145)

**Usage**

```ts
applyDrag(world, body, point, flow, density, area, coefficient)
```

`applyDrag(world, body, point, flow, density, area, coefficient)` applies the quadratic fluid drag `F = 0.5 * rho * A * Cd * |v| * v` in newtons (N) at the world point `point`, where `v = flow - velocityAtPoint(world, body, point)` is the relative velocity of the fluid flow `flow` past the body surface at that point, `rho` in kg/m^3, `A` in m^2 and `Cd` the dimensionless drag coefficient.

## Import

```ts
import { applyDrag } from '@danielsimonjr/physjs';
```

## Details

- The force points along the relative velocity `v = flow - v_point`, not against it: a body moving faster than the flow is pushed back, and a body at rest in a flow is pushed along with the flow. The magnitude `|F| = 0.5 * rho * A * Cd * |v|^2` N uses the speed squared, so at `density = 2`, `area = 1`, `coefficient = 1` the force equals `|v| * v`.
- The relative velocity is `velocityAtPoint(world, body, point)` minus nothing: it is `flow - (v + omega x r)` with `r = point - centre of mass`. At the centre of mass only the linear velocity enters, but at an offset point the rotational contribution `omega x r` enters too, so drag on a spinning body acts against the actual surface-point velocity.
- The load is applied through `applyForceAtPoint`, so it also adds the moment `tau = r x F` in N m. In a 2-D world `point` is `[x, y]` and only the z component of the moment acts; in a 3-D world `point` is `[x, y, z]` in world coordinates.
- `density`, `area` and `coefficient` are checked first: each must be a finite number and at least zero, else `RangeError: invalid drag parameters`. Zero values are accepted and add no force; negative values are rejected even though the formula would fold the sign into the direction.
- After that `flow` and `point` are validated like any world vector input (`TypeError` for the wrong shape or length, `RangeError` for a non-finite component), a stale or foreign body handle throws `RangeError: body handle ... is stale or not from this world`, and a non-finite `r x F` throws `RangeError: torque overflow`.
- The force goes into the one-step accumulator: `step` applies it once and resets it, and adding a load wakes a sleeping body. A steady flow field needs a call every step, and the direction is computed from the velocity at call time only — it is not updated during the step.
- Static and kinematic bodies accept the call but their motion is unaffected. Use `setPersistentLoad` for a load written every step automatically.
- There is no linear (low-Reynolds) term and no submersion or flow-field detection: the caller supplies the flow velocity at the surface point. Together with `applyBuoyancy` this gives the standard fluid pair, hydrostatic lift plus quadratic drag.

### TypeScript signatures

```ts
function applyDrag(world: World, body: BodyHandle, point: NumericInput, flow: NumericInput, density: number, area: number, coefficient: number): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyDrag, applyForceAtPoint, applyAngularImpulse, applyImpulse, createWorld, getLinearVelocity, step, velocityAtPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

A body at rest in a horizontal flow: 4 N along the flow, dv = 0.4 m/s in 0.1 s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyDrag(world, body, [0, 0], [2, 0], 2, 1, 1);
step(world, 0.1);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[0.4,0]
```

In a 3-D world a drag point offset in y adds a moment about the z axis.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
applyDrag(world, body, [0, 1, 0], [2, 0, 0], 2, 1, 1);
const { force, torque } = world.bodies.fields;
console.log(JSON.stringify([Array.from(force.slice(0, 3)), Array.from(torque.slice(0, 3))]));
```
**Out[2]=**
```text
[[4,0,0],[0,0,-4]]
```

### Scope

The force points from the body toward the flow: the resting body accelerates, the faster body decelerates.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'dynamic', mass: 1 });
applyImpulse(world, b, [4, 0]);
applyDrag(world, a, [0, 0], [2, 0], 2, 1, 1);
applyDrag(world, b, [0, 0], [2, 0], 2, 1, 1);
step(world, 0.125);
console.log(JSON.stringify([getLinearVelocity(world, a), getLinearVelocity(world, b)]));
```
**Out[3]=**
```text
[[0.5,0],[3.5,0]]
```

Without a flow the drag brakes a moving body, and the braking force falls with the speed squared: force 16, 4, 2.25 N on the three steps.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyImpulse(world, body, [4, 0]);
const speeds = [getLinearVelocity(world, body)[0]];
for (let i = 0; i < 3; i++) {
  applyDrag(world, body, [0, 0], [0, 0], 2, 1, 1);
  step(world, 0.125);
  speeds.push(getLinearVelocity(world, body)[0]);
}
console.log(JSON.stringify(speeds));
```
**Out[4]=**
```text
[4,2,1.5,1.21875]
```

### Properties and Relations

applyDrag is exactly an applyForceAtPoint with force 0.5 * rho * A * Cd * |v| * v, v = flow - velocityAtPoint.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const setup = () => {
  const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1], position: [1, -2] });
  applyImpulse(world, body, [1, 0.5]);
  return body;
};
const a = setup();
const b = setup();
applyDrag(world, a, [3, -2], [0, 0], 2, 1, 1);
const v = velocityAtPoint(world, b, [3, -2]);
const rel = [0 - v[0], 0 - v[1]];
const speed = Math.hypot(rel[0], rel[1]);
applyForceAtPoint(world, b, [rel[0] * speed, rel[1] * speed], [3, -2]);
const { force, torque } = world.bodies.fields;
const round = (x) => Math.round(x * 1e12) / 1e12;
console.log(JSON.stringify([
  round(force[0]) === round(force[3]),
  round(force[1]) === round(force[4]),
  round(torque[2]) === round(torque[5]),
]));
```
**Out[5]=**
```text
[true,true,true]
```

A spinning body at rest linearly: the drag point moves with omega x r, so the force and its moment oppose the spin.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [1] });
applyAngularImpulse(world, body, [2]);
applyDrag(world, body, [0, 1], [0, 0], 2, 1, 1);
const { force, torque } = world.bodies.fields;
console.log(JSON.stringify([Array.from(force.slice(0, 2)), getLinearVelocity(world, body), torque[2]]));
```
**Out[6]=**
```text
[[4,0],[0,0],-4]
```

### Possible Issues

A negative or non-finite density, area or coefficient is rejected before any load is written.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (density, area, coefficient) => {
  try {
    applyDrag(world, body, [0, 0], [2, 0], density, area, coefficient);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(-1, 1, 1);
attempt(2, NaN, 1);
attempt(2, 1, Infinity);
```
**Out[7]=**
```text
RangeError: invalid drag parameters
RangeError: invalid drag parameters
RangeError: invalid drag parameters
```

A density of zero adds no force, and a static body does not respond to the load.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const s = addBody(world, { type: 'static' });
const w = addBody(world, { type: 'dynamic', mass: 1 });
applyDrag(world, s, [0, 0], [2, 0], 2, 1, 1);
applyDrag(world, w, [0, 0], [2, 0], 0, 1, 1);
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, s), getLinearVelocity(world, w)]));
```
**Out[8]=**
```text
[[0,0],[0,0]]
```

## See Also

See [`applyForceAtPoint`](applyForceAtPoint.md) for the load path this function uses, [`velocityAtPoint`](velocityAtPoint.md) for the point velocity that enters the relative velocity, [`applyBuoyancy`](applyBuoyancy.md) for the hydrostatic lift that pairs with quadratic drag in a fluid, and [`setPersistentLoad`](setPersistentLoad.md) for a load that survives steps.

[`applyForceAtPoint`](applyForceAtPoint.md) · [`velocityAtPoint`](velocityAtPoint.md) · [`applyBuoyancy`](applyBuoyancy.md) · [`setPersistentLoad`](setPersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L145`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L145)

<!-- END GENERATED -->
