[PhysJS Reference](../../index.md) / [Dynamics](index.md) / applyBuoyancy

# applyBuoyancy

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/actions.ts:169`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L169)

**Usage**

```ts
applyBuoyancy(world, body, point, density, volume)
```

`applyBuoyancy(world, body, point, density, volume)` applies the hydrostatic force `F = -rho * V * g` in newtons (N) at the world point `point`, the centre of buoyancy of a submerged volume `V` displacing fluid of density `rho`.

## Import

```ts
import { applyBuoyancy } from '@danielsimonjr/physjs';
```

## Details

- The force is `-density * volume * world.gravity`, so its magnitude is `rho * V * |g|` N and it points against the gravity direction: upward when gravity points down. With `density` in kg/m^3 and `volume` in m^3 the displaced mass is `rho * V`.
- The direction follows whatever `world.gravity` holds (changed with `setGravity`), not a fixed up axis; with a downward gravity a positive density and volume always push up.
- The load is applied through `applyForceAtPoint`, so it also adds the moment `tau = r x F` with `r = point - centre of mass` in N m. A point at the centre of mass adds no torque; a point away from the true centre of buoyancy creates a spurious torque.
- In a 2-D world `point` is `[x, y]` and only the z component of the moment acts; in a 3-D world `point` is `[x, y, z]` in world coordinates. Static and kinematic bodies accept the call, but their motion is unaffected. The call wakes a sleeping body.
- `density` and `volume` are checked first: both must be finite numbers and at least zero, else `RangeError: invalid displaced volume or density`. A density or volume of zero is accepted and adds a zero force.
- After that the `point` is validated like any world vector (`TypeError` for the wrong shape or length, `RangeError` for a non-finite component), a stale or foreign body handle throws `RangeError: body handle ... is stale or not from this world`, and a non-finite `r x F` throws `RangeError: torque overflow`.
- The force goes into the one-step accumulator: `step` applies it once and resets it, so a steady buoyant field needs a call every step. Use `setPersistentLoad` for a load that survives steps.
- Neutral buoyancy holds when the body mass equals `rho * V`: gravity and the buoyant force cancel. With `applyDrag` at the same point the pair gives the standard fluid model, quadratic quadratic drag plus hydrostatic lift.
- The call never detects submersion; the caller supplies the displaced volume and its centre, for example from `getAabb` or shape data.

### TypeScript signatures

```ts
function applyBuoyancy(world: World, body: BodyHandle, point: NumericInput, density: number, volume: number): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, applyBuoyancy, applyForceAtPoint, createWorld, getLinearVelocity, setGravity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A displaced mass of 10 kg on a 2 kg body: net acceleration 40 m/s^2, dv = 4 m/s in 0.1 s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
applyBuoyancy(world, body, [0, 0], 1000, 0.01);
step(world, 0.1);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[1]=**
```text
[0,4]
```

In a 3-D world a centre of buoyancy offset in x adds a moment about the z axis.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', mass: 4, inertia: [1, 1, 1] });
applyBuoyancy(world, body, [1, 0, 0], 500, 0.02);
const { force, torque } = world.bodies.fields;
console.log(JSON.stringify([Array.from(force.slice(0, 3)), Array.from(torque.slice(0, 3))]));
```
**Out[2]=**
```text
[[0,100,0],[0,0,100]]
```

### Scope

Neutral buoyancy when the displaced mass equals the body mass; a larger displaced volume lifts.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const a = addBody(world, { type: 'dynamic', mass: 2 });
const b = addBody(world, { type: 'dynamic', mass: 2 });
applyBuoyancy(world, a, [0, 0], 1000, 0.002);
applyBuoyancy(world, b, [0, 0], 1000, 0.003);
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, a), getLinearVelocity(world, b)]));
```
**Out[3]=**
```text
[[0,0],[0,0.5]]
```

The force is consumed by one step: only the body that gets the call again keeps accelerating.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const a = addBody(world, { type: 'dynamic', mass: 2 });
const b = addBody(world, { type: 'dynamic', mass: 2 });
applyBuoyancy(world, a, [0, 0], 1000, 0.01);
applyBuoyancy(world, b, [0, 0], 1000, 0.01);
step(world, 0.1);
applyBuoyancy(world, b, [0, 0], 1000, 0.01);
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, a), getLinearVelocity(world, b)]));
```
**Out[4]=**
```text
[[0,3],[0,8]]
```

### Properties and Relations

At a given point, applyBuoyancy matches the equivalent applyForceAtPoint call exactly, force and moment.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const a = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [1, -2] });
const b = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [1, -2] });
applyBuoyancy(world, a, [3, -2], 1000, 0.002);
applyForceAtPoint(world, b, [0, 20], [3, -2]);
const { force, torque } = world.bodies.fields;
console.log(JSON.stringify([Array.from(force.slice(0, 2)), Array.from(force.slice(3, 5)), torque[2], torque[5]]));
```
**Out[5]=**
```text
[[0,20],[0,20],40,40]
```

The force opposes readWorld gravity, not a fixed up axis: with an upward gravity the buoyant force points down.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 2 });
setGravity(world, [0, 4]);
applyBuoyancy(world, body, [0, 0], 1000, 0.002);
const { force } = world.bodies.fields;
console.log(JSON.stringify(Array.from(force.slice(0, 2))));
```
**Out[6]=**
```text
[0,-8]
```

### Possible Issues

A negative or non-finite density or volume is rejected before any load is written.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const attempt = (density, volume) => {
  try {
    applyBuoyancy(world, body, [0, 0], density, volume);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(-1, 1);
attempt(1000, Infinity);
```
**Out[7]=**
```text
RangeError: invalid displaced volume or density
RangeError: invalid displaced volume or density
```

A density of zero adds no force, and a static body does not respond to the load.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const s = addBody(world, { type: 'static' });
const w = addBody(world, { type: 'dynamic', mass: 1 });
applyBuoyancy(world, s, [0, 0], 1000, 10);
applyBuoyancy(world, w, [0, 0], 0, 5);
step(world, 0.1);
console.log(JSON.stringify([getLinearVelocity(world, s), getLinearVelocity(world, w)]));
```
**Out[8]=**
```text
[[0,0],[0,-1]]
```

## See Also

See [`applyForceAtPoint`](applyForceAtPoint.md) for the load path this function uses, [`applyDrag`](applyDrag.md) for the quadratic drag of a fluid flow, [`setPersistentLoad`](setPersistentLoad.md) for a load that survives steps, [`setGravity`](setGravity.md) for the gravity direction the force opposes, and [`step`](step.md) for when the load acts.

[`applyForceAtPoint`](applyForceAtPoint.md) · [`applyDrag`](applyDrag.md) · [`setPersistentLoad`](setPersistentLoad.md) · [`setGravity`](../world/setGravity.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/actions.ts#L169`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/actions.ts#L169)

<!-- END GENERATED -->
