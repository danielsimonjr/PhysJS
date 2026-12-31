[PhysJS Reference](../../index.md) / [World](index.md) / isBodyEnabled

# isBodyEnabled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:165`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L165)

**Usage**

```ts
isBodyEnabled(world, body)
```

`isBodyEnabled(world, body)` returns whether the body participates in simulation: it tests only the world's disabled set, holding the handles paused with `setBodyEnabled(world, body, false)` or created with `addBody(world, { ..., enabled: false })`.

## Import

```ts
import { isBodyEnabled } from '@danielsimonjr/physjs';
```

## Details

- The result is a membership test on `world.bodies.disabled`, an O(1) map lookup: it is `true` unless `body` is in that set, so the call never touches colliders, joints or the step state.
- A disabled body is distinct from a sleeping body. A sleeping body participates in collision detection and wakes when disturbed; a disabled body is excluded from collision detection, from `explode`, and from continuous collision detection, but keeps its position and velocity exactly while paused.
- Every body starts enabled: bodies added without `enabled: false` report `true`, and a fresh world's disabled set is empty (an internal map allocated only when something is first paused, and deleted again when the last entry is retired).
- `setBodyEnabled` is the setter for this state and works by body, not per collider: it also reconnects box joints, wakes the body's joint partners and clears stored joint reactions unless a reaction is retained. For pausing one collider instead of its whole body, use [`setColliderEnabled`](setColliderEnabled.md).
- Setting an already-current state is a no-op: `changeBodyEnabled` (the implementation behind `setBodyEnabled`) returns immediately when `isBodyEnabled` already reports the requested value.
- `removeBody` discards the paused flag with the body: the handle becomes stale and every later query on it, including `isBodyEnabled`, throws.
- The state survives `step` and snapshot/restore cycles, so a paused body stays paused through scalar, WASM/SIMD and parallel stepping.

### TypeScript signatures

```ts
function isBodyEnabled(world: World, body: BodyHandle): boolean
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, bodyCount, createWorld, hasBody, isBodyEnabled, isSleeping, removeBody, setBodyEnabled, setColliderEnabled, sleepBody, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Bodies are enabled by default; a body created with `enabled: false` reports `false`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1 });
const b = addBody(world, { type: 'static', enabled: false });
console.log(String(isBodyEnabled(world, a)));
console.log(String(isBodyEnabled(world, b)));
```
**Out[1]=**
```text
true
false
```

`setBodyEnabled` flips the state in both directions.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
console.log(String(isBodyEnabled(world, h)));
setBodyEnabled(world, h, false);
console.log(String(isBodyEnabled(world, h)));
setBodyEnabled(world, h, true);
console.log(String(isBodyEnabled(world, h)));
```
**Out[2]=**
```text
true
false
true
```

### Scope

A paused body keeps its motion exactly: while disabled, its position and velocity stay frozen regardless of applied forces or gravity.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 0, 0] });
setBodyEnabled(world, h, false);
step(world, 0.1);
console.log(JSON.stringify([isBodyEnabled(world, h), getLinearVelocity(world, h)]));
```
**Out[3]=**
```text
[false,[3,0,0]]
```

Sleeping does not disable: a sleeping body still participates in collision detection and reports `true`, because sleep and pause are separate states.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const h = addBody(world, { type: 'dynamic', mass: 1, position: [0, 1] });
addCollider(world, h, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 1 / 120);
sleepBody(world, h);
console.log(JSON.stringify([isSleeping(world, h), isBodyEnabled(world, h)]));
```
**Out[4]=**
```text
[true,true]
```

### Properties and Relations

Enabled is not liveness: a paused body is still live and counted, and re-pausing an already-paused body is a valid no-op.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'static', enabled: false });
setBodyEnabled(world, h, false);
console.log(JSON.stringify([hasBody(world, h), bodyCount(world), isBodyEnabled(world, h)]));
```
**Out[5]=**
```text
[true,1,false]
```

Body-level pause is separate from collider-level pause: disabling the body's collider with `setColliderEnabled` does not change the body's enabled state.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addBody(world, { type: 'static' });
const c = addCollider(world, h, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setColliderEnabled(world, c, false);
console.log(String(isBodyEnabled(world, h)));
```
**Out[6]=**
```text
true
```

### Possible Issues

A stale handle throws: after `removeBody`, the paused flag is gone with the body and the query is an error, not `true` or `false`.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const h = addBody(world, { type: 'dynamic', mass: 1 });
removeBody(world, h);
try {
  isBodyEnabled(world, h);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: body handle 0 is stale or not from this world
```

Reporting `true` does not guarantee the body's colliders take part in the next step: a body whose only collider is disabled still reports enabled, so check both states when contact visibility matters.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const h = addBody(world, { type: 'static' });
const c = addCollider(world, h, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
setColliderEnabled(world, c, false);
console.log(JSON.stringify([isBodyEnabled(world, h)]));
```
**Out[8]=**
```text
[true]
```

## See Also

See [`setBodyEnabled`](setBodyEnabled.md) for the setter this reads, [`addBody`](addBody.md) for the `enabled` descriptor flag, [`isSleeping`](isSleeping.md) for the separate sleep state, [`setColliderEnabled`](setColliderEnabled.md) for pausing one collider, [`hasBody`](hasBody.md) and [`bodyCount`](bodyCount.md) for liveness, and [`removeBody`](removeBody.md) for retiring a body.

[`setBodyEnabled`](setBodyEnabled.md) · [`addBody`](addBody.md) · [`isSleeping`](../dynamics/isSleeping.md) · [`setColliderEnabled`](setColliderEnabled.md) · [`hasBody`](hasBody.md) · [`bodyCount`](bodyCount.md) · [`removeBody`](removeBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L165`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/bodies.ts#L165)

<!-- END GENERATED -->
