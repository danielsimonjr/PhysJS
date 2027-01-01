[PhysJS Reference](../../index.md) / [World](index.md) / setSensor

# setSensor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/colliders.ts:1000`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1000)

**Usage**

```ts
setSensor(world, collider, sensor)
```

Switch a collider between regular contact and sensor behavior.

## Import

```ts
import { setSensor } from '@danielsimonjr/physjs';
```

## Details

- The function replaces the sensor flag on the existing collider handle.
- The next simulation step updates contact or sensor events for the changed mode.
- The flag is validated before the collider record is replaced.

### TypeScript signatures

```ts
function setSensor(world: World, handle: ColliderHandle, sensor: boolean): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { setSensor, createWorld, addBody, addCollider, getCollider, removeCollider, step, drainEvents } from '@danielsimonjr/physjs';
```

### Basic Examples

Enable sensor behavior and read the new flag.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const collider = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 2 });
setSensor(world, collider, true);
const sensor = getCollider(world, collider)?.sensor;
assert.equal(sensor, true);
console.log(sensor);
```
**Out[1]=**
```text
true
```

### Scope

Restore regular contact behavior on a collider that started as a sensor.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const collider = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
setSensor(world, collider, false);
const sensor = getCollider(world, collider)?.sensor;
assert.equal(sensor, false);
console.log(sensor);
```
**Out[2]=**
```text
false
```

### Properties and Relations

The next step produces a sensor event for an overlapping body.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const collider = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 2 });
const other = addBody(world, { type: 'dynamic', position: [0.5, 0] });
addCollider(world, other, { shape: { type: 'circle', radius: 1 }, density: 1 });
setSensor(world, collider, true);
step(world, 0.125);
const events = drainEvents(world);
const began = events.some((event) => event.type === 'sensorBegin');
assert.equal(began, true);
console.log(began);
```
**Out[3]=**
```text
true
```

### Possible Issues

A removed collider handle cannot be edited.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const collider = addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 2 });
removeCollider(world, collider);
assert.throws(() => setSensor(world, collider, true), RangeError);
console.log('removed collider rejected');
```
**Out[4]=**
```text
removed collider rejected
```

## See Also

[`getCollider`](getCollider.md) · [`addCollider`](addCollider.md) · [`step`](step.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/colliders.ts#L1000`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/colliders.ts#L1000)

<!-- END GENERATED -->
