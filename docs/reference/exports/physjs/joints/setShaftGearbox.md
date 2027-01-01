[PhysJS Reference](../../index.md) / [Joints](index.md) / setShaftGearbox

# setShaftGearbox

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-gearbox.ts:446`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/shaft-gearbox.ts#L446)

**Usage**

```ts
setShaftGearbox(world, id, selector)
```

`setShaftGearbox(world, id, selector)` queues the next gear selection (`"auto"`, `-1` reverse, `0` neutral, or `1..gears.length`) on a live shaft gearbox and wakes its connected shafts on change.

## Import

```ts
import { setShaftGearbox } from '@danielsimonjr/physjs';
```

## Details

- Validates `selector` against the gearbox's `gears`, `reverseRatio`, and `shiftBands` (`RangeError("invalid shaft gearbox selector")` otherwise).
- Requesting neutral (`0`) releases on the next solve; shifting between engaged ratios passes through the `"releasing"`, `"selecting"`, `"synchronizing"`, and `"engaging"` stages (a stage with zero duration completes within the same solve).

### TypeScript signatures

```ts
function setShaftGearbox(world: World, id: string, selector: ShaftGearSelector): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addShaftGearbox, createWorld, getShaftGearboxState, setShaftGearbox, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Shift a shaft gearbox from first gear to neutral (`0`), then request second gear (`2`). After one step the synchronizer is still closing the slip, so the gear is selected but not yet fully engaged.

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
setShaftGearbox(world, 'gb', 0);
step(world, 0.05);
const neutral = getShaftGearboxState(world, 'gb');
setShaftGearbox(world, 'gb', 2);
step(world, 0.05);
const second = getShaftGearboxState(world, 'gb');
assert.equal(neutral.gear, 0);
assert.equal(neutral.phase, 'neutral');
assert.equal(second.selector, 2);
assert.equal(second.gear, 2);
assert.equal(second.phase, 'synchronizing');
console.log(neutral.phase, second.gear, second.phase);
```
**Out[1]=**
```text
neutral 2 synchronizing
```

### Scope

Switch between manual gear hold and `"auto"` when `shiftBands` are configured.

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
  gears: [3, 1.5], shiftBands: [[10, 30], [12, 45]],
  torqueLimit: 80, synchronizerTorque: 30
});
setShaftGearbox(world, 'gb', 2);
assert.equal(getShaftGearboxState(world, 'gb').selector, 2);
setShaftGearbox(world, 'gb', 'auto');
assert.equal(getShaftGearboxState(world, 'gb').selector, 'auto');
console.log(getShaftGearboxState(world, 'gb').selector);
```
**Out[2]=**
```text
auto
```

### Properties and Relations

Selecting reverse (`-1`) is valid whenever `reverseRatio` was configured.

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
  gears: [3, 1.5], reverseRatio: 3.5,
  torqueLimit: 80, synchronizerTorque: 30
});
setShaftGearbox(world, 'gb', -1);
assert.equal(getShaftGearboxState(world, 'gb').selector, -1);
console.log(getShaftGearboxState(world, 'gb').selector);
```
**Out[3]=**
```text
-1
```

### Possible Issues

Unavailable gear number, `"auto"` without `shiftBands`, or unknown gearbox ID throws `RangeError`.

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
for (const fn of [
  () => setShaftGearbox(world, 'gb', 5),
  () => setShaftGearbox(world, 'gb', 'auto'),
  () => setShaftGearbox(world, 'missing', 1)
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError"]
```

## See Also

See [`addShaftGearbox`](addShaftGearbox.md), [`getShaftGearboxState`](getShaftGearboxState.md), and [`removeShaftGearbox`](removeShaftGearbox.md).

[`addShaftGearbox`](addShaftGearbox.md) · [`getShaftGearboxState`](getShaftGearboxState.md) · [`removeShaftGearbox`](removeShaftGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-gearbox.ts#L446`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/joints/shaft-gearbox.ts#L446)

<!-- END GENERATED -->
