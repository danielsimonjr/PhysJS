[PhysJS Reference](../../index.md) / [World](index.md) / setBodyType

# setBodyType

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:126`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L126)

**Usage**

```ts
setBodyType(world, body, type)
```

`setBodyType(world, body, type)` changes the motion model of the body that `handle` names to `type` and rewrites the derived state that the old and new models imply; returning to `dynamic` derives fresh mass from the body's current shapes.

## Import

```ts
import { setBodyType } from '@danielsimonjr/physjs';
```

## Details

- The valid names are the four records of `BODY_TYPES`: `static`, `dynamic`, `kinematic-position` and `kinematic-velocity`. Any other name throws `RangeError: unknown body type` without writing.
- The handle is checked first. A stale handle, or a handle from another world, throws `RangeError: body handle N is stale or not from this world`.
- Mass units are kg and inertia units are kg m^2. Every non-dynamic type stores `mass = Infinity` and `inertia = Infinity` (reciprocal mass 0), so it is immovable in constraints.
- Switching to `dynamic` recomputes mass and principal inertia from the body's current mass-bearing colliders (shape, offset, density or explicit mass override) and re-aggregates the recorded additional mass from `setAdditionalMass`. Switching to `kinematic-position` also refits the recorded mass frame when one exists.
- The non-integrating types `static` and `kinematic-position` zero linear and angular velocity. `kinematic-velocity` keeps its velocities and integrates the pose from them during `step`; gravity, forces, torque and damping act on dynamic bodies only.
- A real type change clears per-body state: axis locks (`setAxisLocks`), pending kinematic targets and their motion history, per-body solver options (`setBodySolverOptions`), persistent loads (`setPersistentLoad`) and the force and torque accumulators. It wakes the body. A same-type call returns early and clears nothing.
- The change is atomic. If the mass recomputation fails, for example a half-space collider that carries only density on a newly dynamic body, the previous type is restored and the error rethrows; the type is therefore never left half-changed.
- Related: `addBody` chooses the type at creation, `getBodyType` reads it, `setMassProperties` overrides mass on dynamic bodies, `setKinematicOriginTarget` and `setKinematicTarget` drive kinematic-position bodies.

### TypeScript signatures

```ts
function setBodyType(world: World, body: BodyHandle, type: BodyTypeName): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, getAxisLocks, getBodySolverOptions, getBodyType, getLinearVelocity, getMass, getPosition, isSleeping, removeBody, removeCollider, setAdditionalMass, setAxisLocks, setBodySolverOptions, setBodyType, setLinearVelocity, sleepBody, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Return a static body to dynamic: mass is derived from its colliders.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'box', halfExtents: [0.5, 0.5, 0.5] }, density: 4 });
console.log(getBodyType(world, body));
setBodyType(world, body, 'dynamic');
console.log(getBodyType(world, body) + ' with mass ' + getMass(world, body));
```
**Out[1]=**
```text
static
dynamic with mass 4
```

Make a moving dynamic body static: mass goes infinite and velocity is zeroed.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [1, -2, 3]);
setBodyType(world, body, 'static');
console.log(String(getMass(world, body)) + ' ' + JSON.stringify(getLinearVelocity(world, body)));
```
**Out[2]=**
```text
Infinity [0,0,0]
```

### Scope

kinematic-velocity keeps its velocity and keeps integrating the pose.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setLinearVelocity(world, body, [2, 0]);
setBodyType(world, body, 'kinematic-velocity');
const velocity = getLinearVelocity(world, body);
step(world, 0.1);
const position = getPosition(world, body).map((x) => +x.toFixed(6));
console.log(JSON.stringify({ velocity, position }));
```
**Out[3]=**
```text
{"velocity":[2,0],"position":[0.2,0]}
```

A same-type call is a no-op: locks and velocity survive.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: true });
setLinearVelocity(world, body, [1, 0]);
setBodyType(world, body, 'dynamic');
console.log(JSON.stringify({ locks: getAxisLocks(world, body), velocity: getLinearVelocity(world, body) }));
```
**Out[4]=**
```text
{"locks":{"translation":[false,false],"rotation":true},"velocity":[1,0]}
```

### Properties and Relations

A type round trip resets locks, solver options and the sleep state of the body.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setAxisLocks(world, body, { rotation: true });
setBodySolverOptions(world, body, { dominanceGroup: 11 });
sleepBody(world, body);
setBodyType(world, body, 'static');
setBodyType(world, body, 'dynamic');
console.log(JSON.stringify({ locks: getAxisLocks(world, body), dominanceGroup: getBodySolverOptions(world, body).dominanceGroup, asleep: isSleeping(world, body) }));
```
**Out[5]=**
```text
{"locks":{"translation":[false,false],"rotation":false},"dominanceGroup":0,"asleep":false}
```

Returning to dynamic re-derives mass from the colliders and re-aggregates the recorded additional mass.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 / Math.PI });
setAdditionalMass(world, body, 1);
setBodyType(world, body, 'static');
setBodyType(world, body, 'dynamic');
console.log('mass: ' + getMass(world, body).toFixed(6));
```
**Out[6]=**
```text
mass: 2.000000
```

### Possible Issues

A density-only half-space blocks the change to dynamic; the previous type is restored atomically. An explicit mass override fixes it.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const collider = addCollider(world, body, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
try {
  setBodyType(world, body, 'dynamic');
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(getBodyType(world, body) + ' keeps infinite mass: ' + getMass(world, body));
removeCollider(world, collider);
addCollider(world, body, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1, massOverride: { mass: 5, inertia: [2] } });
setBodyType(world, body, 'dynamic');
console.log(getBodyType(world, body) + ' with mass ' + getMass(world, body));
```
**Out[7]=**
```text
RangeError: a dynamic half-space requires explicit mass and inertia
static keeps infinite mass: Infinity
dynamic with mass 5
```

An unknown name throws without writing, and a removed body has a stale handle.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
try {
  setBodyType(world, body, 'rigid');
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(getBodyType(world, body));
removeBody(world, body);
try {
  setBodyType(world, body, 'static');
} catch (e) {
  console.log(e.name);
}
```
**Out[8]=**
```text
RangeError: unknown body type
dynamic
RangeError
```

## See Also

See [`getBodyType`](getBodyType.md) to read the current model, [`addBody`](addBody.md) for the type chosen at creation, [`setAxisLocks`](setAxisLocks.md) for locks the change clears, [`setAdditionalMass`](setAdditionalMass.md) and [`setPersistentLoad`](setPersistentLoad.md) for state the change preserves or clears, and [`getKinematicMotion`](getKinematicMotion.md) for kinematic-position targets.

[`getBodyType`](getBodyType.md) · [`addBody`](addBody.md) · [`setAxisLocks`](setAxisLocks.md) · [`setAdditionalMass`](setAdditionalMass.md) · [`setPersistentLoad`](../dynamics/setPersistentLoad.md) · [`getKinematicMotion`](getKinematicMotion.md) · [`setBodySolverOptions`](setBodySolverOptions.md) · [`getMass`](getMass.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L126`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L126)

<!-- END GENERATED -->
