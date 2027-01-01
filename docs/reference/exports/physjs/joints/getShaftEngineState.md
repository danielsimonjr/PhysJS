[PhysJS Reference](../../index.md) / [Joints](index.md) / getShaftEngineState

# getShaftEngineState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-engine.ts:248`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/shaft-engine.ts#L248)

**Usage**

```ts
getShaftEngineState(world, id)
```

`getShaftEngineState(world, id)` reads the live status, command, firing state (`running`), manifold `opening`, port positions/speeds, `relativeSpeed` (rad/s), `combustionTorque`, `starterTorque`, `lossTorque`, and net port `impulses`/`torques` of a shaft engine.

## Import

```ts
import { getShaftEngineState } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ enabled, command, running, opening, positions, speeds, relativeSpeed, combustionTorque, starterTorque, lossTorque, impulses, torques }`.
- Throws `RangeError("unknown shaft engine <id>")` if `id` is not registered on `world`.

### TypeScript signatures

```ts
function getShaftEngineState(world: World, id: string): ShaftEngineState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addShaftEngine, createWorld, getShaftEngineState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect combustion torque, parasitic loss torque, and net shaft torque after one step.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, {
  id: 'eng', ports: [s1, { fixed: true }],
  torqueCurve: [[0, 50], [100, 50]],
  lossCurve: [[0, 0], [10, -5], [100, -5]],
  throttle: 1
});
step(world, 0.1);
const st = getShaftEngineState(world, 'eng');
assert.equal(st.running, true);
assert.ok(Math.abs(st.combustionTorque - 50) < 1e-6);
assert.ok(Math.abs(st.lossTorque - (-5)) < 1e-6);
assert.ok(Math.abs(st.torques[0] - 45) < 1e-6);
console.log(Number(st.combustionTorque.toFixed(1)), Number(st.lossTorque.toFixed(1)), Number(st.torques[0].toFixed(1)));
```
**Out[1]=**
```text
50 -5 45
```

### Scope

Before stepping, `running` is `false` and torques are `0`, while `relativeSpeed` already reflects live shaft velocity.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s1, { fixed: true }], torqueCurve: [[0, 40], [100, 40]] });
const st = getShaftEngineState(world, 'eng');
assert.equal(st.enabled, true);
assert.equal(st.relativeSpeed, 10);
assert.equal(st.torques[0], 0);
assert.equal(st.running, false);
assert.deepEqual(st.torques, [0, 0]);
console.log(st.enabled, st.relativeSpeed, st.torques[0]);
```
**Out[2]=**
```text
true 10 0
```

### Properties and Relations

Returned `command` is a copy so mutating it does not alter the engine.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s1, { fixed: true }], torqueCurve: [[0, 40], [100, 40]], throttle: 0.25 });
const st = getShaftEngineState(world, 'eng');
st.command.throttle = 1;
assert.equal(getShaftEngineState(world, 'eng').command.throttle, 0.25);
console.log(getShaftEngineState(world, 'eng').command.throttle);
```
**Out[3]=**
```text
0.25
```

### Possible Issues

Querying an unknown engine ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getShaftEngineState(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addShaftEngine`](addShaftEngine.md), [`setShaftEngine`](setShaftEngine.md), and [`removeShaftEngine`](removeShaftEngine.md).

[`addShaftEngine`](addShaftEngine.md) · [`setShaftEngine`](setShaftEngine.md) · [`removeShaftEngine`](removeShaftEngine.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-engine.ts#L248`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/shaft-engine.ts#L248)

<!-- END GENERATED -->
