[PhysJS Reference](../../index.md) / [Multibody](index.md) / forwardDynamics

# forwardDynamics

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:295`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/dynamics.ts#L295)

**Usage**

```ts
forwardDynamics(model, efforts)
```

`forwardDynamics(model, efforts)` solves for instantaneous generalized accelerations `qdd` (`Float64Array`) given applied generalized `efforts`, solving `H(q) qdd = efforts - C(q, qdot) - g(q)` and projecting onto any bilateral loop, mimic, or planetary constraints.

## Import

```ts
import { forwardDynamics } from '@danielsimonjr/physjs';
```

## Details

- Requires a finite `efforts` vector of length `model.velocity.length`. Uses Cholesky factorization (`choFactor`/`choSolve`) of `assembleMass` and `loopProjection` when loops, mimics, or planetaries are present. Mimics with backlash and planetaries with a `mesh` are not applied here.
- Excludes servo/drive efforts and unilateral joint-limit impulses (use `stepMultibody` to integrate with drives, limits, clutches, engines, and gearboxes).

### TypeScript signatures

```ts
function forwardDynamics(m: Multibody, efforts: NumericInput): Float64Array
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, forwardDynamics } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute free-fall angular acceleration of a horizontal pendulum (`tau_g = -20`, `I_eff = 3`, `qdd = -20/3`).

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
const qdd = forwardDynamics(arm, [0]);
assert.ok(Math.abs(qdd[0] - (-20 / 3)) < 1e-12);
console.log(Number(qdd[0].toFixed(4)));
```
**Out[1]=**
```text
-6.6667
```

### Scope

Applying `efforts = [20]` balances gravity exactly (`qdd = 0`).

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
const qdd = forwardDynamics(arm, [20]);
assert.ok(Math.abs(qdd[0]) < 1e-12);
console.log(Number(qdd[0].toFixed(4)));
```
**Out[2]=**
```text
0
```

### Properties and Relations

A mimic without backlash constrains the returned accelerations: `qdd_follower = multiplier * qdd_source`, to within rounding.

**In[3]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], mimic: { joint: 'a', multiplier: 2 } }
  ]
});
const qdd = forwardDynamics(m, [5, 0]);
assert.ok(Math.abs(qdd[1] - 2 * qdd[0]) < 1e-12);
console.log(Number(qdd[0].toFixed(4)), Number(qdd[1].toFixed(4)));
```
**Out[3]=**
```text
1 2
```

### Possible Issues

Passing an `efforts` vector with wrong length throws `TypeError`, and non-finite efforts throw `RangeError`.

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
for (const e of [[1, 2], [NaN]]) {
  try { forwardDynamics(arm, e); } catch (err) { errs.push(err.name); }
}
assert.deepEqual(errs, ['TypeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["TypeError","RangeError"]
```

## See Also

See [`inverseDynamics`](inverseDynamics.md), [`stepMultibody`](stepMultibody.md), and [`multibodyMassMatrix`](multibodyMassMatrix.md).

[`inverseDynamics`](inverseDynamics.md) · [`stepMultibody`](stepMultibody.md) · [`multibodyMassMatrix`](multibodyMassMatrix.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L295`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/dynamics.ts#L295)

<!-- END GENERATED -->
