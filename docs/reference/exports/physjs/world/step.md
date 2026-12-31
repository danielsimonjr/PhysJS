[PhysJS Reference](../../index.md) / [World](index.md) / step

# step

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/step.ts:94`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/step.ts#L94)

**Usage**

```ts
step(world, dt, hooks?)
```

`step(world, dt, hooks?)` advances the world by one time step of `dt` seconds: the integrator's velocity phase applies gravity, loads and damping, the contact solver corrects the velocities, the position phase moves the bodies, resting bodies fall asleep, and the one-step force and torque accumulators reset; the result depends only on the world state and `dt`.

## Import

```ts
import { step } from '@danielsimonjr/physjs';
```

## Details

- The pipeline per call: (1) the velocity phase of the world's integrator for every awake body whose type row has `integrates: true`; (2) contact detection at the solver margin `contactMargin` (default 0.02 m), waking sleepers touched by moving bodies and queueing `contactBegin` / `contactEnd`; (3) the constraint solver - PGS contact rows with friction, restitution and warm start plus joint rows, with spring joints acting as loads before the velocity phase; (4) the position phase, and in a 2-D world every body re-projects onto the plane z = 0; (5) sleep timers, then the force and torque accumulators reset to zero.
- `dt` is in seconds and must pass the catalog `positive` rule - a finite number > 0. The check runs before any work, so a `step` call that throws leaves the world state and `world.time` untouched and throws `RangeError: dt must be a finite number > 0; got <dt>`.
- On a committed step `world.time += dt` and `world.steps += 1`, the same for an empty scene.
- The body types share one pipeline: `dynamic` bodies integrate under gravity, loads and damping; `kinematic-velocity` bodies integrate from their stored velocities with no external loads; `static` and `kinematic-position` bodies never enter the integration phases, and a `kinematic-position` body follows the pose queued by `setKinematicOriginTarget` / `setKinematicTarget`, which `step` applies and then clears.
- Sleeping: with the `sleeping` solver option on (default), a dynamic body whose speeds stay under `sleepLinearSpeed` and `sleepAngularSpeed` (0.05 m/s and 0.05 rad/s) for `sleepTime` (0.5 s) is put to sleep - its velocities zero, integration and solver work skip it, and a `sleep` event queues. A load added through `applyForce` or a setter wakes it, and in a step an awake moving body touching it wakes it (`wake` event). With `solver: { sleeping: false }` sleep timers never advance and no `sleep` event queues.
- One-step loads: the accumulators written by `applyForce`, `applyTorque` and `applyForceAtPoint` act through the velocity phase of exactly one step - the load reads as acceleration `force / mass` - and the columns reset at the end of the same step, so the next step sees none of them. A load added to a sleeping body wakes it and then acts.
- `hooks` (all optional, one per call): `maxLinearSpeed` caps every awake integrating body's linear speed, in m/s, after the solve and before the positions advance; `filter` excludes a detected pair from both the events and the solving; `preSolve` suppresses the response only (`false`) or overrides the combined contact coefficients for the step; `postSolve` is called once per solved contact point after the commit; `profile` is called once after the commit, also for an empty scene, with a `StepProfile` whose count fields (candidatePairs, manifolds, recycledManifolds, solvedPoints, persistedPoints, islands, rows, jobs, collisionJobs) are deterministic and whose `*Ms` fields are wall-clock milliseconds.
- Advanced entries run engine-level paths through the same call: `contactResponse` (ordered / spatial frames and Box-style relaxation), `nscContact` (non-smooth 3-D contacts) and `jointResponse` (per-joint frequency tuning). When a frame has substeps, island substeps, shaft engines, gearboxes or thermal converters hold state, `step` solves on a private copy (`structuredClone`) and publishes the whole result at the end, so callbacks read a consistent world and a failed actuator cannot corrupt the committed state.
- The call returns `undefined`. Alternative steppers - `createWasmStepper`, the parallel stepper, `stepContinuous` - queue the same events and drive the same world stores; each is a separate symbol over this pipeline.

### TypeScript signatures

```ts
function step(world: World, dt: number, hooks?: StepHooks): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, applyForce, createWorld, drainEvents, getLinearVelocity, getPosition, isSleeping, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Free fall in one step: gravity -10 m/s^2 for 0.1 s leaves the velocity at -1 m/s and the position 0.05 m lower by the symplectic update. Arrays round to 1e-9.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.1);
const r = (v) => v.map((x) => Number(x.toFixed(9)));
console.log(JSON.stringify([r(getLinearVelocity(world, body)), r(getPosition(world, body)), world.time, world.steps]));
```
**Out[1]=**
```text
[[0,-1,0],[0,-0.1,0],0.1,1]
```

A load acts for exactly one step: 1 N on a 1 kg body gives 0.1 m/s in the first 0.1 s step, and the reset accumulator leaves the velocity constant after the second step. Arrays round to 1e-9.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
applyForce(world, body, [1, 0]);
step(world, 0.1);
const first = getLinearVelocity(world, body);
step(world, 0.1);
const again = getLinearVelocity(world, body);
console.log(JSON.stringify({ first, again, clocks: [world.time, world.steps] }));
```
**Out[2]=**
```text
{"first":[0.1,0],"again":[0.1,0],"clocks":[0.2,2]}
```

### Scope

The 2-D world is the same engine on the plane: identical gravity and step produce the identical velocity and position, only the vector shapes differ. Arrays round to 1e-9.

**In[3]:=**
```ts
const world2 = createWorld({ dims: 2, gravity: [0, -10] });
const body2 = addBody(world2, { type: 'dynamic', mass: 1 });
const world3 = createWorld({ dims: 3, gravity: [0, -10, 0] });
const body3 = addBody(world3, { type: 'dynamic', mass: 1 });
for (let i = 0; i < 3; i++) {
  step(world2, 0.1);
  step(world3, 0.1);
}
const r = (v) => v.map((x) => Number(x.toFixed(9)));
console.log(JSON.stringify([r(getLinearVelocity(world2, body2)), r(getPosition(world2, body2)), r(getLinearVelocity(world3, body3)), r(getPosition(world3, body3))]));
```
**Out[3]=**
```text
[[0,-3],[0,-0.6],[0,-3,0],[0,-0.6,0]]
```

`maxLinearSpeed` caps only the bodies above the cap, after the solve and before the positions advance; the slow body keeps its velocity. Arrays round to 1e-9.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const fast = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [3, 4] });
const slow = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [1, 0] });
step(world, 0.01, { maxLinearSpeed: 2.5 });
const r = (v) => v.map((x) => Number(x.toFixed(9)));
console.log(JSON.stringify([r(getLinearVelocity(world, fast)), r(getLinearVelocity(world, slow))]));
```
**Out[4]=**
```text
[[1.5,2],[1,0]]
```

### Properties and Relations

The solver result feeds the event queue: two circles closing at 4 m/s queue `contactBegin` on the first `step`, an overlap that persists queues nothing on the second.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const support = addBody(world, { type: 'static' });
addCollider(world, support, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.95] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const first = drainEvents(world).map((e) => e.type);
step(world, 0.01);
const again = drainEvents(world).length;
console.log(JSON.stringify([first, again]));
```
**Out[5]=**
```text
[["contactBegin"],0]
```

The `filter` hook excludes a detected pair from the events and the solve: the overlapping body never gets a contact impulse and falls straight through the static support. Arrays round to 1e-9.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const support = addBody(world, { type: 'static' });
addCollider(world, support, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const body = addBody(world, { type: 'dynamic', position: [0, 0.95] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.1, { filter: () => false });
const r = (v) => v.map((x) => Number(x.toFixed(9)));
console.log(JSON.stringify([drainEvents(world).length, r(getLinearVelocity(world, body))]));
```
**Out[6]=**
```text
[0,[0,-1]]
```

Waking on touch: a body asleep after two still steps is woken by the step in which an awake moving body spawns touching it.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', position: [-0.5, 0] });
addCollider(world, a, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.25);
step(world, 0.25);
const wasAsleep = isSleeping(world, a);
const b = addBody(world, { type: 'dynamic', position: [0.4, 0], linearVelocity: [2, 0] });
addCollider(world, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
const woke = drainEvents(world).some((e) => e.type === 'wake' && e.body === a);
console.log(JSON.stringify([wasAsleep, isSleeping(world, a), woke]));
```
**Out[7]=**
```text
[true,false,true]
```

`postSolve` reports once per solved point and `profile` once per step after the commit; the two counts match, a single touching pair is one manifold, and the plain path runs no substep jobs.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', position: [-0.45, 0], linearVelocity: [2, 0] });
addCollider(world, a, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 0 });
const b = addBody(world, { type: 'dynamic', position: [0.45, 0], linearVelocity: [-2, 0] });
addCollider(world, b, { shape: { type: 'circle', radius: 0.5 }, density: 1, friction: 0 });
let solved = 0;
let report;
step(world, 0.01, {
  postSolve: () => {
    solved += 1;
  },
  profile: (p) => {
    report = p;
  },
});
console.log(JSON.stringify([solved === report.solvedPoints, report.manifolds === 1, report.solvedPoints > 0, report.islands >= 1, report.jobs === 0, report.collisionJobs === 0, report.collisionMs >= 0]));
```
**Out[8]=**
```text
[true,true,true,true,true,true,true]
```

### Possible Issues

`dt` must be a finite number > 0; the check runs before any work, so `world.time` stays at 0 after the failed calls.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
for (const dt of [0, NaN, -0.5, Infinity]) {
  try {
    step(world, dt);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
console.log(world.time);
```
**Out[9]=**
```text
RangeError: dt must be a finite number > 0; got 0
RangeError: dt must be a finite number > 0; got NaN
RangeError: dt must be a finite number > 0; got -0.5
RangeError: dt must be a finite number > 0; got Infinity
0
```

With `solver: { sleeping: false }` a still body never sleeps and queues no `sleep` event, however long it rests.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0], solver: { sleeping: false } });
const body = addBody(world, { type: 'dynamic', mass: 1 });
step(world, 0.25);
step(world, 0.25);
console.log(JSON.stringify([isSleeping(world, body), drainEvents(world).filter((e) => e.type === 'sleep').length]));
```
**Out[10]=**
```text
[false,0]
```

## See Also

One-step loads enter the accumulators through [`applyForce`](applyForce.md) and [`applyTorque`](applyTorque.md); bodies join the world through [`addBody`](addBody.md) and [`addCollider`](addCollider.md); events drain through [`drainEvents`](drainEvents.md); kinematic poses queue through [`setKinematicTarget`](setKinematicTarget.md).

[`addBody`](addBody.md) · [`addCollider`](addCollider.md) · [`applyForce`](../dynamics/applyForce.md) · [`applyTorque`](../dynamics/applyTorque.md) · [`drainEvents`](drainEvents.md) · [`setKinematicTarget`](setKinematicTarget.md) · [`createWasmStepper`](../webassembly/createWasmStepper.md) · [`stepContinuous`](stepContinuous.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/step.ts#L94`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/step.ts#L94)

<!-- END GENERATED -->
