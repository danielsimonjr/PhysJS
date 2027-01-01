[PhysJS Reference](../../index.md) / [Joints](index.md) / addShaftEngine

# addShaftEngine

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-engine.ts:226`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/shaft-engine.ts#L226)

**Usage**

```ts
addShaftEngine(world, spec)
```

`addShaftEngine(world, spec)` attaches a speed-mapped engine (`torqueCurve`, optional parasitic `lossCurve`, and optional `governor` with starter/firing latch/idle regulator/manifold lag) between a moving crank rotary joint and a block joint or `{ fixed: true }`.

## Import

```ts
import { addShaftEngine } from '@danielsimonjr/physjs';
```

## Details

- Accepts `spec = { id, ports: [crank, block], torqueCurve, lossCurve?, governor?, throttle?, ignition?, starter? }`. `crank` must be a live continuous-angle joint (`RangeError("shaft engine needs a moving crank port")` if fixed).
- `torqueCurve` requires `>= 2` `[rad/s, >= 0 N m]` pairs starting at `speed = 0` with strictly increasing speeds; optional `lossCurve` starts at `[0, 0]` with non-positive torque.
- Defaults: `throttle = 0`, `ignition = true`, `starter = false` (`starter: true` requires `governor`). Throws `RangeError` for duplicate `id` or out-of-range curve values or speed thresholds, and `TypeError` for a curve with fewer than two samples.

### TypeScript signatures

```ts
function addShaftEngine(world: World, spec: ShaftEngineDescriptor<JointHandle>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addShaftEngine, createWorld, getShaftEngineState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Attach a mapped shaft engine to a grounded crank bearing and accelerate under half throttle.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, {
  id: 'eng', ports: [s2, { fixed: true }],
  torqueCurve: [[0, 40], [100, 80], [200, 50]],
  throttle: 0.5
});
step(world, 0.1);
const st = getShaftEngineState(world, 'eng');
assert.equal(st.running, true);
assert.ok(Math.abs(st.combustionTorque - 20) < 1e-6);
assert.ok(Math.abs(st.relativeSpeed - 2) < 1e-6);
console.log(st.running, Number(st.combustionTorque.toFixed(2)), Number(st.relativeSpeed.toFixed(2)));
```
**Out[1]=**
```text
true 20 2
```

### Scope

Add a `governor` and crank the engine from standstill using `starter: true`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, {
  id: 'eng', ports: [s2, { fixed: true }],
  torqueCurve: [[0, 30], [100, 80]],
  governor: {
    starterTorque: 25, starterSpeed: 30, fireSpeed: 20, stallSpeed: 10,
    idleSpeed: 60, idleGain: 0.05, responseTime: 0.05, cutoffSpeed: 150
  },
  starter: true
});
step(world, 0.1);
const st = getShaftEngineState(world, 'eng');
assert.ok(st.starterTorque > 0 && st.relativeSpeed > 0);
console.log(st.starterTorque > 0, st.relativeSpeed > 0);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Reacting against a live block shaft (`ports: [s1, s2]`) applies equal-and-opposite torques on crank and block.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftEngine(world, {
  id: 'eng', ports: [s1, s2],
  torqueCurve: [[0, 40], [100, 40]],
  throttle: 1
});
step(world, 0.1);
const st = getShaftEngineState(world, 'eng');
assert.ok(Math.abs(st.torques[0] - 40) < 1e-6);
assert.ok(Math.abs(st.torques[0] + st.torques[1]) < 1e-12);
console.log(Number((st.torques[0] + st.torques[1]).toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Fixed crank port, `starter: true` without `governor`, or a torque curve not starting at `0` throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const errs = [];
for (const spec of [
  { id: 'e1', ports: [{ fixed: true }, s1], torqueCurve: [[0, 10], [10, 10]] },
  { id: 'e2', ports: [s1, { fixed: true }], torqueCurve: [[0, 10], [10, 10]], starter: true },
  { id: 'e3', ports: [s1, { fixed: true }], torqueCurve: [[5, 10], [10, 10]] }
]) {
  try { addShaftEngine(world, spec); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`setShaftEngine`](setShaftEngine.md), [`getShaftEngineState`](getShaftEngineState.md), and [`removeShaftEngine`](removeShaftEngine.md).

[`setShaftEngine`](setShaftEngine.md) · [`getShaftEngineState`](getShaftEngineState.md) · [`removeShaftEngine`](removeShaftEngine.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-engine.ts#L226`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/shaft-engine.ts#L226)

<!-- END GENERATED -->
