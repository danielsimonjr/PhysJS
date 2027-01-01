[PhysJS Reference](../../index.md) / [Joints](index.md) / getUniversalJointState

# getUniversalJointState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/joints.ts:566`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L566)

**Usage**

```ts
getUniversalJointState(world, handle)
```

`getUniversalJointState(world, handle)` returns the live world-space anchor positions (`anchorA`, `anchorB`), journal unit axes (`axisA`, `axisB`), anchor separation `drift` (m), and orthogonality `error` (rad) of a 3-D `universal` joint.

## Import

```ts
import { getUniversalJointState } from '@danielsimonjr/physjs';
```

## Details

- Requires a live `universal` joint (`RangeError("expected a universal joint")` otherwise).
- Computes `drift = length(anchorB - anchorA)` and `error = atan2(-dot(axisA, axisB), length(cross(axisA, axisB)))`, so `error === 0` when the two journal axes are perpendicular (`pi/2` apart) and positive when the angle exceeds `pi/2`.

### TypeScript signatures

```ts
function getUniversalJointState(world: World, handle: JointHandle): { anchorA: number[]; anchorB: number[]; axisA: number[]; axisB: number[]; drift: number; error: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, createWorld, getUniversalJointState, setRotation } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect a freshly assembled orthogonal 3-D universal joint.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'universal', bodyA: a, bodyB: b, anchorA: [0, 0, 0],
  axis: [1, 0, 0], secondaryAxis: [0, 1, 0]
});
const st = getUniversalJointState(world, j);
assert.equal(st.drift, 0);
assert.ok(Math.abs(st.error) < 1e-12);
assert.deepEqual(st.axisA, [1, 0, 0]);
assert.deepEqual(st.axisB, [0, 1, 0]);
console.log(st.drift, Math.abs(st.error));
```
**Out[1]=**
```text
0 0
```

### Scope

Rotate body B about the first journal by π/2 rad. The second journal rotates from +Y to +Z and the axes stay perpendicular.

**In[2]:=**
```ts
const s = Math.SQRT1_2;
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const j = addJoint(world, {
  type: 'universal', bodyA: a, bodyB: b, anchorA: [0, 0, 0],
  axis: [1, 0, 0], secondaryAxis: [0, 1, 0]
});
setRotation(world, b, [s, s, 0, 0]);
const st = getUniversalJointState(world, j);
assert.ok(Math.abs(st.error) < 1e-12);
const expectedAxis = [0, 0, 1];
assert.ok(st.axisB.every((value, i) => Math.abs(value - expectedAxis[i]) < 1e-12));
console.log(Math.abs(Number(st.error.toFixed(4))), JSON.stringify(st.axisB.map(Math.round)));
```
**Out[2]=**
```text
0 [0,0,1]
```

### Properties and Relations

`anchorA` and `anchorB` reflect the current world-space attachment points of both bodies.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static', position: [1, 2, 3] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], position: [1, 2, 3] });
const j = addJoint(world, {
  type: 'universal', bodyA: a, bodyB: b, anchorA: [1, 2, 3],
  axis: [1, 0, 0], secondaryAxis: [0, 1, 0]
});
const st = getUniversalJointState(world, j);
assert.deepEqual(st.anchorA, [1, 2, 3]);
assert.deepEqual(st.anchorB, [1, 2, 3]);
console.log(JSON.stringify(st.anchorA));
```
**Out[3]=**
```text
[1,2,3]
```

### Possible Issues

Passing a non-universal joint handle throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const a = addBody(world, { type: 'static' });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const h = addJoint(world, { type: 'hinge', bodyA: a, bodyB: b, anchorA: [0, 0, 0], axis: [1, 0, 0] });
let errName = '';
try { getUniversalJointState(world, h); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addJoint`](addJoint.md) to create a `universal` joint and [`getJointReaction`](getJointReaction.md) for reaction wrenches.

[`addJoint`](addJoint.md) · [`getJointReaction`](getJointReaction.md) · [`getSphericalAngles`](getSphericalAngles.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/joints.ts#L566`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/joints.ts#L566)

<!-- END GENERATED -->
