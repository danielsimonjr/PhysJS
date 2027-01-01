[PhysJS Reference](../../index.md) / [Tires](index.md) / stepShellTires

# stepShellTires

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:644`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/shell-tire.ts#L644)

**Usage**

```ts
stepShellTires(world, dt, batch, options?)
```

`stepShellTires(world, dt, batch, options?)` advances one or more dynamic `ShellSpindle` entries and the rigid `world` together over one coupled interval `dt`, iterating on private trial worlds until end-pose spindle discrepancy falls below `tolerance` and committing atomically.

## Import

```ts
import { stepShellTires } from '@danielsimonjr/physjs';
```

## Details

- Requires positive `dt`, a non-empty `batch` of unique `ShellSpindle` entries `{ tire, input?, driveTorque?, stator? }` where every `tire.rim` is an enabled dynamic body (an optional `stator` is a distinct enabled body). `driveTorque` acts about rim local `+X`, and a dynamic `stator` receives `-driveTorque`.
- `options` supports `tolerance` (default `1e-9` m), positive integer `maxIterations` (default `16`), and synchronous `advance` function (default `step`, or e.g. `createWasmStepper()`).
- Runs interface fixed-point iterations on cloned trial worlds so the end pose of each spindle includes shell, road, drive torque, joint, and contact responses. On convergence, commits both the rigid world and all `tire.state` snapshots and returns `{ iterations, residual, reports }`; on failure or validation error, leaves `world` and every `tire` untouched. Failure to converge within `maxIterations` throws `RangeError`.

### TypeScript signatures

```ts
function stepShellTires(world: World, dt: number, batch: readonly ShellSpindle[], options?: ShellSpindleOptions): { iterations: number; residual: number; reports: { force: number[]; torque: number[]; contacts: ShellTireContact[]; kinetic: number; iterations: number; residual: number; driveTorque: number; driveWork: number; error: number; }[]; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, createShellTire, createWorld, getAngularVelocity, stepShellTires } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance a dynamic rim and its pressurized shell tire with an applied `+X` drive torque.

**In[1]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.5, 0] });
const tire = createShellTire(world, rim, { ...shellOpts, segments: 8, widthSegments: 2 });
const res = stepShellTires(world, 0.001, [{ tire, driveTorque: 20 }], { tolerance: 1e-6, maxIterations: 12 });
const wx = getAngularVelocity(world, rim)[0];
assert.equal(tire.state.time, 0.001);
assert.ok(wx > 0 && res.iterations >= 1);
console.log(tire.state.time, wx > 0, res.iterations >= 1);
```
**Out[1]=**
```text
0.001 true true
```

### Scope

Supply a dynamic `stator` body to absorb the equal-and-opposite reaction torque.

**In[2]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.5, 0] });
const stator = addBody(world, { type: 'dynamic', mass: 20, inertia: [1, 1, 1], position: [0, 0.5, 0] });
const tire = createShellTire(world, rim, { ...shellOpts, segments: 8, widthSegments: 2 });
stepShellTires(world, 0.001, [{ tire, driveTorque: 20, stator }], { tolerance: 1e-6 });
const wRim = getAngularVelocity(world, rim)[0];
const wStat = getAngularVelocity(world, stator)[0];
assert.ok(wRim > 0 && wStat < 0);
console.log(wRim > 0, wStat < 0);
```
**Out[2]=**
```text
true true
```

### Properties and Relations

With zero drive torque and zero gravity, a resting spindle converges within `tolerance` and returns one report.

**In[3]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const rim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.5, 0] });
const tire = createShellTire(world, rim, { ...shellOpts, segments: 8, widthSegments: 2 });
const res = stepShellTires(world, 0.001, [{ tire }], { tolerance: 1e-6 });
assert.ok(res.residual <= 1e-6);
assert.equal(res.reports.length, 1);
console.log(res.reports.length, res.residual <= 1e-6);
```
**Out[3]=**
```text
1 true
```

### Possible Issues

Empty batch, duplicate tire entry, static rim, or `stator === rim` throws `RangeError` atomically.

**In[4]:=**
```ts
const shellOpts = {
  rimRadius: 0.2,
  height: 0.1,
  segments: 12,
  widthSegments: 4,
  thickness: 0.01,
  young: 2e7,
  poisson: 0.35,
  density: 1100,
  pressure: 150000,
  contact: {
    stiffness: 150000,
    damping: 300,
    friction: 0.9,
    slipSpeed: 0.1
  }
};
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const statRim = addBody(world, { type: 'static', position: [0, 0.5, 0] });
const dynRim = addBody(world, { type: 'dynamic', mass: 12, inertia: [0.6, 0.3, 0.3], position: [0, 0.5, 0] });
const statTire = createShellTire(world, statRim, { ...shellOpts, segments: 8, widthSegments: 2 });
const dynTire = createShellTire(world, dynRim, { ...shellOpts, segments: 8, widthSegments: 2 });
const errs = [];
for (const fn of [
  () => stepShellTires(world, 0.001, []),
  () => stepShellTires(world, 0.001, [{ tire: dynTire }, { tire: dynTire }]),
  () => stepShellTires(world, 0.001, [{ tire: statTire }]),
  () => stepShellTires(world, 0.001, [{ tire: dynTire, stator: dynRim }])
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'RangeError', 'RangeError']);
assert.equal(dynTire.state.time, 0);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError","RangeError","RangeError"]
```

## See Also

See [`applyShellTire`](applyShellTire.md) for explicit single-step evaluation and [`createShellTire`](createShellTire.md) to create a shell tire.

[`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L644`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/shell-tire.ts#L644)

<!-- END GENERATED -->
