[PhysJS Reference](../../index.md) / [Joints](index.md) / removeShaftEngine

# removeShaftEngine

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-engine.ts:242`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/shaft-engine.ts#L242)

**Usage**

```ts
removeShaftEngine(world, id)
```

`removeShaftEngine(world, id)` removes the named shaft engine from `world` and wakes its connected shafts.

## Import

```ts
import { removeShaftEngine } from '@danielsimonjr/physjs';
```

## Details

- Deletes `id` from `world.joints.shaftEngines` (cleaning up the map when empty) and wakes connected bodies.
- Throws `RangeError("unknown shaft engine <id>")` if `id` is not found.

### TypeScript signatures

```ts
function removeShaftEngine(world: World, id: string): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addShaftEngine, createWorld, getShaftEngineState, removeShaftEngine } from '@danielsimonjr/physjs';
```

### Basic Examples

Add and remove a shaft engine cleanly.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s2, { fixed: true }], torqueCurve: [[0, 40], [100, 40]] });
removeShaftEngine(world, 'eng');
assert.equal(world.joints.shaftEngines, undefined);
let errName = '';
try { getShaftEngineState(world, 'eng'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(world.joints.shaftEngines, errName);
```
**Out[1]=**
```text
undefined RangeError
```

### Scope

Keeps the underlying crank hinge joint intact after removal.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s2, { fixed: true }], torqueCurve: [[0, 40], [100, 40]] });
removeShaftEngine(world, 'eng');
assert.equal(world.joints.byHandle.has(s2), true);
console.log(world.joints.byHandle.has(s2));
```
**Out[2]=**
```text
true
```

### Properties and Relations

Allows registering a new shaft engine with the same `id`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s2, { fixed: true }], torqueCurve: [[0, 40], [100, 40]] });
removeShaftEngine(world, 'eng');
addShaftEngine(world, { id: 'eng', ports: [s1, { fixed: true }], torqueCurve: [[0, 80], [100, 80]], throttle: 0.5 });
assert.equal(getShaftEngineState(world, 'eng').command.throttle, 0.5);
console.log(getShaftEngineState(world, 'eng').command.throttle);
```
**Out[3]=**
```text
0.5
```

### Possible Issues

Removing an unknown shaft engine ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { removeShaftEngine(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addShaftEngine`](addShaftEngine.md), [`setShaftEngine`](setShaftEngine.md), and [`getShaftEngineState`](getShaftEngineState.md).

[`addShaftEngine`](addShaftEngine.md) · [`setShaftEngine`](setShaftEngine.md) · [`getShaftEngineState`](getShaftEngineState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-engine.ts#L242`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/shaft-engine.ts#L242)

<!-- END GENERATED -->
