[PhysJS Reference](../../index.md) / [Joints](index.md) / getShaftGearboxState

# getShaftGearboxState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-gearbox.ts:450`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/shaft-gearbox.ts#L450)

**Usage**

```ts
getShaftGearboxState(world, id)
```

`getShaftGearboxState(world, id)` reads `enabled`, the requested `selector`, the current `gear` (which `phase` may show as not yet fully engaged), its `ratio`, `target` gear, shift `phase`, `phaseTime`, `capacity`, `shiftCount`, `slipWork`, `slipSpeed`, port positions/speeds/impulses/torques, and optional per-gear `packs` thermal state.

## Import

```ts
import { getShaftGearboxState } from '@danielsimonjr/physjs';
```

## Details

- Phases are `"neutral"`, `"engaged"`, `"releasing"`, `"selecting"`, `"synchronizing"`, and `"engaging"`. `slipSpeed = (w_in - w_case) - ratio * (w_out - w_case)` in rad/s (zero when `gear` is `0`).
- Throws `RangeError("unknown shaft gearbox <id>")` if `id` is not registered on `world`.

### TypeScript signatures

```ts
function getShaftGearboxState(world: World, id: string): ShaftGearboxState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addShaftGearbox, createWorld, getShaftGearboxState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read initial slip speed and post-step engaged telemetry from a 2-speed gearbox.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 });
const before = getShaftGearboxState(world, 'gb');
step(world, 0.2);
const after = getShaftGearboxState(world, 'gb');
assert.equal(before.slipSpeed, 10);
assert.equal(after.phase, 'engaged');
assert.ok(after.slipWork >= 0 && Math.abs(after.slipSpeed) < 1e-6);
console.log(before.slipSpeed, after.phase, Number(after.slipSpeed.toFixed(6)));
```
**Out[1]=**
```text
10 engaged 0
```

### Scope

Reports 3-element `positions`, `speeds`, `impulses`, and `torques` in `[input, output, case]` order.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 });
step(world, 0.1);
const st = getShaftGearboxState(world, 'gb');
for (const key of ['positions', 'speeds', 'impulses', 'torques']) {
  assert.equal(st[key].length, 3);
}
assert.equal(st.positions[2], 0);
assert.equal(st.speeds[2], 0);
assert.ok(Math.abs(st.torques[0] + st.torques[1] + st.torques[2]) < 1e-6);
console.log(st.torques.length, Number((st.torques[0] + st.torques[1] + st.torques[2]).toFixed(6)));
```
**Out[2]=**
```text
3 0
```

### Properties and Relations

With a fixed case and a locked ratio of 2, the input speed is twice the output speed.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [2, 1], torqueLimit: 80, synchronizerTorque: 30 });
step(world, 0.2);
const st = getShaftGearboxState(world, 'gb');
assert.equal(st.phase, 'engaged');
assert.equal(st.ratio, 2);
assert.ok(Math.abs(st.speeds[0] - 2 * st.speeds[1]) < 1e-6);
assert.ok(Math.abs(st.speeds[0] - 8) < 1e-6);
assert.ok(Math.abs(st.speeds[1] - 4) < 1e-6);
console.log(Number(st.speeds[0].toFixed(2)), Number(st.speeds[1].toFixed(2)));
```
**Out[3]=**
```text
8 4
```

### Possible Issues

Querying an unknown gearbox ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getShaftGearboxState(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addShaftGearbox`](addShaftGearbox.md), [`setShaftGearbox`](setShaftGearbox.md), and [`removeShaftGearbox`](removeShaftGearbox.md).

[`addShaftGearbox`](addShaftGearbox.md) · [`setShaftGearbox`](setShaftGearbox.md) · [`removeShaftGearbox`](removeShaftGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-gearbox.ts#L450`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/shaft-gearbox.ts#L450)

<!-- END GENERATED -->
