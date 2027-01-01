[PhysJS Reference](../../index.md) / [Joints](index.md) / getPlanetaryState

# getPlanetaryState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/planetary.ts:277`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/planetary.ts#L277)

**Usage**

```ts
getPlanetaryState(world, id)
```

`getPlanetaryState(world, id)` reads the live ratios, assembly `phase`, phase `error`, velocity constraint residual `speed`, port `positions`/`speeds`/`impulses`/`torques`, and optional `mesh` and `bearings` telemetry of a planetary constraint.

## Import

```ts
import { getPlanetaryState } from '@danielsimonjr/physjs';
```

## Details

- Returns `{ ratios, phase, error, speed, positions, speeds, impulses, torques, bearings?, mesh? }`. Total `impulses` and `torques` include any `bearingDamping` contributions (which are also reported separately under `bearings`).
- Throws `RangeError("unknown planetary <id>")` if `id` is not registered on `world`.

### TypeScript signatures

```ts
function getPlanetaryState(world: World, id: string): PlanetaryState
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, addJoint, addPlanetary, createWorld, getPlanetaryState, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Inspect ratios, port speeds, and signed reaction torques after one step of an open differential.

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
assert.equal(st.speeds.length, 3);
assert.ok(Math.abs(st.torques[0] + st.torques[1] + st.torques[2]) < 1e-6);
console.log(st.speeds.length, Number((st.torques[0] + st.torques[1] + st.torques[2]).toFixed(6)));
```
**Out[1]=**
```text
3 0
```

### Scope

With `mesh` and `pitchRadius`, `state.mesh` exposes `displacement`, `deflection`, `elasticEnergy`, `dampingPower`, and `tangentialForce`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const b1 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1], angularVelocity: [0, 0, 10] });
const b2 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s1 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b1, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const s2 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b2, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
const b3 = addBody(world, { type: 'dynamic', mass: 1, inertia: [1, 1, 1] });
const s3 = addJoint(world, { type: 'hinge', bodyA: base, bodyB: b3, anchorA: [0, 0, 0], axis: [0, 0, 1], continuousAngle: true });
addPlanetary(world, { id: 'diff', ports: [s1, s2, s3], mesh: { stiffness: 400, damping: 4, pitchRadius: 0.1 } });
step(world, 0.05);
const st = getPlanetaryState(world, 'diff');
for (const key of ['displacement', 'deflection', 'elasticEnergy', 'dampingPower', 'tangentialForce']) assert.ok(Number.isFinite(st.mesh[key]));
assert.ok(Number.isFinite(st.mesh.tangentialForce) && st.mesh.elasticEnergy >= 0);
console.log(Number.isFinite(st.mesh.tangentialForce), st.mesh.elasticEnergy >= 0);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

Port impulses of this differential sum to zero within floating-point tolerance, because the authored ratios sum to zero.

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
addPlanetary(world, { id: 'diff', ports: [s1, s2, s3] });
step(world, 0.1);
const st = getPlanetaryState(world, 'diff');
const sum = st.impulses[0] + st.impulses[1] + st.impulses[2];
assert.ok(Math.abs(sum) < 1e-9);
console.log(Number(sum.toFixed(6)));
```
**Out[3]=**
```text
0
```

### Possible Issues

Querying an unknown planetary ID throws `RangeError`.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
let errName = '';
try { getPlanetaryState(world, 'missing'); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`addPlanetary`](addPlanetary.md) and [`removePlanetary`](removePlanetary.md).

[`addPlanetary`](addPlanetary.md) · [`removePlanetary`](removePlanetary.md) · [`getClutchState`](getClutchState.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/planetary.ts#L277`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/joints/planetary.ts#L277)

<!-- END GENERATED -->
