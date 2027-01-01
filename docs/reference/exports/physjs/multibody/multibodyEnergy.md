[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyEnergy

# multibodyEnergy

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/dynamics.ts:325`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/dynamics.ts#L325)

**Usage**

```ts
multibodyEnergy(model)
```

`multibodyEnergy(model)` computes the mechanical energy `{ kinetic, potential, elastic?, total }` in joules of a `Multibody` (`potential = -sum m_i (g . p_i)` referenced to the world origin, plus optional `elastic` energy from compliant planetary tooth meshes).

## Import

```ts
import { multibodyEnergy } from '@danielsimonjr/physjs';
```

## Details

- Sums `0.5 * (m * |v|^2 + w^T I w)` for `kinetic` and `-m * dot(gravity, position)` for `potential` over every link frame returned by `forwardKinematics`.
- Includes `elastic` only when at least one planetary gearset has a compliant `mesh.stiffness`. `total = kinetic + potential + (elastic ?? 0)`.

### TypeScript signatures

```ts
function multibodyEnergy(m: Multibody): { kinetic: number; potential: number; elastic?: number; total: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyEnergy } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute kinetic and gravitational potential energy of a rotating pendulum at `q = pi/2`, `qdot = 2 rad/s`.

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
arm.position[0] = Math.PI / 2;
arm.velocity[0] = 2;
const e = multibodyEnergy(arm);
assert.ok(Math.abs(e.kinetic - 6) < 1e-12);
assert.ok(Math.abs(e.potential - 20) < 1e-12);
assert.ok(Math.abs(e.total - 26) < 1e-12);
console.log(Number(e.kinetic.toFixed(2)), Number(e.potential.toFixed(2)), Number(e.total.toFixed(2)));
```
**Out[1]=**
```text
6 20 26
```

### Scope

With a compliant planetary mesh, `elastic` is included in the returned object and added to `total`.

**In[2]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'c', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'l', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'r', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] }
  ],
  planetaries: [{ id: 'p', ports: ['c', 'l', 'r'], mesh: { stiffness: 200 } }]
});
m.position[2] = 0.1;
const e = multibodyEnergy(m);
assert.ok(Math.abs(e.elastic - 1) < 1e-12);
assert.equal(e.total, e.kinetic + e.potential + e.elastic);
console.log(Number(e.elastic.toFixed(2)), Number(e.total.toFixed(2)));
```
**Out[2]=**
```text
1 1
```

### Properties and Relations

Without compliant planetary meshes, `elastic` is omitted (`undefined`).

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
const e = multibodyEnergy(arm);
assert.equal(e.elastic, undefined);
assert.equal(e.total, 0);
console.log(e.elastic, e.total);
```
**Out[3]=**
```text
undefined 0
```

### Possible Issues

Non-finite velocities cause `multibodyEnergy` to throw `RangeError`.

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
arm.velocity[0] = Infinity;
let errName = '';
try { multibodyEnergy(arm); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`forwardKinematics`](forwardKinematics.md), [`multibodyMassMatrix`](multibodyMassMatrix.md), and [`stepMultibody`](stepMultibody.md).

[`forwardKinematics`](forwardKinematics.md) · [`multibodyMassMatrix`](multibodyMassMatrix.md) · [`stepMultibody`](stepMultibody.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/dynamics.ts#L325`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/dynamics.ts#L325)

<!-- END GENERATED -->
