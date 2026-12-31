[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box2DJointEvents

# box2DJointEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/box-planar.ts#L131)

**Usage**

```ts
box2DJointEvents(world, thresholds?)
```

`box2DJointEvents(world, thresholds?)` reads, without consuming them, the per-joint joint loads sampled before relaxation in the most recent ordered Box2D step, one event per joint that crosses its inclusive force or torque threshold.

## Import

```ts
import { box2DJointEvents } from '@danielsimonjr/physjs';
```

## Details

- The return is an array of one event per reported joint, sorted ascending by joint handle. Each event carries `step` (the step index that produced it), `joint` (the handle), and the magnitudes `force` and `torque`.
- Units: `force` is in newtons (N), the norm of the linear impulse components accumulated along the joint rows divided by `dt`; `torque` is in newton metres (N m), the magnitude of the angular impulse about the z axis of the x-y plane divided by `dt`.
- The magnitudes are the compression loads sampled before the positional correction is removed (the biased impulses of the ordered pass), so an event torque can exceed the relaxed reaction that `getJointReaction` reads back.
- The function requires a 2-D world running the ordered Box2D graph of `box2DContactHooks(world)`. Without that graph — no ordered step yet, any step run with plain hooks, or `OrderedGraph.refresh` bookkeeping — the read returns `[]`. The graph itself needs a 2-D sequential friction solver, which `box2DContactHooks` checks at setup.
- `thresholds` is a `Map` from joint handle to `{ forceThreshold?, torqueThreshold? }`, inclusive comparisons in N and N m. An event qualifies when `force >= forceThreshold` or `torque >= torqueThreshold`. A joint absent from the map is never reported, so an empty `Map` reports nothing: pass `undefined` to see every solved joint.
- Events are read-only and non-consuming: repeated calls return the same list, and the report survives `snapshot` / `restore`. At most one event per joint is raised per recorded step, even when several substeps cross the thresholds; with more than one substep the event carries `substep`, the one-based pass index of the first qualifying pass, and with a single substep the field is absent.
- Checks run before the read. Throws `RangeError` `'Box2D joint events require a 2D world'` when `world.dims !== 2` and `RangeError` `'invalid Box2D joint event threshold'` when a threshold entry defines neither threshold, or defines a threshold that is not finite or is negative.
- Related: `box3DJointEvents` (the 3-D sibling over `world.solver.box3D`, with a native torque option), `Box2DJointThreshold` (the threshold shape) and `Box2DJointEvent` (the event shape), `getJointReaction` (the relaxed reaction vector readback), `step` with `box2DContactHooks` (the producer of the report).

### TypeScript signatures

```ts
function box2DJointEvents(world: World, thresholds?: ReadonlyMap<JointHandle, Box2DJointThreshold>): Box2DJointEvent[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addJoint, box2DContactHooks, box2DJointEvents, createWorld, restore, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A 1 kg body anchored by a fixed joint under gravity 10 m/s^2, and the ordered step samples a nonzero joint load at step 1.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
step(world, 0.01, box2DContactHooks(world));
const e0 = box2DJointEvents(world)[0];
console.log(Object.keys(e0).join(','));
console.log(e0.joint === j, e0.step === 1, e0.force > 0);
```
**Out[1]=**
```text
step,joint,force,torque
true true true
```

Thresholds gate the read inclusively in newtons: a 1 N threshold passes the load, a 100 N threshold does not.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
step(world, 0.01, box2DContactHooks(world));
console.log(box2DJointEvents(world, new Map([[j, { forceThreshold: 1 }]])).length);
console.log(box2DJointEvents(world, new Map([[j, { forceThreshold: 100 }]])).length);
```
**Out[2]=**
```text
1
0
```

### Scope

The read does not consume the reports; two calls return the same list.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
step(world, 0.01, box2DContactHooks(world));
const first = JSON.stringify(box2DJointEvents(world));
const second = JSON.stringify(box2DJointEvents(world));
console.log(first === second && first.length > 0);
```
**Out[3]=**
```text
true
```

The report survives snapshot and restore without stepping again.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
step(world, 0.01, box2DContactHooks(world));
const before = JSON.stringify(box2DJointEvents(world));
restore(world, snapshot(world));
const after = JSON.stringify(box2DJointEvents(world));
console.log(after === before && after.length > 0);
```
**Out[4]=**
```text
true
```

With substeps the step records one load per pass, and the event names the first qualifying pass, one-based.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
step(world, 0.01, box2DContactHooks(world, { substeps: 4 }));
const events = box2DJointEvents(world, new Map([[j, { forceThreshold: 0 }]]));
console.log(events.length, events[0].substep);
```
**Out[5]=**
```text
1 1
```

### Properties and Relations

The report lists every solved joint of the step, sorted ascending by joint handle.

**In[6]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const a = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
const j1 = addJoint(world, { type: 'fixed', bodyA: base, bodyB: a, anchorA: [0, -1] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [0, -2] });
const j2 = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, -2] });
step(world, 0.01, box2DContactHooks(world));
const events = box2DJointEvents(world);
console.log(events.length, events[0].joint === j1, events[1].joint === j2);
```
**Out[6]=**
```text
2 true true
```

The two thresholds match as an inclusive OR: a torque threshold of 0 accepts a joint whose torque magnitude is exactly zero.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
step(world, 0.01, box2DContactHooks(world));
console.log(box2DJointEvents(world, new Map([[j, { forceThreshold: 100 }]])).length);
console.log(box2DJointEvents(world, new Map([[j, { forceThreshold: 100, torqueThreshold: 0 }]])).length);
```
**Out[7]=**
```text
0
1
```

The report lives in the ordered solver graph; any step without ordered hooks clears it.

**In[8]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
step(world, 0.01, box2DContactHooks(world));
console.log(box2DJointEvents(world).length);
step(world, 0.01);
console.log(box2DJointEvents(world).length);
```
**Out[8]=**
```text
1
0
```

### Possible Issues

A 3-D world, an entry with no threshold, a non-finite threshold, and a negative threshold all throw before the read.

**In[9]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
const probe = (call) => {
  try {
    call();
    console.log('no throw');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
probe(() => box2DJointEvents(createWorld({ dims: 3 })));
probe(() => box2DJointEvents(world, new Map([[j, {}]])));
probe(() => box2DJointEvents(world, new Map([[j, { forceThreshold: NaN }]])));
probe(() => box2DJointEvents(world, new Map([[j, { torqueThreshold: -1 }]])));
```
**Out[9]=**
```text
RangeError: Box2D joint events require a 2D world
RangeError: invalid Box2D joint event threshold
RangeError: invalid Box2D joint event threshold
RangeError: invalid Box2D joint event threshold
```

A thresholds map reports only its own keys: an empty map reports nothing, and a key the world does not hold filters the joint out.

**In[10]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1] });
step(world, 0.01, box2DContactHooks(world));
console.log(box2DJointEvents(world).length);
console.log(box2DJointEvents(world, new Map()).length);
console.log(box2DJointEvents(world, new Map([[99999, { forceThreshold: 0 }]])).length);
```
**Out[10]=**
```text
1
0
0
```

## See Also

See [`box3DJointEvents`](box3DJointEvents.md) for the 3-D sibling over `world.solver.box3D`, [`getJointReaction`](getJointReaction.md) for the relaxed per-component reaction readback, [`step`](step.md) with [`box2DContactHooks`](box2DContactHooks.md) hooks as the producer of the report, and [`snapshot`](snapshot.md) / [`restore`](restore.md) for carrying the report across a save.

[`step`](../world/step.md) · [`createWorld`](../world/createWorld.md) · [`box2DContactHooks`](box2DContactHooks.md) · [`box3DJointEvents`](box3DJointEvents.md) · [`getJointReaction`](../joints/getJointReaction.md) · [`snapshot`](../world/snapshot.md) · [`restore`](../world/restore.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L131`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/box-planar.ts#L131)

<!-- END GENERATED -->
