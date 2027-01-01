[PhysJS Reference](../../index.md) / [Joints](index.md) / addClutch

# addClutch

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/clutch.ts:144`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/clutch.ts#L144)

**Usage**

```ts
addClutch(world, spec)
```

`addClutch(world, spec)` connects two continuous-angle rotary joints (or brakes one joint against `{ fixed: true }`) with a passive dry-friction clutch under a controllable `torqueLimit` and `modulation`.

## Import

```ts
import { addClutch } from '@danielsimonjr/physjs';
```

## Details

- Accepts `spec = { id, ports: [portA, portB], torqueLimit, modulation?, thermal? }`. Each live port must be a continuous-angle hinge/revolute joint; at most one port may be `{ fixed: true }` (turning the clutch into a brake).
- `torqueLimit` may be a non-negative scalar `cap` (symmetric `[-cap, cap]` N m) or a signed `[min, max]` pair containing zero (enabling one-way/overrunning clutches). `modulation` defaults to `1` and clamps to `[0, 1]`.
- Throws `RangeError` for duplicate `id`, non-continuous joints, invalid limits not containing zero, or out-of-range `thermal` values (wrong value types or unknown keys throw `TypeError`); wakes connected shafts if active.

### TypeScript signatures

```ts
function addClutch(world: World, spec: ClutchDescriptor<JointHandle>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addClutch, addJoint, createWorld, getClutchState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Connect two coaxial shafts with a dry-friction clutch and verify momentum transfer during a step.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 40 });
step(world, 0.2);
const st = getClutchState(world, 'c1');
assert.equal(st.status, 'locked');
assert.ok(Math.abs(st.speeds[0] - 5) < 1e-6 && Math.abs(st.speeds[1] - 5) < 1e-6);
console.log(st.status, Number(st.speeds[0].toFixed(2)), Number(st.speeds[1].toFixed(2)));
```
**Out[1]=**
```text
locked 5 5
```

### Scope

Use `{ fixed: true }` on the second port to create a shaft brake; `modulation` scales the available braking torque.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'brake', ports: [s1, { fixed: true }], torqueLimit: 20, modulation: 0.5 });
step(world, 0.1);
const st = getClutchState(world, 'brake');
assert.equal(st.modulation, 0.5);
assert.ok(Math.abs(st.speeds[0] - 9) < 1e-6);
console.log(st.status, Number(st.speeds[0].toFixed(2)));
```
**Out[2]=**
```text
slipping 9
```

### Properties and Relations

With `modulation: 0`, the clutch is `"released"` and transmits zero torque.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 50, modulation: 0 });
step(world, 0.1);
const st = getClutchState(world, 'c1');
assert.equal(st.status, 'released');
assert.equal(st.speeds[1], 0);
assert.deepEqual(st.torques, [0, 0]);
console.log(st.status, st.speeds[1]);
```
**Out[3]=**
```text
released 0
```

### Possible Issues

Duplicate clutch IDs, joints without `continuousAngle: true`, or torque limits that exclude zero throw `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const nonCont = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1] });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 10 });
const errs = [];
for (const fn of [
  () => addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 10 }),
  () => addClutch(world, { id: 'c2', ports: [s1, nonCont], torqueLimit: 10 }),
  () => addClutch(world, { id: 'c3', ports: [s1, s2], torqueLimit: [5, 10] })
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

See [`setClutch`](setClutch.md), [`getClutchState`](getClutchState.md), and [`removeClutch`](removeClutch.md).

[`setClutch`](setClutch.md) · [`getClutchState`](getClutchState.md) · [`removeClutch`](removeClutch.md) · [`addPlanetary`](addPlanetary.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch.ts#L144`](https://github.com/danielsimonjr/PhysJS/blob/e185246c00e4c75a91c4a2544f571ac8d152b9fb/functions/src/joints/clutch.ts#L144)

<!-- END GENERATED -->
