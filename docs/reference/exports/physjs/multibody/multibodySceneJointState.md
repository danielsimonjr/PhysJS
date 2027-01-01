[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodySceneJointState

# multibodySceneJointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-joints.ts:125`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/scene-joints.ts#L125)

**Usage**

```ts
multibodySceneJointState(joint)
```

`multibodySceneJointState(joint)` reads the live anchor geometry, constraint error/speed, coordinate/limit/motor reactions, and optional cable telemetry of a `MultibodySceneJoint`.

## Import

```ts
import { multibodySceneJointState } from '@danielsimonjr/physjs';
```

## Details

- Evaluates `forwardKinematics` on `modelA` and `modelB` and passes the live frames into `sceneState`, returning world `pointA`/`pointB`, scalar `error` and `speed`, last-step `impulse` and `force`, and `angularError`, `angularSpeed`, `angularImpulse`, `torque`, `limitError`, `limitImpulse` and `driveEffort`. `coordinate`/`rate`, `cable` and `transmission` appear only for joints that have them.

### TypeScript signatures

```ts
function multibodySceneJointState(joint: MultibodySceneJoint): MultibodySceneJointState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, createMultibodyScene, createMultibodySceneJoint, createWorld, multibodySceneJointState, stepMultibodyScenes } from '@danielsimonjr/physjs';
```

### Basic Examples

Read live error, point coordinates, and reaction force of a cross-mechanism `point` joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'pin', type: 'point', linkA: 'a', linkB: 'b', anchorA: [0.5, 0, 0], anchorB: [-0.5, 0, 0]
});
stepMultibodyScenes([sc1, sc2], 0.05, { joints: [sj] });
const st = multibodySceneJointState(sj);
assert.ok(Math.abs(st.error) < 1e-6);
assert.deepEqual(st.pointA, [1, 0, 0]);
assert.deepEqual(st.pointB, [1, 0, 0]);
assert.equal(st.force.length, 3);
console.log(Math.abs(st.error) < 1e-6, st.force.length);
```
**Out[1]=**
```text
true 3
```

### Scope

For a revolute scene joint, read the signed angle from coordinate in radians and its derivative from rate in radians per second.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'h', type: 'revolute', linkA: 'a', linkB: 'b',
  anchorA: [0.5, 0, 0], anchorB: [-0.5, 0, 0], axis: [0, 0, 1]
});
const st = multibodySceneJointState(sj);
assert.equal(st.coordinate, 0);
assert.equal(st.rate, -10);
console.log(st.coordinate, Number(st.rate.toFixed(1)));
```
**Out[2]=**
```text
0 -10
```

### Properties and Relations

Before stepping, `force` and `impulse` are zero vectors.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const m1 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [1, 1, 1], speed: 10 }] });
const m2 = createMultibody({ gravity: [0, 0, 0], links: [{ id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [1, 1, 1] }] });
const sc1 = createMultibodyScene(world, m1, new Map([['a', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sc2 = createMultibodyScene(world, m2, new Map([['b', [{ shape: { type: 'sphere', radius: 0.1 }, density: 1 }]]]));
const sj = createMultibodySceneJoint(sc1, sc2, {
  id: 'rod', type: 'distance', linkA: 'a', linkB: 'b', length: 1
});
const st = multibodySceneJointState(sj);
assert.deepEqual(st.force, [0, 0, 0]);
assert.deepEqual(st.impulse, [0, 0, 0]);
console.log(JSON.stringify(st.force));
```
**Out[3]=**
```text
[0,0,0]
```

### Possible Issues

Passing a plain object instead of a `MultibodySceneJoint` throws `TypeError`.

**In[4]:=**
```ts
let errName = '';
try { multibodySceneJointState({}); } catch (e) { errName = e.name; }
assert.equal(errName, 'TypeError');
console.log(errName);
```
**Out[4]=**
```text
TypeError
```

## See Also

See [`createMultibodySceneJoint`](createMultibodySceneJoint.md) and [`setMultibodySceneJointDrive`](setMultibodySceneJointDrive.md).

[`createMultibodySceneJoint`](createMultibodySceneJoint.md) · [`setMultibodySceneJointDrive`](setMultibodySceneJointDrive.md) · [`stepMultibodyScenes`](stepMultibodyScenes.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-joints.ts#L125`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/scene-joints.ts#L125)

<!-- END GENERATED -->
