[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / applyHydraulicActuator

# applyHydraulicActuator

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:569`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulics.ts#L569)

**Usage**

```ts
applyHydraulicActuator(world, attachment, options, state, command, dt)
```

`applyHydraulicActuator(world, attachment, options, state, command, dt)` samples the actuator pins via `getHydraulicMotion`, steps the cylinder via `stepHydraulicActuator`, queues equal-and-opposite start-of-step pin forces on dynamic endpoints, and returns the step report with `stroke`, `speed`, `forceOnB`, and restart state `next`.

## Import

```ts
import { applyHydraulicActuator } from '@danielsimonjr/physjs';
```

## Details

- Samples `pointA`, `pointB`, unit `axis`, `stroke`, and `speed` via `getHydraulicMotion(world, attachment)` and verifies both endpoint bodies are enabled (`RangeError('disabled hydraulic actuator body')`).
- Calls `stepHydraulicActuator(options, state, { stroke, speed, command }, dt)` (`command` clamped silently to `[-1, 1]`), then queues `-force` at `pointA` on `bodyA` and `+force` (`axis * result.force`) at `pointB` on `bodyB` through `PendingLoads`, applying loads only to `'dynamic'` bodies.
- Returns `{ ...result, stroke, speed, forceOnB }` where `forceOnB` is truncated to `world.dims` components (2 in 2-D, 3 in 3-D). Call once per mechanical step and retain `result.next` for the next call.
- All validation (attachment fields, distinct enabled bodies, circuit options, spool range, `dt > 0`) runs before `loads.commit()`, so a rejected call leaves `world` unchanged.

### TypeScript signatures

```ts
function applyHydraulicActuator(world: World, attachment: HydraulicAttachment, options: HydraulicOptions, state: HydraulicState, command: number, dt: number): { force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; cavitating?: boolean[]; next: { spool: number; pressures: number[]; }; stroke: number; speed: number; forceOnB: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, applyHydraulicActuator, checksum, createWorld, getHydraulicMotion, getLinearVelocity, setBodyEnabled, step, stepHydraulicActuator } from '@danielsimonjr/physjs';
```

### Basic Examples

Queue equal-and-opposite pin forces between two 2 kg dynamic bodies and verify momentum conservation after one step.

**In[1]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const bodyA = addBody(w, { type: 'dynamic', position: [0, 0], mass: 2, inertia: [3] });
const bodyB = addBody(w, { type: 'dynamic', position: [0.5, 0], mass: 2, inertia: [3] });
const pins = { bodyA, bodyB, anchorA: [0, 0.2], anchorB: [0, 0.2], referenceLength: 0.5 };
const r = applyHydraulicActuator(w, pins, { supply: 12e6, tank: 1e5 }, { spool: 0, pressures: [3.3e6, 4.4e6] }, 0, 1e-5);
step(w, 1e-5);
const vA = getLinearVelocity(w, bodyA)[0];
const vB = getLinearVelocity(w, bodyB)[0];
assert.ok(Math.abs(vB - (r.force * 1e-5) / 2) < 1e-9);
assert.ok(Math.abs(vA + vB) < 1e-12);
assert.equal(r.forceOnB.length, 2);
console.log(r.force.toFixed(2), vB.toFixed(6), (vA + vB).toFixed(6));
```
**Out[1]=**
```text
-1295.91 -0.006480 0.000000
```

### Scope

In 3-D, `forceOnB` has 3 components, and static endpoints remain stationary while dynamic endpoints receive the impulse.

**In[2]:=**
```ts
const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
const base = addBody(w, { type: 'static' });
const rod = addBody(w, { type: 'dynamic', position: [1, 0, 0], mass: 100, inertia: [50, 50, 50] });
const pins = { bodyA: base, bodyB: rod, anchorA: [0, 0.1, 0], anchorB: [0, 0.1, 0], referenceLength: 1 };
const r = applyHydraulicActuator(w, pins, { supply: 12e6, tank: 1e5 }, { spool: 0, pressures: [3.3e6, 4.4e6] }, 0.75, 1e-4);
step(w, 1e-4);
const vRod = getLinearVelocity(w, rod)[0];
const vBase = getLinearVelocity(w, base)[0];
assert.equal(r.forceOnB.length, 3);
assert.equal(vBase, 0);
assert.ok(Math.abs(vRod - (r.force * 1e-4) / 100) < 1e-9);
console.log(r.forceOnB.length, vBase, vRod.toFixed(6));
```
**Out[2]=**
```text
3 0 -0.001296
```

### Properties and Relations

`applyHydraulicActuator` matches `stepHydraulicActuator` on the motion sampled by `getHydraulicMotion` bit for bit.

**In[3]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const bodyA = addBody(w, { type: 'dynamic', position: [0, 0], mass: 2, inertia: [3] });
const bodyB = addBody(w, { type: 'dynamic', position: [0.5, 0], mass: 2, inertia: [3] });
const pins = { bodyA, bodyB, anchorA: [0, 0.2], anchorB: [0, 0.2], referenceLength: 0.5 };
const pump = { supply: 12e6, tank: 1e5 };
const st = { spool: 0, pressures: [3.3e6, 4.4e6] };
const m = getHydraulicMotion(w, pins);
const direct = stepHydraulicActuator(pump, st, { stroke: m.stroke, speed: m.speed, command: 0.4 }, 0.005);
const r = applyHydraulicActuator(w, pins, pump, st, 0.4, 0.005);
assert.equal(r.force, direct.force);
assert.equal(r.next.spool, direct.next.spool);
assert.deepEqual(r.next.pressures, direct.next.pressures);
console.log(r.force === direct.force, r.next.spool.toFixed(6));
```
**Out[3]=**
```text
true 0.209484
```

### Possible Issues

A disabled endpoint throws before queuing any loads.

**In[4]:=**
```ts
const w = createWorld({ dims: 2, gravity: [0, 0] });
const bodyA = addBody(w, { type: 'dynamic', position: [0, 0], mass: 2, inertia: [3] });
const bodyB = addBody(w, { type: 'dynamic', position: [0.5, 0], mass: 2, inertia: [3] });
const pins = { bodyA, bodyB, anchorA: [0, 0.2], anchorB: [0, 0.2], referenceLength: 0.5 };
setBodyEnabled(w, bodyA, false);
const before = checksum(w);
let msg = '';
try {
  applyHydraulicActuator(w, pins, { supply: 12e6, tank: 1e5 }, { spool: 0, pressures: [3.3e6, 4.4e6] }, 0, 1e-5);
} catch (e) {
  msg = e.name + ': ' + e.message;
}
assert.equal(msg, 'RangeError: disabled hydraulic actuator body');
assert.equal(checksum(w), before);
console.log(msg, '|', checksum(w) === before);
```
**Out[4]=**
```text
RangeError: disabled hydraulic actuator body | true
```

## See Also

See [`getHydraulicMotion`](getHydraulicMotion.md) for pin kinematics, [`stepHydraulicActuator`](stepHydraulicActuator.md) and [`hydraulicResponse`](hydraulicResponse.md) for standalone cylinder stepping, and [`stepHydraulicWorld`](stepHydraulicWorld.md) for implicit coupled world stepping.

[`getHydraulicMotion`](getHydraulicMotion.md) · [`stepHydraulicActuator`](stepHydraulicActuator.md) · [`hydraulicResponse`](hydraulicResponse.md) · [`stepHydraulicWorld`](stepHydraulicWorld.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L569`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/hydraulics.ts#L569)

<!-- END GENERATED -->
