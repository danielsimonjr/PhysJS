[PhysJS Reference](../../index.md) / [Multibody](index.md) / stepMultibody

# stepMultibody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/step.ts:678`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/step.ts#L678)

**Usage**

```ts
stepMultibody(model, dt, efforts?, substeps?)
```

`stepMultibody(model, dt, efforts?, substeps?)` advances a standalone `Multibody` by `dt` seconds across `substeps` (default `1`) equal substeps under constant external generalized `efforts` (default zero), solving drives, limits, loops, mimics, planetaries, clutches, engines, gearboxes, and torque converters atomically.

## Import

```ts
import { stepMultibody } from '@danielsimonjr/physjs';
```

## Details

- Requires positive `dt`, positive safe integer `substeps` (default `1`), and optional `efforts` matching `model.velocity.length`.
- Runs on an internal `trialState` and commits `position`, `velocity`, `motorEffort`, `limitImpulse`, device reactions, and `time += dt` only after all substeps succeed.

### TypeScript signatures

```ts
function stepMultibody(m: Multibody, dt: number, efforts?: NumericInput, substeps?: number): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Step a pendulum under gravity and verify downward rotation and `time` advancement.

**In[1]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
stepMultibody(arm, 0.05);
assert.equal(arm.time, 0.05);
assert.ok(arm.velocity[0] < 0 && arm.position[0] < 0);
console.log(arm.time, arm.velocity[0] < 0, arm.position[0] < 0);
```
**Out[1]=**
```text
0.05 true true
```

### Scope

Apply constant external generalized `efforts` and split across multiple `substeps`.

**In[2]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
stepMultibody(arm, 0.1, [20], 4);
assert.ok(Math.abs(arm.time - 0.1) < 1e-12);
assert.ok(Math.abs(arm.position[0]) < 1e-12 && Math.abs(arm.velocity[0]) < 1e-12);
console.log(Number(arm.time.toFixed(2)), Number(arm.velocity[0].toFixed(4)));
```
**Out[2]=**
```text
0.1 0
```

### Properties and Relations

Enforces joint `limits` and records non-zero `limitImpulse` when a stop engages.

**In[3]:=**
```ts
const limited = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'arm', type: 'hinge', axis: [0, 0, 1], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1], limits: [0, 1]
  }]
});
stepMultibody(limited, 0.05);
assert.ok(limited.position[0] >= -1e-9);
assert.ok(limited.limitImpulse[0] > 0);
console.log(limited.position[0] >= -1e-9, limited.limitImpulse[0] > 0);
```
**Out[3]=**
```text
true true
```

### Possible Issues

Non-positive `dt`, non-integer/zero `substeps`, or wrong `efforts` length throws without advancing `model.time`.

**In[4]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
const errs = [];
for (const fn of [
  () => stepMultibody(arm, 0),
  () => stepMultibody(arm, 0.05, undefined, 0),
  () => stepMultibody(arm, 0.05, [1, 2])
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError', 'TypeError']);
assert.equal(arm.time, 0);
console.log(JSON.stringify(errs), arm.time);
```
**Out[4]=**
```text
["RangeError","RangeError","TypeError"] 0
```

## See Also

See [`stepMultibodyScene`](stepMultibodyScene.md) to step a multibody with rigid-world collisions and [`setMultibodyDrive`](setMultibodyDrive.md) to control joint servos.

[`stepMultibodyScene`](stepMultibodyScene.md) · [`setMultibodyDrive`](setMultibodyDrive.md) · [`forwardDynamics`](forwardDynamics.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/step.ts#L678`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/multibody/step.ts#L678)

<!-- END GENERATED -->
