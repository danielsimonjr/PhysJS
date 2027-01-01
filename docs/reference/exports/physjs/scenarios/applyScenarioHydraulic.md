[PhysJS Reference](../../index.md) / [Scenarios](index.md) / applyScenarioHydraulic

# applyScenarioHydraulic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:185`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L185)

**Usage**

```ts
applyScenarioHydraulic(scene, id, command, dt)
```

`applyScenarioHydraulic(scene, id, command, dt)` advances one standalone named hydraulic actuator in `scene` for valve command `command` over time step `dt`, queues its axial cylinder force on the attached bodies in `scene.world`, updates `binding.state` in place, and returns the actuator step result (the `stepHydraulicActuator` fields, including `force` and `next`, plus `stroke`, `speed` and `forceOnB`).

## Import

```ts
import { applyScenarioHydraulic } from '@danielsimonjr/physjs';
```

## Details

- Resolves `id` in `scene.hydraulics`, throwing a `RangeError` (`unknown hydraulic actuator reference`) if `id` is not declared in `scene`.
- Delegates to `applyHydraulicActuator(scene.world, binding.attachment, binding.options, binding.state, command, dt)` and stores `result.next` back onto `binding.state` so subsequent calls and `snapshotScenario` observe the updated spool position and chamber pressures.
- Throws a `RangeError` (`'rail-fed actuators require stepScenarioHydraulics'`) if `scene.hydraulicRail` is present, and throws a `RangeError` (`'linked actuators require stepScenarioHydraulics'`) if any entry in `scene.scenario.hydraulicLinks` references `id` as `driveA` or `driveB`.
- Only queues the cylinder force on `scene.world`; call `step(scene.world, dt)` afterward to integrate the rigid bodies under that force.

### TypeScript signatures

```ts
function applyScenarioHydraulic(scene: LoadedScenario, id: string, command: number, dt: number): { force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; cavitating?: boolean[]; next: { spool: number; pressures: number[]; }; stroke: number; speed: number; forceOnB: number[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { applyScenarioHydraulic, createScenario, getPosition, step } from '@danielsimonjr/physjs';
```

### Basic Examples

Command a named hydraulic cylinder in a 2-D scenario to extend, then step the world to move the piston body.

**In[1]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'base', body: { type: 'static' } },
    { id: 'piston', body: { type: 'dynamic', mass: 10 } },
  ],
  instances: [
    { id: 'frame', asset: 'base', position: [0, 0] },
    { id: 'rod', asset: 'piston', position: [1, 0] },
  ],
  hydraulics: [{
    id: 'boom',
    bodyA: 'frame',
    bodyB: 'rod',
    anchorA: [0, 0],
    anchorB: [0, 0],
    referenceLength: 1,
    options: { supply: 2e7, tank: 1e5 },
    state: { spool: 0, pressures: [1e6, 1e6] },
  }],
});
const res = applyScenarioHydraulic(scene, 'boom', 1, 0.01);
step(scene.world, 0.01);
const pos = getPosition(scene.world, scene.bodies.get('rod'));
assert.ok(res.force > 0);
assert.ok(res.next.spool > 0);
assert.equal(scene.hydraulics.get('boom').state, res.next);
assert.ok(pos[0] > 1);
console.log(res.force > 0, res.next.spool > 0, pos[0] > 1);
```
**Out[1]=**
```text
true true true
```

### Scope

Calling `applyScenarioHydraulic` across multiple steps persists chamber pressures and spool position in `scene.hydraulics`.

**In[2]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'base', body: { type: 'static' } },
    { id: 'load', body: { type: 'dynamic', mass: 50 } },
  ],
  instances: [
    { id: 'a', asset: 'base', position: [0, 0] },
    { id: 'b', asset: 'load', position: [2, 0] },
  ],
  hydraulics: [{
    id: 'cyl',
    bodyA: 'a',
    bodyB: 'b',
    anchorA: [0, 0],
    anchorB: [0, 0],
    referenceLength: 2,
    options: { supply: 1.5e7, tank: 1e5 },
    state: { spool: 0, pressures: [1e6, 1e6] },
  }],
});
const r1 = applyScenarioHydraulic(scene, 'cyl', 0.8, 0.005);
step(scene.world, 0.005);
const r2 = applyScenarioHydraulic(scene, 'cyl', 0.8, 0.005);
step(scene.world, 0.005);
assert.ok(r2.next.spool > r1.next.spool);
assert.ok(r2.next.pressures[0] > 1e6);
assert.ok(r2.force > 0);
console.log(r2.next.spool > r1.next.spool, r2.next.pressures[0] > 1e6, r2.force > 0);
```
**Out[2]=**
```text
true true true
```

### Properties and Relations

A zero valve command with equal initial pressures and zero velocity leaves the spool at `0` while still computing the net differential-area cylinder force.

**In[3]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'base', body: { type: 'static' } },
    { id: 'load', body: { type: 'dynamic', mass: 5 } },
  ],
  instances: [
    { id: 'a', asset: 'base', position: [0, 0] },
    { id: 'b', asset: 'load', position: [1, 0] },
  ],
  hydraulics: [{
    id: 'cyl',
    bodyA: 'a',
    bodyB: 'b',
    anchorA: [0, 0],
    anchorB: [0, 0],
    referenceLength: 1,
    options: { supply: 2e7, tank: 1e5, bore: 0.08, rod: 0.04 },
    state: { spool: 0, pressures: [1e6, 1e6] },
  }],
});
const res = applyScenarioHydraulic(scene, 'cyl', 0, 0.01);
const expectedForce = 1e6 * (Math.PI * (0.04 * 0.04)) - 1e6 * (Math.PI * (0.04 * 0.04 - 0.02 * 0.02));
assert.equal(res.next.spool, 0);
assert.ok(Math.abs(res.force - expectedForce) < 1e-6);
assert.equal(Number(res.force.toFixed(2)), 1256.64);
console.log(res.next.spool, Number(res.force.toFixed(2)));
```
**Out[3]=**
```text
0 1256.64
```

### Possible Issues

A rail-fed scenario actuator cannot be stepped individually: the call throws a `RangeError` that directs callers to `stepScenarioHydraulics`.

**In[4]:=**
```ts
const scene = createScenario({
  version: 1,
  world: { dims: 2, gravity: [0, 0] },
  assets: [
    { id: 'base', body: { type: 'static' } },
    { id: 'load', body: { type: 'dynamic', mass: 5 } },
  ],
  instances: [
    { id: 'a', asset: 'base', position: [0, 0] },
    { id: 'b', asset: 'load', position: [1, 0] },
  ],
  hydraulics: [{
    id: 'cyl',
    bodyA: 'a',
    bodyB: 'b',
    anchorA: [0, 0],
    anchorB: [0, 0],
    referenceLength: 1,
    options: { supply: 2e7, tank: 1e5 },
    state: { spool: 0, pressures: [1e6, 1e6] },
  }],
  hydraulicRail: {
    options: { volume: 1e-3, bulk: 1.5e9 },
    state: { spool: 0, pressure: 1e7 },
  },
});
let railRejected = false;
try {
  applyScenarioHydraulic(scene, 'cyl', 0.5, 0.01);
} catch (err) {
  railRejected = err instanceof RangeError;
}
assert.equal(railRejected, true);
console.log(railRejected);
```
**Out[4]=**
```text
true
```

## See Also

See [`applyHydraulicActuator`](../hydraulics/applyHydraulicActuator.md) for the low-level actuator call, [`stepScenarioHydraulics`](../hydraulics/stepScenarioHydraulics.md) for rail-fed and linked circuits, and [`createScenario`](createScenario.md).

[`applyHydraulicActuator`](../hydraulics/applyHydraulicActuator.md) · [`stepScenarioHydraulics`](../hydraulics/stepScenarioHydraulics.md) · [`createScenario`](createScenario.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L185`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/scenario.ts#L185)

<!-- END GENERATED -->
