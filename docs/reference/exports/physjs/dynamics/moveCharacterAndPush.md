[PhysJS Reference](../../index.md) / [Dynamics](index.md) / moveCharacterAndPush

# moveCharacterAndPush

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:368`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/controller.ts#L368)

**Usage**

```ts
moveCharacterAndPush(world, shape, position, displacement, options)
```

`moveCharacterAndPush(world, shape, position, displacement, options)` computes the path of a kinematic character, as `moveCharacter` does, and pushes the dynamic bodies that block it. It changes the velocities of these bodies at the call.

## Import

```ts
import { moveCharacterAndPush } from '@danielsimonjr/physjs';
```

## Details

- `options.mass` is the mass of the character in kg, and `options.dt` is the duration of the move in s. Both are required and must be greater than 0.
- The push uses the part of the displacement along the contact normal that the obstacle blocked. This part divided by `dt` is the target speed of the contact point.
- For each contact point, the impulse is `(target speed - current speed) * m`, with `m = 1 / (1 / mass + 1 / bodyMass)`. A contact point that already moves as fast gets no impulse.
- The character itself does not move, because it is not a body of the world. The result has its new `position`, the `translation`, `grounded`, `supported`, `hits`, and the list `pushes`.
- The search for bodies to push extends `pushPrediction` metres beyond the skin. The default is 0.05 m, and the default skin is 0.001 m.
- Only dynamic bodies are pushed. A pushed body that sleeps wakes.
- All casts run first and only read the world. The impulses are then computed on a copy of the velocities. An error leaves the world unchanged.
- The other options are those of `moveCharacter`. `trajectory`, `endRotation` and `tangents` throw a `TypeError`. Sensors are always excluded.
- `carryStanding: true` carries a character that stands on a kinematic platform or moves along it. The call adds the velocity of the platform times `platformDt` to the displacement, so `platformDt` must be greater than 0. A displacement with an upward part gets no such carry. The default is `false`. A value that is not a boolean throws a `RangeError`.
- The `pushes` list has body and collider handles of `world`. A handle holds no world identity: used with another world, it can name an unrelated live object.

### TypeScript signatures

```ts
function moveCharacterAndPush(world: World, shape: ShapeDescriptor, position: NumericInput, displacement: NumericInput, options: CharacterPushOptions): { pushes: CharacterPush[]; supported: boolean; hits: CharacterHit[]; position: number[]; translation: number[]; grounded: boolean; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, createWorld, getLinearVelocity, getMass, moveCharacter, moveCharacterAndPush } from '@danielsimonjr/physjs';
```

### Basic Examples

A character of 1 kg moves 1 m in 1 s into a crate of 1 kg at a gap of 0.5 m. The blocked part is 0.501 m, so the crate gets 0.501 / 2 = 0.2505 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
const move = moveCharacterAndPush(world, shape, [0, 0], [1, 0], { mass: 1, dt: 1 });
const v = getLinearVelocity(world, crate)[0];
assert.ok(Math.abs(v - 0.2505) < 1e-6);
assert.equal(move.pushes.length, 1);
console.log(v.toFixed(4), move.pushes.length);
```
**Out[1]=**
```text
0.2505 1
```

### Scope

A heavier character pushes harder. With 9 kg the reduced mass is 0.9 kg, and the crate gets 0.4509 m/s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
moveCharacterAndPush(world, shape, [0, 0], [1, 0], { mass: 9, dt: 1 });
const v = getLinearVelocity(world, crate)[0];
assert.ok(Math.abs(v - 0.4509) < 1e-6);
console.log(v.toFixed(4));
```
**Out[2]=**
```text
0.4509
```

A belt moves at 2 m/s, and the displacement of the character is zero. With `carryStanding: true` the belt carries the character 0.1 m to a crate, and the push gives the crate 0.5 m/s. Without the option both values are 0.

**In[3]:=**
```ts
const shape = { type: 'circle', radius: 0.5 };
const ride = (carryStanding) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const belt = addBody(world, { type: 'kinematic-velocity', position: [0, -0.25], linearVelocity: [2, 0] });
  addCollider(world, belt, { shape: { type: 'rectangle', halfExtents: [4, 0.25] }, density: 1 });
  const crate = addBody(world, { type: 'dynamic', position: [1.11, 0.51] });
  addCollider(world, crate, { shape, density: 1, massOverride: 1 });
  const options = { mass: 1, dt: 0.1, skin: 0.01, platformDt: 0.1, carryStanding };
  const { translation } = moveCharacterAndPush(world, shape, [0, 0.51], [0, 0], options);
  return [translation[0], getLinearVelocity(world, crate)[0]];
};
const carried = ride(true);
const still = ride(false);
assert.ok(Math.abs(carried[0] - 0.1) < 1e-6 && Math.abs(carried[1] - 0.5) < 1e-6);
assert.deepEqual(still, [0, 0]);
console.log(carried.map((x) => x.toFixed(4)), still);
```
**Out[3]=**
```text
["0.1000","0.5000"] [0,0]
```

### Properties and Relations

The path is the same as the path of `moveCharacter`. The character stops at the skin: x = 0.499 m.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
const pushed = moveCharacterAndPush(world, shape, [0, 0], [1, 0], { mass: 1, dt: 1 });
const plain = moveCharacter(world, shape, [0, 0], [1, 0]);
assert.ok(Math.abs(pushed.position[0] - 0.499) < 1e-6);
assert.ok(Math.abs(plain.position[0] - pushed.position[0]) < 1e-12);
console.log(pushed.position[0].toFixed(4), plain.position[0].toFixed(4));
```
**Out[4]=**
```text
0.4990 0.4990
```

### Possible Issues

A static wall is not pushed. The list is empty.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
addCollider(world, addBody(world, { type: 'static', position: [1.5, 0] }), { shape, density: 1 });
const { pushes, hits } = moveCharacterAndPush(world, shape, [0, 0], [1, 0], { mass: 1, dt: 1 });
assert.equal(pushes.length, 0);
assert.equal(hits.length, 1);
console.log(pushes.length, hits.length);
```
**Out[5]=**
```text
0 1
```

A handle in the result carries no world identity. The handle 0 of the crate also names the unrelated first body of another world, which has 9 kg.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const shape = { type: 'circle', radius: 0.5 };
const crate = addBody(world, { type: 'dynamic', position: [1.5, 0] });
addCollider(world, crate, { shape, density: 1, massOverride: 1 });
const other = createWorld({ dims: 2 });
addBody(other, { type: 'dynamic', mass: 9 });
const [{ body }] = moveCharacterAndPush(world, shape, [0, 0], [1, 0], { mass: 1, dt: 1 }).pushes;
const mass = getMass(other, body);
assert.deepEqual([body, mass], [0, 9]);
console.log(body, mass);
```
**Out[6]=**
```text
0 9
```

## See Also

See [`moveCharacter`](moveCharacter.md) for the path only, [`solveCharacterCollisionImpulses`](solveCharacterCollisionImpulses.md) for impulses with recoil, and [`applyImpulse`](applyImpulse.md).

[`moveCharacter`](moveCharacter.md) · [`solveCharacterCollisionImpulses`](solveCharacterCollisionImpulses.md) · [`applyImpulse`](applyImpulse.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L368`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/dynamics/controller.ts#L368)

<!-- END GENERATED -->
