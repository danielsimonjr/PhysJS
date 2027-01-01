[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyGeneralizedForce

# multibodyGeneralizedForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:279`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/dynamics.ts#L279)

**Usage**

```ts
multibodyGeneralizedForce(model, id, force, point?, torque?)
```

`multibodyGeneralizedForce(model, id, force, point?, torque?)` maps a world-space `force` (N) applied at world `point` (defaulting to link `id`'s COM) plus an optional pure world couple `torque` (N m, default `[0, 0, 0]`) into generalized joint efforts `J^T * [force; torque]` (`Float64Array`).

## Import

```ts
import { multibodyGeneralizedForce } from '@danielsimonjr/physjs';
```

## Details

- Evaluates `dot(c.linear, force) + dot(c.angular, torque)` for every ancestor DOF along the kinematic chain from link `id` to the root.
- Throws `RangeError` for unknown link `id` or non-finite wrench/result, and `TypeError` for wrong vector lengths.

### TypeScript signatures

```ts
function multibodyGeneralizedForce(m: Multibody, id: string, force: NumericInput, point?: NumericInput, torque?: NumericInput): Float64Array
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyGeneralizedForce } from '@danielsimonjr/physjs';
```

### Basic Examples

Project a `+Y` force of `10 N` applied at `[2, 0, 0]` onto a `+Z` hinge joint (`tau = 2 * 10 = 20 N m`).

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
const qf = multibodyGeneralizedForce(arm, 'link1', [0, 10, 0], [2, 0, 0]);
assert.equal(qf[0], 20);
console.log(qf[0]);
```
**Out[1]=**
```text
20
```

### Scope

Include an optional pure world couple `torque` alongside the force.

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
const qf = multibodyGeneralizedForce(arm, 'link1', [0, 5, 0], undefined, [0, 0, 7]);
assert.equal(qf[0], 12);
console.log(qf[0]);
```
**Out[2]=**
```text
12
```

### Properties and Relations

Forces parallel to the radial arm produce zero hinge torque.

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
const qf = multibodyGeneralizedForce(arm, 'link1', [50, 0, 0], [2, 0, 0]);
assert.equal(qf[0], 0);
console.log(qf[0]);
```
**Out[3]=**
```text
0
```

### Possible Issues

An unknown link throws `RangeError`, and a non-3-vector `force` throws `TypeError`.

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
  () => multibodyGeneralizedForce(arm, 'missing', [0, 1, 0]),
  () => multibodyGeneralizedForce(arm, 'link1', [0, 1])
]) {
  try { fn(); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'TypeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","TypeError"]
```

## See Also

See [`multibodyJacobian`](multibodyJacobian.md), [`applyMultibodyImpulse`](applyMultibodyImpulse.md), and [`forwardDynamics`](forwardDynamics.md).

[`multibodyJacobian`](multibodyJacobian.md) · [`applyMultibodyImpulse`](applyMultibodyImpulse.md) · [`forwardDynamics`](forwardDynamics.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L279`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/dynamics.ts#L279)

<!-- END GENERATED -->
