[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / getHydraulicMotion

# getHydraulicMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:541`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulics.ts#L541)

**Usage**

```ts
getHydraulicMotion(world, attachment)
```

`getHydraulicMotion(world, attachment)` samples the world-space pin positions, unit bore axis from pin A to pin B, signed stroke (m) relative to `referenceLength`, and axial extension speed (m/s) of a pinned hydraulic actuator with no side effects.

## Import

```ts
import { getHydraulicMotion } from '@danielsimonjr/physjs';
```

## Details

- Transforms `anchorA` and `anchorB` (2 components in 2-D, 3 in 3-D) from each body's local frame into 3-D world coordinates via `pointToWorld(bodyPose(world, body), anchor)` (`z = 0` in 2-D). `axis = (pointB - pointA) / |pointB - pointA|`, and `stroke = |pointB - pointA| - referenceLength` (positive for extension, negative for compression).
- `speed = dot(axis, velocityAtPoint(world, bodyB, pointB) - velocityAtPoint(world, bodyA, pointA))` in m/s (positive when separating). Only the component of relative pin velocity along `axis` counts; transverse pin velocity contributes zero to `speed`.
- Pure query: does not check whether bodies are enabled (`applyHydraulicActuator` and `stepHydraulicWorld` enforce enabled bodies) and queues no loads.
- Validation errors: unknown fields on `attachment` throw `TypeError`; wrong anchor length throws `TypeError`; `bodyA === bodyB` throws `RangeError('hydraulic actuator needs two distinct bodies')`; coincident pins throw `RangeError('hydraulic actuator length must be a finite number > 0; got 0')`; non-positive `referenceLength` throws `RangeError`.

### TypeScript signatures

```ts
function getHydraulicMotion(world: World, attachment: HydraulicAttachment): { pointA: number[]; pointB: number[]; axis: number[]; stroke: number; speed: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyHydraulicActuator, createWorld, getHydraulicMotion, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Sample a 2-D actuator pinned between a static base and a dynamic ram translating at 0.25 m/s along `+x`.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(world, { type: 'static' });
const ram = addBody(world, { type: 'dynamic', mass: 100, inertia: [50], position: [1, 0], linearVelocity: [0.25, 0] });
const m = getHydraulicMotion(world, { bodyA: base, bodyB: ram, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 1 });
assert.deepEqual(m.pointA, [0, 0, 0]);
assert.deepEqual(m.pointB, [1, 0, 0]);
assert.deepEqual(m.axis, [1, 0, 0]);
assert.equal(m.stroke, 0);
assert.equal(m.speed, 0.25);
console.log(JSON.stringify(m.axis), m.stroke, m.speed);
```
**Out[1]=**
```text
[1,0,0] 0 0.25
```

### Scope

In 3-D, anchors accept 3-component typed arrays, `axis` is normalized, and `stroke` is signed against `referenceLength`.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(world, { type: 'static' });
const ram = addBody(world, { type: 'dynamic', mass: 100, inertia: [50, 50, 50], position: [3, 4, 0], linearVelocity: [0.3, 0.4, 0] });
const m = getHydraulicMotion(world, { bodyA: base, bodyB: ram, anchorA: [0, 0, 0], anchorB: new Float64Array([0, 0, 0]), referenceLength: 2 });
assert.ok(Math.abs(m.axis[0] - 0.6) < 1e-12 && Math.abs(m.axis[1] - 0.8) < 1e-12);
assert.ok(Math.abs(m.stroke - 3) < 1e-12);
assert.ok(Math.abs(m.speed - 0.5) < 1e-12);
console.log(m.axis[0].toFixed(1), m.axis[1].toFixed(1), m.stroke, m.speed);
```
**Out[2]=**
```text
0.6 0.8 3 0.5000000000000001
```

### Properties and Relations

One constant-velocity step advances `stroke` by `speed * dt`, and `applyHydraulicActuator` reports identical `stroke` and `speed`.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(world, { type: 'static' });
const ram = addBody(world, { type: 'dynamic', mass: 100, inertia: [50], position: [0.5, 0], linearVelocity: [0.3, 0] });
const att = { bodyA: base, bodyB: ram, anchorA: [0, 0], anchorB: [0, 0], referenceLength: 0.5 };
const m0 = getHydraulicMotion(world, att);
step(world, 0.01);
const m1 = getHydraulicMotion(world, att);
const out = applyHydraulicActuator(world, att, { supply: 12e6, tank: 1e5 }, { spool: 0, pressures: [6e6, 3e6] }, 0, 0.001);
assert.ok(Math.abs((m1.stroke - m0.stroke) - 0.003) < 1e-12);
assert.equal(out.stroke, m1.stroke);
assert.equal(out.speed, m1.speed);
console.log((m1.stroke - m0.stroke).toFixed(4), out.speed);
```
**Out[3]=**
```text
0.0030 0.3
```

### Possible Issues

Identical body handles, coincident pins, non-positive `referenceLength`, and unknown attachment keys throw.

**In[4]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const base = addBody(world, { type: 'static' });
const ram = addBody(world, { type: 'dynamic', mass: 100, inertia: [50], position: [0.5, 0] });
const errs = [];
for (const att of [
  { bodyA: base, bodyB: base, anchorA: [0, 0], anchorB: [1, 0], referenceLength: 1 },
  { bodyA: base, bodyB: ram, anchorA: [0, 0], anchorB: [-0.5, 0], referenceLength: 0.5 },
  { bodyA: base, bodyB: ram, anchorA: [0, 0], anchorB: [0.5, 0], referenceLength: 0 },
  { bodyA: base, bodyB: ram, anchorA: [0, 0], anchorB: [0.5, 0], referenceLength: 0.5, extra: 1 },
]) {
  try { getHydraulicMotion(world, att); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError","TypeError"]
```

## See Also

See [`applyHydraulicActuator`](applyHydraulicActuator.md) and [`stepHydraulicWorld`](stepHydraulicWorld.md) for consumers of this motion, [`velocityAtPoint`](../dynamics/velocityAtPoint.md) for point-velocity sampling, and [`trackBogieHydraulicAttachment`](../tracked-vehicles/trackBogieHydraulicAttachment.md) for tracked-bogie attachments.

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md) · [`velocityAtPoint`](../dynamics/velocityAtPoint.md) · [`trackBogieHydraulicAttachment`](../tracked-vehicles/trackBogieHydraulicAttachment.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L541`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulics.ts#L541)

<!-- END GENERATED -->
