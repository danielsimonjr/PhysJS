[PhysJS Reference](../../index.md) / [Multibody](index.md) / inverseDynamics

# inverseDynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:190`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/dynamics.ts#L190)

**Usage**

```ts
inverseDynamics(model, accelerations)
```

`inverseDynamics(model, accelerations)` runs recursive Newton–Euler backward wrench accumulation (`subtreeEfforts(model, forwardKinematics(model, accelerations))`) to compute the generalized joint forces/torques (`Float64Array`) required to realize `accelerations`.

## Import

```ts
import { inverseDynamics } from '@danielsimonjr/physjs';
```

## Details

- Requires a finite `accelerations` vector matching `model.velocity.length` (`TypeError` on wrong length, `RangeError` on non-finite values).
- Includes gravity, Coriolis/centrifugal forces, and all rigid inertial couplings across the entire tree (including payloads on fixed links). Does not include loop closure multipliers or joint stops.

### TypeScript signatures

```ts
function inverseDynamics(m: Multibody, accelerations: NumericInput): Float64Array
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, forwardDynamics, inverseDynamics } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute the static gravity-holding torque on a horizontal `2 kg` link with COM at `x = 1 m` under `g = -10 m/s^2`.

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
const tau = inverseDynamics(arm, [0]);
assert.ok(Math.abs(tau[0] - 20) < 1e-12);
console.log(Number(tau[0].toFixed(2)));
```
**Out[1]=**
```text
20
```

### Scope

With desired acceleration `qdd = 2 rad/s^2`, torque equals `m*g*L + (Izz + m*L^2)*qdd = 20 + 3*2 = 26 N m`.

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
const tau = inverseDynamics(arm, [2]);
assert.ok(Math.abs(tau[0] - 26) < 1e-12);
console.log(Number(tau[0].toFixed(2)));
```
**Out[2]=**
```text
26
```

### Properties and Relations

For a tree without loop, mimic or planetary constraints, `forwardDynamics(model, inverseDynamics(model, qdd))` recovers `qdd` to within rounding.

**In[3]:=**
```ts
const arm = createMultibody({
  gravity: [0, -10, 0],
  links: [{
    id: 'link1', type: 'hinge', axis: [0, 0, 1],
    origin: [0, 0, 0], center: [1, 0, 0],
    mass: 2, inertia: [0.5, 0.5, 1]
  }]
});
arm.position[0] = 0.4;
arm.velocity[0] = 1.5;
const qdd = [2.5];
const tau = inverseDynamics(arm, qdd);
const back = forwardDynamics(arm, tau);
assert.ok(Math.abs(back[0] - qdd[0]) < 1e-12);
console.log(Number(back[0].toFixed(4)));
```
**Out[3]=**
```text
2.5
```

### Possible Issues

Wrong acceleration length throws `TypeError`, and non-finite acceleration throws `RangeError`.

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
for (const a of [[1, 2], [Infinity]]) {
  try { inverseDynamics(arm, a); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError"]
```

## See Also

See [`forwardDynamics`](forwardDynamics.md), [`multibodyMassMatrix`](multibodyMassMatrix.md), and [`forwardKinematics`](forwardKinematics.md).

[`forwardDynamics`](forwardDynamics.md) · [`multibodyMassMatrix`](multibodyMassMatrix.md) · [`forwardKinematics`](forwardKinematics.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L190`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/dynamics.ts#L190)

<!-- END GENERATED -->
