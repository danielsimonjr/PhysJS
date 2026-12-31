[PhysJS Reference](../../index.md) / [Dynamics](index.md) / moveCharacterAndPush

# moveCharacterAndPush

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/controller.ts:356`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/controller.ts#L356)

**Usage**

```ts
moveCharacterAndPush(world, shape, position, displacement, options)
```

`moveCharacterAndPush(world, shape, position, displacement, options)` sweeps a convex character shape from `position` through `displacement` exactly like [moveCharacter](moveCharacter.md), then applies frictionless, inelastic impulses (kg·m/s) to every dynamic body whose contact normal opposes the untravelled motion, returning the move proposal plus the `pushes` list. `options.mass` is the character's mass in kg and `options.dt` the attempted movement duration in s.

## Import

```ts
import { moveCharacterAndPush } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ position, translation, grounded, supported, hits, pushes }`. The first five fields are identical to the `moveCharacter` proposal for the same inputs; the world still holds the character nowhere — the character is a query shape, so `position` is a proposal the caller applies.
- `pushes` entries are `{ body, collider, point, impulse }`: the pushed body handle, the collider that supplied the contact, the world-frame contact witness point, and the world-frame impulse in kg·m/s. Obstacle velocities change; obstacle poses do not.
- For each blocking hit the transfer velocity is `normal * dot(normal, remaining) / dt` in m/s — the untravelled displacement of that segment expressed as a velocity over `dt`, along the hit normal. Each dynamic body found within `skin + pushPrediction` metres (default skin 0.001 m, prediction 0.05 m) of the character at the impact pose contributes one impulse per contact point: with closing speed `speed = dot(transfer - obstaclePointVelocity, patchNormal) > 0`, the impulse is `patchNormal * speed * reduced`, where `reduced = 1 / (1 / mass + 1 / bodyMass)` kg is the reduced mass. This is restitution-free and frictionless.
- Impulses are solved sequentially on a staged copy of the body fields: the next witness sees the spin and translation produced by all earlier witnesses of the same proposal, so two overlapping obstacles do not double-count. Only staged columns (`linearVelocity`, `angularVelocity`, `asleep`, `sleepTimer`) and wake events are committed, and only after every cast and every impulse succeeded — a failure publishes nothing.
- Only `dynamic` bodies receive pushes: static and kinematic bodies, sensors and filtered-out neighbours are excluded from both the sweep and the push batches (`excludeSensors` is forced true). A dynamic obstacle whose mass is not positive contributes nothing. A body whose contact normal is orthogonal to the transfer gets `speed <= 0` and is skipped.
- A sleeping pushed body is woken exactly once; the wake event is committed with the batch.
- `options` extends `CharacterOptions`, so `up`, `autostep`, `maxSlope`, `slide`, `snapToGround`, `normalNudge`, `platformDt`, `groundPrediction`, `maxRecovery`, `maxSlides` and the query filters all behave as in [moveCharacter](moveCharacter.md). Errors: `RangeError: invalid character push parameters` when `mass <= 0`, `dt <= 0`, `pushPrediction < 0`, or any of `mass`, `dt`, the search margin, `1/dt` is not finite; `TypeError: character pushes require a translation` when the options carry `trajectory`, `tangents` or `endRotation`; `RangeError: non-finite character push` if a transfer velocity overflows, and `RangeError` from the impulse apply when the staged solve overflows — in both cases the world is left unchanged.
- Related: [moveCharacter](moveCharacter.md) is the mutation-free core proposal, [solveCharacterCollisionImpulses](solveCharacterCollisionImpulses.md) is the complementary equal-recoil solve for an already-committed move, [characterContactPatches](characterContactPatches.md) supplies the contact manifolds behind each batch, and [applyImpulse](applyImpulse.md) performs each staged application.

### TypeScript signatures

```ts
function moveCharacterAndPush(world: World, shape: ShapeDescriptor, position: NumericInput, displacement: NumericInput, options: CharacterPushOptions): { pushes: CharacterPush[]; supported: boolean; hits: CharacterHit[]; position: number[]; translation: number[]; grounded: boolean; }
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, checksum, createWorld, drainEvents, getAngularVelocity, getLinearVelocity, getPosition, moveCharacter, moveCharacterAndPush, sleepBody } from '@danielsimonjr/physjs';
```

### Basic Examples

A circle pushed 1.1 m into a 2 kg box stops 0.89 m along the path and hands the box the 0.21 m of untravelled motion as a 7 kg·m/s impulse, leaving the box at 3.5 m/s.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
const face = addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const ball = { type: 'circle', radius: 0.5 };
const move = moveCharacterAndPush(world, ball, [0, 0], [1.1, 0], { mass: 1, dt: 0.02, skin: 0.01 });
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({
  pushes: move.pushes.map((p) => ({ body: p.body === block, collider: p.collider === face, point: p.point.map(q), impulse: p.impulse.map(q) })),
  translation: move.translation.map(q),
  hits: move.hits.length,
  velocity: getLinearVelocity(world, block).map(q)
}));
```
**Out[1]=**
```text
{"pushes":[{"body":true,"collider":true,"point":[1.4,0],"impulse":[7,0]}],"translation":[0.89,0],"hits":1,"velocity":[3.5,0]}
```

An unobstructed move produces no pushes, and the same reach against a static blocker produces none either: only dynamic obstacles enter the batch.

**In[2]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const opts = { mass: 1, dt: 0.02, skin: 0.01 };
const open = createWorld({ dims: 2, gravity: [0, 0] });
const free = moveCharacterAndPush(open, ball, [0, 0], [1, 0], opts);
const walled = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(walled, { type: 'static' });
addCollider(walled, wall, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, offset: [1.6, 0] });
const blocked = moveCharacterAndPush(walled, ball, [0, 0], [1, 0], opts);
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ free: [free.pushes.length, free.translation.map(q)], wall: [blocked.pushes.length, blocked.translation.map(q)] }));
```
**Out[2]=**
```text
{"free":[0,[1,0]],"wall":[0,[0.89,0]]}
```

### Scope

In 3-D the same solve transfers `reduced = 1 / (1/2 + 1/4)` of a 10.5 m/s closing rate as a 14 kg·m/s impulse; applied at the face centre on the axis of motion it spins nothing.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 4, inertia: [1, 1, 1], position: [1.6, 0, 0] });
addCollider(world, block, { shape: { type: 'box', halfExtents: [0.2, 1, 1] }, density: 1, contributesMass: false });
const ball = { type: 'sphere', radius: 0.5 };
const move = moveCharacterAndPush(world, ball, [0, 0, 0], [1.1, 0, 0], { mass: 2, dt: 0.02, skin: 0.01 });
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({
  impulse: move.pushes[0].impulse.map(q),
  point: move.pushes[0].point.map(q),
  velocity: getLinearVelocity(world, block).map(q),
  spin: getAngularVelocity(world, block).map(q)
}));
```
**Out[3]=**
```text
{"impulse":[14,0,0],"point":[1.4,0,0],"velocity":[3.5,0,0],"spin":[0,0,0]}
```

A sensor collider sitting directly in the swept path neither stops the character nor receives a push, while the solid blocker behind it does.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const sensor = addBody(world, { type: 'dynamic', mass: 1, position: [1.2, 0] });
addCollider(world, sensor, { shape: { type: 'circle', radius: 0.5 }, density: 1, sensor: true, contributesMass: false });
const block = addBody(world, { type: 'dynamic', mass: 2, position: [2.1, 0] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const ball = { type: 'circle', radius: 0.5 };
const move = moveCharacterAndPush(world, ball, [0, 0], [1.6, 0], { mass: 1, dt: 0.02, skin: 0.01 });
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({
  pushes: move.pushes.map((p) => (p.body === block ? 'block' : 'other')),
  sensor: getLinearVelocity(world, sensor).map(q),
  block: getLinearVelocity(world, block).map(q)
}));
```
**Out[4]=**
```text
{"pushes":["block"],"sensor":[0,0],"block":[3.5,0]}
```

### Properties and Relations

The move fields equal the plain `moveCharacter` proposal; the world changes only when the push commits, and only in velocities.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const ball = { type: 'circle', radius: 0.5 };
const opts = { mass: 1, dt: 0.02, skin: 0.01 };
const proposal = moveCharacter(world, ball, [0, 0], [1.1, 0], opts);
const before = getLinearVelocity(world, block).map((x) => Math.round(x * 1e6) / 1e6);
const move = moveCharacterAndPush(world, ball, [0, 0], [1.1, 0], opts);
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({
  sameTranslation: move.translation.every((x, i) => x === proposal.translation[i]),
  sameHits: move.hits.length === proposal.hits.length,
  before,
  after: getLinearVelocity(world, block).map(q),
  stays: getPosition(world, block).map(q)
}));
```
**Out[5]=**
```text
{"sameTranslation":true,"sameHits":true,"before":[0,0],"after":[3.5,0],"stays":[1.6,0]}
```

The impulse magnitude follows the reduced-mass law `1 / (1/mass + 1/bodyMass)`: at a 10.5 m/s closing rate against the same 2 kg box, heavier characters hand over 7, 12.6 and 17.5 kg·m/s.

**In[6]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const q = (x) => Math.round(x * 1e6) / 1e6;
const impulses = [];
for (const mass of [1, 3, 10]) {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
  addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
  const move = moveCharacterAndPush(world, ball, [0, 0], [1.1, 0], { mass, dt: 0.02, skin: 0.01 });
  impulses.push(q(move.pushes[0].impulse[0]));
}
console.log(JSON.stringify(impulses));
```
**Out[6]=**
```text
[7,12.6,17.5]
```

The commit wakes a sleeping pushed body exactly once, and a later unobstructed call publishes no events.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
sleepBody(world, block);
drainEvents(world);
const ball = { type: 'circle', radius: 0.5 };
const opts = { mass: 1, dt: 0.02, skin: 0.01 };
moveCharacterAndPush(world, ball, [0, 0], [1.1, 0], opts);
const wake = drainEvents(world).map((e) => e.type);
moveCharacterAndPush(world, ball, [0, 0], [-2, 0], opts);
const freeMove = drainEvents(world).map((e) => e.type);
console.log(JSON.stringify({ wake, freeMove }));
```
**Out[7]=**
```text
{"wake":["wake"],"freeMove":[]}
```

### Possible Issues

Non-positive or non-finite `mass`, a non-positive or non-finite `dt` (`1/dt` must stay finite), and a negative `pushPrediction` throw before any query; translation-only motion is enforced.

**In[8]:=**
```ts
const ball = { type: 'circle', radius: 0.5 };
const world = createWorld({ dims: 2 });
const base = { dt: 0.02, mass: 1 };
for (const patch of [{ mass: 0 }, { mass: -1 }, { mass: NaN }, { dt: 0 }, { dt: Number.MIN_VALUE }, { pushPrediction: -1 }]) {
  try {
    moveCharacterAndPush(world, ball, [0, 0], [1, 0], { ...base, ...patch });
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
try {
  moveCharacterAndPush(world, ball, [0, 0], [1, 0], { ...base, trajectory: [] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: invalid character push parameters
RangeError: invalid character push parameters
RangeError: invalid character push parameters
RangeError: invalid character push parameters
RangeError: invalid character push parameters
RangeError: invalid character push parameters
TypeError: character pushes require a translation
```

An overflowing staged solve throws and publishes nothing: velocities, sleep state and checksum all survive the failed call untouched.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const block = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
addCollider(world, block, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const heavy = addBody(world, { type: 'dynamic', mass: 200, inertia: [3], position: [1.6, 0] });
addCollider(world, heavy, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const ball = { type: 'circle', radius: 0.5 };
const before = checksum(world);
let threw = false;
try {
  moveCharacterAndPush(world, ball, [0, 0], [1.1, 0], { mass: 200, dt: 1e-307, skin: 0.01 });
} catch {
  threw = true;
}
console.log('threw: ' + threw);
console.log('unchanged: ' + (checksum(world) === before));
```
**Out[9]=**
```text
threw: true
unchanged: true
```

A neighbour inside the push margin but beside the path is skipped: its contact normal is orthogonal to the transfer, so the closing speed is zero and no impulse is built for it.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wallBody = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [1.6, 0] });
addCollider(world, wallBody, { shape: { type: 'rectangle', halfExtents: [0.2, 1] }, density: 1, contributesMass: false });
const side = addBody(world, { type: 'dynamic', mass: 2, inertia: [3], position: [0.89, 1.02] });
addCollider(world, side, { shape: { type: 'circle', radius: 0.5 }, density: 1, contributesMass: false });
const ball = { type: 'circle', radius: 0.5 };
const move = moveCharacterAndPush(world, ball, [0, 0], [1.1, 0], { mass: 1, dt: 0.02, skin: 0.01 });
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({
  pushes: move.pushes.map((p) => (p.body === side ? 'side' : 'wall')),
  side: getLinearVelocity(world, side).map(q),
  wall: getLinearVelocity(world, wallBody).map(q)
}));
```
**Out[10]=**
```text
{"pushes":["wall"],"side":[0,0],"wall":[3.5,0]}
```

## See Also

See [`moveCharacter`](moveCharacter.md) for the mutation-free proposal these pushes ride on, [`solveCharacterCollisionImpulses`](solveCharacterCollisionImpulses.md) for the equal-recoil solve of an already-committed move, [`characterContactPatches`](characterContactPatches.md) for the contact manifolds each batch reads, and [`applyImpulse`](applyImpulse.md) for the staged impulse application.

[`moveCharacter`](moveCharacter.md) · [`solveCharacterCollisionImpulses`](solveCharacterCollisionImpulses.md) · [`characterContactPatches`](../collision/characterContactPatches.md) · [`applyImpulse`](applyImpulse.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/controller.ts#L356`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/controller.ts#L356)

<!-- END GENERATED -->
