[PhysJS Reference](../../index.md) / [Dynamics](index.md) / effectiveMassAtPoint

# effectiveMassAtPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/mass-properties.ts:74`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/mass-properties.ts#L74)

**Usage**

```ts
effectiveMassAtPoint(world, body, point, direction)
```

`effectiveMassAtPoint(world, body, point, direction)` returns the mass in kg that an impulse along the world direction `direction` meets at the world point `point`: `1 / (n . M^-1 n + (r x n) . I^-1 (r x n))`.

## Import

```ts
import { effectiveMassAtPoint } from '@danielsimonjr/physjs';
```

## Details

- `n` is `direction` as a unit vector, so the length of `direction` does not change the result. `r` is the arm from the centre of mass to `point`.
- `I^-1` is the world inverse inertia. Locked translation and rotation axes have no response. A translation lock cannot lower the result. A rotation lock on only some axes can raise, keep or lower it.
- The result is `Infinity` when the point cannot move in that direction. This is true for each static and kinematic body.
- An impulse `J` along `n` changes the speed of the point along `n` by `J / result`.
- Contacts and joints are not included.
- The vectors have 3 components in a 3-D world and 2 components in a 2-D world. The function does not change the world.
- A zero direction throws a `RangeError` (`invalid impulse direction`). A response that is not finite throws a `RangeError` (`point response overflow`).
- A body handle holds a slot index and a generation, but no world identity. A handle from another world can name an unrelated live body of `world`. The call then uses that body and does not throw. A handle that names no live body of `world` throws a `RangeError`.

### TypeScript signatures

```ts
function effectiveMassAtPoint(world: World, body: BodyHandle, point: NumericInput, direction: NumericInput): number
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyImpulse, createWorld, effectiveMassAtPoint, setAxisLocks, velocityAtPoint } from '@danielsimonjr/physjs';
```

### Basic Examples

At the centre of mass the result is the mass, 2 kg.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [1] });
const m = effectiveMassAtPoint(world, body, [0, 0], [1, 0]);
assert.equal(m, 2);
console.log(m);
```
**Out[1]=**
```text
2
```

### Scope

At an arm of 1 m the body can also turn. The result is 1 / (1/2 + 1/2) = 1 kg. Along the arm it stays 2 kg.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [2] });
const across = effectiveMassAtPoint(world, body, [1, 0], [0, 1]);
const along = effectiveMassAtPoint(world, body, [1, 0], [1, 0]);
assert.deepEqual([across, along], [1, 2]);
console.log([across, along]);
```
**Out[2]=**
```text
[1,2]
```

### Properties and Relations

An impulse of 3 N s at that point changes the speed of the point by 3 / 1 = 3 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [2] });
const m = effectiveMassAtPoint(world, body, [1, 0], [0, 1]);
applyImpulse(world, body, [0, 3], [1, 0]);
const speed = velocityAtPoint(world, body, [1, 0])[1];
assert.equal(speed, 3 / m);
assert.equal(speed, 3);
console.log(speed);
```
**Out[3]=**
```text
3
```

A lock on the rotation removes the turn, so the result at the arm becomes the mass, 2 kg.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 2, inertia: [2] });
setAxisLocks(world, body, { rotation: true });
const m = effectiveMassAtPoint(world, body, [1, 0], [0, 1]);
assert.equal(m, 2);
console.log(m);
```
**Out[4]=**
```text
2
```

### Possible Issues

A static body gives `Infinity`.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
const m = effectiveMassAtPoint(world, wall, [0, 0], [1, 0]);
assert.equal(m, Infinity);
console.log(String(m));
```
**Out[5]=**
```text
Infinity
```

A handle carries no world identity. A handle from world `a` reads the 9 kg of the unrelated first body of world `b`.

**In[6]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const fromA = addBody(a, { type: 'dynamic', mass: 1 });
addBody(b, { type: 'dynamic', mass: 9 });
const m = Math.round(effectiveMassAtPoint(b, fromA, [0, 0], [1, 0]) * 1e9) / 1e9;
assert.equal(m, 9);
console.log(m);
```
**Out[6]=**
```text
9
```

## See Also

See [`getBodyMassProperties`](getBodyMassProperties.md) for the full response, [`applyImpulse`](applyImpulse.md) for the impulse, and [`velocityAtPoint`](velocityAtPoint.md) for the speed of the point.

[`getBodyMassProperties`](getBodyMassProperties.md) · [`applyImpulse`](applyImpulse.md) · [`velocityAtPoint`](velocityAtPoint.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/mass-properties.ts#L74`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/mass-properties.ts#L74)

<!-- END GENERATED -->
