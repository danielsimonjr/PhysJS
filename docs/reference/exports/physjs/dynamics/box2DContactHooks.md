[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box2DContactHooks

# box2DContactHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:57`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/box-planar.ts#L57)

**Usage**

```ts
box2DContactHooks(world, options?)
```

`box2DContactHooks(world, options?)` builds the step hooks that give a 2-D world the Box2D contact schedule: one ordered compression sweep for contacts and the supported joint families, integration, then ordered relaxation.

## Import

```ts
import { box2DContactHooks } from '@danielsimonjr/physjs';
```

## Details

- Returns a `StepHooks` object holding the validated `contactResponse` plus internal contact-allocation bookkeeping. Pass it straight to `step`: `step(world, dt, box2DContactHooks(world, { substeps: 4 }))`.
- `Box2DContactOptions` accepts every contact-response knob except `frictionAfterMotion`, plus `substeps`: a positive safe integer of solves per detection interval. Defaults: `hertz` 30 Hz (normal spring frequency), `dampingRatio` 10 (dimensionless ratio), `maxSpeed` 3 (m/s overlap recovery cap), `restitutionIterations` 2, `propagate` false, `substeps` 1. `frictionAfterMotion` is forced to `true`, because sequential tangent friction solved after motion is the premise of the Box2D model.
- The response records the substep count through an internal symbol, so `JSON.stringify(hooks.contactResponse)` shows only the plain fields and reads the same for `substeps` 1 and 4.
- Joint recovery keeps each joint's own tuning; the solver default is 60 Hz and damping ratio 2 unless a `jointResponse` map is supplied alongside the hooks.
- `substeps` > 1 splits the contact interval into substeps of `dt / substeps`. Each solved contact reports its substep interval as `substep: { offset, dt }` in seconds, and a joint that reaches a threshold reports the first qualifying substep, one-based, in the `substep` field of its event. With `substeps` 1 the frame matches the default single-interval step exactly, and events carry no `substep` field.
- Validation runs at construction and again inside every `step`. Throws `RangeError: invalid contact response` for a negative or non-finite `hertz`, `dampingRatio` or `maxSpeed`, `restitutionIterations` outside 0-63, or a non-boolean `propagate`; `RangeError: invalid Box2D substep count` when `substeps` is not a safe integer of at least 1; `RangeError: Box2D contact ordering needs a 2D sequential friction solver` when `world.dims` is not 2 or the solver `frictionModel` is `'cone'`; `RangeError: Box2D contact ordering requires one common sweep and step size` when any body requests extra `additionalPgsIterations` or `additionalSolverIterations`; `RangeError: Box2D contact ordering does not support shaft couplings` when planetaries, clutches, torque converters, shaft engines or shaft gearboxes exist; and `RangeError: unsupported joint for Box2D contact ordering: <type>` for any other joint type or a mimic joint. The world is untouched when a check fails.
- Supported joint families are `fixed`, `revolute`, `distance`, `prismatic`, `wheel`, `motor`, `mover`, `pogo`, `filter` and `spring`.
- Construction runs no physics and writes nothing into the world; the schedule takes effect when the returned hooks reach a step.
- The spatial counterpart is `box3DContactHooks`: it requires a 3-D world and adds hull and terrain contact patches, so the two functions gate on opposite dimensions. Contacts solved through these hooks do not emit joint events; use `box2DJointEvents` for per-joint loads.

### TypeScript signatures

```ts
function box2DContactHooks(world: World, options?: Box2DContactOptions): StepHooks
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, addJoint, box2DContactHooks, box2DJointEvents, box3DContactHooks, checksum, createWorld, setBodySolverOptions, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Defaults: the response carries the plain tuning fields, with friction solved after motion.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const { contactResponse: r } = box2DContactHooks(world);
console.log(JSON.stringify({ hertz: r.hertz, dampingRatio: r.dampingRatio, maxSpeed: r.maxSpeed, restitutionIterations: r.restitutionIterations, propagate: r.propagate, frictionAfterMotion: r.frictionAfterMotion }));
```
**Out[1]=**
```text
{"hertz":30,"dampingRatio":10,"maxSpeed":3,"restitutionIterations":2,"propagate":false,"frictionAfterMotion":true}
```

Run a 0.01 s contact interval as four substeps and read back each substep's offset.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const box = addBody(world, { type: 'dynamic', mass: 1, position: [0.5, 0] });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addCollider(world, box, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const offsets = [];
const hooks = { ...box2DContactHooks(world, { substeps: 4 }), postSolve(s) { offsets.push(s.substep.offset); } };
step(world, 0.01, hooks);
console.log(JSON.stringify(offsets));
```
**Out[2]=**
```text
[0,0.0025,0.005,0.0075]
```

### Scope

Gate on world dimension, friction model and option ranges; each failure is a RangeError at construction.

**In[3]:=**
```ts
const read = (attempt) => { try { attempt(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
console.log(read(() => box2DContactHooks(createWorld({ dims: 2, gravity: [0, 0] }))));
console.log(read(() => box2DContactHooks(createWorld({ dims: 3, gravity: [0, 0, 0] }))));
console.log(read(() => box2DContactHooks(createWorld({ dims: 2, gravity: [0, 0], solver: { frictionModel: 'cone' } }))));
const world = createWorld({ dims: 2, gravity: [0, 0] });
console.log(read(() => box2DContactHooks(world, { hertz: -1 })));
console.log(read(() => box2DContactHooks(world, { substeps: 0 })));
```
**Out[3]=**
```text
ok
RangeError: Box2D contact ordering needs a 2D sequential friction solver
RangeError: Box2D contact ordering needs a 2D sequential friction solver
RangeError: invalid contact response
RangeError: invalid Box2D substep count
```

A plain step leaves no Box2D graph state; a stepped hooks object leaves a state aligned to the step count and one colour per contact pair.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const box = addBody(world, { type: 'dynamic', mass: 1, position: [0.5, 0] });
addCollider(world, ground, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addCollider(world, box, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
step(world, 0.01);
console.log(String(world.solver.box2D));
step(world, 0.01, box2DContactHooks(world));
console.log(JSON.stringify([world.solver.box2D.step, world.solver.box2D.colors.size, world.steps]));
```
**Out[4]=**
```text
undefined
[2,1,2]
```

### Properties and Relations

The default single interval and substeps 1 step the same scene to the same checksum.

**In[5]:=**
```ts
const setup = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const a = addBody(world, { type: 'dynamic', mass: 1 });
  const b = addBody(world, { type: 'dynamic', mass: 1, position: [0.9, 0], linearVelocity: [-2, 0.5] });
  addCollider(world, a, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  addCollider(world, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
  return world;
};
const one = setup();
const two = setup();
step(one, 0.01, box2DContactHooks(one));
step(two, 0.01, box2DContactHooks(two, { substeps: 1 }));
console.log(String(checksum(one) === checksum(two)));
```
**Out[5]=**
```text
true
```

The spatial counterpart gates on opposite dimensions.

**In[6]:=**
```ts
const flat = createWorld({ dims: 2, gravity: [0, 0] });
const solid = createWorld({ dims: 3, gravity: [0, 0, 0] });
const read = (attempt) => { try { attempt(); return 'ok'; } catch (e) { return e.name + ': ' + e.message; } };
console.log(read(() => box2DContactHooks(flat)));
console.log(read(() => box3DContactHooks(solid)));
console.log(read(() => box3DContactHooks(flat)));
console.log(read(() => box2DContactHooks(solid)));
```
**Out[6]=**
```text
ok
ok
RangeError: expected a 3D sequential contact solver
RangeError: Box2D contact ordering needs a 2D sequential friction solver
```

Joint events report the first qualifying substep under multi-substep hooks, and no substep for a single interval.

**In[7]:=**
```ts
const build = () => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const a = addBody(world, { type: 'static' });
  const b = addBody(world, { type: 'dynamic', mass: 1, position: [1, 0] });
  const joint = addJoint(world, { type: 'distance', bodyA: a, bodyB: b, anchorA: [0, 0], anchorB: [1, 0], restLength: 1 });
  return { world, joint };
};
const one = build();
const four = build();
step(one.world, 0.01, box2DContactHooks(one.world));
step(four.world, 0.01, box2DContactHooks(four.world, { substeps: 4 }));
for (const run of [one, four]) {
  const events = box2DJointEvents(run.world, new Map([[run.joint, { forceThreshold: 0 }]]));
  console.log(JSON.stringify(events.map((e) => e.step + ':' + e.substep)));
}
```
**Out[7]=**
```text
["1:undefined"]
["1:1"]
```

### Possible Issues

Validation repeats inside step: a rope joint added after the hooks were built fails at the next step, not at construction.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [2, 0] });
addCollider(world, a, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
addCollider(world, b, { shape: { type: 'circle', radius: 0.5 }, density: 1 });
const hooks = box2DContactHooks(world);
addJoint(world, { type: 'rope', bodyA: a, bodyB: b, anchorA: [0, 0], anchorB: [2, 0], maxLength: 3 });
try {
  step(world, 0.01, hooks);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
console.log(String(world.steps));
```
**Out[8]=**
```text
RangeError: unsupported joint for Box2D contact ordering: rope
0
```

A per-body extra sweep request breaks the one common sweep the schedule needs.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setBodySolverOptions(world, body, { additionalPgsIterations: 2 });
try {
  box2DContactHooks(world);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[9]=**
```text
RangeError: Box2D contact ordering requires one common sweep and step size
```

## See Also

See [`box3DContactHooks`](box3DContactHooks.md) for the spatial counterpart, [`box2DJointEvents`](box2DJointEvents.md) for substep-stamped joint loads, [`box3DJointEvents`](box3DJointEvents.md) for the 3-D reader, and [`step`](step.md) for how the hooks drive a step.

[`box3DContactHooks`](../box2d-compatibility/box3DContactHooks.md) · [`box2DJointEvents`](box2DJointEvents.md) · [`box3DJointEvents`](box3DJointEvents.md) · [`step`](../world/step.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L57`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/box-planar.ts#L57)

<!-- END GENERATED -->
