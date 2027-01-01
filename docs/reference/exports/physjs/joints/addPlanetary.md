[PhysJS Reference](../../index.md) / [Joints](index.md) / addPlanetary

# addPlanetary

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/planetary.ts:264`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/planetary.ts#L264)

**Usage**

```ts
addPlanetary(world, spec)
```

`addPlanetary(world, spec)` connects three continuous-angle rotary joints (at most one `{ fixed: true }`) with a balanced epicyclic/differential velocity constraint (`ratios . speeds = 0`), optional phase tracking, tooth compliance/backlash (`mesh`), and wheel `bearingDamping`.

## Import

```ts
import { addPlanetary } from '@danielsimonjr/physjs';
```

## Details

- Accepts `spec = { id, ports: [carrier, wheel1, wheel2], ratios?, ordinaryRatio?, avoidPhaseDrift?, bearingDamping?, mesh? }`. Default `ratios` is `[-2, 1, 1]` (open differential: `2 * carrier = wheel1 + wheel2`). Alternatively `ordinaryRatio: r` sets `ratios = [1 - r, r, -1]`.
- All three `ratios` must be finite, nonzero, and sum to zero (after division by the largest magnitude, `|sum| <= 1e-12`). `avoidPhaseDrift` defaults to `true` and is required when `mesh` (`stiffness`, `damping`, `backlash`, `pitchRadius`) is supplied.
- Throws `RangeError` for duplicate `id`, specifying both `ratios` and `ordinaryRatio`, unbalanced ratios, or non-continuous joints.

### TypeScript signatures

```ts
function addPlanetary(world: World, spec: PlanetaryDescriptor<JointHandle>): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addPlanetary, createWorld, getPlanetaryState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Connect three coaxial shafts with an open differential (`[-2, 1, 1]`) and verify `2 * carrier = wheel1 + wheel2`.

**In[1]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const b3 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s3 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addPlanetary(world, { id: 'diff', ports: [s1, s2, s3] });
step(world, 0.1);
const st = getPlanetaryState(world, 'diff');
assert.deepEqual(st.ratios, [-2, 1, 1]);
assert.ok(Math.abs(st.speed) < 1e-6);
console.log(JSON.stringify(st.ratios), Number(st.speed.toFixed(6)));
```
**Out[1]=**
```text
[-2,1,1] 0
```

### Scope

Fix the carrier with `{ fixed: true }` and set `ordinaryRatio: -2` for a `-2:1` counter-rotating gearset.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addPlanetary(world, { id: 'gear', ports: [{ fixed: true }, s1, s2], ordinaryRatio: -2 });
step(world, 0.1);
const st = getPlanetaryState(world, 'gear');
assert.deepEqual(st.ratios, [3, -2, -1]);
assert.ok(Math.abs(st.speeds[2] - (-2 * st.speeds[1])) < 1e-6);
console.log(JSON.stringify(st.ratios), Number((st.speeds[2] / st.speeds[1]).toFixed(2)));
```
**Out[2]=**
```text
[3,-2,-1] -2
```

### Properties and Relations

Supports compliant tooth `mesh` (`stiffness`, `damping`, `backlash`) and `bearingDamping`.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const b3 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s3 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addPlanetary(world, {
  id: 'meshDiff', ports: [s1, s2, s3],
  mesh: { stiffness: 500, damping: 5, backlash: 0.01 },
  bearingDamping: [0.2, 0.2]
});
step(world, 0.05);
const st = getPlanetaryState(world, 'meshDiff');
assert.ok(st.mesh !== undefined && st.bearings !== undefined);
console.log(st.mesh !== undefined, st.bearings !== undefined);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Unbalanced ratios (not summing to zero), passing both `ratios` and `ordinaryRatio`, or duplicate IDs throw `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const b3 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s3 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addPlanetary(world, { id: 'p1', ports: [s1, s2, s3] });
const errs = [];
for (const fn of [
  () => addPlanetary(world, { id: 'p2', ports: [s1, s2, s3], ratios: [-1, 1, 1] }),
  () => addPlanetary(world, { id: 'p3', ports: [s1, s2, s3], ratios: [-2, 1, 1], ordinaryRatio: 1 }),
  () => addPlanetary(world, { id: 'p1', ports: [s1, s2, s3] })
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

See [`getPlanetaryState`](getPlanetaryState.md) and [`removePlanetary`](removePlanetary.md) for planetary gearsets.

[`getPlanetaryState`](getPlanetaryState.md) · [`removePlanetary`](removePlanetary.md) · [`addClutch`](addClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/planetary.ts#L264`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/planetary.ts#L264)

<!-- END GENERATED -->
