[PhysJS Reference](../../index.md) / [Joints](index.md) / getClutchState

# getClutchState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/clutch.ts:179`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/clutch.ts#L179)

**Usage**

```ts
getClutchState(world, id)
```

`getClutchState(world, id)` reads the live slip angle/speed, engagement `status` (`"locked"`, `"slipping"`, `"overrunning"`, `"released"`, or `"disabled"`), port positions/speeds, signed impulses/torques, and optional `thermal` state of a clutch.

## Import

```ts
import { getClutchState } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ limits, modulation, status, slipAngle, slipSpeed, positions, speeds, impulses, torques, sampledBrake?, thermal? }`, where `slipAngle = positions[0] - positions[1]` (rad) and `slipSpeed = speeds[0] - speeds[1]` (rad/s).
- Throws `RangeError("unknown clutch <id>")` if `id` is not registered on `world`.

### TypeScript signatures

```ts
function getClutchState(world: World, id: string): ClutchState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addClutch, addJoint, createWorld, getClutchState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Read initial `slipSpeed` and post-step `torques` and `status` on a slipping clutch.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 10 });
const before = getClutchState(world, 'c1');
step(world, 0.1);
const after = getClutchState(world, 'c1');
assert.equal(before.slipSpeed, 10);
assert.equal(after.status, 'slipping');
assert.ok(Math.abs(after.torques[0] - (-10)) < 1e-6);
assert.ok(Math.abs(after.torques[1] - 10) < 1e-6);
console.log(before.slipSpeed, after.status, Number(after.torques[0].toFixed(2)));
```
**Out[1]=**
```text
10 slipping -10
```

### Scope

Reports `"overrunning"` on a one-way clutch when slip runs in the free-wheeling direction.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'owc', ports: [s1, s2], torqueLimit: [0, 50] });
step(world, 0.1);
const st = getClutchState(world, 'owc');
assert.equal(st.status, 'overrunning');
assert.equal(st.torques[0], 0);
console.log(st.status, st.torques[0]);
```
**Out[2]=**
```text
overrunning 0
```

### Properties and Relations

Action and reaction port torques sum to zero within floating-point tolerance.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addClutch(world, { id: 'c1', ports: [s1, s2], torqueLimit: 15 });
step(world, 0.1);
const st = getClutchState(world, 'c1');
assert.ok(Math.abs(st.torques[0] + st.torques[1]) < 1e-12);
console.log(Number((st.torques[0] + st.torques[1]).toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Querying an unknown clutch ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getClutchState(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addClutch`](addClutch.md), [`setClutch`](setClutch.md), and [`removeClutch`](removeClutch.md).

[`addClutch`](addClutch.md) · [`setClutch`](setClutch.md) · [`removeClutch`](removeClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch.ts#L179`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/clutch.ts#L179)

<!-- END GENERATED -->
