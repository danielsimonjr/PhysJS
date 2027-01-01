[PhysJS Reference](../../index.md) / [Joints](index.md) / addShaftGearbox

# addShaftGearbox

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-gearbox.ts:433`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/shaft-gearbox.ts#L433)

**Usage**

```ts
addShaftGearbox(world, spec)
```

`addShaftGearbox(world, spec)` attaches a stepped mechanical gearbox (`gears`, optional `reverseRatio`, `shiftBands`, synchronizer and engaged pack torque limits, optional per-pack `thermal`) between input and output continuous-angle shafts and a case shaft or `{ fixed: true }`.

## Import

```ts
import { addShaftGearbox } from '@danielsimonjr/physjs';
```

## Details

- Accepts `spec = { id, ports: [input, output, case], gears, reverseRatio?, shiftBands?, selector?, torqueLimit, synchronizerTorque, thermal?, syncTolerance?, releaseTime?, neutralTime?, engageTime?, minimumHold? }`.
- `gears` must be positive descending reductions; `selector` defaults to `"auto"` if `shiftBands` are supplied, else `1`. Only the third port (case) may be `{ fixed: true }`.
- Throws `RangeError` for duplicate `id`, non-descending `gears`, invalid `selector`, or fixed input/output ports.

### TypeScript signatures

```ts
function addShaftGearbox(world: World, spec: ShaftGearboxDescriptor<JointHandle>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addShaftGearbox, createWorld, getShaftGearboxState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Connect two coaxial shafts through a 2-speed gearbox in first gear (`ratio = 3`) and verify output acceleration.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, {
  id: 'gb', ports: [s1, s2, { fixed: true }],
  gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30
});
step(world, 0.2);
const st = getShaftGearboxState(world, 'gb');
assert.equal(st.gear, 1);
assert.equal(st.ratio, 3);
assert.equal(st.phase, 'engaged');
assert.ok(st.speeds[1] > 0);
console.log(st.gear, st.ratio, st.phase);
```
**Out[1]=**
```text
1 3 engaged
```

### Scope

Configure automatic `shiftBands` and `reverseRatio` so `selector` defaults to `"auto"`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, {
  id: 'gb', ports: [s1, s2, { fixed: true }],
  gears: [3, 1.5], reverseRatio: 3.2,
  shiftBands: [[10, 30], [12, 45]],
  torqueLimit: 80, synchronizerTorque: 30
});
const st = getShaftGearboxState(world, 'gb');
assert.equal(st.selector, 'auto');
assert.equal(st.gear, 1);
console.log(st.selector, st.gear);
```
**Out[2]=**
```text
auto 1
```

### Properties and Relations

Starting in neutral (`selector: 0`) puts the gearbox in `"neutral"` phase with `ratio = 0`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, {
  id: 'gb', ports: [s1, s2, { fixed: true }],
  gears: [3, 1.5], selector: 0,
  torqueLimit: 80, synchronizerTorque: 30
});
const st = getShaftGearboxState(world, 'gb');
assert.equal(st.phase, 'neutral');
assert.equal(st.ratio, 0);
console.log(st.phase, st.ratio);
```
**Out[3]=**
```text
neutral 0
```

### Possible Issues

Selecting `"auto"` without `shiftBands`, requesting reverse without `reverseRatio`, or duplicate IDs throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addShaftGearbox(world, { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30 });
const errs = [];
for (const spec of [
  { id: 'g1', ports: [s1, s2, { fixed: true }], gears: [3, 1.5], selector: 'auto', torqueLimit: 80, synchronizerTorque: 30 },
  { id: 'g2', ports: [s1, s2, { fixed: true }], gears: [3, 1.5], selector: -1, torqueLimit: 80, synchronizerTorque: 30 },
  { id: 'gb', ports: [s1, s2, { fixed: true }], gears: [3, 1.5], torqueLimit: 80, synchronizerTorque: 30 }
]) {
  try { addShaftGearbox(world, spec); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`setShaftGearbox`](setShaftGearbox.md), [`getShaftGearboxState`](getShaftGearboxState.md), and [`removeShaftGearbox`](removeShaftGearbox.md).

[`setShaftGearbox`](setShaftGearbox.md) · [`getShaftGearboxState`](getShaftGearboxState.md) · [`removeShaftGearbox`](removeShaftGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-gearbox.ts#L433`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/shaft-gearbox.ts#L433)

<!-- END GENERATED -->
