[PhysJS Reference](../../index.md) / [Dynamics](index.md) / box2DContactHooks

# box2DContactHooks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/box-planar.ts:59`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/box-planar.ts#L59)

**Usage**

```ts
box2DContactHooks(world, options?)
```

`box2DContactHooks(world, options?)` returns step hooks that solve the contacts and joints of a 2-D world in the order that Box2D uses. Give the result to `step` as its third argument.

## Import

```ts
import { box2DContactHooks } from '@danielsimonjr/physjs';
```

## Details

- The options are `hertz` (30), `dampingRatio` (10), `maxSpeed` (3 m/s), `restitutionIterations` (2), `propagate` (false), `substeps` (1) and `maxLinearSpeed`. The values in parentheses are the defaults.
- `maxLinearSpeed` limits the linear speed of each moving body, in m/s, in each substep. It has no default. In a step with these hooks it replaces the `maxLinearSpeed` of the world.
- `hertz` and `dampingRatio` set the stiffness of the contact response. `maxSpeed` limits the speed at which an overlap is pushed out.
- `substeps` is the number of solver substeps for one collision detection.
- The hooks change the solve order and the contact response: the contacts act as damped springs, a relaxation pass follows the motion, and friction is solved after it. You can add other hooks, such as `postSolve`, to the same object.
- The world must be 2-D and must not use the `"cone"` friction model. Bodies must not have additional solver iterations. If not, the call throws a `RangeError`.
- Shaft couplings and some joint types are not supported and throw a `RangeError`. The world is checked at the call and again in each step. A disabled joint is not solved, but its type is still checked.
- The function does not change the world. Make the hooks once and use them for each step.
- A value that is not finite or is negative throws a `RangeError`. `restitutionIterations` must be an integer from 0 to 63, `substeps` must be a positive integer, and `maxLinearSpeed` must be greater than 0.

### TypeScript signatures

```ts
function box2DContactHooks(world: World, options?: Box2DContactOptions): StepHooks
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addCollider, addJoint, box2DContactHooks, box2DJointEvents, createWorld, getLinearVelocity, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Two balls overlap by 0.01 m. A step with the hooks solves the contact, and the solver then has the Box2D state of step 1.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', position: [0.99, 0] });
const shape = { type: 'circle', radius: 0.5 };
addCollider(world, ground, { shape, density: 1 });
addCollider(world, ball, { shape, density: 1 });
const hooks = box2DContactHooks(world);
step(world, 1 / 60, hooks);
const solvedStep = world.solver.box2D.step;
assert.equal(solvedStep, 1);
console.log(solvedStep);
```
**Out[1]=**
```text
1
```

### Scope

Use 4 substeps. The solver reports each contact 4 times in one step of 0.01 s.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', position: [0.99, 0] });
const shape = { type: 'circle', radius: 0.5 };
addCollider(world, ground, { shape, density: 1 });
addCollider(world, ball, { shape, density: 1 });
const offsets = [];
const hooks = {
  ...box2DContactHooks(world, { substeps: 4 }),
  postSolve: (contact) => offsets.push(contact.substep.offset),
};
step(world, 0.01, hooks);
assert.equal(offsets.length, 4);
assert.ok([0, 0.0025, 0.005, 0.0075].every((x, i) => Math.abs(offsets[i] - x) < 1e-12));
console.log(offsets.map((x) => x.toFixed(4)));
```
**Out[2]=**
```text
["0.0000","0.0025","0.0050","0.0075"]
```

Limit the speed to 4 m/s. A body that starts at 10 m/s has 4 m/s after the step. Without the option it keeps 10 m/s.

**In[3]:=**
```ts
const speedAfter = (options) => {
  const world = createWorld({ dims: 2, gravity: [0, 0] });
  const body = addBody(world, { type: 'dynamic', mass: 1, linearVelocity: [10, 0] });
  step(world, 0.5, box2DContactHooks(world, options));
  return getLinearVelocity(world, body)[0];
};
const speeds = [speedAfter({ maxLinearSpeed: 4 }), speedAfter({})];
assert.ok(Math.abs(speeds[0] - 4) < 1e-12);
assert.equal(speeds[1], 10);
console.log(speeds);
```
**Out[3]=**
```text
[4,10]
```

### Properties and Relations

The hooks hold the contact settings. The default frequency is 30 Hz.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const ground = addBody(world, { type: 'static' });
const ball = addBody(world, { type: 'dynamic', position: [0.99, 0] });
const shape = { type: 'circle', radius: 0.5 };
addCollider(world, ground, { shape, density: 1 });
addCollider(world, ball, { shape, density: 1 });
const { hertz, dampingRatio, maxSpeed } = box2DContactHooks(world).contactResponse;
assert.deepEqual([hertz, dampingRatio, maxSpeed], [30, 10, 3]);
console.log(hertz, dampingRatio, maxSpeed);
```
**Out[4]=**
```text
30 10 3
```

`box2DJointEvents` needs a step with these hooks. After a normal step it returns 0 events, and after an ordered step it returns 1.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, -10] });
const base = addBody(world, { type: 'static' });
const load = addBody(world, { type: 'dynamic', mass: 1, position: [0, -1] });
addJoint(world, { type: 'fixed', bodyA: base, bodyB: load, anchorA: [0, -1] });
step(world, 0.01);
const normal = box2DJointEvents(world).length;
step(world, 0.01, box2DContactHooks(world));
const ordered = box2DJointEvents(world).length;
assert.deepEqual([normal, ordered], [0, 1]);
console.log([normal, ordered]);
```
**Out[5]=**
```text
[0,1]
```

### Possible Issues

A 3-D world throws. Use `box3DContactHooks` for it.

**In[6]:=**
```ts
let message = '';
try {
  box2DContactHooks(createWorld({ dims: 3 }));
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: Box2D contact ordering needs a 2D sequential friction solver');
console.log(message);
```
**Out[6]=**
```text
RangeError: Box2D contact ordering needs a 2D sequential friction solver
```

A `maxLinearSpeed` of 0 is not "no limit". It throws. Omit the option for no limit.

**In[7]:=**
```ts
let message = '';
try {
  box2DContactHooks(createWorld({ dims: 2 }), { maxLinearSpeed: 0 });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(message, 'RangeError: invalid maximum linear speed');
console.log(message);
```
**Out[7]=**
```text
RangeError: invalid maximum linear speed
```

## See Also

See [`step`](../world/step.md) for the hooks argument, [`box2DJointEvents`](box2DJointEvents.md) for the joint loads, and [`setBodySolverOptions`](../world/setBodySolverOptions.md) for the options that this mode does not accept.

[`step`](../world/step.md) · [`box2DJointEvents`](box2DJointEvents.md) · [`setBodySolverOptions`](../world/setBodySolverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/box-planar.ts#L59`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/box-planar.ts#L59)

<!-- END GENERATED -->
