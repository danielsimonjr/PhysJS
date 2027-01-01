[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyMassMatrix

# multibodyMassMatrix

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:248`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/dynamics.ts#L248)

**Usage**

```ts
multibodyMassMatrix(model)
```

`multibodyMassMatrix(model)` assembles the symmetric positive-definite joint-space inertia matrix `H(q)` (`number[][]` of size `dof x dof`) via `sum_i J_i^T I_i J_i` at the model's current configuration `model.position`.

## Import

```ts
import { multibodyMassMatrix } from '@danielsimonjr/physjs';
```

## Details

- Includes contributions from all links, including fixed-joint payloads attached to moving links.
- Returns a symmetric `N x N` array (`H[i][j] === H[j][i]`) where `N = model.velocity.length`.

### TypeScript signatures

```ts
function multibodyMassMatrix(m: Multibody): number[][]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyMassMatrix } from '@danielsimonjr/physjs';
```

### Basic Examples

Verify parallel-axis inertia `Izz + m * L^2 = 1 + 2 * 1^2 = 3 kg m^2` for a single pendulum link.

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
const H = multibodyMassMatrix(arm);
assert.equal(H.length, 1);
assert.ok(Math.abs(H[0][0] - 3) < 1e-12);
console.log(H[0][0]);
```
**Out[1]=**
```text
3
```

### Scope

For this straight 2-link arm, the symmetric inertia matrix has diagonal entries of 4.65 and 0.45 kg m².

**In[2]:=**
```ts
const arm2 = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'l1', type: 'hinge', axis: [0, 0, 1], center: [0.5, 0, 0], mass: 1, inertia: [0.1, 0.1, 0.2] },
    { id: 'l2', parent: 'l1', type: 'hinge', axis: [0, 0, 1], origin: [1, 0, 0], center: [0.5, 0, 0], mass: 1, inertia: [0.1, 0.1, 0.2] }
  ]
});
const H = multibodyMassMatrix(arm2);
assert.equal(H.length, 2);
assert.equal(H[0][1], H[1][0]);
assert.equal(H[0].length, 2);
assert.equal(H[1].length, 2);
assert.ok(Math.abs(H[0][0] - 4.65) < 1e-12);
assert.ok(Math.abs(H[1][1] - 0.45) < 1e-12);
console.log(H[0][1] === H[1][0], Number(H[0][0].toFixed(2)), Number(H[1][1].toFixed(2)));
```
**Out[2]=**
```text
true 4.65 0.45
```

### Properties and Relations

Kinetic energy satisfies `0.5 * qdot^T * H(q) * qdot`.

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
arm.velocity[0] = 4;
const H = multibodyMassMatrix(arm);
const ke = 0.5 * arm.velocity[0] * H[0][0] * arm.velocity[0];
assert.equal(ke, 24);
console.log(ke);
```
**Out[3]=**
```text
24
```

### Possible Issues

A model with corrupted non-finite coordinates throws `RangeError`.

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
arm.position[0] = NaN;
let errName = '';
try { multibodyMassMatrix(arm); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`forwardDynamics`](forwardDynamics.md), [`inverseDynamics`](inverseDynamics.md), and [`multibodyEnergy`](multibodyEnergy.md).

[`forwardDynamics`](forwardDynamics.md) · [`inverseDynamics`](inverseDynamics.md) · [`multibodyEnergy`](multibodyEnergy.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L248`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/dynamics.ts#L248)

<!-- END GENERATED -->
