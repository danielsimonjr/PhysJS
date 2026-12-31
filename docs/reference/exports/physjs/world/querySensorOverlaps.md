[PhysJS Reference](../../index.md) / [World](index.md) / querySensorOverlaps

# querySensorOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:150`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L150)

**Usage**

```ts
querySensorOverlaps(world, sensor, filter?, options?)
```

`querySensorOverlaps(world, sensor, filter?, options?)` re-tests a sensor collider against the live colliders at their current poses and returns the handles of the colliders it overlaps, as a fresh `ColliderHandle[]`.

## Import

```ts
import { querySensorOverlaps } from '@danielsimonjr/physjs';
```

## Details

- The query rebuilds the sensor's visitor list from the colliders' current poses. A candidate collider must be active (`enabled !== false` colliders on enabled bodies), must not rest on the sensor's own body, must pass pair eligibility, and must have a world contact AABB that overlaps the sensor's. The narrow phase then re-plans manifolds with a zero contact margin; a candidate counts as a visitor only if its manifold held at least one contact point with depth >= 0 (AABB proximity or contact padding alone is not an overlap). No step is needed: the call works before the first step and immediately after a `setPosition` teleport, unlike [`getSensorOverlaps`](getSensorOverlaps.md), which reads only the pairs recorded by the last detection pass.
- Without options, eligibility is [`eligiblePair`](broadphase): the two-way collision-groups test (`groupsMatch` — membership against filter in both directions), the joint rule (a pair on bodies linked by a joint without `collideConnected` is excluded), and, when `activeCollisionTypes` is set on either collider, the body-type mask test (`acceptsBodyTypes`; note `ActiveCollisionTypes.ALL` still excludes fixed-fixed pairs). With `{ includeJointExcluded: true }` the joint rule is lifted while the same-body, group and body-type checks remain, which reproduces Box frame-end sensor sampling where a sensor on a joined body reports the welded visitor.
- Pass the step's `filter` hook as the third argument to reproduce the application exclusions of a step: the hook runs fresh at query time on each re-tested manifold (which exposes `colliderA`, `colliderB` and contact `points`) and pairs it rejects are dropped from the result. Omitting the argument reports every geometric overlap regardless of any filter used by earlier steps. Passing the same filter as the step reproduces what the application saw at that step.
- Validation order: an unknown or removed handle raises `RangeError: unknown collider <handle>` first, then a live collider without the sensor flag raises `RangeError: expected a sensor collider`, then a non-boolean `includeJointExcluded` raises `TypeError: invalid sensor joint policy`, and a `filter` that is neither `undefined` nor a function raises `TypeError: expected a sensor filter`. A disabled sensor — `setColliderEnabled` on it or `setBodyEnabled` on its body — raises nothing and returns `[]`.
- The query is side-effect free: it runs no step, queues no events, records no pairs into `world.solver.touching`, and leaves the world checksum unchanged. The result is a fresh array in the world's collider iteration order (creation order); mutating it leaves the world untouched.
- Use [`getSensorOverlaps`](getSensorOverlaps.md) when the last detection pass holds the answer (cheap, filtered, but stale after teleports and blind to pairs the pass rejected); use [`querySensorOverlaps`](querySensorOverlaps.md) to re-test after integration or a teleport, to see pairs the pass's filter rejected, or to include joint-excluded visitors at current poses.

### TypeScript signatures

```ts
function querySensorOverlaps(world: World, sensor: ColliderHandle, filter?: StepHooks["filter"], options?: { readonly includeJointExcluded?: boolean; }): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addJoint, createWorld, drainEvents, getSensorOverlaps, querySensorOverlaps, setBodyEnabled, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

The sensor overlaps a visitor whose centres are 0.9 apart inside the sum of radii, with no step run yet.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const visitors = querySensorOverlaps(world, probe);
console.log(visitors.length);
console.log(visitors[0] === part);
```
**Out[1]=**
```text
1
true
```

The re-test follows a teleport immediately: moved past the sensor the query is empty, moved back it reports again.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(querySensorOverlaps(world, probe).length);
setPosition(world, mover, [4, 0]);
console.log(querySensorOverlaps(world, probe).length);
setPosition(world, mover, [0.9, 0]);
console.log(querySensorOverlaps(world, probe).length);
```
**Out[2]=**
```text
1
0
1
```

### Scope

The supplied filter runs fresh on the re-tested manifolds: the step's exclusions reproduce with the same filter and a rejecting filter hides every visitor.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.1 }, density: 1, sensor: true });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'circle', radius: 0.1 }, density: 1, sensor: true, offset: [0.5, 0] });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const filter = (m) => m.colliderA !== part && m.colliderB !== part;
step(world, 0.01, { filter });
console.log(querySensorOverlaps(world, probe, filter).length);
console.log(querySensorOverlaps(world, probe, () => false).length);
console.log(querySensorOverlaps(world, probe).length);
```
**Out[3]=**
```text
0
0
1
```

includeJointExcluded lifts the joint rule: a fixed joint with collideConnected: false hides the welded visitor by default and reports it with the option.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const bodyA = addBody(world, { type: 'static' });
const bodyB = addBody(world, { type: 'dynamic', mass: 1 });
const shape = { type: 'circle', radius: 0.5 };
const a = addCollider(world, bodyA, { shape, density: 1, sensor: true });
const b = addCollider(world, bodyB, { shape, density: 1 });
addJoint(world, { type: 'fixed', bodyA, bodyB, anchorA: [0, 0], collideConnected: false });
console.log(querySensorOverlaps(world, a).length);
const visitors = querySensorOverlaps(world, a, undefined, { includeJointExcluded: true });
console.log(visitors.length);
console.log(visitors[0] === b);
```
**Out[4]=**
```text
0
1
true
```

### Properties and Relations

getSensorOverlaps keeps the stale last-pass view while querySensorOverlaps answers from the current poses at once.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(getSensorOverlaps(world, probe).length);
setPosition(world, mover, [4, 0]);
console.log(getSensorOverlaps(world, probe).length);
console.log(querySensorOverlaps(world, probe).length);
step(world, 0.01);
console.log(getSensorOverlaps(world, probe).length);
```
**Out[5]=**
```text
1
1
0
0
```

The query runs no step: it queues no events and records no pairs, so the detection pass stays unchanged until the next step.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [4, 0] });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(drainEvents(world).filter((e) => e.type === 'sensorBegin').length);
setPosition(world, mover, [0.9, 0]);
console.log(querySensorOverlaps(world, probe).length);
console.log(drainEvents(world).length);
console.log(getSensorOverlaps(world, probe).length);
```
**Out[6]=**
```text
0
1
0
0
```

### Possible Issues

Handle, sensor, filter and joint-policy arguments are each validated before any query runs.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
try {
  querySensorOverlaps(world, 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const solid = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
try {
  querySensorOverlaps(world, solid);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  querySensorOverlaps(world, probe, null);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  querySensorOverlaps(world, probe, undefined, { includeJointExcluded: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: unknown collider 1
RangeError: expected a sensor collider
TypeError: expected a sensor filter
TypeError: invalid sensor joint policy
```

A collider that is merely near is not an overlap (AABBs must touch), and a disabled sensor answers an empty list instead of raising.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [1.05, 0] });
addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(querySensorOverlaps(world, probe).length);
setPosition(world, mover, [0.9, 0]);
console.log(querySensorOverlaps(world, probe).length);
setBodyEnabled(world, ground, false);
console.log(querySensorOverlaps(world, probe).length);
setBodyEnabled(world, ground, true);
console.log(querySensorOverlaps(world, probe).length);
```
**Out[8]=**
```text
0
1
0
1
```

## See Also

See [`getSensorOverlaps`](getSensorOverlaps.md) for the stale last-pass listing this query re-tests, [`drainEvents`](drainEvents.md) for the `sensorBegin`/`sensorEnd` transitions, and [`setPosition`](setPosition.md) with [`step`](step.md) for the poses the query reads.

[`getSensorOverlaps`](getSensorOverlaps.md) · [`drainEvents`](drainEvents.md) · [`setPosition`](setPosition.md) · [`step`](step.md) · [`setColliderEnabled`](setColliderEnabled.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L150`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L150)

<!-- END GENERATED -->
