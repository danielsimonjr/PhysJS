[PhysJS Reference](../../index.md) / [Joints](index.md) / setClutch

# setClutch

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/clutch.ts:160`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/clutch.ts#L160)

**Usage**

```ts
setClutch(world, id, settings)
```

`setClutch(world, id, settings)` atomically updates a live clutch's `torqueLimit` and/or `modulation` (clamped to `[0, 1]`), clearing warm-start impulses and waking connected shafts whenever settings change.

## Import

```ts
import { setClutch } from '@danielsimonjr/physjs';
```

## Details

- Accepts `settings = { torqueLimit?, modulation? }` (rejecting unknown keys with `TypeError`). Re-engaging a clutch never imposes a phase/angle target.
- Throws `RangeError` for unknown clutch `id`, negative scalar `torqueLimit`, or `[min, max]` bounds excluding zero.

### TypeScript signatures

```ts
function setClutch(world: World, id: string, settings: ClutchSettings): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addClutch, addJoint, createWorld, getClutchState, setClutch } from '@danielsimonjr/physjs';
```

### Basic Examples

Modulate a clutch down to `0` (released) and then raise its torque limit.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 30 });
setClutch(world, 'c1', { modulation: 0 });
const sOff = getClutchState(world, 'c1').status;
setClutch(world, 'c1', { modulation: 0.75, torqueLimit: 60 });
const st = getClutchState(world, 'c1');
assert.equal(sOff, 'released');
assert.equal(st.modulation, 0.75);
assert.deepEqual(st.limits, [-60, 60]);
console.log(sOff, st.modulation, JSON.stringify(st.limits));
```
**Out[1]=**
```text
released 0.75 [-60,60]
```

### Scope

Modulation values outside `[0, 1]` clamp cleanly to `[0, 1]`, and asymmetric one-way limits `[0, cap]` are accepted.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 30 });
setClutch(world, 'c1', { modulation: 2.5, torqueLimit: [0, 40] });
const st = getClutchState(world, 'c1');
assert.equal(st.modulation, 1);
assert.deepEqual(st.limits, [0, 40]);
setClutch(world, 'c1', { modulation: -1 });
assert.equal(getClutchState(world, 'c1').modulation, 0);
console.log(st.modulation, JSON.stringify(st.limits));
```
**Out[2]=**
```text
1 [0,40]
```

### Properties and Relations

Updating only `modulation` keeps the existing `torqueLimit` unchanged.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 45 });
setClutch(world, 'c1', { modulation: 0.5 });
const st = getClutchState(world, 'c1');
assert.deepEqual(st.limits, [-45, 45]);
assert.equal(st.modulation, 0.5);
console.log(st.limits[1], st.modulation);
```
**Out[3]=**
```text
45 0.5
```

### Possible Issues

Unknown clutch ID or unknown setting key throws immediately.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 30 });
const errs = [];
for (const fn of [
  () => setClutch(world, 'nope', { modulation: 0.5 }),
  () => setClutch(world, 'c1', { pressure: 0.5 })
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`addClutch`](addClutch.md), [`getClutchState`](getClutchState.md), and [`removeClutch`](removeClutch.md).

[`addClutch`](addClutch.md) · [`getClutchState`](getClutchState.md) · [`removeClutch`](removeClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch.ts#L160`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/joints/clutch.ts#L160)

<!-- END GENERATED -->
