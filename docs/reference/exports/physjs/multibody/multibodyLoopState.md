[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyLoopState

# multibodyLoopState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/loops.ts:186`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/loops.ts#L186)

**Usage**

```ts
multibodyLoopState(model, id)
```

`multibodyLoopState(model, id)` reads the live anchor positions (`pointA`, `pointB`), constraint `error` (m), relative `speed` (m/s), and last-step world `impulse`/`force` on endpoint B for a named closed kinematic loop (`point` or `distance`).

## Import

```ts
import { multibodyLoopState } from '@danielsimonjr/physjs';
```

## Details

- Looks up `id` in `model.loops` (`RangeError("unknown multibody loop <id>")` otherwise) and calls `closureState(loop, model, model)`.
- For `distance` loops, `error = distance - loop.length` and `speed` is the axial extension rate (throwing `RangeError` if anchors coincide). For `point` loops, `error = distance` and `speed = |v_B - v_A|`.

### TypeScript signatures

```ts
function multibodyLoopState(m: Multibody, id: string): MultibodyLoopState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyLoopState, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Read closure residual and reaction force on a distance loop tying a pendulum's centre of mass to a fixed world anchor.

**In[1]:=**
```ts
const m = createMultibody({
  gravity: [0, -10, 0],
  links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 2, inertia: [0.5, 0.5, 1] }],
  loops: [{ id: 'rod', type: 'distance', linkA: 'a', anchorA: [0, 0, 0], anchorB: [1, 1, 0], length: 1 }]
});
stepMultibody(m, 0.02);
const st = multibodyLoopState(m, 'rod');
assert.ok(Math.abs(st.error) < 1e-6);
assert.equal(st.force.length, 3);
console.log(Math.abs(st.error) < 1e-6, st.force.length);
```
**Out[1]=**
```text
true 3
```

### Scope

Works for `point` closures joining two moving links at a common anchor.

**In[2]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [0.1, 0.1, 0.1] },
    { id: 'b', type: 'hinge', axis: [0, 0, 1], origin: [2, 0, 0], center: [-0.5, 0, 0], mass: 1, inertia: [0.1, 0.1, 0.1] }
  ],
  loops: [{ id: 'pin', type: 'point', linkA: 'a', linkB: 'b', anchorA: [0.5, 0, 0], anchorB: [-0.5, 0, 0] }]
});
const st = multibodyLoopState(m, 'pin');
assert.ok(Math.abs(st.error) < 1e-12);
assert.deepEqual(st.pointA, [1, 0, 0]);
console.log(Number(st.error.toFixed(4)), JSON.stringify(st.pointA));
```
**Out[2]=**
```text
0 [1,0,0]
```

### Properties and Relations

Before stepping, `impulse` and `force` start at `[0, 0, 0]`.

**In[3]:=**
```ts
const m = createMultibody({
  gravity: [0, -10, 0],
  links: [{ id: 'a', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0], mass: 2, inertia: [0.5, 0.5, 1] }],
  loops: [{ id: 'rod', type: 'distance', linkA: 'a', anchorA: [0, 0, 0], anchorB: [1, 1, 0], length: 1 }]
});
const st = multibodyLoopState(m, 'rod');
assert.deepEqual(st.force, [0, 0, 0]);
console.log(JSON.stringify(st.force));
```
**Out[3]=**
```text
[0,0,0]
```

### Possible Issues

Querying an unknown loop ID throws `RangeError`.

**In[4]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
let errName = '';
try { multibodyLoopState(arm, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`multibodyMimicState`](multibodyMimicState.md), [`multibodyPlanetaryState`](multibodyPlanetaryState.md), and [`multibodySceneJointState`](multibodySceneJointState.md).

[`multibodyMimicState`](multibodyMimicState.md) · [`multibodyPlanetaryState`](multibodyPlanetaryState.md) · [`multibodySceneJointState`](multibodySceneJointState.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/loops.ts#L186`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/loops.ts#L186)

<!-- END GENERATED -->
