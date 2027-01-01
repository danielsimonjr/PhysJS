[PhysJS Reference](../../index.md) / [World](index.md) / wakeTouching

# wakeTouching

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/wake.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/wake.ts#L42)

**Usage**

```ts
wakeTouching(world, body, options)
```

Wake sleeping dynamic bodies that touch the given body through physical contacts.

## Import

```ts
import { wakeTouching } from '@danielsimonjr/physjs';
```

## Details

- The returned handles include sleeping dynamic bodies woken by the call, in body slot order.
- Sensor overlaps are excluded. A contact filter can reject physical contact pairs.
- With propagation enabled, the search follows contacts and non-filter joints from the touching dynamic bodies.

### TypeScript signatures

```ts
function wakeTouching(world: World, body: BodyHandle, options?: WakeTouchingOptions): BodyHandle[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { wakeTouching, createWorld, addBody, addCollider, isSleeping, sleepBody } from '@danielsimonjr/physjs';
```

### Basic Examples

Wake a sleeping disk that overlaps a static disk.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1 });
const other = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, other, { shape: { type: 'circle', radius: 1 }, density: 1 });
sleepBody(world, other);
const woken = wakeTouching(world, body);
assert.deepEqual(woken, [other]);
assert.equal(isSleeping(world, other), false);
console.log(woken.length);
```
**Out[1]=**
```text
1
```

### Scope

Disable propagation to wake the first sleeping body only.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const shape = { type: 'circle', radius: 1 };
addCollider(world, body, { shape, density: 1 });
const first = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const second = addBody(world, { type: 'dynamic', position: [3, 0] });
addCollider(world, first, { shape, density: 1 });
addCollider(world, second, { shape, density: 1 });
sleepBody(world, first);
sleepBody(world, second);
const woken = wakeTouching(world, body, { propagate: false });
assert.deepEqual(woken, [first]);
assert.equal(isSleeping(world, second), true);
console.log(woken.length);
```
**Out[2]=**
```text
1
```

### Properties and Relations

With default propagation, the contact chain wakes both sleeping bodies.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
const shape = { type: 'circle', radius: 1 };
addCollider(world, body, { shape, density: 1 });
const first = addBody(world, { type: 'dynamic', position: [1.5, 0] });
const second = addBody(world, { type: 'dynamic', position: [3, 0] });
addCollider(world, first, { shape, density: 1 });
addCollider(world, second, { shape, density: 1 });
sleepBody(world, first);
sleepBody(world, second);
const woken = wakeTouching(world, body);
assert.deepEqual(woken, [first, second]);
console.log(woken.length);
```
**Out[3]=**
```text
2
```

### Possible Issues

A sensor overlap does not wake the body.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'circle', radius: 1 }, density: 1, sensor: true });
const other = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, other, { shape: { type: 'circle', radius: 1 }, density: 1 });
sleepBody(world, other);
const woken = wakeTouching(world, body);
assert.equal(woken.length, 0);
assert.equal(isSleeping(world, other), true);
console.log(woken.length);
```
**Out[4]=**
```text
0
```

## See Also

[`sleepBody`](sleepBody.md) · [`wakeBody`](../dynamics/wakeBody.md) · [`findContacts`](../collision/findContacts.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/wake.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/world/wake.ts#L42)

<!-- END GENERATED -->
