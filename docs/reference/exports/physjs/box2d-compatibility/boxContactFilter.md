[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / boxContactFilter

# boxContactFilter

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-filters.ts:225`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-filters.ts#L225)

**Usage**

```ts
boxContactFilter(world, filters, custom?)
```

`boxContactFilter(world, filters, custom?)` returns a pair predicate `({ colliderA, colliderB }) => boolean` that applies full-width 64-bit Box category/mask bits, signed `groupIndex` overrides, and an optional custom veto callback.

## Import

```ts
import { boxContactFilter } from '@danielsimonjr/physjs';
```

## Details

- Pass the returned predicate as the `filter` hook of `step` when advancing an imported Box world directly. `replayBoxCommands` uses the same filter logic internally.
- Each entry in `filters` maps a `ColliderHandle` to a `BoxShapeFilter` (`categoryBits`, `maskBits`, `groupIndex`, `enableCustomFiltering`, plus optional Box3D fields). A collider absent from `filters` falls back to `ordinary(collider)`, which maps `collisionGroups.membership` and `collisionGroups.filter` to `BigInt` bits (or full 64-bit `0xffffffffffffffffn` when `collisionGroups` is absent), with `groupIndex: groups?.groupIndex ?? 0` and `enableCustomFiltering: false`.
- When both shapes share a nonzero `groupIndex`: a negative group rejects the pair outright, while a positive group accepts the pair unless at least one side is a sensor and neither sensor's `maskBits` intersects the other side's `proxyCategoryBits ?? categoryBits`.
- When `groupIndex` values are zero or differ, the pair is accepted only when both `(a.categoryBits & b.maskBits) !== 0n` and `(b.categoryBits & a.maskBits) !== 0n`.
- If `custom` is supplied and at least one side has `enableCustomFiltering: true`, `custom(left, right)` is invoked with host-safe copies (stripping `sensorBounds`, `childBounds`, and `proxyCategoryBits` and adding `{ collider, body, sensor }`). When exactly one side is a sensor, the sensor is passed as the first argument (`left`).
- Passing a defined non-function `custom` throws `TypeError: expected custom Box filter function` at construction. Returning a non-boolean from `custom` throws `TypeError: custom Box filter must return a boolean` when evaluating a pair.

### TypeScript signatures

```ts
function boxContactFilter(world: World, filters: Filters, custom?: BoxCustomFilter): ({ colliderA: a, colliderB: b }: Pick<ContactManifold, "colliderA" | "colliderB">) => boolean
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, boxContactFilter, createWorld, setCollisionGroups } from '@danielsimonjr/physjs';
```

### Basic Examples

Two shapes collide only when each side's mask intersects the other's category, including bits above bit 32.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
};
const a = add(0);
const b = add(10);
const c = add(20);
const hi = 1n << 40n;
const accepts = boxContactFilter(world, new Map([
  [a, { categoryBits: hi, maskBits: 2n, groupIndex: 0, enableCustomFiltering: false }],
  [b, { categoryBits: 2n, maskBits: hi, groupIndex: 0, enableCustomFiltering: false }],
  [c, { categoryBits: 4n, maskBits: hi, groupIndex: 0, enableCustomFiltering: false }],
]));
const ab = accepts({ colliderA: a, colliderB: b });
const ba = accepts({ colliderA: b, colliderB: a });
const ac = accepts({ colliderA: a, colliderB: c });
assert.equal(ab, true);
assert.equal(ba, true);
assert.equal(ac, false);
console.log(ab, ba, ac);
```
**Out[1]=**
```text
true true false
```

### Scope

An unmapped collider falls back to its PhysJS `collisionGroups` (or full 64-bit masks when unset), and `custom` receives the sensor first when exactly one side is a sensor.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x, sensor = false) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor });
};
const a = add(0);
const c = add(10);
const s = add(20, true);
setCollisionGroups(world, c, { membership: 4, filter: 1 });
const order = [];
const accepts = boxContactFilter(
  world,
  new Map([
    [a, { categoryBits: 1n, maskBits: 4n, groupIndex: 0, enableCustomFiltering: false }],
    [s, { categoryBits: 4n, maskBits: 1n, groupIndex: 0, enableCustomFiltering: true }],
  ]),
  (left, right) => {
    order.push([left.collider === s, right.collider === a]);
    return false;
  }
);
const ac = accepts({ colliderA: a, colliderB: c });
const as = accepts({ colliderA: a, colliderB: s });
assert.equal(ac, true);
assert.equal(as, false);
assert.deepEqual(order, [[true, true]]);
console.log(ac, as, order.length);
```
**Out[2]=**
```text
true false 1
```

### Properties and Relations

Shared positive groups override disjoint solid masks while still gating sensors on sensor `maskBits`; shared negative groups always reject.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x, sensor = false) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor });
};
const p = add(0);
const q = add(10);
const s = add(20, true);
const u = add(30);
const v = add(40);
const full = 0xffffffffffffffffn;
const accepts = boxContactFilter(world, new Map([
  [p, { categoryBits: 1n, maskBits: 0n, groupIndex: 7, enableCustomFiltering: false }],
  [q, { categoryBits: 2n, maskBits: 0n, groupIndex: 7, enableCustomFiltering: false }],
  [s, { categoryBits: 1n, maskBits: 0n, groupIndex: 7, enableCustomFiltering: false }],
  [u, { categoryBits: full, maskBits: full, groupIndex: -7, enableCustomFiltering: false }],
  [v, { categoryBits: full, maskBits: full, groupIndex: -7, enableCustomFiltering: false }],
]));
const solidPos = accepts({ colliderA: p, colliderB: q });
const sensorPos = accepts({ colliderA: p, colliderB: s });
const solidNeg = accepts({ colliderA: u, colliderB: v });
assert.equal(solidPos, true);
assert.equal(sensorPos, false);
assert.equal(solidNeg, false);
console.log(solidPos, sensorPos, solidNeg);
```
**Out[3]=**
```text
true false false
```

### Possible Issues

A non-function `custom` throws `TypeError` at construction, and a non-boolean return value throws `TypeError` during pair evaluation.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const add = (x) => {
  const body = addBody(world, { type: 'static', position: [x, 0] });
  return addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
};
const a = add(0);
const b = add(10);
const full = 0xffffffffffffffffn;
const filters = new Map([
  [a, { categoryBits: full, maskBits: full, groupIndex: 0, enableCustomFiltering: true }],
  [b, { categoryBits: full, maskBits: full, groupIndex: 0, enableCustomFiltering: false }],
]);
let e1 = '';
try { boxContactFilter(world, filters, null); } catch (e) { e1 = e.name + ': ' + e.message; }
const accepts = boxContactFilter(world, filters, () => 'maybe');
let e2 = '';
try { accepts({ colliderA: a, colliderB: b }); } catch (e) { e2 = e.name + ': ' + e.message; }
assert.equal(e1, 'TypeError: expected custom Box filter function');
assert.equal(e2, 'TypeError: custom Box filter must return a boolean');
console.log(e1);
console.log(e2);
```
**Out[4]=**
```text
TypeError: expected custom Box filter function
TypeError: custom Box filter must return a boolean
```

## See Also

See [`step`](../world/step.md) to pass the predicate as `filter`, [`boxQueryFilter`](boxQueryFilter.md) for spatial queries without group overrides, [`decodeBoxSnapshot`](decodeBoxSnapshot.md), [`replayBoxCommands`](replayBoxCommands.md), and [`replayBoxRecording`](replayBoxRecording.md) for recorded `shapeFilters` maps, and [`BoxCustomFilter`](BoxCustomFilter.md).

[`step`](../world/step.md) · [`boxQueryFilter`](boxQueryFilter.md) · [`decodeBoxSnapshot`](decodeBoxSnapshot.md) · [`replayBoxCommands`](replayBoxCommands.md) · [`replayBoxRecording`](replayBoxRecording.md) · [`BoxCustomFilter`](BoxCustomFilter.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-filters.ts#L225`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/box-filters.ts#L225)

<!-- END GENERATED -->
