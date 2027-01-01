[PhysJS Reference](../../index.md) / [Joints](index.md) / setShaftEngine

# setShaftEngine

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-engine.ts:238`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/shaft-engine.ts#L238)

**Usage**

```ts
setShaftEngine(world, id, command)
```

`setShaftEngine(world, id, command)` updates `throttle`, `ignition`, and/or `starter` controls on a live shaft engine for the next step without resetting its manifold opening or firing latch.

## Import

```ts
import { setShaftEngine } from '@danielsimonjr/physjs';
```

## Details

- Accepts partial `command = { throttle?, ignition?, starter? }` (`throttle` in `[0, 1]`, boolean `ignition`/`starter`; `starter: true` requires a `governor`).
- Throws `RangeError` for unknown `id`, out-of-range `throttle`, or `starter` without governor; throws `TypeError` for unknown keys or non-boolean flags.

### TypeScript signatures

```ts
function setShaftEngine(world: World, id: string, command: ShaftEngineCommand): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addShaftEngine, createWorld, getShaftEngineState, setShaftEngine, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Change throttle and shut off ignition on a live shaft engine.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s2, { fixed: true }], torqueCurve: [[0, 40], [100, 40]] });
setShaftEngine(world, 'eng', { throttle: 0.75 });
step(world, 0.1);
const tOn = getShaftEngineState(world, 'eng').combustionTorque;
setShaftEngine(world, 'eng', { ignition: false });
step(world, 0.1);
const tOff = getShaftEngineState(world, 'eng').combustionTorque;
assert.ok(Math.abs(tOn - 30) < 1e-6);
assert.equal(tOff, 0);
console.log(Number(tOn.toFixed(1)), tOff);
```
**Out[1]=**
```text
30 0
```

### Scope

Unspecified command fields retain their previous values.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s2, { fixed: true }], torqueCurve: [[0, 40], [100, 40]], throttle: 0.4 });
setShaftEngine(world, 'eng', { ignition: false });
const cmd = getShaftEngineState(world, 'eng').command;
assert.deepEqual(cmd, { throttle: 0.4, ignition: false, starter: false });
console.log(JSON.stringify(cmd));
```
**Out[2]=**
```text
{"throttle":0.4,"ignition":false,"starter":false}
```

### Properties and Relations

Setting identical controls is a no-op that does not clear recorded torques.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s2, { fixed: true }], torqueCurve: [[0, 40], [100, 40]], throttle: 0.5 });
step(world, 0.1);
const before = getShaftEngineState(world, 'eng').combustionTorque;
setShaftEngine(world, 'eng', { throttle: 0.5 });
assert.equal(getShaftEngineState(world, 'eng').combustionTorque, before);
console.log(Number(before.toFixed(1)));
```
**Out[3]=**
```text
20
```

### Possible Issues

Throttle above `1`, non-boolean `ignition`, or unknown engine ID throws.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, { id: 'eng', ports: [s2, { fixed: true }], torqueCurve: [[0, 40], [100, 40]] });
const errs = [];
for (const fn of [
  () => setShaftEngine(world, 'eng', { throttle: 1.5 }),
  () => setShaftEngine(world, 'eng', { ignition: 1 }),
  () => setShaftEngine(world, 'missing', { throttle: 0 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError","RangeError"]
```

## See Also

See [`addShaftEngine`](addShaftEngine.md), [`getShaftEngineState`](getShaftEngineState.md), and [`removeShaftEngine`](removeShaftEngine.md).

[`addShaftEngine`](addShaftEngine.md) · [`getShaftEngineState`](getShaftEngineState.md) · [`removeShaftEngine`](removeShaftEngine.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-engine.ts#L238`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/shaft-engine.ts#L238)

<!-- END GENERATED -->
