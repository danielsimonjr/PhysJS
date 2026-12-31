[PhysJS Reference](../../index.md) / [Dynamics](index.md) / solveCharacterCollisionImpulses

# solveCharacterCollisionImpulses

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:432`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/controller.ts#L432)

**Usage**

```ts
solveCharacterCollisionImpulses(world, move, velocity, mass)
```

`solveCharacterCollisionImpulses(world, move, velocity, mass)` applies frictionless, inelastic impulses (kg·m/s) to every dynamic body hit by a [moveCharacter](moveCharacter.md) proposal and returns the character velocity (m/s) after the equal recoil.

## Import

```ts
import { solveCharacterCollisionImpulses } from '@danielsimonjr/physjs';
```

## Details

- The character is a query shape, not a body: the only world mutations are the hit obstacles' velocities, their sleep state and their `wake` events (a sleeping obstacle is woken when an impulse lands). Obstacle poses stay untouched, the `move` object is not consumed or modified, and inputs that skip every hit leave the world checksum unchanged.
- For each hit in `move.hits`, the normal `n` points from the obstacle toward the character (it opposes the attempted motion) and the witness `point` is the contact location, used both to read the obstacle's velocity and as the impulse application point. The closing speed along the normal is `closing = dot(other - v, n)`, where `other` is the obstacle's velocity at the witness point including its spin (`velocityAtPoint`). When `closing > 0`, one impulse `n * closing / (1/mass + response)` in kg·m/s is applied to the obstacle at the witness point via [applyImpulse](applyImpulse.md), and the character receives the equal recoil: `velocity += impulse / mass`.
- The response is the obstacle's inverse effective mass along the normal at the witness point, in 1/kg: `response = dot(free, free) * inverseMass + rot`, where `free` is `n` with translation axis-lock components zeroed and `rot = dot(r x n, I^-1 (r x n))` with `r = point - bodyPosition`; rotation locks are applied inside the inverse-inertia application, exactly as in [applyImpulse](applyImpulse.md). An obstacle that spins freely about the contact moment arm (small inertia, large arm) offers less resistance than one that cannot rotate.
- Hits are processed sequentially in `move.hits` order and the character velocity is reduced between hits, so a later witness sees the post-recoil velocity. Each hit records its own witness point, so the solve composes across all slide segments of the proposal, including a snap-to-ground record.
- A hit is skipped when its collider is unknown, no longer attached to `hit.body`, a sensor, disabled (collider `enabled: false` or the body disabled), or when the body is not `dynamic`. Static and kinematic obstacles therefore take no recoil, and hitting static geometry leaves the returned velocity unchanged; the move's slide already handled the geometry.
- When `closing <= 0` the hit is skipped: surfaces that separate, graze or already co-move along the normal contribute nothing, so a velocity pointing away from the contact is returned untouched.
- Errors: `RangeError: invalid character mass` when `mass <= 0` or `mass` is not finite — this guard runs before any world access, so it fires even for a move with no hits; a non-finite `velocity` raises a `RangeError` from the vector reader; and a non-finite impulse result raises `RangeError: impulse overflow` from the application. None of these mutate the world.
- Related: [moveCharacter](moveCharacter.md) is the mutation-free proposal this solve consumes, [moveCharacterAndPush](moveCharacterAndPush.md) solves the same reduced-mass impulses with the untravelled motion during the move, and [CharacterMove](CharacterMove.md) documents the `hits` fields the solve reads.

### TypeScript signatures

```ts
function solveCharacterCollisionImpulses(world: World, move: CharacterMove, velocity: NumericInput, mass: number): number[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, getAngularVelocity, getLinearVelocity, getPosition, moveCharacter, setAxisLocks, solveCharacterCollisionImpulses } from '@danielsimonjr/physjs';
```

### Basic Examples

A 1 kg character at 3 m/s that blocks a face 1.4 m ahead of a 2 kg box is slowed to 1 m/s while the box takes the 2 kg·m/s recoil at its face and ends at 1 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const ball = { type: 'circle', radius: 0.5 };
const move = moveCharacter(world, ball, [0, 0], [1.1, 0], { skin: 0.01 });
const q = (x) => Math.round(x * 1e6) / 1e6;
const v = solveCharacterCollisionImpulses(world, move, [3, 0], 1);
console.log(JSON.stringify({
  hits: move.hits.length,
  character: v,
  blockVelocity: getLinearVelocity(world, block).map(q),
  blockSpin: getAngularVelocity(world, block).map(q),
  blockPosition: getPosition(world, block).map(q)
}));
```
**Out[1]=**
```text
{"hits":1,"character":[1,0],"blockVelocity":[1,0],"blockSpin":[0],"blockPosition":[1.6,0]}
```

An unobstructed move has no hits, so the solve returns the attempted velocity unchanged and leaves the world untouched.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const move = moveCharacter(world, { type: 'circle', radius: 0.5 }, [0, 0], [1, 0]);
const before = checksum(world);
const v = solveCharacterCollisionImpulses(world, move, [3, 0], 1);
console.log(JSON.stringify({ hits: move.hits.length, character: v, unchanged: checksum(world) === before }));
```
**Out[2]=**
```text
{"hits":0,"character":[3,0],"unchanged":true}
```

### Scope

In 3-D with the ball's rotation locked about y, only the free-spinning axes join the response, the ball's inverse effective mass along x is 9/16 kg⁻¹, and the character keeps 1.08 m/s of its 3 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const ball = addBody(world, { type: 'dynamic', mass: 2, inertia: [2, 3, 4], position: [1, -0.5, -0.5] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1, friction: 0, restitution: 0, contributesMass: false, offset: [0, 0.5, 0.5] });
setAxisLocks(world, ball, { rotation: [false, true, false] });
const move = moveCharacter(world, { type: 'sphere', radius: 0.1 }, [0, 0, 0], [1, 0, 0]);
const v = solveCharacterCollisionImpulses(world, move, [3, 0, 0], 1);
console.log(JSON.stringify({ character: v, ballVelocity: getLinearVelocity(world, ball).map(Number) }));
```
**Out[3]=**
```text
{"character":[1.08,0,0],"ballVelocity":[0.96,0,0]}
```

The inelastic solve lets character and obstacle co-move: whatever the character mass, both end at the common velocity `3 * mass / (mass + 2)` — 1, 1.5 and 2 m/s for masses 1, 2 and 4 kg.

**In[4]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const q = (x) => Math.round(x * 1e6) / 1e6;
const rows = [];
for (const mass of [1, 2, 4]) {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
  addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
  const move = moveCharacter(world, ball, [0, 0], [1.1, 0], { skin: 0.01 });
  const v = solveCharacterCollisionImpulses(world, move, [3, 0], mass);
  rows.push([v[0], getLinearVelocity(world, block)[0]].map(q));
}
console.log(JSON.stringify(rows));
```
**Out[4]=**
```text
[[1,1],[1.5,1.5],[2,2]]
```

### Properties and Relations

A witness point off the body centre joins the rotational response: the 2 kg box with inertia 1 takes the 12/7 kg·m/s impulse and ends at 6/7 m/s linear with -6/7 rad/s about z, while the character keeps 9/7 m/s.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [1], position: [2, 0] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.1, 1] }, density: 1, contributesMass: false });
const move = moveCharacter(world, { type: 'circle', radius: 0.25 }, [0, 0.5], [3, 0]);
const q = (x) => Math.round(x * 1e6) / 1e6;
const v = solveCharacterCollisionImpulses(world, move, [3, 0], 1);
console.log(JSON.stringify({
  character: v.map(q),
  blockVelocity: getLinearVelocity(world, block).map(q),
  blockSpin: getAngularVelocity(world, block).map(q)
}));
```
**Out[5]=**
```text
{"character":[1.285714,0],"blockVelocity":[0.857143,0],"blockSpin":[-0.857143]}
```

Momentum is conserved along the contact normal: the character's 3 kg·m/s is split into 1 kg·m/s of kept character velocity and 2 kg·m/s carried into the block.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const move = moveCharacter(world, { type: 'circle', radius: 0.5 }, [0, 0], [1.1, 0], { skin: 0.01 });
const before = 1 * 3 + 2 * getLinearVelocity(world, block)[0];
const v = solveCharacterCollisionImpulses(world, move, [3, 0], 1);
const after = 1 * v[0] + 2 * getLinearVelocity(world, block)[0];
console.log(JSON.stringify({ before, after, kept: v[0], carried: 2 * getLinearVelocity(world, block)[0] }));
```
**Out[6]=**
```text
{"before":3,"after":3,"kept":1,"carried":2}
```

### Possible Issues

A mass that is zero, negative or not finite throws before any world access, even for a move with no hits.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const move = moveCharacter(world, { type: 'circle', radius: 0.5 }, [0, 0], [1, 0]);
for (const mass of [0, -1, NaN, Infinity]) {
  try {
    solveCharacterCollisionImpulses(world, move, [1, 0], mass);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
```
**Out[7]=**
```text
RangeError: invalid character mass
RangeError: invalid character mass
RangeError: invalid character mass
RangeError: invalid character mass
```

A character velocity pointing away from the contact separates: the closing speed is not positive, so every hit is skipped, the returned velocity is unchanged, and the world checksum is preserved.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const move = moveCharacter(world, { type: 'circle', radius: 0.5 }, [0, 0], [1.1, 0], { skin: 0.01 });
const before = checksum(world);
const v = solveCharacterCollisionImpulses(world, move, [-1, 0], 1);
console.log(JSON.stringify({ character: v, unchanged: checksum(world) === before }));
```
**Out[8]=**
```text
{"character":[-1,0],"unchanged":true}
```

A static blocker takes no recoil: the hit is recorded but the body is not `dynamic`, so the character keeps its attempted velocity and the world is untouched.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, offset: [1.6, 0] });
const move = moveCharacter(world, { type: 'circle', radius: 0.5 }, [0, 0], [1.1, 0], { skin: 0.01 });
const before = checksum(world);
const v = solveCharacterCollisionImpulses(world, move, [3, 0], 1);
console.log(JSON.stringify({ hits: move.hits.length, character: v, unchanged: checksum(world) === before }));
```
**Out[9]=**
```text
{"hits":1,"character":[3,0],"unchanged":true}
```

## See Also

Consume the proposal with [moveCharacter](moveCharacter.md), solve the same impulses during the move with [moveCharacterAndPush](moveCharacterAndPush.md), and apply the resulting impulses by hand with [applyImpulse](applyImpulse.md).

[`moveCharacter`](moveCharacter.md) · [`moveCharacterAndPush`](moveCharacterAndPush.md) · [`applyImpulse`](applyImpulse.md) · [`CharacterMove`](CharacterMove.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L432`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/controller.ts#L432)

<!-- END GENERATED -->
