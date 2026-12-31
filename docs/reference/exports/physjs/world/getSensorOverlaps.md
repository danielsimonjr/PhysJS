[PhysJS Reference](../../index.md) / [World](index.md) / getSensorOverlaps

# getSensorOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:137`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L137)

**Usage**

```ts
getSensorOverlaps(world, sensor)
```

`getSensorOverlaps(world, sensor)` lists the visitors (live colliders) a sensor collider was overlapping in the last detection pass, as collider handles.

## Import

```ts
import { getSensorOverlaps } from '@danielsimonjr/physjs';
```

## Details

- The listing reads the `sensor:`-keyed pairs written into `world.solver.touching` by the last detection pass and returns the other endpoint of each pair as a `ColliderHandle`. No detection re-runs: a `setPosition` teleport since the pass changes nothing until the next `step`, so results can be stale between steps.
- The pair map only records manifolds that survived the step's application filters. A pair rejected by the step's `filter` hook or by a `filterIntersectionPair` hook is never recorded, so it never appears; the listing respects the filter used at the last `step` without re-running it.
- Sensor pairs are flagged when either endpoint is a sensor. A pair where both colliders are sensors is one `sensor:` pair, and each endpoint lists the other as a visitor.
- Both endpoints are retested for liveness on every read: a visitor or the sensor that was disabled (`setColliderEnabled`, or `setBodyEnabled` on its body) or removed (`removeCollider`, `removeBody`) drops from the listing at once, while the underlying pair map is only rewritten at the next `step`. Sleeping visitors stay listed. The listing is empty before the first `step` and after a `step` that separates the pair.
- The handle is validated before any listing: an unknown or removed handle raises `RangeError: unknown collider <handle>`, and a live collider that is not flagged as a sensor raises `RangeError: expected a sensor collider` (also after converting it back with `setSensor(world, sensor, false)`). Converting a collider from solid to sensor re-classifies its old pairs only at the next `step`.
- The result is a fresh array on every call: mutating it or reordering it leaves the world state untouched.
- Use [`querySensorOverlaps`](querySensorOverlaps.md) to re-test the sensor at the current poses after a teleport or integration (supply the same step `filter` to reproduce application exclusions), and [`drainEvents`](drainEvents.md) for the `sensorBegin`/`sensorEnd` transitions. [`getColliderContacts`](getColliderContacts.md) and [`getBodyContacts`](getBodyContacts.md) omit sensor pairs by design.

### TypeScript signatures

```ts
function getSensorOverlaps(world: World, sensor: ColliderHandle): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, createWorld, drainEvents, getSensorOverlaps, querySensorOverlaps, removeBody, setBodyEnabled, setColliderEnabled, setSensor, setPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

List a static sensor's visitors: empty before the step, one visitor after it.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
console.log(getSensorOverlaps(world, probe).length);
step(world, 0.01);
const visitors = getSensorOverlaps(world, probe);
console.log(visitors.length);
console.log(visitors[0] === part);
```
**Out[1]=**
```text
0
1
true
```

One step records every overlapping visitor, however many.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const left = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const shoe = addCollider(world, left, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const right = addBody(world, { type: 'dynamic', mass: 1, position: [-0.9, 0] });
const sole = addCollider(world, right, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const visitors = getSensorOverlaps(world, probe);
console.log(visitors.length);
console.log(visitors.includes(shoe), visitors.includes(sole));
```
**Out[2]=**
```text
2
true true
```

### Scope

A visitor rejected by the step filter is never recorded, so the listing of one sensor keeps it while the filtered sensor reports nothing.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.1 }, density: 1, sensor: true });
const wall = addBody(world, { type: 'static' });
const same = addCollider(world, wall, { shape: { type: 'circle', radius: 0.1 }, density: 1, sensor: true, offset: [0.5, 0] });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const filter = (m) => m.colliderA !== same && m.colliderB !== same;
step(world, 0.01, { filter });
console.log(getSensorOverlaps(world, probe).length);
console.log(getSensorOverlaps(world, same).length);
for (const e of drainEvents(world)) console.log(e.type);
```
**Out[3]=**
```text
1
0
sensorBegin
```

Liveness is retested per read: disabling and removing the visitor, or disabling its body, drops it without a step.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(getSensorOverlaps(world, probe).length);
setColliderEnabled(world, part, false);
console.log(getSensorOverlaps(world, probe).length);
setColliderEnabled(world, part, true);
console.log(getSensorOverlaps(world, probe).length);
setBodyEnabled(world, mover, false);
console.log(getSensorOverlaps(world, probe).length);
removeBody(world, mover);
console.log(getSensorOverlaps(world, probe).length);
```
**Out[4]=**
```text
1
0
1
0
0
```

### Properties and Relations

The listing is a view of the last pass: querySensorOverlaps re-tests the teleport at once, and the next step retires the stale pair.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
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

The pair transitions drainEvents queues are the begin and end of the same listing.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
for (const e of drainEvents(world)) console.log(e.type);
setPosition(world, mover, [4, 0]);
step(world, 0.01);
for (const e of drainEvents(world)) console.log(e.type);
```
**Out[6]=**
```text
sensorBegin
sensorEnd
```

### Possible Issues

An unknown handle and a non-sensor collider are both rejected before any listing.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
try {
  getSensorOverlaps(world, 1);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
const ground = addBody(world, { type: 'static' });
const solid = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
try {
  getSensorOverlaps(world, solid);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: unknown collider 1
RangeError: expected a sensor collider
```

A disabled sensor's listing is empty (no error), and converting the sensor back to solid makes every later call raise.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const probe = addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true });
const mover = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0] });
const part = addCollider(world, mover, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(getSensorOverlaps(world, probe).length);
setBodyEnabled(world, ground, false);
console.log(getSensorOverlaps(world, probe).length);
setBodyEnabled(world, ground, true);
setSensor(world, probe, false);
try {
  getSensorOverlaps(world, probe);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
1
0
RangeError: expected a sensor collider
```

## See Also

See [`querySensorOverlaps`](querySensorOverlaps.md) for re-testing the sensor at current poses, [`drainEvents`](drainEvents.md) for `sensorBegin`/`sensorEnd` transitions, and [`getColliderContacts`](getColliderContacts.md) and [`getBodyContacts`](getBodyContacts.md) for the non-sensor pairs this listing never includes.

[`querySensorOverlaps`](querySensorOverlaps.md) · [`drainEvents`](drainEvents.md) · [`getColliderContacts`](getColliderContacts.md) · [`getBodyContacts`](getBodyContacts.md) · [`setSensor`](setSensor.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L137`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/observations.ts#L137)

<!-- END GENERATED -->
