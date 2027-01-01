[PhysJS Reference](../../index.md) / [World](index.md) / getSensorOverlaps

# getSensorOverlaps

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/observations.ts:145`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/observations.ts#L145)

**Usage**

```ts
getSensorOverlaps(world, sensor)
```

`getSensorOverlaps(world, sensor)` returns the handles of the colliders that overlapped the sensor collider `sensor` in the last detection pass.

## Import

```ts
import { getSensorOverlaps } from '@danielsimonjr/physjs';
```

## Details

- The result is a new array of collider handles, with one entry for each overlapping collider. A body with two overlapping colliders gives two entries.
- The function reads stored data. It does not test the shapes again and does not run the application filter again.
- A step detects overlaps at the poses that the bodies have at the start of the step. An overlap that the motion of that step makes is not listed until the next step.
- An overlap is recorded when at least one contact point has a depth of 0 or more. Shapes that only touch are included.
- By default a sensor also detects static colliders and other sensors. Two overlapping sensors list each other.
- Colliders of the same body, pairs that the collision groups reject and pairs that a joint excludes are not listed.
- Visitors that were removed or disabled after the pass are omitted. A disabled sensor gives an empty array.
- A collider that is not a sensor throws a `RangeError`.
- A collider handle is a counter value of one world. It holds no world identity. A handle from another world can name an unrelated live collider of `world`. The call then uses that collider and does not throw. A handle that names no live collider of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function getSensorOverlaps(world: World, sensor: ColliderHandle): ColliderHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, drainEvents, getSensorOverlaps, querySensorOverlaps, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A ball is inside a sensor zone. After one step the zone lists that 1 collider.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const zone = addBody(world, { type: 'static' });
const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const ball = addBody(world, { type: 'dynamic', position: [0.5, 0] });
const part = addCollider(world, ball, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
step(world, 0.01);
const visitors = getSensorOverlaps(world, sensor);
assert.deepEqual(visitors, [part]);
console.log(visitors.length);
```
**Out[1]=**
```text
1
```

### Scope

A sensor on a static body detects a static collider and another sensor, so the count is 2.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const add = (x, sensor) => {
  const body = addBody(world, { type: 'static', position: [x, 0, 0] });
  return addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor });
};
const first = add(0, true);
const second = add(1, true);
const solid = add(-1.5, false);
step(world, 0.01);
const visitors = getSensorOverlaps(world, first);
assert.deepEqual([...visitors].sort((p, q) => p - q), [second, solid]);
assert.deepEqual(getSensorOverlaps(world, second), [first]);
console.log(visitors.length);
```
**Out[2]=**
```text
2
```

### Properties and Relations

The pass uses the poses before the motion. A ball that enters during a step gives 0 stored visitors, and `querySensorOverlaps` at the new pose gives 1.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const zone = addBody(world, { type: 'static' });
const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const ball = addBody(world, { type: 'dynamic', position: [-3, 0], linearVelocity: [2, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 1);
const stored = getSensorOverlaps(world, sensor).length;
const current = querySensorOverlaps(world, sensor).length;
assert.deepEqual([stored, current], [0, 1]);
console.log({ stored, current });
```
**Out[3]=**
```text
{"stored":0,"current":1}
```

The list agrees with the events. The step that lists 1 visitor also queues `sensorBegin`.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const zone = addBody(world, { type: 'static' });
const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const ball = addBody(world, { type: 'dynamic' });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const events = drainEvents(world).map((e) => e.type);
const count = getSensorOverlaps(world, sensor).length;
assert.deepEqual(events, ['sensorBegin']);
assert.equal(count, 1);
console.log(events, count);
```
**Out[4]=**
```text
["sensorBegin"] 1
```

### Possible Issues

A solid collider is not accepted. The call throws a `RangeError`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static' });
const solid = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
let message = '';
try {
  getSensorOverlaps(world, solid);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: expected a sensor collider');
console.log(message);
```
**Out[5]=**
```text
RangeError: expected a sensor collider
```

A collider handle carries no world identity. A handle from world `a` reads the 1 visitor of an unrelated sensor of world `b`.

**In[6]:=**
```ts
const make = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const zone = addBody(world, { type: 'static' });
  const sensor = addCollider(world, zone, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
  return { world, sensor };
};
const a = make();
const b = make();
const ball = addBody(b.world, { type: 'dynamic' });
addCollider(b.world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(b.world, 0.01);
const count = getSensorOverlaps(b.world, a.sensor).length;
assert.equal(count, 1);
console.log(count);
```
**Out[6]=**
```text
1
```

## See Also

See [`querySensorOverlaps`](querySensorOverlaps.md) for a new test at the current poses, [`setSensor`](setSensor.md) to change the role of a collider, [`getBodyContacts`](getBodyContacts.md) for solid contacts, [`drainEvents`](drainEvents.md) for the begin and end events, and [`step`](step.md).

[`querySensorOverlaps`](querySensorOverlaps.md) · [`setSensor`](setSensor.md) · [`getBodyContacts`](getBodyContacts.md) · [`drainEvents`](drainEvents.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/observations.ts#L145`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/observations.ts#L145)

<!-- END GENERATED -->
