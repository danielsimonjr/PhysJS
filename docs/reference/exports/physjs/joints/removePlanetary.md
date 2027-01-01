[PhysJS Reference](../../index.md) / [Joints](index.md) / removePlanetary

# removePlanetary

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/planetary.ts:270`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/planetary.ts#L270)

**Usage**

```ts
removePlanetary(world, id)
```

`removePlanetary(world, id)` removes the named planetary gear constraint from `world` and wakes its connected shafts.

## Import

```ts
import { removePlanetary } from '@danielsimonjr/physjs';
```

## Details

- Deletes `id` from `world.joints.planetaries` (removing the map when empty) and wakes the enabled bodies of the joints on its ports.
- Throws `RangeError("unknown planetary <id>")` if `id` does not exist.

### TypeScript signatures

```ts
function removePlanetary(world: World, id: string): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addPlanetary, createWorld, getPlanetaryState, removePlanetary } from '@danielsimonjr/physjs';
```

### Basic Examples

Add and remove a planetary constraint and confirm it is gone.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const b3 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s3 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addPlanetary(world, { id: 'diff', ports: [s1, s2, s3] });
removePlanetary(world, 'diff');
assert.equal(world.joints.planetaries, undefined);
let errName = '';
try { getPlanetaryState(world, 'diff'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(world.joints.planetaries, errName);
```
**Out[1]=**
```text
undefined RangeError
```

### Scope

Removing a planetary keeps the underlying rotary joints alive.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const b3 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s3 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addPlanetary(world, { id: 'diff', ports: [s1, s2, s3] });
removePlanetary(world, 'diff');
assert.equal(world.joints.byHandle.size, 3);
console.log(world.joints.byHandle.size);
```
**Out[2]=**
```text
3
```

### Properties and Relations

Permits re-adding a planetary with the same `id` after removal.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const b3 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s3 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addPlanetary(world, { id: 'diff', ports: [s1, s2, s3] });
removePlanetary(world, 'diff');
addPlanetary(world, { id: 'diff', ports: [s1, s2, s3], ordinaryRatio: -1 });
assert.deepEqual(getPlanetaryState(world, 'diff').ratios, [2, -1, -1]);
console.log(JSON.stringify(getPlanetaryState(world, 'diff').ratios));
```
**Out[3]=**
```text
[2,-1,-1]
```

### Possible Issues

Removing an unknown planetary ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { removePlanetary(world, 'none'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addPlanetary`](addPlanetary.md) and [`getPlanetaryState`](getPlanetaryState.md).

[`addPlanetary`](addPlanetary.md) · [`getPlanetaryState`](getPlanetaryState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/planetary.ts#L270`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/planetary.ts#L270)

<!-- END GENERATED -->
