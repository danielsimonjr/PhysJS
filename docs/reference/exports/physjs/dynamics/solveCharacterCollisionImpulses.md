[PhysJS Reference](../../index.md) / [Dynamics](index.md) / solveCharacterCollisionImpulses

# solveCharacterCollisionImpulses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:738`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/controller.ts#L738)

**Usage**

```ts
solveCharacterCollisionImpulses(world, move, velocity, mass)
```

`solveCharacterCollisionImpulses(world, move, velocity, mass)` applies impulses to the dynamic bodies that a character hit in `move`, and returns the velocity of the character after the equal and opposite recoil.

## Import

```ts
import { solveCharacterCollisionImpulses } from '@danielsimonjr/physjs';
```

## Details

- `move` is the result of `moveCharacter`. `velocity` is the attempted velocity in m/s, before the character slides, and `mass` is its mass in kg.
- Each impulse is along the hit normal, without friction and without a rebound. It makes the approach speed at the contact point zero. A body that cannot move along the normal, because of its axis locks, gets no impulse.
- The hits are used in order. Each hit sees the velocities that the earlier hits produced.
- Static and kinematic bodies, sensors, disabled colliders and removed colliders are ignored. The returned velocity does not include a stop at a static wall.
- Axis locks and the inertia of the obstacle are included.
- A pushed body wakes. Its velocity changes at the call.
- A mass that is not finite and positive throws a `RangeError` (`invalid character mass`).
- The hits hold handles without a world identity. With another world, the function skips a hit when the collider or its body does not match, but it can push an unrelated body when both numbers match.

### TypeScript signatures

```ts
function solveCharacterCollisionImpulses(world: World, move: CharacterMove, velocity: NumericInput, mass: number): number[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getLinearVelocity, moveCharacter, solveCharacterCollisionImpulses } from '@danielsimonjr/physjs';
```

### Basic Examples

A character of 1 kg hits a crate of 1 kg at 1 m/s. Both then have 0.5 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
const move = moveCharacter(world, shape, [0, 0], [1, 0]);
const v = solveCharacterCollisionImpulses(world, move, [1, 0], 1);
const speeds = [v[0], getLinearVelocity(world, crate)[0]];
assert.ok(speeds.every((x) => Math.abs(x - 0.5) < 1e-9));
console.log(speeds.map((x) => x.toFixed(6)));
```
**Out[1]=**
```text
["0.500000","0.500000"]
```

### Scope

With a character of 3 kg, the common speed is 3 / (3 + 1) = 0.75 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
const move = moveCharacter(world, shape, [0, 0], [1, 0]);
const v = solveCharacterCollisionImpulses(world, move, [1, 0], 3);
const speeds = [v[0], getLinearVelocity(world, crate)[0]];
assert.ok(speeds.every((x) => Math.abs(x - 0.75) < 1e-9));
console.log(speeds.map((x) => x.toFixed(6)));
```
**Out[2]=**
```text
["0.750000","0.750000"]
```

### Properties and Relations

The total momentum is the same before and after: 3 kg m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
const move = moveCharacter(world, shape, [0, 0], [1, 0]);
const v = solveCharacterCollisionImpulses(world, move, [1, 0], 3);
const momentum = 3 * v[0] + 1 * getLinearVelocity(world, crate)[0];
assert.ok(Math.abs(momentum - 3) < 1e-9);
console.log(momentum.toFixed(6));
```
**Out[3]=**
```text
3.000000
```

### Possible Issues

A static wall does not change the returned velocity. It stays 1 m/s, although the path stops at the wall.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
addCollider(world, addBody(world, { type: 'static', position: [1.5, 0] }), { shape, density: 1 });
const move = moveCharacter(world, shape, [0, 0], [1, 0]);
const v = solveCharacterCollisionImpulses(world, move, [1, 0], 1);
assert.equal(move.hits.length, 1);
assert.deepEqual(v, [1, 0]);
console.log(v);
```
**Out[4]=**
```text
[1,0]
```

A second call with the returned velocity finds no approach speed, because the crate already moves with the character. The crate keeps 0.5 m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
const move = moveCharacter(world, shape, [0, 0], [1, 0]);
const v = solveCharacterCollisionImpulses(world, move, [1, 0], 1);
solveCharacterCollisionImpulses(world, move, v, 1);
const speed = getLinearVelocity(world, crate)[0];
assert.ok(Math.abs(speed - 0.5) < 1e-9);
console.log(speed.toFixed(6));
```
**Out[5]=**
```text
0.500000
```

Handles carry no world identity. A move from one world pushes the unrelated body with the same handles in another world to 0.5 m/s.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
const other = createWorld({ dims: 2, gravity: [0, 0] });
const bystander = addBody(other, { type: 'dynamic', position: [1.5, 0] });
addCollider(other, bystander, { shape, density: 1, massOverride: 1 });
const move = moveCharacter(world, shape, [0, 0], [1, 0]);
solveCharacterCollisionImpulses(other, move, [1, 0], 1);
const speeds = [getLinearVelocity(world, crate)[0], getLinearVelocity(other, bystander)[0]];
assert.ok(speeds[0] === 0 && Math.abs(speeds[1] - 0.5) < 1e-9);
console.log(speeds.map((x) => x.toFixed(6)));
```
**Out[6]=**
```text
["0.000000","0.500000"]
```

## See Also

See [`moveCharacter`](moveCharacter.md) for the path, [`moveCharacterAndPush`](moveCharacterAndPush.md) for a push from the blocked motion, and [`effectiveMassAtPoint`](effectiveMassAtPoint.md).

[`moveCharacter`](moveCharacter.md) · [`moveCharacterAndPush`](moveCharacterAndPush.md) · [`effectiveMassAtPoint`](effectiveMassAtPoint.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L738`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/controller.ts#L738)

<!-- END GENERATED -->
