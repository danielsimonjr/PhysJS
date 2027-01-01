[PhysJS Reference](../../index.md) / [World](index.md) / step

# step

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/step.ts:101`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/step.ts#L101)

**Usage**

```ts
step(world, dt, hooks?)
```

`step(world, dt, hooks?)` advances `world` by one time step of `dt` seconds. It changes the world in place and returns nothing.

## Import

```ts
import { step } from '@danielsimonjr/physjs';
```

## Details

- `dt` must be finite and more than 0. Any other value throws a `RangeError`.
- The step finds the contacts at the current poses. Then, with the default integrator, it applies gravity, loads and damping to the velocities, solves the contacts and the joints, and moves the bodies with the solved velocities.
- The default integrator is semi-implicit Euler: `v = (v + a dt) / (1 + c dt)`, and then `x = x + v dt`. `c` is the damping coefficient in 1/s.
- Dynamic bodies respond to gravity, loads and contacts. A `kinematic-velocity` body moves with its own velocity. A `kinematic-position` body moves only to its pending target. A static body does not move.
- Sleeping bodies and disabled bodies do not move. With the default options, a dynamic body with speeds of 0.05 m/s and 0.05 rad/s or less for 0.5 s falls asleep.
- Forces and torques from `applyForce` and `applyTorque` act for this step only. The step sets their sums to 0 at the end. A disabled body keeps its sums.
- Contact, sensor, sleep and wake events go to the queue of the world. Read them with `drainEvents`.
- `hooks` can remove a pair (`filter`), change or suppress its response (`preSolve`), read solved points (`postSolve`), read timings (`profile`) or limit the linear speed in m/s (`maxLinearSpeed`).
- `world.time` increases by `dt` and `world.steps` increases by 1.
- The step does not sweep the shapes between two poses. Use `stepContinuous` for fast bodies.

### TypeScript signatures

```ts
function step(world: World, dt: number, hooks?: StepHooks): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, checksum, createWorld, drainEvents, getLinearVelocity, getPosition, step, stepContinuous } from '@danielsimonjr/physjs';
```

### Basic Examples

One step of 0.1 s with a gravity of 10 m/s^2: the velocity is -1 m/s and the position is -0.1 m.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.1);
const state = { v: getLinearVelocity(world, body)[1], y: getPosition(world, body)[1] };
assert.ok(Math.abs(state.v + 1) < 1e-12 && Math.abs(state.y + 0.1) < 1e-12);
assert.equal(world.steps, 1);
console.log(state);
```
**Out[1]=**
```text
{"v":-1,"y":-0.1}
```

### Scope

A ball falls on a floor and comes to rest. Its centre is then at about its radius, 0.5 m, with a tolerance of 0.01 m.

**In[2]:=**
```ts
const world = createWorld({ dims: 3 });
const floor = addBody(world, { type: 'static', position: [0, -1, 0] });
addCollider(world, floor, { shape: { type: 'box', halfExtents: [5, 1, 5] }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [0, 1, 0] });
addCollider(world, ball, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
for (let i = 0; i < 120; i++) step(world, 1 / 60);
const y = getPosition(world, ball)[1];
assert.ok(Math.abs(y - 0.5) < 0.01);
console.log(y.toFixed(1));
```
**Out[2]=**
```text
0.5
```

The `maxLinearSpeed` hook limits the solved speed. A body at 30 m/s moves only 5 m in 1 s with a limit of 5 m/s.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [30, 0] });
step(world, 1, { maxLinearSpeed: 5 });
const x = getPosition(world, body)[0];
assert.ok(Math.abs(x - 5) < 1e-12);
console.log(x.toFixed(3));
```
**Out[3]=**
```text
5.000
```

### Properties and Relations

Semi-implicit Euler moves a falling body ahead of the exact path by `g t dt / 2`. After 10 steps of 0.1 s the position is -5.5 m, and the exact value is -5 m.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
for (let i = 0; i < 10; i++) step(world, 0.1);
const y = getPosition(world, body)[1];
const exact = (-10 * 1 ** 2) / 2;
assert.ok(Math.abs(y + 5.5) < 1e-9);
assert.equal(exact, -5);
console.log(y.toFixed(3), exact.toFixed(3));
```
**Out[4]=**
```text
-5.500 -5.000
```

The result depends only on the state and on `dt`. A clone that gets the same step has the same checksum.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
for (const x of [0, 0.4]) {
  const body = addBody(world, { type: 'dynamic', position: [x, x] });
  addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
}
const clone = structuredClone(world);
step(world, 1 / 60);
step(clone, 1 / 60);
const equal = checksum(world) === checksum(clone);
assert.equal(equal, true);
console.log(equal);
```
**Out[5]=**
```text
true
```

### Possible Issues

The step does not sweep the shapes. A small ball at 200 m/s goes through a wall that is 0.2 m thick, and `stepContinuous` stops it at the wall.

**In[6]:=**
```ts
const shoot = (advance) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const wall = addBody(world, { type: 'static' });
  addCollider(world, wall, { shape: { type: 'rectangle', halfExtents: [0.1, 5] }, density: 1 });
  const ball = addBody(world, { type: 'dynamic', position: [-1, 0], linearVelocity: [200, 0] });
  addCollider(world, ball, { shape: { type: 'circle', radius: 0.1 }, density: 1 });
  advance(world, 1 / 60);
  return getPosition(world, ball)[0];
};
const through = shoot(step) > 0.1;
const stopped = shoot(stepContinuous) < 0;
assert.deepEqual([through, stopped], [true, true]);
console.log({ through, stopped });
```
**Out[6]=**
```text
{"through":true,"stopped":true}
```

Contacts are found before the motion. A ball that reaches the wall in one step queues `contactBegin` in the next step, so the event counts are 0 and 1.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const wall = addBody(world, { type: 'static' });
addCollider(world, wall, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const ball = addBody(world, { type: 'dynamic', position: [2, 0], linearVelocity: [-1.1, 0] });
addCollider(world, ball, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const counts = [1, 1].map((dt) => {
  step(world, dt);
  return drainEvents(world).filter((e) => e.type === 'contactBegin').length;
});
assert.deepEqual(counts, [0, 1]);
console.log(counts);
```
**Out[7]=**
```text
[0,1]
```

A `dt` of 0 is not a pause. It throws a `RangeError`, and the step count stays 0.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
let message = '';
try {
  step(world, 0);
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: dt must be a finite number > 0; got 0');
assert.equal(world.steps, 0);
console.log(message);
```
**Out[8]=**
```text
RangeError: dt must be a finite number > 0; got 0
```

## See Also

See [`stepContinuous`](stepContinuous.md) for fast bodies, [`stepWithReports`](stepWithReports.md) for the moves and contacts of one step, [`createWorld`](createWorld.md) for the integrator and the solver options, [`drainEvents`](drainEvents.md), [`applyForce`](../dynamics/applyForce.md), and [`snapshot`](snapshot.md).

[`stepContinuous`](stepContinuous.md) · [`stepWithReports`](stepWithReports.md) · [`createWorld`](createWorld.md) · [`drainEvents`](drainEvents.md) · [`applyForce`](../dynamics/applyForce.md) · [`snapshot`](snapshot.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/step.ts#L101`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/world/step.ts#L101)

<!-- END GENERATED -->
