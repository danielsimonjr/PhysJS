[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box3DJointEvents

# box3DJointEvents

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:155`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/box-planar.ts#L155)

**Usage**

```ts
box3DJointEvents(world, thresholds?, options?)
```

`box3DJointEvents(world, thresholds?, options?)` returns the load of each joint in the last step of a 3-D world that used the ordered joints of `box3DContactHooks`.

## Import

```ts
import { box3DJointEvents } from '@danielsimonjr/physjs';
```

## Details

- Each event has `step`, the `joint` handle, the `force` in N and the `torque` in N m. When the step had more than one substep, it also has `substep`, which counts from 1.
- Without `thresholds`, the result has one event for each solved joint. With a map, a joint is in the result only when its force or its torque is equal to or greater than its threshold. A joint that is not in the map is left out.
- A threshold record needs `forceThreshold`, `torqueThreshold` or both. A negative value, or a record without a value, throws a `RangeError`.
- With substeps, the event has the first substep that meets a threshold, not the highest load.
- The loads are read from the last step. If that step did not use the ordered solver, the result is an empty array. A joint is not solved when neither body can move, for example when the body that it holds is asleep. It then has no event.
- The function does not change the world. A second call returns the same events. They are not in the queue of `drainEvents`.
- The result is sorted by joint handle. A world of the other dimension throws a `RangeError`.
- A joint handle belongs to one world. It holds no world identity, so in another world it can name an unrelated joint.
- `options.nativeTorque: true` reports the torque with the conventions of Box3D for hinge, parallel and spherical joints. It changes the torque that is reported and compared with the thresholds, not the simulation. The default is `false`.

### TypeScript signatures

```ts
function box3DJointEvents(world: World, thresholds?: ReadonlyMap<JointHandle, Box3DJointThreshold>, options?: { nativeTorque?: boolean; }): Box3DJointEvent[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, box3DContactHooks, box3DJointEvents, createWorld, isSleeping, step } from '@danielsimonjr/physjs';
```

### Basic Examples

A fixed joint holds a body of 1 kg against a gravity of 10 m/s^2. After the load settles, the joint force is 10 N.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { sleeping: false } });
const base = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const joint = addJoint(world, { type: 'fixed', bodyA: base, bodyB: load, anchorA: [0, -1, 0] });
const hooks = box3DContactHooks(world, { orderedJoints: true });
for (let i = 0; i < 200; i++) step(world, 0.01, hooks);
const [event] = box3DJointEvents(world);
assert.equal(event.joint, joint);
assert.equal(event.step, 200);
assert.ok(Math.abs(event.force - 10) < 0.01);
console.log(event.step, event.force.toFixed(1));
```
**Out[1]=**
```text
200 10.0
```

### Scope

Use thresholds. A limit of 5 N gives 1 event and a limit of 100 N gives 0 events.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { sleeping: false } });
const base = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const joint = addJoint(world, { type: 'fixed', bodyA: base, bodyB: load, anchorA: [0, -1, 0] });
const hooks = box3DContactHooks(world, { orderedJoints: true });
for (let i = 0; i < 200; i++) step(world, 0.01, hooks);
const counts = [5, 100].map((forceThreshold) => box3DJointEvents(world, new Map([[joint, { forceThreshold }]])).length);
assert.deepEqual(counts, [1, 0]);
console.log(counts);
```
**Out[2]=**
```text
[1,0]
```

### Properties and Relations

The call does not consume the events. Two calls give equal lists of 1 event.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { sleeping: false } });
const base = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const joint = addJoint(world, { type: 'fixed', bodyA: base, bodyB: load, anchorA: [0, -1, 0] });
const hooks = box3DContactHooks(world, { orderedJoints: true });
step(world, 0.01, hooks);
const first = box3DJointEvents(world);
const second = box3DJointEvents(world);
assert.deepEqual(second, first);
assert.equal(first.length, 1);
console.log(first.length);
```
**Out[3]=**
```text
1
```

### Possible Issues

A normal step has no joint report. The list is empty although the joint carries the load.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { sleeping: false } });
const base = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const joint = addJoint(world, { type: 'fixed', bodyA: base, bodyB: load, anchorA: [0, -1, 0] });
const hooks = box3DContactHooks(world, { orderedJoints: true });
step(world, 0.01, hooks);
step(world, 0.01);
const count = box3DJointEvents(world).length;
assert.equal(count, 0);
console.log(count);
```
**Out[4]=**
```text
0
```

A body that falls asleep has no joint event. With automatic sleep, the count after 200 steps is 0.

**In[5]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0] });
const base = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const joint = addJoint(world, { type: 'fixed', bodyA: base, bodyB: load, anchorA: [0, -1, 0] });
const hooks = box3DContactHooks(world, { orderedJoints: true });
for (let i = 0; i < 200; i++) step(world, 0.01, hooks);
const asleep = isSleeping(world, load);
const count = box3DJointEvents(world).length;
assert.equal(asleep, true);
assert.equal(count, 0);
console.log(asleep, count);
```
**Out[5]=**
```text
true 0
```

A threshold record without a value throws.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { sleeping: false } });
const base = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const joint = addJoint(world, { type: 'fixed', bodyA: base, bodyB: load, anchorA: [0, -1, 0] });
const hooks = box3DContactHooks(world, { orderedJoints: true });
let message = '';
try {
  box3DJointEvents(world, new Map([[joint, {}]]));
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: invalid Box3D joint event threshold');
console.log(message);
```
**Out[6]=**
```text
RangeError: invalid Box3D joint event threshold
```

A joint handle carries no world identity. The first joint of each world has the handle 1, so a map with a handle from another world selects the joint of this world.

**In[7]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, -10, 0], solver: { sleeping: false } });
const base = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1, 0] });
const joint = addJoint(world, { type: 'fixed', bodyA: base, bodyB: load, anchorA: [0, -1, 0] });
const hooks = box3DContactHooks(world, { orderedJoints: true });
const other = createWorld({ dims: 3 });
const foreign = addJoint(other, { type: 'fixed', bodyA: addBody(other, { type: 'static' }), bodyB: addBody(other, { type: 'dynamic', mass: 1 }), anchorA: [0, 0, 0] });
step(world, 0.01, hooks);
const count = box3DJointEvents(world, new Map([[foreign, { forceThreshold: 0 }]])).length;
assert.equal(foreign, joint);
assert.equal(foreign, 1);
assert.equal(count, 1);
console.log(foreign, count);
```
**Out[7]=**
```text
1 1
```

## See Also

See [`box2DJointEvents`](box2DJointEvents.md) for a 2-D world, [`step`](../world/step.md) for the hooks argument, and [`drainEvents`](../world/drainEvents.md) for the contact events.

[`box2DJointEvents`](box2DJointEvents.md) · [`step`](../world/step.md) · [`drainEvents`](../world/drainEvents.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L155`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/box-planar.ts#L155)

<!-- END GENERATED -->
