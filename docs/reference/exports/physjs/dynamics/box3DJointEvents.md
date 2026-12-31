[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box3DJointEvents

# box3DJointEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:144`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/box-planar.ts#L144)

**Usage**

```ts
box3DJointEvents(world, thresholds?, options?)
```

`box3DJointEvents(world, thresholds?, options?)` reads, without consuming them, the per-joint compression loads sampled before relaxation in the most recent ordered Box3D step, one event per joint that crosses its inclusive force or torque threshold.

## Import

```ts
import { box3DJointEvents } from '@danielsimonjr/physjs';
```

## Details

- The return is an array with one event per reported joint, sorted ascending by joint handle. Each event carries `step` (the step index that produced it), `joint` (the handle), and the magnitudes `force` and `torque`.
- Units: `force` is in newtons (N), the norm of the linear impulse components accumulated along the joint rows over `dt` (a 3-D norm); `torque` is in newton metres (N m), the norm of the angular impulse over `dt` (also a 3-D norm, not the z component alone).
- The magnitudes are the compression loads sampled before the positional correction is removed (the biased impulses of the ordered pass), so an event can exceed the relaxed reaction that `getJointReaction` reads back.
- The function requires a 3-D world running the ordered Box3D graph of `step` with `box3DContactHooks(world, { orderedJoints: true })`. Without that graph (never ordered yet, or the last step ran unordered hooks) `world.solver.box3D` holds no report and the read returns `[]`; a plain step after an ordered one clears the report. With `substeps` greater than one the frame records one load per pass and the event names the first qualifying pass, one-based, as `substep`.
- `thresholds` is a `Map` from joint handle to `{ forceThreshold?, torqueThreshold? }`, inclusive comparisons in N and N m. An event qualifies when `force >= forceThreshold` or `torque >= torqueThreshold`. A joint absent from the map is never reported, so an empty `Map` reports nothing: pass `undefined` to see every solved joint.
- `options.nativeTorque` (default `false`) substitutes, when the step recorded them, the native Box3D magnitudes for the physical ones: the bearing magnitudes of hinge-style rows and the spherical stop magnitudes. When no native magnitude was recorded the physical torque is used. The option has no effect on applied impulses, warm starts or physical readback; it only changes the reported `torque` and therefore which thresholds qualify.
- Events are read-only and non-consuming: repeated calls return the same list, and the report survives `snapshot` / `restore`. The native convention raises at most one event per joint per recorded step, even when several substeps cross the thresholds.
- Removing a joint or disabling either of its bodies drops it out of the next ordered report.
- Checks run before the read, in order: throws `RangeError` `'Box3D joint events require a 3D world'` when `world.dims !== 3`; `RangeError` `'invalid Box3D joint event threshold'` when a threshold entry defines neither threshold, or defines a threshold that is not finite or is negative; and `TypeError` `'expected a boolean native torque setting'` when `nativeTorque` is set to a non-boolean value.
- Related: `box2DJointEvents` (the 2-D sibling over `world.solver.box2D`), `Box2DJointThreshold` (the threshold shape), `Box3DJointEvent` (the event shape), `getJointReaction` (the relaxed reaction vector readback), and `step` with `box3DContactHooks` (the producer of the report).

### TypeScript signatures

```ts
function box3DJointEvents(world: World, thresholds?: ReadonlyMap<JointHandle, Box3DJointThreshold>, options?: { nativeTorque?: boolean; }): Box3DJointEvent[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addJoint, box3DContactHooks, box3DJointEvents, createWorld, removeJoint, restore, snapshot, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A 1 kg body welded to static ground under gravity 10 m/s^2, and the ordered step samples a nonzero joint load at step 1.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
const e0 = box3DJointEvents(world)[0];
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
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
console.log(box3DJointEvents(world, new Map([[j, { forceThreshold: 1 }]])).length);
console.log(box3DJointEvents(world, new Map([[j, { forceThreshold: 100 }]])).length);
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
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
const first = JSON.stringify(box3DJointEvents(world));
const second = JSON.stringify(box3DJointEvents(world));
console.log(first.length > 0, first === second);
```
**Out[3]=**
```text
true true
```

The report survives snapshot and restore without stepping again.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
const before = JSON.stringify(box3DJointEvents(world));
restore(world, snapshot(world));
const after = JSON.stringify(box3DJointEvents(world));
console.log(before.length > 0, after === before);
```
**Out[4]=**
```text
true true
```

With substeps the step records one load per pass, and the event names the first qualifying pass, one-based.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true, substeps: 4 }));
const events = box3DJointEvents(world, new Map([[j, { forceThreshold: 0 }]]));
console.log(events.length, events[0].substep);
```
**Out[5]=**
```text
1 1
```

Removing the joint drops it out of the next ordered report.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
const hooks = box3DContactHooks(world, { orderedJoints: true });
step(world, 0.01, hooks);
console.log(box3DJointEvents(world, new Map([[j, { forceThreshold: 0 }]])).length);
removeJoint(world, j);
step(world, 0.01, hooks);
console.log(box3DJointEvents(world).length);
```
**Out[6]=**
```text
1
0
```

### Properties and Relations

The report lists every solved joint of the step, sorted ascending by joint handle.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const a = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const j1 = addJoint(world, { type: 'fixed', bodyA: base, bodyB: a, anchorA: [0, -1, 0] });
const b = addBody(world, { type: 'dynamic', mass: 1, position: [0, -2, 0] });
const j2 = addJoint(world, { type: 'fixed', bodyA: a, bodyB: b, anchorA: [0, -2, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
const events = box3DJointEvents(world);
console.log(events.length, events[0].joint === j1, events[1].joint === j2);
```
**Out[7]=**
```text
2 true true
```

The two thresholds match as an inclusive OR: a torque threshold of 0 accepts a joint whose torque magnitude is exactly zero.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
console.log(box3DJointEvents(world, new Map([[j, { forceThreshold: 100 }]])).length);
console.log(box3DJointEvents(world, new Map([[j, { forceThreshold: 100, torqueThreshold: 0 }]])).length);
```
**Out[8]=**
```text
0
1
```

Without `nativeTorque`, a welded pair whose step recorded no native magnitude reports the same list with and without the option.

**In[9]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
const physical = JSON.stringify(box3DJointEvents(world));
const native = JSON.stringify(box3DJointEvents(world, undefined, { nativeTorque: true }));
console.log(physical.length > 0, native === physical);
```
**Out[9]=**
```text
true true
```

The report lives in the ordered solver graph; any step without ordered hooks clears it.

**In[10]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
console.log(box3DJointEvents(world).length);
step(world, 0.01);
console.log(box3DJointEvents(world).length);
```
**Out[10]=**
```text
1
0
```

### Possible Issues

A 2-D world, an entry with no threshold, a non-finite threshold, and a non-boolean native torque setting all throw before the read.

**In[11]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
const probe = (call) => {
  try {
    call();
    console.log('no throw');
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
probe(() => box3DJointEvents(createWorld({ dims: 2 })));
probe(() => box3DJointEvents(world, new Map([[j, {}]])));
probe(() => box3DJointEvents(world, new Map([[j, { forceThreshold: NaN }]])));
probe(() => box3DJointEvents(world, undefined, { nativeTorque: 0 }));
```
**Out[11]=**
```text
RangeError: Box3D joint events require a 3D world
RangeError: invalid Box3D joint event threshold
RangeError: invalid Box3D joint event threshold
TypeError: expected a boolean native torque setting
```

A thresholds map reports only its own keys: an empty map reports nothing, and a key the world does not hold filters the joint out.

**In[12]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const j = addJoint(world, { type: 'fixed', bodyA: base, bodyB: ball, anchorA: [0, -1, 0] });
step(world, 0.01, box3DContactHooks(world, { orderedJoints: true }));
console.log(box3DJointEvents(world).length);
console.log(box3DJointEvents(world, new Map()).length);
console.log(box3DJointEvents(world, new Map([[99999, { forceThreshold: 0 }]])).length);
```
**Out[12]=**
```text
1
0
0
```

## See Also

See [`box2DJointEvents`](box2DJointEvents.md) for the 2-D sibling over `world.solver.box2D`, [`step`](step.md) with [`box3DContactHooks`](box3DContactHooks.md) using `orderedJoints: true` as the producer of the report, [`getJointReaction`](getJointReaction.md) for the relaxed per-component reaction readback, and [`snapshot`](snapshot.md) / [`restore`](restore.md) for carrying the report across a save.

[`step`](../world/step.md) · [`createWorld`](../world/createWorld.md) · [`box3DContactHooks`](../box2d-compatibility/box3DContactHooks.md) · [`box2DJointEvents`](box2DJointEvents.md) · [`getJointReaction`](../joints/getJointReaction.md) · [`Box3DJointEvent`](Box3DJointEvent.md) · [`Box2DJointThreshold`](Box2DJointThreshold.md) · [`snapshot`](../world/snapshot.md) · [`restore`](../world/restore.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L144`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/dynamics/box-planar.ts#L144)

<!-- END GENERATED -->
