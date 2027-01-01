[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyJacobian

# multibodyJacobian

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:269`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/dynamics.ts#L269)

**Usage**

```ts
multibodyJacobian(model, id, point?)
```

`multibodyJacobian(model, id, point?)` computes the `6 x dof` world-space geometric Jacobian `[J_linear; J_angular]` for link `id` at world `point` (defaulting to the link's COM).

## Import

```ts
import { multibodyJacobian } from '@danielsimonjr/physjs';
```

## Details

- Rows `0..2` map generalized velocities `qdot` to the world linear velocity `[vx, vy, vz]` of `point`; rows `3..5` map `qdot` to the link's world angular velocity `[wx, wy, wz]`.
- Throws `RangeError("unknown link <id>")` if `id` is not in `model.links`, or `TypeError`/`RangeError` for an invalid 3-component `point`.

### TypeScript signatures

```ts
function multibodyJacobian(m: Multibody, id: string, point?: NumericInput): number[][]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, forwardKinematics, multibodyJacobian } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute the `6 x 1` Jacobian at the COM (`[1, 0, 0]`) of a `+Z` revolute link.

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
const J = multibodyJacobian(arm, 'link1');
const col = J.map((row) => row[0]);
assert.equal(J.length, 6);
assert.deepEqual(col, [0, 1, 0, 0, 0, 1]);
console.log(JSON.stringify(col));
```
**Out[1]=**
```text
[0,1,0,0,0,1]
```

### Scope

Pass an explicit world `point` (such as the link tip at `[2, 0, 0]`) to evaluate the tip Jacobian.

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
const J = multibodyJacobian(arm, 'link1', [2, 0, 0]);
const col = J.map((row) => row[0]);
assert.deepEqual(col, [0, 2, 0, 0, 0, 1]);
console.log(JSON.stringify(col));
```
**Out[2]=**
```text
[0,2,0,0,0,1]
```

### Properties and Relations

`J * qdot` reproduces the link's spatial velocity `[v_com, omega]` from `forwardKinematics`.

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
arm.velocity[0] = 3;
const J = multibodyJacobian(arm, 'link1');
const v = J.slice(0, 3).map((r) => r[0] * arm.velocity[0]);
const w = J.slice(3, 6).map((r) => r[0] * arm.velocity[0]);
assert.deepEqual(v, [0, 3, 0]);
assert.deepEqual(w, [0, 0, 3]);
const [f] = forwardKinematics(arm);
assert.deepEqual(v, f.linearVelocity);
assert.deepEqual(w, f.angularVelocity);
console.log(JSON.stringify(v), JSON.stringify(w));
```
**Out[3]=**
```text
[0,3,0] [0,0,3]
```

### Possible Issues

An unknown link ID throws `RangeError`, and a non-3-vector `point` throws `TypeError`.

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
  () => multibodyJacobian(arm, 'missing'),
  () => multibodyJacobian(arm, 'link1', [1, 2])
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

See [`multibodyGeneralizedForce`](multibodyGeneralizedForce.md), [`forwardKinematics`](forwardKinematics.md), and [`inverseKinematics`](inverseKinematics.md).

[`multibodyGeneralizedForce`](multibodyGeneralizedForce.md) · [`forwardKinematics`](forwardKinematics.md) · [`inverseKinematics`](inverseKinematics.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L269`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/dynamics.ts#L269)

<!-- END GENERATED -->
